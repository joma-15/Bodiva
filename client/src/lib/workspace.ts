import type { Recommendation } from "../pages/RecommendationPage";

/** Profile values collected by the Setup Profile form. */
export interface SetupProfile {
  gender: "male" | "female" | "other";
  age: string;
  height: string;
  heightUnit: string;
  weight: string;
  weightUnit: string;
  activityLevel: string;
  goal: string;
  additionalInfo: string;
}

export interface StoredWorkspace {
  profile: SetupProfile | null;
  plan: Recommendation | null;
}

const STORAGE_KEY = "bodiva.workspace.v1";

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => asString(item))
    .filter((item) => item.length > 0);
}

type DailyTargets = {
  calories?: string;
  protein?: string;
  carbs?: string;
  fats?: string;
  water?: string;
};

function normalizeDailyTargets(value: unknown): DailyTargets {
  const raw = asRecord(value);
  const targets: DailyTargets = {};
  if (!raw) return targets;

  for (const key of ["calories", "protein", "carbs", "fats", "water"] as const) {
    const target = asString(raw[key]);
    if (target) targets[key] = target;
  }
  return targets;
}

function normalizeSampleDay(value: unknown): { meal: string; idea: string }[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => asRecord(item))
    .filter((item): item is Record<string, unknown> => item !== null)
    .map((item) => ({
      meal: asString(item.meal) || "Meal",
      idea: asString(item.idea),
    }))
    .filter((item) => item.idea.length > 0);
}

/**
 * Coerce whatever the AI model returned into the complete `Recommendation`
 * shape the workspace and AI Plan page rely on. Missing nutrition or safety
 * sections fall back to safe empty values (the workspace then keeps its
 * default daily targets) while an unusable workout plan returns null so the
 * form can ask the user to try again.
 */
export function normalizeRecommendation(raw: unknown): Recommendation | null {
  const candidate = asRecord(raw);
  if (!candidate) return null;

  const workout = asRecord(candidate.workoutPlan);
  if (!workout) return null;

  const rawSessions = Array.isArray(workout.sessions) ? workout.sessions : [];
  const sessions = rawSessions
    .map((item, sessionIndex) => {
      const session = asRecord(item);
      if (!session) return null;

      const exercises = (Array.isArray(session.exercises) ? session.exercises : [])
        .map((rawExercise) => {
          const exercise = asRecord(rawExercise);
          if (!exercise) return null;
          const name = asString(exercise.name);
          if (!name) return null;

          return {
            name,
            sets: asString(exercise.sets) || "3",
            reps: asString(exercise.reps) || "10-12",
            note: asString(exercise.note),
          };
        })
        .filter((exercise): exercise is NonNullable<typeof exercise> => exercise !== null);

      if (exercises.length === 0) return null;

      return {
        day: asString(session.day) || `Day ${sessionIndex + 1}`,
        focus: asString(session.focus) || "Full-body session",
        duration: asString(session.duration) || "30 min",
        exercises,
      };
    })
    .filter((session): session is NonNullable<typeof session> => session !== null);

  if (sessions.length === 0) return null;

  const nutrition = asRecord(candidate.nutritionPlan) ?? {};
  const frequency =
    asString(workout.frequency) ||
    `${sessions.length} ${sessions.length === 1 ? "session" : "sessions"} per week`;

  return {
    headline: asString(candidate.headline) || "Your Personalized Plan",
    summary:
      asString(candidate.summary) ||
      "Your AI plan is ready. Let's build a healthier, stronger you.",
    workoutPlan: {
      frequency,
      sessions,
      progression: asString(workout.progression),
    },
    nutritionPlan: {
      dailyTargets: normalizeDailyTargets(nutrition.dailyTargets),
      calorieGuidance: asString(nutrition.calorieGuidance),
      proteinGuidance: asString(nutrition.proteinGuidance),
      habits: asStringArray(nutrition.habits),
      sampleDay: normalizeSampleDay(nutrition.sampleDay),
    },
    recoveryTips: asStringArray(candidate.recoveryTips),
    safetyNote: asString(candidate.safetyNote),
  };
}

/**
 * Load the saved profile + AI plan so the workspace keeps its plan after a
 * refresh. Any corrupt or unusable payload silently falls back to the default
 * demo workspace.
 */
export function loadWorkspace(): StoredWorkspace {
  if (typeof window === "undefined") return { profile: null, plan: null };

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { profile: null, plan: null };

    const parsed = JSON.parse(raw) as Partial<StoredWorkspace> | null;
    const plan = normalizeRecommendation(parsed?.plan);
    if (!plan) return { profile: null, plan: null };

    const profile =
      parsed?.profile && typeof parsed.profile === "object"
        ? (parsed.profile as SetupProfile)
        : null;

    return { profile, plan };
  } catch {
    return { profile: null, plan: null };
  }
}

export function saveWorkspace(workspace: StoredWorkspace): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
  } catch {
    /* Storage unavailable (private mode / quota) — workspace stays in memory. */
  }
}
