import { Check, UserRound } from "lucide-react";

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
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="10" cy="14" r="5" />
          <line x1="19" y1="5" x2="13.6" y2="10.4" />
          <polyline points="19 5 19 10" />
          <polyline points="14 5 19 5" />
        </svg>
      );
    case "female":
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="9" r="5" />
          <line x1="12" y1="14" x2="12" y2="22" />
          <line x1="9" y1="19" x2="15" y2="19" />
        </svg>
      );
    case "other":
      return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
    <div className="setup-section">
      <div className="setup-label">
        <span className="setup-label__icon" aria-hidden="true">
          <UserRound size={15} />
        </span>
        <span>Gender</span>
      </div>

      <div className="choice-grid choice-grid--gender" role="group" aria-label="Gender">
        {OPTIONS.map((opt) => {
          const selected = value === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              aria-pressed={selected}
              className={`choice-card${selected ? " is-selected" : ""}`}
            >
              {selected && (
                <span className="choice-card__check" aria-hidden="true">
                  <Check size={11} strokeWidth={3} />
                </span>
              )}
              <span className="choice-card__icon">
                <GenderIcon gender={opt.value} />
              </span>
              <span className="choice-card__label">{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
