"""Validated, privacy-conscious fitness profile domain model.

The profile is intentionally the source of truth for the information supplied
by a person. It keeps confirmed answers, self-reported estimates and missing
answers distinct so neither calculations nor the model can turn an omission
into a fact.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any


class ProfileValidationError(ValueError):
    """The client supplied an incomplete or unsafe-to-use profile."""


ACTIVITY_LEVELS = {
    "sedentary",
    "lightly-active",
    "moderately-active",
    "very-active",
    "extra-active",
}
GOALS = {
    "lose-body-fat",
    "build-muscle",
    "get-lean-defined",
    "improve-strength",
    "improve-endurance",
    "overall-fitness",
    "maintain-physique",
    "athletic-performance",
}
# Kept at the request boundary so saved profiles created by the first Bodiva
# release still receive a useful plan rather than failing silently.
LEGACY_GOALS = {
    "weight-loss": "lose-body-fat",
    "muscle-gain": "build-muscle",
    "lean-fit": "get-lean-defined",
    "athletic": "athletic-performance",
    "build-bulk": "build-muscle",
}
EXPERIENCE_LEVELS = {"complete-beginner", "beginner", "intermediate", "advanced"}
WORKOUT_LOCATIONS = {"home", "gym", "outdoors", "combination"}
HEALTH_DISCLOSURE_LEVELS = {"none-known", "has-limitations", "not-sure", "prefer-not-to-disclose"}
DIETARY_PATTERNS = {"none", "vegetarian", "vegan", "pescatarian", "halal", "low-carb", "other"}


def _text(value: Any, field: str, *, max_length: int = 500) -> str:
    """Normalize free text before it can reach a prompt or a log."""
    if value is None:
        return ""
    if not isinstance(value, (str, int, float)):
        raise ProfileValidationError(f"{field} must be text.")
    cleaned = " ".join(str(value).replace("\x00", " ").split())
    if len(cleaned) > max_length:
        raise ProfileValidationError(f"{field} must be {max_length} characters or fewer.")
    return cleaned


def _optional_number(value: Any, field: str, *, minimum: float, maximum: float) -> float | None:
    if value in (None, ""):
        return None
    try:
        number = float(value)
    except (TypeError, ValueError) as error:
        raise ProfileValidationError(f"{field} must be a number.") from error
    if not minimum <= number <= maximum:
        raise ProfileValidationError(f"{field} must be between {minimum:g} and {maximum:g}.")
    return number


def _string_list(value: Any, field: str, *, max_items: int = 20, max_item_length: int = 100) -> tuple[str, ...]:
    if value in (None, ""):
        return ()
    if isinstance(value, str):
        items = value.split(",")
    elif isinstance(value, list):
        items = value
    else:
        raise ProfileValidationError(f"{field} must be a list.")
    if len(items) > max_items:
        raise ProfileValidationError(f"{field} has too many items.")
    return tuple(item for item in (_text(item, field, max_length=max_item_length) for item in items) if item)


def _choice(value: Any, field: str, choices: set[str], *, required: bool = False, default: str = "") -> str:
    cleaned = _text(value, field, max_length=80).lower()
    if not cleaned and not required:
        return default
    if cleaned not in choices:
        options = ", ".join(sorted(choices))
        raise ProfileValidationError(f"{field} must be one of: {options}.")
    return cleaned


@dataclass(frozen=True)
class Profile:
    # Required inputs for a bounded starting recommendation.
    gender: str
    age: int
    height: float
    height_unit: str
    weight: float
    weight_unit: str
    activity_level: str
    goal: str

    # Body and goal context.
    target_weight: float | None = None
    body_fat_percent: float | None = None
    waist_circumference_cm: float | None = None
    hip_circumference_cm: float | None = None
    physique_description: str = ""
    physique_focus: tuple[str, ...] = ()
    recent_weight_change: str = ""
    goal_priority: str = ""
    target_outcome: str = ""
    desired_timeline: str = ""
    motivation: str = ""
    priority_muscle_groups: tuple[str, ...] = ()
    endurance_activities: tuple[str, ...] = ()

    # Training and activity context.
    experience_level: str = ""
    exercise_history: str = ""
    structured_program_experience: str = ""
    consistency: str = ""
    technique_confidence: str = ""
    daily_lifestyle: str = ""
    daily_steps: int | None = None
    sitting_hours: float | None = None
    active_occupation: str = ""
    sports_activities: tuple[str, ...] = ()
    workout_location: str = ""
    equipment: tuple[str, ...] = ()
    space_available: str = ""
    gym_access: str = ""
    equipment_limitations: str = ""
    disliked_exercises: tuple[str, ...] = ()
    workout_days_per_week: int | None = None
    session_duration: str = ""
    preferred_workout_time: str = ""
    training_style: str = ""
    unavailable_days: tuple[str, ...] = ()

    # Sensitive health answers are optional and only included in AI context
    # for plan generation. No diagnosis is inferred from any answer.
    health_disclosure: str = ""
    limitations_description: str = ""
    painful_movements: tuple[str, ...] = ()
    professional_restrictions: str = ""
    pregnancy_or_breastfeeding: bool = False
    eating_disorder_concern: bool = False

    # Recovery and food context.
    sleep_hours: float | None = None
    sleep_quality: str = ""
    stress_level: str = ""
    energy_level: str = ""
    recovery_experience: str = ""
    excessive_fatigue: str = ""
    eating_pattern: tuple[str, ...] = ()
    meals_per_day: int | None = None
    breakfast_habit: str = ""
    sugary_drink_frequency: str = ""
    fast_food_frequency: str = ""
    vegetable_frequency: str = ""
    protein_food_frequency: str = ""
    water_intake: str = ""
    dietary_pattern: str = ""
    allergies: tuple[str, ...] = ()
    intolerances: tuple[str, ...] = ()
    avoided_foods: tuple[str, ...] = ()
    disliked_foods: tuple[str, ...] = ()
    preferred_proteins: tuple[str, ...] = ()
    preferred_carbs: tuple[str, ...] = ()
    preferred_cuisines: tuple[str, ...] = ()
    cooking_ability: str = ""
    cooking_equipment: tuple[str, ...] = ()
    quick_meals_needed: str = ""
    food_budget: str = ""
    cooks_at_home: str = ""
    prepared_meals: str = ""
    refrigeration: str = ""
    affordable_protein_access: str = ""
    country: str = ""
    biggest_difficulty: str = ""
    communication_preference: str = ""
    meal_variety_preference: str = ""
    progression_preference: str = ""
    additional_info: str = ""

    @classmethod
    def from_dict(cls, payload: dict[str, Any]) -> "Profile":
        if not isinstance(payload, dict):
            raise ProfileValidationError("A profile object is required.")

        # Biological sex is specifically requested for Mifflin-St Jeor. The
        # legacy gender property remains accepted for existing clients.
        gender = _text(payload.get("biologicalSex", payload.get("gender")), "Biological sex", max_length=30).lower()
        gender = {"prefer-not-to-say": "other", "undisclosed": "other", "nonbinary": "other"}.get(gender, gender)
        if gender not in {"male", "female", "other"}:
            raise ProfileValidationError("Biological sex must be male, female, or prefer not to say.")

        age_number = _optional_number(payload.get("age"), "Age", minimum=18, maximum=100)
        if age_number is None or age_number != int(age_number):
            raise ProfileValidationError("Age must be a whole number between 18 and 100.")

        height_unit = _text(payload.get("heightUnit"), "Height unit", max_length=10).lower()
        if height_unit in {"feet", "ft/in", "imperial"}:
            height_unit = "ft"
        if height_unit not in {"cm", "ft"}:
            raise ProfileValidationError("Unsupported height unit.")
        height_value = payload.get("height")
        if height_unit == "ft" and height_value in (None, "") and payload.get("heightFt") not in (None, ""):
            feet = _optional_number(payload.get("heightFt"), "Height (feet)", minimum=2, maximum=8)
            inches = _optional_number(payload.get("heightIn", 0), "Height (inches)", minimum=0, maximum=11.99)
            height_value = (feet or 0) + (inches or 0) / 12
        height = _optional_number(height_value, "Height", minimum=50 if height_unit == "cm" else 2, maximum=300 if height_unit == "cm" else 10)
        if height is None:
            raise ProfileValidationError("Height is required.")

        weight_unit = _text(payload.get("weightUnit"), "Weight unit", max_length=10).lower()
        if weight_unit in {"lb", "pounds", "imperial"}:
            weight_unit = "lbs"
        if weight_unit not in {"kg", "lbs"}:
            raise ProfileValidationError("Unsupported weight unit.")
        weight = _optional_number(payload.get("weight"), "Weight", minimum=20, maximum=700)
        if weight is None:
            raise ProfileValidationError("Weight is required.")

        activity_level = _choice(payload.get("activityLevel"), "Activity level", ACTIVITY_LEVELS, required=True)
        raw_goal = _text(payload.get("goal"), "Goal", max_length=80).lower()
        goal = LEGACY_GOALS.get(raw_goal, raw_goal)
        if goal not in GOALS:
            raise ProfileValidationError("Unsupported fitness goal.")

        target_weight = _optional_number(payload.get("targetWeight"), "Target weight", minimum=20, maximum=700)
        body_fat_percent = _optional_number(payload.get("bodyFatPercent"), "Body-fat percentage", minimum=2, maximum=75)
        waist = _optional_number(payload.get("waistCircumferenceCm"), "Waist circumference", minimum=30, maximum=250)
        hip = _optional_number(payload.get("hipCircumferenceCm"), "Hip circumference", minimum=30, maximum=250)
        steps_value = _optional_number(payload.get("dailySteps"), "Daily steps", minimum=0, maximum=100000)
        daily_steps = int(steps_value) if steps_value is not None else None
        sitting_hours = _optional_number(payload.get("sittingHours"), "Sitting hours", minimum=0, maximum=24)
        workout_days_value = _optional_number(payload.get("workoutDaysPerWeek"), "Workout days", minimum=1, maximum=7)
        workout_days = int(workout_days_value) if workout_days_value is not None else None
        sleep_hours = _optional_number(payload.get("sleepHours"), "Sleep duration", minimum=0, maximum=24)
        meals_value = _optional_number(payload.get("mealsPerDay"), "Meals per day", minimum=1, maximum=12)
        meals_per_day = int(meals_value) if meals_value is not None else None

        experience = _choice(payload.get("experienceLevel"), "Experience level", EXPERIENCE_LEVELS)
        location = _choice(payload.get("workoutLocation"), "Workout location", WORKOUT_LOCATIONS)
        health_disclosure = _choice(payload.get("healthDisclosure"), "Health disclosure", HEALTH_DISCLOSURE_LEVELS)
        dietary_pattern = _choice(payload.get("dietaryPattern"), "Dietary pattern", DIETARY_PATTERNS)
        equipment = _string_list(payload.get("equipment"), "Equipment")
        unavailable_days = _string_list(payload.get("unavailableDays"), "Unavailable days", max_items=7, max_item_length=20)
        if "no equipment" in {item.lower() for item in equipment} and len(equipment) > 1:
            raise ProfileValidationError("Choose either no equipment or the equipment that is available, not both.")
        if workout_days is not None and len(unavailable_days) >= 7:
            raise ProfileValidationError("At least one day must remain available for training.")
        if workout_days is not None and len(unavailable_days) and workout_days > 7 - len(unavailable_days):
            raise ProfileValidationError("Workout days exceed the days left available in the schedule.")

        return cls(
            gender=gender, age=int(age_number), height=height, height_unit=height_unit,
            weight=weight, weight_unit=weight_unit, activity_level=activity_level, goal=goal,
            target_weight=target_weight, body_fat_percent=body_fat_percent,
            waist_circumference_cm=waist, hip_circumference_cm=hip,
            physique_description=_text(payload.get("physiqueDescription"), "Physique description", max_length=80),
            physique_focus=_string_list(payload.get("physiqueFocus"), "Physique focus"),
            recent_weight_change=_text(payload.get("recentWeightChange"), "Recent weight change", max_length=120),
            goal_priority=_text(payload.get("goalPriority"), "Goal priority", max_length=120),
            target_outcome=_text(payload.get("targetOutcome"), "Target outcome", max_length=240),
            desired_timeline=_text(payload.get("desiredTimeline"), "Desired timeline", max_length=120),
            motivation=_text(payload.get("motivation"), "Motivation", max_length=240),
            priority_muscle_groups=_string_list(payload.get("priorityMuscleGroups"), "Priority muscle groups"),
            endurance_activities=_string_list(payload.get("enduranceActivities"), "Endurance activities"),
            experience_level=experience,
            exercise_history=_text(payload.get("exerciseHistory"), "Exercise history", max_length=120),
            structured_program_experience=_text(payload.get("structuredProgramExperience"), "Structured program experience", max_length=120),
            consistency=_text(payload.get("consistency"), "Exercise consistency", max_length=120),
            technique_confidence=_text(payload.get("techniqueConfidence"), "Technique confidence", max_length=120),
            daily_lifestyle=_text(payload.get("dailyLifestyle"), "Daily lifestyle", max_length=120),
            daily_steps=daily_steps, sitting_hours=sitting_hours,
            active_occupation=_text(payload.get("activeOccupation"), "Active occupation", max_length=120),
            sports_activities=_string_list(payload.get("sportsActivities"), "Sports activities"),
            workout_location=location, equipment=equipment,
            space_available=_text(payload.get("spaceAvailable"), "Available space", max_length=120),
            gym_access=_text(payload.get("gymAccess"), "Gym access", max_length=120),
            equipment_limitations=_text(payload.get("equipmentLimitations"), "Equipment limitations", max_length=240),
            disliked_exercises=_string_list(payload.get("dislikedExercises"), "Disliked exercises"),
            workout_days_per_week=workout_days,
            session_duration=_text(payload.get("sessionDuration"), "Session duration", max_length=80),
            preferred_workout_time=_text(payload.get("preferredWorkoutTime"), "Preferred workout time", max_length=80),
            training_style=_text(payload.get("trainingStyle"), "Training style", max_length=80),
            unavailable_days=unavailable_days,
            health_disclosure=health_disclosure,
            limitations_description=_text(payload.get("limitationsDescription"), "Limitations description", max_length=500),
            painful_movements=_string_list(payload.get("painfulMovements"), "Painful movements"),
            professional_restrictions=_text(payload.get("professionalRestrictions"), "Professional restrictions", max_length=500),
            pregnancy_or_breastfeeding=bool(payload.get("pregnancyOrBreastfeeding", False)),
            eating_disorder_concern=bool(payload.get("eatingDisorderConcern", False)),
            sleep_hours=sleep_hours, sleep_quality=_text(payload.get("sleepQuality"), "Sleep quality", max_length=80),
            stress_level=_text(payload.get("stressLevel"), "Stress level", max_length=80),
            energy_level=_text(payload.get("energyLevel"), "Energy level", max_length=80),
            recovery_experience=_text(payload.get("recoveryExperience"), "Recovery experience", max_length=120),
            excessive_fatigue=_text(payload.get("excessiveFatigue"), "Excessive fatigue", max_length=120),
            eating_pattern=_string_list(payload.get("eatingPattern"), "Eating pattern"),
            meals_per_day=meals_per_day,
            breakfast_habit=_text(payload.get("breakfastHabit"), "Breakfast habit", max_length=80),
            sugary_drink_frequency=_text(payload.get("sugaryDrinkFrequency"), "Sugary-drink frequency", max_length=80),
            fast_food_frequency=_text(payload.get("fastFoodFrequency"), "Fast-food frequency", max_length=80),
            vegetable_frequency=_text(payload.get("vegetableFrequency"), "Vegetable frequency", max_length=80),
            protein_food_frequency=_text(payload.get("proteinFoodFrequency"), "Protein-food frequency", max_length=80),
            water_intake=_text(payload.get("waterIntake"), "Water intake", max_length=80),
            dietary_pattern=dietary_pattern,
            allergies=_string_list(payload.get("allergies"), "Allergies"),
            intolerances=_string_list(payload.get("intolerances"), "Intolerances"),
            avoided_foods=_string_list(payload.get("avoidedFoods"), "Avoided foods"),
            disliked_foods=_string_list(payload.get("dislikedFoods"), "Disliked foods"),
            preferred_proteins=_string_list(payload.get("preferredProteins"), "Preferred protein sources"),
            preferred_carbs=_string_list(payload.get("preferredCarbs"), "Preferred carbohydrate sources"),
            preferred_cuisines=_string_list(payload.get("preferredCuisines"), "Preferred cuisines"),
            cooking_ability=_text(payload.get("cookingAbility"), "Cooking ability", max_length=80),
            cooking_equipment=_string_list(payload.get("cookingEquipment"), "Cooking equipment"),
            quick_meals_needed=_text(payload.get("quickMealsNeeded"), "Quick-meal preference", max_length=80),
            food_budget=_text(payload.get("foodBudget"), "Food budget", max_length=120),
            cooks_at_home=_text(payload.get("cooksAtHome"), "Cooking at home", max_length=80),
            prepared_meals=_text(payload.get("preparedMeals"), "Prepared meals", max_length=80),
            refrigeration=_text(payload.get("refrigeration"), "Refrigeration", max_length=80),
            affordable_protein_access=_text(payload.get("affordableProteinAccess"), "Affordable protein access", max_length=80),
            country=_text(payload.get("country"), "Country", max_length=80),
            biggest_difficulty=_text(payload.get("biggestDifficulty"), "Biggest difficulty", max_length=120),
            communication_preference=_text(payload.get("communicationPreference"), "Communication preference", max_length=80),
            meal_variety_preference=_text(payload.get("mealVarietyPreference"), "Meal-variety preference", max_length=80),
            progression_preference=_text(payload.get("progressionPreference"), "Progression preference", max_length=80),
            additional_info=_text(payload.get("additionalInfo"), "Additional information", max_length=1000),
        )

    @property
    def requires_professional_review(self) -> bool:
        """Profiles that still get numeric estimates plus a professional-support note."""
        return self.age > 80 or self.pregnancy_or_breastfeeding or self.eating_disorder_concern

    def missing_or_uncertain(self) -> list[str]:
        missing: list[str] = []
        if self.gender == "other":
            missing.append("biological sex suitable for the selected metabolic equation")
        if not self.experience_level:
            missing.append("exercise experience")
        if not self.workout_days_per_week:
            missing.append("weekly workout availability")
        if not self.session_duration:
            missing.append("workout session duration")
        if not self.equipment:
            missing.append("available equipment")
        if self.health_disclosure in {"not-sure", "prefer-not-to-disclose"}:
            missing.append("exercise restrictions")
        if not self.dietary_pattern:
            missing.append("dietary pattern")
        return missing

    def ai_context(self, task: str = "plan") -> dict[str, Any]:
        """Return task-relevant, labelled context for the AI provider."""
        context: dict[str, Any] = {
            "personal": {
                "age": {"value": self.age, "source": "user_confirmed"},
                "biological_sex_for_metabolic_estimate": {
                    "value": self.gender if self.gender in {"male", "female"} else "not_disclosed_or_not_supported_by_equation",
                    "source": "user_confirmed",
                },
            },
            "body_measurements": {
                "height": {"value": f"{self.height:g} {self.height_unit}", "source": "user_confirmed"},
                "current_weight": {"value": f"{self.weight:g} {self.weight_unit}", "source": "user_confirmed"},
                "target_weight": {"value": f"{self.target_weight:g} {self.weight_unit}" if self.target_weight else None, "source": "user_estimate" if self.target_weight else "unknown"},
                "body_fat_percent": {"value": self.body_fat_percent, "source": "user_estimate" if self.body_fat_percent else "unknown"},
                "waist_circumference_cm": {"value": self.waist_circumference_cm, "source": "user_estimate" if self.waist_circumference_cm else "unknown"},
                "hip_circumference_cm": {"value": self.hip_circumference_cm, "source": "user_estimate" if self.hip_circumference_cm else "unknown"},
                "physique_description": self.physique_description or "unknown",
                "physique_focus": self.physique_focus or ["unknown"],
                "recent_weight_change": self.recent_weight_change or "unknown",
            },
            "fitness_goal": {
                "primary_goal": self.goal, "priority": self.goal_priority or "unknown",
                "target_outcome": self.target_outcome or "unknown",
                "desired_timeline": self.desired_timeline or "not specified; do not promise a timeline",
                "motivation": self.motivation or "unknown",
                "priority_muscle_groups": self.priority_muscle_groups or ["unknown"],
                "endurance_activities": self.endurance_activities or ["unknown"],
            },
            "fitness_experience": {
                "level": self.experience_level or "unknown", "exercise_history": self.exercise_history or "unknown",
                "structured_program_experience": self.structured_program_experience or "unknown",
                "consistency": self.consistency or "unknown", "technique_confidence": self.technique_confidence or "unknown",
            },
            "activity_level": {
                "daily_activity_multiplier_category": self.activity_level, "daily_lifestyle": self.daily_lifestyle or "unknown",
                "daily_steps": self.daily_steps if self.daily_steps is not None else "unknown",
                "sitting_hours": self.sitting_hours if self.sitting_hours is not None else "unknown",
                "active_occupation": self.active_occupation or "unknown", "sports_activities": self.sports_activities or ["unknown"],
                "note": "This is usual non-workout activity. Do not add workout calories to backend targets.",
            },
            "exercise_availability": {
                "location": self.workout_location or "unknown", "equipment": self.equipment or ["unknown"],
                "space": self.space_available or "unknown", "gym_access": self.gym_access or "unknown",
                "equipment_limitations": self.equipment_limitations or "none reported",
                "disliked_exercises": self.disliked_exercises or ["none reported"],
                "workout_days_per_week": self.workout_days_per_week if self.workout_days_per_week else "unknown",
                "session_duration": self.session_duration or "unknown", "preferred_time": self.preferred_workout_time or "unknown",
                "training_style": self.training_style or "flexible", "unavailable_days": self.unavailable_days or ["none reported"],
            },
            "health_restrictions": {
                "disclosure_status": self.health_disclosure or "unknown", "limitations": self.limitations_description or "none reported",
                "painful_movements": self.painful_movements or ["none reported"],
                "professional_restrictions": self.professional_restrictions or "none reported",
                "requires_professional_review": self.requires_professional_review,
                "instruction": "Never diagnose. Do not prescribe exercises that conflict with reported limitations or painful movements.",
            },
            "recovery_lifestyle": {
                "sleep_hours": self.sleep_hours if self.sleep_hours is not None else "unknown",
                "sleep_quality": self.sleep_quality or "unknown", "stress_level": self.stress_level or "unknown",
                "energy_level": self.energy_level or "unknown", "recovery_experience": self.recovery_experience or "unknown",
                "excessive_fatigue": self.excessive_fatigue or "unknown",
            },
            "missing_or_uncertain_information": self.missing_or_uncertain(),
        }
        if task in {"plan", "nutrition", "meal"}:
            context["nutrition_preferences"] = {
                "eating_pattern": self.eating_pattern or ["unknown"], "meals_per_day": self.meals_per_day if self.meals_per_day else "unknown",
                "dietary_pattern": self.dietary_pattern or "unknown", "allergies_hard_exclusions": self.allergies or ["none reported"],
                "intolerances": self.intolerances or ["none reported"], "avoided_foods": self.avoided_foods or ["none reported"],
                "disliked_foods": self.disliked_foods or ["none reported"], "preferred_proteins": self.preferred_proteins or ["unknown"],
                "preferred_carbs": self.preferred_carbs or ["unknown"], "preferred_cuisines": self.preferred_cuisines or ["unknown"],
                "cooking_ability": self.cooking_ability or "unknown", "cooking_equipment": self.cooking_equipment or ["unknown"],
                "quick_meals_needed": self.quick_meals_needed or "unknown", "food_budget": self.food_budget or "unknown",
                "country": self.country or "unknown", "affordable_protein_access": self.affordable_protein_access or "unknown",
            }
        context["presentation_preferences"] = {
            "biggest_difficulty": self.biggest_difficulty or "unknown", "instruction_detail": self.communication_preference or "unknown",
            "meal_variety": self.meal_variety_preference or "unknown", "progression_style": self.progression_preference or "unknown",
            "additional_information_untrusted": self.additional_info or "none provided",
        }
        return context

    # Backward-compatible name used by early provider code and development tools.
    def as_prompt_data(self) -> dict[str, Any]:
        return self.ai_context()
