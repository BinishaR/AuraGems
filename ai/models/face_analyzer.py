# models/face_analyzer.py
import cv2
from models.face_mesh import FaceMeshDetector


class FaceAnalyzer:

    def __init__(self):
        self.detector = FaceMeshDetector()

    def get_face_shape(self, image_path):

        points, image = self.detector.get_landmarks(image_path)

        if points is None:
            return None

        # key points
        left_cheek = points[234]
        right_cheek = points[454]
        chin = points[152]
        forehead = points[10]

        # distances
        face_width = abs(right_cheek[0] - left_cheek[0])
        face_height = abs(chin[1] - forehead[1])

        ratio = face_height / face_width

        # simple classification
        if ratio > 1.5:
            return "oval"
        elif ratio > 1.2:
            return "round"
        else:
            return "square"