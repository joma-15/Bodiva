import {
  Check,
  Dumbbell,
  Flame,
  HeartPulse,
  Info,
  Target,
  TrendingUp,
  Zap,
  type LucideIcon,
} from "lucide-react";

/** Goal options the user can pick from. */
const GOALS: { id: string; label: string; icon: LucideIcon }[] = [
  { id: "lean-fit", label: "Lean & Fit", icon: HeartPulse },
  { id: "muscle-gain", label: "Muscle Gain", icon: Dumbbell },
  { id: "weight-loss", label: "Weight Loss", icon: Flame },
  { id: "athletic", label: "Athletic", icon: Zap },
  { id: "build-bulk", label: "Build Bulk", icon: TrendingUp },
];

interface GoalSelectorProps {
  value: string;
  onChange: (goalId: string) => void;
}

export default function GoalSelector({ value, onChange }: GoalSelectorProps) {
  return (
    <div className="setup-section">
      <div className="setup-label">
        <span className="setup-label__icon" aria-hidden="true">
          <Target size={15} />
        </span>
        <span>Your Goal</span>
        <span
          className="setup-label__hint"
          title="Pick the outcome you care about most — your AI plan is built around it."
        >
          <Info size={13} />
        </span>
      </div>

      <div className="choice-grid choice-grid--goals" role="group" aria-label="Your goal">
        {GOALS.map((goal) => {
          const selected = value === goal.id;
          const Icon = goal.icon;

          return (
            <button
              key={goal.id}
              type="button"
              onClick={() => onChange(goal.id)}
              aria-pressed={selected}
              className={`goal-card${selected ? " is-selected" : ""}`}
            >
              {selected && (
                <span className="goal-card__check" aria-hidden="true">
                  <Check size={11} strokeWidth={3} />
                </span>
              )}

              <span className="goal-card__art" aria-hidden="true">
                <Icon size={24} strokeWidth={1.7} />
              </span>

              <span className="goal-card__label">{goal.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
