from models import SQLModel, engine, User, Account
from datetime import datetime

def init_db():
    # Create all tables
    SQLModel.metadata.create_all(engine)

    # Create a default user if none exists
    from sqlmodel import Session, select
    with Session(engine) as session:
        statement = select(User)
        users = session.exec(statement).all()
        if not users:
            default_user = User(
                id=1,
                email="default@example.com",
                hashed_password="default",
                created_at=datetime.utcnow()
            )
            session.add(default_user)
            session.commit()

if __name__ == "__main__":
    print("Initializing database...")
    init_db()
    print("Database initialized successfully!")