import { useState } from "react";
import {
  Apple,
  ChevronDown,
  Droplets,
  Dumbbell,
  Footprints,
  Moon,
  SearchX,
  type LucideIcon,
} from "lucide-react";
import type { ActivityType, PlanActivity } from "../../lib/planView";

type ActivityFilter = "all" | "workouts" | "nutrition" | "recovery";

const FILTERS: { key: ActivityFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "workouts", label: "Workouts" },
  { key: "nutrition", label: "Nutrition" },
  { key: "recovery", label: "Recovery" },
];

const ICONS: Record<ActivityType, LucideIcon> = {
  workout: Dumbbell,
  cardio: Footprints,
  meal: Apple,
  hydration: Droplets,
  recovery: Moon,
};

function matchesFilter(activity: PlanActivity, filter: ActivityFilter) {
  if (filter === "all") return true;
  if (filter === "workouts") return activity.type === "workout" || activity.type === "cardio";
  if (filter === "nutrition") return activity.type === "meal" || activity.type === "hydration";
  return activity.type === "recovery";
}

interface RecentActivityProps {
  activities: PlanActivity[];
  searchQuery: string;
  onClearSearch: () => void;
}

export default function RecentActivity({
  activities,
  searchQuery,
  onClearSearch,
}: RecentActivityProps) {
  const [filter, setFilter] = useState<ActivityFilter>("all");
  const [expanded, setExpanded] = useState(false);

  const query = searchQuery.trim().toLowerCase();
  const filtered = activities.filter((activity) => {
    if (!matchesFilter(activity, filter)) return false;
    if (!query) return true;

    return `${activity.title} ${activity.meta} ${activity.value} ${activity.time} ${activity.type}`
      .toLowerCase()
      .includes(query);
  });

  const canExpand = !query && filtered.length > 5;
  const visible = query || expanded ? filtered : filtered.slice(0, 5);

  function selectFilter(nextFilter: ActivityFilter) {
    setFilter(nextFilter);
    setExpanded(false);
  }

  function clearFilters() {
    setFilter("all");
    onClearSearch();
  }

  return (
    <section
      className="card activity-card"
      id="recent-activity"
      aria-labelledby="recent-activity-title"
    >
      <div className="card-head activity-head">
        <div>
          <h2 id="recent-activity-title">Recent activity</h2>
          <p>Your AI plan's workouts, meals and recovery</p>
        </div>
        <span className="activity-count">
          {filtered.length} {filtered.length === 1 ? "entry" : "entries"}
        </span>
      </div>

      <div className="activity-filters" role="group" aria-label="Filter recent activity">
        {FILTERS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            className={`filter-chip${filter === key ? " is-active" : ""}`}
            onClick={() => selectFilter(key)}
            aria-pressed={filter === key}
          >
            {label}
          </button>
        ))}
      </div>

      {visible.length > 0 ? (
        <ul className="activity-list">
          {visible.map((activity) => {
            const Icon = ICONS[activity.type];

            return (
              <li key={activity.id} className={`activity-item tone-${activity.tone}`}>
                <span className="activity-item__icon" aria-hidden="true">
                  <Icon size={18} />
                </span>
                <div className="activity-item__main">
                  <h3 title={activity.title}>{activity.title}</h3>
                  <p title={activity.meta}>{activity.meta}</p>
                </div>
                <div className="activity-item__aside">
                  <span className="activity-item__value">{activity.value}</span>
                  <span className="activity-item__time">{activity.time}</span>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="activity-empty">
          <span className="activity-empty__icon" aria-hidden="true">
            <SearchX size={22} />
          </span>
          <h3>No activity found</h3>
          <p>Try another keyword or switch to a different filter.</p>
          <button type="button" onClick={clearFilters}>
            Clear filters
          </button>
        </div>
      )}

      {canExpand && (
        <button
          type="button"
          className={`activity-more${expanded ? " is-open" : ""}`}
          onClick={() => setExpanded((open) => !open)}
          aria-expanded={expanded}
        >
          {expanded ? "Show less" : "View all activity"}
          <ChevronDown size={14} aria-hidden="true" />
        </button>
      )}
    </section>
  );
}
