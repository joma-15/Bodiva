import copy
import json
import unittest
from email.message import Message
from io import BytesIO
from unittest.mock import patch
from urllib.error import HTTPError

from app.domain.nutrition import calculate_nutrition_estimate
from app.domain.profile import Profile
from app.domain.recommendation_validator import RecommendationValidationError, validate_recommendation
from app.infrastructure.groq_recommendation_generator import (
    GroqRecommendationGenerator,
    RecommendationServiceError,
    _RetryableResponseError,
)


def make_profile(**overrides):
    payload = {
        "biologicalSex": "female",
        "age": 32,
        "height": 165,
        "heightUnit": "cm",
        "weight": 62,
        "weightUnit": "kg",
        "activityLevel": "lightly-active",
        "goal": "build-muscle",
        "experienceLevel": "beginner",
        "workoutLocation": "home",
        "equipment": ["dumbbells"],
        "workoutDaysPerWeek": 3,
        "sessionDuration": "30–45 minutes",
        "healthDisclosure": "none-known",
        "dietaryPattern": "none",
    }
    payload.update(overrides)
    return Profile.from_dict(payload)


def valid_plan(profile):
    estimate = calculate_nutrition_estimate(profile)
    exercise = {
        "name": "Dumbbell squat to a comfortable depth",
        "primaryMuscles": ["quadriceps"],
        "secondaryMuscles": ["glutes"],
        "sets": "2",
        "reps": "8–10",
        "rest": "60 seconds",
        "difficulty": "beginner",
        "equipment": "dumbbells",
        "instructions": ["Stand tall with feet comfortable-width apart.", "Lower only through a pain-free range, then stand."],
        "techniqueGuidance": ["Keep the weight close and move slowly."],
        "commonMistakes": ["Forcing depth when it is uncomfortable."],
        "easierAlternative": "Bodyweight sit-to-stand to a stable chair if comfortable.",
        "harderAlternative": "Add a small amount of load only after good recovery.",
    }
    return {
        "headline": "A practical three-day starting plan",
        "summary": "This plan starts with manageable home sessions and leaves recovery between them.",
        "workoutPlan": {
            "frequency": "3 sessions per week",
            "progression": "Keep the same load until all sets feel controlled, recovery is good, and there is no pain.",
            "sessions": [
                {
                    "day": "Day 1",
                    "focus": "Full body basics",
                    "duration": "35 minutes",
                    "warmup": ["Walk gently for five minutes."],
                    "cooldown": ["Breathe and walk slowly for two minutes."],
                    "exercises": [exercise, {**exercise, "name": "Dumbbell floor press", "primaryMuscles": ["chest"]}],
                }
            ],
        },
        "nutritionPlan": {
            "dailyTargets": estimate.display_targets(),
            "calorieGuidance": "These are estimated starting targets, not a guarantee; review energy, hunger and recovery over time.",
            "proteinGuidance": "Spread protein-rich foods across regular meals in ways that suit your budget and preferences.",
            "habits": ["Add one fruit or vegetable to a meal you already eat."],
            "sampleDay": [
                {"meal": "Breakfast", "idea": "Egg and vegetable toast", "ingredients": [{"name": "Egg", "portion": "2"}], "estimatedCalories": "About 350 kcal", "protein": "About 20 g", "carbs": "About 30 g", "fats": "About 14 g", "preparation": "Cook the egg and serve with vegetables and toast.", "affordableAlternative": "Use tofu if preferred."},
                {"meal": "Lunch", "idea": "Chicken rice bowl", "ingredients": [{"name": "Chicken", "portion": "1 palm-sized serving"}], "estimatedCalories": "About 500 kcal", "protein": "About 30 g", "carbs": "About 55 g", "fats": "About 14 g", "preparation": "Combine cooked chicken, rice and vegetables.", "affordableAlternative": "Use beans or tofu if preferred."},
                {"meal": "Dinner", "idea": "Bean and vegetable soup", "ingredients": [{"name": "Beans", "portion": "1 cup"}], "estimatedCalories": "About 450 kcal", "protein": "About 22 g", "carbs": "About 60 g", "fats": "About 10 g", "preparation": "Simmer beans and vegetables until tender.", "affordableAlternative": "Use locally available beans."},
            ],
        },
        "recoveryTips": ["Keep one rest day between strength sessions when possible."],
        "safetyNote": "This is general fitness education, not medical advice. Stop a movement if it hurts.",
    }


class FakeResponse:
    def __init__(self, payload):
        self._body = json.dumps(payload).encode("utf-8")

    def read(self):
        return self._body

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False


class PlanSchemaTests(unittest.TestCase):
    def test_schema_is_strict_and_matches_profile_constraints(self):
        profile = make_profile(equipment=["dumbbells"], workoutDaysPerWeek=3)
        schema = GroqRecommendationGenerator._plan_json_schema(profile)

        self.assertFalse(schema["additionalProperties"])
        self.assertEqual(
            set(schema["required"]),
            {"headline", "summary", "workoutPlan", "nutritionPlan", "recoveryTips", "safetyNote"},
        )
        workout = schema["properties"]["workoutPlan"]
        self.assertEqual(workout["properties"]["progression"]["type"], "string")
        self.assertEqual(workout["properties"]["sessions"]["maxItems"], 3)
        session = workout["properties"]["sessions"]["items"]
        self.assertEqual(session["properties"]["duration"]["type"], "string")
        self.assertEqual(session["properties"]["exercises"]["minItems"], 2)
        self.assertEqual(session["properties"]["exercises"]["maxItems"], 10)
        exercise = session["properties"]["exercises"]["items"]
        self.assertEqual(exercise["properties"]["equipment"]["enum"], ["bodyweight", "dumbbells"])

        nutrition = schema["properties"]["nutritionPlan"]
        self.assertNotIn("dailyTargets", nutrition["properties"])
        self.assertEqual(nutrition["properties"]["sampleDay"]["minItems"], 3)
        self.assertEqual(nutrition["properties"]["sampleDay"]["maxItems"], 6)

    def test_schema_only_offers_bodyweight_when_no_equipment_is_known(self):
        for equipment in ([], ["no equipment"]):
            schema = GroqRecommendationGenerator._plan_json_schema(make_profile(equipment=equipment))
            values = schema["properties"]["workoutPlan"]["properties"]["sessions"]["items"]["properties"]["exercises"]["items"]["properties"]["equipment"]["enum"]
            self.assertEqual(values, ["bodyweight"])

    def test_schema_expands_full_gym_equipment(self):
        schema = GroqRecommendationGenerator._plan_json_schema(make_profile(equipment=["full gym equipment"]))
        equipment = schema["properties"]["workoutPlan"]["properties"]["sessions"]["items"]["properties"]["exercises"]["items"]["properties"]["equipment"]["enum"]
        for item in ("bodyweight", "dumbbells", "barbell", "bench", "cable machines", "treadmill"):
            self.assertIn(item, equipment)

    def test_schema_caps_sessions_for_heavier_weekly_availability(self):
        schema = GroqRecommendationGenerator._plan_json_schema(make_profile(workoutDaysPerWeek=7))
        sessions = schema["properties"]["workoutPlan"]["properties"]["sessions"]
        self.assertEqual(sessions["maxItems"], GroqRecommendationGenerator.MAX_SESSIONS)
        self.assertEqual(sessions["maxItems"], 5)

    def test_supported_models_use_strict_json_schema(self):
        profile = make_profile()
        generator = GroqRecommendationGenerator(api_key="test", model="openai/gpt-oss-20b")
        response_format = generator._response_format(profile)
        self.assertEqual(response_format["type"], "json_schema")
        self.assertTrue(response_format["strict"])
        self.assertEqual(response_format["name"], "bodiva_plan")
        self.assertIn("schema", response_format)

        fallback = GroqRecommendationGenerator(api_key="test", model="llama-3.3-70b-versatile")
        self.assertEqual(fallback._response_format(profile), {"type": "json_object"})


class NormalizationTests(unittest.TestCase):
    def test_normalizes_formatting_drift_and_still_validates(self):
        profile = make_profile()
        nutrition = calculate_nutrition_estimate(profile)
        plan = valid_plan(profile)
        plan["workoutPlan"]["progression"] = ["Start light.", "Add load only after good recovery."]
        plan["workoutPlan"]["sessions"][0]["duration"] = 35
        plan["workoutPlan"]["sessions"][0]["warmup"] = "Walk gently for five minutes."
        plan["workoutPlan"]["sessions"][0]["exercises"][0]["sets"] = 3
        plan["nutritionPlan"]["habits"] = "Drink water with meals."
        plan["nutritionPlan"]["sampleDay"][0]["protein"] = 20
        plan["recoveryTips"] = "Sleep seven to nine hours."
        plan["nutritionPlan"].pop("dailyTargets")

        normalized = GroqRecommendationGenerator._normalize_plan(plan)
        normalized = GroqRecommendationGenerator._apply_deterministic_targets(profile, normalized, nutrition)
        result = validate_recommendation(normalized, profile, nutrition)

        self.assertEqual(result["workoutPlan"]["progression"], "Start light. Add load only after good recovery.")
        self.assertEqual(result["workoutPlan"]["sessions"][0]["duration"], "35 minutes")
        self.assertEqual(result["workoutPlan"]["sessions"][0]["warmup"], ["Walk gently for five minutes."])
        self.assertEqual(result["workoutPlan"]["sessions"][0]["exercises"][0]["sets"], "3")
        self.assertEqual(result["nutritionPlan"]["habits"], ["Drink water with meals."])
        self.assertEqual(result["nutritionPlan"]["sampleDay"][0]["protein"], "20")
        self.assertEqual(result["recoveryTips"], ["Sleep seven to nine hours."])

    def test_does_not_fabricate_missing_content(self):
        profile = make_profile()
        nutrition = calculate_nutrition_estimate(profile)
        plan = valid_plan(profile)
        plan.pop("summary")
        normalized = GroqRecommendationGenerator._apply_deterministic_targets(
            profile, GroqRecommendationGenerator._normalize_plan(plan), nutrition
        )
        with self.assertRaises(RecommendationValidationError):
            validate_recommendation(normalized, profile, nutrition)

    def test_fills_missing_safety_note_and_pads_single_instruction(self):
        profile = make_profile()
        nutrition = calculate_nutrition_estimate(profile)
        plan = valid_plan(profile)
        plan.pop("safetyNote")
        exercise = plan["workoutPlan"]["sessions"][0]["exercises"][0]
        exercise["instructions"] = ["Stand tall and lower slowly."]
        exercise["commonMistakes"] = exercise["commonMistakes"] * 6

        normalized = GroqRecommendationGenerator._normalize_plan(plan, profile, nutrition)
        normalized = GroqRecommendationGenerator._apply_deterministic_targets(profile, normalized, nutrition)
        result = validate_recommendation(normalized, profile, nutrition)

        self.assertIn("not medical advice", result["safetyNote"])
        self.assertEqual(result["workoutPlan"]["sessions"][0]["exercises"][0]["instructions"], [
            "Stand tall and lower slowly.",
            "Move with control and stop if you feel pain.",
        ])
        self.assertEqual(len(result["workoutPlan"]["sessions"][0]["exercises"][0]["commonMistakes"]), 5)

    def test_fallback_safety_note_mentions_professional_for_review_profiles(self):
        profile = make_profile(pregnancyOrBreastfeeding=True)
        nutrition = calculate_nutrition_estimate(profile)
        self.assertTrue(nutrition.available)
        plan = valid_plan(profile)
        plan.pop("safetyNote")
        normalized = GroqRecommendationGenerator._normalize_plan(plan, profile, nutrition)
        normalized = GroqRecommendationGenerator._apply_deterministic_targets(profile, normalized, nutrition)
        result = validate_recommendation(normalized, profile, nutrition)
        self.assertIn("professional", result["safetyNote"].lower())
        self.assertNotEqual(result["nutritionPlan"]["dailyTargets"]["calories"], "Not calculated")

    def test_appends_professional_support_to_existing_note_for_review_profiles(self):
        profile = make_profile(pregnancyOrBreastfeeding=True)
        nutrition = calculate_nutrition_estimate(profile)
        self.assertTrue(nutrition.available)
        plan = valid_plan(profile)
        original_note = plan["safetyNote"]
        self.assertNotIn("professional", original_note.lower())

        normalized = GroqRecommendationGenerator._normalize_plan(plan, profile, nutrition)
        normalized = GroqRecommendationGenerator._apply_deterministic_targets(profile, normalized, nutrition)
        result = validate_recommendation(normalized, profile, nutrition)

        self.assertIn(original_note, result["safetyNote"])
        self.assertIn("professional", result["safetyNote"].lower())
        self.assertNotEqual(result["nutritionPlan"]["dailyTargets"]["calories"], "Not calculated")

    def test_appended_professional_note_respects_length_limit(self):
        profile = make_profile(pregnancyOrBreastfeeding=True)
        nutrition = calculate_nutrition_estimate(profile)
        plan = valid_plan(profile)
        plan["safetyNote"] = "General safety guidance. " * 50
        self.assertGreater(len(plan["safetyNote"]), GroqRecommendationGenerator.SAFETY_NOTE_MAX_LENGTH)

        normalized = GroqRecommendationGenerator._normalize_plan(plan, profile, nutrition)
        normalized = GroqRecommendationGenerator._apply_deterministic_targets(profile, normalized, nutrition)
        result = validate_recommendation(normalized, profile, nutrition)

        self.assertLessEqual(len(result["safetyNote"]), GroqRecommendationGenerator.SAFETY_NOTE_MAX_LENGTH)
        self.assertIn("professional", result["safetyNote"].lower())

    def test_keeps_generic_safety_note_when_nutrition_is_available(self):
        profile = make_profile()
        nutrition = calculate_nutrition_estimate(profile)
        plan = valid_plan(profile)
        original_note = plan["safetyNote"]

        normalized = GroqRecommendationGenerator._normalize_plan(plan, profile, nutrition)
        self.assertEqual(normalized["safetyNote"], original_note)

    def test_instruction_string_is_split_into_multiple_items(self):
        plan = valid_plan(make_profile())
        exercise = plan["workoutPlan"]["sessions"][0]["exercises"][0]
        exercise["instructions"] = "1. Stand tall with feet comfortable width. 2. Lower slowly and stand."
        normalized = GroqRecommendationGenerator._normalize_plan(plan)
        instructions = normalized["workoutPlan"]["sessions"][0]["exercises"][0]["instructions"]
        self.assertGreaterEqual(len(instructions), 2)
        self.assertTrue(all(isinstance(item, str) for item in instructions))


class RequestAndRetryTests(unittest.TestCase):
    def test_request_sends_strict_schema_and_reads_responses_output(self):
        profile = make_profile()
        nutrition = calculate_nutrition_estimate(profile)
        plan = valid_plan(profile)
        generator = GroqRecommendationGenerator(api_key="test-key", model="openai/gpt-oss-20b")
        captured = {}

        def fake_urlopen(request, timeout=None):
            captured["request"] = request
            captured["body"] = json.loads(request.data.decode("utf-8"))
            captured["timeout"] = timeout
            return FakeResponse({
                "status": "completed",
                "output": [{"type": "message", "content": [{"type": "output_text", "text": json.dumps(plan)}]}],
            })

        with patch("app.infrastructure.groq_recommendation_generator.urlopen", side_effect=fake_urlopen):
            result = generator._request_plan(profile, nutrition)

        self.assertEqual(result, plan)
        body = captured["body"]
        self.assertEqual(body["text"]["format"]["type"], "json_schema")
        self.assertTrue(body["text"]["format"]["strict"])
        self.assertEqual(body["reasoning"], {"effort": "low"})
        self.assertEqual(captured["request"].get_header("Authorization"), "Bearer test-key")
        self.assertEqual(captured["timeout"], 45)

    def test_429_reads_retry_after_header(self):
        profile = make_profile()
        nutrition = calculate_nutrition_estimate(profile)
        generator = GroqRecommendationGenerator(api_key="test", model="openai/gpt-oss-20b")
        headers = Message()
        headers["Retry-After"] = "7"
        error = HTTPError(
            "https://api.groq.com/openai/v1/responses",
            429,
            "Too Many Requests",
            headers,
            BytesIO(b'{"error":{"message":"Rate limit reached"}}'),
        )
        with patch("app.infrastructure.groq_recommendation_generator.urlopen", side_effect=error):
            with self.assertRaises(_RetryableResponseError) as caught:
                generator._request_plan(profile, nutrition)
        self.assertTrue(caught.exception.rate_limited)
        self.assertEqual(caught.exception.retry_after, 7.0)

    def test_429_reads_delay_from_error_message_when_header_is_missing(self):
        profile = make_profile()
        nutrition = calculate_nutrition_estimate(profile)
        generator = GroqRecommendationGenerator(api_key="test", model="openai/gpt-oss-20b")
        body = b'{"error":{"message":"Rate limit reached ... Please try again in 7.08s. Need more tokens?"}}'
        error = HTTPError("https://api.groq.com/openai/v1/responses", 429, "Too Many Requests", Message(), BytesIO(body))
        with patch("app.infrastructure.groq_recommendation_generator.urlopen", side_effect=error):
            with self.assertRaises(_RetryableResponseError) as caught:
                generator._request_plan(profile, nutrition)
        self.assertAlmostEqual(caught.exception.retry_after, 7.08, places=2)

    def test_parse_delay_handles_seconds_minutes_and_milliseconds(self):
        self.assertEqual(GroqRecommendationGenerator._parse_delay("7"), 7.0)
        self.assertAlmostEqual(GroqRecommendationGenerator._parse_delay("1m2.5s"), 62.5)
        self.assertAlmostEqual(GroqRecommendationGenerator._parse_delay("250ms"), 0.25)
        self.assertIsNone(GroqRecommendationGenerator._parse_delay("soon"))

    def test_generate_waits_for_rate_limit_then_retries(self):
        profile = make_profile()
        generator = GroqRecommendationGenerator(api_key="test", model="openai/gpt-oss-20b")
        plan = valid_plan(profile)
        side_effect = [
            _RetryableResponseError("rate limit", retry_after=0.5, rate_limited=True),
            plan,
        ]
        with patch.object(generator, "_request_plan", side_effect=side_effect) as request_plan:
            with patch("app.infrastructure.groq_recommendation_generator.time.sleep") as sleep:
                result = generator.generate(profile)
        self.assertEqual(result["headline"], plan["headline"])
        self.assertEqual(request_plan.call_count, 2)
        sleep.assert_called_once_with(0.75)

    def test_generate_reports_rate_limit_when_wait_is_too_long(self):
        profile = make_profile()
        generator = GroqRecommendationGenerator(api_key="test", model="openai/gpt-oss-20b")
        error = _RetryableResponseError("rate limit", retry_after=45.0, rate_limited=True)
        with patch.object(generator, "_request_plan", side_effect=error) as request_plan:
            with patch("app.infrastructure.groq_recommendation_generator.time.sleep") as sleep:
                with self.assertRaisesRegex(RecommendationServiceError, r"rate-limited right now.*45 seconds"):
                    generator.generate(profile)
        self.assertEqual(request_plan.call_count, 1)
        sleep.assert_not_called()

    def test_generate_reports_validation_failure_after_attempts(self):
        profile = make_profile()
        generator = GroqRecommendationGenerator(api_key="test", model="openai/gpt-oss-20b")
        bad_plan = valid_plan(profile)
        bad_plan.pop("headline")
        with patch.object(generator, "_request_plan", side_effect=lambda _profile, _nutrition: copy.deepcopy(bad_plan)) as request_plan:
            with patch("app.infrastructure.groq_recommendation_generator.time.sleep") as sleep:
                with self.assertRaisesRegex(RecommendationServiceError, "safety checks"):
                    generator.generate(profile)
        self.assertEqual(request_plan.call_count, generator.MAX_ATTEMPTS)
        self.assertEqual(sleep.call_count, generator.MAX_ATTEMPTS - 1)

    def test_validation_failure_followed_by_long_rate_limit_explains_both(self):
        profile = make_profile()
        generator = GroqRecommendationGenerator(api_key="test", model="openai/gpt-oss-20b")
        bad_plan = valid_plan(profile)
        bad_plan.pop("headline")
        side_effect = [
            copy.deepcopy(bad_plan),
            _RetryableResponseError("rate limit", retry_after=30.0, rate_limited=True),
        ]
        with patch.object(generator, "_request_plan", side_effect=side_effect) as request_plan:
            with patch("app.infrastructure.groq_recommendation_generator.time.sleep"):
                with self.assertRaisesRegex(RecommendationServiceError, r"safety checks.*rate-limited.*30 seconds"):
                    generator.generate(profile)
        self.assertEqual(request_plan.call_count, 2)

    def test_unparseable_429_still_reports_rate_limit_after_attempts(self):
        profile = make_profile()
        generator = GroqRecommendationGenerator(api_key="test", model="openai/gpt-oss-20b")
        error = _RetryableResponseError("rate limit", rate_limited=True)
        with patch.object(generator, "_request_plan", side_effect=error) as request_plan:
            with patch("app.infrastructure.groq_recommendation_generator.time.sleep"):
                with self.assertRaisesRegex(RecommendationServiceError, "rate-limited right now"):
                    generator.generate(profile)
        self.assertEqual(request_plan.call_count, generator.MAX_ATTEMPTS)

    def test_400_schema_failure_salvages_failed_generation(self):
        profile = make_profile()
        nutrition = calculate_nutrition_estimate(profile)
        generator = GroqRecommendationGenerator(api_key="test", model="openai/gpt-oss-20b")
        plan = valid_plan(profile)
        plan["workoutPlan"]["recoveryTips"] = ["Extra key the schema did not allow."]
        body = json.dumps({
            "error": {
                "message": "Generated JSON does not match the expected schema.",
                "type": "invalid_request_error",
                "code": "json_validate_failed",
                "failed_generation": json.dumps(plan),
            }
        }).encode("utf-8")
        error = HTTPError("https://api.groq.com/openai/v1/responses", 400, "Bad Request", Message(), BytesIO(body))
        with patch("app.infrastructure.groq_recommendation_generator.urlopen", side_effect=error):
            result = generator._request_plan(profile, nutrition)
        self.assertEqual(result, plan)

    def test_generate_salvages_near_complete_400_plan_without_retrying(self):
        profile = make_profile()
        generator = GroqRecommendationGenerator(api_key="test", model="openai/gpt-oss-20b")
        plan = valid_plan(profile)
        plan.pop("safetyNote")
        plan["workoutPlan"]["sessions"][0]["exercises"][0]["instructions"] = ["Stand tall and lower slowly."]
        plan["nutritionPlan"]["sampleDay"][0]["warmup"] = "N/A"
        body = json.dumps({
            "error": {
                "message": "Failed to generate JSON. Please adjust your prompt. See 'failed_generation' for more details.",
                "type": "invalid_request_error",
                "code": "json_validate_failed",
                "failed_generation": json.dumps(plan),
            }
        }).encode("utf-8")
        error = HTTPError("https://api.groq.com/openai/v1/responses", 400, "Bad Request", Message(), BytesIO(body))
        with patch("app.infrastructure.groq_recommendation_generator.urlopen", side_effect=error) as mocked_urlopen:
            with patch("app.infrastructure.groq_recommendation_generator.time.sleep") as sleep:
                result = generator.generate(profile)
        self.assertEqual(mocked_urlopen.call_count, 1)
        sleep.assert_not_called()
        self.assertEqual(result["headline"], plan["headline"])
        self.assertIn("not medical advice", result["safetyNote"])
        self.assertEqual(len(result["workoutPlan"]["sessions"][0]["exercises"][0]["instructions"]), 2)

    def test_generate_validation_failure_uses_professional_fallback_for_review_profiles(self):
        profile = make_profile(pregnancyOrBreastfeeding=True)
        generator = GroqRecommendationGenerator(api_key="test", model="openai/gpt-oss-20b")
        plan = valid_plan(profile)
        plan.pop("safetyNote")
        with patch.object(generator, "_request_plan", side_effect=lambda _profile, _nutrition: copy.deepcopy(plan)):
            result = generator.generate(profile)
        self.assertIn("professional", result["safetyNote"].lower())

    def test_generate_accepts_generic_note_without_retrying_for_review_profiles(self):
        profile = make_profile(pregnancyOrBreastfeeding=True)
        generator = GroqRecommendationGenerator(api_key="test", model="openai/gpt-oss-20b")
        plan = valid_plan(profile)
        self.assertNotIn("professional", plan["safetyNote"].lower())
        with patch.object(
            generator, "_request_plan", side_effect=lambda _profile, _nutrition: copy.deepcopy(plan)
        ) as request_plan:
            with patch("app.infrastructure.groq_recommendation_generator.time.sleep") as sleep:
                result = generator.generate(profile)
        self.assertEqual(request_plan.call_count, 1)
        sleep.assert_not_called()
        self.assertIn("professional", result["safetyNote"].lower())
        self.assertNotEqual(result["nutritionPlan"]["dailyTargets"]["calories"], "Not calculated")

    def test_400_without_parseable_failed_generation_remains_retryable(self):
        profile = make_profile()
        nutrition = calculate_nutrition_estimate(profile)
        generator = GroqRecommendationGenerator(api_key="test", model="openai/gpt-oss-20b")
        body = json.dumps({
            "error": {
                "message": "Failed to generate JSON.",
                "type": "invalid_request_error",
                "code": "json_validate_failed",
                "failed_generation": '{"headline": "truncated',
            }
        }).encode("utf-8")
        error = HTTPError("https://api.groq.com/openai/v1/responses", 400, "Bad Request", Message(), BytesIO(body))
        with patch("app.infrastructure.groq_recommendation_generator.urlopen", side_effect=error):
            with self.assertRaisesRegex(_RetryableResponseError, "HTTP 400"):
                generator._request_plan(profile, nutrition)

    def test_request_plan_rejects_incomplete_provider_response_for_retry(self):
        profile = make_profile()
        nutrition = calculate_nutrition_estimate(profile)
        generator = GroqRecommendationGenerator(api_key="test", model="openai/gpt-oss-20b")
        with patch(
            "app.infrastructure.groq_recommendation_generator.urlopen",
            return_value=FakeResponse({"status": "incomplete", "incomplete_details": {"reason": "max_output_tokens"}}),
        ):
            with self.assertRaisesRegex(_RetryableResponseError, "incomplete"):
                generator._request_plan(profile, nutrition)


if __name__ == "__main__":
    unittest.main()
