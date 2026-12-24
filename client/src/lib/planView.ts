import type { Recommendation } from "../pages/RecommendationPage";
import type { SetupProfile } from "./workspace";

export type ActivityType = "workout" | "cardio" | "meal" | "hydration" | "recovery";
export type ActivityTone = "mint" | "lime" | "amber" | "blue" | "violet";

export interface PlanActivity {
  id: string;
  type: ActivityType;
  tone: ActivityTone;
  title: string;
  meta: string;
  value: string;
  time: string;
}

export type NotificationKind = "workout" | "progress" | "hydration";

export interface PlanNotification {
  id: number;
  kind: NotificationKind;
  title: string;
  body: string;
  time: string;
}

export interface ProfileSummary {
  name: string;
  meta: string;
  initials: string;
  title: string;
}

export interface Measurement {
  amount: number;
  display: string;
  unit: string;
}

export interface WeeklyDay {
  day: string;
  minutes: number;
  sessions: number;
}

export const GOAL_LABELS: Record<string, string> = {
  "lose-body-fat": "Lose Body Fat",
  "build-muscle": "Build Muscle",
  "get-lean-defined": "Lean & Defined",
  "improve-strength": "Improve Strength",
  "improve-endurance": "Improve Endurance",
  "overall-fitness": "Overall Fitness",
  "maintain-physique": "Maintain Physique",
  "athletic-performance": "Athletic Performance",
  "lean-fit": "Lean & Fit",
  "muscle-gain": "Muscle Gain",
  "weight-loss": "Weight Loss",
  athletic: "Athletic",
  "build-bulk": "Build Bulk",
};

export const ACTIVITY_LABELS: Record<string, string> = {
  sedentary: "Sedentary",
  "lightly-active": "Lightly Active",
  "moderately-active": "Moderately Active",
  "very-active": "Very Active",
  "extra-active": "Extra Active",
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const WEEKDAY_PATTERNS: [number, RegExp][] = [
  [0, /\b(mon|monday)\b/i],
  [1, /\b(tue|tues|tuesday)\b/i],
  [2, /\b(wed|wednesday)\b/i],
  [3, /\b(thu|thur|thurs|thursday)\b/i],
  [4, /\b(fri|friday)\b/i],
  [5, /\b(sat|saturday)\b/i],
  [6, /\b(sun|sunday)\b/i],
];

/** Spreads non-weekday sessions (e.g. "Day 1") across the week. */
const SESSION_SPREAD: Record<number, number[]> = {
  1: [0],
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 5],
  5: [0, 1, 2, 4, 5],
  6: [0, 1, 2, 3, 4, 5],
  7: [0, 1, 2, 3, 4, 5, 6],
};

/** The backend writes this sentinel when nutrition targets are intentionally withheld. */
export function isTargetWithheld(value: string | undefined): boolean {
  return value?.trim().toLowerCase() === "not calculated";
}

/** Older saved plans may still contain the withheld sentinel and need a refresh. */
export function hasWithheldTargets(plan: Recommendation): boolean {
  const targets = plan.nutritionPlan?.dailyTargets;
  return Boolean(targets && Object.values(targets).some(isTargetWithheld));
}

/** True when a saved plan is missing any numeric daily target. */
export function needsNutritionRefresh(plan: Recommendation): boolean {
  const targets = plan.nutritionPlan?.dailyTargets ?? {};
  const keys = ["calories", "protein", "carbs", "fats", "water"] as const;
  return keys.some((key) => !parseMeasurement(targets[key]));
}

export function parseMeasurement(raw: string | undefined): Measurement | null {
  const text = raw?.trim() ?? "";
  if (!text) return null;

  const match = text.match(/([\d][\d,.]*)\s*([a-zA-Z%]*)/);
  if (!match) return null;

  const amount = Number(match[1].replace(/,/g, ""));
  if (!Number.isFinite(amount)) return null;

  return { amount, display: match[1], unit: match[2] ?? "" };
}

export function extractMeasurement(
  value: string | undefined,
  guidance: string | undefined,
  pattern: RegExp,
): Measurement | null {
  const direct = parseMeasurement(value);
  if (direct) return direct;

  const match = guidance?.match(pattern);
  return match ? parseMeasurement(match[0]) : null;
}

export function parseDurationMinutes(duration: string | undefined): number {
  const raw = duration?.trim() ?? "";
  if (!raw) return 30;

  const range = raw.match(
    /(\d+(?:\.\d+)?)\s*(?:-|–|—|to)\s*(\d+(?:\.\d+)?)\s*(?:m|min|mins|minute|minutes)\b/i,
  );
  if (range) {
    return Math.max(5, Math.round((Number(range[1]) + Number(range[2])) / 2));
  }

  let total = 0;
  const hours = raw.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\b/i);
  if (hours) total += Number(hours[1]) * 60;
  const minutes = raw.match(/(\d+(?:\.\d+)?)\s*(?:m|min|mins|minute|minutes)\b/i);
  if (minutes) total += Number(minutes[1]);

  if (total <= 0) {
    const number = raw.match(/\d+(?:\.\d+)?/);
    if (number) total = Number(number[0]);
  }

  return Math.max(5, Math.round(total || 30));
}

/** Build a Mon–Sun schedule of planned minutes/sessions from the AI workout plan. */
export function buildWeeklySchedule(plan: Recommendation): WeeklyDay[] {
  const schedule: WeeklyDay[] = WEEKDAYS.map((day) => ({
    day,
    minutes: 0,
    sessions: 0,
  }));

  const unplacedMinutes: number[] = [];

  for (const session of plan.workoutPlan?.sessions ?? []) {
    const minutes = parseDurationMinutes(session.duration);
    const weekday = WEEKDAY_PATTERNS.find(([, pattern]) =>
      pattern.test(session.day ?? ""),
    );

    if (weekday) {
      schedule[weekday[0]].minutes += minutes;
      schedule[weekday[0]].sessions += 1;
    } else {
      unplacedMinutes.push(minutes);
    }
  }

  if (unplacedMinutes.length > 0) {
    const freeDays = WEEKDAYS.map((_, index) => index).filter(
      (index) => schedule[index].sessions === 0,
    );
    const spread = SESSION_SPREAD[Math.min(unplacedMinutes.length, 7)] ?? [0];
    const pool =
      freeDays.length >= spread.length
        ? freeDays
        : WEEKDAYS.map((_, index) => index).sort(
            (a, b) =>
              schedule[a].sessions - schedule[b].sessions || a - b,
          );
    const targets = Array.from(
      new Set(spread.map((pos) => pool[Math.min(pos, pool.length - 1)])),
    );

    unplacedMinutes.forEach((minutes, index) => {
      let target = targets[index];
      if (target === undefined) {
        target = WEEKDAYS.map((_, dayIndex) => dayIndex).sort(
          (a, b) =>
            schedule[a].sessions - schedule[b].sessions || a - b,
        )[0];
      }
      schedule[target].minutes += minutes;
      schedule[target].sessions += 1;
    });
  }

  return schedule;
}

/** Turn the AI plan sections into the workspace activity feed entries. */
export function buildRecentActivity(plan: Recommendation): PlanActivity[] {
  const items: PlanActivity[] = [];

  (plan.workoutPlan?.sessions ?? []).forEach((session, index) => {
    const focus = session.focus?.trim() || `Workout session ${index + 1}`;
    const count = session.exercises?.length ?? 0;
    const isCardio =
      /cardio|run|jog|walk|cycl|bike|swim|hiit|aerobic|endurance/i.test(focus);

    items.push({
      id: `workout-${index}`,
      type: isCardio ? "cardio" : "workout",
      tone: isCardio ? "lime" : "mint",
      title: focus,
      meta: `${session.duration?.trim() || "Your pace"} · ${count} ${
        count === 1 ? "exercise" : "exercises"
      }`,
      value: session.day?.trim() || `Day ${index + 1}`,
      time: "Workout plan",
    });
  });

  const water = plan.nutritionPlan?.dailyTargets?.water?.trim();
  if (water) {
    items.push({
      id: "hydration-target",
      type: "hydration",
      tone: "blue",
      title: "Hydration target",
      meta: `Daily water goal · ${water}`,
      value: water,
      time: "Daily target",
    });
  }

  (plan.nutritionPlan?.sampleDay ?? []).forEach((meal, index) => {
    const idea = meal.idea?.trim();
    if (!idea) return;
    items.push({
      id: `meal-${index}`,
      type: "meal",
      tone: "amber",
      title: idea,
      meta: `${meal.meal?.trim() || "Meal"} · from your AI plan`,
      value: meal.meal?.trim() || "Meal",
      time: "Nutrition plan",
    });
  });

  (plan.nutritionPlan?.habits ?? []).forEach((habit, index) => {
    const text = habit?.trim();
    if (!text) return;
    items.push({
      id: `habit-${index}`,
      type: "meal",
      tone: "amber",
      title: text,
      meta: "Daily nutrition habit from your AI plan",
      value: "Habit",
      time: "Nutrition plan",
    });
  });

  (plan.recoveryTips ?? []).forEach((tip, index) => {
    const text = tip?.trim();
    if (!text) return;
    items.push({
      id: `recovery-${index}`,
      type: "recovery",
      tone: "violet",
      title: text,
      meta: "Recovery tip from your AI plan",
      value: "Recovery",
      time: "Daily",
    });
  });

  return items;
}

/** Notifications shown in the top bar, populated from the AI plan. */
export function buildPlanNotifications(plan: Recommendation): PlanNotification[] {
  const sessions = plan.workoutPlan?.sessions ?? [];
  const first = sessions[0];
  const targets = plan.nutritionPlan?.dailyTargets ?? {};

  const result: PlanNotification[] = [];

  if (first) {
    result.push({
      id: 1,
      kind: "workout",
      title: `${first.day?.trim() || "Day 1"} · ${first.focus?.trim() || "Your first session"}`,
      body: `${first.duration?.trim() || "Your pace"} · ${
        first.exercises?.length ?? 0
      } exercises`,
      time: "From your AI plan",
    });
  }

  result.push({
    id: 2,
    kind: "progress",
    title: "Weekly schedule ready",
    body:
      plan.workoutPlan?.frequency?.trim() ||
      `${sessions.length} sessions planned`,
    time: "AI schedule",
  });

  const targetsCopy = [
    targets.calories?.trim() && `${targets.calories.trim()} calories`,
    targets.protein?.trim() && `${targets.protein.trim()} protein`,
    targets.water?.trim() && `${targets.water.trim()} water`,
  ].filter((entry): entry is string => Boolean(entry));

  result.push({
    id: 3,
    kind: "hydration",
    title: "Daily nutrition targets",
    body:
      targetsCopy.length > 0
        ? targetsCopy.join(" · ")
        : plan.nutritionPlan?.calorieGuidance?.trim() ||
          "Open Daily goals to see your AI targets",
    time: "From your AI plan",
  });

  return result;
}

export function buildProfileSummary(
  profile: SetupProfile | null | undefined,
): ProfileSummary {
  if (!profile) {
    return {
      name: "New member",
      meta: "Complete Setup Profile",
      initials: "AI",
      title: "Complete Setup Profile to personalize your workspace",
    };
  }

  const goalLabel = GOAL_LABELS[profile.goal] ?? "Personalized";
  const activityLabel =
    ACTIVITY_LABELS[profile.activityLevel] ?? profile.activityLevel;
  const initials =
    goalLabel
      .split(/\s+/)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "AI";

  return {
    name: goalLabel,
    meta: `${profile.age} yrs · ${activityLabel}`,
    initials,
    title: `${goalLabel} · ${profile.age} yrs · ${profile.height} ${profile.heightUnit} · ${profile.weight} ${profile.weightUnit} · ${activityLabel}`,
  };
}

/** Decorative sparkline pattern derived from the AI-generated content. */
export function sparkFromSeed(seed: string): number[] {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) >>> 0;
  }

  return Array.from({ length: 7 }, (_, index) => {
    hash = (hash * 1664525 + 1013904223 + index * 97) >>> 0;
    return 22 + (hash % 57);
  });
}
