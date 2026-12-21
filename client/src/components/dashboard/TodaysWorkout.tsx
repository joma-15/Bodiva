import { useState } from "react";
import {
  ChevronDown,
  Clock3,
  Dumbbell,
  Flame,
  Play,
  Sparkles,
} from "lucide-react";
import type { Recommendation } from "../../pages/RecommendationPage";

interface WorkoutExercise {
  name: string;
  meta: string;
  badge: string;
}

const DEFAULT_EXERCISES: WorkoutExercise[] = [
  { name: "Barbell bench press", meta: "4 sets × 10 reps", badge: "60 kg" },
  { name: "Incline dumbbell press", meta: "3 sets × 12 reps", badge: "22 kg" },
  { name: "Cable chest fly", meta: "3 sets × 15 reps", badge: "15 kg" },
  { name: "Seated shoulder press", meta: "3 sets × 12 reps", badge: "18 kg" },
  { name: "Lateral raise", meta: "3 sets × 15 reps", badge: "8 kg" },
  { name: "Triceps pushdown", meta: "3 sets × 12 reps", badge: "25 kg" },
];

interface TodaysWorkoutProps {
  onStart: () => void;
  plan?: Recommendation | null;
}

export default function TodaysWorkout({ onStart, plan }: TodaysWorkoutProps) {
  const [expanded, setExpanded] = useState(false);
  const [sessionIndex, setSessionIndex] = useState(0);

  const sessions = plan?.workoutPlan?.sessions ?? [];
  const aiMode = sessions.length > 0;
  const session = aiMode ? (sessions[sessionIndex] ?? sessions[0]) : null;

  const exercises: WorkoutExercise[] = aiMode && session
    ? (session.exercises ?? []).map((exercise, index) => {
        const amount = [exercise.sets?.trim(), exercise.reps?.trim()]
          .filter(Boolean)
          .join(" × ");
        return {
          name: exercise.name?.trim() || `Exercise ${index + 1}`,
          meta: exercise.note?.trim() || "Follow your plan at a controlled pace",
          badge: amount || "AI pick",
        };
      })
    : DEFAULT_EXERCISES;

  const visibleExercises = expanded ? exercises : exercises.slice(0, 3);
  const canExpand = exercises.length > 3;
  const duration = session?.duration?.trim() || "Your pace";
  const focus = session?.focus?.trim() || "Today's session";
  const dayLabel = session?.day?.trim() || "AI session";
  const frequency = plan?.workoutPlan?.frequency?.trim();

  return (
    <section
      className="card workout-card"
      id="today-workout"
      aria-labelledby="today-workout-title"
    >
      <div className="card-head">
        <div>
          <h2 id="today-workout-title">Today's workout</h2>
          <p>{aiMode ? "From your AI plan" : "Personalized for your goals"}</p>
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
          <span className="workout-banner__eyebrow">
            {aiMode ? `Today · ${dayLabel}` : "Today · 6:00 PM"}
          </span>
          <h3>{aiMode ? focus : "Upper Body Strength"}</h3>
          <div className="workout-banner__meta">
            {aiMode ? (
              <>
                <span>
                  <Clock3 size={13} aria-hidden="true" />
                  {duration}
                </span>
                <span>
                  <Dumbbell size={13} aria-hidden="true" />
                  {exercises.length} exercises
                </span>
                {frequency && <span>{frequency}</span>}
              </>
            ) : (
              <>
                <span>
                  <Clock3 size={13} aria-hidden="true" />
                  45 min
                </span>
                <span>
                  <Flame size={13} aria-hidden="true" />
                  320 kcal
                </span>
                <span>Intermediate</span>
              </>
            )}
          </div>
        </div>
      </div>

      {aiMode && sessions.length > 1 && (
        <div className="session-tabs" role="group" aria-label="Plan sessions">
          {sessions.map((item, index) => (
            <button
              key={`${item.day || "session"}-${index}`}
              type="button"
              className={`session-tab${index === sessionIndex ? " is-active" : ""}`}
              onClick={() => {
                setSessionIndex(index);
                setExpanded(false);
              }}
              aria-pressed={index === sessionIndex}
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
