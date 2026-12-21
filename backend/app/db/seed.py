"""Optional demo seed script for local testing and interview demonstrations.

Run from backend/:
    python -m app.db.seed
"""
from datetime import date, timedelta
from decimal import Decimal
from sqlalchemy import select

from app.core.security import hash_password
from app.core.time_utils import utc_now
from app.db.base import Base
from app.db.session import SessionLocal, engine
from app.models.enums import ExtensionTriggerType, UserRole
from app.models.rfq import RFQ
from app.models.user import User
from app.schemas.bid import BidCreateRequest
from app.schemas.rfq import RFQCreateRequest
from app.services.bid_service import submit_bid
from app.services.rfq_service import create_rfq


def _get_or_create_user(db, full_name: str, email: str, password: str, role: UserRole, company_name: str) -> User:
    existing = db.scalar(select(User).where(User.email == email))
    if existing:
        return existing
    user = User(
        full_name=full_name,
        email=email,
        password_hash=hash_password(password),
        role=role,
        company_name=company_name,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def seed() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        buyer = _get_or_create_user(
            db, "Aarav Mehta", "buyer@demo.com", "BuyerPass123!", UserRole.BUYER, "Vanguard Manufacturing Pvt Ltd"
        )
        sup_a = _get_or_create_user(
            db, "Priya Nair", "supplier.a@demo.com", "SupplierPass123!", UserRole.SUPPLIER, "BlueWave Logistics"
        )
        sup_b = _get_or_create_user(
            db, "Rohan Kulkarni", "supplier.b@demo.com", "SupplierPass123!", UserRole.SUPPLIER, "Deccan Freight Lines"
        )
        sup_c = _get_or_create_user(
            db, "Sneha Kapoor", "supplier.c@demo.com", "SupplierPass123!", UserRole.SUPPLIER, "Meridian Cargo Systems"
        )

        now = utc_now()

        # 1. Active auction approaching its trigger window (great for live extension demo)
        if not db.scalar(select(RFQ).where(RFQ.reference_id == "RFQ-2026-101")):
            rfq1_detail = create_rfq(
                db,
                RFQCreateRequest(
                    rfq_name="Mumbai (INNSA) to Rotterdam (NLRTM) - 40ft HC FCL",
                    reference_id="RFQ-2026-101",
                    pickup_service_date=date.today() + timedelta(days=14),
                    bid_start_at=now - timedelta(minutes=30),
                    bid_close_at=now + timedelta(minutes=8),
                    forced_bid_close_at=now + timedelta(minutes=45),
                    trigger_window_minutes=10,
                    extension_duration_minutes=5,
                    extension_trigger_type=ExtensionTriggerType.L1_RANK_CHANGE,
                ),
                buyer,
            )
            submit_bid(
                db, rfq1_detail.id,
                BidCreateRequest(
                    carrier_name="Maersk Line",
                    freight_charges=Decimal("98000"),
                    origin_charges=Decimal("14500"),
                    destination_charges=Decimal("11500"),
                    transit_time_days=24,
                    quote_validity=date.today() + timedelta(days=30),
                ),
                sup_a,
                submitted_at=now - timedelta(minutes=22),
            )
            submit_bid(
                db, rfq1_detail.id,
                BidCreateRequest(
                    carrier_name="MSC Mediterranean",
                    freight_charges=Decimal("94000"),
                    origin_charges=Decimal("13800"),
                    destination_charges=Decimal("10700"),
                    transit_time_days=26,
                    quote_validity=date.today() + timedelta(days=28),
                ),
                sup_b,
                submitted_at=now - timedelta(minutes=15),
            )
            submit_bid(
                db, rfq1_detail.id,
                BidCreateRequest(
                    carrier_name="Hapag-Lloyd",
                    freight_charges=Decimal("91500"),
                    origin_charges=Decimal("12500"),
                    destination_charges=Decimal("9800"),
                    transit_time_days=23,
                    quote_validity=date.today() + timedelta(days=35),
                ),
                sup_c,
                submitted_at=now - timedelta(minutes=12),
            )

        # 2. Active auction using Any Rank Change trigger
        if not db.scalar(select(RFQ).where(RFQ.reference_id == "RFQ-2026-102")):
            rfq2_detail = create_rfq(
                db,
                RFQCreateRequest(
                    rfq_name="Chennai (INMAA) to Singapore (SGSIN) - Reefer 20ft",
                    reference_id="RFQ-2026-102",
                    pickup_service_date=date.today() + timedelta(days=10),
                    bid_start_at=now - timedelta(hours=1),
                    bid_close_at=now + timedelta(hours=2),
                    forced_bid_close_at=now + timedelta(hours=4),
                    trigger_window_minutes=15,
                    extension_duration_minutes=5,
                    extension_trigger_type=ExtensionTriggerType.ANY_RANK_CHANGE,
                ),
                buyer,
            )
            submit_bid(
                db, rfq2_detail.id,
                BidCreateRequest(
                    carrier_name="CMA CGM",
                    freight_charges=Decimal("42000"),
                    origin_charges=Decimal("8200"),
                    destination_charges=Decimal("6300"),
                    transit_time_days=7,
                    quote_validity=date.today() + timedelta(days=21),
                ),
                sup_a,
                submitted_at=now - timedelta(minutes=45),
            )
            submit_bid(
                db, rfq2_detail.id,
                BidCreateRequest(
                    carrier_name="ONE Line",
                    freight_charges=Decimal("39500"),
                    origin_charges=Decimal("7800"),
                    destination_charges=Decimal("6100"),
                    transit_time_days=8,
                    quote_validity=date.today() + timedelta(days=21),
                ),
                sup_b,
                submitted_at=now - timedelta(minutes=30),
            )

        # 3. Scheduled upcoming auction
        if not db.scalar(select(RFQ).where(RFQ.reference_id == "RFQ-2026-103")):
            create_rfq(
                db,
                RFQCreateRequest(
                    rfq_name="Delhi (INIGH) to Frankfurt (DEFRA) - Air Express",
                    reference_id="RFQ-2026-103",
                    pickup_service_date=date.today() + timedelta(days=20),
                    bid_start_at=now + timedelta(hours=3),
                    bid_close_at=now + timedelta(hours=6),
                    forced_bid_close_at=now + timedelta(hours=8),
                    trigger_window_minutes=10,
                    extension_duration_minutes=5,
                    extension_trigger_type=ExtensionTriggerType.BID_RECEIVED,
                ),
                buyer,
            )

        print("Demo seed completed successfully.")
        print("Buyer login:    buyer@demo.com / BuyerPass123!")
        print("Supplier A:     supplier.a@demo.com / SupplierPass123!")
        print("Supplier B:     supplier.b@demo.com / SupplierPass123!")
        print("Supplier C:     supplier.c@demo.com / SupplierPass123!")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
