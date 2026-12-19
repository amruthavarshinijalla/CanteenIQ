
from decimal import Decimal

from app.models.user import User, UserRole
from app.models.menu import MenuItem
from app.core.security import hash_password, create_access_token


def create_student(db):
    student = User(
        name="Order Test Student",
        email="order_student@example.com",
        password_hash=hash_password("StudentTest@123"),
        role=UserRole.student,
        is_approved=True
    )
    db.add(student)
    db.commit()
    db.refresh(student)
    return student, create_access_token(str(student.id))


def create_staff(db):
    staff = User(
        name="Order Test Staff",
        email="order_staff@example.com",
        password_hash=hash_password("StaffTest@123"),
        role=UserRole.staff,
        is_approved=True
    )
    db.add(staff)
    db.commit()
    db.refresh(staff)
    return staff, create_access_token(str(staff.id))


def create_menu_item(db, stock=10):
    item = MenuItem(
        name="Order Test Rice",
        description="Testing order functionality",
        price=Decimal("60.00"),
        category="Rice",
        stock_quantity=stock,
        is_available=True,
        is_active=True
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


def test_place_order_and_reduce_stock(client, db_session):
    student, token = create_student(db_session)
    item = create_menu_item(db_session, stock=10)

    response = client.post(
        "/api/orders/",
        headers={"Authorization": f"Bearer {token}"},
        json={"items": [{"menu_item_id": item.id, "quantity": 2}]}
    )

    assert response.status_code == 201
    assert response.json()["status"] == "placed"
    assert response.json()["payment_status"] == "pending"
    assert response.json()["total_amount"] == "120.00"

    db_session.refresh(item)
    assert item.stock_quantity == 8


def test_student_order_history(client, db_session):
    student, token = create_student(db_session)
    item = create_menu_item(db_session)

    client.post(
        "/api/orders/",
        headers={"Authorization": f"Bearer {token}"},
        json={"items": [{"menu_item_id": item.id, "quantity": 1}]}
    )

    response = client.get(
        "/api/orders/",
        headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["student_id"] == student.id


def test_mock_payment(client, db_session):
    student, token = create_student(db_session)
    item = create_menu_item(db_session)

    order_response = client.post(
        "/api/orders/",
        headers={"Authorization": f"Bearer {token}"},
        json={"items": [{"menu_item_id": item.id, "quantity": 1}]}
    )

    order_id = order_response.json()["id"]

    response = client.post(
        f"/api/orders/{order_id}/pay",
        headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 200
    assert response.json()["payment_status"] == "paid"


def test_unauthenticated_order_forbidden(client, db_session):
    item = create_menu_item(db_session)

    response = client.post(
        "/api/orders/",
        json={"items": [{"menu_item_id": item.id, "quantity": 1}]}
    )

    assert response.status_code == 403


def test_order_rejected_when_stock_insufficient(client, db_session):
    student, token = create_student(db_session)
    item = create_menu_item(db_session, stock=2)
    item_id = item.id

    response = client.post(
        "/api/orders/",
        headers={"Authorization": f"Bearer {token}"},
        json={"items": [{"menu_item_id": item_id, "quantity": 5}]}
    )

    assert response.status_code == 400
    assert "Not enough stock" in response.json()["detail"]

    remaining_item = db_session.get(MenuItem, item_id)
    assert remaining_item is not None
    assert remaining_item.stock_quantity == 2


def test_staff_can_update_order_status(client, db_session):
    student, student_token = create_student(db_session)
    staff, staff_token = create_staff(db_session)
    item = create_menu_item(db_session)

    order_response = client.post(
        "/api/orders/",
        headers={"Authorization": f"Bearer {student_token}"},
        json={"items": [{"menu_item_id": item.id, "quantity": 1}]}
    )

    order_id = order_response.json()["id"]

    response = client.put(
        f"/api/orders/{order_id}/status",
        headers={"Authorization": f"Bearer {staff_token}"},
        json={"status": "preparing"}
    )

    assert response.status_code == 200
    assert response.json()["status"] == "preparing"
