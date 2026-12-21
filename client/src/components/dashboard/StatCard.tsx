import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";

export type StatTone = "amber" | "mint" | "blue" | "lime";

interface StatCardProps {
  id: string;
  label: string;
  value: string;
  unit: string;
  icon: ReactNode;
  tone: StatTone;
  change: string;
  hint: string;
  spark: number[];
}

interface SparklineProps {
  data: number[];
  id: string;
}

function Sparkline({ data, id }: SparklineProps) {
  const width = 100;
  const height = 32;
  const padding = 3;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;

  const points = data.map((value, index) => {
    const x = (index / Math.max(data.length - 1, 1)) * width;
    const y = height - padding - ((value - min) / range) * (height - padding * 2);
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  });

  const line = points.join(" ");
  const area = `M0,${height} L${points.join(" L")} L${width},${height} Z`;

  return (
    <svg
      className="sparkline"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`spark-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.3" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#spark-${id})`} />
      <polyline
        points={line}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export default function StatCard({
  id,
  label,
  value,
  unit,
  icon,
  tone,
  change,
  hint,
  spark,
}: StatCardProps) {
  return (
    <article className={`stat-card stat-card--${tone}`}>
      <div className="stat-card__top">
        <span className="stat-card__icon" aria-hidden="true">
          {icon}
        </span>
        <span className="stat-card__trend">
          <ArrowUpRight size={12} strokeWidth={2.5} aria-hidden="true" />
          {change}
        </span>
      </div>

      <p className="stat-card__label">{label}</p>
      <p className="stat-card__value">
        {value}
        <span>{unit}</span>
      </p>

      <div className="stat-card__bottom">
        <span className="stat-card__hint">{hint}</span>
        <Sparkline data={spark} id={id} />
      </div>
    </article>
  );
}
