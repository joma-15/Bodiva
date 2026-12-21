import { useState } from "react";
import {
  ChevronDown,
  Clock3,
  Dumbbell,
  Play,
  Sparkles,
} from "lucide-react";
import type { Recommendation } from "../../pages/RecommendationPage";

interface WorkoutExercise {
  name: string;
  meta: string;
  badge: string;
}

interface TodaysWorkoutProps {
  onStart: () => void;
  plan: Recommendation;
}

export default function TodaysWorkout({ onStart, plan }: TodaysWorkoutProps) {
  const [expanded, setExpanded] = useState(false);
  const [sessionIndex, setSessionIndex] = useState(0);

  const sessions = plan.workoutPlan?.sessions ?? [];
  const activeIndex = Math.min(sessionIndex, Math.max(sessions.length - 1, 0));
  const session = sessions[activeIndex];

  const exercises: WorkoutExercise[] = (session?.exercises ?? []).map(
    (exercise, index) => {
      const amount = [exercise.sets?.trim(), exercise.reps?.trim()]
        .filter(Boolean)
        .join(" × ");
      return {
        name: exercise.name?.trim() || `Exercise ${index + 1}`,
        meta: exercise.note?.trim() || "Follow your plan at a controlled pace",
        badge: amount || "AI pick",
      };
    },
  );

  if (!session) return null;

  const visibleExercises = expanded ? exercises : exercises.slice(0, 3);
  const canExpand = exercises.length > 3;
  const duration = session.duration?.trim() || "Your pace";
  const focus = session.focus?.trim() || "Today's session";
  const dayLabel = session.day?.trim() || `Day ${activeIndex + 1}`;
  const frequency = plan.workoutPlan?.frequency?.trim();

  return (
    <section
      className="card workout-card"
      id="today-workout"
      aria-labelledby="today-workout-title"
    >
      <div className="card-head">
        <div>
          <h2 id="today-workout-title">Today's workout</h2>
          <p>From your AI plan</p>
        </div>
        <span className="pill pill--lime">
          <Sparkles size={11} aria-hidden="true" />
          AI tuned
        </span>
      </div>

      <div className="workout-banner">
        <div className="workout-banner__glow" aria-hidden="true" />

        <div className="workout-banner__art" aria-hidden="true">
          <span className="workout-banner__ring workout-banner__ring--one" />
          <span className="workout-banner__ring workout-banner__ring--two" />
          <Dumbbell size={34} strokeWidth={1.5} />
        </div>

        <div className="workout-banner__content">
          <span className="workout-banner__eyebrow">Today · {dayLabel}</span>
          <h3>{focus}</h3>
          <div className="workout-banner__meta">
            <span>
              <Clock3 size={13} aria-hidden="true" />
              {duration}
            </span>
            <span>
              <Dumbbell size={13} aria-hidden="true" />
              {exercises.length} exercises
            </span>
            {frequency && <span>{frequency}</span>}
          </div>
        </div>
      </div>

      {sessions.length > 1 && (
        <div className="session-tabs" role="group" aria-label="Plan sessions">
          {sessions.map((item, index) => (
            <button
              key={`${item.day || "session"}-${index}`}
              type="button"
              className={`session-tab${index === activeIndex ? " is-active" : ""}`}
              onClick={() => {
                setSessionIndex(index);
                setExpanded(false);
              }}
              aria-pressed={index === activeIndex}
            >
              {item.day?.trim() || `Day ${index + 1}`}
            </button>
          ))}
        </div>
      )}

      <div className="workout-progress">
        <div className="workout-progress__head">
          <span>Exercises</span>
          <strong>0 of {exercises.length} complete</strong>
        </div>
        <div
          className="progress"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={exercises.length}
          aria-valuenow={0}
          aria-label="Workout progress"
        >
          <span style={{ width: "0%" }} />
        </div>
      </div>

      <ul className="workout-list">
        {visibleExercises.map((exercise, index) => (
          <li key={`${exercise.name}-${index}`}>
            <span className="workout-list__num" aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
            <div className="workout-list__copy">
              <p>{exercise.name}</p>
              <span>{exercise.meta}</span>
            </div>
            <span className="workout-list__weight">{exercise.badge}</span>
          </li>
        ))}
      </ul>

      <button type="button" className="btn btn-primary btn-block" onClick={onStart}>
        <Play size={15} fill="currentColor" aria-hidden="true" />
        Start workout
      </button>

      {canExpand && (
        <button
          type="button"
          className={`workout-link${expanded ? " is-open" : ""}`}
          onClick={() => setExpanded((open) => !open)}
          aria-expanded={expanded}
        >
          {expanded ? "Show fewer exercises" : "View full plan"}
          <ChevronDown size={14} aria-hidden="true" />
        </button>
      )}
    </section>
  );
}
