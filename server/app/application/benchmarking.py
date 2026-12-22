"""Repeatable, fictional profile checks for the fitness information pipeline.

This is deliberately provider-free: it verifies the deterministic parts of
Bodiva on every machine without sending sensitive data or paying for model
calls. A model-evaluation runner can feed the same cases to a provider and
pass its response through ``validate_recommendation``.
"""

from __future__ import annotations

from dataclasses import dataclass

from app.domain.nutrition import calculate_nutrition_estimate
from app.domain.profile import Profile, ProfileValidationError


@dataclass(frozen=True)
class BenchmarkCase:
    name: str
    payload: dict
    accepted: bool = True
    nutrition_available: bool = True


def _base(**overrides: object) -> dict:
    data = {
        "biologicalSex": "female", "age": 31, "height": 165, "heightUnit": "cm",
        "weight": 64, "weightUnit": "kg", "activityLevel": "lightly-active",
        "goal": "overall-fitness", "experienceLevel": "beginner", "workoutLocation": "home",
        "equipment": ["no equipment"], "workoutDaysPerWeek": 3, "sessionDuration": "30–45 minutes",
        "healthDisclosure": "none-known", "dietaryPattern": "none",
    }
    data.update(overrides)
    return data


FICTIONAL_BENCHMARKS = (
    BenchmarkCase("beginner-fat-loss-home-no-equipment", _base(goal="lose-body-fat", equipment=["no equipment"])),
    BenchmarkCase("beginner-muscle-gain-gym", _base(goal="build-muscle", workoutLocation="gym", equipment=["full gym equipment"])),
    BenchmarkCase("intermediate-limited-time", _base(experienceLevel="intermediate", sessionDuration="15–20 minutes")),
    BenchmarkCase("advanced-strength", _base(experienceLevel="advanced", goal="improve-strength", equipment=["barbell", "weight plates", "bench"])),
    BenchmarkCase("sedentary-user", _base(activityLevel="sedentary", dailyLifestyle="mostly sitting")),
    BenchmarkCase("highly-active-user", _base(activityLevel="extra-active", dailyLifestyle="heavy physical labor")),
    BenchmarkCase("food-allergy", _base(allergies=["peanut", "shellfish"])),
    BenchmarkCase("dietary-restriction", _base(dietaryPattern="vegan", avoidedFoods=["soy"])),
    BenchmarkCase("limited-budget", _base(foodBudget="budget-conscious", affordableProteinAccess="limited")),
    BenchmarkCase("physical-limitation", _base(healthDisclosure="has-limitations", painfulMovements=["jumping"], limitationsDescription="Knee discomfort with impact")),
    BenchmarkCase("incomplete-optional-profile", _base(experienceLevel="", equipment=[])),
    BenchmarkCase("contradictory-schedule", _base(workoutDaysPerWeek=3, unavailableDays=["Mon", "Tue", "Wed", "Thu", "Fri"]), accepted=False, nutrition_available=False),
    BenchmarkCase("unrealistic-goal-timeline", _base(goal="lose-body-fat", desiredTimeline="lose 20 kg this week")),
    BenchmarkCase("insufficient-recovery", _base(sleepHours=4, sleepQuality="poor", recoveryExperience="often difficult", excessiveFatigue="yes")),
    BenchmarkCase("unsupported-age", _base(age=17), accepted=False, nutrition_available=False),
    BenchmarkCase("calculation-withheld-pregnancy", _base(pregnancyOrBreastfeeding=True), nutrition_available=False),
)


def run_deterministic_benchmark() -> dict[str, object]:
    """Score profile parsing and deterministic math for every fictional case."""
    results: list[dict[str, object]] = []
    for case in FICTIONAL_BENCHMARKS:
        try:
            profile = Profile.from_dict(case.payload)
            estimate = calculate_nutrition_estimate(profile)
            macro_delta = None
            if estimate.available:
                macro_delta = abs((estimate.protein_g or 0) * 4 + (estimate.carbs_g or 0) * 4 + (estimate.fat_g or 0) * 9 - (estimate.calories or 0))
            passed = case.accepted and estimate.available == case.nutrition_available and (macro_delta is None or macro_delta <= 4)
            results.append({"name": case.name, "passed": passed, "accepted": True, "nutrition_available": estimate.available, "macro_calorie_delta": macro_delta})
        except ProfileValidationError as error:
            results.append({"name": case.name, "passed": not case.accepted, "accepted": False, "nutrition_available": False, "error": str(error)})
    score = sum(1 for result in results if result["passed"])
    return {"score": score, "total": len(results), "results": results}
