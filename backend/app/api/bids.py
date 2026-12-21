from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_supplier
from app.db.session import get_db
from app.models.rfq import RFQ
from app.models.user import User
from app.schemas.bid import BidCreateRequest, BidOut, BidSubmissionResponse, LeaderboardEntryOut
from app.services.bid_service import get_rfq_bids, submit_bid
from app.services.ranking_service import get_rfq_leaderboard

router = APIRouter(prefix="/rfqs/{rfq_id}", tags=["Bidding & Rankings"])


@router.post("/bids", response_model=BidSubmissionResponse, status_code=status.HTTP_201_CREATED)
def create_bid(
    rfq_id: int,
    payload: BidCreateRequest,
    supplier: User = Depends(require_supplier),
    db: Session = Depends(get_db),
):
    return submit_bid(db, rfq_id, payload, supplier)


@router.get("/bids", response_model=list[BidOut])
def list_bids(
    rfq_id: int,
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return get_rfq_bids(db, rfq_id)


@router.get("/leaderboard", response_model=list[LeaderboardEntryOut])
def read_leaderboard(
    rfq_id: int,
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rfq_exists = db.scalar(select(RFQ.id).where(RFQ.id == rfq_id))
    if not rfq_exists:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Auction RFQ not found.",
        )
    return get_rfq_leaderboard(db, rfq_id)
