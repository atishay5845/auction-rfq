from datetime import datetime
from sqlalchemy import (
    DateTime,
    Enum as SAEnum,
    ForeignKey,
    Index,
    Integer,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.enums import ActivityEventType


class AuctionActivity(Base):
    __tablename__ = "auction_activities"
    __table_args__ = (
        Index("ix_auction_activities_rfq_created", "rfq_id", "created_at"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    rfq_id: Mapped[int] = mapped_column(
        ForeignKey("rfqs.id", ondelete="CASCADE"), nullable=False, index=True
    )
    bid_id: Mapped[int | None] = mapped_column(
        ForeignKey("bids.id", ondelete="SET NULL"), nullable=True
    )
    event_type: Mapped[ActivityEventType] = mapped_column(
        SAEnum(ActivityEventType, native_enum=False, length=40),
        nullable=False,
    )
    description: Mapped[str] = mapped_column(Text, nullable=False)
    previous_close_time: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    new_close_time: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False, index=True
    )

    rfq = relationship("RFQ", back_populates="activities")
    bid = relationship("Bid", back_populates="activities")
