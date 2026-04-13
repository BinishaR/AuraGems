# backend/routers/user_router.py

from fastapi import APIRouter, Depends
from backend.database import execute_query
from backend.auth import get_current_user

router = APIRouter(prefix="/api/user", tags=["User"])


@router.get("/dashboard")
def get_dashboard(user: dict = Depends(get_current_user)):

    # get user info
    user_info = execute_query(
        "SELECT id, name, email, created_at FROM users WHERE id = %s",
        [user["user_id"]], fetch_one=True
    )

    # get order history
    orders = execute_query(
        """SELECT
               o.id,
               o.amount,
               o.status,
               o.created_at,
               j.name       as jewellery_name,
               j.image_path as jewellery_image,
               j.material   as material,
               j.category   as category,
               j.color      as color
           FROM orders o
           JOIN jewellery_products j ON o.jewellery_id = j.id
           WHERE o.user_id = %s
           ORDER BY o.created_at DESC""",
        [user["user_id"]], fetch=True
    )

    # stats
    total_orders     = len(orders)
    confirmed_orders = [o for o in orders if o["status"] == "confirmed"]
    total_spent      = sum(o["amount"] for o in confirmed_orders)

    return {
        "user":          user_info,
        "orders":        orders,
        "total_orders":  total_orders,
        "total_spent":   total_spent,
        "confirmed":     len(confirmed_orders)
    }