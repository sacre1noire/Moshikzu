import os
import unittest
from datetime import datetime, timedelta, timezone
from hashlib import sha256
from secrets import token_urlsafe
from unittest.mock import patch
from uuid import uuid4

import jwt
from fastapi.testclient import TestClient
from sqlalchemy import delete, select, update


TEST_DATABASE_URL = os.environ.get("TEST_DATABASE_URL", "")


@unittest.skipUnless(TEST_DATABASE_URL, "Set TEST_DATABASE_URL to a migrated test PostgreSQL database")
class AuthTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        environment = patch.dict(os.environ, {
            "DATABASE_URL": TEST_DATABASE_URL,
            "JWT_SECRET": token_urlsafe(48),
            "AUTH_COOKIE_SECURE": "true",
        })
        environment.start()
        cls.addClassCleanup(environment.stop)
        from app.api.routes.auth import REFRESH_COOKIE
        from app.core.config import settings
        from app.db.session import SessionLocal, engine
        from app.main import app

        if settings.database_url != TEST_DATABASE_URL:
            raise RuntimeError("Run the auth tests in a fresh Python process")
        cls.app = app
        cls.refresh_cookie = REFRESH_COOKIE
        cls.session_factory = SessionLocal
        cls.addClassCleanup(engine.dispose)

    def setUp(self):
        self.client = TestClient(self.app, base_url="https://testserver")
        self.addCleanup(self.client.close)
        self.test_emails = []
        self.addCleanup(self.delete_test_users)

    def delete_test_users(self):
        from app.models.connection import Connection
        from app.models.user import User

        with self.session_factory() as db:
            users = select(User.id).where(User.email.in_(self.test_emails))
            db.execute(delete(Connection).where(Connection.owner_id.in_(users)))
            db.execute(delete(User).where(User.email.in_(self.test_emails)))
            db.commit()

    def register(self):
        credentials = {"email": f"lab4-{uuid4().hex}@example.com", "password": "synthetic password 123"}
        self.test_emails.append(credentials["email"])
        response = self.client.post("/auth/register", json=credentials)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(set(response.json()), {"id", "email", "created_at"})
        self.assertEqual(response.json()["email"], credentials["email"])
        return credentials

    def login(self, credentials, client=None):
        client = client or self.client
        response = client.post("/auth/login", json=credentials)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(set(response.json()), {"access_token", "token_type", "expires_in"})
        return {"Authorization": f"Bearer {response.json()['access_token']}"}

    def test_registration_hashes_password_and_sanitizes_errors(self):
        from app.core.security import verify_password
        from app.models.user import User

        credentials = self.register()
        duplicate = self.client.post("/auth/register", json=credentials)
        self.assertEqual(duplicate.status_code, 409)

        invalid = self.client.post("/auth/register", json={"password": "short-test-secret"})
        self.assertEqual(invalid.status_code, 422)
        self.assertNotIn("short-test-secret", invalid.text)
        for error in invalid.json()["detail"]:
            self.assertEqual(set(error), {"loc", "msg", "type"})

        with self.session_factory() as db:
            user = db.scalar(select(User).where(User.email == credentials["email"]))
            self.assertTrue(user.password_hash.startswith("$argon2id$"))
            self.assertTrue(verify_password(credentials["password"], user.password_hash))

    def test_login_validates_credentials_and_access_token(self):
        from app.core.config import settings
        from app.core.security import JWT_ALGORITHM

        credentials = self.register()
        wrong_password = {**credentials, "password": "wrong password"}
        self.assertEqual(self.client.post("/auth/login", json=wrong_password).status_code, 401)
        foreign = self.client.post("/auth/login", json=credentials, headers={"Origin": "https://other.example.com"})
        self.assertEqual(foreign.status_code, 403)
        self.assertEqual(self.client.get("/auth/me").status_code, 401)
        headers = self.login(credentials)
        self.assertEqual(self.client.get("/auth/me", headers=headers).json()["email"], credentials["email"])

        token = headers["Authorization"].split()[1]
        claims = jwt.decode(token, options={"verify_signature": False})
        claims["exp"] = datetime.now(timezone.utc) - timedelta(seconds=1)
        expired = jwt.encode(claims, settings.jwt_secret.get_secret_value(), algorithm=JWT_ALGORITHM)
        self.assertEqual(self.client.get("/auth/me", headers={"Authorization": f"Bearer {expired}"}).status_code, 401)
        self.assertEqual(self.client.get("/auth/me", headers={"Authorization": "Bearer invalid"}).status_code, 401)

    def test_refresh_rejects_missing_invalid_and_expired_tokens(self):
        from app.models.auth_session import AuthSession

        self.assertEqual(self.client.post("/auth/refresh").status_code, 401)
        invalid = self.client.post("/auth/refresh", headers={"Cookie": f"{self.refresh_cookie}=invalid"})
        self.assertEqual(invalid.status_code, 401)

        credentials = self.register()
        previous_headers = self.login(credentials)
        cookie = next(iter(self.client.cookies.jar))
        self.assertEqual(cookie.name, self.refresh_cookie)
        self.assertTrue(cookie.secure)
        self.assertIn("HttpOnly", cookie._rest)
        self.assertEqual(cookie._rest.get("SameSite"), "strict")
        refreshed = self.client.post("/auth/refresh")
        self.assertEqual(refreshed.status_code, 200)
        headers = {"Authorization": f"Bearer {refreshed.json()['access_token']}"}
        self.assertNotEqual(headers, previous_headers)
        self.assertEqual(self.client.get("/auth/me", headers=headers).status_code, 200)

        with self.session_factory() as db:
            token_hash = sha256(cookie.value.encode()).hexdigest()
            session = db.scalar(select(AuthSession).where(AuthSession.refresh_token_hash == token_hash))
            self.assertIsNotNone(session)
            db.execute(
                update(AuthSession).where(AuthSession.id == session.id)
                .values(expires_at=datetime.now(timezone.utc) - timedelta(seconds=1))
            )
            db.commit()
        self.assertEqual(self.client.post("/auth/refresh").status_code, 401)

    def test_logout_revokes_the_current_session(self):
        credentials = self.register()
        headers = self.login(credentials)
        original_cookie = self.client.cookies.get(self.refresh_cookie)
        with TestClient(self.app, base_url="https://testserver") as other_browser:
            other_headers = self.login(credentials, other_browser)
            self.assertEqual(self.client.post("/auth/logout").status_code, 204)
            self.assertIsNone(self.client.cookies.get(self.refresh_cookie))
            replay = self.client.post("/auth/refresh", headers={"Cookie": f"{self.refresh_cookie}={original_cookie}"})
            self.assertEqual(replay.status_code, 401)
            self.assertEqual(self.client.get("/auth/me", headers=headers).status_code, 401)
            self.assertEqual(other_browser.get("/auth/me", headers=other_headers).status_code, 200)
            self.assertEqual(other_browser.post("/auth/refresh").status_code, 200)

    def test_only_owners_can_access_connections_and_nested_resources(self):
        first_user = self.register()
        second_user = self.register()
        self.assertEqual(self.client.get("/connections").status_code, 401)
        first_headers = self.login(first_user)
        second_headers = self.login(second_user)
        second_id = self.client.get("/auth/me", headers=second_headers).json()["id"]

        def send(method, path, headers, expected_status, body=None):
            response = self.client.request(method, path, headers=headers, json=body)
            self.assertEqual(response.status_code, expected_status, f"{method} {path}")
            return response.json() if response.content else None

        connection = send("POST", "/connections", first_headers, 201, {
            "name": "Test database", "host": "localhost", "port": 5432, "database": "demo",
            "username": "demo", "password": "demo", "owner_id": second_id,
        })
        self.assertNotIn("password", connection)
        self.assertEqual(send("GET", "/connections", first_headers, 200), [connection])
        self.assertEqual(send("GET", "/connections", second_headers, 200), [])
        connection_path = f"/connections/{connection['id']}"

        run = send("POST", f"{connection_path}/runs", first_headers, 201)
        run_path = f"/runs/{run['id']}"
        send("PATCH", run_path, first_headers, 200, {"status": "running"})
        finding_data = {"table_name": "orders", "severity": "low", "title": "Test", "description": "Test finding"}
        finding = send("POST", f"{run_path}/findings", first_headers, 201, finding_data)
        entry_data = {"query": "SELECT 1", "is_anomaly": False}
        entry = send("POST", f"{connection_path}/query-logs", first_headers, 201, entry_data)

        for path, patch_data in (
            (connection_path, {"name": "Unauthorized change"}),
            (run_path, {"status": "failed"}),
            (f"/findings/{finding['id']}", {"severity": "high"}),
            (f"/query-logs/{entry['id']}", {"is_anomaly": True}),
        ):
            with self.subTest(path=path):
                send("GET", path, {}, 401)
                send("GET", path, second_headers, 404)
                send("PATCH", path, second_headers, 404, patch_data)
                send("DELETE", path, second_headers, 404)
                send("GET", path, first_headers, 200)

        for path, data in (
            (f"{connection_path}/runs", None),
            (f"{run_path}/findings", finding_data),
            (f"{connection_path}/query-logs", entry_data),
        ):
            with self.subTest(path=path):
                send("GET", path, second_headers, 404)
                send("POST", path, second_headers, 404, data)

        self.assertEqual(send("PATCH", connection_path, first_headers, 200, {"name": "Renamed"})["name"], "Renamed")
        self.assertEqual(send("GET", f"{connection_path}/runs", first_headers, 200)[0]["id"], run["id"])
        self.assertEqual(send("GET", f"{run_path}/findings", first_headers, 200), [finding])
        self.assertEqual(send("GET", f"{connection_path}/query-logs", first_headers, 200), [entry])
        send("PATCH", f"/findings/{finding['id']}", first_headers, 200, {"severity": "medium"})
        send("PATCH", f"/query-logs/{entry['id']}", first_headers, 200, {"is_anomaly": True})
        send("DELETE", f"/findings/{finding['id']}", first_headers, 204)
        send("DELETE", f"/query-logs/{entry['id']}", first_headers, 204)
        send("DELETE", connection_path, first_headers, 204)
        send("GET", run_path, first_headers, 404)
