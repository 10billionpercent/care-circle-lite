
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from uuid import uuid4
from datetime import datetime, timezone, timedelta

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from conftest import TestingSessionLocal, test_engine
from database import get_db
from main import app
from models import (
    CareRecipient,
    Caregiver,
    Task,
    TaskStatus,
    TaskType,
)


def test_two_caregivers_cannot_complete_same_task_simultaneously(
    monkeypatch,
):
    recipient_id = uuid4()
    caregiver_a_id = uuid4()
    caregiver_b_id = uuid4()
    task_id = uuid4()

    setup_db = TestingSessionLocal()

    recipient = CareRecipient(
        id=recipient_id,
        name="Race Test Recipient",
    )

    caregiver_a = Caregiver(
        id=caregiver_a_id,
        name="Caregiver A",
    )

    caregiver_b = Caregiver(
        id=caregiver_b_id,
        name="Caregiver B",
    )

    recipient.caregivers.extend([caregiver_a, caregiver_b])

    task = Task(
        id=task_id,
        recipient_id=recipient_id,
        title="Race Test Task",
        description=None,
        task_type=TaskType.OTHER,
        due_at=datetime.now(timezone.utc) + timedelta(days=1),
        status=TaskStatus.PENDING,
    )

    setup_db.add_all([recipient, caregiver_a, caregiver_b, task])
    setup_db.commit()
    setup_db.close()

    # Both requests must reach the pending-task read before either proceeds.
    barrier = Barrier(2)

    original_get = Session.get

    def synchronized_get(self, entity, ident, *args, **kwargs):
        result = original_get(self, entity, ident, *args, **kwargs)

        if (
            entity is Task
            and ident == task_id
            and result is not None
            and result.status == TaskStatus.PENDING
        ):
            barrier.wait(timeout=10)

        return result

    monkeypatch.setattr(Session, "get", synchronized_get)

    def override_get_db():
        session = TestingSessionLocal()

        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = override_get_db

    def complete_task(caregiver_id):
        with TestClient(app) as client:
            return client.post(
                f"/tasks/{task_id}/complete",
                json={
                    "completed_by_id": str(caregiver_id),
                },
            )

    try:
        with ThreadPoolExecutor(max_workers=2) as executor:
            future_a = executor.submit(
                complete_task,
                caregiver_a_id,
            )

            future_b = executor.submit(
                complete_task,
                caregiver_b_id,
            )

            response_a = future_a.result(timeout=15)
            response_b = future_b.result(timeout=15)

        successful_responses = [
            response
            for response in [response_a, response_b]
            if response.status_code == 200
        ]

        conflict_responses = [
            response
            for response in [response_a, response_b]
            if response.status_code == 409
        ]

        # Desired behavior: exactly one caregiver wins.
        assert len(successful_responses) == 1
        assert len(conflict_responses) == 1

        final_db = TestingSessionLocal()

        try:
            final_task = final_db.get(Task, task_id)

            assert final_task.status == TaskStatus.COMPLETED
            assert final_task.completed_by_id in {
                caregiver_a_id,
                caregiver_b_id,
            }

        finally:
            final_db.close()

    finally:
        app.dependency_overrides.clear()

        cleanup_db = TestingSessionLocal()

        try:
            cleanup_db.query(Task).filter(
                Task.id == task_id
            ).delete()

            cleanup_db.query(CareRecipient).filter(
                CareRecipient.id == recipient_id
            ).delete()

            cleanup_db.query(Caregiver).filter(
                Caregiver.id.in_([
                    caregiver_a_id,
                    caregiver_b_id,
                ])
            ).delete()

            cleanup_db.commit()

        finally:
            cleanup_db.close()
