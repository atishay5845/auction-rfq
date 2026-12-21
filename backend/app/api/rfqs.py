from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_buyer
from app.db.session import get_db
from app.models.enums import AuctionStatus
from app.models.user import User
from app.schemas.rfq import RFQCreateRequest, RFQDetailOut, RFQListItemOut
from app.services.rfq_service import create_rfq, get_rfq_detail, list_rfqs

router = APIRouter(prefix="/rfqs", tags=["RFQs & Auctions"])


@router.post("", response_model=RFQDetailOut, status_code=status.HTTP_201_CREATED)
def create_new_rfq(
    payload: RFQCreateRequest,
    buyer: User = Depends(require_buyer),
    db: Session = Depends(get_db),
):
    return create_rfq(db, payload, buyer)


@router.get("", response_model=list[RFQListItemOut])
def get_rfqs(
    search: str | None = Query(default=None, description="Search by RFQ name or reference ID"),
    status_filter: AuctionStatus | None = Query(default=None, alias="status"),
    sort_by: str = Query(
        default="close_asc",
        pattern="^(close_asc|close_desc|lowest_bid_asc|lowest_bid_desc|newest)$",
    ),
    mine: bool = Query(default=False, description="When true, buyers only see RFQs they created"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    buyer_id = current_user.id if mine else None
    return list_rfqs(db, search=search, status_filter=status_filter, sort_by=sort_by, buyer_id=buyer_id)


@router.get("/{rfq_id}", response_model=RFQDetailOut)
def get_single_rfq(
    rfq_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return get_rfq_detail(db, rfq_id, current_user)
