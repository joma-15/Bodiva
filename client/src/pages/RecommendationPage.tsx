export interface Exercise {
  name: string;
  sets: string;
  reps: string;
  note: string;
}

export interface Recommendation {
  headline: string;
  summary: string;
  workoutPlan: {
    frequency: string;
    sessions: { day: string; focus: string; duration: string; exercises: Exercise[] }[];
    progression: string;
  };
  nutritionPlan: {
    calorieGuidance: string;
    proteinGuidance: string;
    habits: string[];
    sampleDay: { meal: string; idea: string }[];
  };
  recoveryTips: string[];
  safetyNote: string;
}

interface RecommendationPageProps {
  plan: Recommendation;
  onStartOver: () => void;
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-lg font-bold tracking-tight text-[#1a1a2e]">{children}</h2>;
}

export default function RecommendationPage({ plan, onStartOver }: RecommendationPageProps) {
  return (
    <main className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
      <section className="rounded-3xl bg-[#1a1a2e] px-6 py-8 text-white shadow-sm sm:px-10 sm:py-10">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.16em] text-[#aee6c3]">Your personalized starting point</p>
        <h1 className="max-w-3xl text-3xl font-bold tracking-tight sm:text-4xl">{plan.headline}</h1>
        <p className="mt-4 max-w-3xl leading-7 text-gray-200">{plan.summary}</p>
        <button onClick={onStartOver} className="mt-6 rounded-xl border border-white/30 px-4 py-2 text-sm font-semibold transition hover:bg-white/10">Update my profile</button>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm lg:col-span-2 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <SectionTitle>Workout plan</SectionTitle>
            <span className="rounded-full bg-[#e9f8ee] px-3 py-1 text-xs font-semibold text-[#267447]">{plan.workoutPlan.frequency}</span>
          </div>
          <div className="mt-5 space-y-4">
            {plan.workoutPlan.sessions.map((session, index) => (
              <article key={`${session.day}-${index}`} className="rounded-xl border border-gray-100 bg-gray-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div><p className="text-xs font-bold uppercase tracking-wider text-gray-400">{session.day}</p><h3 className="font-semibold text-gray-900">{session.focus}</h3></div>
                  <span className="text-sm text-gray-500">{session.duration}</span>
                </div>
                <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[440px] text-left text-sm"><thead className="text-xs uppercase tracking-wide text-gray-400"><tr><th className="pb-2">Exercise</th><th className="pb-2">Sets</th><th className="pb-2">Reps</th><th className="pb-2">Coach note</th></tr></thead><tbody className="text-gray-700">{session.exercises.map((exercise, exerciseIndex) => <tr key={`${exercise.name}-${exerciseIndex}`} className="border-t border-gray-200"><td className="py-2 font-medium text-gray-900">{exercise.name}</td><td className="py-2">{exercise.sets}</td><td className="py-2">{exercise.reps}</td><td className="py-2 text-gray-500">{exercise.note}</td></tr>)}</tbody></table></div>
              </article>
            ))}
          </div>
          <p className="mt-5 rounded-xl bg-[#f5f7ff] px-4 py-3 text-sm leading-6 text-[#34345c]"><span className="font-semibold">Progression: </span>{plan.workoutPlan.progression}</p>
        </section>

        <aside className="space-y-6">
          <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"><SectionTitle>Nutrition focus</SectionTitle><p className="mt-4 text-sm leading-6 text-gray-600">{plan.nutritionPlan.calorieGuidance}</p><p className="mt-3 rounded-xl bg-[#e9f8ee] p-3 text-sm font-medium leading-6 text-[#267447]">{plan.nutritionPlan.proteinGuidance}</p><ul className="mt-4 space-y-2">{plan.nutritionPlan.habits.map((habit, index) => <li key={index} className="flex gap-2 text-sm leading-6 text-gray-700"><span className="text-[#32935a]">✓</span>{habit}</li>)}</ul></section>
          <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"><SectionTitle>Sample day</SectionTitle><dl className="mt-4 space-y-3">{plan.nutritionPlan.sampleDay.map((meal, index) => <div key={`${meal.meal}-${index}`}><dt className="text-xs font-bold uppercase tracking-wide text-gray-400">{meal.meal}</dt><dd className="mt-1 text-sm leading-5 text-gray-700">{meal.idea}</dd></div>)}</dl></section>
        </aside>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"><SectionTitle>Recovery</SectionTitle><ul className="mt-4 grid gap-2 sm:grid-cols-2">{plan.recoveryTips.map((tip, index) => <li key={index} className="rounded-xl bg-gray-50 px-3 py-2 text-sm text-gray-700">{tip}</li>)}</ul></section>
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5"><h2 className="text-lg font-bold text-amber-950">Keep it safe</h2><p className="mt-2 text-sm leading-6 text-amber-900">{plan.safetyNote || "This plan is general wellness guidance, not medical advice. Stop if something hurts and consult a qualified professional for health concerns."}</p></section>
      </div>
    </main>
  );
}
