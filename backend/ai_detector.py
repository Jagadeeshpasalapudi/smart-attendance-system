
import os
import cv2
import numpy as np
import onnxruntime as ort

MODEL_PATH = os.path.join(
    os.path.dirname(__file__),
    "models",
    "yolo11n.onnx"
)

_model = None


def get_model():
    global _model

    if _model is None:
        if not os.path.exists(MODEL_PATH):
            raise FileNotFoundError(
                f"Model file missing: {MODEL_PATH}"
            )

        _model = ort.InferenceSession(
            MODEL_PATH,
            providers=["CPUExecutionProvider"]
        )

    return _model


def detect_people(image_bytes: bytes):

    image_array = np.frombuffer(
        image_bytes,
        dtype=np.uint8
    )

    image = cv2.imdecode(
        image_array,
        cv2.IMREAD_COLOR
    )

    if image is None:
        raise ValueError("Invalid image")

    height, width = image.shape[:2]

    model = get_model()

    # Resize image to 640 x 640
    scale = min(640 / width, 640 / height)

    new_width = int(width * scale)
    new_height = int(height * scale)

    resized = cv2.resize(
        image,
        (new_width, new_height)
    )

    canvas = np.full(
        (640, 640, 3),
        114,
        dtype=np.uint8
    )

    pad_x = (640 - new_width) // 2
    pad_y = (640 - new_height) // 2

    canvas[
        pad_y:pad_y + new_height,
        pad_x:pad_x + new_width
    ] = resized

    rgb = cv2.cvtColor(
        canvas,
        cv2.COLOR_BGR2RGB
    )

    tensor = rgb.astype(np.float32) / 255.0
    tensor = tensor.transpose(2, 0, 1)[None]

    input_name = model.get_inputs()[0].name

    output = model.run(
        None,
        {input_name: tensor}
    )[0]

    predictions = np.squeeze(output)

    if predictions.ndim != 2:
        raise ValueError("Unexpected ONNX output shape")

    if predictions.shape[0] < predictions.shape[1]:
        predictions = predictions.T

    boxes = []
    scores = []

    for prediction in predictions:

        class_scores = prediction[4:]

        if len(class_scores) == 0:
            continue

        class_id = int(np.argmax(class_scores))
        confidence = float(class_scores[class_id])

        # COCO class 0 represents person
        if class_id != 0 or confidence < 0.35:
            continue

        cx, cy, bw, bh = prediction[:4]

        x1 = (cx - bw / 2 - pad_x) / scale
        y1 = (cy - bh / 2 - pad_y) / scale
        x2 = (cx + bw / 2 - pad_x) / scale
        y2 = (cy + bh / 2 - pad_y) / scale

        x1 = max(0, min(width, x1))
        y1 = max(0, min(height, y1))
        x2 = max(0, min(width, x2))
        y2 = max(0, min(height, y2))

        if x2 <= x1 or y2 <= y1:
            continue

        boxes.append([
            float(x1),
            float(y1),
            float(x2 - x1),
            float(y2 - y1)
        ])

        scores.append(confidence)

    indices = cv2.dnn.NMSBoxes(
        boxes,
        scores,
        0.35,
        0.45
    )

    detections = []

    if len(indices) > 0:
        for index in np.array(indices).flatten():

            x, y, w, h = boxes[int(index)]

            detections.append({
                "box": [
                    round(x, 2),
                    round(y, 2),
                    round(x + w, 2),
                    round(y + h, 2)
                ],
                "confidence": round(
                    scores[int(index)], 3
                )
            })

    return {
        "detected_count": len(detections),
        "detections": detections
    }
