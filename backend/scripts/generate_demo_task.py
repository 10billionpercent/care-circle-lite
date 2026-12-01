# scripts/generate_demo_task.py

import json
import os
import urllib.request
import urllib.error
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

API_URL = os.environ["CARE_CIRCLE_API_URL"].rstrip("/")
GROQ_API_KEY = os.environ["GROQ_API_KEY"]
GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")

IST = ZoneInfo("Asia/Kolkata")
today = datetime.now(IST).date()
marker = f"[Daily demo task: {today.isoformat()}]"


def api_request(path, method="GET", payload=None):
    url = f"{API_URL}{path}"

    headers = {"Content-Type": "application/json"}
    data = json.dumps(payload).encode() if payload is not None else None

    req = urllib.request.Request(
        url,
        data=data,
        headers=headers,
        method=method,
    )

    with urllib.request.urlopen(req, timeout=30) as response:
        body = response.read()

        if not body:
            return None

        return json.loads(body)


def get_groq_task(context):
    prompt = f"""
Generate exactly one realistic, simple care task for a caregiving coordination app.

Care context:
{json.dumps(context, indent=2)}

Requirements:
- Be practical and specific.
- Do not invent medical dosages or change treatment instructions.
- Prefer routine care, check-ins, hydration, comfort, appointments,
  or tasks explicitly supported by the provided care context.
- The task should be appropriate for today.
- Choose task_type from: medication, appointment, check_in, other.
- Keep the title short.
- Description should be 1-2 sentences.
- Return ONLY valid JSON in this format:

{{
  "title": "Task title",
  "description": "Task description",
  "task_type": "check_in"
}}
"""

    body = {
        "model": GROQ_MODEL,
        "messages": [
            {
                "role": "system",
                "content": "You generate safe, realistic caregiving tasks. Return valid JSON only.",
            },
            {
                "role": "user",
                "content": prompt,
            },
        ],
        "temperature": 0.7,
    }

    request = urllib.request.Request(
        "https://api.groq.com/openai/v1/chat/completions",
        data=json.dumps(body).encode(),
        headers={
            "Authorization": f"Bearer {GROQ_API_KEY}",
            "Content-Type": "application/json",
        },
        method="POST",
    )

    with urllib.request.urlopen(request, timeout=60) as response:
        result = json.loads(response.read())

    content = result["choices"][0]["message"]["content"]

    # Be tolerant of models that wrap JSON in markdown fences.
    content = content.strip().removeprefix("```json").removesuffix("```").strip()

    return json.loads(content)


FALLBACK_TASKS = [
    {
        "title": "Check in and offer water",
        "description": "Check how today is going and offer a glass of water.",
        "task_type": "check_in",
    },
    {
        "title": "Help with a comfortable walk",
        "description": "Offer support for a short walk if comfortable and appropriate today.",
        "task_type": "other",
    },
    {
        "title": "Check today's appointment plan",
        "description": "Review whether there are any appointments or errands planned for today.",
        "task_type": "appointment",
    },
    {
        "title": "Check comfort and wellbeing",
        "description": "Ask how the recipient is feeling and whether anything is needed.",
        "task_type": "check_in",
    },
]


def main():
    print(f"Generating demo task for {today}...")

    recipients = api_request("/recipients/")
    caregivers = api_request("/caregivers/")

    if not recipients:
        raise RuntimeError("No care recipients found in the live API.")

    # Use the first recipient for the demo.
    recipient = recipients[0]
    recipient_id = recipient["id"]

    existing_tasks = api_request(f"/tasks/?recipient_id={recipient_id}")

    # Idempotency: don't create another task for today's workflow run.
    if any(marker in (task.get("description") or "") for task in existing_tasks):
        print("Today's demo task already exists. Skipping.")
        return

    context = {
        "recipient": recipient,
        "caregivers": caregivers,
        "existing_tasks": existing_tasks,
    }

    try:
        generated = get_groq_task(context)
        print("Generated task using Groq.")
    except Exception as exc:
        print(f"Groq failed: {exc}")
        print("Using fallback task instead.")

        generated = FALLBACK_TASKS[today.day % len(FALLBACK_TASKS)]

    allowed_types = {"medication", "appointment", "check_in", "other"}

    if generated.get("task_type") not in allowed_types:
        generated["task_type"] = "other"

    if not generated.get("title") or not generated.get("description"):
        raise ValueError("Generated task is missing title or description.")

    # Schedule it a few hours into the future, so the API's future-date
    # validation still succeeds even when the workflow runs late.
    due_at = datetime.now(IST) + timedelta(hours=3)

    payload = {
        "recipient_id": recipient_id,
        "assigned_to_id": None,
        "title": generated["title"].strip(),
        "description": f"{generated['description'].strip()}\n\n{marker}",
        "task_type": generated["task_type"],
        "due_at": due_at.isoformat(),
    }

    created = api_request("/tasks/", method="POST", payload=payload)

    print("Demo task created successfully!")
    print(f"Title: {created.get('title', payload['title'])}")
    print(f"Recipient: {recipient.get('name', 'Unknown')}")


if __name__ == "__main__":
    main()