
from getpass import getpass

from app.db.session import SessionLocal
from app.models.user import User, UserRole
from app.core.security import hash_password


db = SessionLocal()

try:
    name = input("Enter staff name: ").strip()
    email = input("Enter staff email: ").strip().lower()
    password = getpass("Enter staff password: ")

    if len(name) < 2 or len(password) < 8:
        raise ValueError("Name must have 2+ characters and password 8+ characters.")

    existing_user = db.query(User).filter(User.email == email).first()

    if existing_user:
        print("This email is already registered. No account was created.")
    else:
        staff = User(
            name=name,
            email=email,
            password_hash=hash_password(password),
            role=UserRole.staff,
            is_approved=True
        )

        db.add(staff)
        db.commit()

        print("Staff account created successfully.")

except Exception as error:
    db.rollback()
    print("Error:", error)

finally:
    db.close()
