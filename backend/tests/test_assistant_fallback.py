import routers.assistant as assistant_router

from models import AIInteraction


def mock_context(*args, **kwargs):
    return {
        "recipient": {
            "name": "Test Recipient",
        },
        "tasks": [],
        "caregivers": [],
    }
    
def test_retryable_error_uses_real_groq_fallback(
    client,
    db,
    monkeypatch,
):
    monkeypatch.setattr(
        assistant_router,
        "build_context",
        mock_context,
    )

    # Use a deliberately fake first model, then a real Groq model.
    real_model = assistant_router.MODELS[0]

    monkeypatch.setattr(
        assistant_router,
        "MODELS",
        ["fake-rate-limited-model", real_model],
    )

    calls = []

    completions = assistant_router.client.chat.completions
    original_create = completions.create

    RateLimitError = type(
        "RateLimitError",
        (Exception,),
        {"status_code": 429},
    )

    def fake_create(**kwargs):
        model = kwargs["model"]
        calls.append(model)

        if model == "fake-rate-limited-model":
            raise RateLimitError("Too many requests")

        # This is an ACTUAL request to Groq.
        return original_create(**kwargs)

    monkeypatch.setattr(
        completions,
        "create",
        fake_create,
    )

    response = client.post(
        "/assistant/ask",
        json={
            "recipient_id": "00000000-0000-0000-0000-000000000001",
            "question": (
                "Give me a brief, encouraging summary "
                "of how caregivers can coordinate today's tasks."
            ),
        },
    )

    print("\n--- GROQ FALLBACK RESPONSE ---")
    print(response.text)

    assert response.status_code == 200

    # The fake model should fail first.
    assert calls[0] == "fake-rate-limited-model"

    # The real Groq model should be called second.
    assert calls[1] == real_model

    # We should have received an actual answer.
    assert "event: token" in response.text
    assert "event: done" in response.text
    assert '"model": "' + real_model + '"' in response.text

    # The successful real response should have been persisted.
    interaction = db.query(AIInteraction).one()

    assert interaction.model == real_model
    assert interaction.answer.strip()