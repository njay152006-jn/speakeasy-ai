"""
Indian Sign Language (ISL) Landmark Classifier
---------------------------------------------
Uses MediaPipe 21-point 3D hand landmarks (1 hand = 21 landmarks, 2 hands = 42 landmarks)
to extract translation- and scale-invariant geometric features and classify
explicitly supported static ISL gestures and alphabet letters.

IMPORTANT SCOPE NOTE:
- Detecting hand landmarks alone is NOT full sign language understanding.
- This classifier explicitly supports 16 static ISL gestures/letters listed in SUPPORTED_ISL_SIGNS.
- Continuous dynamic ISL sentences require temporal sequence models trained on datasets
  such as AI4Bharat INCLUDE (https://zenodo.org/records/4010759) or ISLRTC resources
  (https://islrtc.nic.in/isl-dictionary/).
"""

from typing import Dict, List, Optional, Tuple
import math
import numpy as np


SUPPORTED_ISL_SIGNS: List[Dict] = [
    {"sign": "Hello / Namaste", "type": "word", "hands": 2, "description": "Both palms pressed together at chest/chin level (Namaste greeting)."},
    {"sign": "Help", "type": "word", "hands": 2, "description": "One closed fist resting on the open flat palm of the other hand."},
    {"sign": "Thank You", "type": "word", "hands": 1, "description": "Flat open hand (all 4 fingers extended together) moving forward from chin."},
    {"sign": "Yes", "type": "word", "hands": 1, "description": "Closed fist (all fingers curled) nodding."},
    {"sign": "No", "type": "word", "hands": 1, "description": "Index and middle fingers extended and brought together against thumb."},
    {"sign": "Water", "type": "word", "hands": 1, "description": "Index, middle, and ring fingers extended in 'W' shape near mouth/chin."},
    {"sign": "Stop", "type": "word", "hands": 1, "description": "Open flat palm held upright facing forward, fingers spread slightly."},
    {"sign": "I / Me", "type": "word", "hands": 1, "description": "Index finger extended pointing inward toward chest."},
    {"sign": "Good", "type": "word", "hands": 1, "description": "Thumb extended upward with other four fingers curled (thumbs-up)."},
    {"sign": "Call", "type": "word", "hands": 1, "description": "Thumb and pinky extended outward (phone gesture)."},
    {"sign": "C", "type": "alphabet", "hands": 1, "description": "Single-handed ISL letter C: fingers curved in a C arc."},
    {"sign": "L", "type": "alphabet", "hands": 1, "description": "Single-handed ISL letter L: index finger up and thumb out at 90 degrees."},
    {"sign": "O", "type": "alphabet", "hands": 1, "description": "Single-handed ISL letter O: fingertips touching thumb tip to form an O."},
    {"sign": "U", "type": "alphabet", "hands": 1, "description": "Single-handed ISL letter U: index and middle fingers extended together."},
    {"sign": "V", "type": "alphabet", "hands": 1, "description": "Single-handed ISL letter V: index and middle fingers extended and spread apart."},
    {"sign": "W", "type": "alphabet", "hands": 2, "description": "Two-handed ISL letter W: fingers of both hands interlocked/raised."},
]


def _dist(a: np.ndarray, b: np.ndarray) -> float:
    return float(np.linalg.norm(a - b))


def _angle(a: np.ndarray, b: np.ndarray, c: np.ndarray) -> float:
    ba = a - b
    bc = c - b
    norm_ba = np.linalg.norm(ba)
    norm_bc = np.linalg.norm(bc)
    if norm_ba < 1e-6 or norm_bc < 1e-6:
        return 0.0
    cos_val = np.clip(np.dot(ba, bc) / (norm_ba * norm_bc), -1.0, 1.0)
    return float(math.degrees(math.acos(cos_val)))


def extract_single_hand_features(landmarks: List[Dict[str, float]]) -> Dict[str, float]:
    pts = np.array([[lm["x"], lm["y"], lm.get("z", 0.0)] for lm in landmarks], dtype=np.float32)
    wrist = pts[0]
    palm_scale = max(_dist(wrist, pts[9]), 1e-4)

    # Normalized finger extension ratios (tip distance from wrist vs MCP distance from wrist)
    thumb_ext = _dist(pts[4], pts[17]) / palm_scale
    index_ext = _dist(pts[8], wrist) / max(_dist(pts[5], wrist), 1e-4)
    middle_ext = _dist(pts[12], wrist) / max(_dist(pts[9], wrist), 1e-4)
    ring_ext = _dist(pts[16], wrist) / max(_dist(pts[13], wrist), 1e-4)
    pinky_ext = _dist(pts[20], wrist) / max(_dist(pts[17], wrist), 1e-4)

    # Finger bend angles at PIP joints
    index_angle = _angle(pts[5], pts[6], pts[8])
    middle_angle = _angle(pts[9], pts[10], pts[12])
    ring_angle = _angle(pts[13], pts[14], pts[16])
    pinky_angle = _angle(pts[17], pts[18], pts[20])

    # Inter-finger & thumb-tip distances normalized by palm_scale
    thumb_index_dist = _dist(pts[4], pts[8]) / palm_scale
    thumb_middle_dist = _dist(pts[4], pts[12]) / palm_scale
    index_middle_spread = _dist(pts[8], pts[12]) / palm_scale
    middle_ring_spread = _dist(pts[12], pts[16]) / palm_scale

    # Thumb vertical direction (negative y is up in image coords)
    thumb_up = (pts[2][1] - pts[4][1]) / palm_scale

    return {
        "thumb_ext": thumb_ext,
        "index_ext": index_ext,
        "middle_ext": middle_ext,
        "ring_ext": ring_ext,
        "pinky_ext": pinky_ext,
        "index_angle": index_angle,
        "middle_angle": middle_angle,
        "ring_angle": ring_angle,
        "pinky_angle": pinky_angle,
        "thumb_index_dist": thumb_index_dist,
        "thumb_middle_dist": thumb_middle_dist,
        "index_middle_spread": index_middle_spread,
        "middle_ring_spread": middle_ring_spread,
        "thumb_up": thumb_up,
        "wrist_x": float(wrist[0]),
        "wrist_y": float(wrist[1]),
        "palm_scale": palm_scale,
    }


def _finger_states(f: Dict[str, float]) -> Tuple[bool, bool, bool, bool, bool]:
    thumb = f["thumb_ext"] > 1.05
    index = f["index_ext"] > 1.45 and f["index_angle"] > 135
    middle = f["middle_ext"] > 1.45 and f["middle_angle"] > 135
    ring = f["ring_ext"] > 1.45 and f["ring_angle"] > 135
    pinky = f["pinky_ext"] > 1.40 and f["pinky_angle"] > 130
    return thumb, index, middle, ring, pinky


def classify_isl_landmarks(hands: List[List[Dict[str, float]]]) -> Dict:
    if not hands or len(hands) == 0:
        return {"sign": "Not Recognized", "confidence": None, "hand_count": 0, "supported": False}

    for h in hands:
        if len(h) != 21:
            return {"sign": "Not Recognized", "confidence": None, "hand_count": len(hands), "supported": False}

    # Two-hand ISL signs
    if len(hands) == 2:
        f1 = extract_single_hand_features(hands[0])
        f2 = extract_single_hand_features(hands[1])
        s1 = _finger_states(f1)
        s2 = _finger_states(f2)
        wrist_dist = math.hypot(f1["wrist_x"] - f2["wrist_x"], f1["wrist_y"] - f2["wrist_y"])
        avg_scale = max((f1["palm_scale"] + f2["palm_scale"]) / 2.0, 1e-4)
        rel_wrist_dist = wrist_dist / avg_scale

        # Hello / Namaste: both hands open and close together
        if sum(s1[1:]) >= 3 and sum(s2[1:]) >= 3 and rel_wrist_dist < 2.2:
            conf = min(0.96, max(0.72, 0.95 - abs(rel_wrist_dist - 0.9) * 0.12))
            return {"sign": "Hello / Namaste", "confidence": round(conf, 2), "hand_count": 2, "supported": True}

        # Help: one closed fist + one open palm close together
        fist_1 = sum(s1[1:]) == 0
        fist_2 = sum(s2[1:]) == 0
        open_1 = sum(s1[1:]) >= 3
        open_2 = sum(s2[1:]) >= 3
        if ((fist_1 and open_2) or (fist_2 and open_1)) and rel_wrist_dist < 2.6:
            return {"sign": "Help", "confidence": 0.87, "hand_count": 2, "supported": True}

        # Two-handed ISL 'W'
        if sum(s1[1:]) >= 3 and sum(s2[1:]) >= 3 and rel_wrist_dist >= 2.2:
            return {"sign": "W", "confidence": 0.82, "hand_count": 2, "supported": True}

    # Single-hand ISL signs (use primary hand)
    f = extract_single_hand_features(hands[0])
    thumb, index, middle, ring, pinky = _finger_states(f)

    # O: fingertips close to thumb tip
    if f["thumb_index_dist"] < 0.42 and f["thumb_middle_dist"] < 0.55 and not pinky:
        conf = max(0.70, min(0.94, 0.96 - f["thumb_index_dist"] * 0.5))
        return {"sign": "O", "confidence": round(conf, 2), "hand_count": len(hands), "supported": True}

    # Good (Thumbs up)
    if thumb and not index and not middle and not ring and not pinky and f["thumb_up"] > 0.35:
        return {"sign": "Good", "confidence": 0.91, "hand_count": len(hands), "supported": True}

    # Call (Thumb + Pinky)
    if thumb and not index and not middle and not ring and pinky:
        return {"sign": "Call", "confidence": 0.89, "hand_count": len(hands), "supported": True}

    # L (Thumb + Index)
    if thumb and index and not middle and not ring and not pinky:
        return {"sign": "L", "confidence": 0.90, "hand_count": len(hands), "supported": True}

    # I / Me (Index only, thumb tucked)
    if not thumb and index and not middle and not ring and not pinky:
        return {"sign": "I / Me", "confidence": 0.88, "hand_count": len(hands), "supported": True}

    # V vs U vs No (Index + Middle)
    if index and middle and not ring and not pinky:
        if f["thumb_index_dist"] < 0.65:
            return {"sign": "No", "confidence": 0.81, "hand_count": len(hands), "supported": True}
        if f["index_middle_spread"] > 0.48:
            return {"sign": "V", "confidence": 0.90, "hand_count": len(hands), "supported": True}
        return {"sign": "U", "confidence": 0.86, "hand_count": len(hands), "supported": True}

    # Water (Index + Middle + Ring)
    if index and middle and ring and not pinky:
        return {"sign": "Water", "confidence": 0.86, "hand_count": len(hands), "supported": True}

    # Stop vs Thank You (All 4 fingers extended)
    if index and middle and ring and pinky:
        if f["index_middle_spread"] > 0.35:
            return {"sign": "Stop", "confidence": 0.88, "hand_count": len(hands), "supported": True}
        return {"sign": "Thank You", "confidence": 0.84, "hand_count": len(hands), "supported": True}

    # C (Curved fingers)
    if (
        1.10 < f["index_ext"] < 1.55
        and 1.10 < f["middle_ext"] < 1.55
        and 0.45 < f["thumb_index_dist"] < 1.15
    ):
        return {"sign": "C", "confidence": 0.79, "hand_count": len(hands), "supported": True}

    # Yes (Closed fist)
    if not index and not middle and not ring and not pinky and f["thumb_up"] <= 0.35:
        return {"sign": "Yes", "confidence": 0.85, "hand_count": len(hands), "supported": True}

    return {"sign": "Not Recognized", "confidence": None, "hand_count": len(hands), "supported": False}
