import copy
import unittest

from app.domain.nutrition import calculate_nutrition_estimate
from app.domain.profile import Profile
from app.domain.recommendation_validator import RecommendationValidationError, validate_recommendation


def payload(**overrides):
    profile = {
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
    profile.update(overrides)
    return profile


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
            "sessions": [{"day": "Day 1", "focus": "Full body basics", "duration": "35 minutes", "warmup": ["Walk gently for five minutes."], "cooldown": ["Breathe and walk slowly for two minutes."], "exercises": [exercise, {**exercise, "name": "Dumbbell floor press", "primaryMuscles": ["chest"]}]}],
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


class ProfileContextTests(unittest.TestCase):
    def test_accepts_feet_and_inches_and_labels_unknown_information(self):
        profile = Profile.from_dict(payload(height=None, heightUnit="ft", heightFt=5, heightIn=5, equipment=[]))
        self.assertAlmostEqual(profile.height, 5 + 5 / 12, places=3)
        self.assertIn("available equipment", profile.missing_or_uncertain())
        self.assertEqual(profile.ai_context()["body_measurements"]["body_fat_percent"]["source"], "unknown")

    def test_declined_sex_still_gets_accurate_sex_neutral_targets(self):
        profile = Profile.from_dict(payload(biologicalSex="prefer-not-to-say"))
        estimate = calculate_nutrition_estimate(profile)
        self.assertTrue(estimate.available)
        self.assertEqual(estimate.method, "Mifflin-St Jeor (sex-neutral midpoint)")
        targets = estimate.display_targets()
        self.assertNotEqual(targets["calories"], "Not calculated")
        self.assertIn("kcal", targets["calories"])
        self.assertEqual(estimate.protein_g * 4 + estimate.carbs_g * 4 + estimate.fat_g * 9, estimate.calories)

    def test_declined_sex_with_body_fat_uses_sex_neutral_katch_mcardle(self):
        profile = Profile.from_dict(payload(biologicalSex="prefer-not-to-say", bodyFatPercent=22))
        estimate = calculate_nutrition_estimate(profile)
        self.assertTrue(estimate.available)
        self.assertEqual(estimate.method, "Katch-McArdle (body-fat based, sex-neutral)")
        self.assertGreater(estimate.calories, 0)

    def test_pregnancy_gets_cautious_numeric_targets_instead_of_withheld(self):
        profile = Profile.from_dict(payload(pregnancyOrBreastfeeding=True))
        estimate = calculate_nutrition_estimate(profile)
        self.assertTrue(estimate.available)
        self.assertEqual(estimate.calories, max(1200, round(estimate.tdee)))
        self.assertEqual(estimate.protein_g * 4 + estimate.carbs_g * 4 + estimate.fat_g * 9, estimate.calories)
        self.assertNotEqual(estimate.display_targets()["calories"], "Not calculated")

    def test_legacy_goal_is_mapped_at_request_boundary(self):
        profile = Profile.from_dict(payload(goal="weight-loss"))
        self.assertEqual(profile.goal, "lose-body-fat")


class RecommendationValidationTests(unittest.TestCase):
    def test_accepts_complete_compatible_plan(self):
        profile = Profile.from_dict(payload())
        plan = valid_plan(profile)
        self.assertEqual(validate_recommendation(plan, profile, calculate_nutrition_estimate(profile))["headline"], plan["headline"])

    def test_rejects_meal_that_contains_declared_allergen(self):
        profile = Profile.from_dict(payload(allergies=["peanut"]))
        plan = valid_plan(profile)
        plan["nutritionPlan"]["sampleDay"][0]["ingredients"].append({"name": "Peanut butter", "portion": "1 tablespoon"})
        with self.assertRaisesRegex(RecommendationValidationError, "allergy"):
            validate_recommendation(plan, profile, calculate_nutrition_estimate(profile))

    def test_rejects_unavailable_equipment(self):
        profile = Profile.from_dict(payload(equipment=["no equipment"]))
        plan = valid_plan(profile)
        bad_plan = copy.deepcopy(plan)
        with self.assertRaisesRegex(RecommendationValidationError, "unavailable equipment"):
            validate_recommendation(bad_plan, profile, calculate_nutrition_estimate(profile))

    def test_rejects_sessions_above_available_days(self):
        profile = Profile.from_dict(payload(workoutDaysPerWeek=1))
        plan = valid_plan(profile)
        plan["workoutPlan"]["sessions"].append(copy.deepcopy(plan["workoutPlan"]["sessions"][0]))
        with self.assertRaisesRegex(RecommendationValidationError, "available weekly workout days"):
            validate_recommendation(plan, profile, calculate_nutrition_estimate(profile))


if __name__ == "__main__":
    unittest.main()
