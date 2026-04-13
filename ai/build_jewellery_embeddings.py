import os
import pickle
import numpy as np
import faiss
import torch
from PIL import Image
from transformers import CLIPProcessor, CLIPModel

print("=" * 50)
print("  Building CLIP Jewellery Embeddings (512-dim)")
print("=" * 50)

# ── Device ───────────────────────────────────────────
device = "cuda" if torch.cuda.is_available() else "cpu"
print(f"\n✔ Device: {device}")

# ── Load CLIP ─────────────────────────────────────────
model = CLIPModel.from_pretrained("openai/clip-vit-base-patch32")
processor = CLIPProcessor.from_pretrained("openai/clip-vit-base-patch32")
model.to(device)
model.eval()
print("✔ CLIP loaded")

# ── Embedding Function ────────────────────────────────
def get_embedding(image_path):
    image = Image.open(image_path).convert("RGB")
    inputs = processor(images=image, return_tensors="pt")
    pixel_values = inputs["pixel_values"].to(device)

    with torch.no_grad():
        vision_outputs = model.vision_model(pixel_values=pixel_values)
        pooled = vision_outputs.pooler_output             # (1, 768)
        image_features = model.visual_projection(pooled)  # (1, 512)

    emb = image_features.detach().cpu().numpy().astype("float32")
    return emb.reshape(1, -1)  # (1, 512)

# ── Collect Images ────────────────────────────────────
jewellery_folder = "data/jewellery"
categories = ["necklaces", "earrings"]

image_paths = []
for cat in categories:
    folder = os.path.join(jewellery_folder, cat)
    for fname in sorted(os.listdir(folder)):
        if fname.lower().endswith((".png", ".jpg", ".jpeg")):
            image_paths.append(os.path.join(folder, fname))

print(f"✔ Found {len(image_paths)} images")

# ── Build Embeddings ──────────────────────────────────
print("\n── Extracting embeddings ──")
embeddings = []
valid_paths = []

for path in image_paths:
    try:
        emb = get_embedding(path)
        embeddings.append(emb)
        valid_paths.append(path)
        print(f"  ✔ {path}")
    except Exception as e:
        print(f"  ⚠ Skipped {path}: {e}")

# ── Build FAISS Index ─────────────────────────────────
emb_matrix = np.vstack(embeddings).astype("float32")  # (N, 512)
faiss.normalize_L2(emb_matrix)

dimension = emb_matrix.shape[1]
print(f"\n✔ Dimension: {dimension}")  # must be 512

index = faiss.IndexFlatIP(dimension)
index.add(emb_matrix)
print(f"✔ FAISS index: {index.ntotal} vectors")

# ── Save ──────────────────────────────────────────────
os.makedirs("embeddings", exist_ok=True)
faiss.write_index(index, "embeddings/jewellery.index")
with open("embeddings/jewellery_ids.pkl", "wb") as f:
    pickle.dump(valid_paths, f)

print("\n✔ Saved: embeddings/jewellery.index")
print("✔ Saved: embeddings/jewellery_ids.pkl")
print("\n" + "=" * 50)
print("   Done! Index dim = 512 (CLIP)")
print("=" * 50)                                                                                                                                           