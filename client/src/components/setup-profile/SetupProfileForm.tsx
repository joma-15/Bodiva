import { useState } from "react";
import GenderSelector from "./GenderSelector";
import PersonalInfoFields from "./PersonalInfoFields";
import GoalSelector from "./GoalSelector";
import AdditionalInfo from "./AdditionalInfo";

/**
 * Full "Setup Profile" form that composes all sub-components.
 * Local state is kept here and can later be lifted or sent to an API.
 */
export default function SetupProfileForm() {
  // ── Form state ──
  const [gender, setGender] = useState<"male" | "female" | "other">("male");
  const [age, setAge] = useState("");
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [heightUnit, setHeightUnit] = useState("cm");
  const [weightUnit, setWeightUnit] = useState("kg");
  const [activityLevel, setActivityLevel] = useState("");
  const [goal, setGoal] = useState("lean-fit");
  const [additionalInfo, setAdditionalInfo] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: hook up to API
    console.log({
      gender,
      age,
      height,
      heightUnit,
      weight,
      weightUnit,
      activityLevel,
      goal,
      additionalInfo,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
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

      {/* ── Continue button ── */}
      <button
        type="submit"
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1a1a2e] py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#2a2a3e]"
      >
        Continue
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="5" y1="12" x2="19" y2="12" />
          <polyline points="12 5 19 12 12 19" />
        </svg>
      </button>
    </form>
  );
}
