from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator
from pydantic_core import PydanticCustomError

from models import TaskStatus, TaskType


DEFAULT_AVAILABILITY = "Generally available in the evenings"


# Care Recipients

class CareRecipientCreate(BaseModel):
    name: str
    date_of_birth: date
    medical_conditions: str | None = None
    allergies: str | None = None
    care_notes: str | None = None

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


class CareRecipientResponse(BaseModel):
    id: UUID
    name: str
    date_of_birth: date
    medical_conditions: str | None
    allergies: str | None
    care_notes: str | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# Caregivers

class CaregiverLink(BaseModel):
    caregiver_ids: list[UUID] = Field(min_length=1)


class CaregiverCreate(BaseModel):
    name: str
    availability: str = DEFAULT_AVAILABILITY
    caregiver_notes: str | None = None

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
    caregiver_notes: str | None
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