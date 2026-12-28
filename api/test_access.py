import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient
import access
from main import app


class ApiPolicy(unittest.TestCase):
    def test_identity_claims(self):
        import time

        now = int(time.time())
        claims = dict(
            sub="test",
            aud="demo",
            iss="https://securetoken.google.com/demo",
            auth_time=now - 1,
            iat=now,
            exp=now + 300,
        )
        with patch("google.oauth2.id_token.verify_firebase_token", return_value=claims):
            self.assertEqual(access.verify("test", "demo"), "test")
            for field, value in [
                ("iss", "other"),
                ("exp", now - 1),
                ("aud", "other"),
                ("sub", ""),
            ]:
                with patch.dict(claims, {field: value}), self.assertRaises(ValueError):
                    access.verify("test", "demo")

    def test_window(self):
        quota = access.Quota(2)
        self.assertTrue(quota.accept("one", 1))
        self.assertTrue(quota.accept("one", 2))
        self.assertFalse(quota.accept("one", 60))
        self.assertTrue(quota.accept("two", 60))
        self.assertTrue(quota.accept("one", 61))

    def test_endpoint_limit(self):
        with patch.object(access, "quota", access.Quota(1)):
            client = TestClient(app)
            for expected in [200, 429]:
                self.assertEqual(
                    client.post("/analysis", json={"choices": ["saved"]}).status_code,
                    expected,
                )
            self.assertEqual(client.get("/health").status_code, 200)

    def test_required(self):
        client = TestClient(app)
        with (
            patch.object(access, "project", "example"),
            patch.object(access, "verify") as check,
        ):
            for route in ["/product", "/analysis", "/v1/insights", "/v1/prediction"]:
                self.assertEqual(client.post(route, json={}).status_code, 401)
            check.side_effect = ValueError()
            args = dict(
                json={"choices": ["saved"]},
                headers={"Authorization": "Bearer local-test"},
            )
            self.assertEqual(client.post("/analysis", **args).status_code, 401)
            check.side_effect = None
            check.return_value = "alice"
            self.assertEqual(client.post("/analysis", **args).status_code, 200)
            check.assert_called_with("local-test", "example")
