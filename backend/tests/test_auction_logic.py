from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
import pytest
from fastapi import HTTPException
from sqlalchemy import select

from app.models.activity import AuctionActivity
from app.models.enums import ActivityEventType, AuctionStatus, ExtensionTriggerType
from app.models.rfq import RFQ
from app.schemas.bid import BidCreateRequest
from app.schemas.rfq import RFQCreateRequest
from app.services.bid_service import submit_bid
from app.services.ranking_service import get_rfq_leaderboard
from app.services.rfq_service import create_rfq, derive_auction_status


BASE_START = datetime(2026, 6, 1, 10, 0, tzinfo=timezone.utc)
BASE_CLOSE = datetime(2026, 6, 1, 11, 0, tzinfo=timezone.utc)
BASE_FORCED = datetime(2026, 6, 1, 11, 12, tzinfo=timezone.utc)


def make_bid_payload(freight: str, origin: str = "0", dest: str = "0", carrier: str = "Maersk") -> BidCreateRequest:
    return BidCreateRequest(
        carrier_name=carrier,
        freight_charges=Decimal(freight),
        origin_charges=Decimal(origin),
        destination_charges=Decimal(dest),
        transit_time_days=10,
        quote_validity=date(2026, 7, 15),
    )


def make_rfq(
    db_session,
    buyer,
    ref: str,
    trigger: ExtensionTriggerType,
    trigger_window: int = 10,
    extension_duration: int = 5,
    start: datetime = BASE_START,
    close: datetime = BASE_CLOSE,
    forced: datetime = BASE_FORCED,
):
    detail = create_rfq(
        db_session,
        RFQCreateRequest(
            rfq_name=f"Test RFQ {ref}",
            reference_id=ref,
            pickup_service_date=date(2026, 6, 20),
            bid_start_at=start,
            bid_close_at=close,
            forced_bid_close_at=forced,
            trigger_window_minutes=trigger_window,
            extension_duration_minutes=extension_duration,
            extension_trigger_type=trigger,
        ),
        buyer,
    )
    return db_session.get(RFQ, detail.id)


def test_bid_outside_trigger_window_does_not_extend(db_session, sample_users):
    rfq = make_rfq(db_session, sample_users["buyer"], "REF-01", ExtensionTriggerType.BID_RECEIVED)
    # 30 minutes before close (trigger window is last 10 min)
    res = submit_bid(
        db_session, rfq.id, make_bid_payload("10000", "1500", "500"),
        sample_users["a"], submitted_at=BASE_CLOSE - timedelta(minutes=30),
    )
    assert res.extended is False
    assert res.current_close_time == BASE_CLOSE
    assert res.bid.total_bid_amount == Decimal("12000.00")


def test_bid_received_inside_trigger_window_extends(db_session, sample_users):
    rfq = make_rfq(db_session, sample_users["buyer"], "REF-02", ExtensionTriggerType.BID_RECEIVED)
    res = submit_bid(
        db_session, rfq.id, make_bid_payload("12000"),
        sample_users["a"], submitted_at=BASE_CLOSE - timedelta(minutes=5),
    )
    assert res.extended is True
    assert res.previous_close_time == BASE_CLOSE
    assert res.current_close_time == BASE_CLOSE + timedelta(minutes=5)
    assert "new bid was received" in res.extension_reason


def test_any_rank_change_triggers_extension(db_session, sample_users):
    rfq = make_rfq(db_session, sample_users["buyer"], "REF-03", ExtensionTriggerType.ANY_RANK_CHANGE)
    # Seed initial bids outside trigger window: A=10000 (L1), B=12000 (L2), C=13000 (L3)
    submit_bid(db_session, rfq.id, make_bid_payload("10000"), sample_users["a"], submitted_at=BASE_CLOSE - timedelta(minutes=40))
    submit_bid(db_session, rfq.id, make_bid_payload("12000"), sample_users["b"], submitted_at=BASE_CLOSE - timedelta(minutes=35))
    submit_bid(db_session, rfq.id, make_bid_payload("13000"), sample_users["c"], submitted_at=BASE_CLOSE - timedelta(minutes=30))

    # Inside trigger window: C drops to 11000 -> moves L3 -> L2 (no L1 change, but rank changed!)
    res = submit_bid(db_session, rfq.id, make_bid_payload("11000"), sample_users["c"], submitted_at=BASE_CLOSE - timedelta(minutes=4))
    assert res.any_rank_changed is True
    assert res.l1_changed is False
    assert res.new_rank == "L2"
    assert res.extended is True
    assert res.current_close_time == BASE_CLOSE + timedelta(minutes=5)


def test_any_rank_change_no_extension_when_rank_unchanged(db_session, sample_users):
    rfq = make_rfq(db_session, sample_users["buyer"], "REF-03B", ExtensionTriggerType.ANY_RANK_CHANGE)
    submit_bid(db_session, rfq.id, make_bid_payload("10000"), sample_users["a"], submitted_at=BASE_CLOSE - timedelta(minutes=40))
    submit_bid(db_session, rfq.id, make_bid_payload("12000"), sample_users["b"], submitted_at=BASE_CLOSE - timedelta(minutes=35))

    # B lowers bid from 12000 to 11500, still L2 -> rankings did NOT change
    res = submit_bid(db_session, rfq.id, make_bid_payload("11500"), sample_users["b"], submitted_at=BASE_CLOSE - timedelta(minutes=3))
    assert res.any_rank_changed is False
    assert res.l1_changed is False
    assert res.extended is False
    assert res.current_close_time == BASE_CLOSE


def test_l1_rank_change_triggers_extension_only_on_l1_change(db_session, sample_users):
    rfq = make_rfq(db_session, sample_users["buyer"], "REF-04", ExtensionTriggerType.L1_RANK_CHANGE)
    submit_bid(db_session, rfq.id, make_bid_payload("10000"), sample_users["a"], submitted_at=BASE_CLOSE - timedelta(minutes=40))
    submit_bid(db_session, rfq.id, make_bid_payload("12000"), sample_users["b"], submitted_at=BASE_CLOSE - timedelta(minutes=35))
    submit_bid(db_session, rfq.id, make_bid_payload("13000"), sample_users["c"], submitted_at=BASE_CLOSE - timedelta(minutes=30))

    # L2/L3 swap without L1 change -> must NOT extend
    res_no_l1 = submit_bid(db_session, rfq.id, make_bid_payload("11000"), sample_users["c"], submitted_at=BASE_CLOSE - timedelta(minutes=5))
    assert res_no_l1.any_rank_changed is True
    assert res_no_l1.l1_changed is False
    assert res_no_l1.extended is False
    assert res_no_l1.current_close_time == BASE_CLOSE

    # Supplier B beats A -> L1 changes -> MUST extend
    res_l1 = submit_bid(db_session, rfq.id, make_bid_payload("9500"), sample_users["b"], submitted_at=BASE_CLOSE - timedelta(minutes=2))
    assert res_l1.l1_changed is True
    assert res_l1.new_rank == "L1"
    assert res_l1.extended is True
    assert res_l1.current_close_time == BASE_CLOSE + timedelta(minutes=5)


def test_multiple_extensions_use_current_close_and_cap_at_forced_close(db_session, sample_users):
    # Close=11:00, Forced=11:12, Trigger=10m, Extension=5m
    rfq = make_rfq(db_session, sample_users["buyer"], "REF-05", ExtensionTriggerType.BID_RECEIVED)

    # 1st extension at 10:55 -> new close 11:05
    r1 = submit_bid(db_session, rfq.id, make_bid_payload("12000"), sample_users["a"], submitted_at=datetime(2026, 6, 1, 10, 55, tzinfo=timezone.utc))
    assert r1.extended is True
    assert r1.current_close_time == datetime(2026, 6, 1, 11, 5, tzinfo=timezone.utc)

    # 2nd extension at 11:01 (inside NEW trigger window 10:55..11:05) -> new close 11:10
    r2 = submit_bid(db_session, rfq.id, make_bid_payload("11500"), sample_users["b"], submitted_at=datetime(2026, 6, 1, 11, 1, tzinfo=timezone.utc))
    assert r2.extended is True
    assert r2.current_close_time == datetime(2026, 6, 1, 11, 10, tzinfo=timezone.utc)

    # 3rd extension at 11:06 -> proposed 11:15, CAPPED at forced close 11:12!
    r3 = submit_bid(db_session, rfq.id, make_bid_payload("11000"), sample_users["c"], submitted_at=datetime(2026, 6, 1, 11, 6, tzinfo=timezone.utc))
    assert r3.extended is True
    assert r3.current_close_time == BASE_FORCED
    assert "capped at the forced bid close time" in r3.extension_reason

    # 4th qualifying bid at 11:08 -> already at forced close cap, must NOT create misleading extension event
    r4 = submit_bid(db_session, rfq.id, make_bid_payload("10900"), sample_users["a"], submitted_at=datetime(2026, 6, 1, 11, 8, tzinfo=timezone.utc))
    assert r4.extended is False
    assert r4.current_close_time == BASE_FORCED

    extension_events = list(
        db_session.scalars(
            select(AuctionActivity).where(
                AuctionActivity.rfq_id == rfq.id,
                AuctionActivity.event_type == ActivityEventType.AUCTION_EXTENDED,
            )
        ).all()
    )
    assert len(extension_events) == 3

    # Verify status becomes FORCE_CLOSED once forced deadline passes
    db_session.refresh(rfq)
    assert derive_auction_status(rfq, BASE_FORCED + timedelta(seconds=1)) == AuctionStatus.FORCE_CLOSED


def test_reject_bid_before_start_after_close_and_after_forced_close(db_session, sample_users):
    rfq = make_rfq(db_session, sample_users["buyer"], "REF-06", ExtensionTriggerType.BID_RECEIVED)

    # Before start (Scheduled)
    with pytest.raises(HTTPException) as exc_before:
        submit_bid(db_session, rfq.id, make_bid_payload("10000"), sample_users["a"], submitted_at=BASE_START - timedelta(minutes=1))
    assert exc_before.value.status_code == 400
    assert "not started" in exc_before.value.detail.lower()

    # After natural close (Closed)
    with pytest.raises(HTTPException) as exc_closed:
        submit_bid(db_session, rfq.id, make_bid_payload("10000"), sample_users["a"], submitted_at=BASE_CLOSE)
    assert exc_closed.value.status_code == 400
    assert "closed" in exc_closed.value.detail.lower()

    # Natural close stays Closed even after forced close timestamp passes (no browser open needed)
    assert derive_auction_status(rfq, BASE_FORCED + timedelta(hours=1)) == AuctionStatus.CLOSED

    # Force a close-at-forced-deadline scenario and verify rejection
    rfq.current_bid_close_at = BASE_FORCED
    db_session.commit()
    with pytest.raises(HTTPException) as exc_forced:
        submit_bid(db_session, rfq.id, make_bid_payload("10000"), sample_users["a"], submitted_at=BASE_FORCED)
    assert exc_forced.value.status_code == 400
    assert "forced close" in exc_forced.value.detail.lower()


def test_supplier_must_beat_own_previous_best_and_tie_breaker_uses_earlier_bid(db_session, sample_users):
    rfq = make_rfq(db_session, sample_users["buyer"], "REF-07", ExtensionTriggerType.BID_RECEIVED)
    submit_bid(db_session, rfq.id, make_bid_payload("10000"), sample_users["a"], submitted_at=BASE_START + timedelta(minutes=5))

    # Same or higher bid from same supplier is rejected
    with pytest.raises(HTTPException) as exc_same:
        submit_bid(db_session, rfq.id, make_bid_payload("10000"), sample_users["a"], submitted_at=BASE_START + timedelta(minutes=10))
    assert exc_same.value.status_code == 400

    with pytest.raises(HTTPException) as exc_higher:
        submit_bid(db_session, rfq.id, make_bid_payload("10500"), sample_users["a"], submitted_at=BASE_START + timedelta(minutes=11))
    assert exc_higher.value.status_code == 400

    # Equal total from Supplier B submitted later stays behind Supplier A (earlier timestamp tie-breaker)
    submit_bid(db_session, rfq.id, make_bid_payload("9000", "500", "500"), sample_users["b"], submitted_at=BASE_START + timedelta(minutes=12))
    leaderboard = get_rfq_leaderboard(db_session, rfq.id)
    assert [e.supplier_id for e in leaderboard] == [sample_users["a"].id, sample_users["b"].id]
    assert [e.rank for e in leaderboard] == ["L1", "L2"]
