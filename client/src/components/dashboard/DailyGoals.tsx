import {
  Beef,
  Droplets,
  Flame,
  Sparkles,
  Utensils,
  Wheat,
  type LucideIcon,
} from "lucide-react";
import { isTargetWithheld } from "../../lib/planView";
import type { Recommendation } from "../../pages/RecommendationPage";

type GoalTone = "amber" | "blue" | "lime" | "mint";

interface Goal {
  label: string;
  target: string;
  tone: GoalTone;
  icon: LucideIcon;
}

const RADIUS = 40;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function extractTarget(source: string | undefined, pattern: RegExp) {
  return source?.match(pattern)?.[0]?.trim() ?? "";
}

function usableTarget(value: string | undefined) {
  const trimmed = value?.trim() ?? "";
  return trimmed && !isTargetWithheld(trimmed) ? trimmed : "";
}

/** Turn the AI nutrition targets into the workspace's daily goal rows. */
function buildPlanGoals(plan: Recommendation): Goal[] {
  const targets = plan.nutritionPlan?.dailyTargets ?? {};
  const entries: Goal[] = [
    {
      label: "Calories",
      target:
        usableTarget(targets.calories) ||
        extractTarget(
          plan.nutritionPlan?.calorieGuidance,
          /\b\d[\d,.]*\s*(?:kcal|calories?)\b/i,
        ),
      tone: "amber",
      icon: Flame,
    },
    {
      label: "Protein",
      target:
        usableTarget(targets.protein) ||
        extractTarget(plan.nutritionPlan?.proteinGuidance, /\b\d[\d,.]*\s*g\b/i),
      tone: "mint",
      icon: Beef,
    },
    {
      label: "Carbs",
      target: usableTarget(targets.carbs),
      tone: "lime",
      icon: Wheat,
    },
    {
      label: "Water",
      target: usableTarget(targets.water),
      tone: "blue",
      icon: Droplets,
    },
  ];

  return entries.filter((entry) => entry.target.length > 0);
}

interface DailyGoalsProps {
  plan: Recommendation;
  onOpenSetup?: () => void;
}

export default function DailyGoals({ plan, onOpenSetup }: DailyGoalsProps) {
  const goals = buildPlanGoals(plan);
  const hasTargets = goals.length > 0;
  const rawTargets = plan.nutritionPlan?.dailyTargets ?? {};
  const targetsWithheld = Object.values(rawTargets).some((value) =>
    isTargetWithheld(value),
  );
  const calculation = plan.nutritionPlan?.calculation;
  const hasCalculation = Boolean(
    calculation?.available &&
      typeof calculation.bmrKcal === "number" &&
      typeof calculation.tdeeKcal === "number" &&
      typeof calculation.caloriesKcal === "number",
  );
  // Nothing has been logged yet when the plan is created, so progress is zero.
  const overall = 0;
  const guidance = plan.nutritionPlan?.calorieGuidance?.trim() ?? "";
  const firstHabit = plan.nutritionPlan?.habits?.[0]?.trim() ?? "";

  return (
    <section
      className="card goals-card"
      id="daily-goals"
      aria-labelledby="daily-goals-title"
    >
      <div className="card-head">
        <div>
          <h2 id="daily-goals-title">Daily goals</h2>
          <p>{hasTargets ? "Calculated from your profile" : "AI nutrition plan"}</p>
        </div>
        <span className="pill pill--lime">
          <Sparkles size={11} aria-hidden="true" />
          Calculated
        </span>
      </div>

      <div className="goals-summary">
        <div
          className="goal-ring"
          role="img"
          aria-label={`${overall}% of daily goals logged`}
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
            <span>logged</span>
          </span>
        </div>

        <div className="goals-summary__copy">
          <h3>
            {targetsWithheld
              ? "Updating nutrition targets"
              : hasTargets
                ? "Your daily targets are ready"
                : "Nutrition guidance from your plan"}
          </h3>
          <p>
            {targetsWithheld
              ? "Recalculating your daily calorie, protein, carb and water numbers from your saved profile."
              : "Follow the targets from your AI plan below. Log your meals and water to track progress."}
          </p>
        </div>
      </div>

      {hasTargets && (
        <div className="goal-list">
          {goals.map(({ label, target, tone, icon: Icon }) => (
            <div key={label} className={`goal goal--${tone}`}>
              <div className="goal__head">
                <span className="goal__icon" aria-hidden="true">
                  <Icon size={13} />
                </span>
                <span className="goal__name">{label}</span>
                <span className="goal__value">
                  <strong>0</strong> / {target}
                </span>
              </div>
              <div
                className="progress"
                role="progressbar"
                aria-label={`${label} goal`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={overall}
              >
                <span style={{ width: `${overall}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {hasCalculation && calculation && (
        <div className="goals-note">
          <span className="goals-note__icon" aria-hidden="true">
            <Sparkles size={14} />
          </span>
          <div className="goals-note__copy">
            <strong>
              Exact calculation breakdown
              {calculation.method ? ` · ${calculation.method}` : ""}
            </strong>
            <p>
              BMR {calculation.bmrKcal?.toLocaleString()} kcal
              {typeof calculation.activityMultiplier === "number" &&
                ` × activity ${calculation.activityMultiplier}`}
              {" "}= TDEE {calculation.tdeeKcal?.toLocaleString()} kcal
              {typeof calculation.goalAdjustmentKcal === "number" &&
                ` · goal adjustment ${
                  calculation.goalAdjustmentKcal >= 0 ? "+" : ""
                }${calculation.goalAdjustmentKcal.toLocaleString()} kcal`}
              {" "}→ {calculation.caloriesKcal?.toLocaleString()} kcal.
            </p>
            <p>
              Protein {calculation.proteinG} g · Carbs {calculation.carbsG} g ·
              Fats {calculation.fatsG} g ={" "}
              {calculation.macroCalories?.toLocaleString()} kcal.
              {typeof calculation.waterMl === "number" &&
                ` Water ${calculation.waterMl.toLocaleString()} ml (${calculation.waterL} L) at 35 ml/kg.`}
            </p>
          </div>
        </div>
      )}

      {targetsWithheld && (
        <div className="goals-note">
          <span className="goals-note__icon" aria-hidden="true">
            <Utensils size={14} />
          </span>
          <div className="goals-note__copy">
            <strong>Refreshing your targets</strong>
            <p>
              Bodiva is recalculating your numeric daily targets from your profile. If
              this does not update, regenerate the plan or update your profile.
            </p>
            {onOpenSetup && (
              <button type="button" className="btn btn-ghost" onClick={onOpenSetup}>
                Update profile
              </button>
            )}
          </div>
        </div>
      )}

      {!hasTargets && !targetsWithheld && !guidance && !firstHabit && (
        <div className="goals-note">
          <span className="goals-note__icon" aria-hidden="true">
            <Utensils size={14} />
          </span>
          <div className="goals-note__copy">
            <strong>No nutrition targets returned</strong>
            <p>Update your profile to generate nutrition targets with your AI plan.</p>
          </div>
        </div>
      )}

      {(guidance || firstHabit) && (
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
