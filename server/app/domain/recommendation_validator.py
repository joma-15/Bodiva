"""Validation firewall between model output and the Bodiva client."""

from __future__ import annotations

import json
import re
from typing import Any

from app.domain.nutrition import NutritionEstimate
from app.domain.profile import Profile


class RecommendationValidationError(ValueError):
    """The model returned a malformed, incompatible, or unsafe plan."""


_ALWAYS_AVAILABLE_EQUIPMENT = {"bodyweight", "none", "floor", "no equipment", "mat"}
_EQUIPMENT_ALIASES = {
    "adjustable dumbbells": "dumbbells",
    "dumbbell": "dumbbells",
    "resistance band": "resistance bands",
    "band": "resistance bands",
    "pull up bar": "pull-up bar",
    "cables": "cable machines",
    "bike": "stationary bicycle",
    "full gym": "full gym equipment",
}


def _text(value: Any, path: str, *, minimum: int = 1, maximum: int = 1500) -> str:
    if not isinstance(value, str):
        raise RecommendationValidationError(f"{path} must be a string.")
    cleaned = value.strip()
    if not minimum <= len(cleaned) <= maximum:
        raise RecommendationValidationError(f"{path} has an invalid length.")
    return cleaned


def _text_list(value: Any, path: str, *, min_items: int = 1, max_items: int = 12) -> list[str]:
    if not isinstance(value, list) or not min_items <= len(value) <= max_items:
        raise RecommendationValidationError(f"{path} must contain {min_items}-{max_items} items.")
    return [_text(item, f"{path}[{index}]", maximum=500) for index, item in enumerate(value)]


def _canonical_equipment(value: str) -> str:
    compact = re.sub(r"\s+", " ", value.lower().replace("_", " ").strip())
    return _EQUIPMENT_ALIASES.get(compact, compact)


def available_equipment(profile: Profile) -> set[str]:
    """Canonical equipment the plan is allowed to use for this profile."""
    selected = {_canonical_equipment(item) for item in profile.equipment}
    if "full gym equipment" in selected:
        selected |= {"dumbbells", "barbell", "weight plates", "bench", "pull-up bar", "cable machines", "treadmill", "stationary bicycle"}
    return selected


def _numbers_from_text(value: str) -> list[float]:
    return [float(match) for match in re.findall(r"\d+(?:\.\d+)?", value.replace(",", ""))]


def _validate_duration(value: str, path: str) -> None:
    values = _numbers_from_text(value)
    if not values or not 5 <= values[0] <= 180:
        raise RecommendationValidationError(f"{path} must state a realistic 5-180 minute duration.")


def _validate_exercise(exercise: Any, path: str, profile: Profile) -> None:
    if not isinstance(exercise, dict):
        raise RecommendationValidationError(f"{path} must be an object.")
    for key in ("name", "sets", "reps", "rest", "difficulty", "easierAlternative", "harderAlternative"):
        _text(exercise.get(key), f"{path}.{key}", maximum=300)
    _text_list(exercise.get("primaryMuscles"), f"{path}.primaryMuscles", max_items=5)
    secondary = exercise.get("secondaryMuscles", [])
    if secondary:
        _text_list(secondary, f"{path}.secondaryMuscles", min_items=1, max_items=5)
    _text_list(exercise.get("instructions"), f"{path}.instructions", min_items=2, max_items=8)
    _text_list(exercise.get("techniqueGuidance"), f"{path}.techniqueGuidance", min_items=1, max_items=5)
    _text_list(exercise.get("commonMistakes"), f"{path}.commonMistakes", min_items=1, max_items=5)

    equipment = exercise.get("equipment")
    equipment_values = _text_list(equipment, f"{path}.equipment", min_items=1, max_items=4) if isinstance(equipment, list) else [_text(equipment, f"{path}.equipment", maximum=100)]
    available = available_equipment(profile)
    for item in equipment_values:
        canonical = _canonical_equipment(item)
        if canonical in _ALWAYS_AVAILABLE_EQUIPMENT:
            continue
        if canonical not in available:
            raise RecommendationValidationError(f"{path} uses unavailable equipment: {item}.")

    # Disclosed painful movements and explicit professional restrictions are
    # hard stop words. This is intentionally conservative rather than trying
    # to diagnose or infer medical restrictions from free text.
    rendered = " ".join(str(exercise.get(key, "")) for key in ("name", "instructions", "easierAlternative", "harderAlternative")).lower()
    prohibited = list(profile.painful_movements)
    restriction_text = profile.professional_restrictions.lower()
    prohibited.extend(re.findall(r"(?:avoid|no)\s+([a-z][a-z -]{2,40})", restriction_text))
    for movement in prohibited:
        normalized = movement.lower().strip()
        if len(normalized) >= 3 and normalized in rendered:
            raise RecommendationValidationError(f"{path} conflicts with a disclosed painful or restricted movement.")


def _validate_meal(meal: Any, path: str) -> None:
    if not isinstance(meal, dict):
        raise RecommendationValidationError(f"{path} must be an object.")
    for key in ("meal", "idea", "estimatedCalories", "protein", "carbs", "fats", "preparation", "affordableAlternative"):
        _text(meal.get(key), f"{path}.{key}", maximum=800)
    ingredients = meal.get("ingredients")
    if not isinstance(ingredients, list) or not 1 <= len(ingredients) <= 12:
        raise RecommendationValidationError(f"{path}.ingredients must contain 1-12 ingredients.")
    for index, ingredient in enumerate(ingredients):
        if not isinstance(ingredient, dict):
            raise RecommendationValidationError(f"{path}.ingredients[{index}] must be an object.")
        _text(ingredient.get("name"), f"{path}.ingredients[{index}].name", maximum=120)
        _text(ingredient.get("portion"), f"{path}.ingredients[{index}].portion", maximum=120)


def _contains_allergen(meals: list[dict[str, Any]], allergies: tuple[str, ...]) -> bool:
    if not allergies:
        return False
    rendered = json.dumps(meals, ensure_ascii=False).lower()
    return any(allergen.lower().strip() in rendered for allergen in allergies if len(allergen.strip()) >= 3)


def validate_recommendation(plan: Any, profile: Profile, nutrition: NutritionEstimate) -> dict[str, Any]:
    """Validate a complete AI plan before it crosses the API boundary.

    The validator favours safe rejection and a controlled retry over guessing
    how to repair an unsafe model response.
    """
    if not isinstance(plan, dict):
        raise RecommendationValidationError("Plan must be a JSON object.")
    for key in ("headline", "summary", "workoutPlan", "nutritionPlan", "recoveryTips", "safetyNote"):
        if key not in plan:
            raise RecommendationValidationError(f"Plan is missing {key}.")
    _text(plan["headline"], "headline", maximum=160)
    _text(plan["summary"], "summary", maximum=800)
    _text(plan["safetyNote"], "safetyNote", minimum=1, maximum=1000)
    _text_list(plan["recoveryTips"], "recoveryTips", min_items=1, max_items=8)

    workout = plan["workoutPlan"]
    if not isinstance(workout, dict):
        raise RecommendationValidationError("workoutPlan must be an object.")
    _text(workout.get("frequency"), "workoutPlan.frequency", maximum=100)
    _text(workout.get("progression"), "workoutPlan.progression", maximum=800)
    sessions = workout.get("sessions")
    if not isinstance(sessions, list) or not sessions:
        raise RecommendationValidationError("workoutPlan.sessions must contain at least one session.")
    maximum_sessions = profile.workout_days_per_week or 3
    if len(sessions) > maximum_sessions:
        raise RecommendationValidationError("Plan exceeds the user's available weekly workout days.")
    for session_index, session in enumerate(sessions):
        path = f"workoutPlan.sessions[{session_index}]"
        if not isinstance(session, dict):
            raise RecommendationValidationError(f"{path} must be an object.")
        _text(session.get("day"), f"{path}.day", maximum=80)
        _text(session.get("focus"), f"{path}.focus", maximum=160)
        duration = _text(session.get("duration"), f"{path}.duration", maximum=80)
        _validate_duration(duration, f"{path}.duration")
        _text_list(session.get("warmup"), f"{path}.warmup", min_items=1, max_items=5)
        _text_list(session.get("cooldown"), f"{path}.cooldown", min_items=1, max_items=5)
        exercises = session.get("exercises")
        if not isinstance(exercises, list) or not 2 <= len(exercises) <= 10:
            raise RecommendationValidationError(f"{path}.exercises must contain 2-10 exercises.")
        for exercise_index, exercise in enumerate(exercises):
            _validate_exercise(exercise, f"{path}.exercises[{exercise_index}]", profile)

    nutrition_plan = plan["nutritionPlan"]
    if not isinstance(nutrition_plan, dict):
        raise RecommendationValidationError("nutritionPlan must be an object.")
    expected_targets = nutrition.display_targets()
    if nutrition_plan.get("dailyTargets") != expected_targets:
        raise RecommendationValidationError("nutritionPlan.dailyTargets does not match deterministic backend targets.")
    if "calculation" in nutrition_plan and nutrition_plan["calculation"] != nutrition.calculation_details():
        raise RecommendationValidationError("nutritionPlan.calculation does not match deterministic backend targets.")
    _text(nutrition_plan.get("calorieGuidance"), "nutritionPlan.calorieGuidance", maximum=800)
    _text(nutrition_plan.get("proteinGuidance"), "nutritionPlan.proteinGuidance", maximum=800)
    _text_list(nutrition_plan.get("habits"), "nutritionPlan.habits", min_items=1, max_items=8)
    meals = nutrition_plan.get("sampleDay")
    if not isinstance(meals, list) or not 3 <= len(meals) <= 6:
        raise RecommendationValidationError("nutritionPlan.sampleDay must contain 3-6 meals.")
    for index, meal in enumerate(meals):
        _validate_meal(meal, f"nutritionPlan.sampleDay[{index}]")
    if _contains_allergen(meals, profile.allergies):
        raise RecommendationValidationError("Plan contains a declared food allergy.")

    # When an adult estimate is deliberately unavailable, the plan must make
    # its limitation visible rather than disguising it as a normal target.
    if not nutrition.available and "professional" not in plan["safetyNote"].lower():
        raise RecommendationValidationError("Unavailable nutrition estimates require a professional-support safety note.")
    return plan
