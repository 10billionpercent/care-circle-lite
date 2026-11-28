
from fastapi import FastAPI
from coolswagger import coolswagger_router

from routers import caregivers, recipients, tasks


app = FastAPI(
    title="CareCircle Lite",
    description="A shared space for coordinating family care.",
    version="0.1.0",
    docs_url=None,
)


# Register CoolSwagger
app.include_router(
    coolswagger_router(docs_url="/docs", title=app.title)
)


# Register routers
app.include_router(recipients.router)
app.include_router(caregivers.router)
app.include_router(tasks.router)


@app.get("/")
def root():
    return {"message": "CareCircle Lite API is running"}
