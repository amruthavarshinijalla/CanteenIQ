
def test_student_registration(client):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Test Student",
            "email": "student_test@example.com",
            "password": "StudentTest@123",
            "role": "student"
        }
    )

    assert response.status_code == 201
    assert response.json()["user"]["role"] == "student"
    assert response.json()["user"]["is_approved"] is True


def test_student_login(client):
    client.post(
        "/api/auth/register",
        json={
            "name": "Login Student",
            "email": "login_test@example.com",
            "password": "StudentTest@123",
            "role": "student"
        }
    )

    response = client.post(
        "/api/auth/login",
        json={
            "email": "login_test@example.com",
            "password": "StudentTest@123"
        }
    )

    assert response.status_code == 200
    assert "access_token" in response.json()


def test_current_user(client):
    registration = client.post(
        "/api/auth/register",
        json={
            "name": "Profile Student",
            "email": "profile_test@example.com",
            "password": "StudentTest@123",
            "role": "student"
        }
    )

    token = registration.json()["access_token"]

    response = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"}
    )

    assert response.status_code == 200
    assert response.json()["email"] == "profile_test@example.com"


def test_staff_registration_forbidden(client):
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Test Staff",
            "email": "staff_test@example.com",
            "password": "StaffTest@123",
            "role": "staff"
        }
    )

    assert response.status_code == 403


def test_unapproved_ngo_login_forbidden(client):
    client.post(
        "/api/auth/register",
        json={
            "name": "Test NGO",
            "email": "ngo_test@example.com",
            "password": "NgoTest@123",
            "role": "ngo"
        }
    )

    response = client.post(
        "/api/auth/login",
        json={
            "email": "ngo_test@example.com",
            "password": "NgoTest@123"
        }
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "NGO account is awaiting staff approval"
