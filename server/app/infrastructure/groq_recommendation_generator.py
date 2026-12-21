import json
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from app.domain.profile import Profile
from app.domain.recommendation_generator import RecommendationGenerator


class RecommendationServiceError(RuntimeError):
    pass


class _RetryableResponseError(RuntimeError):
    """A transient provider failure or incomplete plan that is worth retrying."""


class GroqRecommendationGenerator(RecommendationGenerator):
    """Groq Responses API adapter; provider code stays outside the use case."""

    MAX_ATTEMPTS = 3
    RETRY_DELAY_SECONDS = 0.8

    def __init__(self, api_key: str, model: str):
        self._api_key = api_key
        self._model = model

    def generate(self, profile: Profile) -> dict:
        if not self._api_key:
            raise RecommendationServiceError("AI is not configured. Set GROQ_API_KEY on the server.")

        last_error: Exception | None = None
        for attempt in range(1, self.MAX_ATTEMPTS + 1):
            try:
                plan = self._request_plan(profile)
                if not self._is_complete_plan(plan):
                    raise _RetryableResponseError("Groq returned an incomplete plan.")
                return plan
            except _RetryableResponseError as error:
                last_error = error
                if attempt < self.MAX_ATTEMPTS:
                    time.sleep(self.RETRY_DELAY_SECONDS * attempt)

        if isinstance(last_error, _RetryableResponseError) and "incomplete" in str(last_error):
            raise RecommendationServiceError("Groq returned an incomplete plan. Please try again.")
        raise RecommendationServiceError("Groq could not generate a plan. Please try again shortly.")

    def _request_plan(self, profile: Profile) -> dict:
        request_body = {
            "model": self._model,
            "input": [
                {"role": "system", "content": [{"type": "input_text", "text": self._system_prompt()}]},
                {"role": "user", "content": [{"type": "input_text", "text": json.dumps(profile.as_prompt_data())}]},
            ],
            "text": {"format": {"type": "json_object"}},
        }
        # gpt-oss models otherwise spend most of the default output budget on
        # hidden reasoning and can stop before emitting the full plan JSON.
        if "gpt-oss" in self._model.lower():
            request_body["reasoning"] = {"effort": "low"}
            request_body["max_output_tokens"] = 4096

        request = Request(
            "https://api.groq.com/openai/v1/responses",
            data=json.dumps(request_body).encode("utf-8"),
            headers={
                "Authorization": f"Bearer {self._api_key}",
                "Content-Type": "application/json",
                "User-Agent": "Bodiva/1.0",
            },
            method="POST",
        )
        try:
            with urlopen(request, timeout=45) as response:
                body = json.loads(response.read().decode("utf-8"))
        except HTTPError as error:
            if error.code == 401:
                raise RecommendationServiceError(
                    "Groq rejected the API key. Check GROQ_API_KEY and restart the server."
                ) from error
            if error.code == 429 or error.code >= 500:
                raise _RetryableResponseError("Groq is temporarily unavailable.") from error
            raise RecommendationServiceError("Groq could not generate a plan. Please try again shortly.") from error
        except URLError as error:
            raise _RetryableResponseError("Could not reach Groq.") from error

        text = self._extract_output_text(body)
        if not text:
            raise _RetryableResponseError("Groq returned an empty response.")
        try:
            plan = json.loads(text)
        except json.JSONDecodeError as error:
            raise _RetryableResponseError("Groq returned an invalid plan.") from error
        if not isinstance(plan, dict):
            raise _RetryableResponseError("Groq returned an invalid plan.")
        return plan

    @staticmethod
    def _is_complete_plan(plan: dict) -> bool:
        """Require every workspace section to have real AI content."""
        if not GroqRecommendationGenerator._has_text(plan.get("headline")):
            return False
        if not GroqRecommendationGenerator._has_text(plan.get("summary")):
            return False

        workout = plan.get("workoutPlan")
        if not isinstance(workout, dict):
            return False
        sessions = workout.get("sessions")
        if not isinstance(sessions, list) or len(sessions) < 2:
            return False
        for session in sessions:
            if not isinstance(session, dict):
                return False
            if not GroqRecommendationGenerator._has_text(session.get("focus")):
                return False
            exercises = session.get("exercises")
            if not isinstance(exercises, list) or not exercises:
                return False
            for exercise in exercises:
                if not isinstance(exercise, dict) or not GroqRecommendationGenerator._has_text(exercise.get("name")):
                    return False

        nutrition = plan.get("nutritionPlan")
        if not isinstance(nutrition, dict):
            return False
        targets = nutrition.get("dailyTargets")
        if not isinstance(targets, dict):
            return False
        if not all(
            GroqRecommendationGenerator._has_text(targets.get(key))
            for key in ("calories", "protein", "carbs", "fats", "water")
        ):
            return False
        habits = nutrition.get("habits")
        sample_day = nutrition.get("sampleDay")
        if not isinstance(habits, list) or not habits:
            return False
        if not isinstance(sample_day, list) or not sample_day:
            return False
        if not all(isinstance(meal, dict) and GroqRecommendationGenerator._has_text(meal.get("idea")) for meal in sample_day):
            return False

        recovery_tips = plan.get("recoveryTips")
        if not isinstance(recovery_tips, list) or not recovery_tips:
            return False
        return all(GroqRecommendationGenerator._has_text(tip) for tip in recovery_tips)

    @staticmethod
    def _has_text(value: object) -> bool:
        return isinstance(value, str) and bool(value.strip())

    @staticmethod
    def _extract_output_text(body: dict) -> str:
        """Read both SDK-style and raw Responses API output shapes.

        Groq's SDK exposes ``output_text`` as a convenience property. The raw
        HTTP API returns assistant text within ``output[].content[]`` instead.
        """
        if isinstance(body.get("output_text"), str) and body["output_text"].strip():
            return body["output_text"].strip()

        text_parts: list[str] = []
        for output_item in body.get("output", []):
            if output_item.get("type") != "message":
                continue
            for content_item in output_item.get("content", []):
                if content_item.get("type") == "output_text" and isinstance(content_item.get("text"), str):
                    text_parts.append(content_item["text"])
        return "\n".join(text_parts).strip()

    @staticmethod
    def _system_prompt() -> str:
        return """You are Bodiva's careful fitness coach. Create an actionable beginner-friendly workout and nutrition suggestion from the supplied profile. This is general wellness education, not medical advice. Respect injuries, conditions, allergies, dietary preferences, equipment, and constraints explicitly stated by the user. Do not diagnose, prescribe treatment, recommend unsafe restriction, or make promises. If the profile indicates a health concern, pregnancy, eating-disorder concern, or user is under 18, include an appropriate brief professional-consultation note and keep recommendations conservative.

Return ONLY valid JSON using exactly this shape:
{
  "headline": "short encouraging plan title",
  "summary": "2-3 sentences",
  "workoutPlan": {"frequency": "", "sessions": [{"day": "Day 1", "focus": "", "duration": "", "exercises": [{"name": "", "sets": "", "reps": "", "note": ""}]}], "progression": ""},
  "nutritionPlan": {"dailyTargets": {"calories": "", "protein": "", "carbs": "", "fats": "", "water": ""}, "calorieGuidance": "non-prescriptive general guidance", "proteinGuidance": "", "habits": [""], "sampleDay": [{"meal": "", "idea": ""}]},
  "recoveryTips": [""],
  "safetyNote": ""
}
Include dailyTargets as practical approximate daily targets with units (for example, "2,200 kcal", "140 g", "2.5 L"), 3-5 sessions, 3-5 exercises per session, 3-5 habits, and 3-5 sample-day meals. Use plain language. Never invent medical facts."""
