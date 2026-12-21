import { Droplets, Flame, Footprints, type LucideIcon } from "lucide-react";

interface Goal {
  label: string;
  value: string;
  target: string;
  percent: number;
  tone: "amber" | "blue" | "lime";
  icon: LucideIcon;
}

const GOALS: Goal[] = [
  {
    label: "Calories",
    value: "1,840",
    target: "2,400 kcal",
    percent: 77,
    tone: "amber",
    icon: Flame,
  },
  {
    label: "Water",
    value: "2.4",
    target: "3.0 L",
    percent: 80,
    tone: "blue",
    icon: Droplets,
  },
  {
    label: "Steps",
    value: "8,240",
    target: "10,000",
    percent: 82,
    tone: "lime",
    icon: Footprints,
  },
];

const OVERALL = Math.round(
  GOALS.reduce((total, goal) => total + goal.percent, 0) / GOALS.length,
);

const RADIUS = 40;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function DailyGoals() {
  return (
    <section
      className="card goals-card"
      id="daily-goals"
      aria-labelledby="daily-goals-title"
    >
      <div className="card-head">
        <div>
          <h2 id="daily-goals-title">Daily goals</h2>
          <p>Today's targets</p>
        </div>
        <span className="pill pill--muted">Today</span>
      </div>

      <div className="goals-summary">
        <div
          className="goal-ring"
          role="img"
          aria-label={`${OVERALL}% of daily goals complete`}
        >
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <defs>
              <linearGradient id="goal-ring-gradient" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#7fe2bb" />
                <stop offset="100%" stopColor="#0f9a6d" />
              </linearGradient>
            </defs>
            <circle className="goal-ring__track" cx="50" cy="50" r={RADIUS} />
            <circle
              className="goal-ring__value"
              cx="50"
              cy="50"
              r={RADIUS}
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={CIRCUMFERENCE * (1 - OVERALL / 100)}
            />
          </svg>
          <span className="goal-ring__text">
            <strong>{OVERALL}%</strong>
            <span>complete</span>
          </span>
        </div>

        <div className="goals-summary__copy">
          <h3>You're on track</h3>
          <p>
            You've reached <strong>{OVERALL}%</strong> of today's targets. Keep the
            momentum going.
          </p>
        </div>
      </div>

      <div className="goal-list">
        {GOALS.map(({ label, value, target, percent, tone, icon: Icon }) => (
          <div key={label} className={`goal goal--${tone}`}>
            <div className="goal__head">
              <span className="goal__icon" aria-hidden="true">
                <Icon size={13} />
              </span>
              <span className="goal__name">{label}</span>
              <span className="goal__value">
                <strong>{value}</strong> / {target}
              </span>
            </div>
            <div
              className="progress"
              role="progressbar"
              aria-label={`${label} goal`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
            >
              <span style={{ width: `${percent}%` }} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
