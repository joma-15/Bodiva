from dataclasses import dataclass


class ProfileValidationError(ValueError):
    pass


@dataclass(frozen=True)
class Profile:
    gender: str
    age: int
    height: float
    height_unit: str
    weight: float
    weight_unit: str
    activity_level: str
    goal: str
    additional_info: str = ""

    @classmethod
    def from_dict(cls, payload: dict) -> "Profile":
        required = ("gender", "age", "height", "heightUnit", "weight", "weightUnit", "activityLevel", "goal")
        missing = [field for field in required if payload.get(field) in (None, "")]
        if missing:
            raise ProfileValidationError(f"Missing required fields: {', '.join(missing)}.")

        try:
            age = int(payload["age"])
            height = float(payload["height"])
            weight = float(payload["weight"])
        except (TypeError, ValueError) as error:
            raise ProfileValidationError("Age, height, and weight must be numbers.") from error

        gender = str(payload["gender"]).lower()
        height_unit = str(payload["heightUnit"]).lower()
        weight_unit = str(payload["weightUnit"]).lower()
        activity_level = str(payload["activityLevel"]).lower()
        goal = str(payload["goal"]).lower()
        additional_info = str(payload.get("additionalInfo", "")).strip()

        if gender not in {"male", "female", "other"}:
            raise ProfileValidationError("Gender must be male, female, or other.")
        if not 18 <= age <= 100:
            raise ProfileValidationError("Users under 18 require professional assessment and cannot receive automatic plans.")
        if height_unit not in {"cm", "ft"} or weight_unit not in {"kg", "lbs"}:
            raise ProfileValidationError("Unsupported measurement unit.")
        height_is_valid = 50 <= height <= 300 if height_unit == "cm" else 2 <= height <= 10
        if not height_is_valid or not 20 <= weight <= 700:
            raise ProfileValidationError("Height or weight is outside the supported range.")
        if activity_level not in {"sedentary", "lightly-active", "moderately-active", "very-active", "extra-active"}:
            raise ProfileValidationError("Unsupported activity level.")
        if goal not in {"lean-fit", "muscle-gain", "weight-loss", "athletic", "build-bulk"}:
            raise ProfileValidationError("Unsupported goal.")
        if len(additional_info) > 1000:
            raise ProfileValidationError("Additional information must be 1000 characters or fewer.")

        return cls(gender, age, height, height_unit, weight, weight_unit, activity_level, goal, additional_info)

    def as_prompt_data(self) -> dict:
        return {
            "gender": self.gender,
            "age": self.age,
            "height": f"{self.height:g} {self.height_unit}",
            "weight": f"{self.weight:g} {self.weight_unit}",
            "activity_level": self.activity_level,
            "goal": self.goal,
            "additional_information": self.additional_info or "None provided",
        }
