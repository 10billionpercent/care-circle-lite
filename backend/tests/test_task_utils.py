
from datetime import datetime, timezone, timedelta
from uuid import uuid4

import task_utils
from models import Task, TaskStatus, TaskType


FIXED_NOW = datetime(2026, 11, 28, 12, 0, tzinfo=timezone.utc)


class FrozenDateTime(datetime):
    @classmethod
    def now(cls, tz=None):
        if tz:
            return FIXED_NOW.astimezone(tz)

        return FIXED_NOW.replace(tzinfo=None)


def make_task(
    *,
    due_at,
    status=TaskStatus.PENDING,
    completed_at=None,
    title="Test task",
):
    return Task(
        id=uuid4(),
        recipient_id=uuid4(),
        title=title,
        description=None,
        task_type=TaskType.OTHER,
        due_at=due_at,
        status=status,
        completed_at=completed_at,
    )


def test_categorize_overdue_tasks(monkeypatch):
    monkeypatch.setattr(task_utils, "datetime", FrozenDateTime)

    task = make_task(
        due_at=FIXED_NOW - timedelta(hours=2),
    )

    result = task_utils.categorize_tasks([task])

    assert task in result["overdue"]
    assert result["due"] == []
    assert result["done"] == []


def test_categorize_tasks_due_today(monkeypatch):
    monkeypatch.setattr(task_utils, "datetime", FrozenDateTime)

    task = make_task(
        due_at=FIXED_NOW + timedelta(hours=2),
    )

    result = task_utils.categorize_tasks([task])

    assert result["overdue"] == []
    assert task in result["due"]
    assert result["done"] == []


def test_categorize_completed_today(monkeypatch):
    monkeypatch.setattr(task_utils, "datetime", FrozenDateTime)

    task = make_task(
        due_at=FIXED_NOW - timedelta(hours=5),
        status=TaskStatus.COMPLETED,
        completed_at=FIXED_NOW - timedelta(hours=1),
    )

    result = task_utils.categorize_tasks([task])

    assert result["overdue"] == []
    assert result["due"] == []
    assert task in result["done"]


def test_completed_yesterday_is_not_in_today_buckets(monkeypatch):
    monkeypatch.setattr(task_utils, "datetime", FrozenDateTime)

    task = make_task(
        due_at=FIXED_NOW - timedelta(days=2),
        status=TaskStatus.COMPLETED,
        completed_at=FIXED_NOW - timedelta(days=1),
    )

    result = task_utils.categorize_tasks([task])

    assert task not in result["overdue"]
    assert task not in result["due"]
    assert task not in result["done"]


def test_future_task_is_not_in_today_buckets(monkeypatch):
    monkeypatch.setattr(task_utils, "datetime", FrozenDateTime)

    task = make_task(
        due_at=FIXED_NOW + timedelta(days=2),
    )

    result = task_utils.categorize_tasks([task])

    assert task not in result["overdue"]
    assert task not in result["due"]
    assert task not in result["done"]


def test_task_due_exactly_now_is_not_overdue(monkeypatch):
    monkeypatch.setattr(task_utils, "datetime", FrozenDateTime)

    task = make_task(
        due_at=FIXED_NOW,
    )

    result = task_utils.categorize_tasks([task])

    assert task not in result["overdue"]
    assert task in result["due"]
