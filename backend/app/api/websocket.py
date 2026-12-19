
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Depends
from fastapi import status, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.api.deps import get_user_from_token
from app.websocket_manager import manager


router = APIRouter(tags=["WebSocket"])


@router.websocket("/ws/orders")
async def order_websocket(
    websocket: WebSocket,
    token: str,
    db: Session = Depends(get_db)
):
    try:
        user = get_user_from_token(token, db)
    except HTTPException:
        await websocket.close(
            code=status.WS_1008_POLICY_VIOLATION
        )
        return

    await manager.connect(user.id, websocket)

    try:
        while True:
            await websocket.receive_text()

    except WebSocketDisconnect:
        manager.disconnect(user.id, websocket)

    finally:
        db.close()
