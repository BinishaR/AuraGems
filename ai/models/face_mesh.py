import cv2
import mediapipe as mp


class FaceMeshDetector:

    def __init__(self):
        self.mp_face_mesh = mp.solutions.face_mesh
        self.face_mesh = self.mp_face_mesh.FaceMesh(
            static_image_mode=True,
            max_num_faces=1,
            refine_landmarks=True
        )

    def get_landmarks(self, image_path):

        image = cv2.imread(image_path)
        rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)

        results = self.face_mesh.process(rgb)

        if not results.multi_face_landmarks:
            return None, image

        landmarks = results.multi_face_landmarks[0].landmark

        h, w, _ = image.shape

        points = []

        for lm in landmarks:
            x, y = int(lm.x * w), int(lm.y * h)
            points.append((x, y))

        return points, image