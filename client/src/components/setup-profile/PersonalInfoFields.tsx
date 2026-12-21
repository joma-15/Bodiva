import type { ReactNode } from "react";
import { Activity, CalendarDays, ChevronDown, Info, Ruler, Weight } from "lucide-react";

interface PersonalInfoFieldsProps {
  age: string;
  height: string;
  weight: string;
  heightUnit: string;
  weightUnit: string;
  activityLevel: string;
  onAgeChange: (v: string) => void;
  onHeightChange: (v: string) => void;
  onWeightChange: (v: string) => void;
  onHeightUnitChange: (v: string) => void;
  onWeightUnitChange: (v: string) => void;
  onActivityLevelChange: (v: string) => void;
}

/** Reusable section label with an icon. */
function FieldLabel({
  icon,
  label,
  hint,
}: {
  icon: ReactNode;
  label: string;
  hint?: string;
}) {
  return (
    <div className="field__label">
      <span className="field__label-icon" aria-hidden="true">
        {icon}
      </span>
      <span>{label}</span>
      {hint && (
        <span className="field__hint" title={hint}>
          <Info size={13} />
        </span>
      )}
    </div>
  );
}

export default function PersonalInfoFields({
  age,
  height,
  weight,
  heightUnit,
  weightUnit,
  activityLevel,
  onAgeChange,
  onHeightChange,
  onWeightChange,
  onHeightUnitChange,
  onWeightUnitChange,
  onActivityLevelChange,
}: PersonalInfoFieldsProps) {
  return (
    <div className="setup-fields">
      {/* ── Row 1: Age & Height ── */}
      <div className="field-grid">
        <div className="field">
          <FieldLabel label="Age" icon={<CalendarDays size={15} />} />
          <div className="field-control">
            <input
              type="number"
              placeholder="Enter your age"
              aria-label="Age"
              value={age}
              onChange={(e) => onAgeChange(e.target.value)}
            />
            <span className="field-control__suffix">years</span>
          </div>
        </div>

        <div className="field">
          <FieldLabel label="Height" icon={<Ruler size={15} />} />
          <div className="field-control">
            <input
              type="number"
              placeholder="Enter your height"
              aria-label="Height"
              value={height}
              onChange={(e) => onHeightChange(e.target.value)}
            />
            <select
              value={heightUnit}
              onChange={(e) => onHeightUnitChange(e.target.value)}
              className="field-unit"
              aria-label="Height unit"
            >
              <option value="cm">cm</option>
              <option value="ft">ft</option>
            </select>
          </div>
        </div>
      </div>

      {/* ── Row 2: Weight & Activity Level ── */}
      <div className="field-grid">
        <div className="field">
          <FieldLabel label="Weight" icon={<Weight size={15} />} />
          <div className="field-control">
            <input
              type="number"
              placeholder="Enter your weight"
              aria-label="Weight"
              value={weight}
              onChange={(e) => onWeightChange(e.target.value)}
            />
            <select
              value={weightUnit}
              onChange={(e) => onWeightUnitChange(e.target.value)}
              className="field-unit"
              aria-label="Weight unit"
            >
              <option value="kg">kg</option>
              <option value="lbs">lbs</option>
            </select>
          </div>
        </div>

        <div className="field">
          <FieldLabel
            label="Activity Level"
            hint="How active you are on a typical week — this shapes your calorie and training guidance."
            icon={<Activity size={15} />}
          />
          <div className="field-control field-control--select">
            <select
              value={activityLevel}
              onChange={(e) => onActivityLevelChange(e.target.value)}
              aria-label="Activity level"
              className={`field-select${activityLevel ? "" : " is-placeholder"}`}
            >
              <option value="">Select your activity level</option>
              <option value="sedentary">Sedentary</option>
              <option value="lightly-active">Lightly Active</option>
              <option value="moderately-active">Moderately Active</option>
              <option value="very-active">Very Active</option>
              <option value="extra-active">Extra Active</option>
            </select>
            <ChevronDown size={15} className="field-control__chevron" aria-hidden="true" />
          </div>
        </div>
      </div>
    </div>
  );
}
