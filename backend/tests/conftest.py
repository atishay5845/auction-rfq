import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.security import hash_password
from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app.models.enums import UserRole
from app.models.user import User


@pytest.fixture()
def db_session():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def client(db_session):
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture()
def sample_users(db_session):
    buyer = User(
        full_name="Buyer One",
        email="buyer1@test.com",
        password_hash=hash_password("Password123!"),
        role=UserRole.BUYER,
        company_name="Buyer Corp",
    )
    sup_a = User(
        full_name="Supplier A",
        email="supa@test.com",
        password_hash=hash_password("Password123!"),
        role=UserRole.SUPPLIER,
        company_name="Alpha Logistics",
    )
    sup_b = User(
        full_name="Supplier B",
        email="supb@test.com",
        password_hash=hash_password("Password123!"),
        role=UserRole.SUPPLIER,
        company_name="Beta Freight",
    )
    sup_c = User(
        full_name="Supplier C",
        email="supc@test.com",
        password_hash=hash_password("Password123!"),
        role=UserRole.SUPPLIER,
        company_name="Gamma Cargo",
    )
    db_session.add_all([buyer, sup_a, sup_b, sup_c])
    db_session.commit()
    for user in (buyer, sup_a, sup_b, sup_c):
        db_session.refresh(user)
    return {"buyer": buyer, "a": sup_a, "b": sup_b, "c": sup_c}
