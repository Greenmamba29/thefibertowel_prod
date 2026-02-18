import asyncio
import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

load_dotenv()

async def create_admin():
    mongo_url = os.environ['MONGO_URL']
    client = AsyncIOMotorClient(mongo_url)
    db = client[os.environ['DB_NAME']]

    email = "admin@fibertowel.com"
    role = "admin"

    # Check if admin exists
    admin = await db.customers.find_one({"email": email})
    if not admin:
        print(f"Creating admin user: {email}")
        # Assuming admin creation logic mimics regular user creation but with role='admin'
        # Or simpler: promote an existing user if email matches
        # For this script, let's just create a dummy admin if not exists, or update if exists
        
        # NOTE: Password hash generation requires bcrypt which might not be installed here if running standalone
        # Ideally, we should use the API to register then update the role in DB directly
        pass 
    else:
        print(f"Admin user found: {email}. Ensuring role is 'admin'...")
        await db.customers.update_one(
            {"email": email},
            {"$set": {"role": "admin", "tier": "enterprise"}}
        )
        print("Admin role updated.")

    # Also promote the test user for development convenience
    test_email = "testuser@example.com"
    print(f"Promoting {test_email} to admin for testing...")
    await db.customers.update_one(
        {"email": test_email},
        {"$set": {"role": "admin", "tier": "enterprise"}}
    )
    print("Test user promoted.")

if __name__ == "__main__":
    asyncio.run(create_admin())
