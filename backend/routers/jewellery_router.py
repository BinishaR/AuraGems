# backend/routers/jewellery_router.py

from fastapi import APIRouter, Query
from typing import Optional
from backend.database import execute_query

router = APIRouter(prefix="/api/jewellery", tags=["Jewellery"])

BASE_URL = "http://localhost:8000"

def make_image_url(image_path):
    if not image_path:
        return None
    # normalize backslashes
    normalized = image_path.replace("\\", "/")
    # remove leading "data/jewellery/" prefix if present
    if "data/jewellery/" in normalized:
        relative = normalized.split("data/jewellery/")[1]
    else:
        relative = normalized
    return f"{BASE_URL}/data/jewellery/{relative}"




@router.get("/")
def get_all_jewellery(
      category:  Optional[str] = Query(None),
      style:     Optional[str] = Query(None),
      occasion:  Optional[str] = Query(None),
      color:     Optional[str] = Query(None),
      search:    Optional[str] = Query(None),
      show_sold: bool          = Query(True)   # ✅ show ALL items including sold
):
      query  = "SELECT * FROM jewellery_products WHERE 1=1"
      params = []

    # ✅ no longer filter sold — show everything, frontend handles display
      if category:
        query += " AND category = %s"
        params.append(category)
      if style:
        query += " AND style = %s"
        params.append(style)
      if occasion:
        query += " AND occasion = %s"
        params.append(occasion)
      if color:
        query += " AND color = %s"
        params.append(color)
      if search:
        query += """
            AND (
                name     LIKE %s OR
                style    LIKE %s OR
                occasion LIKE %s OR
                color    LIKE %s OR
                material LIKE %s OR
                type     LIKE %s
            )
        """
        keyword = f"%{search}%"
        params.extend([keyword] * 6)

      query += " ORDER BY is_sold ASC, id DESC"  # ✅ available first, sold last

      items = execute_query(query, params, fetch=True)
      for item in items:
        item["image_url"] = make_image_url(item.get("image_path"))

      return {"items": items, "total": len(items)}


@router.get("/{item_id}")
def get_jewellery_item(item_id: int):
    item = execute_query(
        "SELECT * FROM jewellery_products WHERE id = %s",
        [item_id], fetch_one=True
    )
    if not item:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Item not found")
    return item


@router.get("/category/necklaces")
def get_necklaces(show_sold: bool = False):
    query = "SELECT * FROM jewellery_products WHERE category = 'necklaces'"
    if not show_sold:
        query += " AND is_sold = FALSE"
    return execute_query(query, fetch=True)


@router.get("/category/earrings")
def get_earrings(show_sold: bool = False):
    query = "SELECT * FROM jewellery_products WHERE category = 'earrings'"
    if not show_sold:
        query += " AND is_sold = FALSE"
    return execute_query(query, fetch=True)