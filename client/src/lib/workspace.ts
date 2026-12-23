import type { Recommendation } from "../pages/RecommendationPage";

/** The browser-side version of the validated API profile. Optional values stay
 * optional: a blank is never converted into a default fact. */
export interface SetupProfile {
  gender: "male" | "female" | "other";
  age: string;
  height: string;
  heightUnit: "cm" | "ft";
  heightFt?: string;
  heightIn?: string;
  weight: string;
  weightUnit: "kg" | "lbs";
  activityLevel: string;
  goal: string;
  targetWeight?: string;
  bodyFatPercent?: string;
  waistCircumferenceCm?: string;
  hipCircumferenceCm?: string;
  physiqueDescription?: string;
  physiqueFocus?: string[];
  recentWeightChange?: string;
  goalPriority?: string;
  targetOutcome?: string;
  desiredTimeline?: string;
  motivation?: string;
  priorityMuscleGroups?: string[];
  enduranceActivities?: string[];
  experienceLevel?: string;
  exerciseHistory?: string;
  structuredProgramExperience?: string;
  consistency?: string;
  techniqueConfidence?: string;
  dailyLifestyle?: string;
  dailySteps?: string;
  sittingHours?: string;
  activeOccupation?: string;
  sportsActivities?: string[];
  workoutLocation?: string;
  equipment?: string[];
  spaceAvailable?: string;
  gymAccess?: string;
  equipmentLimitations?: string;
  dislikedExercises?: string[];
  workoutDaysPerWeek?: string;
  sessionDuration?: string;
  preferredWorkoutTime?: string;
  trainingStyle?: string;
  unavailableDays?: string[];
  healthDisclosure?: string;
  limitationsDescription?: string;
  painfulMovements?: string[];
  professionalRestrictions?: string;
  pregnancyOrBreastfeeding?: boolean;
  eatingDisorderConcern?: boolean;
  sleepHours?: string;
  sleepQuality?: string;
  stressLevel?: string;
  energyLevel?: string;
  recoveryExperience?: string;
  excessiveFatigue?: string;
  eatingPattern?: string[];
  mealsPerDay?: string;
  breakfastHabit?: string;
  sugaryDrinkFrequency?: string;
  fastFoodFrequency?: string;
  vegetableFrequency?: string;
  proteinFoodFrequency?: string;
  waterIntake?: string;
  dietaryPattern?: string;
  allergies?: string[];
  intolerances?: string[];
  avoidedFoods?: string[];
  dislikedFoods?: string[];
  preferredProteins?: string[];
  preferredCarbs?: string[];
  preferredCuisines?: string[];
  cookingAbility?: string;
  cookingEquipment?: string[];
  quickMealsNeeded?: string;
  foodBudget?: string;
  cooksAtHome?: string;
  preparedMeals?: string;
  refrigeration?: string;
  affordableProteinAccess?: string;
  country?: string;
  biggestDifficulty?: string;
  communicationPreference?: string;
  mealVarietyPreference?: string;
  progressionPreference?: string;
  additionalInfo: string;
}

export interface StoredWorkspace { profile: SetupProfile | null; plan: Recommendation | null; }

const STORAGE_KEY = "bodiva.workspace.v3";
const LEGACY_STORAGE_KEYS = ["bodiva.workspace.v1", "bodiva.workspace.v2"];
const ACTIVITY = ["sedentary", "lightly-active", "moderately-active", "very-active", "extra-active"];
const GOAL_MAP: Record<string, string> = {
  "weight-loss": "lose-body-fat", "muscle-gain": "build-muscle", "lean-fit": "get-lean-defined",
  athletic: "athletic-performance", "build-bulk": "build-muscle",
};
const GOALS = ["lose-body-fat", "build-muscle", "get-lean-defined", "improve-strength", "improve-endurance", "overall-fitness", "maintain-physique", "athletic-performance"];

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}
function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : typeof value === "number" && Number.isFinite(value) ? String(value) : "";
}
function asStrings(value: unknown): string[] {
  return Array.isArray(value) ? value.map(asString).filter(Boolean).slice(0, 20) : [];
}
function optionalStrings(raw: Record<string, unknown>, keys: readonly string[], destination: Record<string, unknown>) {
  keys.forEach((key) => { const value = asStrings(raw[key]); if (value.length) destination[key] = value; });
}
function optionalText(raw: Record<string, unknown>, keys: readonly string[], destination: Record<string, unknown>) {
  keys.forEach((key) => { const value = asString(raw[key]); if (value) destination[key] = value.slice(0, 1000); });
}

export function normalizeProfile(raw: unknown): SetupProfile | null {
  const candidate = asRecord(raw);
  if (!candidate) return null;
  const gender = asString(candidate.gender).toLowerCase();
  const age = Number(asString(candidate.age));
  const height = Number(asString(candidate.height));
  const weight = Number(asString(candidate.weight));
  const heightUnit = asString(candidate.heightUnit).toLowerCase();
  const weightUnit = asString(candidate.weightUnit).toLowerCase();
  const activityLevel = asString(candidate.activityLevel).toLowerCase();
  const rawGoal = asString(candidate.goal).toLowerCase();
  const goal = GOAL_MAP[rawGoal] ?? rawGoal;
  const heightValid = heightUnit === "cm" ? height >= 50 && height <= 300 : height >= 2 && height <= 10;
  if (!(gender === "male" || gender === "female" || gender === "other") || !Number.isInteger(age) || age < 18 || age > 100 || !heightValid || !["kg", "lbs"].includes(weightUnit) || weight < 20 || weight > 700 || !ACTIVITY.includes(activityLevel) || !GOALS.includes(goal)) return null;
  const profile: Record<string, unknown> = { gender, age: String(age), height: String(height), heightUnit, weight: String(weight), weightUnit, activityLevel, goal, additionalInfo: asString(candidate.additionalInfo).slice(0, 1000) };
  optionalText(candidate, ["heightFt", "heightIn", "targetWeight", "bodyFatPercent", "waistCircumferenceCm", "hipCircumferenceCm", "physiqueDescription", "recentWeightChange", "goalPriority", "targetOutcome", "desiredTimeline", "motivation", "experienceLevel", "exerciseHistory", "structuredProgramExperience", "consistency", "techniqueConfidence", "dailyLifestyle", "dailySteps", "sittingHours", "activeOccupation", "workoutLocation", "spaceAvailable", "gymAccess", "equipmentLimitations", "workoutDaysPerWeek", "sessionDuration", "preferredWorkoutTime", "trainingStyle", "healthDisclosure", "limitationsDescription", "professionalRestrictions", "sleepHours", "sleepQuality", "stressLevel", "energyLevel", "recoveryExperience", "excessiveFatigue", "mealsPerDay", "breakfastHabit", "sugaryDrinkFrequency", "fastFoodFrequency", "vegetableFrequency", "proteinFoodFrequency", "waterIntake", "dietaryPattern", "cookingAbility", "quickMealsNeeded", "foodBudget", "cooksAtHome", "preparedMeals", "refrigeration", "affordableProteinAccess", "country", "biggestDifficulty", "communicationPreference", "mealVarietyPreference", "progressionPreference"], profile);
  optionalStrings(candidate, ["physiqueFocus", "priorityMuscleGroups", "enduranceActivities", "sportsActivities", "equipment", "dislikedExercises", "unavailableDays", "painfulMovements", "eatingPattern", "allergies", "intolerances", "avoidedFoods", "dislikedFoods", "preferredProteins", "preferredCarbs", "preferredCuisines", "cookingEquipment"], profile);
  if (typeof candidate.pregnancyOrBreastfeeding === "boolean") profile.pregnancyOrBreastfeeding = candidate.pregnancyOrBreastfeeding;
  if (typeof candidate.eatingDisorderConcern === "boolean") profile.eatingDisorderConcern = candidate.eatingDisorderConcern;
  return profile as unknown as SetupProfile;
}

function normalizeTargets(value: unknown): Recommendation["nutritionPlan"]["dailyTargets"] {
  const raw = asRecord(value) ?? {}; const result: Record<string, string> = {};
  ["calories", "protein", "carbs", "fats", "water"].forEach((key) => { const text = asString(raw[key]); if (text) result[key] = text; });
  return result;
}

function normalizeCalculation(value: unknown): Recommendation["nutritionPlan"]["calculation"] {
  const raw = asRecord(value); if (!raw) return undefined;
  const result: Record<string, unknown> = {};
  if (typeof raw.available === "boolean") result.available = raw.available;
  if (typeof raw.method === "string") result.method = raw.method;
  if (typeof raw.reason === "string") result.reason = raw.reason;
  ["activityMultiplier", "bmrKcal", "tdeeKcal", "goalAdjustmentKcal", "caloriesKcal", "proteinG", "carbsG", "fatsG", "macroCalories", "waterMl", "waterL"].forEach((key) => {
    const number = raw[key];
    if (typeof number === "number" && Number.isFinite(number)) result[key] = number;
  });
  return result as Recommendation["nutritionPlan"]["calculation"];
}

export function normalizeRecommendation(raw: unknown): Recommendation | null {
  const candidate = asRecord(raw); const workout = candidate && asRecord(candidate.workoutPlan);
  if (!candidate || !workout || !Array.isArray(workout.sessions)) return null;
  const sessions = workout.sessions.map((rawSession, index) => {
    const session = asRecord(rawSession); if (!session || !Array.isArray(session.exercises)) return null;
    const exercises = session.exercises.map((rawExercise) => {
      const exercise = asRecord(rawExercise); const name = exercise && asString(exercise.name); if (!exercise || !name) return null;
      return { name, sets: asString(exercise.sets) || "—", reps: asString(exercise.reps) || "—", note: asString(exercise.note) || asString(exercise.rest), primaryMuscles: asStrings(exercise.primaryMuscles), secondaryMuscles: asStrings(exercise.secondaryMuscles), rest: asString(exercise.rest), difficulty: asString(exercise.difficulty), equipment: Array.isArray(exercise.equipment) ? asStrings(exercise.equipment) : asString(exercise.equipment) ? [asString(exercise.equipment)] : [], instructions: asStrings(exercise.instructions), techniqueGuidance: asStrings(exercise.techniqueGuidance), commonMistakes: asStrings(exercise.commonMistakes), easierAlternative: asString(exercise.easierAlternative), harderAlternative: asString(exercise.harderAlternative) };
    }).filter((exercise): exercise is NonNullable<typeof exercise> => exercise !== null);
    return exercises.length ? { day: asString(session.day) || `Day ${index + 1}`, focus: asString(session.focus) || "Workout session", duration: asString(session.duration) || "Your pace", warmup: asStrings(session.warmup), cooldown: asStrings(session.cooldown), exercises } : null;
  }).filter((session): session is NonNullable<typeof session> => session !== null);
  if (!sessions.length) return null;
  const nutrition = asRecord(candidate.nutritionPlan) ?? {};
  const sampleDay = Array.isArray(nutrition.sampleDay) ? nutrition.sampleDay.map((rawMeal) => { const meal = asRecord(rawMeal); if (!meal) return null; const idea = asString(meal.idea); return idea ? { meal: asString(meal.meal) || "Meal", idea, ingredients: Array.isArray(meal.ingredients) ? meal.ingredients.map(asRecord).filter((ingredient): ingredient is Record<string, unknown> => ingredient !== null).map((ingredient) => ({ name: asString(ingredient.name), portion: asString(ingredient.portion) })).filter((ingredient) => ingredient.name) : [], estimatedCalories: asString(meal.estimatedCalories), protein: asString(meal.protein), carbs: asString(meal.carbs), fats: asString(meal.fats), preparation: asString(meal.preparation), affordableAlternative: asString(meal.affordableAlternative) } : null; }).filter((meal): meal is NonNullable<typeof meal> => meal !== null) : [];
  return { headline: asString(candidate.headline) || "Your Personalized Plan", summary: asString(candidate.summary) || "Your plan is ready.", workoutPlan: { frequency: asString(workout.frequency) || `${sessions.length} sessions per week`, sessions, progression: asString(workout.progression) }, nutritionPlan: { dailyTargets: normalizeTargets(nutrition.dailyTargets), calculation: normalizeCalculation(nutrition.calculation), calorieGuidance: asString(nutrition.calorieGuidance), proteinGuidance: asString(nutrition.proteinGuidance), habits: asStrings(nutrition.habits), sampleDay }, recoveryTips: asStrings(candidate.recoveryTips), safetyNote: asString(candidate.safetyNote) };
}

export function loadWorkspace(): StoredWorkspace {
  if (typeof window === "undefined") return { profile: null, plan: null };
  try {
    const key = [STORAGE_KEY, ...LEGACY_STORAGE_KEYS].find((item) => window.localStorage.getItem(item));
    if (!key) return { profile: null, plan: null };
    const parsed = JSON.parse(window.localStorage.getItem(key) || "null") as Partial<StoredWorkspace> | null;
    const profile = normalizeProfile(parsed?.profile); const plan = normalizeRecommendation(parsed?.plan);
    LEGACY_STORAGE_KEYS.forEach((legacy) => window.localStorage.removeItem(legacy));
    if (!profile || !plan) { window.localStorage.removeItem(STORAGE_KEY); return { profile: null, plan: null }; }
    if (key !== STORAGE_KEY) window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 3, profile, plan }));
    return { profile, plan };
  } catch { return { profile: null, plan: null }; }
}

export function saveWorkspace(workspace: StoredWorkspace): void {
  if (typeof window === "undefined") return;
  try { const profile = normalizeProfile(workspace.profile); const plan = normalizeRecommendation(workspace.plan); if (profile && plan) window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 3, profile, plan })); } catch { /* Storage may be unavailable. */ }
}
