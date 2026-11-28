from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from models import Caregiver
from schemas import CaregiverCreate, CaregiverResponse


router = APIRouter(prefix="/caregivers", tags=["Caregivers"])


@router.post("/", response_model=CaregiverResponse, status_code=201)
def create_caregiver(payload: CaregiverCreate, db: Session = Depends(get_db)):
    caregiver = Caregiver(
    name=payload.name,
    occupation=payload.occupation,
    availability=payload.availability,
    strengths=payload.strengths,
    )

    db.add(caregiver)
    db.commit()
    db.refresh(caregiver)

    return caregiver


@router.get("/", response_model=list[CaregiverResponse])
def list_caregivers(db: Session = Depends(get_db)):
    return db.query(Caregiver).all()
