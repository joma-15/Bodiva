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

/** Versioned key: plans saved by older builds must not unlock the workspace. */
const STORAGE_KEY = "bodiva.workspace.v2";
const LEGACY_STORAGE_KEYS = ["bodiva.workspace.v1"];

const VALID_GENDERS = ["male", "female", "other"] as const;
const VALID_HEIGHT_UNITS = ["cm", "ft"];
const VALID_WEIGHT_UNITS = ["kg", "lbs"];
const VALID_ACTIVITY_LEVELS = [
  "sedentary",
  "lightly-active",
  "moderately-active",
  "very-active",
  "extra-active",
];
const VALID_GOALS = [
  "lean-fit",
  "muscle-gain",
  "weight-loss",
  "athletic",
  "build-bulk",
];

function asString(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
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
 * Validate a stored or submitted profile. The workspace is only unlocked when
 * a complete, valid profile exists alongside the AI plan.
 */
export function normalizeProfile(raw: unknown): SetupProfile | null {
  const candidate = asRecord(raw);
  if (!candidate) return null;

  const gender = asString(candidate.gender).toLowerCase();
  if (!VALID_GENDERS.includes(gender as (typeof VALID_GENDERS)[number])) {
    return null;
  }

  const ageRaw = asString(candidate.age);
  const age = Number(ageRaw);
  if (!ageRaw || !Number.isFinite(age) || age < 13 || age > 100) return null;

  const heightRaw = asString(candidate.height);
  const height = Number(heightRaw);
  const heightUnit = asString(candidate.heightUnit).toLowerCase();
  if (!heightRaw || !Number.isFinite(height) || !VALID_HEIGHT_UNITS.includes(heightUnit)) {
    return null;
  }
  const heightValid =
    heightUnit === "cm" ? height >= 50 && height <= 300 : height >= 2 && height <= 10;
  if (!heightValid) return null;

  const weightRaw = asString(candidate.weight);
  const weight = Number(weightRaw);
  const weightUnit = asString(candidate.weightUnit).toLowerCase();
  if (
    !weightRaw ||
    !Number.isFinite(weight) ||
    weight < 20 ||
    weight > 700 ||
    !VALID_WEIGHT_UNITS.includes(weightUnit)
  ) {
    return null;
  }

  const activityLevel = asString(candidate.activityLevel).toLowerCase();
  if (!VALID_ACTIVITY_LEVELS.includes(activityLevel)) return null;

  const goal = asString(candidate.goal).toLowerCase();
  if (!VALID_GOALS.includes(goal)) return null;

  return {
    gender: gender as SetupProfile["gender"],
    age: ageRaw,
    height: heightRaw,
    heightUnit,
    weight: weightRaw,
    weightUnit,
    activityLevel,
    goal,
    additionalInfo: asString(candidate.additionalInfo).slice(0, 1000),
  };
}

/**
 * Coerce whatever the AI model returned into the complete `Recommendation`
 * shape the workspace relies on. Missing nutrition or safety sections fall
 * back to safe empty values (never demo data) while an unusable workout plan
 * returns null so the form can ask the user to try again.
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
 * refresh. Anything missing, legacy, corrupt or incomplete falls back to the
 * locked Setup Profile state.
 */
export function loadWorkspace(): StoredWorkspace {
  if (typeof window === "undefined") return { profile: null, plan: null };

  try {
    for (const legacyKey of LEGACY_STORAGE_KEYS) {
      window.localStorage.removeItem(legacyKey);
    }

    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { profile: null, plan: null };

    const parsed = JSON.parse(raw) as Partial<StoredWorkspace> | null;
    const profile = normalizeProfile(parsed?.profile);
    const plan = normalizeRecommendation(parsed?.plan);
    if (!profile || !plan) {
      window.localStorage.removeItem(STORAGE_KEY);
      return { profile: null, plan: null };
    }

    return { profile, plan };
  } catch {
    return { profile: null, plan: null };
  }
}

export function saveWorkspace(workspace: StoredWorkspace): void {
  if (typeof window === "undefined") return;

  try {
    const profile = normalizeProfile(workspace.profile);
    const plan = normalizeRecommendation(workspace.plan);
    if (!profile || !plan) return;

    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 2, profile, plan }),
    );
  } catch {
    /* Storage unavailable (private mode / quota) — workspace stays in memory. */
  }
}
