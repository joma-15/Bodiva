import unittest

from app.domain.nutrition import (
    NutritionCalculationError,
    calculate_bmr,
    calculate_daily_targets,
    calculate_tdee,
)
from app.domain.profile import Profile
from app.infrastructure.groq_recommendation_generator import GroqRecommendationGenerator
from app.domain.nutrition import compute_nutrition_targets


def make_profile(**overrides):
    defaults = {
        "gender": "male",
        "age": 30,
        "height": 175.0,
        "height_unit": "cm",
        "weight": 70.0,
        "weight_unit": "kg",
        "activity_level": "moderately-active",
        "goal": "weight-loss",
    }
    defaults.update(overrides)
    return Profile(**defaults)


class BmrTests(unittest.TestCase):
    def test_male_bmr(self):
        profile = make_profile(gender="male")
        # 10*70 + 6.25*175 - 5*30 + 5 = 700 + 1093.75 - 150 + 5 = 1648.75
        self.assertAlmostEqual(calculate_bmr(profile), 1648.75, places=2)

    def test_female_bmr(self):
        profile = make_profile(gender="female")
        # 1648.75 - 166 = 1482.75
        self.assertAlmostEqual(calculate_bmr(profile), 1482.75, places=2)

    def test_lbs_and_ft_conversion_matches_metric_profile(self):
        metric = make_profile(weight=70.0, height=175.0)
        imperial = make_profile(weight=154.32495, height=5.7411, weight_unit="lbs", height_unit="ft")
        self.assertAlmostEqual(calculate_bmr(metric), calculate_bmr(imperial), delta=1.0)


class TdeeTests(unittest.TestCase):
    def test_tdee_uses_activity_multiplier(self):
        profile = make_profile(activity_level="sedentary")
        self.assertAlmostEqual(
            calculate_tdee(profile),
            calculate_bmr(profile) * 1.2,
            places=2,
        )

    def test_tdee_invalid_activity_level(self):
        profile = make_profile(activity_level="unknown")
        with self.assertRaises(NutritionCalculationError):
            calculate_tdee(profile)


class DailyTargetsTests(unittest.TestCase):
    def test_weight_loss_targets(self):
        profile = make_profile(goal="weight-loss")
        tdee = calculate_tdee(profile)
        targets = calculate_daily_targets(profile)
        calories = int(targets["calories"].split(" ")[0].replace(",", ""))
        self.assertEqual(calories, round(tdee * 0.85))

    def test_macros_are_consistent_with_calories(self):
        profile = make_profile(goal="lean-fit")
        targets = calculate_daily_targets(profile)
        calories = int(targets["calories"].split(" ")[0].replace(",", ""))
        protein = int(targets["protein"].split(" ")[0])
        carbs = int(targets["carbs"].split(" ")[0])
        fats = int(targets["fats"].split(" ")[0])
        # calories ≈ protein*4 + carbs*4 + fats*9 (rounding allowed)
        self.assertAlmostEqual(protein * 4 + carbs * 4 + fats * 9, calories, delta=10)

    def test_water_follows_weight(self):
        profile = make_profile(weight=70.0)
        targets = calculate_daily_targets(profile)
        self.assertIn("2.5 L", targets["water"])

    def test_invalid_goal_raises(self):
        profile = make_profile(goal="bogus")
        with self.assertRaises(NutritionCalculationError):
            calculate_daily_targets(profile)


class DeterministicTargetsTests(unittest.TestCase):
    def test_apply_deterministic_targets_overrides_ai_values(self):
        profile = make_profile(goal="lean-fit")
        plan = {
            "nutritionPlan": {
                "dailyTargets": {"calories": "1,000 kcal", "protein": "10 g"},
            }
        }
        result = GroqRecommendationGenerator._apply_deterministic_targets(profile, plan)
        self.assertEqual(result["nutritionPlan"]["dailyTargets"], compute_nutrition_targets(profile))

    def test_apply_deterministic_targets_creates_missing_nutrition_plan(self):
        profile = make_profile()
        plan = {}
        result = GroqRecommendationGenerator._apply_deterministic_targets(profile, plan)
        self.assertIn("dailyTargets", result["nutritionPlan"])


if __name__ == "__main__":
    unittest.main()
