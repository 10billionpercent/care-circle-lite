from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import CareRecipient, Caregiver
from schemas import CaregiverLink, CareRecipientCreate, CareRecipientResponse

import logging

logger = logging.getLogger(__name__)    

router = APIRouter(prefix="/recipients", tags=["Recipients"])


@router.post("/", response_model=CareRecipientResponse, status_code=201)
def create_recipient(payload: CareRecipientCreate, db: Session = Depends(get_db)):
    recipient = CareRecipient(
        name=payload.name,
        date_of_birth=payload.date_of_birth,
        medical_conditions=payload.medical_conditions,
        allergies=payload.allergies,
        care_notes=payload.care_notes,
    )

    db.add(recipient)
    db.commit()
    db.refresh(recipient)

    return recipient


@router.get("/", response_model=list[CareRecipientResponse])
def list_recipients(db: Session = Depends(get_db)):
    return db.query(CareRecipient).all()


@router.get("/{recipient_id}", response_model=CareRecipientResponse)
def get_recipient(recipient_id: UUID, db: Session = Depends(get_db)):
    recipient = db.get(CareRecipient, recipient_id)

    if recipient is None:
        raise HTTPException(status_code=404, detail="Recipient not found")

    return recipient


@router.post("/{recipient_id}/caregivers", status_code=204)
def link_caregivers(
    recipient_id: UUID,
    payload: CaregiverLink,
    db: Session = Depends(get_db),
):
    recipient = db.get(CareRecipient, recipient_id)

    if recipient is None:
        raise HTTPException(status_code=404, detail="Recipient not found")

    caregiver_ids = set(payload.caregiver_ids)

    caregivers = (
        db.query(Caregiver)
        .filter(Caregiver.id.in_(caregiver_ids))
        .all()
    )

    found_ids = {caregiver.id for caregiver in caregivers}
    missing_ids = caregiver_ids - found_ids

    if missing_ids:
        logger.warning(
        "Failed to link caregivers to recipient %s. Missing caregiver IDs: %s",
        recipient_id,
        missing_ids,
        )

        raise HTTPException(
        status_code=404,
        detail="One or more selected caregivers could not be found.",
        )

    existing_ids = {caregiver.id for caregiver in recipient.caregivers}

    new_caregivers = [
        caregiver
        for caregiver in caregivers
        if caregiver.id not in existing_ids
    ]

    if new_caregivers:
        recipient.caregivers.extend(new_caregivers)
        db.commit()

    return None