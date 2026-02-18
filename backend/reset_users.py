
import asyncio
import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
import bcrypt
import uuid
from datetime import datetime, timezone

load_dotenv('/app/backend/.env')

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

async def reset_users():
    mongo_url = os.environ.get('MONGO_URL')
    if not mongo_url:
        print("MONGO_URL not found")
        return

    client = AsyncIOMotorClient(mongo_url)
    db = client[os.environ['DB_NAME']]
    
    users_to_fix = [
        {
            "email": "admin@fibertowel.com",
            "password": "password",
            "role": "admin",
            "company_name": "FiberTowel Admin HQ",
            "tier": "enterprise",
            "net_30_enabled": True
        },
        {
            "email": "testuser@example.com",
            "password": "password",
            "role": "buyer",
            "company_name": "Test Company LLC",
            "tier": "standard",
            "net_30_enabled": False
        },
        {
            "email": "standard@fibertowel.com",
            "password": "password",
            "role": "buyer",
            "company_name": "Standard Corp",
            "tier": "standard",
            "net_30_enabled": False
        }
    ]

    print("Resetting user accounts...")

    for u in users_to_fix:
        # Check if exists
        existing = await db.customers.find_one({"email": u["email"]})
        
        user_doc = {
            "email": u["email"],
            "password_hash": hash_password(u["password"]),
            "company_name": u["company_name"],
            "industry": "technology",
            "role": u["role"],
            "tier": u["tier"],
            "net_30_enabled": u["net_30_enabled"],
            "updated_at": datetime.now(timezone.utc).isoformat()
        }

        if existing:
            await db.customers.update_one(
                {"email": u["email"]},
                {"$set": user_doc}
            )
            print(f"Updated {u['email']} -> Role: {u['role']}, Pass: {u['password']}")
        else:
            user_doc["id"] = str(uuid.uuid4())
            user_doc["created_at"] = datetime.now(timezone.utc).isoformat()
            await db.customers.insert_one(user_doc)
            print(f"Created {u['email']} -> Role: {u['role']}, Pass: {u['password']}")

    print("\nDONE. You can now login with:")
    for u in users_to_fix:
        print(f" - {u['email']} / {u['password']} ({u['role']})")

if __name__ == "__main__":
    asyncio.run(reset_users())
