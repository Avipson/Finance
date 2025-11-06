from enum import Enum

class PaymentMethod(str, Enum):
    UPI = "UPI"
    CREDIT_CARD = "CREDIT_CARD"
    DEBIT_CARD = "DEBIT_CARD"
    BANK_TRANSFER = "BANK_TRANSFER"
    CASH = "CASH"

class TransactionType(str, Enum):
    CREDIT = "CREDIT"
    DEBIT = "DEBIT"

DEFAULT_CATEGORIES = [
    "Food & Dining",
    "Shopping",
    "Transportation",
    "Bills & Utilities",
    "Entertainment",
    "Health & Medical",
    "Travel",
    "Education",
    "Personal Care",
    "Groceries",
    "Investments",
    "Gifts & Donations",
    "Other"
]

DEFAULT_CURRENCY = "INR"
DEFAULT_PAYMENT_METHOD = PaymentMethod.UPI
DEFAULT_TRANSACTION_TYPE = TransactionType.DEBIT
DEFAULT_PAYMENT_METHOD = PaymentMethod.UPI
DEFAULT_TRANSACTION_TYPE = TransactionType.DEBIT