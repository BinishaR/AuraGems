from models.face_analyzer import FaceAnalyzer
from models.jewellery_search import JewellerySearch
from models.jewellery_overlay import JewelleryOverlay
from models.style_engine import StyleEngine
import cv2


# -------- INITIALIZE MODELS --------
search_engine  = JewellerySearch()
overlay_engine = JewelleryOverlay()
style_engine   = StyleEngine()
face_analyzer  = FaceAnalyzer()


# -------- INPUT IMAGE --------
image_path = "data/test_images/2Girl.png"


# =====================================================
#  STEP 1: DETECT STYLE (COLOR + OCCASION)
# =====================================================
style, dress_crop = style_engine.get_style(image_path)
print("Detected Style:", style)


# =====================================================
#  STEP 2: DETECT FACE SHAPE (full image)
# =====================================================
face_shape = face_analyzer.get_face_shape(image_path)
print("Face Shape:", face_shape)


# =====================================================
# GET RECOMMENDATIONS
# =====================================================
necklaces, earrings = search_engine.search_by_category(
    image_path=image_path,
    style=style,
    face_shape=face_shape,
    dress_crop=dress_crop
)

print("Selected Necklace:", necklaces)
print("Selected Earrings:", earrings)


# =====================================================
#  SAFETY CHECK
# only exit if BOTH are empty
# =====================================================
if len(necklaces) == 0 and len(earrings) == 0:
    print(" No jewellery found at all!")
    exit()

necklace_path = necklaces[0] if necklaces else None
earring_path  = earrings[0]  if earrings  else None

print(f"✔ Overlaying Necklace: {necklace_path}")
print(f"✔ Overlaying Earring:  {earring_path}")


# =====================================================
#  STEP 4: OVERLAY
# =====================================================
result = overlay_engine.overlay(
    image_path,
    necklace_path,
    earring_path
)


# =====================================================
#  STEP 5: SAVE OUTPUT
# =====================================================
if result is not None:
    cv2.imwrite("output/result.jpg", result)
    print(" Output saved at output/result.jpg")
else:
    print(" Overlay failed")

# from models.face_analyzer import FaceAnalyzer
# from models.jewellery_search import JewellerySearch
# from models.jewellery_overlay import JewelleryOverlay
# from models.style_engine import StyleEngine
# import cv2


# # -------- INITIALIZE MODELS --------
# search_engine  = JewellerySearch()
# overlay_engine = JewelleryOverlay()
# style_engine   = StyleEngine()
# face_analyzer  = FaceAnalyzer()


# # -------- INPUT IMAGE --------
# image_path = "data/test_images/9Girl.png"


# # =====================================================
# # STEP 1: DETECT STYLE (COLOR + OCCASION)
# # =====================================================
# style, dress_crop = style_engine.get_style(image_path)
# print("Detected Style:", style)


# # =====================================================
# # STEP 2: DETECT FACE SHAPE
# # =====================================================
# face_shape = face_analyzer.get_face_shape(image_path)
# print("Face Shape:", face_shape)


# # =====================================================
# # STEP 3: GET RECOMMENDATIONS
# # =====================================================
# necklaces, earrings = search_engine.search_by_category(
#     image_path=image_path,
#     style=style,
#     face_shape=face_shape,
#     dress_crop=dress_crop
# )

# print("Selected Necklace:", necklaces)
# print("Selected Earrings:", earrings)


# # =====================================================
# # SAFETY CHECK
# # =====================================================
# if len(necklaces) == 0 and len(earrings) == 0:
#     print("❌ No jewellery found at all!")
#     exit()

# necklace_path = necklaces[0] if necklaces else None
# earring_path  = earrings[0]  if earrings  else None

# print(f"✔ Overlaying Necklace: {necklace_path}")
# print(f"✔ Overlaying Earring:  {earring_path}")

# # ✅ get earring type directly from DB
# earring_type = None
# if earring_path:
#     earring_item = search_engine.jewellery_db.get(earring_path, {})
#     earring_type = (earring_item.get("type") or "").lower()
#     print(f"✔ Earring type from DB: {earring_type}")

# # ✅ get necklace type directly from DB
# necklace_type = None
# if necklace_path:
#     necklace_item = search_engine.jewellery_db.get(necklace_path, {})
#     necklace_type = (necklace_item.get("type") or "").lower()
#     print(f"✔ Necklace type from DB: {necklace_type}")


# # =====================================================
# # STEP 4: OVERLAY
# # =====================================================
# result = overlay_engine.overlay(
#     image_path,
#     necklace_path,
#     earring_path,
#     earring_type=earring_type,    # ✅ pass earring type
#     necklace_type=necklace_type   # ✅ pass necklace type
# )


# # =====================================================
# # STEP 5: SAVE OUTPUT
# # =====================================================
# if result is not None:
#     cv2.imwrite("output/result.jpg", result)
#     print("✅ Output saved at output/result.jpg")
# else:
#     print("❌ Overlay failed")