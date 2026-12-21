import { useEffect, useState } from "react";
import type { NavKey } from "./components/dashboard/Sidebar";
import { loadWorkspace, saveWorkspace, type SetupProfile } from "./lib/workspace";
import DashboardPage from "./pages/DashboardPage";
import PlanPage from "./pages/PlanPage";
import type { Recommendation } from "./pages/RecommendationPage";
import SetupProfilePage from "./pages/SetupProfilePage";

type View = "dashboard" | "setup" | "plan";

const PAGE_TITLES: Record<View, string> = {
  dashboard: "Bodiva — Dashboard",
  setup: "Bodiva — Setup Profile",
  plan: "Bodiva — Your Personalized Plan",
};

export default function App() {
  const [initialWorkspace] = useState(loadWorkspace);
  const [view, setView] = useState<View>("dashboard");
  const [plan, setPlan] = useState<Recommendation | null>(initialWorkspace.plan);
  const [profile, setProfile] = useState<SetupProfile | null>(
    initialWorkspace.profile,
  );
  const [arrivalToast, setArrivalToast] = useState<string | null>(null);
  const [pendingSection, setPendingSection] = useState<NavKey | null>(null);

  useEffect(() => {
    document.title = PAGE_TITLES[view];
  }, [view]);

  function scrollToTop() {
    window.scrollTo({ top: 0, left: 0 });
  }

  function openSetup() {
    setArrivalToast(null);
    setPendingSection(null);
    setView("setup");
    scrollToTop();
  }

  function openPlan() {
    if (!plan) return;
    setArrivalToast(null);
    setPendingSection(null);
    setView("plan");
    scrollToTop();
  }

  function openDashboard(section?: NavKey) {
    const target = section && section !== "overview" ? section : null;
    setArrivalToast(null);
    setPendingSection(target);
    setView("dashboard");
    if (!target) scrollToTop();
  }

  function handleShellNavigate(key: NavKey) {
    openDashboard(key);
  }

  function handleRecommendationReady(
    nextPlan: Recommendation,
    nextProfile: SetupProfile,
  ) {
    setPlan(nextPlan);
    setProfile(nextProfile);
    saveWorkspace({ plan: nextPlan, profile: nextProfile });
    setPendingSection(null);
    setArrivalToast("AI plan created — your workspace is ready.");
    setView("dashboard");
    scrollToTop();
  }

  if (view === "dashboard") {
    return (
      <DashboardPage
        plan={plan}
        onOpenSetup={openSetup}
        onViewPlan={openPlan}
        initialToast={arrivalToast}
        onInitialToastShown={() => setArrivalToast(null)}
        initialSection={pendingSection}
      />
    );
  }

  if (view === "setup" || !plan) {
    return (
      <SetupProfilePage
        onRecommendationReady={handleRecommendationReady}
        onOpenSetup={openSetup}
        onViewPlan={plan ? openPlan : undefined}
        hasPlan={plan !== null}
        onNavigate={handleShellNavigate}
        initialProfile={profile}
      />
    );
  }

  return (
    <PlanPage
      plan={plan}
      onStartOver={openSetup}
      onOpenSetup={openSetup}
      onNavigate={handleShellNavigate}
    />
  );
}
