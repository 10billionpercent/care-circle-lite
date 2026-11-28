from uuid import UUID

from sqlalchemy.orm import Session

from models import CareRecipient
from task_utils import categorize_tasks


def build_context(db: Session, recipient_id: UUID) -> dict:
    recipient = db.get(CareRecipient, recipient_id)

    if recipient is None:
        raise ValueError("Care recipient not found")

    caregivers = [
        {
            "id": str(caregiver.id),
            "name": caregiver.name,
            "occupation": caregiver.occupation,
            "availability": caregiver.availability,
            "strengths": caregiver.strengths,
        }
        for caregiver in recipient.caregivers
    ]

    tasks = [
        {
            "id": str(task.id),
            "title": task.title,
            "description": task.description,
            "type": task.task_type.value,
            "status": task.status.value,
            "due_at": task.due_at.isoformat(),
            "completed_at": (
                task.completed_at.isoformat()
                if task.completed_at
                else None
            ),
            "assigned_to": (
                task.assigned_to.name
                if task.assigned_to
                else None
            ),
            "completed_by": (
                task.completed_by.name
                if task.completed_by
                else None
            ),
        }
        for task in recipient.tasks
    ]

    today_buckets = categorize_tasks(recipient.tasks)

    return {
        "recipient": {
            "id": str(recipient.id),
            "name": recipient.name,
            "date_of_birth": (
                recipient.date_of_birth.isoformat()
                if recipient.date_of_birth
                else None
            ),
            "medical_conditions": recipient.medical_conditions,
            "allergies": recipient.allergies,
            "care_guide": recipient.care_guide,
        },
        "caregivers": caregivers,
        "tasks": tasks,
        "today": {
            "overdue": [
                task.title for task in today_buckets["overdue"]
            ],
            "due": [
                task.title for task in today_buckets["due"]
            ],
            "done": [
                task.title for task in today_buckets["done"]
            ],
        },
    }