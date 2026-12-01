/** Goal options the user can pick from. */
const GOALS = [
  { id: "lean-fit", label: "Lean & Fit" },
  { id: "muscle-gain", label: "Muscle Gain" },
  { id: "weight-loss", label: "Weight Loss" },
  { id: "athletic", label: "Athletic" },
  { id: "build-bulk", label: "Build Bulk" },
];

interface GoalSelectorProps {
  value: string;
  onChange: (goalId: string) => void;
}

export default function GoalSelector({ value, onChange }: GoalSelectorProps) {
  return (
    <div>
      {/* Section label */}
      <div className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-gray-800">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <circle cx="12" cy="12" r="6" />
          <circle cx="12" cy="12" r="2" />
        </svg>
        Your Goal
        {/* Info icon */}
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
      </div>

      {/* Goal cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-3 xl:grid-cols-5 sm:gap-3">
        {GOALS.map((goal) => {
          const selected = value === goal.id;
          return (
            <button
              key={goal.id}
              type="button"
              onClick={() => onChange(goal.id)}
              className={`relative flex flex-col items-center gap-2 rounded-xl border-2 p-2.5 sm:p-3 transition-all ${
                selected
                  ? "border-[#1a1a2e] bg-white shadow-sm"
                  : "border-gray-200 bg-white hover:border-gray-300"
              }`}
            >
              {/* Check badge */}
              {selected && (
                <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#1a1a2e] text-white">
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </span>
              )}

              {/* Image placeholder – swap with real body-type images later */}
              <div className="h-16 sm:h-20 w-full rounded-lg bg-gray-100 flex items-center justify-center">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#D1D5DB" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                  <circle cx="8.5" cy="8.5" r="1.5" />
                  <polyline points="21 15 16 10 5 21" />
                </svg>
              </div>

              <span className={`text-center text-xs font-medium ${selected ? "text-gray-900" : "text-gray-500"}`}>
                {goal.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
