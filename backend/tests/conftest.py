
import sys
import os
from pathlib import Path
from collections.abc import Generator
from getpass import getpass

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

GROQ_API_KEY = os.getenv("GROQ_API_KEY")

if not GROQ_API_KEY:
    GROQ_API_KEY = getpass("Enter your Groq API key for testing: ").strip()

    if not GROQ_API_KEY:
        raise RuntimeError("GROQ_API_KEY is required to run tests.")

    os.environ["GROQ_API_KEY"] = GROQ_API_KEY

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

GROQ_API_KEY = os.getenv("GROQ_API_KEY")

from database import get_db
from models import Base
from main import app


TEST_DATABASE_URL = os.getenv(
    "TEST_DATABASE_URL",
    "postgresql+psycopg://carecircle:carecircle@localhost:5432/carecircle_test",
)

test_engine = create_engine(TEST_DATABASE_URL)

TestingSessionLocal = sessionmaker(
    bind=test_engine,
    autoflush=False,
    autocommit=False,
)


@pytest.fixture(scope="session", autouse=True)
def setup_test_database():
    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)

    yield

    Base.metadata.drop_all(bind=test_engine)


@pytest.fixture
def db() -> Generator:
    connection = test_engine.connect()
    transaction = connection.begin()

    session = TestingSessionLocal(bind=connection)

    try:
        yield session
    finally:
        session.close()
        transaction.rollback()
        connection.close()


@pytest.fixture
def client(db):
    def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()
