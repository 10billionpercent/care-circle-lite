from datetime import date, datetime, timezone
from enum import Enum
from uuid import UUID, uuid4

from sqlalchemy import (
    Column,
    Date,
    DateTime,
    Enum as SAEnum,
    ForeignKey,
    String,
    Table,
    Text,
    JSON,
)
from sqlalchemy.dialects.postgresql import UUID as PGUUID
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    pass


# Many-to-many relationship between care recipients and caregivers
recipient_caregivers = Table(
    "recipient_caregivers",
    Base.metadata,
    Column(
        "recipient_id",
        PGUUID(as_uuid=True),
        ForeignKey("care_recipients.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    Column(
        "caregiver_id",
        PGUUID(as_uuid=True),
        ForeignKey("caregivers.id", ondelete="CASCADE"),
        primary_key=True,
    ),
)


class TaskStatus(str, Enum):
    PENDING = "pending"
    COMPLETED = "completed"


class TaskType(str, Enum):
    MEDICATION = "medication"
    APPOINTMENT = "appointment"
    CHECK_IN = "check_in"
    OTHER = "other"


class CareRecipient(Base):
    __tablename__ = "care_recipients"

    id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True), primary_key=True, default=uuid4
    )
    name: Mapped[str] = mapped_column(String(100), nullable=False)

    date_of_birth: Mapped[date | None] = mapped_column(
        Date, nullable=True
    )
    medical_conditions: Mapped[str | None] = mapped_column(
        Text, nullable=True
    )
    allergies: Mapped[str | None] = mapped_column(
        Text, nullable=True
    )
    care_guide: Mapped[str | None] = mapped_column(
        Text, nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
    )

    caregivers: Mapped[list["Caregiver"]] = relationship(
        secondary=recipient_caregivers,
        back_populates="recipients",
    )
    tasks: Mapped[list["Task"]] = relationship(
        back_populates="recipient",
        cascade="all, delete-orphan",
    )


class Caregiver(Base):
    __tablename__ = "caregivers"

    id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True), primary_key=True, default=uuid4
    )
    name: Mapped[str] = mapped_column(String(100), nullable=False)

    occupation: Mapped[str | None] = mapped_column(
        String(150), nullable=True
    )
    availability: Mapped[str] = mapped_column(
        Text,
        nullable=False,
        default="Generally available in the evenings",
    )
    strengths: Mapped[str | None] = mapped_column(
        Text, nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
    )

    recipients: Mapped[list["CareRecipient"]] = relationship(
        secondary=recipient_caregivers,
        back_populates="caregivers",
    )
    assigned_tasks: Mapped[list["Task"]] = relationship(
        foreign_keys="Task.assigned_to_id",
        back_populates="assigned_to",
    )
    completed_tasks: Mapped[list["Task"]] = relationship(
        foreign_keys="Task.completed_by_id",
        back_populates="completed_by",
    )


class Task(Base):
    __tablename__ = "tasks"

    id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True), primary_key=True, default=uuid4
    )

    recipient_id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True),
        ForeignKey("care_recipients.id", ondelete="CASCADE"),
        nullable=False,
    )

    assigned_to_id: Mapped[UUID | None] = mapped_column(
        PGUUID(as_uuid=True),
        ForeignKey("caregivers.id"),
        nullable=True,
    )
    completed_by_id: Mapped[UUID | None] = mapped_column(
        PGUUID(as_uuid=True),
        ForeignKey("caregivers.id"),
        nullable=True,
    )

    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)

    task_type: Mapped[TaskType] = mapped_column(
        SAEnum(TaskType),
        default=TaskType.OTHER,
    )

    due_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
    )

    status: Mapped[TaskStatus] = mapped_column(
        SAEnum(TaskStatus),
        default=TaskStatus.PENDING,
    )

    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
    )

    recipient: Mapped["CareRecipient"] = relationship(
        back_populates="tasks",
    )
    assigned_to: Mapped["Caregiver | None"] = relationship(
        foreign_keys=[assigned_to_id],
        back_populates="assigned_tasks",
    )
    completed_by: Mapped["Caregiver | None"] = relationship(
        foreign_keys=[completed_by_id],
        back_populates="completed_tasks",
    )

class AIInteraction(Base):
    __tablename__ = "ai_interactions"

    id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True),
        primary_key=True,
        default=uuid4,
    )

    question: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    context: Mapped[dict] = mapped_column(
        JSON,
        nullable=False,
    )

    answer: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    model: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    latency_ms: Mapped[int] = mapped_column(
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
    )

class EncouragementCache(Base):
    __tablename__ = "encouragement_cache"

    generated_for = Column(Date, primary_key=True)
    message = Column(Text, nullable=False)
    model = Column(String, nullable=False)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )