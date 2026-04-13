import cv2
import numpy as np
import torch
import mediapipe as mp
from PIL import Image
from sklearn.cluster import KMeans
from transformers import CLIPProcessor, CLIPModel


class StyleEngine:

    def __init__(self):
        self.mp_pose = mp.solutions.pose

        print("Loading CLIP for style detection...")
        self.clip_model     = CLIPModel.from_pretrained("openai/clip-vit-base-patch32")
        self.clip_processor = CLIPProcessor.from_pretrained("openai/clip-vit-base-patch32")
        self.clip_model.eval()
        print("✔ StyleEngine CLIP loaded")

    # =====================================================
    # 🔥 CROP DRESS REGION USING MEDIAPIPE POSE
    # =====================================================
    def crop_dress_region(self, image_path):

        img = cv2.imread(image_path)
        if img is None:
            print("⚠ Image not found:", image_path)
            return None

        h, w = img.shape[:2]

        with self.mp_pose.Pose(static_image_mode=True) as pose:
            results = pose.process(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))

            if not results.pose_landmarks:
                print("⚠ No pose detected — falling back to center crop")
                return img[int(h*0.3):int(h*0.9), int(w*0.2):int(w*0.8)]

            lm = results.pose_landmarks.landmark

            x1 = int(min(lm[11].x, lm[12].x) * w) - 30
            x2 = int(max(lm[11].x, lm[12].x) * w) + 30
            y1 = int(min(lm[11].y, lm[12].y) * h)
            y2 = int(max(lm[23].y, lm[24].y) * h) + 40

            x1, y1 = max(0, x1), max(0, y1)
            x2, y2 = min(w, x2), min(h, y2)

            dress_crop = img[y1:y2, x1:x2]

            if dress_crop.size == 0:
                print("⚠ Empty crop — falling back to center crop")
                return img[int(h*0.3):int(h*0.9), int(w*0.2):int(w*0.8)]

            cv2.imwrite("output/debug_crop.jpg", dress_crop)
            print(f"✔ Dress region cropped: {dress_crop.shape}")
            return dress_crop

    # =====================================================
    # ⚖️ GET DRESS WEIGHT — measures embroidery heaviness
    # This is the KEY missing piece that distinguishes:
    #   Heavy bridal lehenga  → "heavy"
    #   Medium festival kurta → "medium"
    #   Light casual kurta    → "light"
    #
    # Method: combines edge density + texture variance + 
    # gold/metallic thread detection (high S, gold hue pixels)
    # These three signals together reliably detect embroidery
    # =====================================================
    def get_dress_weight(self, dress_crop):
        """
        Returns: 'heavy', 'medium', or 'light'

        Heavy = bridal lehenga, heavy embroidered saree
                (lots of gold threadwork, high edge density, high texture)
        Medium = festival kurta, semi-formal dress
                (moderate embroidery, moderate texture)
        Light  = simple casual kurta, plain dress
                (low embroidery, smooth fabric, low texture)
        """
        img_resized = cv2.resize(dress_crop, (200, 200))
        gray        = cv2.cvtColor(img_resized, cv2.COLOR_BGR2GRAY)

        # ── Signal 1: Edge density (embroidery = lots of edges) ──
        edges        = cv2.Canny(gray, threshold1=50, threshold2=150)
        edge_density = np.sum(edges > 0) / (200 * 200)

        # ── Signal 2: Texture variance (embroidery = high variance) ──
        laplacian     = cv2.Laplacian(gray, cv2.CV_64F)
        texture_score = laplacian.var()

        # ── Signal 3: Gold/metallic thread detection ──
        # Bridal lehengas have large amounts of gold zari/threadwork
        # Gold thread HSV: H=15-35, S>80, V>100
        img_hsv = cv2.cvtColor(img_resized, cv2.COLOR_BGR2HSV)
        gold_lower = np.array([10,  60,  80], dtype=np.uint8)
        gold_upper = np.array([40, 255, 255], dtype=np.uint8)
        gold_mask  = cv2.inRange(img_hsv, gold_lower, gold_upper)
        gold_ratio = np.sum(gold_mask > 0) / (200 * 200)

        # ── Signal 4: Color complexity (many distinct colors = embroidery) ──
        pixels = img_hsv.reshape(-1, 3).astype(np.float32)
        kmeans = KMeans(n_clusters=6, n_init=5, random_state=42)
        kmeans.fit(pixels)
        # count clusters with significant saturation (not background/skin)
        centers = kmeans.cluster_centers_
        counts  = np.bincount(kmeans.labels_)
        total   = len(pixels)
        saturated_clusters = sum(
            1 for i, c in enumerate(centers)
            if c[1] > 50 and counts[i]/total > 0.05
        )

        print(f"\n⚖️  Dress weight signals:")
        print(f"   Edge density:        {edge_density:.4f}")
        print(f"   Texture score:       {texture_score:.1f}")
        print(f"   Gold thread ratio:   {gold_ratio:.3f}")
        print(f"   Saturated clusters:  {saturated_clusters}")

        # ── Weight scoring ──────────────────────────────
        # Each signal votes independently
        # Heavy needs at least 2 strong signals

        heavy_votes  = 0
        medium_votes = 0

        # Edge density voting
        if edge_density > 0.18:
            heavy_votes += 2    # very high = definitely heavy embroidery
        elif edge_density > 0.12:
            heavy_votes += 1
            medium_votes += 1
        else:
            medium_votes += 1   # low edge = light fabric

        # Texture voting
        if texture_score > 4000:
            heavy_votes += 2    # very rough texture = heavy embroidery
        elif texture_score > 2000:
            heavy_votes += 1
        elif texture_score > 800:
            medium_votes += 1
        # else: light (no vote)

        # Gold thread voting — strongest signal for bridal
        if gold_ratio > 0.08:
            heavy_votes += 2    # lots of gold zari = bridal/heavy
        elif gold_ratio > 0.03:
            heavy_votes += 1
            medium_votes += 1

        # Color complexity voting
        if saturated_clusters >= 4:
            medium_votes += 1   # many colors but not necessarily heavy

        print(f"   Heavy votes:  {heavy_votes}")
        print(f"   Medium votes: {medium_votes}")

        # Final decision
        if heavy_votes >= 3:
            weight = "heavy"
        elif heavy_votes >= 1 or medium_votes >= 2:
            weight = "medium"
        else:
            weight = "light"

        print(f"⚖️  Dress weight: {weight}")
        return weight

    # =====================================================
    # 🎨 HUE NAME HELPER
    # =====================================================
    def _get_hue_name(self, h):
        if h < 15 or h > 165:  return "red"
        elif 15 <= h < 35:     return "orange/gold"
        elif 35 <= h < 85:     return "green"
        elif 85 <= h < 130:    return "blue"
        elif 130 <= h <= 165:  return "purple/pink"
        return "other"

    # =====================================================
    # 🌈 DETECT IF DRESS IS COLORFUL/MULTICOLOR
    # =====================================================
    def is_colorful_dress(self, dress_crop):
        img_small = cv2.resize(dress_crop, (100, 100))
        img_hsv   = cv2.cvtColor(img_small, cv2.COLOR_BGR2HSV) 
        pixels    = img_hsv.reshape(-1, 3).astype(np.float32)

        kmeans = KMeans(n_clusters=6, n_init=10, random_state=42)
        kmeans.fit(pixels)

        counts  = np.bincount(kmeans.labels_)
        centers = kmeans.cluster_centers_

        total_pixels     = len(pixels)
        significant_hues = set()
        hue_ratios       = []

        for i, center in enumerate(centers):
            h, s, v     = center
            pixel_ratio = counts[i] / total_pixels

            if pixel_ratio < 0.04: continue
            if s < 35:             continue
            if v < 45:             continue

            significant_hues.add(self._get_hue_name(h))
            hue_ratios.append(pixel_ratio)

        print(f"   Distinct hues:  {significant_hues}")
        print(f"   Hue ratios:     {[f'{r:.2f}' for r in sorted(hue_ratios, reverse=True)]}")

        if len(significant_hues) < 3:
            print("   Less than 3 hues → single/dual color dress")
            return False

        if hue_ratios:
            max_ratio = max(hue_ratios)
            print(f"   Dominant hue ratio: {max_ratio:.2f}")
            if max_ratio > 0.40:
                print("   One dominant color → traditional with accents")
                return False

        print("   Balanced multicolor → COLORFUL/MULTICOLOR")
        return True

    # =====================================================
    # 👗 CLASSIFY DRESS STYLE
    # =====================================================
    def classify_dress_style(self, dress_crop):

        is_colorful = self.is_colorful_dress(dress_crop)

        if is_colorful:
            print("🌈 Truly colorful/floral dress → forcing MODERN")
            return "modern"

        img_resized = cv2.resize(dress_crop, (200, 200))
        gray        = cv2.cvtColor(img_resized, cv2.COLOR_BGR2GRAY)

        edges        = cv2.Canny(gray, threshold1=50, threshold2=150)
        edge_density = np.sum(edges > 0) / (200 * 200)

        laplacian     = cv2.Laplacian(gray, cv2.CV_64F)
        texture_score = laplacian.var()

        sobelx             = cv2.Sobel(gray, cv2.CV_64F, 1, 0, ksize=3)
        sobely             = cv2.Sobel(gray, cv2.CV_64F, 0, 1, ksize=3)
        gradient_magnitude = np.sqrt(sobelx**2 + sobely**2)
        pattern_score      = np.std(gradient_magnitude)

        print(f"\n📐 Visual features:")
        print(f"   Edge density:   {edge_density:.4f}  (threshold: 0.12)")
        print(f"   Texture score:  {texture_score:.2f} (threshold: 2000)")
        print(f"   Pattern score:  {pattern_score:.2f}")

        traditional_score = 0
        modern_score      = 0

        if edge_density > 0.12:
            traditional_score += 3
        else:
            modern_score += 3

        if texture_score > 2000:
            traditional_score += 2
        else:
            modern_score += 2

        if pattern_score > 25:
            traditional_score += 1
        else:
            modern_score += 1

        if edge_density <= 0.12 and texture_score <= 2000:
            result = "modern"
            print("👗 Detected: modern (edge + texture both low)")
        elif edge_density > 0.12:
            result = "traditional"
            print("👗 Detected: traditional (high edge density)")
        elif traditional_score > modern_score:
            result = "traditional"
        else:
            result = "modern"

        return result

    # =====================================================
    # 🎨 GET DOMINANT COLOR FROM DRESS CROP
    # =====================================================
    def get_dominant_color(self, image_path=None, dress_crop=None):

        if dress_crop is not None:
            img = dress_crop
        elif image_path is not None:
            img = cv2.imread(image_path)
            if img is None:
                return "unknown"
        else:
            return "unknown"

        if self.is_colorful_dress(img):
            return "colorful"

        img_resized = cv2.resize(img, (100, 100))
        img_hsv     = cv2.cvtColor(img_resized, cv2.COLOR_BGR2HSV)
        pixels      = img_hsv.reshape((-1, 3)).astype(np.float32)

        kmeans = KMeans(n_clusters=3, n_init=10, random_state=42)
        kmeans.fit(pixels)

        counts       = np.bincount(kmeans.labels_)
        dominant_hsv = kmeans.cluster_centers_[np.argmax(counts)]

        color = self.classify_color_hsv(dominant_hsv)
        print(f"   Dominant HSV: H={dominant_hsv[0]:.1f} S={dominant_hsv[1]:.1f} V={dominant_hsv[2]:.1f} → {color}")
        return color

    # =====================================================
    # 🎨 CLASSIFY COLOR USING HSV
    # =====================================================
    def classify_color_hsv(self, hsv):
        h, s, v = hsv

        # STEP 1 — darkness check
        if v < 50:
            return "black"

        # STEP 2 — low saturation = achromatic
        if s < 35:
            if v > 200:  return "white"
            elif v < 80: return "black"
            else:        return "silver"

        # STEP 3 — medium saturation = brown/neutral tones
        if s < 80:
            if 5 <= h <= 25:
                if v < 130:  return "neutral"
                else:        return "gold"
            if h < 10 or h > 160:  return "neutral"
            if 25 < h < 85:        return "neutral"
            if 85 <= h < 130:      return "blue"

        # STEP 4 — high saturation = vivid colors
        if 15 <= h <= 35 and s > 100:
            if v > 150:  return "gold"
            else:        return "orange"

        if h < 10 or h > 160:    return "red"
        if 10 <= h < 15:         return "orange"
        if 35 <= h < 85:         return "green"
        if 85 <= h < 130:        return "blue"
        if 130 <= h < 145:       return "purple"
        if 145 <= h <= 160:
            return "pink" if v > 100 else "purple"

        return "neutral"

    # =====================================================
    # 🎉 DETECT OCCASION FROM COLOR + DRESS STYLE + WEIGHT
    #
    # LOGIC TABLE:
    # ┌──────────────┬────────────┬──────────────────┐
    # │ Style        │ Weight     │ Occasion         │
    # ├──────────────┼────────────┼──────────────────┤
    # │ traditional  │ heavy      │ wedding          │ ← bridal lehenga
    # │ traditional  │ medium     │ festival         │ ← festival kurta
    # │ traditional  │ light      │ festival/casual  │ ← simple kurta
    # │ modern       │ any        │ party/casual     │
    # └──────────────┴────────────┴──────────────────┘
    #
    # Color is used as secondary signal WITHIN each weight band:
    # heavy traditional + red/gold  → wedding (strong signal)
    # heavy traditional + other     → wedding (weight is enough)
    # medium traditional + red      → festival (not heavy enough for wedding)
    # light traditional + any       → festival/casual
    # =====================================================
    def get_occasion(self, color, dress_style, dress_weight="medium"):
        """
        dress_weight: 'heavy', 'medium', or 'light'
        This is the primary discriminator for traditional dresses.
        Color is secondary.
        """

        # colorful dress — weight doesn't matter much
        if color == "colorful":
            if dress_style == "traditional":
                return "festival" if dress_weight != "heavy" else "wedding"
            return "party"

        # ── TRADITIONAL DRESS ────────────────────────────
        if dress_style == "traditional":

            if dress_weight == "heavy":
                # Heavy embroidery = bridal regardless of color
                # Red/gold heavy lehenga → wedding ✅
                # Green/blue heavy lehenga → wedding ✅ (still bridal)
                # Only exception: very dark black heavy = formal wedding
                return "wedding"

            elif dress_weight == "medium":
                # Medium embroidery = festival
                # Red medium kurta → festival (not heavy enough for wedding)
                # Gold medium kurta → festival
                if color in ["red", "gold", "orange"]:
                    return "festival"   # could be festive not bridal
                elif color in ["green", "blue", "purple", "pink"]:
                    return "festival"
                elif color in ["white", "silver", "neutral"]:
                    return "festival"   # white kurta with medium embroidery = festival
                elif color == "black":
                    return "festival"
                else:
                    return "festival"

            else:
                # light weight = simple casual kurta
                # Even if red, a light kurta is casual/festival not wedding
                if color in ["red", "orange", "pink", "gold"]:
                    return "festival"   # light but festive color
                else:
                    return "casual"     # light + neutral/dark = casual

        # ── MODERN DRESS ─────────────────────────────────
        elif dress_style == "modern":
            if color in ["black", "purple", "blue"]:   return "party"
            elif color in ["red", "orange", "pink"]:   return "party"
            elif color in ["white", "silver"]:         return "casual"
            elif color == "neutral":                   return "casual"
            elif color in ["green", "gold"]:           return "casual"
            else:                                      return "casual"

        elif dress_style == "formal":   return "formal"
        elif dress_style == "bridal":   return "wedding"

        return "casual"

    # =====================================================
    # 👗 DETECT NECKLINE TYPE
    # =====================================================
    def detect_neckline(self, image_path):
        img = cv2.imread(image_path)
        if img is None:
            return "medium"

        h, w = img.shape[:2]

        with self.mp_pose.Pose(static_image_mode=True) as pose:
            results = pose.process(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))

            if not results.pose_landmarks:
                return "medium"

            lm = results.pose_landmarks.landmark

            left_shoulder  = lm[11]
            right_shoulder = lm[12]
            nose           = lm[0]

            shoulder_y   = (left_shoulder.y + right_shoulder.y) / 2
            chin_y_norm  = nose.y + (shoulder_y - nose.y) * 0.3
            chin_y       = int(chin_y_norm * h)
            chest_y      = int(shoulder_y * h)

            region_top    = max(0, chin_y)
            region_bottom = min(h, chest_y)
            region_left   = int(w * 0.35)
            region_right  = int(w * 0.65)

            if region_bottom > region_top:
                chest_region = img[region_top:region_bottom,
                                   region_left:region_right]

                if chest_region.size > 0:
                    hsv_chest  = cv2.cvtColor(chest_region, cv2.COLOR_BGR2HSV)
                    skin_lower = np.array([0,  20,  70], dtype=np.uint8)
                    skin_upper = np.array([25, 255, 255], dtype=np.uint8)
                    skin_mask  = cv2.inRange(hsv_chest, skin_lower, skin_upper)
                    skin_ratio = np.sum(skin_mask > 0) / skin_mask.size

                    print(f"   Skin ratio in chest area: {skin_ratio:.3f}")

                    if skin_ratio > 0.45:   neckline = "deep"
                    elif skin_ratio > 0.20: neckline = "medium"
                    else:                   neckline = "high"
                else:
                    neckline = "medium"
            else:
                neckline = "medium"

        print(f"👗 Neckline detected: {neckline}")
        return neckline

    # =====================================================
    # 🔥 MAIN FUNCTION
    # =====================================================
    def get_style(self, image_path):

        # Step 1: crop dress region
        dress_crop = self.crop_dress_region(image_path)

        # Step 2: detect color
        color = self.get_dominant_color(dress_crop=dress_crop)

        # Step 3: classify dress style
        if dress_crop is not None:
            dress_style = self.classify_dress_style(dress_crop)
        else:
            dress_style = "modern"

        # Step 4: detect dress WEIGHT — NEW key step
        # This is what distinguishes bridal from festival from casual
        if dress_crop is not None:
            dress_weight = self.get_dress_weight(dress_crop)
        else:
            dress_weight = "medium"

        # Step 5: occasion — now uses weight as primary signal
        occasion = self.get_occasion(color, dress_style, dress_weight)

        # Step 6: detect neckline
        neckline = self.detect_neckline(image_path)

        print(f"\n{'='*40}")
        print(f"✅ Detected Color:       {color}")
        print(f"✅ Detected Style:       {dress_style}")
        print(f"✅ Detected Weight:      {dress_weight}")
        print(f"✅ Detected Occasion:    {occasion}")
        print(f"✅ Detected Neckline:    {neckline}")
        print(f"{'='*40}\n")

        style = {
            "color":        color,
            "occasion":     occasion,
            "dress_style":  dress_style,
            "dress_weight": dress_weight,
            "neckline":     neckline
        }

        return style, dress_crop