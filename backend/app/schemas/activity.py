from datetime import datetime
from pydantic import BaseModel, ConfigDict

from app.models.enums import ActivityEventType


class ActivityOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    rfq_id: int
    bid_id: int | None
    event_type: ActivityEventType
    description: str
    previous_close_time: datetime | None
    new_close_time: datetime | None
    created_at: datetime
