
from datetime import datetime, timedelta, timezone

from app.models.user import User, UserRole
from app.models.surplus import SurplusFood
from app.models.claim import FoodClaim
from app.core.security import hash_password, create_access_token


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


def create_surplus(db, staff, quantity=10, status="available", expired=False):
    expiry = (
        datetime.now(timezone.utc) - timedelta(hours=1)
        if expired
        else datetime.now(timezone.utc) + timedelta(hours=5)
    )

    food = SurplusFood(
        staff_id=staff.id,
        food_name="Test Rice",
        description="Food claim testing",
        quantity=quantity,
        expiry_time=expiry,
        status=status
    )

    db.add(food)
    db.commit()
    db.refresh(food)
    return food


def test_ngo_can_claim_surplus_food(client, db_session):
    staff, staff_token = create_user(
        db_session, UserRole.staff, "claim_staff@example.com"
    )
    ngo, ngo_token = create_user(
        db_session, UserRole.ngo, "claim_ngo@example.com"
    )

    food = create_surplus(db_session, staff, quantity=10)

    response = client.post(
        f"/api/claims/{food.id}",
        headers={"Authorization": f"Bearer {ngo_token}"},
        json={"quantity": 4}
    )

    assert response.status_code == 201
    assert response.json()["quantity"] == 4

    remaining_food = db_session.get(SurplusFood, food.id)
    assert remaining_food.quantity == 6


def test_claim_quantity_cannot_exceed_available(client, db_session):
    staff, _ = create_user(
        db_session, UserRole.staff, "claim_limit_staff@example.com"
    )
    ngo, ngo_token = create_user(
        db_session, UserRole.ngo, "claim_limit_ngo@example.com"
    )

    food = create_surplus(db_session, staff, quantity=3)

    response = client.post(
        f"/api/claims/{food.id}",
        headers={"Authorization": f"Bearer {ngo_token}"},
        json={"quantity": 5}
    )

    assert response.status_code == 400
    assert response.json()["detail"] == (
        "Requested quantity exceeds available quantity"
    )

    remaining_food = db_session.get(SurplusFood, food.id)
    assert remaining_food.quantity == 3


def test_ngo_cannot_claim_same_food_twice(client, db_session):
    staff, _ = create_user(
        db_session, UserRole.staff, "duplicate_staff@example.com"
    )
    ngo, ngo_token = create_user(
        db_session, UserRole.ngo, "duplicate_ngo@example.com"
    )

    food = create_surplus(db_session, staff, quantity=10)

    first_response = client.post(
        f"/api/claims/{food.id}",
        headers={"Authorization": f"Bearer {ngo_token}"},
        json={"quantity": 2}
    )

    assert first_response.status_code == 201

    second_response = client.post(
        f"/api/claims/{food.id}",
        headers={"Authorization": f"Bearer {ngo_token}"},
        json={"quantity": 2}
    )

    assert second_response.status_code == 400
    assert second_response.json()["detail"] == (
        "This NGO has already claimed this food post"
    )


def test_claim_expired_food_rejected(client, db_session):
    staff, _ = create_user(
        db_session, UserRole.staff, "expired_claim_staff@example.com"
    )
    ngo, ngo_token = create_user(
        db_session, UserRole.ngo, "expired_claim_ngo@example.com"
    )

    food = create_surplus(db_session, staff, expired=True)

    response = client.post(
        f"/api/claims/{food.id}",
        headers={"Authorization": f"Bearer {ngo_token}"},
        json={"quantity": 1}
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "This food has expired"


def test_claim_nonexistent_food_rejected(client, db_session):
    ngo, ngo_token = create_user(
        db_session, UserRole.ngo, "missing_claim_ngo@example.com"
    )

    response = client.post(
        "/api/claims/99999",
        headers={"Authorization": f"Bearer {ngo_token}"},
        json={"quantity": 1}
    )

    assert response.status_code == 404


def test_student_cannot_claim_surplus(client, db_session):
    staff, _ = create_user(
        db_session, UserRole.staff, "student_claim_staff@example.com"
    )
    student, student_token = create_user(
        db_session, UserRole.student, "student_claim@example.com"
    )

    food = create_surplus(db_session, staff)

    response = client.post(
        f"/api/claims/{food.id}",
        headers={"Authorization": f"Bearer {student_token}"},
        json={"quantity": 1}
    )

    assert response.status_code == 403


def test_ngo_can_view_own_claims(client, db_session):
    staff, _ = create_user(
        db_session, UserRole.staff, "my_claim_staff@example.com"
    )
    ngo, ngo_token = create_user(
        db_session, UserRole.ngo, "my_claim_ngo@example.com"
    )

    food = create_surplus(db_session, staff)

    claim = FoodClaim(
        surplus_food_id=food.id,
        ngo_id=ngo.id,
        quantity=2
    )
    db_session.add(claim)
    db_session.commit()

    response = client.get(
        "/api/claims/my",
        headers={"Authorization": f"Bearer {ngo_token}"}
    )

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["quantity"] == 2


def test_unapproved_ngo_cannot_claim(client, db_session):
    staff, _ = create_user(
        db_session, UserRole.staff, "unapproved_staff@example.com"
    )
    ngo, ngo_token = create_user(
        db_session,
        UserRole.ngo,
        "unapproved_claim_ngo@example.com",
        approved=False
    )

    food = create_surplus(db_session, staff)

    response = client.post(
        f"/api/claims/{food.id}",
        headers={"Authorization": f"Bearer {ngo_token}"},
        json={"quantity": 1}
    )

    assert response.status_code == 403
