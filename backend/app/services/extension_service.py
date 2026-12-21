from dataclasses import dataclass
from datetime import datetime, timedelta

from app.core.time_utils import ensure_utc
from app.models.enums import ExtensionTriggerType
from app.models.rfq import RFQ
from app.services.ranking_service import RankComparison


@dataclass
class ExtensionDecision:
    extended: bool
    previous_close_time: datetime
    new_close_time: datetime
    added_minutes: float
    capped_by_forced_close: bool
    reason: str | None


TRIGGER_LABELS = {
    ExtensionTriggerType.BID_RECEIVED: "a new bid was received",
    ExtensionTriggerType.ANY_RANK_CHANGE: "a supplier rank change occurred",
    ExtensionTriggerType.L1_RANK_CHANGE: "an L1 (lowest bidder) rank change occurred",
}


def evaluate_extension(
    rfq: RFQ,
    submitted_at: datetime,
    rank_comparison: RankComparison,
) -> ExtensionDecision:
    """Determine whether an accepted bid extends the British Auction close time.

    Rules:
    - Trigger window is [current_bid_close_at - X minutes, current_bid_close_at).
    - Adds Y minutes to current_bid_close_at, capped at forced_bid_close_at.
    - If already at forced_bid_close_at, no misleading extension event is created.
    - Pure function (does not mutate DB) so it is easy to test and explain.
    """
    current_close = ensure_utc(rfq.current_bid_close_at)
    forced_close = ensure_utc(rfq.forced_bid_close_at)
    bid_time = ensure_utc(submitted_at)

    window_start = current_close - timedelta(minutes=rfq.trigger_window_minutes)
    in_trigger_window = window_start <= bid_time < current_close

    if not in_trigger_window:
        return ExtensionDecision(
            extended=False,
            previous_close_time=current_close,
            new_close_time=current_close,
            added_minutes=0.0,
            capped_by_forced_close=False,
            reason=None,
        )

    trigger_type = rfq.extension_trigger_type
    qualifies = False
    if trigger_type == ExtensionTriggerType.BID_RECEIVED:
        qualifies = True
    elif trigger_type == ExtensionTriggerType.ANY_RANK_CHANGE:
        qualifies = rank_comparison.any_rank_changed
    elif trigger_type == ExtensionTriggerType.L1_RANK_CHANGE:
        qualifies = rank_comparison.l1_changed

    if not qualifies:
        return ExtensionDecision(
            extended=False,
            previous_close_time=current_close,
            new_close_time=current_close,
            added_minutes=0.0,
            capped_by_forced_close=False,
            reason=None,
        )

    proposed_close = current_close + timedelta(minutes=rfq.extension_duration_minutes)
    new_close = min(proposed_close, forced_close)

    # Cannot extend past the forced close time
    if new_close <= current_close:
        return ExtensionDecision(
            extended=False,
            previous_close_time=current_close,
            new_close_time=current_close,
            added_minutes=0.0,
            capped_by_forced_close=True,
            reason=None,
        )

    capped = proposed_close > forced_close
    added_minutes = round((new_close - current_close).total_seconds() / 60, 2)
    added_label = (
        f"{int(added_minutes)} minute{'s' if int(added_minutes) != 1 else ''}"
        if added_minutes.is_integer()
        else f"{added_minutes:.1f} minutes"
    )

    trigger_desc = TRIGGER_LABELS[trigger_type]
    reason = (
        f"Auction extended by {added_label} because {trigger_desc} "
        f"within the final {rfq.trigger_window_minutes}-minute trigger window."
    )
    if capped:
        reason += " Extension was capped at the forced bid close time."

    return ExtensionDecision(
        extended=True,
        previous_close_time=current_close,
        new_close_time=new_close,
        added_minutes=added_minutes,
        capped_by_forced_close=capped,
        reason=reason,
    )
