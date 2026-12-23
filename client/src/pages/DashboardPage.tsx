import { useEffect, useState } from "react";
import { CalendarDays, Droplets, Flame, Plus, Sparkles, Timer, Zap } from "lucide-react";
import AppFrame from "../components/dashboard/AppFrame";
import DailyGoals from "../components/dashboard/DailyGoals";
import RecentActivity from "../components/dashboard/RecentActivity";
import type { NavKey } from "../components/dashboard/Sidebar";
import StatCard from "../components/dashboard/StatCard";
import TodaysWorkout from "../components/dashboard/TodaysWorkout";
import WeeklyActivity from "../components/dashboard/WeeklyActivity";
import {
  buildRecentActivity,
  buildWeeklySchedule,
  extractMeasurement,
  GOAL_LABELS,
  isTargetWithheld,
  sparkFromSeed,
} from "../lib/planView";
import type { SetupProfile } from "../lib/workspace";
import type { Recommendation } from "./RecommendationPage";

const SECTION_IDS: Record<NavKey, string> = {
  overview: "overview",
  workouts: "today-workout",
  nutrition: "daily-goals",
  progress: "weekly-activity",
  activity: "recent-activity",
};

const NAV_LABELS: Record<NavKey, string> = {
  overview: "Overview",
  workouts: "Workouts",
  nutrition: "Nutrition",
  progress: "Progress",
  activity: "Activity",
};

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

interface DashboardPageProps {
  plan: Recommendation;
  profile: SetupProfile;
  onOpenSetup: () => void;
  initialToast?: string | null;
  onInitialToastShown?: () => void;
  initialSection?: NavKey | null;
}

export default function DashboardPage({
  plan,
  profile,
  onOpenSetup,
  initialToast,
  onInitialToastShown,
  initialSection,
}: DashboardPageProps) {
  const [activeNav, setActiveNav] = useState<NavKey>(
    initialSection && initialSection !== "overview" ? initialSection : "overview",
  );
  const [searchQuery, setSearchQuery] = useState("");

  const now = new Date();
  const sessions = plan.workoutPlan?.sessions ?? [];
  const targets = plan.nutritionPlan?.dailyTargets;
  const schedule = buildWeeklySchedule(plan);
  const weeklyMinutes = schedule.reduce((sum, day) => sum + day.minutes, 0);
  const avgMinutes = sessions.length ? Math.round(weeklyMinutes / sessions.length) : 0;
  const nutritionText = [
    plan.nutritionPlan?.calorieGuidance,
    plan.nutritionPlan?.proteinGuidance,
    ...(plan.nutritionPlan?.habits ?? []),
  ]
    .filter(Boolean)
    .join(" ");
  const goalLabel = GOAL_LABELS[profile.goal] ?? "Goal";

  const calories = extractMeasurement(
    targets?.calories,
    plan.nutritionPlan?.calorieGuidance,
    /\b\d[\d,.]*\s*(?:kcal|calories?)\b/i,
  );
  const protein = extractMeasurement(
    targets?.protein,
    plan.nutritionPlan?.proteinGuidance,
    /\b\d[\d,.]*\s*g\b/i,
  );
  const water = extractMeasurement(
    targets?.water,
    nutritionText,
    /\b\d[\d,.]*\s*(?:l|liters?|litres?|ml)\b/i,
  );
  const caloriesWithheld = isTargetWithheld(targets?.calories);
  const proteinWithheld = isTargetWithheld(targets?.protein);
  const waterWithheld = isTargetWithheld(targets?.water);

  const stats = [
    {
      id: "calories",
      label: "Daily calories",
      value: calories?.display ?? (caloriesWithheld ? "Withheld" : "—"),
      unit: calories?.unit || (caloriesWithheld ? "" : "kcal"),
      tone: "amber" as const,
      change: caloriesWithheld ? "Not calculated" : "Calculated",
      hint: caloriesWithheld ? "Update profile for targets" : `${goalLabel} plan`,
      icon: <Flame size={19} strokeWidth={2.2} />,
      spark: sparkFromSeed(`${plan.headline}-calories`),
    },
    {
      id: "minutes",
      label: "Weekly active time",
      value: formatNumber(weeklyMinutes),
      unit: "min",
      tone: "mint" as const,
      change: `${sessions.length} sessions`,
      hint: avgMinutes ? `~${avgMinutes} min per session` : "Planned by AI",
      icon: <Timer size={19} strokeWidth={2.2} />,
      spark: schedule.map((day) => Math.max(day.minutes, 4)),
    },
    {
      id: "water",
      label: "Daily water",
      value: water?.display ?? (waterWithheld ? "Withheld" : "—"),
      unit: water?.unit || (waterWithheld ? "" : "L"),
      tone: "blue" as const,
      change: waterWithheld ? "Not calculated" : "Calculated",
      hint: waterWithheld ? "Update profile for targets" : "Hydration goal",
      icon: <Droplets size={19} strokeWidth={2.2} />,
      spark: sparkFromSeed(`${plan.headline}-water`),
    },
    {
      id: "protein",
      label: "Daily protein",
      value: protein?.display ?? (proteinWithheld ? "Withheld" : "—"),
      unit: protein?.unit || (proteinWithheld ? "" : "g"),
      tone: "lime" as const,
      change: proteinWithheld ? "Not calculated" : "Calculated",
      hint: proteinWithheld ? "Update profile for targets" : "Protein goal",
      icon: <Zap size={19} strokeWidth={2.2} />,
      spark: sparkFromSeed(`${plan.headline}-protein`),
    },
  ];

  useEffect(() => {
    if (!initialSection || initialSection === "overview") return;
    const timer = window.setTimeout(() => {
      document
        .getElementById(SECTION_IDS[initialSection])
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 160);
    return () => window.clearTimeout(timer);
  }, [initialSection]);

  function handleNavigate(key: NavKey) {
    setActiveNav(key);

    if (key === "overview") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    document
      .getElementById(SECTION_IDS[key])
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <AppFrame
      activeNav={activeNav}
      hasPlan
      plan={plan}
      profile={profile}
      breadcrumbs={{ parent: "Dashboard", current: NAV_LABELS[activeNav] }}
      onNavigate={handleNavigate}
      onOpenSetup={onOpenSetup}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      initialToast={initialToast}
      onInitialToastShown={onInitialToastShown}
    >
      {(showToast) => (
        <main className="dashboard-main" id="overview">
          <header className="page-head">
            <div className="page-head__copy">
              <span className="plan-pill">
                <Sparkles size={13} aria-hidden="true" />
                Your Personalized Plan
              </span>
              <h1>{plan.headline?.trim() || "Your Fitness Journey Starts Here"}</h1>
              <p className="page-head__subtitle">
                {plan.summary?.trim() ||
                  "Your AI plan is ready. Let's build a healthier, stronger you."}
              </p>
            </div>

            <div className="page-head__actions">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => handleNavigate("workouts")}
              >
                <CalendarDays size={15} aria-hidden="true" />
                View plan
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => showToast("Workout logged. Great work today!")}
              >
                <Plus size={16} strokeWidth={2.5} aria-hidden="true" />
                Log workout
              </button>
            </div>
          </header>

          <section className="stats-grid" aria-label="Key metrics">
            {stats.map((stat) => (
              <StatCard key={stat.id} {...stat} />
            ))}
          </section>

          <div className="dashboard-grid">
            <div className="dashboard-column">
              <WeeklyActivity plan={plan} />
              <RecentActivity
                activities={buildRecentActivity(plan)}
                searchQuery={searchQuery}
                onClearSearch={() => setSearchQuery("")}
              />
            </div>

            <div className="dashboard-column dashboard-side">
              <TodaysWorkout
                plan={plan}
                onStart={() => showToast("Workout started. Have a strong session!")}
              />
              <DailyGoals plan={plan} onOpenSetup={onOpenSetup} />
            </div>
          </div>

          <footer className="dashboard-footer">
            <span>© {now.getFullYear()} Bodiva. Built for your best self.</span>
            <span className="footer-status">All systems operational</span>
          </footer>
        </main>
      )}
    </AppFrame>
  );
}
