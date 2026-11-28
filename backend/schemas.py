
from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from models import TaskStatus, TaskType


# ---------- Care Recipient ----------

class CareRecipientCreate(BaseModel):
    name: str


class CareRecipientResponse(BaseModel):
    id: UUID
    name: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ---------- Caregiver ----------

class CaregiverCreate(BaseModel):
    name: str


class CaregiverResponse(BaseModel):
    id: UUID
    name: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ---------- Task ----------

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


# ---------- Today View ----------

class TodayResponse(BaseModel):
    date: date
    overdue: list[TaskResponse]
    due: list[TaskResponse]
    done: list[TaskResponse]
