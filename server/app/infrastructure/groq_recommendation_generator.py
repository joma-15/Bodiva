import json
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from app.domain.profile import Profile
from app.domain.recommendation_generator import RecommendationGenerator


class RecommendationServiceError(RuntimeError):
    pass


class GroqRecommendationGenerator(RecommendationGenerator):
    """Groq Responses API adapter; provider code stays outside the use case."""

    def __init__(self, api_key: str, model: str):
        self._api_key = api_key
        self._model = model

    def generate(self, profile: Profile) -> dict:
        if not self._api_key:
            raise RecommendationServiceError("AI is not configured. Set GROQ_API_KEY on the server.")

        request_body = {
            "model": self._model,
            "input": [
                {"role": "system", "content": [{"type": "input_text", "text": self._system_prompt()}]},
                {"role": "user", "content": [{"type": "input_text", "text": json.dumps(profile.as_prompt_data())}]},
            ],
            "text": {"format": {"type": "json_object"}},
        }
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
                raise RecommendationServiceError("Groq rejected the API key. Check GROQ_API_KEY and restart the server.") from error
            raise RecommendationServiceError("Groq could not generate a plan. Please try again shortly.") from error
        except URLError as error:
            raise RecommendationServiceError("Could not reach Groq. Check the server connection and try again.") from error

        text = self._extract_output_text(body)
        if not text:
            raise RecommendationServiceError("Groq returned an empty response.")
        try:
            return json.loads(text)
        except json.JSONDecodeError as error:
            raise RecommendationServiceError("Groq returned an invalid plan. Please try again.") from error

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
