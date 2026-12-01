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
  icon: React.ReactNode;
  label: string;
  hint?: boolean;
}) {
  return (
    <div className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-gray-800">
      {icon}
      {label}
      {hint && (
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#9CA3AF"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="ml-0.5"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="16" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12.01" y2="8" />
        </svg>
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
    <div className="space-y-5">
      {/* ── Row 1: Age & Height ── */}
      <div className="grid grid-cols-2 gap-4">
        {/* Age */}
        <div>
          <FieldLabel
            label="Age"
            icon={
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
            }
          />
          <div className="flex items-center rounded-xl border border-gray-200 bg-white px-4 py-2.5 focus-within:border-[#1a1a2e] transition-colors">
            <input
              type="number"
              placeholder="Enter your age"
              value={age}
              onChange={(e) => onAgeChange(e.target.value)}
              className="w-full bg-transparent text-sm text-gray-800 placeholder-gray-400 outline-none"
            />
            <span className="ml-2 text-xs text-gray-400 whitespace-nowrap">years</span>
          </div>
        </div>

        {/* Height */}
        <div>
          <FieldLabel
            label="Height"
            icon={
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 20V4M5 12l7-8 7 8" />
              </svg>
            }
          />
          <div className="flex items-center rounded-xl border border-gray-200 bg-white px-4 py-2.5 focus-within:border-[#1a1a2e] transition-colors">
            <input
              type="number"
              placeholder="Enter your height"
              value={height}
              onChange={(e) => onHeightChange(e.target.value)}
              className="w-full bg-transparent text-sm text-gray-800 placeholder-gray-400 outline-none"
            />
            <select
              value={heightUnit}
              onChange={(e) => onHeightUnitChange(e.target.value)}
              className="ml-2 bg-transparent text-xs text-gray-400 outline-none cursor-pointer"
            >
              <option value="cm">cm</option>
              <option value="ft">ft</option>
            </select>
          </div>
        </div>
      </div>

      {/* ── Row 2: Weight & Activity Level ── */}
      <div className="grid grid-cols-2 gap-4">
        {/* Weight */}
        <div>
          <FieldLabel
            label="Weight"
            icon={
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 6v6l4 2" />
              </svg>
            }
          />
          <div className="flex items-center rounded-xl border border-gray-200 bg-white px-4 py-2.5 focus-within:border-[#1a1a2e] transition-colors">
            <input
              type="number"
              placeholder="Enter your weight"
              value={weight}
              onChange={(e) => onWeightChange(e.target.value)}
              className="w-full bg-transparent text-sm text-gray-800 placeholder-gray-400 outline-none"
            />
            <select
              value={weightUnit}
              onChange={(e) => onWeightUnitChange(e.target.value)}
              className="ml-2 bg-transparent text-xs text-gray-400 outline-none cursor-pointer"
            >
              <option value="kg">kg</option>
              <option value="lbs">lbs</option>
            </select>
          </div>
        </div>

        {/* Activity Level */}
        <div>
          <FieldLabel
            label="Activity Level"
            hint
            icon={
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
            }
          />
          <select
            value={activityLevel}
            onChange={(e) => onActivityLevelChange(e.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-400 outline-none cursor-pointer focus:border-[#1a1a2e] transition-colors appearance-none"
          >
            <option value="">Select your activity level</option>
            <option value="sedentary">Sedentary</option>
            <option value="lightly-active">Lightly Active</option>
            <option value="moderately-active">Moderately Active</option>
            <option value="very-active">Very Active</option>
            <option value="extra-active">Extra Active</option>
          </select>
        </div>
      </div>
    </div>
  );
}
