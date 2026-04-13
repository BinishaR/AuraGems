# models/embedding_model.py
import torch
import numpy as np
import faiss
from PIL import Image
from transformers import CLIPProcessor, CLIPModel


class EmbeddingModel:

    def __init__(self):

        self.device = "cuda" if torch.cuda.is_available() else "cpu"

        self.model = CLIPModel.from_pretrained("openai/clip-vit-base-patch32")
        self.processor = CLIPProcessor.from_pretrained("openai/clip-vit-base-patch32")

        self.model.to(self.device)
        self.model.eval()

        print(" CLIP model loaded on:", self.device)

    def get_embedding(self, image_path):

        try:
            image = Image.open(image_path).convert("RGB")
        except Exception as e:
            print(" Error loading image:", image_path, "|", e)
            return np.zeros((1, 512), dtype="float32")

        try:
            inputs = self.processor(images=image, return_tensors="pt")
            pixel_values = inputs["pixel_values"].to(self.device)

            with torch.no_grad():
                #  go through vision_model directly → guaranteed tensor output
                vision_outputs = self.model.vision_model(pixel_values=pixel_values)
                pooled = vision_outputs.pooler_output        # (1, 768)
                image_features = self.model.visual_projection(pooled)  # (1, 512)

            embedding = image_features.detach().cpu().numpy().astype("float32")
            embedding = embedding.reshape(1, -1)
            faiss.normalize_L2(embedding)

            return embedding  # shape: (1, 512)

        except Exception as e:
            print(" Embedding error:", image_path, "|", e)
            return np.zeros((1, 512), dtype="float32")