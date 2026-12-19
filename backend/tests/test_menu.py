
def test_get_menu_public(client):
    response = client.get("/api/menu/")

    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_create_menu_without_authentication_forbidden(client):
    response = client.post(
        "/api/menu/",
        json={
            "name": "Test Rice",
            "description": "Testing menu creation",
            "price": 60,
            "category": "Rice",
            "stock_quantity": 10,
            "is_available": True
        }
    )

    assert response.status_code == 403


def test_student_cannot_create_menu(client):
    registration = client.post(
        "/api/auth/register",
        json={
            "name": "Menu Test Student",
            "email": "menu_student@example.com",
            "password": "StudentTest@123",
            "role": "student"
        }
    )

    token = registration.json()["access_token"]

    response = client.post(
        "/api/menu/",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "name": "Test Rice",
            "description": "Testing menu creation",
            "price": 60,
            "category": "Rice",
            "stock_quantity": 10,
            "is_available": True
        }
    )

    assert response.status_code == 403


def test_create_menu_as_staff(client, db_session):
    from app.models.user import User, UserRole
    from app.core.security import hash_password, create_access_token

    staff = User(
        name="Test Staff",
        email="menu_staff@example.com",
        password_hash=hash_password("StaffTest@123"),
        role=UserRole.staff,
        is_approved=True
    )

    db_session.add(staff)
    db_session.commit()
    db_session.refresh(staff)

    token = create_access_token(str(staff.id))

    response = client.post(
        "/api/menu/",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "name": "Test Rice",
            "description": "Testing menu creation",
            "price": 60,
            "category": "Rice",
            "stock_quantity": 10,
            "is_available": True
        }
    )

    assert response.status_code == 201
    assert response.json()["name"] == "Test Rice"
    assert response.json()["stock_quantity"] == 10


def test_invalid_menu_price(client, db_session):
    from app.models.user import User, UserRole
    from app.core.security import hash_password, create_access_token

    staff = User(
        name="Price Test Staff",
        email="price_staff@example.com",
        password_hash=hash_password("StaffTest@123"),
        role=UserRole.staff,
        is_approved=True
    )

    db_session.add(staff)
    db_session.commit()
    db_session.refresh(staff)

    token = create_access_token(str(staff.id))

    response = client.post(
        "/api/menu/",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "name": "Invalid Rice",
            "price": -10,
            "category": "Rice",
            "stock_quantity": 10
        }
    )

    assert response.status_code == 422
