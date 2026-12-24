import { useEffect, useState } from "react";
import type { NavKey } from "./components/dashboard/Sidebar";
import { needsNutritionRefresh } from "./lib/planView";
import {
  loadWorkspace,
  normalizeRecommendation,
  saveWorkspace,
  type SetupProfile,
} from "./lib/workspace";
import DashboardPage from "./pages/DashboardPage";
import type { Recommendation } from "./pages/RecommendationPage";
import SetupProfilePage from "./pages/SetupProfilePage";

type View = "dashboard" | "setup";

const PAGE_TITLES: Record<View, string> = {
  dashboard: "Bodiva — Dashboard",
  setup: "Bodiva — Setup Profile",
};

export default function App() {
  const [initialWorkspace] = useState(loadWorkspace);
  const [plan, setPlan] = useState<Recommendation | null>(initialWorkspace.plan);
  const [profile, setProfile] = useState<SetupProfile | null>(
    initialWorkspace.profile,
  );
  const [view, setView] = useState<View>(
    initialWorkspace.plan && initialWorkspace.profile ? "dashboard" : "setup",
  );
  const [arrivalToast, setArrivalToast] = useState<string | null>(null);
  const [pendingSection, setPendingSection] = useState<NavKey | null>(null);

  const hasWorkspace = plan !== null && profile !== null;

  useEffect(() => {
    document.title = PAGE_TITLES[view];
  }, [view]);

  useEffect(() => {
    if (!plan || !profile || !needsNutritionRefresh(plan)) return;
    let cancelled = false;

    (async () => {
      try {
        const response = await fetch("/api/v1/nutrition-targets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(profile),
        });
        const body = await response.json().catch(() => null);
        if (!response.ok || !body?.data || cancelled) return;
        const refreshed = normalizeRecommendation({
          ...plan,
          nutritionPlan: { ...plan.nutritionPlan, ...body.data },
        });
        if (!refreshed || needsNutritionRefresh(refreshed)) return;
        setPlan(refreshed);
        saveWorkspace({ profile, plan: refreshed });
      } catch {
        // Keep the existing workspace if the background refresh is unavailable.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [plan, profile]);

  function scrollToTop() {
    window.scrollTo({ top: 0, left: 0 });
  }

  function openSetup() {
    setArrivalToast(null);
    setPendingSection(null);
    setView("setup");
    scrollToTop();
  }

  function openDashboard(section?: NavKey) {
    if (!plan || !profile) return;
    const target = section && section !== "overview" ? section : null;
    setArrivalToast(null);
    setPendingSection(target);
    setView("dashboard");
    if (!target) scrollToTop();
  }

  function handleShellNavigate(key: NavKey) {
    if (!plan || !profile) return;
    openDashboard(key);
  }

  function handleRecommendationReady(
    nextPlan: Recommendation,
    nextProfile: SetupProfile,
  ) {
    setPlan(nextPlan);
    setProfile(nextProfile);
    saveWorkspace({ plan: nextPlan, profile: nextProfile });
    fetch("/print-plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profile: nextProfile, plan: nextPlan }),
    }).catch(() => {});
    setPendingSection(null);
    setArrivalToast("AI plan created — your workspace is ready.");
    setView("dashboard");
    scrollToTop();
  }

  if (view === "dashboard" && plan && profile) {
    return (
      <DashboardPage
        plan={plan}
        profile={profile}
        onOpenSetup={openSetup}
        initialToast={arrivalToast}
        onInitialToastShown={() => setArrivalToast(null)}
        initialSection={pendingSection}
      />
    );
  }

  return (
    <SetupProfilePage
      onRecommendationReady={handleRecommendationReady}
      onOpenSetup={openSetup}
      hasPlan={hasWorkspace}
      plan={plan}
      profile={profile}
      onNavigate={handleShellNavigate}
      initialProfile={profile}
    />
  );
}
