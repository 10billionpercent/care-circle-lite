
import os

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from models import Base


DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+psycopg://carecircle:carecircle@localhost:5432/carecircle",
)

engine = create_engine(
    DATABASE_URL,
    echo=False,
)

SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit=False,
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def create_tables():
    Base.metadata.create_all(bind=engine)
