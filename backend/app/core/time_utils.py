from datetime import datetime, timezone


def utc_now() -> datetime:
    """Return the current timezone-aware UTC datetime."""
    return datetime.now(timezone.utc)


def ensure_utc(dt: datetime | None) -> datetime | None:
    """Convert naive or offset datetimes into timezone-aware UTC datetimes.

    SQLite omits timezone offsets when returning stored timestamps, so
    normalizing here keeps comparisons consistent across SQLite and PostgreSQL.
    """
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)
