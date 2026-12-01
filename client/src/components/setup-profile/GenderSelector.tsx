/** Gender option type. */
type Gender = "male" | "female" | "other";

interface GenderSelectorProps {
  value: Gender;
  onChange: (gender: Gender) => void;
}

/** Gender icon per option. */
function GenderIcon({ gender }: { gender: Gender }) {
  switch (gender) {
    case "male":
      return (
        <svg width="24" height="24" className="sm:h-7 sm:w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="10" cy="14" r="5" />
          <line x1="19" y1="5" x2="13.6" y2="10.4" />
          <polyline points="19 5 19 10" />
          <polyline points="14 5 19 5" />
        </svg>
      );
    case "female":
      return (
        <svg width="24" height="24" className="sm:h-7 sm:w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="9" r="5" />
          <line x1="12" y1="14" x2="12" y2="22" />
          <line x1="9" y1="19" x2="15" y2="19" />
        </svg>
      );
    case "other":
      return (
        <svg width="24" height="24" className="sm:h-7 sm:w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="5" />
          <line x1="12" y1="2" x2="12" y2="7" />
          <line x1="12" y1="17" x2="12" y2="22" />
          <line x1="4.93" y1="4.93" x2="8.17" y2="8.17" />
          <line x1="15.83" y1="15.83" x2="19.07" y2="19.07" />
        </svg>
      );
  }
}

const OPTIONS: { value: Gender; label: string }[] = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
];

export default function GenderSelector({ value, onChange }: GenderSelectorProps) {
  return (
    <div>
      {/* Section label */}
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-800">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
        Gender
      </div>

      {/* Gender cards */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {OPTIONS.map((opt) => {
          const selected = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={`relative flex flex-col items-center gap-1.5 rounded-xl border-2 px-2 py-3 sm:px-4 sm:py-4 transition-all ${
                selected
                  ? "border-[#1a1a2e] bg-white shadow-sm"
                  : "border-gray-200 bg-white hover:border-gray-300"
              }`}
            >
              {/* Selection dot */}
              {selected && (
                <span className="absolute top-2 right-2 flex h-3.5 w-3.5 sm:h-4 sm:w-4 items-center justify-center rounded-full bg-[#1a1a2e]">
                  <span className="h-1.5 w-1.5 rounded-full bg-white" />
                </span>
              )}

              <GenderIcon gender={opt.value} />
              <span className={`text-xs font-medium ${selected ? "text-gray-900" : "text-gray-500"}`}>
                {opt.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
