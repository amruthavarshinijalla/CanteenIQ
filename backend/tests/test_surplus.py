
from datetime import datetime, timedelta, timezone

from app.models.user import User, UserRole
from app.core.security import hash_password, create_access_token
from app.models.surplus import SurplusFood


def create_user(db, role, email, approved=True):
    user = User(
        name=f"Test {role.value}",
        email=email,
        password_hash=hash_password("TestPassword@123"),
        role=role,
        is_approved=approved
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user, create_access_token(str(user.id))


def test_staff_can_create_surplus(client, db_session):
    staff, token = create_user(
        db_session,
        UserRole.staff,
        "surplus_staff@example.com"
    )

    expiry = (datetime.now(timezone.utc) + timedelta(hours=5)).isoformat()

    response = client.post(
        "/api/surplus/",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "food_name": "Vegetable Rice",
            "description": "Fresh surplus food",
            "quantity": 10,
            "expiry_time": expiry
        }
    )

    assert response.status_code == 201
    assert response.json()["food_name"] == "Vegetable Rice"
    assert response.json()["quantity"] == 10
    assert response.json()["status"] == "available"


def test_student_cannot_create_surplus(client, db_session):
    student, token = create_user(
        db_session,
        UserRole.student,
        "surplus_student@example.com"
    )

    response = client.post(
        "/api/surplus/",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "food_name": "Vegetable Rice",
            "description": "Test food",
            "quantity": 5,
            "expiry_time": (
                datetime.now(timezone.utc) + timedelta(hours=5)
            ).isoformat()
        }
    )

    assert response.status_code == 403


def test_surplus_creation_requires_authentication(client):
    response = client.post(
        "/api/surplus/",
        json={
            "food_name": "Vegetable Rice",
            "description": "Test food",
            "quantity": 5,
            "expiry_time": (
                datetime.now(timezone.utc) + timedelta(hours=5)
            ).isoformat()
        }
    )

    assert response.status_code == 403


def test_expired_surplus_creation_rejected(client, db_session):
    staff, token = create_user(
        db_session,
        UserRole.staff,
        "expired_staff@example.com"
    )

    expiry = (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat()

    response = client.post(
        "/api/surplus/",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "food_name": "Expired Rice",
            "description": "Expired test food",
            "quantity": 5,
            "expiry_time": expiry
        }
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Expiry time must be in the future"


def test_approved_ngo_can_view_surplus(client, db_session):
    ngo, token = create_user(
        db_session,
        UserRole.ngo,
        "surplus_ngo@example.com"
    )

    staff, staff_token = create_user(
        db_session,
        UserRole.staff,
        "surplus_creator@example.com"
    )

    expiry = datetime.now(timezone.utc) + timedelta(hours=5)

    food = SurplusFood(
        staff_id=staff.id,
        food_name="Fresh Rice",
        description="Available food",
        quantity=10,
        expiry_time=expiry,
        status="available"
    )

    db_session.add(food)
    db_session.commit()

    response = client.get(
        "/api/surplus/",
        headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 200
    assert any(item["food_name"] == "Fresh Rice" for item in response.json())


def test_student_cannot_view_surplus(client, db_session):
    student, token = create_user(
        db_session,
        UserRole.student,
        "surplus_view_student@example.com"
    )

    response = client.get(
        "/api/surplus/",
        headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 403
