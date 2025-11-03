"""Simple rule-based classifier for transaction categories.

This is intentionally tiny and easy to replace with an ML model later.
"""
from typing import Optional

KEYWORD_MAP = {
    "food": ["restaurant", "cafe", "coffee", "lunch", "dinner", "uber eats", "ubereats", "mcdonald", "kfc", "pizza", "burger", "grocer", "grocery"],
    "transport": ["uber", "taxi", "bus", "train", "metro", "fuel", "gas", "parking"],
    "rent": ["rent", "landlord", "apartment", "lease"],
    "entertainment": ["netflix", "spotify", "movie", "concert", "ticket", "game"],
    "utilities": ["electric", "water", "gas bill", "internet", "wifi", "phone"],
    "shopping": ["amazon", "store", "mall", "shopping", "clothes"],
}


def classify(note: Optional[str], hint: Optional[str] = None) -> str:
    """Return a category string. If hint is provided, prefer it.

    note: textual description or merchant.
    hint: optional category suggested by the user/client.
    """
    if hint:
        return hint
    text = (note or "").lower()
    for cat, keywords in KEYWORD_MAP.items():
        for kw in keywords:
            if kw in text:
                return cat
    return "uncategorized"
