from datetime import date, datetime, timedelta, timezone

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
        recipient = CareRecipient(
            name="Fumiko Honda",
            date_of_birth=date(1954, 3, 14),
            medical_conditions="Arthritis, hypertension",
            allergies="Peanuts",
            care_guide=(
                "Has reduced mobility and prefers home-cooked meals. "
                "May need assistance with errands and appointments."
            ),
        )
        db.add(recipient)
        db.flush()

        # Caregivers
        caregiver_profiles = [
            {
                "name": "Kyo Sohma",
                "occupation": "Mechanic",
                "availability": (
                    "Works at an auto repair shop during the day. "
                    "Usually available in the evenings, but may have "
                    "occasional overtime."
                ),
                "strengths": (
                    "Prefers practical, hands-on tasks and errands. "
                    "Avoid scheduling tasks during workshop hours."
                ),
            },
            {
                "name": "Tohru Honda",
                "occupation": "Doctor",
                "availability": (
                    "Works hospital shifts. Availability varies depending "
                    "on shift timings. Usually able to help on some "
                    "weekday evenings or days off."
                ),
                "strengths": (
                    "Comfortable helping with appointments and health-related "
                    "coordination, but should not be assumed to be available "
                    "just because of her profession."
                ),
            },
            {
                "name": "Yuki Honda",
                "occupation": "Chef",
                "availability": (
                    "Restaurant kitchen shifts can be demanding. "
                    "Usually has more availability on selected mornings "
                    "or days off."
                ),
                "strengths": (
                    "Enjoys preparing meals and planning food-related tasks. "
                    "Needs advance notice for commitments."
                ),
            },
            {
                "name": "Machi Kuragi",
                "occupation": "Master's student",
                "availability": (
                    "Balances coursework, research and deadlines. "
                    "Generally available during selected evenings, "
                    "but availability varies during busy academic periods."
                ),
                "strengths": (
                    "Prefers manageable tasks with predictable timings "
                    "and advance notice."
                ),
            },
            {
                "name": "Ayame Sohma",
                "occupation": "Actor",
                "availability": (
                    "Has irregular work hours due to rehearsals, shoots "
                    "and other professional commitments. Availability "
                    "changes week to week."
                ),
                "strengths": (
                    "Can help with errands when his schedule permits. "
                    "Confirm availability before assigning time-sensitive tasks."
                ),
            },
            {
                "name": "Akito Sohma",
                "occupation": "Real estate investor & property manager",
                "availability": (
                    "Generally flexible schedule, but availability can change "
                    "unexpectedly due to tenant issues or property-related matters."
                ),
                "strengths": (
                    "Handles property operations and tenant matters. Can help "
                    "with planned tasks but may have unexpected commitments."
                ),
            },
        ]

        caregivers = {}

        for profile in caregiver_profiles:
            caregiver = Caregiver(**profile)
            db.add(caregiver)
            db.flush()

            caregivers[caregiver.name] = caregiver

            # Link caregiver to Fumiko
            recipient.caregivers.append(caregiver)

        now = datetime.now(timezone.utc)

        # Tasks distributed across past, today, and future
        seed_tasks = [
            {
                "title": "Pick up medication",
                "description": "Collect Fumiko's prescription from the pharmacy.",
                "task_type": TaskType.MEDICATION,
                "due_at": now - timedelta(days=1, hours=2),
                "assigned_to": "Kyo Sohma",
                "status": TaskStatus.PENDING,
            },
            {
                "title": "Doctor's appointment",
                "description": "Accompany Fumiko to her scheduled check-up.",
                "task_type": TaskType.APPOINTMENT,
                "due_at": now + timedelta(days=2, hours=3),
                "assigned_to": "Tohru Honda",
                "status": TaskStatus.PENDING,
            },
            {
                "title": "Prepare lunch",
                "description": "Prepare lunch and make sure Fumiko has eaten.",
                "task_type": TaskType.OTHER,
                "due_at": now + timedelta(hours=2),
                "assigned_to": "Yuki Honda",
                "status": TaskStatus.PENDING,
            },
            {
                "title": "Daily check-in",
                "description": "Check in with Fumiko and see how she is feeling.",
                "task_type": TaskType.CHECK_IN,
                "due_at": now + timedelta(days=1),
                "assigned_to": "Machi Kuragi",
                "status": TaskStatus.PENDING,
            },
            {
                "title": "Evening medication",
                "description": "Help Fumiko take her evening medication.",
                "task_type": TaskType.MEDICATION,
                "due_at": now - timedelta(days=1, hours=1),
                "assigned_to": "Akito Sohma",
                "status": TaskStatus.COMPLETED,
                "completed_by": "Akito Sohma",
                "completed_at": now - timedelta(days=1),
            },
            {
                "title": "Buy groceries",
                "description": "Pick up fresh groceries for the household.",
                "task_type": TaskType.OTHER,
                "due_at": now - timedelta(days=2),
                "assigned_to": "Ayame Sohma",
                "status": TaskStatus.COMPLETED,
                "completed_by": "Ayame Sohma",
                "completed_at": now - timedelta(days=2),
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
