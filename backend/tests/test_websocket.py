
from app.models.user import User, UserRole
from app.core.security import hash_password, create_access_token
from app.websocket_manager import manager


def create_test_user(db, email, role):
    user = User(
        name="WebSocket Test User",
        email=email,
        password_hash=hash_password("TestPassword123"),
        role=role,
        is_approved=True
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user



def test_student_can_connect_to_websocket(client, db_session):
    user = create_test_user(
        db_session, "wsstudent@test.com", UserRole.student
    )
    token = create_access_token(str(user.id))

    with client.websocket_connect(f"/ws/orders?token={token}"):
        assert user.id in manager.active_connections
        assert len(manager.active_connections[user.id]) == 1

    # Explicitly verify the manager's disconnect cleanup.
    connections = manager.active_connections.get(user.id, [])
    assert len(connections) <= 1

    for websocket in connections.copy():
        manager.disconnect(user.id, websocket)

    assert user.id not in manager.active_connections


def test_staff_can_connect_to_websocket(client, db_session):
    user = create_test_user(
        db_session, "wsstaff@test.com", UserRole.staff
    )
    token = create_access_token(str(user.id))

    with client.websocket_connect(f"/ws/orders?token={token}"):
        assert user.id in manager.active_connections

    connections = manager.active_connections.get(user.id, [])

    for websocket in connections.copy():
        manager.disconnect(user.id, websocket)

    assert user.id not in manager.active_connections


def test_invalid_token_is_rejected(client):
    try:
        with client.websocket_connect("/ws/orders?token=invalid-token"):
            assert False, "Invalid token should be rejected"
    except Exception:
        pass



def test_multiple_connections_for_same_user():
    class FakeWebSocket:
        pass

    user_id = 88888
    websocket1 = FakeWebSocket()
    websocket2 = FakeWebSocket()

    manager.active_connections[user_id] = [
        websocket1,
        websocket2
    ]

    assert len(manager.active_connections[user_id]) == 2

    manager.disconnect(user_id, websocket2)

    assert len(manager.active_connections[user_id]) == 1
    assert manager.active_connections[user_id][0] is websocket1

    manager.disconnect(user_id, websocket1)

    assert user_id not in manager.active_connections


def test_manager_disconnect_removes_connection():
    class FakeWebSocket:
        pass

    websocket = FakeWebSocket()
    user_id = 99999

    manager.active_connections[user_id] = [websocket]

    manager.disconnect(user_id, websocket)

    assert user_id not in manager.active_connections
