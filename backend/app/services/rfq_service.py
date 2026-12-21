from datetime import datetime
from decimal import Decimal
from fastapi import HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.core.time_utils import ensure_utc, utc_now
from app.models.activity import AuctionActivity
from app.models.bid import Bid
from app.models.enums import ActivityEventType, AuctionStatus, UserRole
from app.models.rfq import RFQ
from app.models.user import User
from app.schemas.rfq import RFQCreateRequest, RFQDetailOut, RFQListItemOut
from app.services.ranking_service import compute_leaderboard_from_bids


def derive_auction_status(rfq: RFQ, at_time: datetime | None = None) -> AuctionStatus:
    """Derive the live auction status purely from stored UTC timestamps.

    - Before bid_start_at => Scheduled
    - Active while now < current_bid_close_at (and < forced_bid_close_at)
    - If extended up to forced_bid_close_at and deadline reached => Force Closed
    - Otherwise if current_bid_close_at reached => Closed
    """
    now = ensure_utc(at_time or utc_now())
    start = ensure_utc(rfq.bid_start_at)
    current_close = ensure_utc(rfq.current_bid_close_at)
    forced_close = ensure_utc(rfq.forced_bid_close_at)

    if now < start:
        return AuctionStatus.SCHEDULED
    if current_close >= forced_close and now >= forced_close:
        return AuctionStatus.FORCE_CLOSED
    if now >= current_close:
        return AuctionStatus.CLOSED
    return AuctionStatus.ACTIVE


def _build_list_item(
    rfq: RFQ,
    bids: list[Bid],
    now: datetime,
) -> RFQListItemOut:
    live_status = derive_auction_status(rfq, now)
    lowest_bid: Decimal | None = None
    supplier_ids: set[int] = set()
    for bid in bids:
        supplier_ids.add(bid.supplier_id)
        if lowest_bid is None or bid.total_bid_amount < lowest_bid:
            lowest_bid = bid.total_bid_amount

    return RFQListItemOut(
        id=rfq.id,
        rfq_name=rfq.rfq_name,
        reference_id=rfq.reference_id,
        buyer_id=rfq.buyer_id,
        buyer_name=rfq.buyer.full_name if rfq.buyer else "Buyer",
        pickup_service_date=rfq.pickup_service_date,
        bid_start_at=ensure_utc(rfq.bid_start_at),
        initial_bid_close_at=ensure_utc(rfq.initial_bid_close_at),
        current_bid_close_at=ensure_utc(rfq.current_bid_close_at),
        forced_bid_close_at=ensure_utc(rfq.forced_bid_close_at),
        trigger_window_minutes=rfq.trigger_window_minutes,
        extension_duration_minutes=rfq.extension_duration_minutes,
        extension_trigger_type=rfq.extension_trigger_type,
        status=live_status,
        extension_count=rfq.extension_count,
        current_lowest_bid=lowest_bid,
        bid_count=len(bids),
        supplier_count=len(supplier_ids),
        created_at=ensure_utc(rfq.created_at),
    )


def create_rfq(db: Session, payload: RFQCreateRequest, buyer: User) -> RFQDetailOut:
    existing = db.scalar(select(RFQ).where(RFQ.reference_id == payload.reference_id))
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"An RFQ with reference ID '{payload.reference_id}' already exists.",
        )

    now = utc_now()
    rfq = RFQ(
        rfq_name=payload.rfq_name,
        reference_id=payload.reference_id,
        buyer_id=buyer.id,
        pickup_service_date=payload.pickup_service_date,
        bid_start_at=payload.bid_start_at,
        initial_bid_close_at=payload.bid_close_at,
        current_bid_close_at=payload.bid_close_at,
        forced_bid_close_at=payload.forced_bid_close_at,
        trigger_window_minutes=payload.trigger_window_minutes,
        extension_duration_minutes=payload.extension_duration_minutes,
        extension_trigger_type=payload.extension_trigger_type,
        extension_count=0,
    )
    rfq.status = derive_auction_status(rfq, now)

    db.add(rfq)
    db.flush()

    activity = AuctionActivity(
        rfq_id=rfq.id,
        bid_id=None,
        event_type=ActivityEventType.AUCTION_CREATED,
        description=(
            f"RFQ '{rfq.rfq_name}' ({rfq.reference_id}) created by {buyer.full_name}. "
            f"Trigger window: {rfq.trigger_window_minutes}m, extension: {rfq.extension_duration_minutes}m."
        ),
        previous_close_time=None,
        new_close_time=rfq.initial_bid_close_at,
        created_at=now,
    )
    db.add(activity)
    db.commit()
    db.refresh(rfq)

    return get_rfq_detail(db, rfq.id, buyer)


def list_rfqs(
    db: Session,
    search: str | None = None,
    status_filter: AuctionStatus | None = None,
    sort_by: str = "close_asc",
    buyer_id: int | None = None,
) -> list[RFQListItemOut]:
    query = select(RFQ).options(
        joinedload(RFQ.buyer),
        joinedload(RFQ.bids),
    )
    if buyer_id is not None:
        query = query.where(RFQ.buyer_id == buyer_id)
    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.where(
            or_(
                RFQ.rfq_name.ilike(term),
                RFQ.reference_id.ilike(term),
            )
        )

    rfqs = list(db.scalars(query).unique().all())
    now = utc_now()
    items = [_build_list_item(rfq, rfq.bids, now) for rfq in rfqs]

    if status_filter is not None:
        items = [item for item in items if item.status == status_filter]

    if sort_by == "close_asc":
        items.sort(key=lambda i: i.current_bid_close_at)
    elif sort_by == "close_desc":
        items.sort(key=lambda i: i.current_bid_close_at, reverse=True)
    elif sort_by == "lowest_bid_asc":
        items.sort(key=lambda i: (i.current_lowest_bid is None, i.current_lowest_bid or Decimal("0")))
    elif sort_by == "lowest_bid_desc":
        items.sort(key=lambda i: (i.current_lowest_bid is None, -(i.current_lowest_bid or Decimal("0"))))
    elif sort_by == "newest":
        items.sort(key=lambda i: i.created_at, reverse=True)

    return items


def get_rfq_detail(db: Session, rfq_id: int, current_user: User | None = None) -> RFQDetailOut:
    rfq = db.scalar(
        select(RFQ)
        .options(
            joinedload(RFQ.buyer),
            joinedload(RFQ.bids).joinedload(Bid.supplier),
        )
        .where(RFQ.id == rfq_id)
    )
    if not rfq:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Auction RFQ not found.",
        )

    now = utc_now()
    base_item = _build_list_item(rfq, rfq.bids, now)
    leaderboard = compute_leaderboard_from_bids(rfq.bids)

    l1_supplier_id = leaderboard[0].supplier_id if leaderboard else None
    l1_supplier_name = leaderboard[0].supplier_name if leaderboard else None

    user_best_bid: Decimal | None = None
    if current_user and current_user.role == UserRole.SUPPLIER:
        for entry in leaderboard:
            if entry.supplier_id == current_user.id:
                user_best_bid = entry.total_bid_amount
                break

    return RFQDetailOut(
        **base_item.model_dump(),
        server_time=now,
        l1_supplier_id=l1_supplier_id,
        l1_supplier_name=l1_supplier_name,
        user_best_bid=user_best_bid,
        updated_at=ensure_utc(rfq.updated_at),
    )


def get_rfq_activities(db: Session, rfq_id: int) -> list[AuctionActivity]:
    rfq_exists = db.scalar(select(func.count(RFQ.id)).where(RFQ.id == rfq_id))
    if not rfq_exists:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Auction RFQ not found.",
        )
    return list(
        db.scalars(
            select(AuctionActivity)
            .where(AuctionActivity.rfq_id == rfq_id)
            .order_by(AuctionActivity.created_at.desc(), AuctionActivity.id.desc())
        ).all()
    )
