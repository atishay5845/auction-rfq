from datetime import date, datetime
from decimal import Decimal
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.core.time_utils import ensure_utc
from app.models.enums import AuctionStatus, ExtensionTriggerType


class RFQCreateRequest(BaseModel):
    rfq_name: str = Field(..., min_length=3, max_length=180)
    reference_id: str = Field(..., min_length=2, max_length=80)
    pickup_service_date: date
    bid_start_at: datetime
    bid_close_at: datetime
    forced_bid_close_at: datetime
    trigger_window_minutes: int = Field(..., gt=0, le=1440)
    extension_duration_minutes: int = Field(..., gt=0, le=1440)
    extension_trigger_type: ExtensionTriggerType

    @field_validator("rfq_name", "reference_id")
    @classmethod
    def strip_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty or whitespace.")
        return cleaned

    @field_validator("bid_start_at", "bid_close_at", "forced_bid_close_at")
    @classmethod
    def normalize_utc(cls, value: datetime) -> datetime:
        return ensure_utc(value)

    @model_validator(mode="after")
    def validate_schedule(self):
        if self.bid_start_at >= self.bid_close_at:
            raise ValueError("Bid start time must be strictly before bid close time.")
        if self.forced_bid_close_at <= self.bid_close_at:
            raise ValueError("Forced bid close time must be strictly later than the initial bid close time.")
        return self


class RFQListItemOut(BaseModel):
    id: int
    rfq_name: str
    reference_id: str
    buyer_id: int
    buyer_name: str
    pickup_service_date: date
    bid_start_at: datetime
    initial_bid_close_at: datetime
    current_bid_close_at: datetime
    forced_bid_close_at: datetime
    trigger_window_minutes: int
    extension_duration_minutes: int
    extension_trigger_type: ExtensionTriggerType
    status: AuctionStatus
    extension_count: int
    current_lowest_bid: Decimal | None
    bid_count: int
    supplier_count: int
    created_at: datetime


class RFQDetailOut(RFQListItemOut):
    model_config = ConfigDict(from_attributes=True)

    server_time: datetime
    l1_supplier_id: int | None = None
    l1_supplier_name: str | None = None
    user_best_bid: Decimal | None = None
    updated_at: datetime
