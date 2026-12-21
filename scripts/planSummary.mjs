/**
 * Shared printer for the Setup Profile input, the raw AI plan, and the
 * human-readable workspace summary. Used by:
 *  - scripts/print-plan.mjs (CLI)
 *  - the Vite dev server plugin (real-time terminal output)
 */

const GOAL_LABELS = {
  "lean-fit": "Lean & Fit",
  "muscle-gain": "Muscle Gain",
  "weight-loss": "Weight Loss",
  athletic: "Athletic",
  "build-bulk": "Build Bulk",
};

const ACTIVITY_LABELS = {
  sedentary: "Sedentary",
  "lightly-active": "Lightly Active",
  "moderately-active": "Moderately Active",
  "very-active": "Very Active",
  "extra-active": "Extra Active",
};

function text(value) {
  return typeof value === "string" ? value.trim() : "";
}

function bulletList(items, emptyLabel = "None") {
  if (!items || items.length === 0) return [`  ${emptyLabel}`];
  return items.map((item) => `  - ${text(item)}`);
}

export function printSetupProfileInput(profile) {
  console.log("=== SETUP PROFILE (user input) ===");
  console.log(JSON.stringify(profile, null, 2));
}

export function printAIPlan(plan) {
  console.log("\n=== AI PLAN (raw response) ===");
  console.log(JSON.stringify(plan, null, 2));
}

export function printWorkspaceSummary(profile, plan) {
  console.log("\n=== WORKSPACE VIEW (content derived from the AI plan and setup profile) ===");

  console.log(`\nProfile:`);
  console.log(`  Goal: ${GOAL_LABELS[profile.goal] ?? profile.goal}`);
  console.log(`  Age: ${profile.age} yrs`);
  console.log(`  Height: ${profile.height} ${profile.heightUnit}`);
  console.log(`  Weight: ${profile.weight} ${profile.weightUnit}`);
  console.log(`  Activity level: ${ACTIVITY_LABELS[profile.activityLevel] ?? profile.activityLevel}`);
  if (text(profile.additionalInfo)) console.log(`  Additional information: ${profile.additionalInfo}`);

  console.log(`\nPlan headline: ${text(plan.headline) || "—"}`);
  console.log(`Plan summary: ${text(plan.summary) || "—"}`);

  console.log(`\nWorkout plan: ${text(plan.workoutPlan?.frequency) || "—"}`);
  const sessions = plan.workoutPlan?.sessions ?? [];
  for (let index = 0; index < sessions.length; index += 1) {
    const session = sessions[index];
    console.log(`  Session ${index + 1}: ${text(session.day) || `Day ${index + 1}`} — ${text(session.focus) || "—"}`);
    console.log(`    Duration: ${text(session.duration) || "—"}`);
    const exercises = session.exercises ?? [];
    console.log(`    Exercises (${exercises.length}):`);
    if (exercises.length === 0) console.log("      (none)");
    for (const exercise of exercises) {
      const sets = text(exercise.sets);
      const reps = text(exercise.reps);
      const detail = [sets, reps].filter(Boolean).join(" × ");
      console.log(`      - ${text(exercise.name) || "—"}${detail ? ` (${detail})` : ""}`);
      if (text(exercise.note)) console.log(`          Note: ${text(exercise.note)}`);
    }
  }
  if (text(plan.workoutPlan?.progression)) console.log(`\nWorkout progression: ${text(plan.workoutPlan.progression)}`);

  const nutrition = plan.nutritionPlan ?? {};
  const targets = nutrition.dailyTargets ?? {};
  console.log(`\nNutrition plan:`);
  console.log("  Daily targets:");
  for (const key of ["calories", "protein", "carbs", "fats", "water"]) {
    if (text(targets[key])) console.log(`    - ${key}: ${text(targets[key])}`);
  }
  if (text(nutrition.calorieGuidance)) console.log(`  Calorie guidance: ${text(nutrition.calorieGuidance)}`);
  if (text(nutrition.proteinGuidance)) console.log(`  Protein guidance: ${text(nutrition.proteinGuidance)}`);
  const habits = nutrition.habits ?? [];
  console.log(`  Habits (${habits.length}):`);
  console.log(bulletList(habits, "None").join("\n"));
  const sampleDay = nutrition.sampleDay ?? [];
  console.log(`  Sample day (${sampleDay.length} meals):`);
  console.log(
    bulletList(
      sampleDay.map((meal) => `${text(meal.meal) || "Meal"} — ${text(meal.idea)}`),
      "None",
    ).join("\n"),
  );
  const recoveryTips = plan.recoveryTips ?? [];
  console.log(`\nRecovery tips (${recoveryTips.length}):`);
  console.log(bulletList(recoveryTips, "None").join("\n"));
  if (text(plan.safetyNote)) console.log(`\nSafety note: ${text(plan.safetyNote)}`);
}

export function printPlanToConsole({ profile, plan }) {
  printSetupProfileInput(profile);
  printAIPlan(plan);
  printWorkspaceSummary(profile, plan);
}
