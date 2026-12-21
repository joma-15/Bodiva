import AppFrame from "../components/dashboard/AppFrame";
import type { NavKey } from "../components/dashboard/Sidebar";
import RecommendationPage, { type Recommendation } from "./RecommendationPage";

interface PlanPageProps {
  plan: Recommendation;
  onStartOver: () => void;
  onOpenSetup: () => void;
  onNavigate: (key: NavKey) => void;
}

/** Full AI plan breakdown, rendered inside the shared workspace shell. */
export default function PlanPage({
  plan,
  onStartOver,
  onOpenSetup,
  onNavigate,
}: PlanPageProps) {
  return (
    <AppFrame
      activeNav="plan"
      hasPlan
      breadcrumbs={{ parent: "Workspace", current: "AI Plan" }}
      onNavigate={onNavigate}
      onOpenSetup={onOpenSetup}
      onViewPlan={() => window.scrollTo({ top: 0, behavior: "smooth" })}
    >
      {() => <RecommendationPage plan={plan} onStartOver={onStartOver} />}
    </AppFrame>
  );
}
