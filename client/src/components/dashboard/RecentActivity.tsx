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

type ActivityType = "workout" | "cardio" | "meal" | "hydration" | "recovery";
type ActivityFilter = "all" | "workouts" | "nutrition" | "recovery";

interface Activity {
  id: number;
  type: ActivityType;
  tone: "mint" | "lime" | "amber" | "blue" | "violet";
  title: string;
  meta: string;
  value: string;
  time: string;
}

const ACTIVITIES: Activity[] = [
  {
    id: 1,
    type: "workout",
    tone: "mint",
    title: "Upper body strength",
    meta: "6 exercises · 45 min",
    value: "310 kcal",
    time: "Today, 7:30 AM",
  },
  {
    id: 2,
    type: "cardio",
    tone: "lime",
    title: "Morning run",
    meta: "Outdoor run · 5.2 km",
    value: "420 kcal",
    time: "Today, 6:15 AM",
  },
  {
    id: 3,
    type: "hydration",
    tone: "blue",
    title: "Hydration goal",
    meta: "8 of 8 glasses",
    value: "2.4 L",
    time: "Yesterday, 6:45 PM",
  },
  {
    id: 4,
    type: "meal",
    tone: "amber",
    title: "Protein power bowl",
    meta: "Lunch · 42 g protein",
    value: "560 kcal",
    time: "Yesterday, 1:20 PM",
  },
  {
    id: 5,
    type: "recovery",
    tone: "violet",
    title: "Sleep & recovery",
    meta: "7 h 48 m · Score 88",
    value: "88 score",
    time: "Yesterday, 6:00 AM",
  },
  {
    id: 6,
    type: "cardio",
    tone: "lime",
    title: "Evening walk",
    meta: "Recovery walk · 2.8 km",
    value: "120 kcal",
    time: "Sat, 7:10 PM",
  },
  {
    id: 7,
    type: "meal",
    tone: "amber",
    title: "Greek yogurt bowl",
    meta: "Breakfast · 28 g protein",
    value: "310 kcal",
    time: "Sat, 9:05 AM",
  },
];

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

function matchesFilter(activity: Activity, filter: ActivityFilter) {
  if (filter === "all") return true;
  if (filter === "workouts") return activity.type === "workout" || activity.type === "cardio";
  if (filter === "nutrition") return activity.type === "meal" || activity.type === "hydration";
  return activity.type === "recovery";
}

interface RecentActivityProps {
  searchQuery: string;
  onClearSearch: () => void;
}

export default function RecentActivity({
  searchQuery,
  onClearSearch,
}: RecentActivityProps) {
  const [filter, setFilter] = useState<ActivityFilter>("all");
  const [expanded, setExpanded] = useState(false);

  const query = searchQuery.trim().toLowerCase();
  const filtered = ACTIVITIES.filter((activity) => {
    if (!matchesFilter(activity, filter)) return false;
    if (!query) return true;

    return `${activity.title} ${activity.meta} ${activity.value} ${activity.type}`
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
          <p>Your latest workouts, meals and recovery</p>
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
                  <h3>{activity.title}</h3>
                  <p>{activity.meta}</p>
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
