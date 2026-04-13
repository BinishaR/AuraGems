import cv2
import numpy as np
from models.face_mesh import FaceMeshDetector


class JewelleryOverlay:

    def __init__(self):
        self.detector = FaceMeshDetector()

    # ── Alpha blend overlay ───────────────────────────
    def overlay_image(self, background, overlay, x, y):
        if overlay is None:
            return

        h, w = overlay.shape[:2]

        if x < 0: x = 0
        if y < 0: y = 0

        if x + w > background.shape[1]:
            w = background.shape[1] - x
            overlay = overlay[:, :w]
        if y + h > background.shape[0]:
            h = background.shape[0] - y
            overlay = overlay[:h, :]

        if w <= 0 or h <= 0:
            return

        if overlay.shape[2] == 4:
            alpha = overlay[:, :, 3] / 255.0
            overlay_rgb = overlay[:, :, :3]
        else:
            alpha = np.ones((h, w))
            overlay_rgb = overlay

        roi = background[y:y+h, x:x+w]
        for c in range(3):
            roi[:, :, c] = (
                alpha * overlay_rgb[:, :, c] +
                (1 - alpha) * roi[:, :, c]
            )
        background[y:y+h, x:x+w] = roi

    # ── Main overlay function ─────────────────────────
    def overlay(self, face_image_path, necklace_path, earring_path,
                earring_type=None, necklace_type=None):

        face_img = cv2.imread(face_image_path)
        if face_img is None:
            print("❌ Face image not loaded:", face_image_path)
            return None

        img_h, img_w = face_img.shape[:2]

        # ── load jewellery images ──────────────────────
        necklace_img = None
        earring_img  = None

        if necklace_path is not None:
            necklace_img = cv2.imread(necklace_path, cv2.IMREAD_UNCHANGED)
            if necklace_img is None:
                print("⚠ Necklace not loaded:", necklace_path)

        if earring_path is not None:
            earring_img = cv2.imread(earring_path, cv2.IMREAD_UNCHANGED)
            if earring_img is None:
                print("⚠ Earring not loaded:", earring_path)

        # ── get face landmarks ─────────────────────────
        points, _ = self.detector.get_landmarks(face_image_path)
        if points is None:
            print("❌ No face detected")
            return None

        left_ear  = points[234]
        right_ear = points[454]
        chin      = points[152]
        jaw_left  = points[172]
        jaw_right = points[397]
        forehead  = points[10]

        face_width  = abs(right_ear[0] - left_ear[0])
        face_height = abs(chin[1] - forehead[1])

        print(f"   Face width:  {face_width}px")
        print(f"   Face height: {face_height}px")
        print(f"   Chin y:      {chin[1]}px")

        # =====================================================
        # 💎 NECKLACE OVERLAY — unchanged, working correctly
        # =====================================================
        if necklace_img is not None:

            orig_h, orig_w = necklace_img.shape[:2]
            neck_width     = int(face_width * 1.3)
            aspect_ratio   = orig_h / orig_w
            neck_height    = int(neck_width * aspect_ratio)

            necklace_resized = cv2.resize(
                necklace_img,
                (neck_width, neck_height),
                interpolation=cv2.INTER_LANCZOS4
            )

            center_x = int((jaw_left[0] + jaw_right[0]) / 2)
            nx = int(center_x - neck_width / 2)
            ny = int(chin[1] - neck_height * 0.15)
            nx = max(0, nx)
            ny = max(0, ny)

            print(f"   Necklace type: {necklace_type}")
            print(f"   Necklace pos:  x={nx}, y={ny}")
            print(f"   Necklace size: {neck_width}x{neck_height}")

            self.overlay_image(face_img, necklace_resized, nx, ny)
            print("✔ Necklace overlaid")
        else:
            print("⚠ Skipping necklace — none selected")

        # =====================================================
        # 👂 EARRING OVERLAY — FIXED
        #
        # ROOT CAUSE OF ELONGATION BUG:
        # The earring image is a side-by-side PAIR (wide image).
        # When split at half_w, each half has its OWN aspect ratio
        # (orig_h / half_w). Previous code forced round earrings
        # into a square (earring_w × earring_w) which IGNORED
        # the natural shape of the earring half image.
        #
        # FIX: Always compute earring_h from the actual half aspect
        # ratio of each earring type, never force a square resize
        # unless the earring is truly square/round in its image.
        # =====================================================
        if earring_img is not None:

            orig_h, orig_w = earring_img.shape[:2]

            # split the pair image into left and right halves
            half_w     = orig_w // 2
            left_part  = earring_img[:, :half_w]
            right_part = earring_img[:, half_w:]

            # ✅ CORRECT aspect ratio — use the HALF width, not full width
            # This is the ratio of the individual earring, not the pair
            half_aspect = orig_h / half_w

            print(f"   Earring type from DB:   {earring_type}")
            print(f"   Earring half aspect:    {half_aspect:.3f}")
            print(f"   Earring pair size:      {orig_w}x{orig_h}")
            print(f"   Earring half size:      {half_w}x{orig_h}")

            if earring_type in ["long", "drop"]:
                # ── LONG / DROP ───────────────────────────────
                # Portrait ratio — hangs well below the ear
                earring_w = int(face_width * 0.22)
                # ✅ Always use actual half aspect ratio
                earring_h = int(earring_w * half_aspect)

                left_earring  = cv2.resize(left_part,  (earring_w, earring_h),
                                           interpolation=cv2.INTER_LANCZOS4)
                right_earring = cv2.resize(right_part, (earring_w, earring_h),
                                           interpolation=cv2.INTER_LANCZOS4)

                lx = int(left_ear[0]  - earring_w * 0.69)
                rx = int(right_ear[0] - earring_w * 0.10)
                ly = int(left_ear[1]  + earring_w * 0.30)
                ry = int(right_ear[1] + earring_w * 0.30)

                print("   Earring placement: LONG/DROP")

            elif earring_type in ["round", "short"]:
                # ── ROUND / SHORT / STUD ─────────────────────
                # ✅ FIX: Use actual half aspect ratio instead of
                # forcing square. Round stud images in our database
                # are often slightly rectangular, not perfect squares.
                # Forcing square was stretching them horizontally.
                earring_w = int(face_width * 0.18)
                # ✅ Respect the actual shape of the earring image
                earring_h = int(earring_w * half_aspect)

                # Safety: if half_aspect is very close to 1 (truly square),
                # this still works correctly — square stays square
                # If half_aspect is 1.2, the earring gets slightly taller
                # which matches its actual circular/oval shape

                left_earring  = cv2.resize(left_part,  (earring_w, earring_h),
                                           interpolation=cv2.INTER_LANCZOS4)
                right_earring = cv2.resize(right_part, (earring_w, earring_h),
                                           interpolation=cv2.INTER_LANCZOS4)

                lx = int(left_ear[0]  - earring_w * 0.75)
                rx = int(right_ear[0] - earring_w * 0.15)
                # ✅ Sit at earlobe level — slightly below ear center
                ly = int(left_ear[1]  + earring_h * 0.10)
                ry = int(right_ear[1] + earring_h * 0.10)

                print("   Earring placement: ROUND/SHORT")

            else:
                # ── FALLBACK — unknown type ───────────────────
                earring_w = int(face_width * 0.22)
                # ✅ Always use actual half aspect — never force square
                earring_h = int(earring_w * half_aspect)

                left_earring  = cv2.resize(left_part,  (earring_w, earring_h),
                                           interpolation=cv2.INTER_LANCZOS4)
                right_earring = cv2.resize(right_part, (earring_w, earring_h),
                                           interpolation=cv2.INTER_LANCZOS4)

                lx = int(left_ear[0]  - earring_w * 0.9)
                rx = int(right_ear[0] - earring_w * 0.1)

                # position by aspect ratio — if portrait hang down, else at lobe
                if half_aspect >= 1.5:
                    ly = int(left_ear[1]  + earring_w * 0.30)
                    ry = int(right_ear[1] + earring_w * 0.30)
                else:
                    ly = int(left_ear[1]  + earring_h * 0.10)
                    ry = int(right_ear[1] + earring_h * 0.10)

                print(f"   Earring placement: FALLBACK (aspect={half_aspect:.2f})")

            lx = max(0, lx)
            rx = max(0, rx)
            ly = max(0, ly)
            ry = max(0, ry)

            print(f"   Left earring:  x={lx}, y={ly} | {earring_w}x{earring_h}")
            print(f"   Right earring: x={rx}, y={ry} | {earring_w}x{earring_h}")

            self.overlay_image(face_img, left_earring,  lx, ly)
            self.overlay_image(face_img, right_earring, rx, ry)
            print("✔ Earrings overlaid")
        else:
            print("⚠ Skipping earrings — none selected")

        return face_img