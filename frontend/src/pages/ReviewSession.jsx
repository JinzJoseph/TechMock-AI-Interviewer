
import { useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useParams, Link } from "react-router-dom";
import { getSessionById } from "../features/session/sessionSlice";

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from "chart.js";

import { Bar } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

// ------------------------------------------------
// HELPERS
// ------------------------------------------------

const formatDuration = (start, end) => {
  if (!start || !end) return "N/A";

  const diff = new Date(end) - new Date(start);

  if (!Number.isFinite(diff) || diff < 0) return "N/A";

  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);

  return `${minutes}m ${seconds % 60}s`;
};

const sanitizeQuestionText = (text = "") => {
  if (typeof text !== "string") return "";

  return text.replace(/^\d+[\s.)]+/, "").trim();
};

const formatIdealAnswer = (text) => {
  try {
    if (!text) return "Pending evaluation.";

    let cleanText = String(text).trim();

    if (cleanText.startsWith("```")) {
      cleanText = cleanText
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/, "")
        .trim();
    }

    if (cleanText.startsWith("{") && cleanText.endsWith("}")) {
      const parsed = JSON.parse(cleanText);

      if (
        parsed.verbalAnswer ||
        parsed.idealAnswer ||
        parsed.idealanswer
      ) {
        return (
          parsed.verbalAnswer ||
          parsed.idealAnswer ||
          parsed.idealanswer
        );
      }

      const explanation =
        parsed.explanation || parsed.understanding || "";

      const code =
        parsed.code ||
        parsed.codeExample ||
        parsed.example ||
        "";

      if (explanation || code) {
        return `${explanation}\n\n${code}`.trim();
      }
    }

    return cleanText;
  } catch {
    return String(text || "Pending evaluation.");
  }
};

// ------------------------------------------------
// SCORE COLOR
// ------------------------------------------------

const getScoreColor = (score) => {
  const value = Number(score) || 0;

  if (value >= 75) return "text-emerald-400";
  if (value >= 50) return "text-amber-400";

  return "text-rose-400";
};

// ------------------------------------------------
// STAT CARD
// ------------------------------------------------

function StatCard({ label, value, icon, accent }) {
  return (
    <div className="group rounded-2xl border border-white/[0.08] bg-[#111827] p-5 sm:p-6 transition duration-300 hover:border-teal-500/30 hover:bg-[#151f30]">

      <div className="flex items-center justify-between">

        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          {label}
        </p>

        <span className={`text-xl ${accent}`}>
          {icon}
        </span>

      </div>

      <h2 className={`mt-4 text-2xl sm:text-3xl font-bold ${accent}`}>
        {value}
      </h2>

    </div>
  );
}

// ------------------------------------------------
// SESSION REVIEW
// ------------------------------------------------

function ReviewSession() { 
  const { sessionId } = useParams();
  const dispatch = useDispatch();

  const { activeSession, isLoading, message } = useSelector(
    (state) => state.sessions
  );

  // Fetch session
  useEffect(() => {
    if (sessionId) {
      dispatch(getSessionById(sessionId));
    }
  }, [dispatch, sessionId]);

  // Loading
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#080d18] flex items-center justify-center">

        <div className="text-center">

          <div className="mx-auto h-12 w-12 rounded-full border-4 border-slate-700 border-t-teal-400 animate-spin" />

          <p className="mt-5 text-sm font-semibold tracking-widest uppercase text-slate-400">
            Generating Analysis
          </p>

          <p className="mt-2 text-xs text-slate-600">
            Preparing your interview report...
          </p>

        </div>

      </div>
    );
  }

  // Session unavailable
  if (!activeSession || activeSession.status !== "completed") {
    return (
      <div className="min-h-screen bg-[#080d18] flex items-center justify-center px-4">

        <div className="w-full max-w-md rounded-3xl border border-white/[0.08] bg-[#111827] p-8 text-center shadow-2xl">

          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-400 text-3xl">
            !
          </div>

          <h2 className="mt-6 text-2xl font-bold text-white">
            Report Not Ready
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            {message ||
              "This interview session is still being processed by our AI system."}
          </p>

          <Link
            to="/"
            className="mt-7 inline-flex rounded-xl bg-teal-500 px-7 py-3 text-sm font-bold text-slate-950 transition hover:bg-teal-400"
          >
            Back to Dashboard
          </Link>

        </div>

      </div>
    );
  }

  // Session data
  const {
    overallScore,
    metrics,
    role,
    level,
    questions: rawQuestions,
    startTime,
    endTime,
  } = activeSession;

  const questions = Array.isArray(rawQuestions)
    ? rawQuestions
    : [];

  const finalMetrics = metrics || {};

  const score = Number(overallScore) || 0;

  // Chart data
  const barData = {
    labels: questions.map((_, index) => `Q${index + 1}`),

    datasets: [
      {
        label: "Technical Score",

        data: questions.map(
          (q) => Number(q.technicalScore) || 0
        ),

        backgroundColor: questions.map((q) => {
          const value = Number(q.technicalScore) || 0;

          if (value >= 75) return "#10b981";
          if (value >= 50) return "#f59e0b";

          return "#f43f5e";
        }),

        borderRadius: 8,
        borderSkipped: false,
        maxBarThickness: 45,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,

    plugins: {
      legend: {
        display: false,
      },

      tooltip: {
        backgroundColor: "#111827",
        titleColor: "#ffffff",
        bodyColor: "#cbd5e1",
        borderColor: "#334155",
        borderWidth: 1,
        padding: 12,
      },
    },

    scales: {
      y: {
        beginAtZero: true,
        max: 100,

        ticks: {
          color: "#64748b",
          stepSize: 20,
        },

        grid: {
          color: "rgba(148,163,184,0.08)",
        },

        border: {
          display: false,
        },
      },

      x: {
        ticks: {
          color: "#94a3b8",
        },

        grid: {
          display: false,
        },

        border: {
          display: false,
        },
      },
    },
  };

  // ------------------------------------------------
  // MAIN UI
  // ------------------------------------------------

  return (
    <div className="min-h-screen bg-[#080d18] text-white">

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">

        {/* HEADER */}

        <header className="flex flex-col gap-6 border-b border-white/[0.08] pb-8 sm:flex-row sm:items-end sm:justify-between">

          <div>

            <div className="mb-4 flex items-center gap-2">

              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />

              <span className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-400">
                Assessment Completed
              </span>

            </div>

            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-5xl">
              Interview Report
            </h1>

            <p className="mt-3 text-sm text-slate-400 sm:text-base">
              {role || "Interview"}{" "}
              <span className="text-slate-600">/</span>{" "}
              {level || "Level not specified"}
            </p>

          </div>

          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-5 py-3 text-sm font-semibold text-slate-300 transition hover:border-teal-400/40 hover:bg-teal-400/10 hover:text-teal-300"
          >
            <span>←</span>
            Dashboard
          </Link>

        </header>

        {/* OVERALL SCORE */}

        <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">

          <div className="relative overflow-hidden rounded-3xl border border-teal-400/20 bg-gradient-to-br from-[#102e32] via-[#10212d] to-[#111827] p-6 sm:p-8 lg:col-span-1">

            <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-teal-400/10 blur-3xl" />

            <div className="relative">

              <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-300">
                Overall Performance
              </p>

              <div className="mt-7 flex items-center gap-5">

                <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full border-[7px] border-teal-400/20">

                  <div className="flex h-20 w-20 items-center justify-center rounded-full bg-teal-400/10">

                    <span className="text-3xl font-black text-teal-300">
                      {score}%
                    </span>

                  </div>

                </div>

                <div>

                  <p className="text-lg font-bold text-white">
                    {score >= 75
                      ? "Excellent"
                      : score >= 50
                        ? "Good Progress"
                        : "Keep Improving"}
                  </p>

                  <p className="mt-2 text-xs leading-relaxed text-slate-400">
                    Your overall interview performance based on AI evaluation.
                  </p>

                </div>

              </div>

            </div>

          </div>

          <div className="grid grid-cols-2 gap-4 lg:col-span-2">

            <StatCard
              label="Technical Score"
              value={`${finalMetrics.avgTechnical ?? 0}%`}
              icon="⌘"
              accent="text-teal-400"
            />

            <StatCard
              label="Confidence"
              value={`${finalMetrics.avgConfidence ?? 0}%`}
              icon="◉"
              accent="text-blue-400"
            />

            <StatCard
              label="Session Duration"
              value={formatDuration(startTime, endTime)}
              icon="◷"
              accent="text-violet-400"
            />

            <StatCard
              label="Total Questions"
              value={questions.length}
              icon="▤"
              accent="text-amber-400"
            />

          </div>

        </section>

        {/* PERFORMANCE CHART */}

        <section className="rounded-3xl border border-white/[0.08] bg-[#111827] p-5 sm:p-8">

          <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">

            <div>

              <h2 className="text-lg font-bold text-white sm:text-xl">
                Performance Analytics
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Technical score across individual questions
              </p>

            </div>

            <span className="w-fit rounded-lg border border-teal-400/20 bg-teal-400/10 px-3 py-2 text-xs font-semibold text-teal-300">
              Question Analysis
            </span>

          </div>

          <div className="h-64 sm:h-80">

            {questions.length > 0 ? (
              <Bar
                data={barData}
                options={chartOptions}
              />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                No performance data available.
              </div>
            )}

          </div>

        </section>

        {/* QUESTION REVIEW HEADER */}

        <section className="space-y-6">

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

            <div>

              <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-400">
                Detailed Analysis
              </p>

              <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
                Answer Intelligence
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                Review your answers, AI feedback, and ideal solutions.
              </p>

            </div>

            <span className="w-fit rounded-xl border border-white/10 bg-[#111827] px-4 py-2 text-xs font-semibold text-slate-400">
              {questions.length} Questions
            </span>

          </div>

          {/* INDIVIDUAL QUESTION CARDS */}

          <div className="space-y-6">

            {questions.map((q, index) => (

              <article
                key={q._id || index}
                className="overflow-hidden rounded-3xl border border-white/[0.08] bg-[#111827] transition duration-300 hover:border-teal-400/20"
              >

                {/* QUESTION HEADER */}

                <div className="border-b border-white/[0.06] p-5 sm:p-7">

                  <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">

                    <div className="flex-1">

                      <div className="mb-4 flex items-center gap-3">

                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-400/10 text-sm font-bold text-teal-300">
                          {String(index + 1).padStart(2, "0")}
                        </span>

                        <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-500">
                          {q.questionType || "Interview"} Question
                        </span>

                      </div>

                      <h3 className="text-base font-semibold leading-relaxed text-slate-100 sm:text-lg">
                        {sanitizeQuestionText(q.questionText)}
                      </h3>

                    </div>

                    {/* SCORES */}

                    <div className="flex shrink-0 gap-3">

                      <div className="min-w-[90px] rounded-xl border border-white/[0.06] bg-[#0b1220] px-4 py-3">

                        <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500">
                          Technical
                        </p>

                        <p className={`mt-1 text-xl font-bold ${getScoreColor(q.technicalScore)}`}>
                          {q.technicalScore ?? 0}%
                        </p>

                      </div>

                      <div className="min-w-[90px] rounded-xl border border-white/[0.06] bg-[#0b1220] px-4 py-3">

                        <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500">
                          Confidence
                        </p>

                        <p className="mt-1 text-xl font-bold text-blue-400">
                          {q.confidenceScore ?? 0}%
                        </p>

                      </div>

                    </div>

                  </div>

                </div>

                {/* USER SUBMISSION */}

                <div className="p-5 sm:p-7">

                  <div className="mb-4 flex items-center gap-2">

                    <span className="h-2 w-2 rounded-full bg-blue-400" />

                    <h4 className="text-xs font-bold uppercase tracking-[0.15em] text-slate-400">
                      Your Submission
                    </h4>

                  </div>

                  <div className="overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0b1220]">

                    {/* CODE */}

                    {q.userSubmittedCode &&
                      q.userSubmittedCode !== "undefined" && (

                        <div className="border-b border-white/[0.06] p-4 sm:p-5">

                          <div className="mb-3 flex items-center gap-2">

                            <span className="h-2 w-2 rounded-full bg-teal-400" />

                            <span className="text-[10px] font-bold uppercase tracking-wider text-teal-400">
                              Code Submission
                            </span>

                          </div>

                          <pre className="overflow-x-auto whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-slate-300">
                            {q.userSubmittedCode}
                          </pre>

                        </div>
                      )}

                    {/* TRANSCRIPT */}

                    {q.userAnswerText && (

                      <div className="p-4 sm:p-5">

                        <div className="mb-3 flex items-center gap-2">

                          <span className="h-2 w-2 rounded-full bg-blue-400" />

                          <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400">
                            Audio Transcript
                          </span>

                        </div>

                        <p className="text-sm italic leading-relaxed text-slate-300">
                          "{q.userAnswerText}"
                        </p>

                      </div>

                    )}

                    {/* EMPTY SUBMISSION */}

                    {(!q.userSubmittedCode ||
                      q.userSubmittedCode === "undefined") &&
                      !q.userAnswerText && (

                        <div className="p-7 text-center">

                          <p className="text-sm text-slate-500">
                            No answer recorded for this question.
                          </p>

                        </div>
                      )}

                  </div>

                  {/* FEEDBACK AND IDEAL ANSWER */}

                  <div className="mt-7 grid grid-cols-1 gap-5 lg:grid-cols-2">

                    {/* AI FEEDBACK */}

                    <div className="space-y-3">

                      <div className="flex items-center gap-2">

                        <span className="h-2 w-2 rounded-full bg-violet-400" />

                        <h4 className="text-[10px] font-bold uppercase tracking-[0.15em] text-violet-300">
                          AI Analytical Feedback
                        </h4>

                      </div>

                      <div className="h-full rounded-2xl border border-violet-400/10 bg-violet-400/[0.04] p-5">

                        <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-300">
                          {q.aiFeedback || "No feedback available."}
                        </p>

                      </div>

                    </div>

                    {/* IDEAL ANSWER */}

                    <div className="space-y-3">

                      <div className="flex items-center gap-2">

                        <span className="h-2 w-2 rounded-full bg-emerald-400" />

                        <h4 className="text-[10px] font-bold uppercase tracking-[0.15em] text-emerald-300">
                          Ideal Implementation
                        </h4>

                      </div>

                      <pre className="min-h-[120px] overflow-x-auto whitespace-pre-wrap break-words rounded-2xl border border-white/[0.06] bg-[#080d18] p-5 font-mono text-xs leading-relaxed text-emerald-100/80">
                        {formatIdealAnswer(q.idealAnswer)}
                      </pre>

                    </div>

                  </div>

                </div>

              </article>

            ))}

            {questions.length === 0 && (

              <div className="rounded-2xl border border-white/[0.08] bg-[#111827] p-10 text-center">

                <p className="text-sm text-slate-400">
                  No question details are available for this session.
                </p>

              </div>

            )}

          </div>

        </section>

        {/* FOOTER */}

        <footer className="border-t border-white/[0.08] py-8 text-center">

          <p className="text-xs text-slate-600">
            AI Interview Platform · Performance Report
          </p>

          <p className="mt-2 text-[10px] text-slate-700">
            Your progress is built one interview at a time.
          </p>

        </footer>

      </div>

    </div>
  );
}

export default ReviewSession;
