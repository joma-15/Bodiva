import sys
import time

sys.path.insert(0, r"D:\bodiva\server")

from app.config import Config
from app.domain.profile import Profile
from app.infrastructure.groq_recommendation_generator import GroqRecommendationGenerator

profile = Profile(
    gender="male",
    age=30,
    height=175.0,
    height_unit="cm",
    weight=70.0,
    weight_unit="kg",
    activity_level="moderately-active",
    goal="weight-loss",
)

gen = GroqRecommendationGenerator(api_key=Config.GROQ_API_KEY, model=Config.GROQ_MODEL)

# Offline checks with a plan shaped like the observed model output
plan = {
    "headline": "Plan",
    "summary": "Summary",
    "workoutPlan": {
        "frequency": "3 days",
        "sessions": [
            {"day": "Day 1", "focus": "Strength", "exercises": [{"name": "Squat", "sets": "3", "reps": "10", "note": ""}]},
            "",
            {"day": "Day 2", "focus": "Cardio", "exercises": [{"name": "Walk", "sets": "1", "reps": "30 min", "note": ""}]},
            {"day": "Day 3", "focus": "Core", "exercises": [{"name": "Plank", "sets": "3", "reps": "30 s", "note": ""}]},
            "",
        ],
    },
    "nutritionPlan": {
        "dailyTargets": {},
        "habits": ["a"],
        "sampleDay": [{"meal": "Breakfast", "idea": "Oats"}],
    },
    "recoveryTips": ["tip"],
}
plan = gen._apply_deterministic_targets(profile, plan)
plan = gen._normalize_plan(plan)
print("normalized sessions:", [s if isinstance(s, dict) else repr(s) for s in plan["workoutPlan"]["sessions"]])
print("complete:", gen._is_complete_plan(plan))

# A plan with fewer than two valid sessions must still be incomplete
bad = {
    "headline": "h",
    "summary": "s",
    "workoutPlan": {"sessions": [{"focus": "a", "exercises": [{"name": "x"}]}, ""]},
    "nutritionPlan": {"dailyTargets": {}, "habits": [], "sampleDay": []},
    "recoveryTips": [],
}
print("bad complete:", gen._is_complete_plan(bad))

# Live call (wait out any rate limit)
time.sleep(20)
try:
    result = gen.generate(profile)
    print("generate OK")
    print("sessions:", [s.get("day") if isinstance(s, dict) else repr(s) for s in result["workoutPlan"]["sessions"]])
except Exception as error:
    print("generate error:", type(error).__name__, str(error))
