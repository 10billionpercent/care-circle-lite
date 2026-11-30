from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from coolswagger import coolswagger_router
from contextlib import asynccontextmanager
from database import create_tables  

from routers import recipients, caregivers, tasks, assistant

@asynccontextmanager
async def lifespan(app: FastAPI):
    create_tables()
    yield

app = FastAPI(
    title="CareCircle Lite",
    description="A shared space for coordinating family care.",
    version="0.1.0",
    docs_url=None,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://care-circle-lite.vercel.app/",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(
    request: Request,
    exc: RequestValidationError,
):
    errors = []

    field_labels = {
        "recipient_id": "Recipient",
        "assigned_to_id": "Caregiver",
        "completed_by_id": "Caregiver",
        "caregiver_ids": "Caregivers",
        "name": "Name",
        "title": "Task title",
        "description": "Description",
        "task_type": "Task type",
        "due_at": "Due date and time",
        "date_of_birth": "Date of birth",
        "availability": "Availability",
        "medical_conditions": "Medical conditions",
        "allergies": "Allergies",
        "care_guide": "Care guide",
        "strengths": "Strengths",
    }

    friendly_messages = {
        "missing": "This field is required.",
        "uuid_parsing": "Please provide a valid ID.",
        "uuid_type": "Please provide a valid ID.",
        "enum": "Please select a valid option.",
        "datetime_parsing": "Please enter a valid date and time.",
        "datetime_from_date_parsing": "Please enter a valid date and time.",
        "date_from_datetime_parsing": "Please enter a valid date.",
        "date_parsing": "Please enter a valid date.",
        "int_parsing": "Please enter a valid number.",
        "float_parsing": "Please enter a valid number.",
        "bool_parsing": "Please provide a valid value.",
        "string_type": "Please enter text.",
        "list_type": "Please provide a valid list of values.",
    }

    for error in exc.errors():
        error_type = error.get("type", "")
        location = error.get("loc", ())

        field = next(
            (str(part) for part in reversed(location) if str(part) in field_labels),
            None,
        )

        field_label = field_labels.get(
        field,
        field.replace("_", " ").capitalize() if field else "Field",
        )

        # Custom Pydantic errors already have friendly messages.
        if error_type not in friendly_messages:
            message = error.get("msg", "Invalid input.")
        else:
            message = friendly_messages[error_type]

        if error_type == "missing":
            message = f"{field_label} is required."

        errors.append({
            "field": field,
            "message": message,
        })

    return JSONResponse(
        status_code=422,
        content={"detail": errors},
    )

# Register CoolSwagger
app.include_router(
    coolswagger_router(docs_url="/docs", title=app.title)
)


# Register routers
app.include_router(recipients.router)
app.include_router(caregivers.router)
app.include_router(tasks.router)
app.include_router(assistant.router)


@app.get("/")
def root():
    return {"message": "CareCircle Lite API is running"}
