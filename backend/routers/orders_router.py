# # backend/routers/orders_router.py

# from fastapi import APIRouter, Depends, HTTPException
# from backend.database import execute_query
# from backend.auth import get_current_user
# from backend.schemas import CreateOrderRequest


# router = APIRouter(prefix="/api/orders", tags=["Orders"])


# @router.post("/create")
# def create_order(
#     req:  CreateOrderRequest,
#     user: dict = Depends(get_current_user)
# ):
#     # get jewellery item
#     item = execute_query(
#         "SELECT * FROM jewellery_products WHERE id = %s AND is_sold = FALSE",
#         [req.jewellery_id], fetch_one=True
#     )

#     if not item:
#         raise HTTPException(status_code=404, detail="Item not found or already sold")

#     # create order
#     order_id = execute_query(
#         """INSERT INTO orders
#            (user_id, jewellery_id, amount, status)
#            VALUES (%s, %s, %s, 'pending')""",
#         [user["user_id"], req.jewellery_id, item["price"]]
#     )

#     return {
#         "order_id":     order_id,
#         "jewellery_id": req.jewellery_id,
#         "amount":       item["price"],
#         "status":       "pending",
#         "message":      "Order created — proceed to payment"
#     }


# @router.get("/my-orders")
# def get_my_orders(user: dict = Depends(get_current_user)):
#     orders = execute_query(
#         """SELECT
#                o.id,
#                o.amount,
#                o.status,
#                o.created_at,
#                j.name        as jewellery_name,
#                j.image_path  as jewellery_image,
#                j.material    as jewellery_material,
#                j.category    as jewellery_category
#            FROM orders o
#            JOIN jewellery_products j ON o.jewellery_id = j.id
#            WHERE o.user_id = %s
#            ORDER BY o.created_at DESC""",
#         [user["user_id"]], fetch=True
#     )
#     return {"orders": orders}


from fastapi import APIRouter, Depends, HTTPException
from backend.database import execute_query
from backend.auth import get_current_user
from pydantic import BaseModel
from typing import Optional, List

router = APIRouter(prefix="/api/orders", tags=["Orders"])


# ── Pydantic models ───────────────────────────────
class CreateOrderRequest(BaseModel):
    jewellery_id:   int
    payment_method: Optional[str] = "esewa"


class CreateGroupOrderRequest(BaseModel):
    jewellery_ids:  List[int]
    payment_method: Optional[str] = "esewa"


# ── Single order ──────────────────────────────────
@router.post("/create")
def create_order(req: CreateOrderRequest, user: dict = Depends(get_current_user)):
    item = execute_query(
        "SELECT * FROM jewellery_products WHERE id = %s AND is_sold = FALSE",
        [req.jewellery_id], fetch_one=True
    )
    if not item:
        raise HTTPException(status_code=404, detail="Item not found or already sold")

    initial_status = "cod_pending" if req.payment_method == "cod" else "pending"

    order_id = execute_query(
        """INSERT INTO orders (user_id, jewellery_id, amount, status)
           VALUES (%s, %s, %s, %s)""",
        [user["user_id"], req.jewellery_id, item["price"], initial_status]
    )
    return {
        "order_id":      order_id,
        "jewellery_id":  req.jewellery_id,
        "amount":        item["price"],
        "status":        initial_status,
        "payment_method": req.payment_method,
        "message":       "Order created — proceed to payment"
    }


# ── Group order — multiple items, one payment ─────
@router.post("/create-group")
def create_group_order(req: CreateGroupOrderRequest, user: dict = Depends(get_current_user)):
    if not req.jewellery_ids:
        raise HTTPException(status_code=400, detail="No items provided")

    # verify every item is available
    items = []
    for jid in req.jewellery_ids:
        item = execute_query(
            "SELECT * FROM jewellery_products WHERE id = %s AND is_sold = FALSE",
            [jid], fetch_one=True
        )
        if not item:
            raise HTTPException(
                status_code=404,
                detail=f"Item {jid} is not available or already sold"
            )
        items.append(item)

    total_amount   = sum(float(i["price"]) for i in items)
    initial_status = "cod_pending" if req.payment_method == "cod" else "pending"

    # create group record
    group_id = execute_query(
        """INSERT INTO order_groups (user_id, total_amount, status, payment_method)
           VALUES (%s, %s, %s, %s)""",
        [user["user_id"], total_amount, initial_status, req.payment_method]
    )

    # create individual orders linked to the group
    for item in items:
        execute_query(
            """INSERT INTO orders (user_id, jewellery_id, amount, status, group_id)
               VALUES (%s, %s, %s, %s, %s)""",
            [user["user_id"], item["id"], item["price"], initial_status, group_id]
        )

    return {
        "group_id":       group_id,
        "total_amount":   total_amount,
        "item_count":     len(items),
        "status":         initial_status,
        "payment_method": req.payment_method
    }


# ── User order history ────────────────────────────
@router.get("/my-orders")
def get_my_orders(user: dict = Depends(get_current_user)):
    orders = execute_query(
        """SELECT
               o.id,
               o.amount,
               o.status,
               o.created_at,
               o.group_id,
               j.name        as jewellery_name,
               j.image_path  as jewellery_image,
               j.material    as jewellery_material,
               j.category    as jewellery_category
           FROM orders o
           JOIN jewellery_products j ON o.jewellery_id = j.id
           WHERE o.user_id = %s
           ORDER BY o.created_at DESC""",
        [user["user_id"]], fetch=True
    )
    return {"orders": orders}