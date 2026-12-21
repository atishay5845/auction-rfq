from datetime import date, timedelta
from app.core.time_utils import utc_now


def register_and_token(client, name: str, email: str, role: str, company: str = "Demo Co"):
    resp = client.post(
        "/api/auth/register",
        json={
            "full_name": name,
            "email": email,
            "password": "Password123!",
            "role": role,
            "company_name": company,
        },
    )
    assert resp.status_code == 201, resp.text
    data = resp.json()
    return data["access_token"], data["user"]


def auth_headers(token: str):
    return {"Authorization": f"Bearer {token}"}


def test_health_endpoint(client):
    resp = client.get("/api/health")
    assert resp.status_code == 200
    assert resp.json()["database"] == "connected"


def test_auth_flow_and_role_protection(client):
    buyer_token, buyer = register_and_token(client, "Buyer API", "buyer.api@test.com", "buyer")
    supplier_token, supplier = register_and_token(client, "Supplier API", "supplier.api@test.com", "supplier")

    # Duplicate email rejected
    dup = client.post(
        "/api/auth/register",
        json={"full_name": "Dup", "email": "buyer.api@test.com", "password": "Password123!", "role": "buyer"},
    )
    assert dup.status_code == 409

    # Wrong password rejected
    bad_login = client.post("/api/auth/login", json={"email": "buyer.api@test.com", "password": "wrong"})
    assert bad_login.status_code == 401

    # /auth/me does not expose password_hash
    me = client.get("/api/auth/me", headers=auth_headers(buyer_token))
    assert me.status_code == 200
    assert me.json()["email"] == buyer["email"]
    assert "password_hash" not in me.json()

    now = utc_now()
    rfq_payload = {
        "rfq_name": "Mumbai to Dubai FCL",
        "reference_id": "RFQ-API-001",
        "pickup_service_date": str(date.today() + timedelta(days=10)),
        "bid_start_at": (now - timedelta(minutes=10)).isoformat(),
        "bid_close_at": (now + timedelta(minutes=8)).isoformat(),
        "forced_bid_close_at": (now + timedelta(minutes=30)).isoformat(),
        "trigger_window_minutes": 10,
        "extension_duration_minutes": 5,
        "extension_trigger_type": "l1_rank_change",
    }

    # Supplier cannot create RFQ
    forbidden_rfq = client.post("/api/rfqs", json=rfq_payload, headers=auth_headers(supplier_token))
    assert forbidden_rfq.status_code == 403

    # Invalid schedule rejected
    invalid_payload = dict(rfq_payload, reference_id="RFQ-API-BAD", forced_bid_close_at=rfq_payload["bid_close_at"])
    assert client.post("/api/rfqs", json=invalid_payload, headers=auth_headers(buyer_token)).status_code == 422

    # Buyer creates RFQ
    created = client.post("/api/rfqs", json=rfq_payload, headers=auth_headers(buyer_token))
    assert created.status_code == 201, created.text
    rfq_id = created.json()["id"]
    assert created.json()["status"] == "Active"

    # Duplicate reference ID rejected
    assert client.post("/api/rfqs", json=rfq_payload, headers=auth_headers(buyer_token)).status_code == 409

    bid_payload = {
        "carrier_name": "Hapag-Lloyd",
        "freight_charges": "50000.00",
        "origin_charges": "6000.50",
        "destination_charges": "4500.25",
        "transit_time_days": 12,
        "quote_validity": str(date.today() + timedelta(days=30)),
    }

    # Buyer cannot submit supplier bid
    assert client.post(f"/api/rfqs/{rfq_id}/bids", json=bid_payload, headers=auth_headers(buyer_token)).status_code == 403

    # Supplier submits bid inside trigger window (first L1 -> extends!)
    bid_resp = client.post(f"/api/rfqs/{rfq_id}/bids", json=bid_payload, headers=auth_headers(supplier_token))
    assert bid_resp.status_code == 201, bid_resp.text
    bid_data = bid_resp.json()
    assert bid_data["bid"]["total_bid_amount"] == "60500.75"
    assert bid_data["new_rank"] == "L1"
    assert bid_data["extended"] is True

    # Leaderboard, bids, activity, and dashboard summary all return real data
    lb = client.get(f"/api/rfqs/{rfq_id}/leaderboard", headers=auth_headers(buyer_token))
    assert lb.status_code == 200
    assert len(lb.json()) == 1
    assert lb.json()[0]["supplier_id"] == supplier["id"]

    bids_list = client.get(f"/api/rfqs/{rfq_id}/bids", headers=auth_headers(buyer_token))
    assert bids_list.status_code == 200
    assert len(bids_list.json()) == 1

    activity = client.get(f"/api/rfqs/{rfq_id}/activity", headers=auth_headers(buyer_token))
    assert activity.status_code == 200
    event_types = {a["event_type"] for a in activity.json()}
    assert {"auction_created", "bid_submitted", "l1_changed", "auction_extended"}.issubset(event_types)

    summary = client.get("/api/dashboard/summary", headers=auth_headers(buyer_token))
    assert summary.status_code == 200
    assert summary.json()["active_auctions"] == 1
    assert summary.json()["total_extensions_count"] == 1
