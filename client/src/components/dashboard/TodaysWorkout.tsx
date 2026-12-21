import { useState } from "react";
import {
  ChevronDown,
  Clock3,
  Dumbbell,
  Flame,
  Play,
  Sparkles,
} from "lucide-react";

interface Exercise {
  name: string;
  sets: number;
  reps: number;
  weight: string;
}

const EXERCISES: Exercise[] = [
  { name: "Barbell bench press", sets: 4, reps: 10, weight: "60 kg" },
  { name: "Incline dumbbell press", sets: 3, reps: 12, weight: "22 kg" },
  { name: "Cable chest fly", sets: 3, reps: 15, weight: "15 kg" },
  { name: "Seated shoulder press", sets: 3, reps: 12, weight: "18 kg" },
  { name: "Lateral raise", sets: 3, reps: 15, weight: "8 kg" },
  { name: "Triceps pushdown", sets: 3, reps: 12, weight: "25 kg" },
];

interface TodaysWorkoutProps {
  onStart: () => void;
}

export default function TodaysWorkout({ onStart }: TodaysWorkoutProps) {
  const [expanded, setExpanded] = useState(false);
  const visibleExercises = expanded ? EXERCISES : EXERCISES.slice(0, 3);

  return (
    <section
      className="card workout-card"
      id="today-workout"
      aria-labelledby="today-workout-title"
    >
      <div className="card-head">
        <div>
          <h2 id="today-workout-title">Today's workout</h2>
          <p>Personalized for your goals</p>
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
          <span className="workout-banner__eyebrow">Today · 6:00 PM</span>
          <h3>Upper Body Strength</h3>
          <div className="workout-banner__meta">
            <span>
              <Clock3 size={13} aria-hidden="true" />
              45 min
            </span>
            <span>
              <Flame size={13} aria-hidden="true" />
              320 kcal
            </span>
            <span>Intermediate</span>
          </div>
        </div>
      </div>

      <div className="workout-progress">
        <div className="workout-progress__head">
          <span>Exercises</span>
          <strong>0 of {EXERCISES.length} complete</strong>
        </div>
        <div
          className="progress"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={EXERCISES.length}
          aria-valuenow={0}
          aria-label="Workout progress"
        >
          <span style={{ width: "0%" }} />
        </div>
      </div>

      <ul className="workout-list">
        {visibleExercises.map((exercise, index) => (
          <li key={exercise.name}>
            <span className="workout-list__num" aria-hidden="true">
              {String(index + 1).padStart(2, "0")}
            </span>
            <div className="workout-list__copy">
              <p>{exercise.name}</p>
              <span>
                {exercise.sets} sets × {exercise.reps} reps
              </span>
            </div>
            <span className="workout-list__weight">{exercise.weight}</span>
          </li>
        ))}
      </ul>

      <button type="button" className="btn btn-primary btn-block" onClick={onStart}>
        <Play size={15} fill="currentColor" aria-hidden="true" />
        Start workout
      </button>

      <button
        type="button"
        className={`workout-link${expanded ? " is-open" : ""}`}
        onClick={() => setExpanded((open) => !open)}
        aria-expanded={expanded}
      >
        {expanded ? "Show fewer exercises" : "View full plan"}
        <ChevronDown size={14} aria-hidden="true" />
      </button>
    </section>
  );
}
