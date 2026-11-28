import json
import time
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import desc 
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database import get_db
from ai.config import client, MODEL
from ai.prompts import SYSTEM_PROMPT
from ai.context_builder import build_context
from models import AIInteraction
from schemas import AIInteractionLog, AIInteractionDetail


router = APIRouter(prefix="/assistant", tags=["Assistant"])


class AskRequest(BaseModel):
    recipient_id: UUID
    question: str


@router.post("/ask")
def ask(request: AskRequest, db: Session = Depends(get_db)):
    try:
        context = build_context(db, request.recipient_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))

    messages = [
        {
            "role": "system",
            "content": SYSTEM_PROMPT,
        },
        {
            "role": "user",
            "content": (
                f"Care context:\n{json.dumps(context, indent=2)}\n\n"
                f"Question: {request.question}"
            ),
        },
    ]

    def generate():
        start_time = time.perf_counter()
        answer_parts = []

        try:
            stream = client.chat.completions.create(
                model=MODEL,
                messages=messages,
                stream=True,
            )

            for chunk in stream:
                content = chunk.choices[0].delta.content

                if content:
                    answer_parts.append(content)

                    yield (
                        "event: token\n"
                        f"data: {json.dumps({'text': content})}\n\n"
                    )

            answer = "".join(answer_parts)
            latency_ms = int((time.perf_counter() - start_time) * 1000)

            interaction = AIInteraction(
                question=request.question,
                context=context,
                answer=answer,
                model=MODEL,
                latency_ms=latency_ms,
            )

            db.add(interaction)
            db.commit()

            yield (
                "event: done\n"
                f"data: {json.dumps({'latency_ms': latency_ms})}\n\n"
            )

        except Exception:
            db.rollback()

            yield (
                "event: error\n"
                f"data: {json.dumps({'message': 'Unable to generate a response.'})}\n\n"
            )

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )

@router.get("/logs", response_model=list[AIInteractionLog])
def get_interaction_logs(
    db: Session = Depends(get_db),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
):
    logs = (
        db.query(AIInteraction)
        .order_by(desc(AIInteraction.created_at))
        .offset(offset)
        .limit(limit)
        .all()
    )

    return logs

@router.get("/logs/{interaction_id}", response_model=AIInteractionDetail)
def get_interaction_log(
    interaction_id: UUID,
    db: Session = Depends(get_db),
):
    interaction = db.get(AIInteraction, interaction_id)

    if interaction is None:
        raise HTTPException(
            status_code=404,
            detail="AI interaction log not found.",
        )

    return interaction