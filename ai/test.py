# debug_sari.py
from models.style_engine import StyleEngine

engine = StyleEngine()
style, crop = engine.get_style("data/test_images/8Girl.png")  # your sari image filename
print("\nFinal style:", style)