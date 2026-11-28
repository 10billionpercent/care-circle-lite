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
    occupation: str | None = None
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
    occupation: str | None
    availability: str
    strengths: str | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# Tasks

class TaskCreate(BaseModel):
    recipient_id: UUID
    assigned_to_id: UUID | None = None
    title: str
    description: str | None = None
    task_type: TaskType = TaskType.OTHER
    due_at: datetime


class TaskUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    task_type: TaskType | None = None
    due_at: datetime | None = None
    assigned_to_id: UUID | None = None


class TaskComplete(BaseModel):
    completed_by_id: UUID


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