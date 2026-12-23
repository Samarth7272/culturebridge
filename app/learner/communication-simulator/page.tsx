"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Clock,
  Globe2,
  Handshake,
  Lightbulb,
  Loader2,
  MessageCircle,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";

import DashboardLayout from "@/components/DashboardLayout";
import { getApi, post } from "@/lib/api";

type View = "loading" | "selecting" | "active" | "completed" | "unavailable";

type Scenario = {
  id: string;
  title: string;
  description: string;
  openingLine: string;
};

type SimulatorMessage = {
  role: "assistant" | "user";
  content: string;
};

type SessionResponse = {
  sessionId: string;
  scenarioId: string;
  status: string;
  messages: SimulatorMessage[];
  expiresAt: string;
  maxLearnerTurns: number;
};

type TurnResponse = {
  sessionId: string;
  reply: string;
  messages: SimulatorMessage[];
  learnerTurns: number;
  maxLearnerTurns: number;
};

type SimulatorFeedback = {
  overallScore: number;
  scores: {
    clarity: number;
    professionalism: number;
    empathy: number;
    culturalAwareness: number;
    relevance: number;
  };
  strengths: string[];
  improvements: string[];
  suggestedResponse: string;
  nextChallenge: string;
  summary: string;
};

type FeedbackResponse = {
  feedback: SimulatorFeedback;
  disclaimer: string;
};

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

function ScenarioIcon({ id }: { id: string }) {
  switch (id) {
    case "job-interview":
      return <Briefcase size={23} />;
    case "international-meeting":
      return <Globe2 size={23} />;
    case "negotiation":
      return <Handshake size={23} />;
    case "workplace-conflict":
      return <Users size={23} />;
    default:
      return <MessageCircle size={23} />;
  }
}

function ScoreBar({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  const safeValue = Math.max(0, Math.min(100, value));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
          {label}
        </span>
        <span className="text-sm font-bold tabular-nums text-slate-900 dark:text-white">
          {safeValue}/100
        </span>
      </div>

      <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-700"
          style={{ width: `${safeValue}%` }}
        />
      </div>
    </div>
  );
}

export default function CommunicationSimulatorPage() {
  const router = useRouter();
  const bottomRef = useRef<HTMLDivElement>(null);

  const [view, setView] = useState<View>("loading");
  const [learnerName, setLearnerName] = useState("Learner");

  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [selectedScenario, setSelectedScenario] =
    useState<Scenario | null>(null);

  const [sessionId, setSessionId] = useState("");
  const [messages, setMessages] = useState<SimulatorMessage[]>([]);
  const [draft, setDraft] = useState("");

  const [learnerTurns, setLearnerTurns] = useState(0);
  const [maxLearnerTurns, setMaxLearnerTurns] = useState(6);

  const [feedback, setFeedback] =
    useState<SimulatorFeedback | null>(null);
  const [disclaimer, setDisclaimer] = useState("");

  const [loadingScenarios, setLoadingScenarios] = useState(false);
  const [startingSession, setStartingSession] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [generatingFeedback, setGeneratingFeedback] = useState(false);

  const [pageError, setPageError] = useState("");
  const [actionError, setActionError] = useState("");
  const [sessionExpired, setSessionExpired] = useState(false);

  // Load scenarios through the authenticated backend API.
  async function loadScenarios() {
    setLoadingScenarios(true);
    setPageError("");

    try {
      const result = (await getApi(
        "/simulator/scenarios"
      )) as { scenarios?: Scenario[] };

      if (!Array.isArray(result.scenarios)) {
        throw new Error("The server returned an invalid scenario list.");
      }

      setScenarios(result.scenarios);
      setView("selecting");
    } catch (error) {
      setPageError(getErrorMessage(error));
      setView("unavailable");
    } finally {
      setLoadingScenarios(false);
    }
  }

  // Check that the signed-in user is a learner.
  useEffect(() => {
    const stored = localStorage.getItem("user");

    if (!stored) {
      router.replace("/login");
      return;
    }

    try {
      const user = JSON.parse(stored);

      if (String(user.role).toLowerCase() !== "learner") {
        router.replace("/login");
        return;
      }

      setLearnerName(user.name || "Learner");
      void loadScenarios();
    } catch {
      router.replace("/login");
    }
  }, [router]);

  // Keep the latest conversation message visible.
  useEffect(() => {
    if (view === "active") {
      bottomRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "end",
      });
    }
  }, [messages, sendingMessage, view]);

  // Start a new scenario session.
  async function startSession(scenario: Scenario) {
    if (startingSession) return;

    setStartingSession(true);
    setActionError("");
    setSelectedScenario(scenario);
    setFeedback(null);
    setSessionExpired(false);

    try {
      const result = (await post("/simulator/sessions", {
        scenarioId: scenario.id,
      })) as SessionResponse;

      if (
        !result.sessionId ||
        !Array.isArray(result.messages)
      ) {
        throw new Error("The server returned an invalid session.");
      }

      setSessionId(result.sessionId);
      setMessages(result.messages);
      setLearnerTurns(0);
      setMaxLearnerTurns(
        Number(result.maxLearnerTurns) || 6
      );
      setDraft("");
      setView("active");
    } catch (error) {
      setActionError(getErrorMessage(error));
      setSelectedScenario(null);
    } finally {
      setStartingSession(false);
    }
  }

  // Send exactly one learner response to the server.
  async function sendMessage() {
    const message = draft.trim();

    if (
      !message ||
      !sessionId ||
      sendingMessage ||
      learnerTurns >= maxLearnerTurns ||
      sessionExpired
    ) {
      return;
    }

    if (message.length > 1200) {
      setActionError("Your response must be 1,200 characters or fewer.");
      return;
    }

    setSendingMessage(true);
    setActionError("");

    try {
      const result = (await post(
        `/simulator/sessions/${encodeURIComponent(sessionId)}/turn`,
        { message }
      )) as TurnResponse;

      if (!Array.isArray(result.messages)) {
        throw new Error("The server returned an invalid conversation.");
      }

      setMessages(result.messages);
      setLearnerTurns(result.learnerTurns);
      setMaxLearnerTurns(result.maxLearnerTurns);
      setDraft("");
    } catch (error) {
      const message = getErrorMessage(error);
      setActionError(message);

      if (message.toLowerCase().includes("expired")) {
        setSessionExpired(true);
      }
    } finally {
      setSendingMessage(false);
    }
  }

  // Generate the final coaching report.
  async function generateFeedback() {
    if (
      !sessionId ||
      generatingFeedback ||
      learnerTurns < 2 ||
      sessionExpired
    ) {
      return;
    }

    setGeneratingFeedback(true);
    setActionError("");

    try {
      const result = (await post(
        `/simulator/sessions/${encodeURIComponent(sessionId)}/feedback`,
        {}
      )) as FeedbackResponse;

      if (!result.feedback || !result.feedback.scores) {
        throw new Error("The server returned incomplete feedback.");
      }

      setFeedback(result.feedback);
      setDisclaimer(result.disclaimer || "");
      setView("completed");
    } catch (error) {
      const message = getErrorMessage(error);
      setActionError(message);

      if (message.toLowerCase().includes("expired")) {
        setSessionExpired(true);
      }
    } finally {
      setGeneratingFeedback(false);
    }
  }

  // Return to the scenario selection screen.
  function startOver() {
    setSelectedScenario(null);
    setSessionId("");
    setMessages([]);
    setDraft("");
    setLearnerTurns(0);
    setMaxLearnerTurns(6);
    setFeedback(null);
    setDisclaimer("");
    setActionError("");
    setSessionExpired(false);
    setView("selecting");
  }

  const canGenerateFeedback = learnerTurns >= 2;
  const turnsRemaining = Math.max(
    0,
    maxLearnerTurns - learnerTurns
  );

  return (
    <DashboardLayout role="learner">
      <div className="mx-auto max-w-6xl space-y-6">

        {/* Loading state */}
        {view === "loading" && (
          <div className="flex min-h-[55vh] flex-col items-center justify-center gap-4">
            <Loader2 className="animate-spin text-indigo-600" size={36} />
            <p className="text-sm text-[var(--muted)]">
              Preparing your communication simulator...
            </p>
          </div>
        )}

        {/* Feature unavailable or loading error */}
        {view === "unavailable" && (
          <div className="mx-auto max-w-xl rounded-3xl border border-[var(--border)] bg-white p-8 text-center shadow-sm dark:bg-slate-900">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
              <MessageCircle size={30} />
            </div>

            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Communication Simulator
            </h1>

            <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
              We couldn&apos;t load the simulator right now.
              The feature may not be enabled on this environment,
              or the server may temporarily be unavailable.
            </p>

            {pageError && (
              <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-left text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                <div className="flex items-start gap-2">
                  <AlertCircle size={18} className="mt-0.5 shrink-0" />
                  <span>{pageError}</span>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => void loadScenarios()}
              disabled={loadingScenarios}
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loadingScenarios ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <RotateCcw size={17} />
              )}
              Try again
            </button>
          </div>
        )}

        {/* Scenario selection */}
        {view === "selecting" && (
          <>
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 via-violet-700 to-blue-800 p-7 text-white shadow-lg sm:p-10">
              <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-blue-300/10 blur-3xl" />

              <div className="relative max-w-3xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide">
                  <Sparkles size={14} />
                  CULVONA COMMUNICATION LAB
                </div>

                <h1 className="mt-6 text-3xl font-bold leading-tight sm:text-4xl">
                  Practice the conversations
                  that move your career forward.
                </h1>

                <p className="mt-4 max-w-2xl text-sm leading-7 text-indigo-100 sm:text-base">
                  Welcome, {learnerName}. Improve your professional
                  communication through realistic AI-powered
                  conversations and personalised coaching.
                </p>

                <div className="mt-7 flex flex-wrap gap-3 text-xs font-medium sm:text-sm">
                  <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-2">
                    <MessageCircle size={15} />
                    Interactive practice
                  </span>
                  <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-2">
                    <Target size={15} />
                    Personalised feedback
                  </span>
                  <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-2">
                    <Clock size={15} />
                    Up to 6 responses
                  </span>
                </div>
              </div>
            </section>

            <section className="space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
                  Choose your challenge
                </p>
                <h2 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                  What would you like to practise?
                </h2>
                <p className="mt-2 text-sm text-[var(--muted)]">
                  Choose a real-world situation. Your AI conversation
                  partner will adapt to the selected scenario.
                </p>
              </div>

              {actionError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                  {actionError}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                {scenarios.map((scenario) => {
                  const selected =
                    selectedScenario?.id === scenario.id;

                  return (
                    <button
                      key={scenario.id}
                      type="button"
                      onClick={() => setSelectedScenario(scenario)}
                      className={`group rounded-2xl border p-5 text-left transition-all hover:-translate-y-0.5 hover:shadow-lg ${
                        selected
                          ? "border-indigo-500 bg-indigo-50 ring-2 ring-indigo-200 dark:bg-indigo-950/40 dark:ring-indigo-900"
                          : "border-[var(--border)] bg-white hover:border-indigo-300 dark:bg-slate-900 dark:hover:border-indigo-700"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                          <ScenarioIcon id={scenario.id} />
                        </div>

                        {selected ? (
                          <CheckCircle2
                            className="text-indigo-600"
                            size={21}
                          />
                        ) : (
                          <ChevronRight
                            className="text-slate-400 transition group-hover:translate-x-1"
                            size={21}
                          />
                        )}
                      </div>

                      <h3 className="mt-5 text-lg font-bold text-slate-900 dark:text-white">
                        {scenario.title}
                      </h3>

                      <p className="mt-2 min-h-12 text-sm leading-6 text-[var(--muted)]">
                        {scenario.description}
                      </p>

                      <p className="mt-4 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                        Select scenario
                      </p>
                    </button>
                  );
                })}
              </div>

              {selectedScenario && (
                <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-indigo-200 bg-indigo-50 p-5 dark:border-indigo-900 dark:bg-indigo-950/30 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
                      Selected challenge
                    </p>
                    <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                      {selectedScenario.title}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void startSession(selectedScenario)}
                    disabled={startingSession}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
                  >
                    {startingSession ? (
                      <>
                        <Loader2 size={17} className="animate-spin" />
                        Starting session...
                      </>
                    ) : (
                      <>
                        Start practice
                        <ChevronRight size={17} />
                      </>
                    )}
                  </button>
                </div>
              )}
            </section>

            <section className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-[var(--border)] bg-white p-5 dark:bg-slate-900">
                <MessageCircle className="text-indigo-600" size={22} />
                <h3 className="mt-3 font-semibold text-slate-900 dark:text-white">
                  Real conversations
                </h3>
                <p className="mt-1 text-sm leading-6 text-[var(--muted)]">
                  Respond naturally to realistic professional situations.
                </p>
              </div>

              <div className="rounded-2xl border border-[var(--border)] bg-white p-5 dark:bg-slate-900">
                <TrendingUp className="text-indigo-600" size={22} />
                <h3 className="mt-3 font-semibold text-slate-900 dark:text-white">
                  Actionable coaching
                </h3>
                <p className="mt-1 text-sm leading-6 text-[var(--muted)]">
                  Understand your strengths and areas to improve.
                </p>
              </div>

              <div className="rounded-2xl border border-[var(--border)] bg-white p-5 dark:bg-slate-900">
                <ShieldCheck className="text-indigo-600" size={22} />
                <h3 className="mt-3 font-semibold text-slate-900 dark:text-white">
                  Constructive feedback
                </h3>
                <p className="mt-1 text-sm leading-6 text-[var(--muted)]">
                  Receive respectful feedback based on your actual responses.
                </p>
              </div>
            </section>
          </>
        )}

        {/* Active conversation */}
        {view === "active" && selectedScenario && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={startOver}
                disabled={sendingMessage || generatingFeedback}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--muted)] transition hover:text-indigo-600"
              >
                <ArrowLeft size={17} />
                All scenarios
              </button>

              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-white px-3 py-2 text-xs font-semibold text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                <Clock size={15} />
                Session expires after 2 hours
              </span>
            </div>

            <section className="rounded-3xl border border-[var(--border)] bg-white p-5 shadow-sm dark:bg-slate-900 sm:p-7">
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                    <ScenarioIcon id={selectedScenario.id} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
                      Active simulation
                    </p>
                    <h1 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                      {selectedScenario.title}
                    </h1>
                  </div>
                </div>

                <div className="min-w-48">
                  <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[var(--muted)]">
                    <span>Your progress</span>
                    <span className="tabular-nums">
                      {learnerTurns}/{maxLearnerTurns} responses
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-indigo-600 transition-all duration-500"
                      style={{
                        width: `${
                          maxLearnerTurns > 0
                            ? (learnerTurns / maxLearnerTurns) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </section>

            <section className="overflow-hidden rounded-3xl border border-[var(--border)] bg-white shadow-sm dark:bg-slate-900">
              <div className="flex items-center gap-3 border-b border-[var(--border)] p-4 sm:p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
                  <Sparkles size={19} />
                </div>
                <div>
                  <h2 className="font-bold text-slate-900 dark:text-white">
                    Culvona AI Conversation Partner
                  </h2>
                  <p className="text-xs text-[var(--muted)]">
                    Your professional practice partner
                  </p>
                </div>
                <span className="ml-auto flex items-center gap-1.5 text-xs font-medium text-emerald-600">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Session active
                </span>
              </div>

              <div className="max-h-[560px] min-h-[350px] space-y-5 overflow-y-auto bg-slate-50/70 p-4 dark:bg-slate-950/40 sm:p-6">
                {messages.map((message, index) => {
                  const isUser = message.role === "user";

                  return (
                    <div
                      key={`${index}-${message.role}`}
                      className={`flex items-end gap-3 ${
                        isUser ? "justify-end" : "justify-start"
                      }`}
                    >
                      {!isUser && (
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                          <Sparkles size={17} />
                        </div>
                      )}

                      <div
                        className={`max-w-[88%] rounded-2xl px-4 py-3 sm:max-w-[75%] ${
                          isUser
                            ? "rounded-br-md bg-indigo-600 text-white"
                            : "rounded-bl-md border border-[var(--border)] bg-white text-slate-800 dark:bg-slate-900 dark:text-slate-200"
                        }`}
                      >
                        <p className="mb-1 text-[10px] font-bold uppercase tracking-wide opacity-70">
                          {isUser ? "You" : "AI partner"}
                        </p>
                        <p className="whitespace-pre-wrap text-sm leading-7">
                          {message.content}
                        </p>
                      </div>

                      {isUser && (
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          <Users size={17} />
                        </div>
                      )}
                    </div>
                  );
                })}

                {sendingMessage && (
                  <div className="flex items-end gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      <Sparkles size={17} />
                    </div>
                    <div className="rounded-2xl rounded-bl-md border border-[var(--border)] bg-white px-4 py-3 dark:bg-slate-900">
                      <div className="flex items-center gap-2 text-sm text-[var(--muted)]">
                        <Loader2 className="animate-spin" size={15} />
                        Preparing a response...
                      </div>
                    </div>
                  </div>
                )}

                <div ref={bottomRef} />
              </div>

              <div className="border-t border-[var(--border)] p-4 sm:p-5">
                {sessionExpired ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                    This session has expired. Start a new practice session to continue.
                  </div>
                ) : learnerTurns >= maxLearnerTurns ? (
                  <div className="rounded-xl bg-indigo-50 p-4 text-sm text-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-200">
                    You have completed all {maxLearnerTurns} responses.
                    You can now request your coaching report.
                  </div>
                ) : (
                  <>
                    <label
                      htmlFor="simulator-message"
                      className="mb-2 block text-sm font-semibold text-slate-800 dark:text-slate-200"
                    >
                      Your response
                    </label>

                    <textarea
                      id="simulator-message"
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      onKeyDown={(event) => {
                        if (
                          event.key === "Enter" &&
                          !event.shiftKey
                        ) {
                          event.preventDefault();
                          void sendMessage();
                        }
                      }}
                      maxLength={1200}
                      rows={3}
                      disabled={sendingMessage || sessionExpired}
                      placeholder="Write your response here... (Enter to send, Shift + Enter for a new line)"
                      className="w-full resize-y rounded-xl border border-[var(--border)] bg-white px-4 py-3 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:opacity-60 dark:bg-slate-950 dark:text-white dark:focus:ring-indigo-950"
                    />

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs text-[var(--muted)]">
                        {draft.length}/1200 characters
                        {" · "}
                        {turnsRemaining} responses remaining
                      </span>

                      <button
                        type="button"
                        onClick={() => void sendMessage()}
                        disabled={
                          !draft.trim() ||
                          sendingMessage ||
                          learnerTurns >= maxLearnerTurns
                        }
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {sendingMessage ? (
                          <>
                            <Loader2
                              size={16}
                              className="animate-spin"
                            />
                            Sending...
                          </>
                        ) : (
                          <>
                            Send response
                            <Send size={16} />
                          </>
                        )}
                      </button>
                    </div>
                  </>
                )}

                {actionError && (
                  <div className="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                    <AlertCircle size={17} className="mt-0.5 shrink-0" />
                    <span>{actionError}</span>
                  </div>
                )}

                <div className="mt-5 flex flex-col gap-3 border-t border-[var(--border)] pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                      Ready for your coaching report?
                    </p>
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      {canGenerateFeedback
                        ? "Your responses are ready for AI evaluation."
                        : "Complete at least 2 responses first."}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void generateFeedback()}
                    disabled={
                      !canGenerateFeedback ||
                      generatingFeedback ||
                      sendingMessage ||
                      sessionExpired
                    }
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
                  >
                    {generatingFeedback ? (
                      <>
                        <Loader2
                          size={17}
                          className="animate-spin"
                        />
                        Evaluating...
                      </>
                    ) : (
                      <>
                        Get my feedback
                        <Award size={17} />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </section>

            <p className="flex items-start gap-2 text-xs leading-5 text-[var(--muted)]">
              <ShieldCheck size={15} className="mt-0.5 shrink-0" />
              Your conversation is evaluated for communication coaching.
              Scores are estimates, not scientifically validated assessments.
            </p>
          </>
        )}

        {/* Completed session and coaching report */}
        {view === "completed" && feedback && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-400">
                  Practice completed
                </p>
                <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl">
                  Your communication report
                </h1>
                <p className="mt-2 text-sm text-[var(--muted)]">
                  {selectedScenario?.title} · {learnerTurns} responses
                </p>
              </div>

              <button
                type="button"
                onClick={startOver}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                <RotateCcw size={17} />
                Practise again
              </button>
            </div>

            <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 via-violet-700 to-blue-800 p-6 text-white shadow-lg sm:p-9">
              <div className="flex flex-col items-center gap-6 sm:flex-row">
                <div className="flex h-36 w-36 shrink-0 flex-col items-center justify-center rounded-full border-4 border-white/30 bg-white/10">
                  <span className="text-5xl font-bold tabular-nums">
                    {feedback.overallScore}
                  </span>
                  <span className="mt-1 text-xs font-medium text-indigo-100">
                    OUT OF 100
                  </span>
                </div>

                <div className="text-center sm:text-left">
                  <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold">
                    <Award size={14} />
                    AI COMMUNICATION ASSESSMENT
                  </div>
                  <h2 className="mt-4 text-2xl font-bold sm:text-3xl">
                    Your practice is complete.
                  </h2>
                  <p className="mt-3 max-w-2xl text-sm leading-7 text-indigo-100">
                    {feedback.summary}
                  </p>
                </div>
              </div>
            </section>

            <section className="rounded-3xl border border-[var(--border)] bg-white p-6 shadow-sm dark:bg-slate-900 sm:p-8">
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                  <Target size={21} />
                </div>
                <div>
                  <h2 className="font-bold text-slate-900 dark:text-white">
                    Your communication skills
                  </h2>
                  <p className="text-sm text-[var(--muted)]">
                    Coaching estimates across five areas
                  </p>
                </div>
              </div>

              <div className="grid gap-x-10 gap-y-6 md:grid-cols-2">
                <ScoreBar label="Clarity" value={feedback.scores.clarity} />
                <ScoreBar
                  label="Professionalism"
                  value={feedback.scores.professionalism}
                />
                <ScoreBar label="Empathy" value={feedback.scores.empathy} />
                <ScoreBar
                  label="Cultural awareness"
                  value={feedback.scores.culturalAwareness}
                />
                <ScoreBar
                  label="Relevance"
                  value={feedback.scores.relevance}
                />
              </div>
            </section>

            <div className="grid gap-5 md:grid-cols-2">
              <section className="rounded-3xl border border-[var(--border)] bg-white p-6 shadow-sm dark:bg-slate-900">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    <CheckCircle2 size={21} />
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Your strengths
                  </h2>
                </div>

                {feedback.strengths.length > 0 ? (
                  <ul className="mt-5 space-y-3">
                    {feedback.strengths.map((item, index) => (
                      <li
                        key={index}
                        className="flex items-start gap-3 text-sm leading-6 text-slate-700 dark:text-slate-300"
                      >
                        <CheckCircle2
                          size={17}
                          className="mt-1 shrink-0 text-emerald-600"
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-sm text-[var(--muted)]">
                    No specific strengths were returned.
                  </p>
                )}
              </section>

              <section className="rounded-3xl border border-[var(--border)] bg-white p-6 shadow-sm dark:bg-slate-900">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                    <TrendingUp size={21} />
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Areas to improve
                  </h2>
                </div>

                {feedback.improvements.length > 0 ? (
                  <ul className="mt-5 space-y-3">
                    {feedback.improvements.map((item, index) => (
                      <li
                        key={index}
                        className="flex items-start gap-3 text-sm leading-6 text-slate-700 dark:text-slate-300"
                      >
                        <Target
                          size={17}
                          className="mt-1 shrink-0 text-amber-600"
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-sm text-[var(--muted)]">
                    No specific improvement areas were returned.
                  </p>
                )}
              </section>
            </div>

            <section className="rounded-3xl border border-indigo-200 bg-indigo-50 p-6 dark:border-indigo-900 dark:bg-indigo-950/30 sm:p-8">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300">
                  <Lightbulb size={21} />
                </div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  A stronger way to respond
                </h2>
              </div>

              <p className="mt-5 whitespace-pre-wrap text-sm leading-7 text-slate-700 dark:text-slate-300">
                {feedback.suggestedResponse}
              </p>
            </section>

            <section className="rounded-3xl border border-[var(--border)] bg-white p-6 shadow-sm dark:bg-slate-900 sm:p-8">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                  <BookOpen size={21} />
                </div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Your next challenge
                </h2>
              </div>

              <p className="mt-4 text-sm leading-7 text-slate-700 dark:text-slate-300">
                {feedback.nextChallenge}
              </p>
            </section>

            <div className="rounded-2xl border border-[var(--border)] p-4 text-xs leading-6 text-[var(--muted)]">
              <div className="flex items-start gap-2">
                <ShieldCheck size={16} className="mt-0.5 shrink-0" />
                <p>
                  {disclaimer ||
                    "Scores are AI-generated coaching estimates, not scientifically validated assessments."}
                  {" "}Use this report as guidance for learning and improvement,
                  not as a formal employment or proficiency assessment.
                </p>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}