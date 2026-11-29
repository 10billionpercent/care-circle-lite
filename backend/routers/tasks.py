import json
from datetime import datetime, timezone
from uuid import UUID

from pydantic import ValidationError

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from sqlalchemy import update
from database import get_db
from models import (
    Caregiver,
    CareRecipient,
    Task,
    TaskStatus,
    recipient_caregivers,
)
from schemas import TaskCreate, TaskUpdate, TaskComplete, TaskResponse, TodayResponse, APIValidationError
from task_utils import categorize_tasks


router = APIRouter(prefix="/tasks", tags=["Tasks"])


# -------------------------
# Validation helpers
# -------------------------

FIELD_LABELS = {
    "recipient_id": "Recipient",
    "assigned_to_id": "Caregiver",
    "completed_by_id": "Caregiver",
    "title": "Task title",
    "description": "Description",
    "task_type": "Task type",
    "due_at": "Due date and time",
}

FRIENDLY_MESSAGES = {
    "missing": "This field is required.",
    "uuid_parsing": "Please provide a valid ID.",
    "uuid_type": "Please provide a valid ID.",
    "datetime_parsing": "Please enter a valid date and time.",
    "string_type": "Please enter text.",
}


def format_validation_errors(exc: ValidationError) -> list[dict]:
    errors = []

    for error in exc.errors():
        field = error["loc"][-1] if error["loc"] else None
        error_type = error["type"]

        field_label = FIELD_LABELS.get(
            field,
            str(field).replace("_", " ").capitalize()
            if field
            else "Field",
        )

        message = FRIENDLY_MESSAGES.get(error_type, error["msg"])

        if error_type == "missing":
            message = f"{field_label} is required."

        errors.append({
            "field": field,
            "message": message,
        })

    return errors


async def get_request_payload(request: Request) -> dict:
    try:
        payload = await request.json()
    except (json.JSONDecodeError, ValueError):
        raise HTTPException(
            status_code=422,
            detail=[
                {
                    "field": None,
                    "message": "Please provide valid JSON.",
                }
            ],
        )

    if not isinstance(payload, dict):
        raise HTTPException(
            status_code=422,
            detail=[
                {
                    "field": None,
                    "message": "Please provide a valid object.",
                }
            ],
        )

    return payload


def get_valid_uuid(value) -> UUID | None:
    if isinstance(value, UUID):
        return value

    if not isinstance(value, str) or not value.strip():
        return None

    try:
        return UUID(value.strip())
    except ValueError:
        return None


def caregiver_belongs_to_recipient(
    db: Session,
    caregiver_id: UUID,
    recipient_id: UUID,
) -> bool:
    return (
        db.query(recipient_caregivers)
        .filter_by(
            caregiver_id=caregiver_id,
            recipient_id=recipient_id,
        )
        .first()
        is not None
    )


def raise_validation_errors(errors: list[dict]):
    if errors:
        raise HTTPException(
            status_code=422,
            detail=errors,
        )


# -------------------------
# Create task
# -------------------------

@router.post(
    "/",
    response_model=TaskResponse,
    status_code=201,
    openapi_extra={
        "requestBody": {
            "required": True,
            "content": {
                "application/json": {
                    "schema": TaskCreate.model_json_schema()
                }
            }
        },
        "responses": {
    422: {
        "description": "Validation errors",
        "content": {
            "application/json": {
                "schema": APIValidationError.model_json_schema()
            }
        }
    }
}
    },
)
async def create_task(
    request: Request,
    db: Session = Depends(get_db),
):
    raw_payload = await get_request_payload(request)
    errors = []

    # Schema validation
    payload = None

    try:
        payload = TaskCreate.model_validate(raw_payload)
    except ValidationError as exc:
        errors.extend(format_validation_errors(exc))

    # Recipient existence
    recipient_id = get_valid_uuid(raw_payload.get("recipient_id"))
    recipient = None

    if recipient_id is not None:
        recipient = db.get(CareRecipient, recipient_id)

        if recipient is None:
            errors.append({
                "field": "recipient_id",
                "message": "Recipient not found.",
            })

    # Caregiver existence
    caregiver_id = get_valid_uuid(raw_payload.get("assigned_to_id"))
    caregiver = None

    if caregiver_id is not None:
        caregiver = db.get(Caregiver, caregiver_id)

        if caregiver is None:
            errors.append({
                "field": "assigned_to_id",
                "message": "Caregiver not found.",
            })

    # Caregiver-recipient relationship
    if recipient is not None and caregiver is not None:
        if not caregiver_belongs_to_recipient(
            db,
            caregiver_id,
            recipient_id,
        ):
            errors.append({
                "field": "assigned_to_id",
                "message": "This caregiver is not linked to the selected recipient.",
            })

    raise_validation_errors(errors)

    task = Task(**payload.model_dump())

    db.add(task)
    db.commit()
    db.refresh(task)

    return task


# -------------------------
# List tasks
# -------------------------

@router.get("/", response_model=list[TaskResponse])
def list_tasks(
    recipient_id: UUID | None = None,
    db: Session = Depends(get_db),
):
    query = db.query(Task)

    if recipient_id is not None:
        recipient = db.get(CareRecipient, recipient_id)

        if recipient is None:
            raise HTTPException(
                status_code=404,
                detail="Recipient not found",
            )

        query = query.filter(Task.recipient_id == recipient_id)

    return query.order_by(Task.due_at).all()


# -------------------------
# Update task
# -------------------------

@router.patch(
    "/{task_id}",
    response_model=TaskResponse,
    openapi_extra={
        "requestBody": {
            "required": True,
            "content": {
                "application/json": {
                    "schema": TaskUpdate.model_json_schema()
                }
            }
        },
        "responses": {
    422: {
        "description": "Validation errors",
        "content": {
            "application/json": {
                "schema": APIValidationError.model_json_schema()
            }
        }
    }
}
    },
)
async def update_task(
    task_id: UUID,
    request: Request,
    db: Session = Depends(get_db),
):
    task = db.get(Task, task_id)

    if task is None:
        raise HTTPException(
            status_code=404,
            detail="Task not found",
        )

    raw_payload = await get_request_payload(request)
    errors = []

    # Schema validation
    payload = None

    try:
        payload = TaskUpdate.model_validate(raw_payload)
    except ValidationError as exc:
        errors.extend(format_validation_errors(exc))

    updates = (
        payload.model_dump(exclude_unset=True)
        if payload is not None
        else {}
    )

    # Caregiver existence
    caregiver_id = None
    caregiver = None

    if "assigned_to_id" in raw_payload:
        caregiver_id = get_valid_uuid(raw_payload.get("assigned_to_id"))

        if caregiver_id is not None:
            caregiver = db.get(Caregiver, caregiver_id)

            if caregiver is None:
                errors.append({
                    "field": "assigned_to_id",
                    "message": "Caregiver not found.",
                })

    # Caregiver-recipient relationship
    if caregiver is not None:
        if not caregiver_belongs_to_recipient(
            db,
            caregiver_id,
            task.recipient_id,
        ):
            errors.append({
                "field": "assigned_to_id",
                "message": "This caregiver is not linked to this recipient.",
            })

    raise_validation_errors(errors)

    # Apply updates only after all validation succeeds
    for field, value in updates.items():
        setattr(task, field, value)

    db.commit()
    db.refresh(task)

    return task


# -------------------------
# Complete task
# -------------------------

@router.post("/{task_id}/complete", 
response_model=TaskResponse, 
openapi_extra={
    "requestBody": {
        "required": True,
        "content": {
            "application/json": {
                "schema": TaskComplete.model_json_schema()
            }
        }
    },
    "responses": {
    422: {
        "description": "Validation errors",
        "content": {
            "application/json": {
                "schema": APIValidationError.model_json_schema()
            }
        }
    }
}
})
async def complete_task(
    task_id: UUID,
    request: Request,
    db: Session = Depends(get_db),
):
    task = db.get(Task, task_id)

    if task is None:
        raise HTTPException(
            status_code=404,
            detail="Task not found",
        )

    if task.status == TaskStatus.COMPLETED:
        raise HTTPException(
            status_code=409,
            detail="Task is already completed",
        )

    raw_payload = await get_request_payload(request)
    errors = []

    # Schema validation
    payload = None

    try:
        payload = TaskComplete.model_validate(raw_payload)
    except ValidationError as exc:
        errors.extend(format_validation_errors(exc))

    # Caregiver existence
    caregiver_id = get_valid_uuid(raw_payload.get("completed_by_id"))
    caregiver = None

    if caregiver_id is not None:
        caregiver = db.get(Caregiver, caregiver_id)

        if caregiver is None:
            errors.append({
                "field": "completed_by_id",
                "message": "Caregiver not found.",
            })

    # Caregiver-recipient relationship
    if caregiver is not None:
        if not caregiver_belongs_to_recipient(
            db,
            caregiver_id,
            task.recipient_id,
        ):
            errors.append({
                "field": "completed_by_id",
                "message": "This caregiver is not linked to this recipient.",
            })

    raise_validation_errors(errors)

    result = db.execute(
        update(Task)
        .where(
            Task.id == task_id,
            Task.status == TaskStatus.PENDING,
        )
        .values(
            status=TaskStatus.COMPLETED,
            completed_by_id=payload.completed_by_id,
            completed_at=datetime.now(timezone.utc),
        )
    )

    if result.rowcount == 0:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Task is already completed",
        )

    db.commit()
    db.refresh(task)

    return task


# -------------------------
# Today
# -------------------------

@router.get("/today", response_model=TodayResponse)
def get_today(db: Session = Depends(get_db)):
    today = datetime.now(timezone.utc).date()
    tasks = db.query(Task).all()

    buckets = categorize_tasks(tasks)

    return TodayResponse(
        date=today,
        overdue=buckets["overdue"],
        due=buckets["due"],
        done=buckets["done"],
    )