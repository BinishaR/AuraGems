import cv2
import torch
import mysql.connector
import numpy as np
import pickle
import faiss
import os
 
from models.embedding_model import EmbeddingModel
 
 
class JewellerySearch:
 
    def __init__(self):
        self.embedding_model = EmbeddingModel()
 
        self.index = faiss.read_index("embeddings/jewellery.index")
        print(f"✅ FAISS index loaded | vectors: {self.index.ntotal} | dim: {self.index.d}")
 
        with open("embeddings/jewellery_ids.pkl", "rb") as f:
            self.image_paths = pickle.load(f)
 
        self.conn = mysql.connector.connect(
            host="localhost", user="root",
            password="", database="jewls_ai_db"
        )
        self.cursor = self.conn.cursor(dictionary=True)
 
        self._refresh_db()
 
    # =====================================================
    # 🔄 REFRESH DB — always fetch latest from MySQL
    # Only loads items whose image_path is still in FAISS
    # This means deleted items (removed from FAISS) are
    # automatically excluded even if DB delete was delayed
    # =====================================================
    def _refresh_db(self):
        try:
            self.conn.reconnect(attempts=3, delay=1)
            cursor = self.conn.cursor(dictionary=True)
            cursor.execute("SELECT * FROM jewellery_products WHERE is_sold = FALSE")
            rows = cursor.fetchall()
            cursor.close()
 
            # Only keep items whose image_path is still in FAISS index
            faiss_paths_set = set(self.image_paths)
 
            self.jewellery_db = {}
            for row in rows:
                path = row["image_path"]
                # normalize path for consistent lookup
                norm = path.replace("\\", "/")
                if norm in faiss_paths_set or path in faiss_paths_set:
                    self.jewellery_db[path] = row
 
            print(f"✅ DB refreshed — {len(self.jewellery_db)} available items in FAISS")
 
        except Exception as e:
            print(f"⚠ DB refresh error: {e}")
            try:
                self.conn = mysql.connector.connect(
                    host="localhost", user="root",
                    password="", database="jewls_ai_db"
                )
                cursor = self.conn.cursor(dictionary=True)
                cursor.execute("SELECT * FROM jewellery_products WHERE is_sold = FALSE")
                rows = cursor.fetchall()
                cursor.close()
                faiss_paths_set = set(self.image_paths)
                self.jewellery_db = {}
                for row in rows:
                    path = row["image_path"]
                    if path.replace("\\", "/") in faiss_paths_set or path in faiss_paths_set:
                        self.jewellery_db[path] = row
            except Exception as e2:
                print(f"❌ DB reconnect failed: {e2}")
 
    # =====================================================
    # 🗑 REMOVE FROM FAISS — called when admin deletes item
    # Rebuilds FAISS index without the deleted item's path
    # This is the ONLY correct fix — FAISS has no delete API
    # Steps:
    #   1. Find the vector index position for the image_path
    #   2. Rebuild index with all OTHER vectors
    #   3. Save to disk
    #   4. Update image_paths list
    #   5. Refresh DB
    # =====================================================
    def remove_from_faiss(self, image_path: str) -> bool:
        try:
            # normalize for comparison
            norm_target = image_path.replace("\\", "/")
 
            # find index position of this item in image_paths
            target_idx = None
            for i, p in enumerate(self.image_paths):
                if p.replace("\\", "/") == norm_target:
                    target_idx = i
                    break
 
            if target_idx is None:
                print(f"⚠ Item not found in FAISS paths: {image_path}")
                # still refresh DB so deleted item is gone
                self._refresh_db()
                return True  # not an error — may have been manually removed
 
            print(f"🗑 Removing FAISS index position {target_idx}: {image_path}")
 
            # Reconstruct all embeddings EXCEPT the deleted one
            # FAISS IndexFlatIP supports reconstruct(i) to get stored vector
            n_total = self.index.ntotal
            dim     = self.index.d
 
            all_vectors = np.zeros((n_total, dim), dtype="float32")
            for i in range(n_total):
                all_vectors[i] = self.index.reconstruct(i)
 
            # Remove the target vector
            keep_vectors = np.delete(all_vectors, target_idx, axis=0)
            keep_paths   = [p for i, p in enumerate(self.image_paths) if i != target_idx]
 
            # Rebuild FAISS index
            new_index = faiss.IndexFlatIP(dim)
            if len(keep_vectors) > 0:
                new_index.add(keep_vectors)
 
            # Save to disk
            faiss.write_index(new_index, "embeddings/jewellery.index")
            with open("embeddings/jewellery_ids.pkl", "wb") as f:
                pickle.dump(keep_paths, f)
 
            # Update in-memory state
            self.index       = new_index
            self.image_paths = keep_paths
 
            print(f"✅ FAISS rebuilt — {new_index.ntotal} vectors remain")
 
            # Refresh DB to exclude deleted item
            self._refresh_db()
            return True
 
        except Exception as e:
            print(f"❌ FAISS remove error: {e}")
            import traceback
            traceback.print_exc()
            return False
 
    # =====================================================
    # ➕ ADD TO FAISS — called when admin adds new item
    # =====================================================
    def add_to_faiss(self, image_path: str) -> bool:
        try:
            emb = self.embedding_model.get_embedding(image_path)
            if emb is None or emb.shape[1] != self.index.d:
                print(f"⚠ Could not embed: {image_path}")
                return False
 
            faiss.normalize_L2(emb)
            self.index.add(emb)
            self.image_paths.append(image_path)
 
            faiss.write_index(self.index, "embeddings/jewellery.index")
            with open("embeddings/jewellery_ids.pkl", "wb") as f:
                pickle.dump(self.image_paths, f)
 
            self._refresh_db()
            print(f"✅ Added to FAISS: {image_path} | Total: {self.index.ntotal}")
            return True
 
        except Exception as e:
            print(f"❌ FAISS add error: {e}")
            return False
 
    # =====================================================
    # 📝 TEXT EMBEDDING
    # =====================================================
    def get_text_embedding(self, text_query):
        inputs = self.embedding_model.processor(
            text=[text_query], return_tensors="pt", padding=True
        )
        inputs = {k: v.to(self.embedding_model.device) for k, v in inputs.items()}
 
        with torch.no_grad():
            text_outputs  = self.embedding_model.model.text_model(
                input_ids=inputs["input_ids"],
                attention_mask=inputs["attention_mask"]
            )
            pooled        = text_outputs.pooler_output
            text_features = self.embedding_model.model.text_projection(pooled)
 
        emb = text_features.detach().cpu().numpy().astype("float32")
        emb = emb.reshape(1, -1)
        faiss.normalize_L2(emb)
        return emb
 
    # =====================================================
    # 📝 BUILD TEXT QUERY
    # =====================================================
    def build_text_query(self, style, face_shape):
        color       = style.get("color",       "gold")
        occasion    = style.get("occasion",    "casual")
        dress_style = style.get("dress_style", "modern")
        neckline    = style.get("neckline",    "medium")
 
        style_query_map = {
            "traditional": "heavy ethnic traditional jewellery, rich ornate design",
            "modern":      "minimalist modern jewellery, sleek simple contemporary",
            "formal":      "classic elegant sophisticated jewellery",
            "bridal":      "heavy bridal jewellery set, ornate and rich"
        }
 
        face_earring_map = {
            "round":  "long drop earrings elongate face",
            "square": "round curved earrings soften angles",
            "oval":   "elegant balanced earrings",
            "heart":  "teardrop earrings balance forehead"
        }
 
        neckline_map = {
            "deep":   "long pendant necklace",
            "medium": "layered or pendant necklace",
            "high":   "choker or short necklace"
        }
 
        if color == "colorful":
            base = "colorful vibrant jewellery or elegant neutral gold silver"
        else:
            base = style_query_map.get(dress_style, "elegant jewellery")
 
        neckline_hint = neckline_map.get(neckline, "")
        face_hint     = face_earring_map.get(face_shape, "")
        query = f"{base}, {color} colored, {neckline_hint}, {face_hint}"
        print(f"📝 Text query: {query}")
        return query
 
    # =====================================================
    # 🔥 MAIN SEARCH FUNCTION
    # =====================================================
    def search_by_category(self, image_path, style, face_shape, dress_crop=None):
 
        # Always refresh DB before searching
        self._refresh_db()
 
        # ── STEP 1: DRESS EMBEDDING ──────────────────────
        if dress_crop is not None:
            crop_path = "output/dress_crop.jpg"
            cv2.imwrite(crop_path, dress_crop)
            image_embedding = self.embedding_model.get_embedding(crop_path)
            print("✔ Using dress crop for embedding")
        else:
            image_embedding = self.embedding_model.get_embedding(image_path)
            print("⚠ Using full image for embedding")
 
        # ── STEP 2: TEXT EMBEDDING ───────────────────────
        text_query     = self.build_text_query(style, face_shape)
        text_embedding = self.get_text_embedding(text_query)
 
        # ── STEP 3: COMBINE (40% image + 60% text) ───────
        combined = 0.4 * image_embedding + 0.6 * text_embedding
        faiss.normalize_L2(combined)
 
        if combined.shape[1] != self.index.d:
            print(f"❌ Dimension mismatch!")
            return [], []
 
        # ── STEP 4: SEARCH FULL DATABASE ─────────────────
        total = len(self.image_paths)
        if total == 0:
            print("❌ FAISS index is empty!")
            return [], []
 
        distances, indices = self.index.search(combined, total)
 
        dress_color = style["color"]
        occasion    = style["occasion"]
        dress_style = style.get("dress_style", "modern")
        dress_weight = style.get("dress_weight", "medium")   

        neckline    = style.get("neckline",    "medium")
 
        necklaces = []
        earrings  = []
 
        for idx, dist in zip(indices[0], distances[0]):
            if idx == -1:
                continue
 
            path = self.image_paths[idx]
            if path not in self.jewellery_db:
                # Item was deleted or sold — skip silently
                continue
 
            item = self.jewellery_db[path]
 
            # Extra safety — skip sold items
            if item.get("is_sold"):
                continue
 
            category      = (item.get("category")    or "").lower()
            item_color    = (item.get("color")        or "").lower()
            item_occasion = (item.get("occasion")     or "").lower()
            item_weight   = (item.get("weight_type")  or "").lower()
            item_type     = (item.get("type")         or "").lower()
            item_material = (item.get("material")     or "").lower()
            item_style    = (item.get("style")        or "").lower()
 
            if not category:
                continue
 
            score = float(dist)
 
            # ── 1. COLOR MATCH (highest priority) ────────
            if dress_color == "colorful":
                if item_color == "colorful":
                    score += 0.25
                elif item_color in ["gold", "silver", "white", "pearl"]:
                    score += 0.15
                elif item_color in ["blue", "green", "red", "purple", "pink"]:
                    score += 0.08
            else:
                if item_color and item_color == dress_color:
                    score += 0.25
                elif item_color == "pearl":
                    score += 0.15 if dress_color in ["white", "silver", "blue", "green", "purple"] else 0.06
                elif item_color and self.colors_complement(dress_color, item_color):
                    score += 0.15
                elif item_color == "colorful":
                    score += 0.08 if occasion in ["casual", "party", "festival"] else -0.05
                elif item_color in ["gold", "silver"]:
                    if dress_style == "traditional" and item_color == "gold":   score += 0.10
                    elif dress_style == "modern" and item_color == "silver":    score += 0.10
                    else:                                                        score += 0.06
 
            # ── 2. STYLE MATCH ────────────────────────────
            if item_style and item_style == dress_style:
                score += 0.20
            elif item_style and item_style != dress_style:
                score -= 0.15
 
            # ── 3. FACE SHAPE MATCH ───────────────────────
            if "earring" in category:
                if item_type:
                    if face_shape == "round"  and item_type == "long":               score += 0.15
                    elif face_shape == "square" and item_type in ["round", "short"]: score += 0.15
                    elif face_shape == "heart"  and item_type in ["drop", "short"]:  score += 0.15
                    elif face_shape == "oval":                                        score += 0.08
 
            elif "necklace" in category:
                if item_type:
                    if face_shape == "round"  and item_type == "long":                   score += 0.15
                    elif face_shape == "square" and item_type in ["round", "choker"]:    score += 0.15
                    elif face_shape == "heart"  and item_type in ["delicate", "choker"]: score += 0.15
                    elif face_shape == "oval":                                            score += 0.08
 
                    # neckline scoring
                    if neckline == "deep":
                        if item_type == "long":    score += 0.12
                        elif item_type == "choker": score -= 0.08
                    elif neckline == "high":
                        if item_type == "choker":  score += 0.12
                        elif item_type == "round":  score += 0.06
                        elif item_type == "long":   score -= 0.08
                    elif neckline == "medium":
                        score += 0.04
 
          
            
            # ── 4. WEIGHT MATCH — uses detected dress weight directly ──
            if dress_weight == "heavy":
                # heavy dress (bridal) → needs heavy jewellery
                if item_weight == "heavy":    score += 0.20
                elif item_weight == "medium": score += 0.05
                elif item_weight == "light":  score -= 0.15

            elif dress_weight == "medium":
                # medium dress (festival) → medium jewellery preferred
                if item_weight == "medium":   score += 0.18
                elif item_weight == "heavy":  score += 0.05
                elif item_weight == "light":  score += 0.08

            elif dress_weight == "light":
                # light dress (casual/simple kurta) → light jewellery
                if item_weight == "light":    score += 0.20
                elif item_weight == "medium": score += 0.08
                elif item_weight == "heavy":  score -= 0.15

            # hard cap — heavy jewellery on modern/light dress
            if dress_style == "modern" and item_weight == "heavy":
                score = min(score, 0.55)
            if dress_weight == "light" and item_weight == "heavy":
                score = min(score, 0.52)





            # ── 5. MATERIAL MATCH ─────────────────────────
            if item_material:
                if dress_style == "traditional":
                    if item_material in ["gold", "diamond", "kundan", "silver", "brass", "pearl"]:
                        score += 0.08
                elif dress_style == "modern":
                    if item_material in ["silver", "diamond", "gold"]: score += 0.06
                    elif item_material == "brass":                      score -= 0.05
                elif dress_style == "formal":
                    if item_material in ["silver", "diamond", "gold", "pearl"]:
                        score += 0.06
 
            # ── 6. OCCASION MATCH (lowest priority) ───────
            if item_occasion and item_occasion == occasion:
                score += 0.08
 
            if occasion == "festival" and item_occasion == "festival":
                score += 0.04
 
            if "earring" in category:
                earrings.append((path, score))
            elif "necklace" in category:
                necklaces.append((path, score))
 
        # ── SORT ─────────────────────────────────────────
        necklaces = sorted(necklaces, key=lambda x: x[1], reverse=True)
        earrings  = sorted(earrings,  key=lambda x: x[1], reverse=True)
 
        print("\n📊 Top Necklaces:")
        for path, score in necklaces[:5]:
            print(f"   {path} → {score:.4f}")
 
        print("\n📊 Top Earrings (before set matching):")
        for path, score in earrings[:5]:
            print(f"   {path} → {score:.4f}")
 
        # ── SET MATCHING ──────────────────────────────────
        if necklaces:
            best_necklace_path = necklaces[0][0]
            best_necklace_item = self.jewellery_db.get(best_necklace_path, {})
 
            necklace_material = (best_necklace_item.get("material")    or "").lower()
            necklace_color    = (best_necklace_item.get("color")       or "").lower()
            necklace_weight   = (best_necklace_item.get("weight_type") or "").lower()
            necklace_style    = (best_necklace_item.get("style")       or "").lower()
 
            updated_earrings = []
            for path, score in earrings:
                earring_item     = self.jewellery_db.get(path, {})
                earring_material = (earring_item.get("material")    or "").lower()
                earring_color    = (earring_item.get("color")       or "").lower()
                earring_weight   = (earring_item.get("weight_type") or "").lower()
                earring_style    = (earring_item.get("style")       or "").lower()
 
                set_bonus = 0.0
                if earring_material == necklace_material: set_bonus += 0.15
                if earring_color    == necklace_color:    set_bonus += 0.12
                if earring_weight   == necklace_weight:   set_bonus += 0.08
                if earring_style    == necklace_style:    set_bonus += 0.05
 
                updated_earrings.append((path, score + set_bonus))
 
            earrings = sorted(updated_earrings, key=lambda x: x[1], reverse=True)
 
        print("\n📊 Top Earrings (after set matching):")
        for path, score in earrings[:5]:
            print(f"   {path} → {score:.4f}")
 
        necklace_choice = necklaces[0][0] if necklaces else None
        earring_choice  = earrings[0][0]  if earrings  else None
 
        print(f"\n✔ Best Necklace: {necklace_choice}")
        print(f"✔ Best Earring:  {earring_choice}")
 
        return (
            [necklace_choice] if necklace_choice else [],
            [earring_choice]  if earring_choice  else []
        )
 
    # =====================================================
    # 🎨 COLOR COMPLEMENT
    # =====================================================
    def colors_complement(self, dress_color, item_color):
        complement_map = {
            "red":      ["gold", "silver", "white", "black", "pearl"],
            "green":    ["gold", "silver", "white", "blue", "pearl"],
            "blue":     ["gold", "silver", "white", "purple", "pearl"],
            "purple":   ["gold", "silver", "white", "pink", "pearl"],
            "orange":   ["gold", "silver", "white", "blue", "pearl"],
            "black":    ["gold", "silver", "white", "colorful", "pearl"],
            "white":    ["gold", "silver", "blue", "green", "red", "pearl"],
            "gold":     ["red", "green", "white", "blue", "purple", "pearl"],
            "silver":   ["blue", "purple", "black", "white", "green", "pearl"],
            "pink":     ["gold", "silver", "white", "purple", "pearl"],
            "pearl":    ["gold", "silver", "white", "blue", "green"],
            "neutral":  ["gold", "silver", "white", "pearl"],
            "colorful": ["colorful", "gold", "silver", "white", "pearl"]
        }
        return item_color in complement_map.get(dress_color, [])