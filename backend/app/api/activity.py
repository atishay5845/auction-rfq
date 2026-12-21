from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.activity import ActivityOut
from app.services.rfq_service import get_rfq_activities

router = APIRouter(prefix="/rfqs/{rfq_id}", tags=["Activity Log"])


@router.get("/activity", response_model=list[ActivityOut])
def list_activity(
    rfq_id: int,
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return [ActivityOut.model_validate(item) for item in get_rfq_activities(db, rfq_id)]
