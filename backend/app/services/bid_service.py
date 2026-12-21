from datetime import datetime
from decimal import Decimal
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.time_utils import ensure_utc, utc_now
from app.models.activity import AuctionActivity
from app.models.bid import Bid
from app.models.enums import ActivityEventType, AuctionStatus
from app.models.rfq import RFQ
from app.models.user import User
from app.schemas.bid import BidCreateRequest, BidOut, BidSubmissionResponse
from app.services.extension_service import evaluate_extension
from app.services.ranking_service import compare_leaderboards, compute_leaderboard_from_bids
from app.services.rfq_service import derive_auction_status


def calculate_total_bid(
    freight_charges: Decimal,
    origin_charges: Decimal,
    destination_charges: Decimal,
) -> Decimal:
    return (freight_charges + origin_charges + destination_charges).quantize(Decimal("0.01"))


def _format_currency(amount: Decimal) -> str:
    return f"₹{amount:,.2f}"


def to_bid_out(bid: Bid) -> BidOut:
    return BidOut(
        id=bid.id,
        rfq_id=bid.rfq_id,
        supplier_id=bid.supplier_id,
        supplier_name=bid.supplier.full_name if bid.supplier else f"Supplier #{bid.supplier_id}",
        supplier_company=bid.supplier.company_name if bid.supplier else None,
        carrier_name=bid.carrier_name,
        freight_charges=bid.freight_charges,
        origin_charges=bid.origin_charges,
        destination_charges=bid.destination_charges,
        total_bid_amount=bid.total_bid_amount,
        transit_time_days=bid.transit_time_days,
        quote_validity=bid.quote_validity,
        submitted_at=ensure_utc(bid.submitted_at),
    )


def submit_bid(
    db: Session,
    rfq_id: int,
    payload: BidCreateRequest,
    supplier: User,
    submitted_at: datetime | None = None,
) -> BidSubmissionResponse:
    """Accept a supplier quote inside a single transaction with row-level locking on Postgres."""
    now = ensure_utc(submitted_at or utc_now())

    # Use SELECT ... FOR UPDATE on PostgreSQL to serialize concurrent bids on the same RFQ.
    rfq_query = select(RFQ).where(RFQ.id == rfq_id)
    if db.bind and db.bind.dialect.name == "postgresql":
        rfq_query = rfq_query.with_for_update()

    rfq = db.scalar(rfq_query)
    if not rfq:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Auction RFQ not found.",
        )

    current_status = derive_auction_status(rfq, now)
    if current_status == AuctionStatus.SCHEDULED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This auction has not started yet. Bidding opens at the scheduled start time.",
        )
    if current_status == AuctionStatus.FORCE_CLOSED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This auction has reached its forced close time and is no longer accepting bids.",
        )
    if current_status == AuctionStatus.CLOSED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This auction is closed and is no longer accepting bids.",
        )

    total_bid = calculate_total_bid(
        payload.freight_charges,
        payload.origin_charges,
        payload.destination_charges,
    )

    existing_bids = list(
        db.scalars(
            select(Bid)
            .options(joinedload(Bid.supplier))
            .where(Bid.rfq_id == rfq_id)
        ).all()
    )

    # Reverse auction rule: each supplier's new accepted bid must beat their own previous best.
    supplier_previous_bids = [b for b in existing_bids if b.supplier_id == supplier.id]
    if supplier_previous_bids:
        previous_best = min(b.total_bid_amount for b in supplier_previous_bids)
        if total_bid >= previous_best:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"Your new total bid ({_format_currency(total_bid)}) must be strictly lower "
                    f"than your previous best bid ({_format_currency(previous_best)})."
                ),
            )

    leaderboard_before = compute_leaderboard_from_bids(existing_bids)

    new_bid = Bid(
        rfq_id=rfq_id,
        supplier_id=supplier.id,
        carrier_name=payload.carrier_name,
        freight_charges=payload.freight_charges,
        origin_charges=payload.origin_charges,
        destination_charges=payload.destination_charges,
        total_bid_amount=total_bid,
        transit_time_days=payload.transit_time_days,
        quote_validity=payload.quote_validity,
        submitted_at=now,
    )
    db.add(new_bid)
    db.flush()

    # Attach loaded supplier object so leaderboard calculation avoids an extra query
    new_bid.supplier = supplier
    leaderboard_after = compute_leaderboard_from_bids([*existing_bids, new_bid])
    rank_comparison = compare_leaderboards(leaderboard_before, leaderboard_after, supplier.id)

    previous_close = ensure_utc(rfq.current_bid_close_at)
    extension_decision = evaluate_extension(rfq, now, rank_comparison)

    # Log bid submission
    db.add(
        AuctionActivity(
            rfq_id=rfq_id,
            bid_id=new_bid.id,
            event_type=ActivityEventType.BID_SUBMITTED,
            description=(
                f"{supplier.full_name} ({payload.carrier_name}) submitted a bid of "
                f"{_format_currency(total_bid)}."
            ),
            created_at=now,
        )
    )

    # Log rank or L1 changes
    if rank_comparison.l1_changed:
        db.add(
            AuctionActivity(
                rfq_id=rfq_id,
                bid_id=new_bid.id,
                event_type=ActivityEventType.L1_CHANGED,
                description=f"{supplier.full_name} became the new L1 (lowest) bidder at {_format_currency(total_bid)}.",
                created_at=now,
            )
        )
    elif rank_comparison.any_rank_changed:
        db.add(
            AuctionActivity(
                rfq_id=rfq_id,
                bid_id=new_bid.id,
                event_type=ActivityEventType.RANK_CHANGED,
                description=(
                    f"Supplier rankings changed after {supplier.full_name}'s bid "
                    f"(now ranked L{rank_comparison.new_supplier_rank})."
                ),
                created_at=now,
            )
        )

    # Apply auction extension if triggered and not already capped at forced close time
    if extension_decision.extended:
        rfq.current_bid_close_at = extension_decision.new_close_time
        rfq.extension_count += 1
        db.add(
            AuctionActivity(
                rfq_id=rfq_id,
                bid_id=new_bid.id,
                event_type=ActivityEventType.AUCTION_EXTENDED,
                description=extension_decision.reason,
                previous_close_time=extension_decision.previous_close_time,
                new_close_time=extension_decision.new_close_time,
                created_at=now,
            )
        )
    elif extension_decision.capped_by_forced_close:
        db.add(
            AuctionActivity(
                rfq_id=rfq_id,
                bid_id=new_bid.id,
                event_type=ActivityEventType.AUCTION_FORCE_CLOSE_REACHED,
                description=(
                    "Qualifying bid occurred in the trigger window, but the auction "
                    "has already reached its forced bid close time and cannot extend further."
                ),
                previous_close_time=previous_close,
                new_close_time=previous_close,
                created_at=now,
            )
        )

    rfq.status = derive_auction_status(rfq, now)
    db.commit()
    db.refresh(new_bid)

    return BidSubmissionResponse(
        bid=to_bid_out(new_bid),
        rfq_id=rfq_id,
        new_rank=f"L{rank_comparison.new_supplier_rank}",
        l1_changed=rank_comparison.l1_changed,
        any_rank_changed=rank_comparison.any_rank_changed,
        extended=extension_decision.extended,
        extension_reason=extension_decision.reason,
        previous_close_time=previous_close,
        current_close_time=ensure_utc(rfq.current_bid_close_at),
        forced_close_time=ensure_utc(rfq.forced_bid_close_at),
        auction_status=rfq.status.value,
    )


def get_rfq_bids(db: Session, rfq_id: int) -> list[BidOut]:
    rfq = db.scalar(select(RFQ.id).where(RFQ.id == rfq_id))
    if not rfq:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Auction RFQ not found.",
        )

    bids = list(
        db.scalars(
            select(Bid)
            .options(joinedload(Bid.supplier))
            .where(Bid.rfq_id == rfq_id)
            .order_by(Bid.total_bid_amount.asc(), Bid.submitted_at.asc(), Bid.id.asc())
        ).all()
    )
    return [to_bid_out(bid) for bid in bids]
