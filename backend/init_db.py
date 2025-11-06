from models import SQLModel, engine, User, Account, PaymentMethodDetails
from datetime import datetime
from constants import PaymentMethod, DEFAULT_PAYMENT_METHOD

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
                default_payment_method=DEFAULT_PAYMENT_METHOD,
                created_at=datetime.utcnow()
            )
            session.add(default_user)
            session.commit()

            # Add default payment methods
            default_methods = [
                PaymentMethodDetails(
                    user_id=1,
                    method_type=PaymentMethod.UPI,
                    name="UPI",
                    is_default=True
                ),
                PaymentMethodDetails(
                    user_id=1,
                    method_type=PaymentMethod.CREDIT_CARD,
                    name="Credit Card",
                    is_default=True
                ),
                PaymentMethodDetails(
                    user_id=1,
                    method_type=PaymentMethod.CASH,
                    name="Cash",
                    is_default=True
                )
            ]
            for method in default_methods:
                session.add(method)
            session.commit()

if __name__ == "__main__":
    print("Initializing database with new schema...")
    # Remove existing database file to start fresh
    import os
    if os.path.exists("./data.db"):
        os.remove("./data.db")
    init_db()
    print("Database initialized successfully!")