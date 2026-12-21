import { useState, type FormEvent } from "react";
import { ArrowRight, ShieldCheck } from "lucide-react";
import GenderSelector from "./GenderSelector";
import PersonalInfoFields from "./PersonalInfoFields";
import GoalSelector from "./GoalSelector";
import AdditionalInfo from "./AdditionalInfo";
import PlanGenerationLoader from "./PlanGenerationLoader";
import { normalizeRecommendation, type SetupProfile } from "../../lib/workspace";
import type { Recommendation } from "../../pages/RecommendationPage";

/**
 * Full "Setup Profile" form. On submit the profile is validated and sent to
 * the backend AI endpoint, which returns the personalized plan applied to the
 * workspace.
 */
interface SetupProfileFormProps {
  onRecommendationReady: (plan: Recommendation, profile: SetupProfile) => void;
  initialProfile?: SetupProfile | null;
}

function validateProfile(profile: SetupProfile): string {
  const age = Number(profile.age);
  if (!profile.age || !Number.isFinite(age) || age < 13 || age > 100) {
    return "Please enter an age between 13 and 100.";
  }

  const height = Number(profile.height);
  const heightValid =
    profile.heightUnit === "cm"
      ? height >= 50 && height <= 300
      : height >= 2 && height <= 10;
  if (!profile.height || !Number.isFinite(height) || !heightValid) {
    return profile.heightUnit === "cm"
      ? "Please enter a height between 50 and 300 cm."
      : "Please enter a height between 2 and 10 ft.";
  }

  const weight = Number(profile.weight);
  if (!profile.weight || !Number.isFinite(weight) || weight < 20 || weight > 700) {
    return "Please enter a weight between 20 and 700.";
  }

  if (!profile.activityLevel) {
    return "Select your activity level so Bodiva AI can tailor your plan.";
  }

  return "";
}

export default function SetupProfileForm({
  onRecommendationReady,
  initialProfile,
}: SetupProfileFormProps) {
  // ── Form state (prefilled when updating an existing profile) ──
  const [gender, setGender] = useState<SetupProfile["gender"]>(
    initialProfile?.gender ?? "male",
  );
  const [age, setAge] = useState(initialProfile?.age ?? "");
  const [height, setHeight] = useState(initialProfile?.height ?? "");
  const [weight, setWeight] = useState(initialProfile?.weight ?? "");
  const [heightUnit, setHeightUnit] = useState(initialProfile?.heightUnit ?? "cm");
  const [weightUnit, setWeightUnit] = useState(initialProfile?.weightUnit ?? "kg");
  const [activityLevel, setActivityLevel] = useState(
    initialProfile?.activityLevel ?? "",
  );
  const [goal, setGoal] = useState(initialProfile?.goal ?? "lean-fit");
  const [additionalInfo, setAdditionalInfo] = useState(
    initialProfile?.additionalInfo ?? "",
  );
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    const profile: SetupProfile = {
      gender,
      age: age.trim(),
      height: height.trim(),
      heightUnit,
      weight: weight.trim(),
      weightUnit,
      activityLevel,
      goal,
      additionalInfo: additionalInfo.trim(),
    };

    const validationError = validateProfile(profile);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/v1/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          body?.error?.message || "We could not create your plan. Please try again.",
        );
      }
      const plan = normalizeRecommendation(body?.data);
      if (!plan) {
        throw new Error(
          "The AI returned an incomplete plan. Please try again.",
        );
      }
      onRecommendationReady(plan, profile);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSubmitting) {
    return <PlanGenerationLoader />;
  }

  return (
    <form onSubmit={handleSubmit} className="setup-form" noValidate>
      <div className="setup-form__head">
        <h2>Create your AI plan</h2>
        <p>
          Share a few details about your body and goals. Bodiva AI analyses them and
          builds your workout and nutrition plan straight into your workspace.
        </p>
      </div>

      <GenderSelector value={gender} onChange={setGender} />

      <PersonalInfoFields
        age={age}
        height={height}
        weight={weight}
        heightUnit={heightUnit}
        weightUnit={weightUnit}
        activityLevel={activityLevel}
        onAgeChange={setAge}
        onHeightChange={setHeight}
        onWeightChange={setWeight}
        onHeightUnitChange={setHeightUnit}
        onWeightUnitChange={setWeightUnit}
        onActivityLevelChange={setActivityLevel}
      />

      <GoalSelector value={goal} onChange={setGoal} />

      <AdditionalInfo value={additionalInfo} onChange={setAdditionalInfo} />

      <div className="setup-submit">
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}

        <p className="setup-submit__note">
          <ShieldCheck size={14} aria-hidden="true" />
          Your details are sent to Bodiva AI to generate your workspace plan.
        </p>

        <button
          type="submit"
          disabled={isSubmitting}
          className="btn btn-primary btn-block setup-submit__btn"
        >
          {isSubmitting ? "Creating your plan…" : "Create my plan"}
          {!isSubmitting && <ArrowRight size={16} aria-hidden="true" />}
        </button>
      </div>
    </form>
  );
}
