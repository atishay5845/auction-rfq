from datetime import date, datetime
from decimal import Decimal
from sqlalchemy import (
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class Bid(Base):
    """Immutable record of an accepted supplier quotation."""

    __tablename__ = "bids"
    __table_args__ = (
        CheckConstraint("freight_charges >= 0", name="ck_bids_freight_non_negative"),
        CheckConstraint("origin_charges >= 0", name="ck_bids_origin_non_negative"),
        CheckConstraint("destination_charges >= 0", name="ck_bids_destination_non_negative"),
        CheckConstraint("total_bid_amount >= 0", name="ck_bids_total_non_negative"),
        CheckConstraint("transit_time_days > 0", name="ck_bids_transit_positive"),
        Index("ix_bids_rfq_total", "rfq_id", "total_bid_amount"),
        Index("ix_bids_rfq_supplier", "rfq_id", "supplier_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    rfq_id: Mapped[int] = mapped_column(
        ForeignKey("rfqs.id", ondelete="CASCADE"), nullable=False, index=True
    )
    supplier_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True
    )

    carrier_name: Mapped[str] = mapped_column(String(160), nullable=False)
    freight_charges: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)
    origin_charges: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)
    destination_charges: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)
    total_bid_amount: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)

    transit_time_days: Mapped[int] = mapped_column(Integer, nullable=False)
    quote_validity: Mapped[date] = mapped_column(Date, nullable=False)

    submitted_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False, index=True
    )

    rfq = relationship("RFQ", back_populates="bids")
    supplier = relationship("User", back_populates="bids")
    activities = relationship("AuctionActivity", back_populates="bid")
