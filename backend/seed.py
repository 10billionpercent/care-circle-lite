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
                "May need assistance with errands and appointments. "
                "A retired physician who occasionally advises her family "
                "on health matters, but now needs support with her own care."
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
                "occupation": "Consultant Physician",
                "availability": (
                    "Works as a consultant physician with a demanding "
                    "schedule. Availability varies depending on consultations "
                    "and hospital commitments. Usually able to help on "
                    "some weekday evenings or days off."
                ),
                "strengths": (
                    "Fumiko's granddaughter. Helps coordinate medical "
                    "appointments and understand care requirements. Her "
                    "medical background is helpful, but her availability "
                    "should not be assumed based on her profession."
                ),
            },
            {
                "name": "Yuki Honda",
                "occupation": "Tiffin Service Owner",
                "availability": (
                    "Runs a popular home-style tiffin service. Busy with "
                    "meal preparation, menu planning, orders and deliveries, "
                    "especially during lunch hours. Usually has more "
                    "availability outside business hours or on lighter days."
                ),
                "strengths": (
                    "Fumiko's grandchild and runs a well-loved tiffin "
                    "service featuring home-style meals. Fumiko helped "
                    "develop several family recipes and still offers "
                    "cooking advice. Yuki can help with meal planning "
                    "and food-related tasks, but business commitments "
                    "may limit availability."
                ),
            },
            {
                "name": "Machi Kuragi",
                "occupation": "Master's Student",
                "availability": (
                    "Balances coursework, research and deadlines. "
                    "Generally available during selected evenings, "
                    "but availability varies during busy academic periods."
                ),
                "strengths": (
                    "Prefers manageable tasks with predictable timings "
                    "and advance notice. Can help organize household "
                    "requirements, appointments and routine tasks."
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
                    "Can help with errands, shopping and occasional "
                    "household tasks when his schedule permits. Confirm "
                    "availability before assigning time-sensitive tasks."
                ),
            },
            {
                "name": "Akito Sohma",
                "occupation": "Real Estate Investor & Property Manager",
                "availability": (
                    "Generally flexible, but availability can change "
                    "unexpectedly due to tenant issues, property-related "
                    "matters and business commitments."
                ),
                "strengths": (
                    "Coordinates household finances and care-related "
                    "expenses. Keeps track of recurring payments, helps "
                    "plan for upcoming medical and household costs, and "
                    "handles financial arrangements when needed. Can help "
                    "organize budgeting for Fumiko's ongoing care."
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

        seed_tasks = [
            {
                "title": "Pick up medication",
                "description": "Collect Fumiko's prescription from the pharmacy.",
                "task_type": TaskType.MEDICATION,
                "due_at": now - timedelta(hours=2),
                "assigned_to": "Kyo Sohma",
                "status": TaskStatus.PENDING,
            },
            {
                "title": "Doctor's appointment",
                "description": (
                    "Accompany Fumiko to her scheduled check-up. "
                    "Tohru can help coordinate any follow-up care."
                ),
                "task_type": TaskType.APPOINTMENT,
                "due_at": now + timedelta(hours=3),
                "assigned_to": "Tohru Honda",
                "status": TaskStatus.PENDING,
            },
            {
                "title": "Arrange lunch for Fumiko",
                "description": (
                    "Make sure Fumiko has lunch. Yuki may arrange a meal "
                    "from the tiffin kitchen or coordinate with the family "
                    "depending on the day's orders."
                ),
                "task_type": TaskType.OTHER,
                "due_at": now + timedelta(hours=1),
                "assigned_to": "Yuki Honda",
                "status": TaskStatus.PENDING,
            },
            {
                "title": "Daily check-in",
                "description": (
                    "Check in with Fumiko and see how she is feeling "
                    "and whether she needs anything."
                ),
                "task_type": TaskType.CHECK_IN,
                "due_at": now + timedelta(hours=4),
                "assigned_to": "Machi Kuragi",
                "status": TaskStatus.PENDING,
            },
            {
                "title": "Evening medication",
                "description": "Help Fumiko take her evening medication.",
                "task_type": TaskType.MEDICATION,
                "due_at": now - timedelta(hours=1),
                "assigned_to": "Akito Sohma",
                "status": TaskStatus.COMPLETED,
                "completed_by": "Akito Sohma",
                "completed_at": now,
            },
            {
                "title": "Buy groceries",
                "description": (
                    "Pick up fresh groceries and household essentials "
                    "for Fumiko."
                ),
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