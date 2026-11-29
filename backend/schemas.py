from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, field_validator
from pydantic_core import PydanticCustomError

from models import TaskStatus, TaskType


DEFAULT_AVAILABILITY = "Generally available in the evenings"


# Care Recipients

class CareRecipientCreate(BaseModel):
    name: str
    date_of_birth: date
    medical_conditions: str | None = None
    allergies: str | None = None
    care_guide: str | None = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        value = value.strip()

        if len(value) < 2:
            raise PydanticCustomError(
                "name_too_short",
                "Name must be at least 2 characters long.",
            )

        return value

    @field_validator("date_of_birth", mode="before")
    @classmethod
    def validate_dob_input(cls, value):
        if isinstance(value, date):
            return value

        if isinstance(value, str):
            value = value.strip()

            if not value:
                raise PydanticCustomError(
                "dob_required",
                "Date of birth is required.",
            )

            try:
                return date.fromisoformat(value)
            except ValueError:
                raise PydanticCustomError(
                    "invalid_dob",
                    "Please enter a valid date of birth in YYYY-MM-DD format.",
                )

        raise PydanticCustomError(
            "invalid_dob",
            "Please enter a valid date of birth in YYYY-MM-DD format.",
        )

    @field_validator("date_of_birth")
    @classmethod
    def validate_dob_not_future(cls, value: date) -> date:
        if value > date.today():
            raise PydanticCustomError(
                "future_dob",
                "Date of birth cannot be in the future.",
            )

        return value


class CareRecipientResponse(BaseModel):
    id: UUID
    name: str
    date_of_birth: date
    medical_conditions: str | None
    allergies: str | None
    care_guide: str | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# Caregivers

class CaregiverLink(BaseModel):
    caregiver_ids: list[UUID]

    @field_validator("caregiver_ids", mode="before")
    @classmethod
    def validate_caregiver_ids(cls, value):
        if not isinstance(value, list):
            raise PydanticCustomError(
                "invalid_caregiver_ids",
                "Please select caregivers to link.",
            )

        if not value:
            raise PydanticCustomError(
                "empty_caregiver_ids",
                "Please select at least one caregiver.",
            )

        validated_ids = []

        for caregiver_id in value:
            if not isinstance(caregiver_id, str) or not caregiver_id.strip():
                raise PydanticCustomError(
                    "missing_caregiver_id",
                    "Please select a caregiver.",
                )

            try:
                validated_ids.append(UUID(caregiver_id.strip()))
            except ValueError:
                raise PydanticCustomError(
                    "invalid_caregiver_id",
                    "One or more selected caregivers are invalid. Please try again.",
                )

        return validated_ids


class CaregiverCreate(BaseModel):
    name: str
    availability: str = DEFAULT_AVAILABILITY
    strengths: str | None = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        value = value.strip()

        if len(value) < 2:
            raise PydanticCustomError(
                "name_too_short",
                "Name must be at least 2 characters long.",
            )

        return value

    @field_validator("availability", mode="before")
    @classmethod
    def normalize_availability(cls, value: str | None) -> str:
        if value is None:
            return DEFAULT_AVAILABILITY

        value = value.strip()

        if not value:
            return DEFAULT_AVAILABILITY

        return value


class CaregiverResponse(BaseModel):
    id: UUID
    name: str
    availability: str
    strengths: str | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# Tasks

def validate_task_uuid(value, field_name: str, *, optional: bool = False):
    if optional and value is None:
        return None

    if isinstance(value, UUID):
        return value

    if not isinstance(value, str) or not value.strip():
        raise PydanticCustomError(
            "missing_task_uuid",
            f"{field_name} is required.",
        )

    try:
        return UUID(value.strip())
    except ValueError:
        raise PydanticCustomError(
            "invalid_task_uuid",
            f"Invalid {field_name.lower()}. Please try again.",
        )


def validate_task_title(value: str) -> str:
    if not isinstance(value, str):
        raise PydanticCustomError(
            "invalid_task_title",
            "Task title must be text.",
        )

    value = value.strip()

    if not value:
        raise PydanticCustomError(
            "empty_task_title",
            "Task title is required.",
        )

    return value


def validate_task_description(value: str | None) -> str | None:
    if value is None:
        return None

    if not isinstance(value, str):
        raise PydanticCustomError(
            "invalid_task_description",
            "Description must be text.",
        )

    value = value.strip()

    return value or None


def validate_task_type(value):
    if isinstance(value, TaskType):
        return value

    if not isinstance(value, str) or not value.strip():
        raise PydanticCustomError(
            "missing_task_type",
            "Please select a task type.",
        )

    try:
        return TaskType(value.strip().lower())
    except ValueError:
        raise PydanticCustomError(
            "invalid_task_type",
            "Please select a valid task type.",
        )


from datetime import datetime, timezone
from pydantic_core import PydanticCustomError


def validate_task_datetime(value):
    if value is None or (isinstance(value, str) and not value.strip()):
        raise PydanticCustomError(
            "missing_task_datetime",
            "Due date and time is required.",
        )

    try:
        if isinstance(value, str):
            value = datetime.fromisoformat(value.strip().replace("Z", "+00:00"))

        if not isinstance(value, datetime):
            raise ValueError

    except (ValueError, TypeError):
        raise PydanticCustomError(
            "invalid_task_datetime",
            "Please enter a valid date and time.",
        )

    # Treat timezone-naive datetimes as UTC
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    else:
        value = value.astimezone(timezone.utc)

    # Integrity check
    if value <= datetime.now(timezone.utc):
        raise PydanticCustomError(
            "past_task_datetime",
            "Due date and time must be in the future.",
        )

    return value


class TaskCreate(BaseModel):
    recipient_id: UUID
    assigned_to_id: UUID | None = None
    title: str
    description: str | None = None
    task_type: TaskType = TaskType.OTHER
    due_at: datetime

    @field_validator("recipient_id", mode="before")
    @classmethod
    def validate_recipient_id(cls, value):
        return validate_task_uuid(value, "Recipient ID")

    @field_validator("assigned_to_id", mode="before")
    @classmethod
    def validate_assigned_to_id(cls, value):
        return validate_task_uuid(
            value,
            "Caregiver",
            optional=True,
        )

    @field_validator("title")
    @classmethod
    def validate_title(cls, value):
        return validate_task_title(value)

    @field_validator("description")
    @classmethod
    def validate_description(cls, value):
        return validate_task_description(value)

    @field_validator("task_type", mode="before")
    @classmethod
    def validate_type(cls, value):
        return validate_task_type(value)

    @field_validator("due_at", mode="before")
    @classmethod
    def validate_due_at(cls, value):
        return validate_task_datetime(value)


class TaskUpdate(BaseModel):
    title: str 
    description: str | None = None
    task_type: TaskType | None = None
    due_at: datetime 
    assigned_to_id: UUID | None = None

    @field_validator("title")
    @classmethod
    def validate_title(cls, value):
        if value is None:
            return None

        return validate_task_title(value)

    @field_validator("description")
    @classmethod
    def validate_description(cls, value):
        return validate_task_description(value)

    @field_validator("task_type", mode="before")
    @classmethod
    def validate_type(cls, value):
        if value is None:
            return None

        return validate_task_type(value)

    @field_validator("due_at", mode="before")
    @classmethod
    def validate_due_at(cls, value):
        if value is None:
            return None

        return validate_task_datetime(value)

    @field_validator("assigned_to_id", mode="before")
    @classmethod
    def validate_assigned_to_id(cls, value):
        return validate_task_uuid(
            value,
            "Caregiver",
            optional=True,
        )


class TaskComplete(BaseModel):
    completed_by_id: UUID

    @field_validator("completed_by_id", mode="before")
    @classmethod
    def validate_completed_by_id(cls, value):
        return validate_task_uuid(value, "Caregiver")


class TaskResponse(BaseModel):
    id: UUID
    recipient_id: UUID
    assigned_to_id: UUID | None
    completed_by_id: UUID | None
    title: str
    description: str | None
    task_type: TaskType
    due_at: datetime
    status: TaskStatus
    completed_at: datetime | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# Today's Tasks

class TodayResponse(BaseModel):
    date: date
    overdue: list[TaskResponse]
    due: list[TaskResponse]
    done: list[TaskResponse]

# AI interaction log endpoints

class AIInteractionLog(BaseModel):
    id: UUID
    question: str
    model: str
    latency_ms: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AIInteractionDetail(AIInteractionLog):
    context: dict
    answer: str

class FieldError(BaseModel):
    field: str | None = None
    message: str


class APIValidationError(BaseModel):
    detail: list[FieldError]


class EncouragementResponse(BaseModel):
    message: str
    model: str
    generated_for: date
    cached: bool