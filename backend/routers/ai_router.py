import os
import sys
import uuid
import cv2
import random

from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from backend.auth import get_current_user
from backend.database import execute_query

from fastapi import APIRouter, UploadFile, File, Depends, HTTPException, Form


sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(__file__))))

from models.style_engine      import StyleEngine
from models.face_analyzer     import FaceAnalyzer
from models.jewellery_search  import JewellerySearch
from models.jewellery_overlay import JewelleryOverlay

router = APIRouter(prefix="/api/ai", tags=["AI"])

print("Loading AI models...")
style_engine   = StyleEngine()
face_analyzer  = FaceAnalyzer()
search_engine  = JewellerySearch()
overlay_engine = JewelleryOverlay()
print("✅ AI models loaded")

BASE_URL = "http://localhost:8000"


def make_image_url(image_path):
    if not image_path:
        return None
    normalized = image_path.replace("\\", "/")
    if "data/jewellery/" in normalized:
        part = normalized.split("data/jewellery/")[1]
        return f"{BASE_URL}/data/jewellery/{part}"
    return f"{BASE_URL}/{normalized}"


def get_db_item(image_path):
    if not image_path:
        return None
    normalized = image_path.replace("\\", "/")
    item = execute_query(
        "SELECT * FROM jewellery_products WHERE REPLACE(image_path, '\\\\', '/') = %s",
        [normalized], fetch_one=True
    )
    if item:
        item["image_url"] = make_image_url(item.get("image_path"))
    return item


# def get_similar_items(category, exclude_id, style, occasion, limit=2):
    """
    Get similar items with variety — tries multiple strategies
    so different inputs get different similar items.
    Strategy 1: same style + same occasion (most relevant)
    Strategy 2: same style only (if not enough)
    Strategy 3: same occasion only (fallback)
    Strategy 4: any available (last resort)
    Randomizes within each strategy for variety.
    """
    collected = []
    excluded  = {exclude_id}

    def fetch(extra_where, extra_params, needed):
        if needed <= 0:
            return []
        exclude_list = ','.join(str(i) for i in excluded) if excluded else '0'
        rows = execute_query(
            f"""SELECT * FROM jewellery_products
                WHERE category = %s
                AND is_sold = FALSE
                AND id NOT IN ({exclude_list})
                {extra_where}
                ORDER BY RAND()
                LIMIT %s""",
            [category] + extra_params + [needed * 3],  # fetch more for randomness
            fetch=True
        )
        return rows

    # Strategy 1 — same style + occasion
    rows = fetch("AND style = %s AND occasion = %s", [style, occasion], limit)
    for r in rows[:limit]:
        r["image_url"] = make_image_url(r.get("image_path"))
        collected.append(r)
        excluded.add(r["id"])

    # Strategy 2 — same style only
    if len(collected) < limit:
        needed = limit - len(collected)
        rows   = fetch("AND style = %s", [style], needed)
        for r in rows[:needed]:
            r["image_url"] = make_image_url(r.get("image_path"))
            collected.append(r)
            excluded.add(r["id"])

    # Strategy 3 — same occasion only
    if len(collected) < limit:
        needed = limit - len(collected)
        rows   = fetch("AND occasion = %s", [occasion], needed)
        for r in rows[:needed]:
            r["image_url"] = make_image_url(r.get("image_path"))
            collected.append(r)
            excluded.add(r["id"])

    # Strategy 4 — any available
    if len(collected) < limit:
        needed = limit - len(collected)
        rows   = fetch("", [], needed)
        for r in rows[:needed]:
            r["image_url"] = make_image_url(r.get("image_path"))
            collected.append(r)

    return collected[:limit]

def get_similar_items(category, exclude_id, style, occasion, limit=2,
                      match_color=None, match_material=None):
    collected = []
    excluded  = {exclude_id}

    def fetch(extra_where, extra_params, needed):
        if needed <= 0:
            return []
        exclude_list = ','.join(str(i) for i in excluded) if excluded else '0'
        rows = execute_query(
            f"""SELECT * FROM jewellery_products
                WHERE category = %s
                AND is_sold = FALSE
                AND id NOT IN ({exclude_list})
                {extra_where}
                ORDER BY RAND()
                LIMIT %s""",
            [category] + extra_params + [needed * 4],
            fetch=True
        )
        return rows

    # Strategy 0 — same color + material + style (tightest match)
    if match_color and match_material:
        rows = fetch(
            "AND style = %s AND color = %s AND material = %s",
            [style, match_color, match_material], limit
        )
        for r in rows[:limit]:
            r["image_url"] = make_image_url(r.get("image_path"))
            collected.append(r)
            excluded.add(r["id"])

    # Strategy 1 — same style + occasion
    if len(collected) < limit:
        rows = fetch("AND style = %s AND occasion = %s", [style, occasion], limit - len(collected))
        for r in rows[:limit - len(collected)]:
            r["image_url"] = make_image_url(r.get("image_path"))
            collected.append(r)
            excluded.add(r["id"])

    # Strategy 2 — same style only
    if len(collected) < limit:
        needed = limit - len(collected)
        rows   = fetch("AND style = %s", [style], needed)
        for r in rows[:needed]:
            r["image_url"] = make_image_url(r.get("image_path"))
            collected.append(r)
            excluded.add(r["id"])

    # Strategy 3 — same occasion only
    if len(collected) < limit:
        needed = limit - len(collected)
        rows   = fetch("AND occasion = %s", [occasion], needed)
        for r in rows[:needed]:
            r["image_url"] = make_image_url(r.get("image_path"))
            collected.append(r)
            excluded.add(r["id"])

    # Strategy 4 — any available
    if len(collected) < limit:
        needed = limit - len(collected)
        rows   = fetch("", [], needed)
        for r in rows[:needed]:
            r["image_url"] = make_image_url(r.get("image_path"))
            collected.append(r)

    return collected[:limit]



def rebuild_faiss_for_item(item_id: int, image_path: str):
    try:
        import numpy as np
        import faiss as faiss_lib
        import pickle

        embedding_model = search_engine.embedding_model
        emb = embedding_model.get_embedding(image_path)

        if emb is None or emb.shape[1] != search_engine.index.d:
            print(f"⚠ Could not embed new item {item_id}")
            return False

        faiss_lib.normalize_L2(emb)
        search_engine.index.add(emb)
        search_engine.image_paths.append(image_path)

        faiss_lib.write_index(search_engine.index, "embeddings/jewellery.index")
        with open("embeddings/jewellery_ids.pkl", "wb") as f:
            pickle.dump(search_engine.image_paths, f)

        search_engine._refresh_db()
        print(f"✅ Auto-embedded item {item_id} | Total: {search_engine.index.ntotal}")
        return True

    except Exception as e:
        print(f"❌ Auto-embed failed: {e}")
        return False





@router.post("/tryon-single")
async def tryon_single(
    file:        UploadFile = File(...),
    necklace_id: int        = Form(None),  # optional
    earring_id:  int        = Form(None),  # optional
    user:        dict       = Depends(get_current_user)
):
    """
    Overlay any combination of necklace + earring on the user photo.
    Both are optional — pass only what you want overlaid.
    This allows try-on of a single new item while keeping the other.
    """
    if not necklace_id and not earring_id:
        raise HTTPException(status_code=400, detail="Provide at least necklace_id or earring_id")

    temp_filename = f"output/temp_{uuid.uuid4().hex}.jpg"
    contents      = await file.read()
    with open(temp_filename, "wb") as f:
        f.write(contents)

    try:
        necklace_path = None
        necklace_type = None
        earring_path  = None
        earring_type  = None

        # fetch necklace if requested
        if necklace_id:
            necklace_item = execute_query(
                "SELECT * FROM jewellery_products WHERE id = %s",
                [necklace_id], fetch_one=True
            )
            if necklace_item:
                necklace_path = necklace_item.get("image_path")
                necklace_type = (necklace_item.get("type") or "").lower()

        # fetch earring if requested
        if earring_id:
            earring_item = execute_query(
                "SELECT * FROM jewellery_products WHERE id = %s",
                [earring_id], fetch_one=True
            )
            if earring_item:
                earring_path = earring_item.get("image_path")
                earring_type = (earring_item.get("type") or "").lower()

        # overlay both — whichever paths are not None get drawn
        result_image = overlay_engine.overlay(
            temp_filename,
            necklace_path,
            earring_path,
            earring_type=earring_type,
            necklace_type=necklace_type
        )

        if result_image is None:
            raise HTTPException(status_code=500, detail="Overlay failed — face not detected in photo")

        result_filename = f"output/result_{uuid.uuid4().hex}.jpg"
        cv2.imwrite(result_filename, result_image)

        result_url = f"{BASE_URL}/{result_filename.replace(chr(92), '/')}"
        return {"result_image_url": result_url}

    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ tryon-single error: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if os.path.exists(temp_filename):
            os.remove(temp_filename)


@router.post("/recommend")
async def recommend(
    file: UploadFile = File(...),
    user: dict       = Depends(get_current_user)
):
    temp_filename = f"output/temp_{uuid.uuid4().hex}.jpg"
    contents      = await file.read()
    with open(temp_filename, "wb") as f:
        f.write(contents)

    try:
        # ── AI pipeline ───────────────────────────────
        style, dress_crop = style_engine.get_style(temp_filename)
        face_shape        = face_analyzer.get_face_shape(temp_filename)

        # print to terminal only — not sent to frontend
        print(f"\n{'='*50}")
        print(f"🎯 AI Analysis for user: {user.get('email','')}")
        print(f"   Style:      {style}")
        print(f"   Face Shape: {face_shape}")
        print(f"{'='*50}\n")

        necklaces, earrings = search_engine.search_by_category(
            image_path=temp_filename,
            style=style,
            face_shape=face_shape,
            dress_crop=dress_crop
        )

        if not necklaces and not earrings:
            raise HTTPException(status_code=404, detail="No suitable jewellery found")

        necklace_path = necklaces[0] if necklaces else None
        earring_path  = earrings[0]  if earrings  else None

        necklace_item = get_db_item(necklace_path)
        earring_item  = get_db_item(earring_path)

        necklace_type = (necklace_item.get("type") or "").lower() if necklace_item else None
        earring_type  = (earring_item.get("type")  or "").lower() if earring_item  else None

        # ── overlay ───────────────────────────────────
        result_image = overlay_engine.overlay(
            temp_filename,
            necklace_path,
            earring_path,
            earring_type=earring_type,
            necklace_type=necklace_type
        )

        result_filename = f"output/result_{uuid.uuid4().hex}.jpg"
        if result_image is not None:
            cv2.imwrite(result_filename, result_image)

        result_url = f"{BASE_URL}/{result_filename.replace(chr(92), '/')}"

        # ── similar items with variety ─────────────────
        dress_style = style.get("dress_style", "modern")
        occasion    = style.get("occasion",    "casual")

        necklace_color    = (necklace_item.get("color")    or "") if necklace_item else ""
        necklace_material = (necklace_item.get("material") or "") if necklace_item else ""
        earring_color     = (earring_item.get("color")     or "") if earring_item  else ""
        earring_material  = (earring_item.get("material")  or "") if earring_item  else ""
        
        similar_necklaces = get_similar_items(
        category      = "necklaces",
        exclude_id    = necklace_item.get("id", 0) if necklace_item else 0,
        style         = dress_style,
        occasion      = occasion,
        limit         = 2,
        match_color   = necklace_color,
        match_material= necklace_material
        )

        similar_earrings = get_similar_items(
        category      = "earrings",
        exclude_id    = earring_item.get("id", 0) if earring_item else 0,
        style         = dress_style,
        occasion      = occasion,
        limit         = 2,
        match_color   = earring_color,
        match_material= earring_material
        )
        
        # similar_necklaces = get_similar_items(
        #     category  = "necklaces",
        #     exclude_id= necklace_item.get("id", 0) if necklace_item else 0,
        #     style     = dress_style,
        #     occasion  = occasion,
        #     limit     = 2
        # )

        # similar_earrings = get_similar_items(
        #     category  = "earrings",
        #     exclude_id= earring_item.get("id", 0) if earring_item else 0,
        #     style     = dress_style,
        #     occasion  = occasion,
        #     limit     = 2
        # )

        return {
            "result_image_url": result_url,
            # ✅ only minimal info returned — no verbose detection shown in UI
            "recommended": {
                "necklace":          necklace_item,
                "earring":           earring_item,
                "similar_necklaces": similar_necklaces,
                "similar_earrings":  similar_earrings,
            }
        }

    except Exception as e:
        print(f"❌ AI Pipeline error: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"AI Pipeline error: {str(e)}")

    finally:
        if os.path.exists(temp_filename):
            os.remove(temp_filename)