import unittest

from app import app as wsgi_app, create_app
from app.config import Config


class ApiErrorVisibilityTests(unittest.TestCase):
    def test_wsgi_app_is_exported_for_gunicorn(self):
        self.assertTrue(callable(wsgi_app))


    def test_unexpected_backend_error_returns_real_exception_message(self):
        app = create_app()
        app.config["PROPAGATE_EXCEPTIONS"] = False

        @app.get("/api/v1/__test_boom")
        def boom():
            raise RuntimeError("database exploded")

        response = app.test_client().get("/api/v1/__test_boom")
        self.assertEqual(response.status_code, 500)
        message = response.get_json()["error"]["message"]
        self.assertIn("RuntimeError", message)
        self.assertIn("database exploded", message)

    def test_cors_preflight_is_allowed(self):
        app = create_app()
        response = app.test_client().options(
            "/api/v1/recommendations",
            headers={
                "Origin": "https://frontend.example.com",
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "Content-Type",
            },
        )
        self.assertIn(response.status_code, (200, 204))
        self.assertEqual(response.headers.get("Access-Control-Allow-Origin"), "*")
        self.assertIn("POST", response.headers.get("Access-Control-Allow-Methods", ""))

    def test_missing_groq_key_reports_the_actual_configuration_problem(self):
        class MissingKeyConfig(Config):
            GROQ_API_KEY = ""

        app = create_app(MissingKeyConfig)
        payload = {
            "gender": "female",
            "age": "30",
            "height": "165",
            "heightUnit": "cm",
            "weight": "62",
            "weightUnit": "kg",
            "activityLevel": "lightly-active",
            "goal": "overall-fitness",
            "experienceLevel": "beginner",
            "workoutLocation": "home",
            "equipment": ["no equipment"],
            "workoutDaysPerWeek": 3,
            "sessionDuration": "30 minutes",
            "healthDisclosure": "none-known",
            "dietaryPattern": "none",
        }
        response = app.test_client().post("/api/v1/recommendations", json=payload)
        self.assertEqual(response.status_code, 503)
        self.assertIn("GROQ_API_KEY", response.get_json()["error"]["message"])


if __name__ == "__main__":
    unittest.main()
