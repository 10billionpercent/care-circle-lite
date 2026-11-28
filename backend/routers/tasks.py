from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import (
    Caregiver,
    CareRecipient,
    Task,
    TaskStatus,
    recipient_caregivers,
)
from schemas import TaskCreate, TaskUpdate, TaskComplete, TaskResponse, TodayResponse


router = APIRouter(prefix="/tasks", tags=["Tasks"])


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


@router.post("/", response_model=TaskResponse, status_code=201)
def create_task(payload: TaskCreate, db: Session = Depends(get_db)):
    recipient = db.get(CareRecipient, payload.recipient_id)

    if recipient is None:
        raise HTTPException(status_code=404, detail="Recipient not found")

    if payload.assigned_to_id is not None:
        caregiver = db.get(Caregiver, payload.assigned_to_id)

        if caregiver is None:
            raise HTTPException(status_code=404, detail="Caregiver not found")

        if not caregiver_belongs_to_recipient(
            db,
            payload.assigned_to_id,
            payload.recipient_id,
        ):
            raise HTTPException(
                status_code=400,
                detail="Caregiver is not linked to this recipient",
            )

    task = Task(**payload.model_dump())

    db.add(task)
    db.commit()
    db.refresh(task)

    return task


@router.get("/", response_model=list[TaskResponse])
def list_tasks(
    recipient_id: UUID | None = None,
    db: Session = Depends(get_db),
):
    query = db.query(Task)

    if recipient_id is not None:
        query = query.filter(Task.recipient_id == recipient_id)

    return query.order_by(Task.due_at).all()


@router.patch("/{task_id}", response_model=TaskResponse)
def update_task(
    task_id: UUID,
    payload: TaskUpdate,
    db: Session = Depends(get_db),
):
    task = db.get(Task, task_id)

    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")

    updates = payload.model_dump(exclude_unset=True)

    if "assigned_to_id" in updates and updates["assigned_to_id"] is not None:
        caregiver = db.get(Caregiver, updates["assigned_to_id"])

        if caregiver is None:
            raise HTTPException(status_code=404, detail="Caregiver not found")

        if not caregiver_belongs_to_recipient(
            db,
            updates["assigned_to_id"],
            task.recipient_id,
        ):
            raise HTTPException(
                status_code=400,
                detail="Caregiver is not linked to this recipient",
            )

    for field, value in updates.items():
        setattr(task, field, value)

    db.commit()
    db.refresh(task)

    return task


@router.post("/{task_id}/complete", response_model=TaskResponse)
def complete_task(
    task_id: UUID,
    payload: TaskComplete,
    db: Session = Depends(get_db),
):
    task = db.get(Task, task_id)

    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")

    if task.status == TaskStatus.COMPLETED:
        raise HTTPException(status_code=409, detail="Task is already completed")

    caregiver = db.get(Caregiver, payload.completed_by_id)

    if caregiver is None:
        raise HTTPException(status_code=404, detail="Caregiver not found")

    if not caregiver_belongs_to_recipient(
        db,
        payload.completed_by_id,
        task.recipient_id,
    ):
        raise HTTPException(
            status_code=400,
            detail="Caregiver is not linked to this recipient",
        )

    task.status = TaskStatus.COMPLETED
    task.completed_by_id = payload.completed_by_id
    task.completed_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(task)

    return task


@router.get("/today", response_model=TodayResponse)
def get_today(db: Session = Depends(get_db)):
    now = datetime.now(timezone.utc)
    today = now.date()

    tasks = db.query(Task).all()

    overdue = []
    due = []
    done = []

    for task in tasks:
        if task.status == TaskStatus.COMPLETED:
            if task.completed_at and task.completed_at.date() == today:
                done.append(task)

        elif task.due_at < now:
            overdue.append(task)

        elif task.due_at.date() == today:
            due.append(task)

    return TodayResponse(
        date=today,
        overdue=overdue,
        due=due,
        done=done,
    )
