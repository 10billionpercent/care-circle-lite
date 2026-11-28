
from datetime import datetime, timedelta, timezone

from database import SessionLocal
from models import CareRecipient, Caregiver, Task, TaskStatus, TaskType


def seed():
    db = SessionLocal()

    try:
        # Seed only if the database is completely empty
        has_data = (
            db.query(CareRecipient).first()
            or db.query(Caregiver).first()
            or db.query(Task).first()
        )

        if has_data:
            print("Database already contains data. Skipping seed.")
            return

        # Care recipient
        recipient = CareRecipient(name="Sayo Honda")
        db.add(recipient)
        db.flush()

        # Caregivers
        caregiver_names = [
            "Kyo Sohma",
            "Tohru Honda",
            "Yuki Sohma",
            "Machi Kuragi",
            "Ayame Sohma",
            "Akito Sohma",
        ]

        caregivers = {}

        for name in caregiver_names:
            caregiver = Caregiver(name=name)
            db.add(caregiver)
            db.flush()

            caregivers[name] = caregiver

            # Link caregiver to Sayo
            recipient.caregivers.append(caregiver)

        now = datetime.now(timezone.utc)

        seed_tasks = [
            {
                "title": "Pick up medication",
                "description": "Collect Sayo's prescription from the pharmacy.",
                "task_type": TaskType.MEDICATION,
                "due_at": now - timedelta(hours=2),
                "assigned_to": "Kyo Sohma",
                "status": TaskStatus.PENDING,
            },
            {
                "title": "Doctor's appointment",
                "description": "Accompany Sayo to her scheduled check-up.",
                "task_type": TaskType.APPOINTMENT,
                "due_at": now + timedelta(hours=3),
                "assigned_to": "Yuki Sohma",
                "status": TaskStatus.PENDING,
            },
            {
                "title": "Prepare lunch",
                "description": "Prepare lunch and make sure Sayo has eaten.",
                "task_type": TaskType.OTHER,
                "due_at": now + timedelta(hours=1),
                "assigned_to": "Tohru Honda",
                "status": TaskStatus.PENDING,
            },
            {
                "title": "Daily check-in",
                "description": "Check in with Sayo and see how she is feeling.",
                "task_type": TaskType.CHECK_IN,
                "due_at": now + timedelta(hours=4),
                "assigned_to": "Machi Kuragi",
                "status": TaskStatus.PENDING,
            },
            {
                "title": "Evening medication",
                "description": "Help Sayo take her evening medication.",
                "task_type": TaskType.MEDICATION,
                "due_at": now - timedelta(hours=1),
                "assigned_to": "Akito Sohma",
                "status": TaskStatus.COMPLETED,
                "completed_by": "Akito Sohma",
                "completed_at": now,
            },
            {
                "title": "Buy groceries",
                "description": "Pick up fresh groceries for the household.",
                "task_type": TaskType.OTHER,
                "due_at": now - timedelta(minutes=30),
                "assigned_to": "Ayame Sohma",
                "status": TaskStatus.COMPLETED,
                "completed_by": "Ayame Sohma",
                "completed_at": now,
            },
        ]

        for task_data in seed_tasks:
            assigned_to = caregivers[task_data["assigned_to"]]

            task = Task(
                recipient_id=recipient.id,
                assigned_to_id=assigned_to.id,
                title=task_data["title"],
                description=task_data["description"],
                task_type=task_data["task_type"],
                due_at=task_data["due_at"],
                status=task_data["status"],
            )

            if task_data["status"] == TaskStatus.COMPLETED:
                completed_by = caregivers[task_data["completed_by"]]
                task.completed_by_id = completed_by.id
                task.completed_at = task_data["completed_at"]

            db.add(task)

        db.commit()

        print("🌸 Furuba family seeded successfully!")

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


if __name__ == "__main__":
    seed()
