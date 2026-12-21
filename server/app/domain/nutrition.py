"""Deterministic nutrition calculations for Bodiva.

These helpers implement standard, documented equations. They are the single
source of truth for calories, protein, carbohydrates, fat, and water targets.
The AI never invents these values; it only echoes them.
"""

from app.domain.profile import Profile

# Mifflin-St Jeor BMR (kcal/day). Height is required in centimeters,
# weight in kilograms.
ACTIVITY_MULTIPLIERS = {
    "sedentary": 1.2,
    "lightly-active": 1.375,
    "moderately-active": 1.55,
    "very-active": 1.725,
    "extra-active": 1.9,
}

# Goal adjustment factors applied to TDEE.
GOAL_FACTORS = {
    "weight-loss": 0.85,
    "lean-fit": 1.0,
    "muscle-gain": 1.1,
    "athletic": 1.0,
    "build-bulk": 1.1,
}

# Macronutrient split (fractions of total calories).
PROTEIN_FRACTION = 0.3
CARBS_FRACTION = 0.4
FAT_FRACTION = 0.3

# Hydration guideline: 35 ml per kg of body weight.
WATER_ML_PER_KG = 35.0


class NutritionCalculationError(ValueError):
    """Raised when profile inputs cannot produce a valid calculation."""


def _to_kg(weight: float, unit: str) -> float:
    if unit == "kg":
        return weight
    if unit == "lbs":
        return weight * 0.45359237
    raise NutritionCalculationError(f"Unsupported weight unit: {unit}")


def _to_cm(height: float, unit: str) -> float:
    if unit == "cm":
        return height
    if unit == "ft":
        return height * 30.48
    raise NutritionCalculationError(f"Unsupported height unit: {unit}")


def calculate_bmr(profile: Profile) -> float:
    """Mifflin-St Jeor BMR in kcal/day."""
    if profile.gender not in ("male", "female"):
        raise NutritionCalculationError("BMR requires a known gender (male/female).")
    weight_kg = _to_kg(profile.weight, profile.weight_unit)
    height_cm = _to_cm(profile.height, profile.height_unit)
    base = 10 * weight_kg + 6.25 * height_cm - 5 * profile.age
    return base + (5 if profile.gender == "male" else -161)


def calculate_tdee(profile: Profile) -> float:
    """Total daily energy expenditure in kcal/day."""
    if profile.activity_level not in ACTIVITY_MULTIPLIERS:
        raise NutritionCalculationError(f"Unsupported activity level: {profile.activity_level}")
    return calculate_bmr(profile) * ACTIVITY_MULTIPLIERS[profile.activity_level]


def calculate_daily_targets(profile: Profile) -> dict[str, str]:
    """Return deterministic daily targets for calories, macros, and water."""
    if profile.goal not in GOAL_FACTORS:
        raise NutritionCalculationError(f"Unsupported goal: {profile.goal}")
    tdee = calculate_tdee(profile)
    calories = round(tdee * GOAL_FACTORS[profile.goal])

    protein_g = round((calories * PROTEIN_FRACTION) / 4)
    carbs_g = round((calories * CARBS_FRACTION) / 4)
    fat_g = round((calories * FAT_FRACTION) / 9)

    weight_kg = _to_kg(profile.weight, profile.weight_unit)
    water_l = round(weight_kg * WATER_ML_PER_KG / 1000.0, 1)

    return {
        "calories": f"{calories:,} kcal",
        "protein": f"{protein_g} g",
        "carbs": f"{carbs_g} g",
        "fats": f"{fat_g} g",
        "water": f"{water_l:.1f} L",
    }


def compute_nutrition_targets(profile: Profile) -> dict[str, str]:
    """Convenience wrapper for the AI layer."""
    return calculate_daily_targets(profile)
