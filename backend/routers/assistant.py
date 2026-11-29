import json
import time
from uuid import UUID
from pydantic import BaseModel
from sqlalchemy.exc import IntegrityError

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy import desc
from sqlalchemy.orm import Session
import logging
from datetime import datetime
from zoneinfo import ZoneInfo

from database import get_db
from ai.config import client, MODELS
from ai.prompts import SYSTEM_PROMPT, ENCOURAGEMENT_PROMPT
from ai.context_builder import build_context
from models import AIInteraction, EncouragementCache
from schemas import AIInteractionLog, AIInteractionDetail, EncouragementResponse


router = APIRouter(prefix="/assistant", tags=["Assistant"])


class AskRequest(BaseModel):
    recipient_id: UUID
    question: str


def is_retryable_error(exc: Exception) -> bool:
    """Determine whether trying another model could help."""

    status_code = getattr(exc, "status_code", None)

    if status_code == 429 or (status_code and status_code >= 500):
        return True

    retryable_errors = {
        "APIConnectionError",
        "APITimeoutError",
        "InternalServerError",
        "RateLimitError",
        "NotFoundError",
    }

    return type(exc).__name__ in retryable_errors


@router.post(
    "/ask",
    responses={
        200: {
            "description": "Server-sent event stream",
            "content": {
                "text/event-stream": {
                    "schema": {
                        "type": "string",
                            "description": "SSE stream containing token, error, and done events."
                    }
                }
            }
        }
    },
)   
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
        selected_model = None

        for model in MODELS:
            model_answer_parts = []

            try:
                stream = client.chat.completions.create(
                    model=model,
                    messages=messages,
                    stream=True,
                )

                for chunk in stream:
                    content = chunk.choices[0].delta.content

                    if content:
                        model_answer_parts.append(content)

                        yield (
                            "event: token\n"
                            f"data: {json.dumps({'text': content})}\n\n"
                        )

                # The model completed successfully
                answer_parts = model_answer_parts
                selected_model = model
                break

            except Exception as exc:
                # If this model already produced tokens, we cannot safely
                # switch models without duplicating or contradicting output.
                logging.exception("Model %s failed", model)
                if model_answer_parts:
                    break

                if not is_retryable_error(exc):
                    logging.error("Non-retryable error. Stopping fallback.")
                    break

                # Otherwise, move on to the next model.
                logging.warning("Retryable error. Trying next model...")
                continue

        if selected_model is None:
            logging.error("All models failed. Models attempted: %s", MODELS)
            yield (
                "event: error\n"
                f"data: {json.dumps({'message': 'Unable to generate a response.'})}\n\n"
            )
            return

        answer = "".join(answer_parts)
        latency_ms = int((time.perf_counter() - start_time) * 1000)

        try:
            interaction = AIInteraction(
                question=request.question,
                context=context,
                answer=answer,
                model=selected_model,
                latency_ms=latency_ms,
            )

            db.add(interaction)
            db.commit()

        except Exception:
            db.rollback()

            yield (
                "event: error\n"
                f"data: {json.dumps({'message': 'Unable to save interaction.'})}\n\n"
            )
            return

        yield (
            "event: done\n"
            f"data: {json.dumps({'latency_ms': latency_ms, 'model': selected_model})}\n\n"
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

@router.get(
    "/encouragement",
    response_model=EncouragementResponse,
)
def get_encouragement(db: Session = Depends(get_db)):
    today = datetime.now(ZoneInfo("Asia/Kolkata")).date()

    # Return today's cached message if it exists
    cached = db.get(EncouragementCache, today)

    if cached:
        return {
            "message": cached.message,
            "model": cached.model,
            "generated_for": cached.generated_for.isoformat(),
            "cached": True,
        }

    # Generate a message using the model fallback chain
    for model in MODELS:
        try:
            response = client.chat.completions.create(
                model=model,
                messages=[
                    {
                        "role": "system",
                        "content": ENCOURAGEMENT_PROMPT,
                    }
                ],
                stream=False,
            )

            message = response.choices[0].message.content

            if not message or not message.strip():
                logging.warning(
                    "Model %s returned an empty encouragement message.",
                    model,
                )
                continue

            message = message.strip()

        except Exception as exc:
            logging.exception(
                "Encouragement generation failed with model %s",
                model,
            )

            if not is_retryable_error(exc):
                break

            logging.warning("Trying next model for encouragement...")
            continue

        # Save the generated message separately from model generation
        cache = EncouragementCache(
            generated_for=today,
            message=message,
            model=model,
        )

        try:
            db.add(cache)
            db.commit()
            db.refresh(cache)

        except IntegrityError:
            db.rollback()

            # Another concurrent request may have generated today's message
            cached = db.get(EncouragementCache, today)

            if cached:
                return {
                    "message": cached.message,
                    "model": cached.model,
                    "generated_for": cached.generated_for.isoformat(),
                    "cached": True,
                }

            raise

        return {
            "message": cache.message,
            "model": cache.model,
            "generated_for": cache.generated_for.isoformat(),
            "cached": False,
        }

    raise HTTPException(
        status_code=503,
        detail="Unable to generate an encouragement message.",
    )