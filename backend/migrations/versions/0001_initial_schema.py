"""Initial schema for British Auction RFQ system

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-21 15:35:00.000000
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0001_initial_schema"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("full_name", sa.String(length=120), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("password_hash", sa.String(length=255), nullable=False),
        sa.Column("role", sa.Enum("BUYER", "SUPPLIER", name="userrole", native_enum=False, length=20), nullable=False),
        sa.Column("company_name", sa.String(length=160), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("email"),
    )
    op.create_index("ix_users_email", "users", ["email"], unique=True)
    op.create_index("ix_users_id", "users", ["id"], unique=False)
    op.create_index("ix_users_role", "users", ["role"], unique=False)

    op.create_table(
        "rfqs",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("rfq_name", sa.String(length=180), nullable=False),
        sa.Column("reference_id", sa.String(length=80), nullable=False),
        sa.Column("buyer_id", sa.Integer(), nullable=False),
        sa.Column("pickup_service_date", sa.Date(), nullable=False),
        sa.Column("bid_start_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("initial_bid_close_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("current_bid_close_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("forced_bid_close_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("trigger_window_minutes", sa.Integer(), nullable=False),
        sa.Column("extension_duration_minutes", sa.Integer(), nullable=False),
        sa.Column(
            "extension_trigger_type",
            sa.Enum(
                "BID_RECEIVED",
                "ANY_RANK_CHANGE",
                "L1_RANK_CHANGE",
                name="extensiontriggertype",
                native_enum=False,
                length=40,
            ),
            nullable=False,
        ),
        sa.Column(
            "status",
            sa.Enum(
                "SCHEDULED",
                "ACTIVE",
                "CLOSED",
                "FORCE_CLOSED",
                name="auctionstatus",
                native_enum=False,
                length=24,
            ),
            nullable=False,
        ),
        sa.Column("extension_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.CheckConstraint("bid_start_at < initial_bid_close_at", name="ck_rfqs_start_before_close"),
        sa.CheckConstraint("extension_duration_minutes > 0", name="ck_rfqs_extension_duration_positive"),
        sa.CheckConstraint("forced_bid_close_at > initial_bid_close_at", name="ck_rfqs_forced_after_initial"),
        sa.CheckConstraint("trigger_window_minutes > 0", name="ck_rfqs_trigger_window_positive"),
        sa.ForeignKeyConstraint(["buyer_id"], ["users.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("reference_id"),
    )
    op.create_index("ix_rfqs_bid_start_at", "rfqs", ["bid_start_at"], unique=False)
    op.create_index("ix_rfqs_buyer_id", "rfqs", ["buyer_id"], unique=False)
    op.create_index("ix_rfqs_current_bid_close_at", "rfqs", ["current_bid_close_at"], unique=False)
    op.create_index("ix_rfqs_id", "rfqs", ["id"], unique=False)
    op.create_index("ix_rfqs_reference_id", "rfqs", ["reference_id"], unique=True)

    op.create_table(
        "bids",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("rfq_id", sa.Integer(), nullable=False),
        sa.Column("supplier_id", sa.Integer(), nullable=False),
        sa.Column("carrier_name", sa.String(length=160), nullable=False),
        sa.Column("freight_charges", sa.Numeric(precision=14, scale=2), nullable=False),
        sa.Column("origin_charges", sa.Numeric(precision=14, scale=2), nullable=False),
        sa.Column("destination_charges", sa.Numeric(precision=14, scale=2), nullable=False),
        sa.Column("total_bid_amount", sa.Numeric(precision=14, scale=2), nullable=False),
        sa.Column("transit_time_days", sa.Integer(), nullable=False),
        sa.Column("quote_validity", sa.Date(), nullable=False),
        sa.Column("submitted_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.CheckConstraint("destination_charges >= 0", name="ck_bids_destination_non_negative"),
        sa.CheckConstraint("freight_charges >= 0", name="ck_bids_freight_non_negative"),
        sa.CheckConstraint("origin_charges >= 0", name="ck_bids_origin_non_negative"),
        sa.CheckConstraint("total_bid_amount >= 0", name="ck_bids_total_non_negative"),
        sa.CheckConstraint("transit_time_days > 0", name="ck_bids_transit_positive"),
        sa.ForeignKeyConstraint(["rfq_id"], ["rfqs.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["supplier_id"], ["users.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_bids_id", "bids", ["id"], unique=False)
    op.create_index("ix_bids_rfq_id", "bids", ["rfq_id"], unique=False)
    op.create_index("ix_bids_rfq_supplier", "bids", ["rfq_id", "supplier_id"], unique=False)
    op.create_index("ix_bids_rfq_total", "bids", ["rfq_id", "total_bid_amount"], unique=False)
    op.create_index("ix_bids_submitted_at", "bids", ["submitted_at"], unique=False)
    op.create_index("ix_bids_supplier_id", "bids", ["supplier_id"], unique=False)

    op.create_table(
        "auction_activities",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("rfq_id", sa.Integer(), nullable=False),
        sa.Column("bid_id", sa.Integer(), nullable=True),
        sa.Column(
            "event_type",
            sa.Enum(
                "AUCTION_CREATED",
                "BID_SUBMITTED",
                "RANK_CHANGED",
                "L1_CHANGED",
                "AUCTION_EXTENDED",
                "AUCTION_FORCE_CLOSE_REACHED",
                name="activityeventtype",
                native_enum=False,
                length=40,
            ),
            nullable=False,
        ),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("previous_close_time", sa.DateTime(timezone=True), nullable=True),
        sa.Column("new_close_time", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(["bid_id"], ["bids.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["rfq_id"], ["rfqs.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_auction_activities_created_at", "auction_activities", ["created_at"], unique=False)
    op.create_index("ix_auction_activities_id", "auction_activities", ["id"], unique=False)
    op.create_index("ix_auction_activities_rfq_created", "auction_activities", ["rfq_id", "created_at"], unique=False)
    op.create_index("ix_auction_activities_rfq_id", "auction_activities", ["rfq_id"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_auction_activities_rfq_id", table_name="auction_activities")
    op.drop_index("ix_auction_activities_rfq_created", table_name="auction_activities")
    op.drop_index("ix_auction_activities_id", table_name="auction_activities")
    op.drop_index("ix_auction_activities_created_at", table_name="auction_activities")
    op.drop_table("auction_activities")

    op.drop_index("ix_bids_supplier_id", table_name="bids")
    op.drop_index("ix_bids_submitted_at", table_name="bids")
    op.drop_index("ix_bids_rfq_total", table_name="bids")
    op.drop_index("ix_bids_rfq_supplier", table_name="bids")
    op.drop_index("ix_bids_rfq_id", table_name="bids")
    op.drop_index("ix_bids_id", table_name="bids")
    op.drop_table("bids")

    op.drop_index("ix_rfqs_reference_id", table_name="rfqs")
    op.drop_index("ix_rfqs_id", table_name="rfqs")
    op.drop_index("ix_rfqs_current_bid_close_at", table_name="rfqs")
    op.drop_index("ix_rfqs_buyer_id", table_name="rfqs")
    op.drop_index("ix_rfqs_bid_start_at", table_name="rfqs")
    op.drop_table("rfqs")

    op.drop_index("ix_users_role", table_name="users")
    op.drop_index("ix_users_id", table_name="users")
    op.drop_index("ix_users_email", table_name="users")
    op.drop_table("users")
