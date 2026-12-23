import { useRef, useState } from "react";
import { Beef, Circle, Clock3, Droplets, Dumbbell, Flame, Play, Sparkles, Star, TrendingUp, Trophy, Utensils, Wheat } from "lucide-react";

export interface Exercise {
  name: string;
  sets: string;
  reps: string;
  note: string;
  primaryMuscles?: string[];
  secondaryMuscles?: string[];
  rest?: string;
  difficulty?: string;
  equipment?: string[];
  instructions?: string[];
  techniqueGuidance?: string[];
  commonMistakes?: string[];
  easierAlternative?: string;
  harderAlternative?: string;
}

export interface NutritionCalculation {
  available?: boolean;
  method?: string;
  activityMultiplier?: number;
  bmrKcal?: number;
  tdeeKcal?: number;
  goalAdjustmentKcal?: number;
  caloriesKcal?: number;
  proteinG?: number;
  carbsG?: number;
  fatsG?: number;
  macroCalories?: number;
  waterMl?: number;
  waterL?: number;
  reason?: string;
}

export interface Recommendation {
  headline: string;
  summary: string;
  workoutPlan: {
    frequency: string;
    sessions: { day: string; focus: string; duration: string; warmup?: string[]; cooldown?: string[]; exercises: Exercise[] }[];
    progression: string;
  };
  nutritionPlan: {
    dailyTargets?: { calories?: string; protein?: string; carbs?: string; fats?: string; water?: string };
    calculation?: NutritionCalculation;
    calorieGuidance: string;
    proteinGuidance: string;
    habits: string[];
    sampleDay: { meal: string; idea: string; ingredients?: { name: string; portion: string }[]; estimatedCalories?: string; protein?: string; carbs?: string; fats?: string; preparation?: string; affordableAlternative?: string }[];
  };
  recoveryTips: string[];
  safetyNote: string;
}

interface RecommendationPageProps {
  plan: Recommendation;
  onStartOver: () => void;
}

function valueOrFallback(value: string | undefined, source: string, fallback = "Personalized") {
  if (value?.trim()) return value.trim();
  const match = source.match(/\b\d[\d,.]*(?:\s*(?:kcal|calories?|g|lit(?:er|re)?s?|l))\b/i);
  return match?.[0] ?? fallback;
}

function WorkoutIllustration() {
  return (
    <div className="relative flex min-h-56 items-end justify-center overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#f0f1fa,#fafaff_45%,#eceef8)] p-5 sm:min-h-72">
      <div className="absolute -right-10 -top-12 h-48 w-48 rounded-full bg-white/50" />
      <svg className="relative h-44 w-36 text-[#aeb2ca] sm:h-52" viewBox="0 0 160 230" fill="none" aria-hidden="true">
        <circle cx="96" cy="34" r="19" fill="currentColor" opacity=".85" />
        <path d="M83 56c18-8 36-2 43 18l9 34-18 6-12-28-13 20 2 48-28 2-3-53 20-28Z" fill="currentColor" opacity=".9" />
        <path d="m66 101-20 31 18 8 22-29M92 151l-28 53 18 8 34-52M108 152l28 44-16 11-35-43" stroke="currentColor" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
        <path d="m128 71 22-17M134 80l18-13" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function Metric({ icon, value, label, light = false }: { icon: React.ReactNode; value: string; label: string; light?: boolean }) {
  return (
    <div className={`min-w-0 text-center ${light ? "rounded-2xl bg-[#f6f6fb] px-3 py-4" : "flex-1"}`}>
      <div className={`flex justify-center ${light ? "text-[#666887]" : "text-[#d9d9ea]"}`} aria-hidden="true">{icon}</div>
      <p className={`mt-1 truncate text-xl font-extrabold tracking-tight ${light ? "text-[#17172c]" : "text-white"}`}>{value}</p>
      <p className={`text-xs font-medium ${light ? "text-gray-500" : "text-[#c6c7da]"}`}>{label}</p>
    </div>
  );
}

function SectionHeading({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return <h2 className="flex items-center gap-3 text-lg font-bold tracking-tight text-[#19192e]"><span className="text-[#5d5e7c]" aria-hidden="true">{icon}</span>{children}</h2>;
}

export default function RecommendationPage({ plan, onStartOver }: RecommendationPageProps) {
  const workoutRef = useRef<HTMLElement>(null);
  const [activeSessionIndex, setActiveSessionIndex] = useState(0);
  const sessions = plan.workoutPlan.sessions || [];
  const activeSession = sessions[activeSessionIndex] ?? sessions[0];
  const targets = plan.nutritionPlan.dailyTargets;
  const calories = valueOrFallback(targets?.calories, plan.nutritionPlan.calorieGuidance);
  const protein = valueOrFallback(targets?.protein, plan.nutritionPlan.proteinGuidance);
  const carbs = valueOrFallback(targets?.carbs, "");
  const fats = valueOrFallback(targets?.fats, "");
  const water = valueOrFallback(targets?.water, "", "Set a daily goal");
  const metrics = [
    { icon: <Flame size={20} strokeWidth={2.25} />, value: calories, label: "Calories" },
    { icon: <Beef size={20} strokeWidth={2.25} />, value: protein, label: "Protein" },
    { icon: <Wheat size={20} strokeWidth={2.25} />, value: carbs, label: "Carbs" },
    { icon: <Droplets size={20} strokeWidth={2.25} />, value: fats, label: "Fats" },
  ];

  const showWorkout = () => workoutRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  const nextSession = () => setActiveSessionIndex((index) => sessions.length ? (index + 1) % sessions.length : 0);

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[linear-gradient(135deg,#fafaff_0%,#f5f4fc_45%,#ffffff_100%)] px-4 py-6 sm:px-6 lg:px-10 lg:py-7">
      <div className="mx-auto max-w-[1360px]">
        <section className="grid items-center gap-6 lg:grid-cols-[.95fr_1.6fr] lg:gap-10">
          <div className="px-1 py-2 sm:px-4">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#c8f6dd] px-4 py-2 text-sm font-semibold text-[#173a2d]"><Sparkles size={16} strokeWidth={2.5} aria-hidden="true" />Your Personalized Plan</span>
            <h1 className="mt-5 max-w-xl text-4xl font-extrabold leading-[1.08] tracking-[-0.045em] text-[#17172c] sm:text-5xl">{plan.headline || "Your Fitness Journey Starts Here"}</h1>
            <p className="mt-4 max-w-xl text-base leading-6 text-[#5d5e75]">{plan.summary}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button onClick={showWorkout} className="inline-flex items-center gap-2 rounded-xl bg-[#1c1b33] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#1c1b33]/15 transition hover:bg-[#30304f]"><Play size={16} fill="currentColor" aria-hidden="true" />Start Today</button>
              <button onClick={onStartOver} className="rounded-xl border border-[#d9dae8] bg-white px-5 py-3 text-sm font-semibold text-[#34354d] transition hover:border-[#aeb0c6]">Update profile</button>
            </div>
          </div>

          <section className="overflow-hidden rounded-[28px] bg-[linear-gradient(135deg,#1b1b34,#292742_55%,#1e1d36)] px-5 py-6 text-white shadow-xl shadow-[#21203f]/10 sm:px-8 sm:py-7">
            <div className="flex items-center gap-4">
              <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-[28px] border-[5px] border-[#8585a7] bg-[#292843] text-center"><span className="text-xl font-bold">Lv. 1</span><Star className="mt-0.5 text-[#ffd363]" size={16} fill="currentColor" aria-hidden="true" /></div>
              <div className="min-w-0 flex-1"><p className="text-lg font-bold">Your starting point</p><p className="mt-0.5 text-sm text-[#c5c5d8]">Built around your goals</p><div className="mt-3 h-3 overflow-hidden rounded-full bg-[#55546e]"><div className="h-full w-[8%] rounded-full bg-[#b5b3d0]" /></div></div>
            </div>
            <div className="mt-7 grid grid-cols-2 gap-y-5 border-t border-white/15 pt-6 sm:grid-cols-4 sm:gap-3">
              {metrics.map((metric) => <Metric key={metric.label} {...metric} />)}
            </div>
          </section>
        </section>

        <div className="mt-8 grid gap-6 xl:grid-cols-[1.17fr_1fr]">
          <section ref={workoutRef} className="rounded-[28px] bg-white p-5 shadow-[0_12px_35px_rgba(36,35,67,0.08)] sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3"><SectionHeading icon={<Dumbbell size={24} strokeWidth={2.25} />}>Your Workout Plan</SectionHeading><div className="flex gap-2"><span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3f3fa] px-3 py-1.5 text-xs font-semibold text-[#42435d]"><Clock3 size={14} />{activeSession?.duration || "Your pace"}</span><span className="inline-flex items-center gap-1.5 rounded-full bg-[#dff8ea] px-3 py-1.5 text-xs font-semibold text-[#28784e]"><Circle size={9} fill="currentColor" />{plan.workoutPlan.frequency}</span></div></div>
            {activeSession ? (
              <div className="mt-6 grid gap-5 md:grid-cols-[minmax(180px,.72fr)_1fr]">
                <WorkoutIllustration />
                <div className="min-w-0"><p className="text-xs font-bold uppercase tracking-[.16em] text-[#8e8fa5]">{activeSession.day}</p><h3 className="mt-1 text-2xl font-extrabold tracking-tight text-[#18182d]">{activeSession.focus}</h3><p className="mt-2 text-sm leading-6 text-[#696a80]">{plan.workoutPlan.progression}</p>
                  <div className="mt-4 divide-y divide-[#ececf3]">{activeSession.exercises.map((exercise, index) => <div key={`${exercise.name}-${index}`} className="py-3"><div className="flex items-center gap-3"><span className="h-5 w-5 shrink-0 rounded-full border-2 border-[#afb1c4]" /><div className="min-w-0 flex-1"><p className="text-sm font-semibold text-[#23233a]">{exercise.name}</p><p className="text-xs text-[#85869a]">{[exercise.primaryMuscles?.join(", "), exercise.rest && `rest ${exercise.rest}`, exercise.note].filter(Boolean).join(" · ")}</p></div><span className="shrink-0 rounded-full bg-[#f0f0f6] px-3 py-1 text-xs font-bold text-[#34354b]">{exercise.sets} × {exercise.reps}</span></div>{exercise.instructions?.length ? <details className="ml-8 mt-2 text-xs leading-5 text-[#65667c]"><summary className="cursor-pointer font-semibold text-[#45465e]">Technique, tips & alternatives</summary><ol className="ml-4 mt-1 list-decimal">{exercise.instructions.map((instruction) => <li key={instruction}>{instruction}</li>)}</ol>{exercise.commonMistakes?.length ? <p className="mt-1"><strong>Watch for:</strong> {exercise.commonMistakes.join(" ")}</p> : null}{exercise.easierAlternative ? <p><strong>Easier:</strong> {exercise.easierAlternative}</p> : null}{exercise.harderAlternative ? <p><strong>Harder:</strong> {exercise.harderAlternative}</p> : null}</details> : null}</div>)}</div>
                  <button onClick={nextSession} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#1c1b33] py-3 text-sm font-semibold text-white transition hover:bg-[#30304f]"><Play size={15} fill="currentColor" aria-hidden="true" />{sessions.length > 1 ? "Start Workout / Next Session" : "Start Workout"}</button>
                </div>
              </div>
            ) : <p className="mt-6 rounded-xl bg-[#f7f7fb] p-4 text-sm text-[#68697d]">Your workout sessions will appear here when your plan is ready.</p>}
          </section>

          <div className="grid gap-6">
            <section className="rounded-[28px] bg-white p-5 shadow-[0_12px_35px_rgba(36,35,67,0.08)] sm:p-7"><SectionHeading icon={<Utensils size={24} strokeWidth={2.25} />}>Your Nutrition Goals</SectionHeading><div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">{metrics.map((metric) => <Metric key={metric.label} {...metric} light />)}</div><div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl bg-[#f7f7fc] px-3 py-3"><Droplets className="text-[#669bf0]" size={26} fill="currentColor" aria-hidden="true" /><div className="min-w-36 flex-1"><p className="text-sm font-bold text-[#34354c]">Water intake</p><p className="text-xs text-[#77788e]">{water}</p><div className="mt-2 h-2 overflow-hidden rounded-full bg-[#e1e2eb]"><div className="h-full w-[10%] rounded-full bg-[#8cbbff]" /></div></div><span className="rounded-lg bg-[#1d1c34] px-3 py-2 text-xs font-semibold text-white">Today’s goal</span></div><p className="mt-4 text-sm leading-6 text-[#64657a]">{plan.nutritionPlan.calorieGuidance}</p></section>

            <section className="rounded-[28px] bg-white p-5 shadow-[0_12px_35px_rgba(36,35,67,0.08)] sm:p-7"><div className="flex items-center justify-between gap-3"><SectionHeading icon={<TrendingUp size={24} strokeWidth={2.25} />}>Your Weekly Rhythm</SectionHeading><span className="rounded-full border border-[#e5e5ee] px-3 py-1.5 text-xs font-semibold text-[#56576b]">This week</span></div><p className="mt-2 text-sm text-[#77788d]">{plan.workoutPlan.frequency} · follow your plan at a sustainable pace</p><div className="mt-5 grid grid-cols-7 items-end gap-2 border-b border-[#ececf3] pb-2">{[32, 46, 57, 67, 74, 83, 92].map((height, index) => <div key={index} className="flex h-24 flex-col items-center justify-end"><div className="w-full max-w-9 rounded-t-lg bg-[linear-gradient(180deg,#a7efd0,#5ac58d)]" style={{ height: `${height}%` }} /><span className="mt-2 text-[10px] font-semibold text-[#727388]">{["M", "T", "W", "T", "F", "S", "S"][index]}</span></div>)}</div></section>
          </div>
        </div>

        <section className="mt-6 flex flex-col gap-4 rounded-[26px] bg-[linear-gradient(110deg,#201f38,#343150)] px-5 py-5 text-white shadow-xl shadow-[#21203f]/10 sm:flex-row sm:items-center sm:px-7"><Trophy className="text-[#ffd363]" size={38} strokeWidth={2} aria-hidden="true" /><div className="flex-1"><h2 className="font-bold">Daily Quest</h2><p className="mt-1 text-sm text-[#d5d5e2]">Complete {activeSession?.day || "your first workout"} to build momentum.</p></div><span className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold">0 / 1</span></section>

        <section className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm leading-6 text-amber-950"><span className="font-bold">Keep it safe. </span>{plan.safetyNote || "This plan is general wellness guidance, not medical advice. Stop if something hurts and consult a qualified professional for health concerns."}</section>
      </div>
    </main>
  );
}
