from datetime import date, datetime
from sqlalchemy import (
    CheckConstraint,
    Date,
    DateTime,
    Enum as SAEnum,
    ForeignKey,
    Integer,
    String,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.enums import AuctionStatus, ExtensionTriggerType


class RFQ(Base):
    __tablename__ = "rfqs"
    __table_args__ = (
        CheckConstraint("trigger_window_minutes > 0", name="ck_rfqs_trigger_window_positive"),
        CheckConstraint("extension_duration_minutes > 0", name="ck_rfqs_extension_duration_positive"),
        CheckConstraint("bid_start_at < initial_bid_close_at", name="ck_rfqs_start_before_close"),
        CheckConstraint("forced_bid_close_at > initial_bid_close_at", name="ck_rfqs_forced_after_initial"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    rfq_name: Mapped[str] = mapped_column(String(180), nullable=False)
    reference_id: Mapped[str] = mapped_column(String(80), unique=True, index=True, nullable=False)
    buyer_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    pickup_service_date: Mapped[date] = mapped_column(Date, nullable=False)

    # Schedule timestamps stored consistently in UTC
    bid_start_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    initial_bid_close_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    current_bid_close_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    forced_bid_close_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    # British Auction extension configuration (kept on RFQ for a simpler schema)
    trigger_window_minutes: Mapped[int] = mapped_column(Integer, nullable=False)
    extension_duration_minutes: Mapped[int] = mapped_column(Integer, nullable=False)
    extension_trigger_type: Mapped[ExtensionTriggerType] = mapped_column(
        SAEnum(ExtensionTriggerType, native_enum=False, length=40),
        nullable=False,
    )

    # Stored as snapshot for convenience; API always derives live status from UTC timestamps
    status: Mapped[AuctionStatus] = mapped_column(
        SAEnum(AuctionStatus, native_enum=False, length=24),
        nullable=False,
        default=AuctionStatus.SCHEDULED,
    )
    extension_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    buyer = relationship("User", back_populates="created_rfqs")
    bids = relationship("Bid", back_populates="rfq", cascade="all, delete-orphan")
    activities = relationship("AuctionActivity", back_populates="rfq", cascade="all, delete-orphan")
