import { useState } from "react";
import { TrendingUp } from "lucide-react";
import { buildWeeklySchedule } from "../../lib/planView";
import type { Recommendation } from "../../pages/RecommendationPage";

type ChartMetric = "minutes" | "sessions";

const METRICS: {
  key: ChartMetric;
  label: string;
  unit: string;
  legend: string;
}[] = [
  { key: "minutes", label: "Minutes", unit: "min / week", legend: "Planned minutes" },
  { key: "sessions", label: "Sessions", unit: "sessions", legend: "Planned sessions" },
];

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function scaleTopFor(value: number, metric: ChartMetric) {
  if (value <= 0) return 1;
  if (metric === "sessions") return Math.max(1, value);

  const step = value <= 30 ? 5 : value <= 120 ? 15 : value <= 300 ? 30 : 60;
  const unit = step * 4;
  return Math.ceil(value / unit) * unit;
}

interface WeeklyActivityProps {
  plan: Recommendation;
}

export default function WeeklyActivity({ plan }: WeeklyActivityProps) {
  const [metric, setMetric] = useState<ChartMetric>("minutes");
  const schedule = buildWeeklySchedule(plan);
  const todayIndex = (new Date().getDay() + 6) % 7;
  const activeMetric = METRICS.find((item) => item.key === metric) ?? METRICS[0];

  const values =
    metric === "minutes"
      ? schedule.map((day) => day.minutes)
      : schedule.map((day) => day.sessions);
  const total = values.reduce((sum, value) => sum + value, 0);
  const maxValue = Math.max(...values, 0);
  const scaleTop = scaleTopFor(maxValue, metric);
  const scaleTicks = [1, 0.75, 0.5, 0.25, 0].map((ratio) => {
    const tick = scaleTop * ratio;
    if (metric === "minutes") return formatNumber(Math.round(tick));
    return Number.isInteger(tick) ? String(tick) : tick.toFixed(1);
  });
  const activeDays = schedule.filter((day) => day.sessions > 0).length;

  const chartLabel = `${activeMetric.legend} for the week from your AI plan. ${schedule
    .map((day) =>
      metric === "minutes"
        ? `${day.day}: ${day.minutes} minutes`
        : `${day.day}: ${day.sessions} sessions`,
    )
    .join(", ")}.`;

  return (
    <section
      className="card chart-card"
      id="weekly-activity"
      aria-labelledby="weekly-activity-title"
    >
      <div className="card-head">
        <div>
          <h2 id="weekly-activity-title">Weekly activity</h2>
          <p>Your AI plan, day by day</p>
        </div>

        <div className="segmented" role="group" aria-label="Chart metric">
          {METRICS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={metric === item.key ? "is-active" : ""}
              onClick={() => setMetric(item.key)}
              aria-pressed={metric === item.key}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="chart-summary">
        <p className="chart-total">
          {formatNumber(total)}
          <small>{activeMetric.unit}</small>
        </p>
        <span className="chart-delta">
          <TrendingUp size={13} aria-hidden="true" />
          {plan.workoutPlan.frequency}
          <span>from your AI plan</span>
        </span>
      </div>

      <div className="chart" role="img" aria-label={chartLabel}>
        <div className="chart__scale" aria-hidden="true">
          {scaleTicks.map((tick, index) => (
            <span key={index}>{tick}</span>
          ))}
        </div>

        <div className="chart__plot" aria-hidden="true">
          <div className="chart__grid" />
          <div className="chart__cols">
            {schedule.map((day, index) => {
              const value = values[index];
              const height =
                value <= 0 ? 0 : Math.max((value / scaleTop) * 100, 6);
              const isToday = index === todayIndex;
              const tooltip =
                metric === "minutes"
                  ? `${formatNumber(value)} min`
                  : `${value} ${value === 1 ? "session" : "sessions"}`;

              return (
                <div
                  key={day.day}
                  className={`chart__col${isToday ? " is-today" : ""}`}
                  title={`${day.day}: ${tooltip}`}
                >
                  <div className="chart__bar-area">
                    <div
                      className={`chart__bar${value <= 0 ? " is-empty" : ""}`}
                      style={{ height: `${height}%` }}
                    >
                      <span className="chart__tooltip">{tooltip}</span>
                    </div>
                  </div>
                  <span className="chart__label">{day.day}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="chart-foot">
        <span className="chart-foot__legend">
          <i aria-hidden="true" />
          {activeMetric.legend}
        </span>
        <span>
          {metric === "minutes" ? (
            <>
              Daily average <strong>{Math.round(total / 7)} min</strong>
            </>
          ) : (
            <>
              Active days <strong>{activeDays} of 7</strong>
            </>
          )}
        </span>
      </div>
    </section>
  );
}
