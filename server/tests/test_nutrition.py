import unittest

from app.domain.nutrition import (
    NutritionCalculationError,
    calculate_bmr,
    calculate_daily_targets,
    calculate_nutrition_estimate,
    calculate_tdee,
)
from app.domain.profile import Profile
from app.infrastructure.groq_recommendation_generator import GroqRecommendationGenerator
from app.domain.nutrition import compute_nutrition_targets
from app import create_app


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
        # Integer grams must add up to the calorie target exactly.
        self.assertEqual(protein * 4 + carbs * 4 + fats * 9, calories)

    def test_macros_are_exact_across_goals_and_activity_levels(self):
        for gender in ("male", "female", "other"):
            for goal in ("lose-body-fat", "build-muscle", "improve-strength", "overall-fitness"):
                for activity in ("sedentary", "lightly-active", "moderately-active", "very-active", "extra-active"):
                    profile = make_profile(gender=gender, goal=goal, activity_level=activity)
                    estimate = calculate_nutrition_estimate(profile)
                    self.assertTrue(estimate.available)
                    self.assertEqual(
                        estimate.protein_g * 4 + estimate.carbs_g * 4 + estimate.fat_g * 9,
                        estimate.calories,
                        (gender, goal, activity),
                    )

    def test_extreme_valid_profiles_never_return_negative_or_mismatched_targets(self):
        for gender in ("male", "female", "other"):
            for age, height, weight in ((18, 300.0, 700.0), (100, 50.0, 20.0)):
                profile = make_profile(
                    gender=gender,
                    age=age,
                    height=height,
                    weight=weight,
                    activity_level="sedentary",
                    goal="lose-body-fat",
                )
                estimate = calculate_nutrition_estimate(profile)
                self.assertGreaterEqual(estimate.calories, 1200)
                self.assertEqual(
                    estimate.protein_g * 4 + estimate.carbs_g * 4 + estimate.fat_g * 9,
                    estimate.calories,
                )

    def test_sex_neutral_mifflin_is_average_of_sex_constants(self):
        female = calculate_bmr(make_profile(gender="female", body_fat_percent=None))
        male = calculate_bmr(make_profile(gender="male", body_fat_percent=None))
        neutral = calculate_bmr(make_profile(gender="other", body_fat_percent=None))
        self.assertAlmostEqual(neutral, (female + male) / 2, places=6)

    def test_water_follows_weight(self):
        profile = make_profile(weight=70.0)
        targets = calculate_daily_targets(profile)
        self.assertEqual(targets["water"], "2.45 L")
        estimate = calculate_nutrition_estimate(profile)
        self.assertEqual(estimate.water_ml, 2450)
        self.assertEqual(estimate.water_l, 2.45)

    def test_calculation_details_match_displayed_targets(self):
        profile = make_profile()
        estimate = calculate_nutrition_estimate(profile)
        details = estimate.calculation_details()
        self.assertTrue(details["available"])
        self.assertEqual(details["method"], "Mifflin-St Jeor")
        self.assertEqual(details["caloriesKcal"], estimate.calories)
        self.assertEqual(details["macroCalories"], estimate.calories)
        self.assertEqual(details["waterMl"], estimate.water_ml)
        self.assertEqual(details["goalAdjustmentKcal"], estimate.calories - estimate.tdee)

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


class NutritionTargetsApiTests(unittest.TestCase):
    def test_nutrition_targets_endpoint_returns_numbers_for_undisclosed_sex(self):
        client = create_app().test_client()
        response = client.post("/api/v1/nutrition-targets", json={
            "gender": "other",
            "age": "30",
            "height": "175",
            "heightUnit": "cm",
            "weight": "70",
            "weightUnit": "kg",
            "activityLevel": "moderately-active",
            "goal": "lose-body-fat",
        })
        self.assertEqual(response.status_code, 200)
        data = response.get_json()["data"]
        self.assertTrue(data["calculation"]["available"])
        self.assertIn("kcal", data["dailyTargets"]["calories"])
        self.assertNotEqual(data["dailyTargets"]["calories"], "Not calculated")


if __name__ == "__main__":
    unittest.main()
