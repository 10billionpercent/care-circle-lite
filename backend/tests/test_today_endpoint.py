
from datetime import datetime, timezone, timedelta
from uuid import uuid4

import task_utils
import routers.tasks as tasks_router

from models import CareRecipient, Caregiver, Task, TaskStatus, TaskType


FIXED_NOW = datetime(2026, 11, 28, 12, 0, tzinfo=timezone.utc)


class FrozenDateTime(datetime):
    @classmethod
    def now(cls, tz=None):
        if tz:
            return FIXED_NOW.astimezone(tz)

        return FIXED_NOW.replace(tzinfo=None)


def seed_today_data(db):
    recipient = CareRecipient(
        id=uuid4(),
        name="Test Recipient",
    )

    caregiver = Caregiver(
        id=uuid4(),
        name="Test Caregiver",
    )

    db.add_all([recipient, caregiver])
    db.flush()

    overdue_task = Task(
        id=uuid4(),
        recipient_id=recipient.id,
        assigned_to_id=caregiver.id,
        title="Overdue task",
        description=None,
        task_type=TaskType.OTHER,
        due_at=FIXED_NOW - timedelta(hours=1),
        status=TaskStatus.PENDING,
    )

    due_task = Task(
        id=uuid4(),
        recipient_id=recipient.id,
        assigned_to_id=caregiver.id,
        title="Due today",
        description=None,
        task_type=TaskType.OTHER,
        due_at=FIXED_NOW + timedelta(hours=2),
        status=TaskStatus.PENDING,
    )

    completed_task = Task(
        id=uuid4(),
        recipient_id=recipient.id,
        assigned_to_id=caregiver.id,
        completed_by_id=caregiver.id,
        title="Completed today",
        description=None,
        task_type=TaskType.OTHER,
        due_at=FIXED_NOW - timedelta(hours=2),
        status=TaskStatus.COMPLETED,
        completed_at=FIXED_NOW - timedelta(minutes=30),
    )

    db.add_all([overdue_task, due_task, completed_task])
    db.commit()

    return overdue_task, due_task, completed_task


def test_today_endpoint_returns_correct_groups(client, db, monkeypatch):
    monkeypatch.setattr(task_utils, "datetime", FrozenDateTime)
    monkeypatch.setattr(tasks_router, "datetime", FrozenDateTime)

    overdue_task, due_task, completed_task = seed_today_data(db)

    response = client.get("/tasks/today")

    assert response.status_code == 200

    data = response.json()

    assert data["date"] == "2026-11-28"

    assert len(data["overdue"]) == 1
    assert data["overdue"][0]["id"] == str(overdue_task.id)

    assert len(data["due"]) == 1
    assert data["due"][0]["id"] == str(due_task.id)

    assert len(data["done"]) == 1
    assert data["done"][0]["id"] == str(completed_task.id)
