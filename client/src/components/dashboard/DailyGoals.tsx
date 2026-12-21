import {
  Beef,
  Droplets,
  Flame,
  Footprints,
  Sparkles,
  Utensils,
  Wheat,
  type LucideIcon,
} from "lucide-react";
import type { Recommendation } from "../../pages/RecommendationPage";

type GoalTone = "amber" | "blue" | "lime" | "mint";

interface Goal {
  label: string;
  value: string;
  target: string;
  percent: number;
  tone: GoalTone;
  icon: LucideIcon;
}

const DEFAULT_GOALS: Goal[] = [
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

const RADIUS = 40;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function parseQuantity(raw: string) {
  const match = raw.match(/([\d][\d,.]*)\s*([a-zA-Z%]*)/);
  if (!match) return null;

  const amount = Number(match[1].replace(/,/g, ""));
  if (!Number.isFinite(amount)) return null;

  return { amount, unit: match[2] ?? "" };
}

function consumedAmount(raw: string, percent: number) {
  const parsed = parseQuantity(raw);
  if (!parsed) return null;

  const consumed = (parsed.amount * percent) / 100;
  if (parsed.amount < 10) return consumed.toFixed(1);
  return new Intl.NumberFormat("en-US").format(Math.round(consumed));
}

function extractTarget(source: string | undefined, pattern: RegExp) {
  return source?.match(pattern)?.[0]?.trim() ?? "";
}

/** Turn the AI nutrition targets into the workspace's daily goal rows. */
function buildPlanGoals(plan: Recommendation): Goal[] {
  const targets = plan.nutritionPlan?.dailyTargets ?? {};
  const entries: {
    label: string;
    raw: string;
    percent: number;
    tone: GoalTone;
    icon: LucideIcon;
  }[] = [
    {
      label: "Calories",
      raw:
        targets.calories?.trim() ||
        extractTarget(
          plan.nutritionPlan?.calorieGuidance,
          /\b\d[\d,.]*\s*(?:kcal|calories?)\b/i,
        ),
      percent: 77,
      tone: "amber",
      icon: Flame,
    },
    {
      label: "Protein",
      raw:
        targets.protein?.trim() ||
        extractTarget(plan.nutritionPlan?.proteinGuidance, /\b\d[\d,.]*\s*g\b/i),
      percent: 82,
      tone: "mint",
      icon: Beef,
    },
    {
      label: "Carbs",
      raw: targets.carbs?.trim() || "",
      percent: 81,
      tone: "lime",
      icon: Wheat,
    },
    {
      label: "Water",
      raw: targets.water?.trim() || "",
      percent: 80,
      tone: "blue",
      icon: Droplets,
    },
  ];

  return entries
    .filter((entry) => entry.raw.length > 0)
    .map((entry) => ({
      label: entry.label,
      value: consumedAmount(entry.raw, entry.percent) ?? "—",
      target: entry.raw,
      percent: entry.percent,
      tone: entry.tone,
      icon: entry.icon,
    }));
}

interface DailyGoalsProps {
  plan?: Recommendation | null;
}

export default function DailyGoals({ plan }: DailyGoalsProps) {
  const planGoals = plan ? buildPlanGoals(plan) : [];
  const usingPlan = planGoals.length > 0;
  const goals = usingPlan ? planGoals : DEFAULT_GOALS;
  const overall = Math.round(
    goals.reduce((total, goal) => total + goal.percent, 0) / goals.length,
  );
  const guidance = plan?.nutritionPlan?.calorieGuidance?.trim() ?? "";
  const firstHabit = plan?.nutritionPlan?.habits?.[0]?.trim() ?? "";

  return (
    <section
      className="card goals-card"
      id="daily-goals"
      aria-labelledby="daily-goals-title"
    >
      <div className="card-head">
        <div>
          <h2 id="daily-goals-title">Daily goals</h2>
          <p>{usingPlan ? "Targets from your AI plan" : "Today's targets"}</p>
        </div>
        {usingPlan ? (
          <span className="pill pill--lime">
            <Sparkles size={11} aria-hidden="true" />
            AI plan
          </span>
        ) : (
          <span className="pill pill--muted">Today</span>
        )}
      </div>

      <div className="goals-summary">
        <div
          className="goal-ring"
          role="img"
          aria-label={`${overall}% of daily goals complete`}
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
              strokeDashoffset={CIRCUMFERENCE * (1 - overall / 100)}
            />
          </svg>
          <span className="goal-ring__text">
            <strong>{overall}%</strong>
            <span>complete</span>
          </span>
        </div>

        <div className="goals-summary__copy">
          <h3>You're on track</h3>
          <p>
            You've reached <strong>{overall}%</strong> of today's targets. Keep the
            momentum going.
          </p>
        </div>
      </div>

      <div className="goal-list">
        {goals.map(({ label, value, target, percent, tone, icon: Icon }) => (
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

      {plan && (guidance || firstHabit) && (
        <div className="goals-note">
          <span className="goals-note__icon" aria-hidden="true">
            <Utensils size={14} />
          </span>
          <div className="goals-note__copy">
            <strong>From your AI plan</strong>
            {guidance && <p>{guidance}</p>}
            {firstHabit && <p className="goals-note__habit">Daily habit · {firstHabit}</p>}
          </div>
        </div>
      )}
    </section>
  );
}
