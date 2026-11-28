from datetime import datetime, timezone

from models import Task, TaskStatus


def categorize_tasks(tasks: list[Task]):
    now = datetime.now(timezone.utc)
    today = now.date()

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

    return {
        "overdue": overdue,
        "due": due,
        "done": done,
    }