"""Focused regression tests for authentication and admin authorization."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.auth import hash_password, verify_password, create_access_token, decode_access_token
from app.schemas import UserRegister, UserLogin, UserProfileUpdate, AdminRoleUpdate


def test_password_hashing_and_token_roundtrip():
    encoded = hash_password("StrongTestPassword!23")
    assert encoded != "StrongTestPassword!23"
    assert verify_password("StrongTestPassword!23", encoded)
    assert not verify_password("wrong-password", encoded)
    token = create_access_token(42, "admin", "admin")
    payload = decode_access_token(token)
    assert payload["sub"] == "42"
    assert payload["role"] == "admin"


def test_public_registration_does_not_accept_role():
    payload = UserRegister(full_name="Test User", email="test@example.com", password="abc123")
    assert not hasattr(payload, "role")


def test_profile_update_does_not_expose_role_field():
    payload = UserProfileUpdate(full_name="Updated Name")
    assert "role" not in payload.dict()


def test_admin_role_update_validates_allowed_roles():
    assert AdminRoleUpdate(role="ADMIN").role == "admin"
    try:
        AdminRoleUpdate(role="superuser")
        assert False, "invalid role should fail validation"
    except ValueError:
        pass


def test_login_role_portal_validation():
    assert UserLogin(email="a@example.com", password="x", expected_role="admin").expected_role == "admin"
    try:
        UserLogin(email="a@example.com", password="x", expected_role="root")
        assert False, "invalid expected role should fail validation"
    except ValueError:
        pass
