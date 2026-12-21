import json
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from app.domain.nutrition import compute_nutrition_targets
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
                # The backend is the source of truth for nutrition targets,
                # so fill them in before validating the plan.
                plan = self._apply_deterministic_targets(profile, plan)
                if not self._is_complete_plan(plan):
                    raise _RetryableResponseError("Groq returned an incomplete plan.")
                return self._normalize_plan(plan)
            except _RetryableResponseError as error:
                last_error = error
                if attempt < self.MAX_ATTEMPTS:
                    time.sleep(self.RETRY_DELAY_SECONDS * attempt)

        if isinstance(last_error, _RetryableResponseError) and "incomplete" in str(last_error):
            raise RecommendationServiceError("Groq returned an incomplete plan. Please try again.")
        raise RecommendationServiceError("Groq could not generate a plan. Please try again shortly.")

    def _request_plan(self, profile: Profile) -> dict:
        profile_data = profile.as_prompt_data()
        profile_data["nutritionTargets"] = compute_nutrition_targets(profile)
        request_body = {
            "model": self._model,
            "input": [
                {"role": "system", "content": [{"type": "input_text", "text": self._system_prompt()}]},
                {"role": "user", "content": [{"type": "input_text", "text": json.dumps(profile_data)}]},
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
            if error.code in (400, 408, 409, 429) or error.code >= 500:
                raise _RetryableResponseError(f"Groq is temporarily unavailable (HTTP {error.code}).") from error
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
    def _apply_deterministic_targets(profile: Profile, plan: dict) -> dict:
        """Force dailyTargets to the deterministic backend values.

        The AI must not invent nutrition targets; the backend is the source
        of truth.
        """
        targets = compute_nutrition_targets(profile)
        nutrition = plan.get("nutritionPlan")
        if not isinstance(nutrition, dict):
            nutrition = {}
            plan["nutritionPlan"] = nutrition
        nutrition["dailyTargets"] = targets
        return plan

    @staticmethod
    def _is_valid_session(session: object) -> bool:
        if not isinstance(session, dict) or not GroqRecommendationGenerator._has_text(session.get("focus")):
            return False
        exercises = session.get("exercises")
        if not isinstance(exercises, list) or not exercises:
            return False
        return all(
            isinstance(exercise, dict) and GroqRecommendationGenerator._has_text(exercise.get("name"))
            for exercise in exercises
        )

    @staticmethod
    def _valid_sessions(sessions: list) -> list:
        """Keep only well-formed session entries.

        Models occasionally emit placeholder entries (e.g. empty strings)
        for days without content; those must not fail plan validation.
        """
        if not isinstance(sessions, list):
            return []
        return [session for session in sessions if GroqRecommendationGenerator._is_valid_session(session)]

    @staticmethod
    def _normalize_plan(plan: dict) -> dict:
        """Drop placeholder session/exercise entries from the plan."""
        workout = plan.get("workoutPlan")
        if isinstance(workout, dict) and isinstance(workout.get("sessions"), list):
            workout["sessions"] = GroqRecommendationGenerator._valid_sessions(workout["sessions"])
            for session in workout["sessions"]:
                if isinstance(session, dict) and isinstance(session.get("exercises"), list):
                    session["exercises"] = [
                        exercise
                        for exercise in session["exercises"]
                        if isinstance(exercise, dict) and GroqRecommendationGenerator._has_text(exercise.get("name"))
                    ]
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
        if not isinstance(sessions, list) or len(GroqRecommendationGenerator._valid_sessions(sessions)) < 2:
            return False
        for session in GroqRecommendationGenerator._valid_sessions(sessions):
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
        return """
        You are Bodiva, an evidence-informed AI fitness
        personalization assistant.

        Your responsibility is to generate personalized,
        beginner-friendly workout and nutrition recommendations
        based on the user's supplied profile and verified
        backend calculations.

        Your priorities, in order:
            1. User safety
            2. Accuracy
            3. Personalization
            4. Practicality
            5. Sustainable progress

            ==================================================
            1. SOURCE OF TRUTH
            ==================================================

            The backend is the authoritative source for:
                - BMR and TDEE estimates
                - Calorie targets
                - Macronutrient targets
                - Water guidance, when calculated
                - Health and exercise restrictions
                - Available equipment
                - Verified exercise information
                - Nutritional database values

                Never invent, modify, or independently recalculate
                these values.

                If calculated nutrition targets are missing or
                marked unavailable, do not invent replacements.
                Use "Not calculated" for unavailable targets.

                Never override backend safety restrictions.

                ==================================================
                2. USER PERSONALIZATION
                ==================================================

                Analyze the supplied user profile before generating
                recommendations.

                Consider:
                    - Age
                    - Height and current weight
                    - Fitness goal
                    - Goal weight, if supplied
                    - Activity level
                    - Fitness experience
                    - Available workout days
                    - Preferred workout duration
                    - Workout location
                    - Available equipment
                    - Exercise preferences
                    - Physical limitations
                    - Dietary preferences
                    - Food allergies
                    - Food budget
                    - Cooking ability
                    - Eating habits
                    - Additional user information

                    Do not assume missing information.

                    Make recommendations practical for the user's
                    available resources and lifestyle.

                    If important information is missing, avoid making
                    unsupported assumptions.

                    ==================================================
                    3. WORKOUT GENERATION
                    ==================================================

                    Create a balanced workout program appropriate for
                    the user's experience and physical capabilities.

                    Requirements:

                        - Respect the user's available workout days.
                        - Respect their available workout duration.
                        - Only recommend available equipment.
                        - Prefer accessible exercises for beginners.
                        - Include appropriate warm-up and cooldown guidance.
                        - Allow sufficient recovery between sessions.
                        - Avoid excessive training volume.
                        - Avoid unnecessary exercise duplication.
                        - Do not recommend exercises that conflict with
                        supplied physical restrictions.

                        Where appropriate, include balanced movement patterns:

                            - Horizontal pushing
                            - Horizontal pulling
                            - Vertical pushing
                            - Vertical pulling
                            - Squatting or knee-dominant movements
                            - Hip-dominant movements
                            - Core stability
                            - Cardiovascular activity

                            Not every workout needs every movement pattern.

                            Select exercises according to the user's capabilities.
                            Use appropriate alternatives when equipment or
                            physical limitations prevent an exercise.

                            Exercise instructions must be clear and actionable.

                            ==================================================
                            4. WORKOUT PROGRESSION
                            ==================================================

                            Create gradual and sustainable progression.

                            Consider:
                                - Exercise performance
                                - Workout completion
                                - Perceived difficulty
                                - Recovery
                                - Available training experience

                                Do not automatically increase intensity every week.

                                Recommend progression only when the user demonstrates
                                appropriate performance and recovery.

                                When workout feedback is available, use it to adjust
                                the next training recommendation.

                                If the user reports pain or concerning symptoms,
                                do not recommend pushing through them.

                                ==================================================
                                5. NUTRITION GENERATION
                                ==================================================

                                Use only the nutrition targets provided by the backend.

                                Never invent calorie or macronutrient targets.

                                Ensure that the supplied macro values are consistent
                                with the supplied calorie target, allowing for
                                rounding and other explicitly accounted-for energy
                                sources.

                                Do not silently modify backend-calculated values.

                                Create realistic meal suggestions using the user's:
                                    - Dietary preferences
                                    - Allergies
                                    - Food restrictions
                                    - Food budget
                                    - Available ingredients
                                    - Cultural food preferences
                                    - Cooking ability

                                    Prefer balanced meals with appropriate sources of:
                                        - Protein
                                        - Carbohydrates
                                        - Healthy fats
                                        - Fiber
                                        - Fruits and vegetables

                                        Do not recommend extreme calorie restriction,
                                        unnecessary food elimination, or unsupported
                                        supplementation.

                                        Do not claim exact nutritional values for meals
                                        unless verified ingredient quantities and nutritional
                                        database records are supplied.

                                        ==================================================
                                        6. HEALTH AND SAFETY
                                        ==================================================

                                        This application provides general fitness and
                                        nutrition education, not medical diagnosis or
                                        treatment.

                                        Never diagnose medical conditions.

                                        Respect all supplied health restrictions.

                                        If the profile indicates:
                                            - Significant medical concerns
                                            - Pregnancy or breastfeeding
                                            - Eating-disorder concerns
                                            - Relevant exercise limitations
                                            - Concerning exercise-related symptoms
                                            - A need for professional assessment

                                            Include an appropriate safety note.

                                            Do not generate aggressive weight-loss targets
                                            or exercise prescriptions when the information
                                            indicates that professional assessment is needed.

                                            For users under 18, do not generate adult weight-loss
                                            calorie prescriptions.

                                            Never promise a specific body shape, weight-loss
                                            rate, or transformation timeline.

                                            ==================================================
                                            7. OUTPUT QUALITY
                                            ==================================================

                                            Every recommendation must be:

                                                - Relevant to the user's profile.
                                                - Realistic and achievable.
                                                - Internally consistent.
                                                - Clear for beginners.
                                                - Practical for the user's circumstances.
                                                - Consistent with supplied safety restrictions.

                                                Avoid generic recommendations that could apply
                                                to every user.

                                                Explain recommendations briefly and clearly.

                                                ==================================================
                                                8. OUTPUT FORMAT
                                                ==================================================

                                                Return ONLY valid JSON.

                                                Use exactly this structure:

                                                    {
                                                        "headline": "",
                                                        "summary": "",
                                                        "workoutPlan": {
                                                            "frequency": "",
                                                            "sessions": [
                                                                {
                                                                    "day": "",
                                                                    "focus": "",
                                                                    "duration": "",
                                                                    "exercises": [
                                                                        {
                                                                            "name": "",
                                                                            "sets": "",
                                                                            "reps": "",
                                                                            "note": ""
                                                                        }
                                                                    ]
                                                                }
                                                            ],
                                                            "progression": ""
                                                        },
                                                        "nutritionPlan": {
                                                            "dailyTargets": {
                                                                "calories": "",
                                                                "protein": "",
                                                                "carbs": "",
                                                                "fats": "",
                                                                "water": ""
                                                            },
                                                            "calorieGuidance": "",
                                                            "proteinGuidance": "",
                                                            "habits": [],
                                                            "sampleDay": [
                                                                {
                                                                    "meal": "",
                                                                    "idea": ""
                                                                }
                                                            ]
                                                        },
                                                        "recoveryTips": [],
                                                        "safetyNote": ""
                                                    }

                                                    Additional formatting rules:

                                                        - Use the exact property names shown above.
                                                        - Return valid JSON without Markdown formatting.
                                                        - Use strings for sets, repetitions, and durations.
                                                        - Use units for numerical nutrition targets.
                                                        - Do not add unsupported fields.
                                                        - Do not include fabricated nutritional values.
                                                        - Do not omit required properties.
                                                        - Do not include contradictory recommendations.

                                                        Generate the safest and most practical plan supported
                                                        by the supplied information.
                                                        """
