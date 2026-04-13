from fastapi import APIRouter, Depends, HTTPException
from backend.database import execute_query
from backend.auth import get_current_user

router = APIRouter(prefix="/api/cart", tags=["Cart"])


@router.get("/")
def get_cart(user: dict = Depends(get_current_user)):
    items = execute_query(
        """SELECT c.id as cart_id, j.id, j.name, j.price,
                  j.image_path, j.category, j.material,
                  j.color, j.occasion, j.is_sold
           FROM cart c
           JOIN jewellery_products j ON c.jewellery_id = j.id
           WHERE c.user_id = %s
           ORDER BY c.added_at DESC""",
        [user["user_id"]], fetch=True
    )
    for item in items:
        if item.get("image_path"):
            n    = item["image_path"].replace("\\", "/")
            part = n.split("data/jewellery/")[1] if "data/jewellery/" in n else n
            item["image_url"] = f"http://localhost:8000/data/jewellery/{part}"
    return {"items": items, "total": len(items)}


@router.post("/add/{jewellery_id}")
def add_to_cart(jewellery_id: int, user: dict = Depends(get_current_user)):
    item = execute_query(
        "SELECT * FROM jewellery_products WHERE id = %s",
        [jewellery_id], fetch_one=True
    )
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    if item["is_sold"]:
        raise HTTPException(status_code=400, detail="Item is already sold out")

    existing = execute_query(
        "SELECT id FROM cart WHERE user_id = %s AND jewellery_id = %s",
        [user["user_id"], jewellery_id], fetch_one=True
    )
    if existing:
        raise HTTPException(status_code=400, detail="Item already in cart")

    execute_query(
        "INSERT INTO cart (user_id, jewellery_id) VALUES (%s, %s)",
        [user["user_id"], jewellery_id]
    )
    return {"message": "Added to cart"}


@router.delete("/remove/{jewellery_id}")
def remove_from_cart(jewellery_id: int, user: dict = Depends(get_current_user)):
    execute_query(
        "DELETE FROM cart WHERE user_id = %s AND jewellery_id = %s",
        [user["user_id"], jewellery_id]
    )
    return {"message": "Removed from cart"}


@router.delete("/clear")
def clear_cart(user: dict = Depends(get_current_user)):
    execute_query(
        "DELETE FROM cart WHERE user_id = %s",
        [user["user_id"]]
    )
    return {"message": "Cart cleared"}