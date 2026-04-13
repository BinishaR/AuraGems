from fastapi import APIRouter, Depends, HTTPException
from backend.database import execute_query
from backend.auth import get_current_admin
from backend.schemas import (
    AddJewelleryRequest,
    UpdateJewelleryRequest,
    UpdateOrderStatus
)
 
router = APIRouter(prefix="/api/admin", tags=["Admin"])
 
 
# ── Dashboard Overview ────────────────────────────
@router.get("/dashboard")
def admin_dashboard(admin: dict = Depends(get_current_admin)):
 
    total_items = execute_query(
        "SELECT COUNT(*) as count FROM jewellery_products",
        fetch_one=True
    )
    sold_items = execute_query(
        "SELECT COUNT(*) as count FROM jewellery_products WHERE is_sold = TRUE",
        fetch_one=True
    )
    total_users = execute_query(
        "SELECT COUNT(*) as count FROM users WHERE role = 'user'",
        fetch_one=True
    )
    pending_orders = execute_query(
        """SELECT
               o.id, o.amount, o.status, o.created_at,
               u.name       as user_name,
               u.email      as user_email,
               j.name       as jewellery_name,
               j.image_path as jewellery_image,
               j.material   as material
           FROM orders o
           JOIN users              u ON o.user_id      = u.id
           JOIN jewellery_products j ON o.jewellery_id = j.id
           WHERE o.status = 'pending'
           ORDER BY o.created_at DESC""",
        fetch=True
    )
    revenue = execute_query(
        "SELECT COALESCE(SUM(amount), 0) as total FROM orders WHERE status = 'confirmed'",
        fetch_one=True
    )
 
    return {
        "total_items":     total_items["count"],
        "sold_items":      sold_items["count"],
        "available_items": total_items["count"] - sold_items["count"],
        "total_users":     total_users["count"],
        "total_revenue":   revenue["total"],
        "pending_orders":  pending_orders,
        "pending_count":   len(pending_orders)
    }
 
 
# ── Sales Analytics ───────────────────────────────
@router.get("/sales")
def get_sales(admin: dict = Depends(get_current_admin)):
    daily_sales = execute_query(
        """SELECT
               DATE(created_at)         as date,
               COUNT(*)                 as orders,
               COALESCE(SUM(amount), 0) as revenue
           FROM orders
           WHERE status = 'confirmed'
           GROUP BY DATE(created_at)
           ORDER BY date DESC
           LIMIT 30""",
        fetch=True
    )
    return {"daily_sales": daily_sales}
 
 
# ── All Orders ────────────────────────────────────
@router.get("/orders")
def get_all_orders(admin: dict = Depends(get_current_admin)):
    orders = execute_query(
        """SELECT
               o.id, o.amount, o.status, o.created_at,
               u.name       as user_name,
               u.email      as user_email,
               j.name       as jewellery_name,
               j.image_path as jewellery_image
           FROM orders o
           JOIN users              u ON o.user_id      = u.id
           JOIN jewellery_products j ON o.jewellery_id = j.id
           ORDER BY o.created_at DESC""",
        fetch=True
    )
    return {"orders": orders}
 
 
# ── Confirm / Cancel Order ────────────────────────
@router.put("/orders/{order_id}")
def update_order(
    order_id: int,
    req:      UpdateOrderStatus,
    admin:    dict = Depends(get_current_admin)
):
    order = execute_query(
        "SELECT * FROM orders WHERE id = %s",
        [order_id], fetch_one=True
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
 
    execute_query(
        "UPDATE orders SET status = %s WHERE id = %s",
        [req.status, order_id]
    )
 
    if req.status == "confirmed":
        execute_query(
            "UPDATE jewellery_products SET is_sold = TRUE WHERE id = %s",
            [order["jewellery_id"]]
        )
 
    if req.status == "cancelled":
        execute_query(
            "UPDATE jewellery_products SET is_sold = FALSE WHERE id = %s",
            [order["jewellery_id"]]
        )
 
    return {"message": f"Order {req.status} successfully"}
 
 
# ── Jewellery Management — List ───────────────────
@router.get("/jewellery")
def get_all_jewellery(admin: dict = Depends(get_current_admin)):
    items = execute_query(
        "SELECT * FROM jewellery_products ORDER BY id DESC",
        fetch=True
    )
    return {"items": items, "total": len(items)}
 
 
# ── Jewellery Management — Add ────────────────────
@router.post("/jewellery")
def add_jewellery(
    req:   AddJewelleryRequest,
    admin: dict = Depends(get_current_admin)
):
    item_id = execute_query(
        """INSERT INTO jewellery_products
           (name, category, style, color, weight_type,
            occasion, material, type, price, image_path)
           VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)""",
        [req.name, req.category, req.style, req.color,
         req.weight_type, req.occasion, req.material,
         req.type, req.price, req.image_path]
    )
 
    # ✅ Add new item to FAISS index automatically
    try:
        from backend.routers.ai_router import search_engine
        success = search_engine.add_to_faiss(req.image_path)
        msg = "added and embedded in FAISS" if success else "added (FAISS embed failed — run rebuild manually)"
    except Exception as e:
        print(f"⚠ Auto-embed error: {e}")
        msg = "added (FAISS embed pending)"
 
    return {"message": f"Jewellery {msg}", "id": item_id}
 
 
# ── Jewellery Management — Update ────────────────
@router.put("/jewellery/{item_id}")
def update_jewellery(
    item_id: int,
    req:     UpdateJewelleryRequest,
    admin:   dict = Depends(get_current_admin)
):
    fields = []
    params = []
 
    if req.name        is not None: fields.append("name = %s");        params.append(req.name)
    if req.category    is not None: fields.append("category = %s");    params.append(req.category)
    if req.style       is not None: fields.append("style = %s");       params.append(req.style)
    if req.color       is not None: fields.append("color = %s");       params.append(req.color)
    if req.weight_type is not None: fields.append("weight_type = %s"); params.append(req.weight_type)
    if req.occasion    is not None: fields.append("occasion = %s");    params.append(req.occasion)
    if req.material    is not None: fields.append("material = %s");    params.append(req.material)
    if req.type        is not None: fields.append("type = %s");        params.append(req.type)
    if req.price       is not None: fields.append("price = %s");       params.append(req.price)
    if req.image_path  is not None: fields.append("image_path = %s");  params.append(req.image_path)
    if req.is_sold     is not None: fields.append("is_sold = %s");     params.append(req.is_sold)
 
    if not fields:
        raise HTTPException(status_code=400, detail="No fields to update")
 
    params.append(item_id)
    execute_query(
        f"UPDATE jewellery_products SET {', '.join(fields)} WHERE id = %s",
        params
    )
 
    # Refresh DB in search engine so sold status change is reflected immediately
    try:
        from backend.routers.ai_router import search_engine
        search_engine._refresh_db()
    except Exception as e:
        print(f"⚠ DB refresh after update: {e}")
 
    return {"message": "Jewellery updated"}
 
 
# ── Jewellery Management — Delete ─────────────────
@router.delete("/jewellery/{item_id}")
def delete_jewellery(
    item_id: int,
    admin:   dict = Depends(get_current_admin)
):
    # ✅ Get image_path BEFORE deleting from DB
    # We need it to remove from FAISS index
    item = execute_query(
        "SELECT * FROM jewellery_products WHERE id = %s",
        [item_id], fetch_one=True
    )
 
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
 
    image_path = item.get("image_path", "")
 
    # Step 1 — Delete from MySQL
    execute_query(
        "DELETE FROM jewellery_products WHERE id = %s",
        [item_id]
    )
 
    # Step 2 — Remove from FAISS index
    # This rebuilds the FAISS index without the deleted item's vector
    # so it will NEVER appear in future AI recommendations or overlays
    faiss_removed = False
    try:
        from backend.routers.ai_router import search_engine
        if image_path:
            faiss_removed = search_engine.remove_from_faiss(image_path)
            if faiss_removed:
                print(f"✅ Item {item_id} removed from FAISS: {image_path}")
            else:
                print(f"⚠ Item {item_id} not found in FAISS (may not have been embedded)")
        else:
            # No image_path — just refresh DB
            search_engine._refresh_db()
    except Exception as e:
        print(f"⚠ FAISS remove error for item {item_id}: {e}")
 
    msg = "deleted and removed from AI recommendations"
    if not faiss_removed:
        msg = "deleted from database (FAISS cleanup may require manual rebuild)"
 
    return {"message": msg, "item_id": item_id}
 
 
# ── All Users ─────────────────────────────────────
@router.get("/users")
def get_all_users(admin: dict = Depends(get_current_admin)):
    users = execute_query(
        "SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC",
        fetch=True
    )
    return {"users": users}