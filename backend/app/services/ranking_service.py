from dataclasses import dataclass
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.time_utils import ensure_utc
from app.models.bid import Bid
from app.schemas.bid import LeaderboardEntryOut


@dataclass
class RankComparison:
    any_rank_changed: bool
    l1_changed: bool
    previous_l1_supplier_id: int | None
    new_l1_supplier_id: int | None
    new_supplier_rank: int | None


def compute_leaderboard_from_bids(bids: list[Bid]) -> list[LeaderboardEntryOut]:
    """Build the supplier leaderboard using each supplier's best (lowest) bid.

    Tie-breaker: earlier submission timestamp, then lower bid ID.
    """
    best_by_supplier: dict[int, Bid] = {}
    for bid in bids:
        current_best = best_by_supplier.get(bid.supplier_id)
        bid_key = (bid.total_bid_amount, ensure_utc(bid.submitted_at), bid.id)
        if current_best is None:
            best_by_supplier[bid.supplier_id] = bid
            continue
        best_key = (
            current_best.total_bid_amount,
            ensure_utc(current_best.submitted_at),
            current_best.id,
        )
        if bid_key < best_key:
            best_by_supplier[bid.supplier_id] = bid

    ordered_bids = sorted(
        best_by_supplier.values(),
        key=lambda b: (b.total_bid_amount, ensure_utc(b.submitted_at), b.id),
    )

    entries: list[LeaderboardEntryOut] = []
    for position, bid in enumerate(ordered_bids, start=1):
        supplier_name = bid.supplier.full_name if bid.supplier else f"Supplier #{bid.supplier_id}"
        supplier_company = bid.supplier.company_name if bid.supplier else None
        entries.append(
            LeaderboardEntryOut(
                rank=f"L{position}",
                rank_position=position,
                supplier_id=bid.supplier_id,
                supplier_name=supplier_name,
                supplier_company=supplier_company,
                bid_id=bid.id,
                carrier_name=bid.carrier_name,
                freight_charges=bid.freight_charges,
                origin_charges=bid.origin_charges,
                destination_charges=bid.destination_charges,
                total_bid_amount=bid.total_bid_amount,
                transit_time_days=bid.transit_time_days,
                quote_validity=bid.quote_validity,
                submitted_at=ensure_utc(bid.submitted_at),
            )
        )
    return entries


def get_rfq_leaderboard(db: Session, rfq_id: int) -> list[LeaderboardEntryOut]:
    bids = list(
        db.scalars(
            select(Bid)
            .options(joinedload(Bid.supplier))
            .where(Bid.rfq_id == rfq_id)
        ).all()
    )
    return compute_leaderboard_from_bids(bids)


def compare_leaderboards(
    before: list[LeaderboardEntryOut],
    after: list[LeaderboardEntryOut],
    bidder_supplier_id: int,
) -> RankComparison:
    """Detect any ranking movement and L1 identity changes between snapshots."""
    before_ranks = {entry.supplier_id: entry.rank_position for entry in before}
    after_ranks = {entry.supplier_id: entry.rank_position for entry in after}

    previous_l1_id = before[0].supplier_id if before else None
    new_l1_id = after[0].supplier_id if after else None

    l1_changed = previous_l1_id != new_l1_id
    any_rank_changed = before_ranks != after_ranks

    return RankComparison(
        any_rank_changed=any_rank_changed,
        l1_changed=l1_changed,
        previous_l1_supplier_id=previous_l1_id,
        new_l1_supplier_id=new_l1_id,
        new_supplier_rank=after_ranks.get(bidder_supplier_id),
    )
