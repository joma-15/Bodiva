"""Deterministic nutrition estimates used by Bodiva.

The calculations deliberately produce a conservative *starting estimate*, not
medical nutrition therapy. Mifflin-St Jeor is used only for adults for whom
the sex-specific equation is applicable; the AI only receives the resulting
values and cannot alter them.
"""

from __future__ import annotations

from dataclasses import dataclass

from app.domain.profile import Profile


# Standard activity factors describe normal daily activity. Planned exercise is
# not added again, preventing accidental double-counting.
ACTIVITY_MULTIPLIERS = {
    "sedentary": 1.2,
    "lightly-active": 1.375,
    "moderately-active": 1.55,
    "very-active": 1.725,
    "extra-active": 1.9,
}

FAT_LOSS_GOALS = {"lose-body-fat", "get-lean-defined", "weight-loss", "lean-fit"}
MUSCLE_GAIN_GOALS = {"build-muscle", "muscle-gain", "build-bulk"}
HIGHER_PROTEIN_GOALS = FAT_LOSS_GOALS | MUSCLE_GAIN_GOALS | {"improve-strength", "athletic-performance"}


class NutritionCalculationError(ValueError):
    """A deterministic adult estimate cannot safely be produced."""


@dataclass(frozen=True)
class NutritionEstimate:
    """Numeric nutrition estimates plus display-safe, labelled targets."""

    available: bool
    reason: str | None = None
    method: str = "Mifflin-St Jeor"
    bmr: int | None = None
    tdee: int | None = None
    calories: int | None = None
    protein_g: int | None = None
    carbs_g: int | None = None
    fat_g: int | None = None
    water_ml: int | None = None
    water_l: float | None = None
    activity_multiplier: float | None = None

    def calculation_details(self) -> dict[str, object]:
        """Expose the exact deterministic inputs/outputs behind the targets."""
        if not self.available:
            return {"available": False, "reason": self.reason}
        macro_calories = (
            (self.protein_g or 0) * 4
            + (self.carbs_g or 0) * 4
            + (self.fat_g or 0) * 9
        )
        return {
            "available": True,
            "method": self.method,
            "activityMultiplier": self.activity_multiplier,
            "bmrKcal": self.bmr,
            "tdeeKcal": self.tdee,
            "goalAdjustmentKcal": (self.calories or 0) - (self.tdee or 0),
            "caloriesKcal": self.calories,
            "proteinG": self.protein_g,
            "carbsG": self.carbs_g,
            "fatsG": self.fat_g,
            "macroCalories": macro_calories,
            "waterMl": self.water_ml,
            "waterL": self.water_l,
        }

    def as_prompt_data(self) -> dict[str, object]:
        if not self.available:
            return {
                "available": False,
                "reason": self.reason,
                "display": self.display_targets(),
                "instruction": "Do not invent calorie or macro targets. Give only general, non-restrictive nutrition guidance and recommend appropriate professional support.",
            }
        return {
            "available": True,
            "method": (
                f"{self.method} BMR × usual daily activity factor; conservative goal adjustment; "
                "macros allocated deterministically; water baseline 35 ml/kg"
            ),
            "activity_multiplier": self.activity_multiplier,
            "bmr_kcal": self.bmr,
            "tdee_kcal": self.tdee,
            "calories_kcal": self.calories,
            "protein_g": self.protein_g,
            "carbs_g": self.carbs_g,
            "fat_g": self.fat_g,
            "hydration_baseline_l": self.water_l,
            "hydration_baseline_ml": self.water_ml,
            "calculation": self.calculation_details(),
            "display": self.display_targets(),
            "uncertainty": "All values are formula-based starting estimates. Monitor energy, hunger, recovery and trend data; adjust with a qualified professional when needed.",
        }

    def display_targets(self) -> dict[str, str]:
        if not self.available:
            unavailable = "Not calculated"
            return {"calories": unavailable, "protein": unavailable, "carbs": unavailable, "fats": unavailable, "water": unavailable}
        return {
            "calories": f"{self.calories:,} kcal",
            "protein": f"{self.protein_g} g",
            "carbs": f"{self.carbs_g} g",
            "fats": f"{self.fat_g} g",
            "water": f"{self.water_l:.2f} L",
        }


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


def calculation_unavailable_reason(profile: Profile) -> str | None:
    # Automatic adult estimates are now produced for every validated profile.
    # When biological sex is not disclosed, calculate_bmr uses the sex-neutral
    # midpoint constant (or Katch-McArdle when a body-fat estimate exists)
    # rather than refusing to return numbers.
    if profile.gender not in {"male", "female", "other"}:
        return "A metabolic estimate needs a supported biological-sex value."
    return None


# Average of the joined male (+5) and female (−161) Mifflin-St Jeor constants.
# This keeps an undisclosed-sex estimate deterministic and centered rather than
# guessing one sex or withholding the whole nutrition plan.
NEUTRAL_MIFFLIN_CONSTANT = (5 + (-161)) / 2
MIN_AUTOMATIC_CALORIES = 1200


def _bmr_method(profile: Profile) -> str:
    if profile.gender in {"male", "female"}:
        return "Mifflin-St Jeor"
    if profile.body_fat_percent is not None:
        return "Katch-McArdle (body-fat based, sex-neutral)"
    return "Mifflin-St Jeor (sex-neutral midpoint)"


def calculate_bmr(profile: Profile) -> float:
    """Adult BMR in kcal/day for every validated profile."""
    reason = calculation_unavailable_reason(profile)
    if reason:
        raise NutritionCalculationError(reason)
    weight_kg = _to_kg(profile.weight, profile.weight_unit)
    if profile.gender == "other" and profile.body_fat_percent is not None:
        lean_mass_kg = weight_kg * (1 - profile.body_fat_percent / 100)
        return max(0.0, 370 + 21.6 * lean_mass_kg)
    height_cm = _to_cm(profile.height, profile.height_unit)
    base = 10 * weight_kg + 6.25 * height_cm - 5 * profile.age
    if profile.gender == "male":
        constant = 5.0
    elif profile.gender == "female":
        constant = -161.0
    else:
        constant = NEUTRAL_MIFFLIN_CONSTANT
    return max(0.0, base + constant)


def calculate_tdee(profile: Profile) -> float:
    """Total daily energy expenditure using usual activity only."""
    if profile.activity_level not in ACTIVITY_MULTIPLIERS:
        raise NutritionCalculationError(f"Unsupported activity level: {profile.activity_level}")
    return calculate_bmr(profile) * ACTIVITY_MULTIPLIERS[profile.activity_level]


def _calorie_target(profile: Profile, bmr: float, tdee: float) -> int:
    """Use bounded, sustainable adjustments rather than aggressive factors."""
    # Pregnancy, breastfeeding and eating-related concerns get a neutral
    # maintenance-level estimate instead of a deficit, while still receiving
    # numeric targets and a professional-support safety note.
    if profile.pregnancy_or_breastfeeding or profile.eating_disorder_concern:
        return max(MIN_AUTOMATIC_CALORIES, round(tdee))
    if profile.goal in FAT_LOSS_GOALS:
        deficit = min(500.0, tdee * 0.15)
        # A floor prevents a generic formula from creating a steep target.
        return max(MIN_AUTOMATIC_CALORIES, round(max(tdee - deficit, bmr * 1.1)))
    if profile.goal in MUSCLE_GAIN_GOALS:
        return max(MIN_AUTOMATIC_CALORIES, round(tdee + min(300.0, tdee * 0.05)))
    return max(MIN_AUTOMATIC_CALORIES, round(tdee))


def _macro_targets(profile: Profile, calories: int, weight_kg: float) -> tuple[int, int, int]:
    """Allocate protein and fat from body mass, then carbohydrates by remainder.

    Protein stays in a moderate 1.2–1.6 g/kg range before an energy cap. This
    avoids prescribing an arbitrary high-protein diet to every user. The final
    integer grams are reconciled so 4*protein + 4*carbs + 9*fat equals the
    calorie target exactly.
    """
    protein_per_kg = 1.6 if profile.goal in HIGHER_PROTEIN_GOALS else 1.2
    protein_g = max(0, min(round(weight_kg * protein_per_kg), round(calories * 0.30 / 4)))
    # Keep a reasonable fat floor while reserving meaningful carbohydrate.
    fat_target = max(round(weight_kg * 0.7), round(calories * 0.25 / 9))
    remaining = calories - protein_g * 4 - fat_target * 9
    minimum_carb_energy = calories * 0.25
    if remaining < minimum_carb_energy:
        fat_target = max(round(calories * 0.20 / 9), round(weight_kg * 0.5))

    remaining_energy = calories - protein_g * 4
    if remaining_energy <= 0:
        return protein_g, 0, 0

    # 9 ≡ 1 (mod 4), so choosing fat_g with the same residue as
    # remaining_energy (mod 4) makes the remaining carbohydrate energy
    # divisible by 4. Pick the closest such value to the fat target.
    residue = remaining_energy % 4
    max_fat = remaining_energy // 9
    candidates = [
        fat
        for fat in range(max(0, fat_target - 3), min(max_fat, fat_target + 3) + 1)
        if fat % 4 == residue
    ]
    if candidates:
        fat_g = min(candidates, key=lambda fat: abs(fat - fat_target))
    else:
        fat_g = min(max_fat, max(0, fat_target))
    carbs_g = max(0, (remaining_energy - fat_g * 9) // 4)

    # Safety net for extreme profiles where the residue candidate was outside
    # the feasible range: search a small neighbourhood for an exact solution.
    if protein_g * 4 + carbs_g * 4 + fat_g * 9 != calories:
        for delta_fat in (1, -1, 2, -2, 3, -3):
            candidate_fat = fat_g + delta_fat
            if candidate_fat < 0 or candidate_fat * 9 > remaining_energy:
                continue
            candidate_remaining = remaining_energy - candidate_fat * 9
            if candidate_remaining % 4 == 0:
                fat_g = candidate_fat
                carbs_g = candidate_remaining // 4
                break
    return protein_g, carbs_g, fat_g


def calculate_nutrition_estimate(profile: Profile) -> NutritionEstimate:
    if profile.goal not in FAT_LOSS_GOALS | MUSCLE_GAIN_GOALS | {"improve-strength", "improve-endurance", "overall-fitness", "maintain-physique", "athletic-performance", "athletic"}:
        raise NutritionCalculationError(f"Unsupported goal: {profile.goal}")
    reason = calculation_unavailable_reason(profile)
    if reason:
        return NutritionEstimate(available=False, reason=reason)
    bmr = calculate_bmr(profile)
    tdee = calculate_tdee(profile)
    calories = _calorie_target(profile, bmr, tdee)
    weight_kg = _to_kg(profile.weight, profile.weight_unit)
    protein_g, carbs_g, fat_g = _macro_targets(profile, calories, weight_kg)
    water_ml = int(round(weight_kg * 35.0))
    return NutritionEstimate(
        available=True,
        method=_bmr_method(profile),
        bmr=round(bmr),
        tdee=round(tdee),
        calories=calories,
        protein_g=protein_g,
        carbs_g=carbs_g,
        fat_g=fat_g,
        water_ml=water_ml,
        water_l=round(water_ml / 1000.0, 2),
        activity_multiplier=ACTIVITY_MULTIPLIERS[profile.activity_level],
    )


def calculate_daily_targets(profile: Profile) -> dict[str, str]:
    """Legacy convenience API that raises when values cannot be calculated."""
    estimate = calculate_nutrition_estimate(profile)
    if not estimate.available:
        raise NutritionCalculationError(estimate.reason or "Nutrition targets are unavailable.")
    return estimate.display_targets()


def compute_nutrition_targets(profile: Profile) -> dict[str, str]:
    """Display targets for the provider, including explicit unavailable values."""
    return calculate_nutrition_estimate(profile).display_targets()
