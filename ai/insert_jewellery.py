import os
import mysql.connector

# ── Database Connection ───────────────────────────────
db = mysql.connector.connect(
    host="localhost",
    user="root",
    password="",
    database="jewls_ai_db"
)
cursor = db.cursor()

# ── Fetch Already Inserted Paths ─────────────────────

cursor.execute("SELECT image_path FROM jewellery_products")
existing_paths = set(row[0] for row in cursor.fetchall())
print(f"✔ Already in database: {len(existing_paths)} items")

# ── Dataset Path ──────────────────────────────────────
base_path  = "data/jewellery"
categories = ["necklaces", "earrings"]

inserted = 0
skipped  = 0

for category in categories:

    folder = os.path.join(base_path, category)

    for image in sorted(os.listdir(folder)):

        # only process image files
        if not image.lower().endswith((".png", ".jpg", ".jpeg")):
            continue

        image_path = os.path.join(folder, image)

        # ── Skip if already exists ────────────────────
        if image_path in existing_paths:
            print(f"⏭ Skipped (already exists): {image_path}")
            skipped += 1
            continue

        name  = os.path.splitext(image)[0]
        price = 1000  

        sql = """
            INSERT INTO jewellery_products
                (name, category, price, image_path)
            VALUES
                (%s, %s, %s, %s)
        """
        values = (name, category, price, image_path)

        cursor.execute(sql, values)
        print(f"✔ Inserted: {name} ({category})")
        inserted += 1

db.commit()
cursor.close()
db.close()

print(f"\n{'='*45}")
print(f"   Done!")
print(f"  Inserted: {inserted} new items")
print(f"  Skipped:  {skipped} existing items")
print(f"{'='*45}")