import { useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  Check,
  Droplets,
  Flame,
  Plus,
  Timer,
  X,
  Zap,
} from "lucide-react";
import DailyGoals from "../components/dashboard/DailyGoals";
import RecentActivity from "../components/dashboard/RecentActivity";
import Sidebar, { type NavKey } from "../components/dashboard/Sidebar";
import StatCard from "../components/dashboard/StatCard";
import TodaysWorkout from "../components/dashboard/TodaysWorkout";
import TopBar from "../components/dashboard/TopBar";
import WeeklyActivity from "../components/dashboard/WeeklyActivity";

const SECTION_IDS: Record<NavKey, string> = {
  overview: "overview",
  workouts: "today-workout",
  nutrition: "daily-goals",
  progress: "weekly-activity",
  activity: "recent-activity",
};

const STATS = [
  {
    id: "calories",
    label: "Calories burned",
    value: "4,720",
    unit: "kcal",
    tone: "amber" as const,
    change: "+11.3%",
    hint: "vs last week",
    icon: <Flame size={19} strokeWidth={2.2} />,
    spark: [32, 45, 38, 60, 52, 72, 66],
  },
  {
    id: "minutes",
    label: "Active minutes",
    value: "342",
    unit: "min",
    tone: "mint" as const,
    change: "+8.1%",
    hint: "vs last week",
    icon: <Timer size={19} strokeWidth={2.2} />,
    spark: [40, 34, 48, 44, 58, 52, 64],
  },
  {
    id: "water",
    label: "Water intake",
    value: "2.4",
    unit: "L",
    tone: "blue" as const,
    change: "+18%",
    hint: "80% of daily goal",
    icon: <Droplets size={19} strokeWidth={2.2} />,
    spark: [30, 42, 38, 55, 48, 62, 68],
  },
  {
    id: "streak",
    label: "Workout streak",
    value: "12",
    unit: "days",
    tone: "lime" as const,
    change: "+3 days",
    hint: "Best: 18 days",
    icon: <Zap size={19} strokeWidth={2.2} />,
    spark: [22, 35, 30, 48, 44, 60, 76],
  },
];

function getGreeting(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

interface DashboardPageProps {
  onOpenSetup: () => void;
  hasPlan?: boolean;
  onViewPlan?: () => void;
}

export default function DashboardPage({
  onOpenSetup,
  hasPlan = false,
  onViewPlan,
}: DashboardPageProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeNav, setActiveNav] = useState<NavKey>("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const now = new Date();
  const greeting = getGreeting(now.getHours());
  const dateLabel = now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  useEffect(() => {
    if (!sidebarOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleEscape);
    };
  }, [sidebarOpen]);

  useEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const handleChange = () => {
      if (desktopQuery.matches) setSidebarOpen(false);
    };

    desktopQuery.addEventListener("change", handleChange);
    return () => desktopQuery.removeEventListener("change", handleChange);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    };
  }, []);

  function showToast(message: string) {
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = window.setTimeout(() => setToast(null), 3600);
  }

  function dismissToast() {
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    setToast(null);
  }

  function handleNavigate(key: NavKey) {
    setActiveNav(key);
    setSidebarOpen(false);

    if (key === "overview") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    document
      .getElementById(SECTION_IDS[key])
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#overview">
        Skip to dashboard content
      </a>

      <Sidebar
        isOpen={sidebarOpen}
        activeNav={activeNav}
        hasPlan={hasPlan}
        onClose={() => setSidebarOpen(false)}
        onNavigate={handleNavigate}
        onOpenSetup={onOpenSetup}
        onViewPlan={onViewPlan}
        onUpgrade={() => showToast("Bodiva Pro is coming soon. Stay tuned!")}
      />

      <div className="app-main">
        <TopBar
          onMenuClick={() => setSidebarOpen(true)}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />

        <main className="dashboard-main" id="overview">
          <header className="page-head">
            <div className="page-head__copy">
              <p className="page-head__eyebrow">
                <span className="eyebrow-dot" aria-hidden="true" />
                {dateLabel}
              </p>
              <h1>
                {greeting}, <span>Jordan</span>
              </h1>
              <p className="page-head__subtitle">
                Here's your health snapshot for today. You're 80% of the way to your
                daily goals — keep the momentum going.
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
            {STATS.map((stat) => (
              <StatCard key={stat.id} {...stat} />
            ))}
          </section>

          <div className="dashboard-grid">
            <div className="dashboard-column">
              <WeeklyActivity />
              <RecentActivity
                searchQuery={searchQuery}
                onClearSearch={() => setSearchQuery("")}
              />
            </div>

            <div className="dashboard-column dashboard-side">
              <TodaysWorkout
                onStart={() => showToast("Workout started. Have a strong session!")}
              />
              <DailyGoals />
            </div>
          </div>

          <footer className="dashboard-footer">
            <span>© {now.getFullYear()} Bodiva. Built for your best self.</span>
            <span className="footer-status">All systems operational</span>
          </footer>
        </main>
      </div>

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <span className="toast__icon" aria-hidden="true">
            <Check size={15} strokeWidth={3} />
          </span>
          <span className="toast__message">{toast}</span>
          <button
            type="button"
            className="toast__close"
            onClick={dismissToast}
            aria-label="Dismiss notification"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
