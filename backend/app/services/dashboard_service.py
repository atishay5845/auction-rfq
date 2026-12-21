from decimal import Decimal
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.time_utils import utc_now
from app.models.bid import Bid
from app.models.enums import AuctionStatus, UserRole
from app.models.rfq import RFQ
from app.models.user import User
from app.schemas.dashboard import DashboardSummaryOut
from app.services.ranking_service import compute_leaderboard_from_bids
from app.services.rfq_service import _build_list_item, derive_auction_status


def get_dashboard_summary(db: Session, current_user: User) -> DashboardSummaryOut:
    query = select(RFQ).options(
        joinedload(RFQ.buyer),
        joinedload(RFQ.bids).joinedload(Bid.supplier),
    )
    if current_user.role == UserRole.BUYER:
        query = query.where(RFQ.buyer_id == current_user.id)

    rfqs = list(db.scalars(query).unique().all())
    now = utc_now()

    counts = {
        AuctionStatus.ACTIVE: 0,
        AuctionStatus.SCHEDULED: 0,
        AuctionStatus.CLOSED: 0,
        AuctionStatus.FORCE_CLOSED: 0,
    }
    total_bids = 0
    total_extensions = 0
    lowest_active_bid: Decimal | None = None
    l1_positions = 0
    participating_auctions = 0
    my_bids_count = 0

    items = []
    for rfq in rfqs:
        status = derive_auction_status(rfq, now)
        counts[status] += 1
        total_bids += len(rfq.bids)
        total_extensions += rfq.extension_count

        item = _build_list_item(rfq, rfq.bids, now)
        items.append(item)

        if status == AuctionStatus.ACTIVE and item.current_lowest_bid is not None:
            if lowest_active_bid is None or item.current_lowest_bid < lowest_active_bid:
                lowest_active_bid = item.current_lowest_bid

        if current_user.role == UserRole.SUPPLIER:
            supplier_bids = [b for b in rfq.bids if b.supplier_id == current_user.id]
            if supplier_bids:
                participating_auctions += 1
                my_bids_count += len(supplier_bids)
                leaderboard = compute_leaderboard_from_bids(rfq.bids)
                if leaderboard and leaderboard[0].supplier_id == current_user.id:
                    l1_positions += 1

    # Prioritize active auctions first, then soonest closing
    status_order = {
        AuctionStatus.ACTIVE: 0,
        AuctionStatus.SCHEDULED: 1,
        AuctionStatus.CLOSED: 2,
        AuctionStatus.FORCE_CLOSED: 3,
    }
    items.sort(key=lambda i: (status_order[i.status], i.current_bid_close_at))

    return DashboardSummaryOut(
        role=current_user.role.value,
        total_auctions=len(rfqs),
        active_auctions=counts[AuctionStatus.ACTIVE],
        scheduled_auctions=counts[AuctionStatus.SCHEDULED],
        closed_auctions=counts[AuctionStatus.CLOSED],
        force_closed_auctions=counts[AuctionStatus.FORCE_CLOSED],
        total_bids_count=total_bids,
        total_extensions_count=total_extensions,
        l1_positions_count=l1_positions,
        my_participating_auctions_count=participating_auctions,
        my_bids_count=my_bids_count,
        lowest_active_bid=lowest_active_bid,
        recent_auctions=items[:6],
    )
