from datetime import date, datetime
from decimal import Decimal
from pydantic import BaseModel, ConfigDict, Field, field_validator


class BidCreateRequest(BaseModel):
    carrier_name: str = Field(..., min_length=2, max_length=160)
    freight_charges: Decimal = Field(..., ge=Decimal("0"))
    origin_charges: Decimal = Field(..., ge=Decimal("0"))
    destination_charges: Decimal = Field(..., ge=Decimal("0"))
    transit_time_days: int = Field(..., gt=0, le=3650)
    quote_validity: date

    @field_validator("carrier_name")
    @classmethod
    def strip_carrier(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Carrier name cannot be empty.")
        return cleaned

    @field_validator("freight_charges", "origin_charges", "destination_charges")
    @classmethod
    def round_money(cls, value: Decimal) -> Decimal:
        return value.quantize(Decimal("0.01"))


class BidOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    rfq_id: int
    supplier_id: int
    supplier_name: str
    supplier_company: str | None
    carrier_name: str
    freight_charges: Decimal
    origin_charges: Decimal
    destination_charges: Decimal
    total_bid_amount: Decimal
    transit_time_days: int
    quote_validity: date
    submitted_at: datetime


class LeaderboardEntryOut(BaseModel):
    rank: str
    rank_position: int
    supplier_id: int
    supplier_name: str
    supplier_company: str | None
    bid_id: int
    carrier_name: str
    freight_charges: Decimal
    origin_charges: Decimal
    destination_charges: Decimal
    total_bid_amount: Decimal
    transit_time_days: int
    quote_validity: date
    submitted_at: datetime


class BidSubmissionResponse(BaseModel):
    bid: BidOut
    rfq_id: int
    new_rank: str
    l1_changed: bool
    any_rank_changed: bool
    extended: bool
    extension_reason: str | None
    previous_close_time: datetime
    current_close_time: datetime
    forced_close_time: datetime
    auction_status: str
