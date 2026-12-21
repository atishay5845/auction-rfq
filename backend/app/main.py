from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import activity, auth, bids, dashboard, health, rfqs
from app.core.config import get_settings

settings = get_settings()

app = FastAPI(
    title="British Auction RFQ API",
    description=(
        "REST API for a reverse British Auction procurement platform with "
        "configurable extension triggers, supplier rankings, forced close limits, "
        "and chronological activity logging."
    ),
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, prefix="/api")
app.include_router(auth.router, prefix="/api")
app.include_router(rfqs.router, prefix="/api")
app.include_router(bids.router, prefix="/api")
app.include_router(activity.router, prefix="/api")
app.include_router(dashboard.router, prefix="/api")


@app.get("/", tags=["Root"])
def root():
    return {
        "message": "British Auction RFQ API is running.",
        "docs_url": "/docs",
        "health_url": "/api/health",
    }
