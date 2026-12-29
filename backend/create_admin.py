"""Make an existing account an admin: ADMIN_EMAIL=you@example.com python create_admin.py"""
import asyncio
import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

load_dotenv()


async def create_admin():
    email = os.environ["ADMIN_EMAIL"]
    db = AsyncIOMotorClient(os.environ["MONGO_URL"])[os.environ["DB_NAME"]]
    res = await db.customers.update_one({"email": email}, {"$set": {"role": "admin"}})
    print("Admin role set." if res.matched_count else "No account with that email. Register it on the site first.")


if __name__ == "__main__":
    asyncio.run(create_admin())
