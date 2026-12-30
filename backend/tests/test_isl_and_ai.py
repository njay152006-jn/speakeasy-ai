import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.services.isl_classifier import classify_isl_landmarks, SUPPORTED_ISL_SIGNS
from app.services.ai_assistant import run_ai_task
from app.auth import hash_password, verify_password, create_access_token, decode_access_token


def make_hand(extended_fingers):
    """Generate synthetic 21 MediaPipe hand landmarks for unit testing."""
    # Wrist at (0.5, 0.8), middle MCP at (0.5, 0.5) => palm_scale = 0.3
    pts = [{"x": 0.5, "y": 0.8, "z": 0.0} for _ in range(21)]
    pts[0] = {"x": 0.5, "y": 0.8, "z": 0.0}
    pts[1] = {"x": 0.44, "y": 0.72, "z": 0.0}
    pts[2] = {"x": 0.40, "y": 0.65, "z": 0.0}
    pts[3] = {"x": 0.37, "y": 0.60, "z": 0.0}
    pts[4] = {"x": 0.28, "y": 0.50, "z": 0.0} if "thumb" in extended_fingers else {"x": 0.48, "y": 0.62, "z": 0.0}

    finger_bases = {
        "index": (5, 6, 7, 8, 0.43),
        "middle": (9, 10, 11, 12, 0.50),
        "ring": (13, 14, 15, 16, 0.57),
        "pinky": (17, 18, 19, 20, 0.63),
    }
    for name, (mcp, pip, dip, tip, x) in finger_bases.items():
        pts[mcp] = {"x": x, "y": 0.50, "z": 0.0}
        if name in extended_fingers:
            pts[pip] = {"x": x, "y": 0.36, "z": 0.0}
            pts[dip] = {"x": x, "y": 0.25, "z": 0.0}
            pts[tip] = {"x": x, "y": 0.15, "z": 0.0}
        else:
            pts[pip] = {"x": x, "y": 0.52, "z": 0.0}
            pts[dip] = {"x": x, "y": 0.60, "z": 0.0}
            pts[tip] = {"x": x, "y": 0.66, "z": 0.0}
    return pts


def run_tests():
    # 1. Password hashing & JWT verification
    pw_hash = hash_password("TestPass@123")
    assert verify_password("TestPass@123", pw_hash)
    assert not verify_password("WrongPass", pw_hash)
    tok = create_access_token(1, "demo", "user")
    decoded = decode_access_token(tok)
    assert decoded and decoded["sub"] == "1" and decoded["role"] == "user"
    print("PASS: Auth hashing & JWT")

    # 2. ISL Classifier tests
    assert len(SUPPORTED_ISL_SIGNS) == 16
    res_good = classify_isl_landmarks([make_hand(["thumb"])])
    assert res_good["sign"] == "Good" and res_good["confidence"] >= 0.85, res_good
    res_yes = classify_isl_landmarks([make_hand([])])
    assert res_yes["sign"] == "O", res_yes
    res_l = classify_isl_landmarks([make_hand(["thumb", "index"])])
    assert res_l["sign"] == "L", res_l
    res_water = classify_isl_landmarks([make_hand(["index", "middle", "ring"])])
    assert res_water["sign"] == "Water", res_water
    res_empty = classify_isl_landmarks([])
    assert res_empty["sign"] == "Not Recognized" and res_empty["confidence"] is None
    print("PASS: ISL Landmark Classifier (16 supported signs)")

    # 3. AI Fallback test
    ai_res = asyncio.run(run_ai_task(task="keywords_to_sentence", keywords="Hungry + Food"))
    assert ai_res["mode"] == "rule_based_fallback"
    assert "hungry" in ai_res["result"].lower()
    print("PASS: AI Assistant Rule-Based Fallback")


if __name__ == "__main__":
    run_tests()
