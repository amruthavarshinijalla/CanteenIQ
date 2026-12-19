
from datetime import datetime, timedelta, timezone

from app.models.user import User, UserRole
from app.models.menu import MenuItem
from app.models.order import Order, OrderItem
from app.core.security import hash_password


def create_staff(db):
    staff = User(
        name="Test Staff",
        email="demandstaff@test.com",
        password_hash=hash_password("TestPassword123"),
        role=UserRole.staff,
        is_approved=True
    )
    db.add(staff)
    db.commit()
    db.refresh(staff)
    return staff


def create_student(db):
    student = User(
        name="Test Student",
        email="demandstudent@test.com",
        password_hash=hash_password("TestPassword123"),
        role=UserRole.student,
        is_approved=True
    )
    db.add(student)
    db.commit()
    db.refresh(student)
    return student


def create_menu_item(db, name="Test Rice", stock=5):
    item = MenuItem(
        name=name,
        description="Demand test item",
        price=50,
        category="Rice",
        stock_quantity=stock,
        is_available=True,
        is_active=True
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


def get_token(client, email, password="TestPassword123"):
    response = client.post(
        "/api/auth/login",
        json={"email": email, "password": password}
    )
    assert response.status_code == 200
    return response.json()["access_token"]


def add_order(db, student, item, quantity, days_ago):
    created_at = datetime.now(timezone.utc) - timedelta(days=days_ago)

    order = Order(
        student_id=student.id,
        total_amount=50 * quantity,
        status="placed",
        payment_status="pending",
        created_at=created_at
    )
    db.add(order)
    db.flush()

    order_item = OrderItem(
        order_id=order.id,
        menu_item_id=item.id,
        quantity=quantity,
        unit_price=50
    )
    db.add(order_item)
    db.commit()


def test_staff_can_view_demand_predictions(client, db_session):
    staff = create_staff(db_session)
    token = get_token(client, staff.email)

    response = client.get(
        "/api/demand/predictions",
        headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_student_cannot_view_demand_predictions(client, db_session):
    student = create_student(db_session)
    token = get_token(client, student.email)

    response = client.get(
        "/api/demand/predictions",
        headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 403


def test_unauthenticated_user_cannot_view_demand_predictions(client):
    response = client.get("/api/demand/predictions")

    assert response.status_code in (401, 403)


def test_demand_prediction_calculation(client, db_session):
    staff = create_staff(db_session)
    student = create_student(db_session)
    item = create_menu_item(db_session, stock=5)

    # Both orders fall inside the latest 14-day forecast window.
    add_order(db_session, student, item, 10, 10)
    add_order(db_session, student, item, 7, 3)

    token = get_token(client, staff.email)

    response = client.get(
        "/api/demand/predictions",
        headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 200

    prediction = next(
        result for result in response.json()
        if result["menu_item_id"] == item.id
    )

    assert prediction["total_orders"] == 17
    assert prediction["average_daily_demand"] == 1.21
    assert prediction["predicted_demand"] == 8
    assert prediction["actual_demand"] == 7
    assert prediction["prediction_accuracy"] == 71.43
    assert prediction["recommendation"] == (
        "Increase stock to meet predicted demand. "
        "Historical prediction accuracy: 71.43%."
    )


def test_no_historical_demand_recommendation(client, db_session):
    staff = create_staff(db_session)
    item = create_menu_item(db_session, stock=10)

    token = get_token(client, staff.email)

    response = client.get(
        "/api/demand/predictions",
        headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 200

    prediction = next(
        result for result in response.json()
        if result["menu_item_id"] == item.id
    )

    assert prediction["total_orders"] == 0
    assert prediction["predicted_demand"] == 0
    assert prediction["prediction_accuracy"] is None
    assert prediction["recommendation"] == (
        "No recent orders. Monitor demand before increasing stock. "
        "Not enough historical data to calculate accuracy."
    )


def test_sufficient_stock_recommendation(client, db_session):
    staff = create_staff(db_session)
    student = create_student(db_session)
    item = create_menu_item(db_session, stock=20)

    add_order(db_session, student, item, 10, 10)

    token = get_token(client, staff.email)

    response = client.get(
        "/api/demand/predictions",
        headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 200

    prediction = next(
        result for result in response.json()
        if result["menu_item_id"] == item.id
    )

    assert prediction["predicted_demand"] == 5
    assert prediction["recommendation"] == (
        "Current stock appears sufficient. "
        "Historical prediction accuracy: 0%."
    )
