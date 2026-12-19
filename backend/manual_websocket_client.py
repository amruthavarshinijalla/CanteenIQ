
import asyncio
import websockets
import json

TOKEN = input("Enter your student access token: ")

async def test_connection():
    url = f"ws://127.0.0.1:8000/ws/orders?token={TOKEN}"

    async with websockets.connect(url) as websocket:
        print("WebSocket connected successfully!")
        print("Waiting for order notifications...")

        message = await websocket.recv()
        print("Notification received:")
        print(json.loads(message))


asyncio.run(test_connection())
