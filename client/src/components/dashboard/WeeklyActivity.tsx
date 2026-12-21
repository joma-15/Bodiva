import { useState } from "react";
import { TrendingUp } from "lucide-react";

type WeekRange = "this" | "last";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MAX_CALORIES = 1000;

const WEEKS: Record<
  WeekRange,
  {
    label: string;
    values: number[];
    total: number;
    delta: string;
    compare: string;
  }
> = {
  this: {
    label: "This week",
    values: [420, 610, 520, 780, 640, 980, 770],
    total: 4720,
    delta: "11.3%",
    compare: "vs last week",
  },
  last: {
    label: "Last week",
    values: [380, 540, 470, 690, 600, 870, 690],
    total: 4240,
    delta: "6.8%",
    compare: "vs prior week",
  },
};

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

export default function WeeklyActivity() {
  const [range, setRange] = useState<WeekRange>("this");
  const dataset = WEEKS[range];
  const todayIndex = (new Date().getDay() + 6) % 7;
  const average = Math.round(dataset.total / DAYS.length);

  const chartLabel = `${dataset.label} calories burned. ${DAYS.map(
    (day, index) => `${day}: ${dataset.values[index]} calories`,
  ).join(", ")}.`;

  return (
    <section
      className="card chart-card"
      id="weekly-activity"
      aria-labelledby="weekly-activity-title"
    >
      <div className="card-head">
        <div>
          <h2 id="weekly-activity-title">Weekly activity</h2>
          <p>Your calorie burn, day by day</p>
        </div>

        <div className="segmented" role="group" aria-label="Chart period">
          {(Object.keys(WEEKS) as WeekRange[]).map((key) => (
            <button
              key={key}
              type="button"
              className={range === key ? "is-active" : ""}
              onClick={() => setRange(key)}
              aria-pressed={range === key}
            >
              {WEEKS[key].label}
            </button>
          ))}
        </div>
      </div>

      <div className="chart-summary">
        <p className="chart-total">
          {formatNumber(dataset.total)}
          <small>kcal</small>
        </p>
        <span className="chart-delta">
          <TrendingUp size={13} aria-hidden="true" />
          {dataset.delta}
          <span>{dataset.compare}</span>
        </span>
      </div>

      <div className="chart" role="img" aria-label={chartLabel}>
        <div className="chart__scale" aria-hidden="true">
          <span>1k</span>
          <span>750</span>
          <span>500</span>
          <span>250</span>
          <span>0</span>
        </div>

        <div className="chart__plot" aria-hidden="true">
          <div className="chart__grid" />
          <div className="chart__cols">
            {DAYS.map((day, index) => {
              const value = dataset.values[index];
              const height = Math.max((value / MAX_CALORIES) * 100, 5);
              const isToday = range === "this" && index === todayIndex;

              return (
                <div
                  key={day}
                  className={`chart__col${isToday ? " is-today" : ""}`}
                  title={`${day}: ${value} kcal`}
                >
                  <div className="chart__bar-area">
                    <div className="chart__bar" style={{ height: `${height}%` }}>
                      <span className="chart__tooltip">{formatNumber(value)} kcal</span>
                    </div>
                  </div>
                  <span className="chart__label">{day}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="chart-foot">
        <span className="chart-foot__legend">
          <i aria-hidden="true" />
          Calories burned
        </span>
        <span>
          Daily average <strong>{average} kcal</strong>
        </span>
      </div>
    </section>
  );
}
