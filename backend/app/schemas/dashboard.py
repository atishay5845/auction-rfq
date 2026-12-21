from decimal import Decimal
from pydantic import BaseModel

from app.schemas.rfq import RFQListItemOut


class DashboardSummaryOut(BaseModel):
    role: str
    total_auctions: int
    active_auctions: int
    scheduled_auctions: int
    closed_auctions: int
    force_closed_auctions: int
    total_bids_count: int
    total_extensions_count: int
    l1_positions_count: int = 0
    my_participating_auctions_count: int = 0
    my_bids_count: int = 0
    lowest_active_bid: Decimal | None = None
    recent_auctions: list[RFQListItemOut]
