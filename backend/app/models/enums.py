from enum import Enum


class UserRole(str, Enum):
    BUYER = "buyer"
    SUPPLIER = "supplier"


class AuctionStatus(str, Enum):
    SCHEDULED = "Scheduled"
    ACTIVE = "Active"
    CLOSED = "Closed"
    FORCE_CLOSED = "Force Closed"


class ExtensionTriggerType(str, Enum):
    BID_RECEIVED = "bid_received"
    ANY_RANK_CHANGE = "any_rank_change"
    L1_RANK_CHANGE = "l1_rank_change"


class ActivityEventType(str, Enum):
    AUCTION_CREATED = "auction_created"
    BID_SUBMITTED = "bid_submitted"
    RANK_CHANGED = "rank_changed"
    L1_CHANGED = "l1_changed"
    AUCTION_EXTENDED = "auction_extended"
    AUCTION_FORCE_CLOSE_REACHED = "auction_force_close_reached"
