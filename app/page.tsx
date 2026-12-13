"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties, MouseEvent } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Download,
  BrainCircuit,
  Globe2,
  GraduationCap,
  Handshake,
  Lock,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";

/* ==================================================================
   CONTENT — descriptive only. No fake user counts, logos or reviews.
================================================================== */

const greetings = [
  { w: "Hello", l: "English" },
  { w: "Namaste", l: "Hindi" },
  { w: "Bonjour", l: "French" },
  { w: "Hola", l: "Spanish" },
  { w: "こんにちは", l: "Japanese" },
  { w: "مرحبا", l: "Arabic" },
  { w: "Olá", l: "Portuguese" },
  { w: "Hallo", l: "German" },
  { w: "Jambo", l: "Swahili" },
  { w: "你好", l: "Chinese" },
  { w: "안녕하세요", l: "Korean" },
  { w: "Ciao", l: "Italian" },
];

const tabs = [
  {
    id: "scenarios",
    label: "Scenarios",
    icon: MessageSquare,
    title: "Practise real workplace moments",
    text: "Step into realistic situations, choose how you would respond and reflect on the impact of each choice.",
    points: [
      "Situations drawn from everyday global work",
      "Reflect on choices, not stereotypes",
      "Build confidence before the real conversation",
    ],
  },
  {
    id: "workshops",
    label: "Workshops",
    icon: CalendarDays,
    title: "Trainer-led programmes, organised",
    text: "Coordinate workshops, assign facilitators, enrol learners and keep every session on track.",
    points: [
      "Assigned facilitators and learner enrolment",
      "Session planning and attendance",
      "One place for programme teams",
    ],
  },
  {
    id: "learning",
    label: "Learning",
    icon: BookOpen,
    title: "Modules with a clear route",
    text: "Structured programmes, lessons and resources, with free and premium modules clearly marked.",
    points: [
      "Programmes, modules and lessons",
      "Video and learning resources",
      "Quizzes to check understanding",
    ],
  },
  {
    id: "achievements",
    label: "Achievements",
    icon: Award,
    title: "Progress you can see and share",
    text: "Follow your learning journey and earn recognition as programme requirements are completed.",
    points: [
      "Progress tracking for every learner",
      "Milestones and achievement badges",
      "Certificates on completion",
    ],
  },
];

const features = [
  {
    icon: MessageSquare,
    title: "Interactive cultural scenarios",
    text: "Practise responses to realistic workplace situations and learn from every choice.",
  },
  {
    icon: Handshake,
    title: "Diversity, equity & inclusion",
    text: "Corporate learning that helps teams create space for different perspectives.",
  },
  {
    icon: Globe2,
    title: "Global workplace etiquette",
    text: "Build confidence in meetings, feedback and professional expectations across borders.",
  },
  {
    icon: CalendarDays,
    title: "Workshop management",
    text: "Plan sessions, assign facilitators, enrol learners and record attendance.",
  },
  {
    icon: BarChart3,
    title: "Progress tracking",
    text: "Give learners and programme teams clear visibility into participation and progress.",
  },
  {
    icon: ClipboardCheck,
    title: "Pre- and post-training assessments",
    text: "Check understanding before and after learning, then review the progress made.",
  },
  {
    icon: BrainCircuit,
    title: "AI Learning Coach",
    text: "Get learning-related guidance and explanations while practising professional skills.",
  },
  {
    icon: Award,
    title: "Achievements & certificates",
    text: "Recognise completed learning with milestones, badges and certificates.",
  },
];

const journey = [
  { n: "01", title: "Discover", text: "Explore the programmes available and choose the learning that fits your goals." },
  { n: "02", title: "Practise", text: "Work through scenarios and knowledge checks that mirror real workplaces." },
  { n: "03", title: "Learn", text: "Follow lessons, resources and trainer-led sessions at each stage." },
  { n: "04", title: "Improve", text: "Review your progress and earn achievements as you complete requirements." },
];

/* Every workspace goes to /login — the existing role-based routing then
   sends each person to the dashboard that matches their role. */
const workspaces = [
  {
    icon: ShieldCheck,
    label: "Administrator",
    title: "Run the whole platform",
    text: "Manage programmes, organisations, user access, facilitator assignments and learning reports.",
  },
  {
    icon: GraduationCap,
    label: "Facilitator",
    title: "Guide every session",
    text: "Access assigned programmes, work with learning content, review learners and record attendance.",
  },
  {
    icon: Users,
    label: "Learner",
    title: "Grow your skills",
    text: "Explore enrolled programmes, complete lessons and assessments, and follow your progress.",
  },
];

const impact = [
  "Organise learning programmes across your organisation",
  "Assign facilitators and support employee participation",
  "Track progress and review programme outcomes",
  "Recognise achievement with badges and certificates",
];

const dockLinks = [
  { id: "platform", label: "Platform" },
  { id: "features", label: "Features" },
  { id: "journey", label: "Journey" },
  { id: "impact", label: "Impact" },
  { id: "workspaces", label: "Workspaces" },
];

// Opens the current Android build page on Expo. Visitors can download/install
// the APK from the build page; this is intentionally not marked as a direct file download.
const ANDROID_APP_BUILD_URL =
  "https://expo.dev/accounts/samarth7272/projects/culturebridge-mobile/builds/05127cf0-568e-4251-9106-6a9f170983e6";

/* ==================================================================
   SMALL HELPERS
================================================================== */

const delay = (ms: number): CSSProperties =>
  ({ "--d": `${ms}ms` }) as CSSProperties;

/** Makes a card's spotlight follow the pointer. */
const spot = (e: MouseEvent<HTMLElement>) => {
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  el.style.setProperty("--mx", `${e.clientX - r.left}px`);
  el.style.setProperty("--my", `${e.clientY - r.top}px`);
};

/** Original CultureBridge mark: an arch (the bridge) joining two nodes. */
function BridgeMark({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M5 27 C 11 7, 29 7, 35 27"
        stroke="rgb(var(--cb-cyan))"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M10 27 C 15 15, 25 15, 30 27"
        stroke="rgb(var(--cb-violet))"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path d="M3 31 H37" stroke="var(--champagne)" strokeWidth="2" strokeLinecap="round" />
      <circle cx="5" cy="27" r="3" fill="rgb(var(--cb-cyan))" />
      <circle cx="35" cy="27" r="3" fill="rgb(var(--cb-magenta))" />
      <circle cx="20" cy="11.5" r="2.4" fill="var(--champagne)" />
    </svg>
  );
}

/* ==================================================================
   GLOBE — a draggable canvas of connected hubs and pulsing pathways
================================================================== */

const HUBS: [number, number][] = [
  [51.5, -0.1],
  [40.7, -74],
  [19.1, 72.9],
  [1.35, 103.8],
  [35.7, 139.7],
  [-33.9, 151.2],
  [-23.5, -46.6],
  [25.2, 55.3],
  [-1.3, 36.8],
  [52.5, 13.4],
  [37.8, -122.4],
  [30, 31.2],
];

const LINKS: [number, number][] = [
  [0, 1],
  [1, 10],
  [0, 7],
  [7, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [1, 6],
  [0, 8],
  [8, 2],
  [9, 4],
  [10, 4],
  [11, 9],
  [6, 8],
  [3, 5],
];

type Vec = [number, number, number];

function toVec(lat: number, lon: number): Vec {
  const la = (lat * Math.PI) / 180;
  const lo = (lon * Math.PI) / 180;
  return [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)];
}

function slerp(a: Vec, b: Vec, t: number): Vec {
  const dot = Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  const om = Math.acos(dot);
  if (om < 1e-4) return a;
  const s = Math.sin(om);
  const k1 = Math.sin((1 - t) * om) / s;
  const k2 = Math.sin(t * om) / s;
  return [k1 * a[0] + k2 * b[0], k1 * a[1] + k2 * b[1], k1 * a[2] + k2 * b[2]];
}

function GlobeCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const c2d: CanvasRenderingContext2D = ctx;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ---- geometry (built once) ---- */
    const DOTS: Vec[] = [];
    const N = 760;
    for (let i = 0; i < N; i++) {
      const y = 1 - (2 * (i + 0.5)) / N;
      const r = Math.sqrt(1 - y * y);
      const th = i * 2.399963;
      DOTS.push([Math.cos(th) * r, y, Math.sin(th) * r]);
    }
    const hubVecs: Vec[] = HUBS.map(([la, lo]) => toVec(la, lo));
    const STEPS = 44;
    const arcs: Vec[][] = LINKS.map(([a, b]) => {
      const pts: Vec[] = [];
      for (let s = 0; s <= STEPS; s++) {
        const t = s / STEPS;
        const p = slerp(hubVecs[a], hubVecs[b], t);
        const lift = 1 + 0.2 * Math.sin(Math.PI * t);
        pts.push([p[0] * lift, p[1] * lift, p[2] * lift]);
      }
      return pts;
    });

    /* ---- state ---- */
    let w = 0;
    let h = 0;
    let raf = 0;
    let rot = 0.5;
    let tilt = 0.32;
    let vel = 0.003;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let onScreen = true;
    let frame = 0;
    let cyan = "34,211,238";
    let violet = "167,139,250";
    let magenta = "236,72,153";
    let ink = "244,239,228";

    const readColors = () => {
      const cs = getComputedStyle(canvas);
      const f = (name: string, fallback: string) => {
        const v = cs.getPropertyValue(name).trim();
        return v ? v.split(/\s+/).join(",") : fallback;
      };
      cyan = f("--cb-cyan", cyan);
      violet = f("--cb-violet", violet);
      magenta = f("--cb-magenta", magenta);
      ink = f("--cb-ink", ink);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      readColors();
    };

    const rotate = (v: Vec): Vec => {
      const cr = Math.cos(rot);
      const sr = Math.sin(rot);
      const x1 = v[0] * cr + v[2] * sr;
      const z1 = -v[0] * sr + v[2] * cr;
      const ct = Math.cos(tilt);
      const st = Math.sin(tilt);
      return [x1, v[1] * ct - z1 * st, v[1] * st + z1 * ct];
    };

    const draw = (now: number) => {
      const time = now / 1000;
      const R = Math.min(w, h) * 0.38;
      const cx = w / 2;
      const cy = h / 2;
      c2d.clearRect(0, 0, w, h);

      /* atmosphere glow */
      const glow = c2d.createRadialGradient(cx, cy, R * 0.7, cx, cy, R * 1.45);
      glow.addColorStop(0, `rgba(${cyan},0.16)`);
      glow.addColorStop(0.6, `rgba(${violet},0.07)`);
      glow.addColorStop(1, "rgba(0,0,0,0)");
      c2d.fillStyle = glow;
      c2d.fillRect(0, 0, w, h);

      /* sphere body */
      const body = c2d.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
      body.addColorStop(0, `rgba(${cyan},0.10)`);
      body.addColorStop(1, `rgba(${violet},0.04)`);
      c2d.beginPath();
      c2d.arc(cx, cy, R, 0, Math.PI * 2);
      c2d.fillStyle = body;
      c2d.fill();
      c2d.lineWidth = 1;
      c2d.strokeStyle = `rgba(${cyan},0.28)`;
      c2d.stroke();

      /* dots */
      for (let i = 0; i < DOTS.length; i++) {
        const p = rotate(DOTS[i]);
        const front = p[2] > 0;
        const a = front ? 0.18 + 0.5 * p[2] : 0.05;
        const s = front ? 1 + p[2] * 0.9 : 0.8;
        c2d.fillStyle = front ? `rgba(${ink},${a})` : `rgba(${ink},${a})`;
        c2d.fillRect(cx + p[0] * R - s / 2, cy - p[1] * R - s / 2, s, s);
      }

      /* connection arcs + travelling pulses */
      for (let k = 0; k < arcs.length; k++) {
        const pts = arcs[k].map(rotate);
        c2d.lineWidth = 1.3;
        for (let s = 0; s < STEPS; s++) {
          const a = pts[s];
          const b = pts[s + 1];
          if (a[2] < 0.02 || b[2] < 0.02) continue;
          const alpha = 0.18 + 0.5 * Math.min(a[2], b[2]);
          c2d.strokeStyle = `rgba(${violet},${alpha})`;
          c2d.beginPath();
          c2d.moveTo(cx + a[0] * R, cy - a[1] * R);
          c2d.lineTo(cx + b[0] * R, cy - b[1] * R);
          c2d.stroke();
        }

        const phase = (time * 0.22 + k * 0.173) % 1;
        const head = Math.floor(phase * STEPS);
        for (let tr = 0; tr < 7; tr++) {
          const idx = head - tr;
          if (idx < 1) continue;
          const a = pts[idx - 1];
          const b = pts[idx];
          if (a[2] < 0.02 || b[2] < 0.02) continue;
          c2d.strokeStyle = `rgba(${cyan},${0.9 - tr * 0.12})`;
          c2d.lineWidth = 2.2 - tr * 0.15;
          c2d.beginPath();
          c2d.moveTo(cx + a[0] * R, cy - a[1] * R);
          c2d.lineTo(cx + b[0] * R, cy - b[1] * R);
          c2d.stroke();
        }
        const hp = pts[head];
        if (hp && hp[2] > 0.02) {
          const g = c2d.createRadialGradient(cx + hp[0] * R, cy - hp[1] * R, 0, cx + hp[0] * R, cy - hp[1] * R, 9);
          g.addColorStop(0, `rgba(${magenta},0.95)`);
          g.addColorStop(1, `rgba(${magenta},0)`);
          c2d.fillStyle = g;
          c2d.beginPath();
          c2d.arc(cx + hp[0] * R, cy - hp[1] * R, 9, 0, Math.PI * 2);
          c2d.fill();
        }
      }

      /* hubs with expanding rings */
      for (let i = 0; i < hubVecs.length; i++) {
        const p = rotate(hubVecs[i]);
        if (p[2] < 0.02) continue;
        const x = cx + p[0] * R;
        const y = cy - p[1] * R;
        const ph = (time * 0.6 + i * 0.37) % 1;
        c2d.beginPath();
        c2d.arc(x, y, 3 + ph * 13, 0, Math.PI * 2);
        c2d.strokeStyle = `rgba(${cyan},${(1 - ph) * 0.5 * p[2]})`;
        c2d.lineWidth = 1.2;
        c2d.stroke();
        c2d.beginPath();
        c2d.arc(x, y, 3.4, 0, Math.PI * 2);
        c2d.fillStyle = `rgba(${cyan},${0.55 + 0.45 * p[2]})`;
        c2d.fill();
        c2d.beginPath();
        c2d.arc(x, y, 1.4, 0, Math.PI * 2);
        c2d.fillStyle = "#ffffff";
        c2d.fill();
      }
    };

    const loop = (now: number) => {
      if (onScreen) {
        if (!dragging) {
          rot += vel;
          vel += (0.003 - vel) * 0.03;
        }
        frame++;
        if (frame % 120 === 0) readColors();
        draw(now);
      }
      raf = requestAnimationFrame(loop);
    };

    /* ---- pointer dragging ---- */
    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      rot += dx * 0.007;
      vel = dx * 0.0016;
      tilt = Math.max(-0.7, Math.min(0.95, tilt + dy * 0.004));
      if (reduce) draw(performance.now());
    };
    const onUp = () => {
      dragging = false;
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    const ro = new ResizeObserver(() => {
      resize();
      if (reduce) draw(performance.now());
    });
    ro.observe(canvas);

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver(
        (entries) => {
          onScreen = entries[0]?.isIntersecting ?? true;
        },
        { threshold: 0 }
      );
      io.observe(canvas);
    }

    resize();
    if (reduce) {
      draw(performance.now());
    } else {
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io?.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      className="cb-canvas h-full w-full"
      role="img"
      aria-label="Interactive globe showing connected learning hubs around the world. Drag to rotate."
    />
  );
}

/* ==================================================================
   RADAR — illustrative cultural-skills profile that keeps morphing
================================================================== */

const RADAR_LABELS = ["Communication", "Inclusion", "Etiquette", "Collaboration", "Leadership"];
const RADAR_PRESETS = [
  [0.82, 0.6, 0.7, 0.9, 0.55],
  [0.6, 0.86, 0.9, 0.65, 0.8],
  [0.9, 0.74, 0.55, 0.7, 0.88],
];
const RC = 160;
const RR = 100;

function radarPoint(v: number, i: number): [number, number] {
  const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
  return [RC + Math.cos(a) * RR * v, RC + Math.sin(a) * RR * v];
}

function radarString(values: number[]): string {
  return values
    .map((v, i) => radarPoint(v, i).map((n) => n.toFixed(1)).join(","))
    .join(" ");
}

function Radar() {
  const polyRef = useRef<SVGPolygonElement>(null);

  useEffect(() => {
    const poly = polyRef.current;
    if (!poly) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    const current = [...RADAR_PRESETS[0]];
    let target = 0;
    let raf = 0;

    const swap = window.setInterval(() => {
      target = (target + 1) % RADAR_PRESETS.length;
    }, 3200);

    const loop = () => {
      for (let i = 0; i < current.length; i++) {
        current[i] += (RADAR_PRESETS[target][i] - current[i]) * 0.045;
      }
      poly.setAttribute("points", radarString(current));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      window.clearInterval(swap);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <svg
      viewBox="0 0 320 320"
      className="mx-auto w-full max-w-md"
      role="img"
      aria-label="Illustrative radar chart of five cultural skills"
    >
      <defs>
        <linearGradient id="cbRadarFill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="rgb(var(--cb-cyan))" stopOpacity="0.5" />
          <stop offset="100%" stopColor="rgb(var(--cb-magenta))" stopOpacity="0.35" />
        </linearGradient>
      </defs>
      {[1, 0.66, 0.33].map((s) => (
        <polygon
          key={s}
          points={radarString([s, s, s, s, s])}
          fill="none"
          stroke="var(--border)"
          strokeWidth="1"
        />
      ))}
      {RADAR_LABELS.map((label, i) => {
        const [x, y] = radarPoint(1, i);
        const [lx, ly] = radarPoint(1.24, i);
        return (
          <g key={label}>
            <line x1={RC} y1={RC} x2={x} y2={y} stroke="var(--border)" strokeWidth="1" />
            <text
              x={lx}
              y={ly}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize="10.5"
              fontWeight="700"
              fill="var(--muted)"
            >
              {label}
            </text>
          </g>
        );
      })}
      <polygon
        ref={polyRef}
        points={radarString(RADAR_PRESETS[0])}
        fill="url(#cbRadarFill)"
        stroke="rgb(var(--cb-cyan))"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ==================================================================
   TAB VISUALS (illustrative sample content, not real data)
================================================================== */

function TabVisual({ id }: { id: string }) {
  const [scenarioChoice, setScenarioChoice] = useState<number | null>(null);

  if (id === "scenarios") {
    const choices = [
      "Call them out in front of the group",
      "Invite their input ahead of the meeting",
      "Assume they have nothing to add",
    ];

    return (
      <div className="space-y-3">
        <div className="max-w-[92%] rounded-2xl rounded-tl-sm border border-[var(--border)] bg-[var(--surface-2)] p-4 text-sm leading-6 text-[var(--text)]">
          A teammate in another time zone stays quiet in meetings. What do you do?
        </div>
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--muted)]">
          Choose a response to preview the learning feedback
        </p>
        {choices.map((choice, i) => {
          const selected = scenarioChoice === i;
          const recommended = i === 1;
          return (
            <button
              key={choice}
              type="button"
              aria-pressed={selected}
              onClick={() => setScenarioChoice(i)}
              className={`cb-choice flex w-full items-center gap-3 rounded-xl border p-3 text-left text-sm font-semibold transition ${
                selected
                  ? "cb-choice-selected"
                  : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:border-[rgb(var(--cb-cyan)/0.55)] hover:text-[var(--text)]"
              }`}
              style={delay(100 + i * 90)}
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current">
                {selected && <span className="h-2.5 w-2.5 rounded-full bg-current" />}
              </span>
              {choice}
              {recommended && (
                <span className="ml-auto shrink-0 rounded-full bg-[rgb(var(--cb-cyan)/0.12)] px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-[rgb(var(--cb-cyan))]">
                  Consider
                </span>
              )}
            </button>
          );
        })}
        {scenarioChoice !== null && (
          <div className="cb-feedback rounded-xl border p-4 text-sm leading-6" role="status" aria-live="polite">
            <p className="font-bold text-[var(--text)]">
              {scenarioChoice === 1 ? "A more inclusive response" : "Consider another approach"}
            </p>
            <p className="mt-1 text-[var(--muted)]">
              {scenarioChoice === 1
                ? "Inviting input before the meeting can give your teammate time and space to contribute. Ask what participation style works best for them."
                : "Avoid assumptions or public pressure. A private, respectful invitation can help you understand how this teammate prefers to contribute."}
            </p>
          </div>
        )}
      </div>
    );
  }

  if (id === "workshops") {
    const items = [
      { t: "Welcome & goals", s: "Done" },
      { t: "Communication styles", s: "Done" },
      { t: "Scenario lab", s: "Live" },
      { t: "Reflection & next steps", s: "Next" },
    ];
    return (
      <ol className="relative space-y-4 border-l border-[var(--border)] pl-6">
        {items.map((it, i) => (
          <li key={it.t} className="cb-rise relative" style={delay(i * 120)}>
            <span
              className={`absolute -left-[31px] top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full ${
                it.s === "Next" ? "bg-[var(--border)]" : "bg-[rgb(var(--cb-cyan))]"
              }`}
            >
              {it.s === "Live" && <span className="cb-pulse" />}
            </span>
            <p className="text-sm font-bold text-[var(--text)]">{it.t}</p>
            <p className="text-xs font-semibold text-[var(--muted)]">{it.s}</p>
          </li>
        ))}
      </ol>
    );
  }

  if (id === "learning") {
    const mods = [
      { t: "Foundations of cross-cultural work", p: 100, free: true },
      { t: "Inclusive meetings", p: 64, free: true },
      { t: "Global business etiquette", p: 0, free: false },
    ];
    return (
      <div className="space-y-4">
        {mods.map((m, i) => (
          <div key={m.t} className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-bold text-[var(--text)]">{m.t}</p>
              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                  m.free
                    ? "bg-[rgb(var(--cb-cyan)/0.15)] text-[rgb(var(--cb-cyan))]"
                    : "bg-[rgb(var(--cb-champagne)/0.18)] text-[var(--champagne)]"
                }`}
              >
                {!m.free && <Lock size={10} />}
                {m.free ? "Free" : "Premium"}
              </span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--border)]">
              <div
                className="cb-grow h-full rounded-full bg-gradient-to-r from-[rgb(var(--cb-cyan))] to-[rgb(var(--cb-violet))]"
                style={{ width: `${m.p}%`, animationDelay: `${i * 150}ms` }}
              />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:gap-8">
      <div className="relative h-32 w-32 shrink-0">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
          <circle cx="50" cy="50" r="44" fill="none" stroke="var(--border)" strokeWidth="8" />
          <circle
            cx="50"
            cy="50"
            r="44"
            fill="none"
            stroke="rgb(var(--cb-cyan))"
            strokeWidth="8"
            strokeLinecap="round"
            className="cb-ringfill"
            style={{ "--to": 77 } as CSSProperties}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-extrabold text-[var(--text)]">72%</span>
          <span className="text-[10px] font-semibold text-[var(--muted)]">sample path</span>
        </div>
      </div>
      <div className="flex gap-3">
        {[Award, Globe2, Users].map((Icon, i) => (
          <div
            key={i}
            className="cb-rise flex h-16 w-16 items-center justify-center rounded-2xl border border-[rgb(var(--cb-champagne)/0.5)] bg-[rgb(var(--cb-champagne)/0.12)] text-[var(--champagne)]"
            style={delay(200 + i * 140)}
          >
            <Icon size={26} />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ==================================================================
   PAGE
================================================================== */

export default function Home() {
  const rootRef = useRef<HTMLElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  const [greetIdx, setGreetIdx] = useState(0);
  const [tabIdx, setTabIdx] = useState(0);
  const [autoTabs, setAutoTabs] = useState(true);
  const [showDock, setShowDock] = useState(false);
  const [activeId, setActiveId] = useState("");

  /* Greeting rotator */
  useEffect(() => {
    const t = window.setInterval(
      () => setGreetIdx((i) => (i + 1) % greetings.length),
      2400
    );
    return () => window.clearInterval(t);
  }, []);

  /* Tabs auto-advance until the visitor clicks one */
  useEffect(() => {
    if (!autoTabs) return;
    const t = window.setInterval(
      () => setTabIdx((i) => (i + 1) % tabs.length),
      7000
    );
    return () => window.clearInterval(t);
  }, [autoTabs]);

  /* Scroll reveal + progress bar + floating dock */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    root.classList.add("cb-js");
    const items = Array.from(root.querySelectorAll<HTMLElement>(".cb-reveal"));

    let observer: IntersectionObserver | null = null;
    if (reduce || typeof IntersectionObserver === "undefined") {
      items.forEach((el) => el.classList.add("is-visible"));
    } else {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              observer?.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
      );
      items.forEach((el) => observer?.observe(el));
    }

    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const bar = progressRef.current;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
        if (bar) bar.style.transform = `scaleX(${ratio})`;

        setShowDock(window.scrollY > 500);

        let current = "";
        for (const l of dockLinks) {
          const el = document.getElementById(l.id);
          if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.4) {
            current = l.id;
          }
        }
        setActiveId(current);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      observer?.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const tab = tabs[tabIdx];
  const greet = greetings[greetIdx];

  return (
    <main ref={rootRef} className="cb-home w-full space-y-24 pb-24 sm:space-y-32">
      <div ref={progressRef} className="cb-progress" aria-hidden="true" />

      {/* ============================ HERO ============================ */}
      <section
        className="cb-hero rounded-[2rem] border border-[var(--border)] bg-[var(--surface)] px-6 py-12 sm:px-10 sm:py-16 lg:px-14 lg:py-20"
        onMouseMove={spot}
      >
        <div className="cb-aurora cb-aurora-cyan -left-24 -top-24 -z-10 h-80 w-80" aria-hidden="true" />
        <div className="cb-aurora cb-aurora-violet -bottom-32 right-0 -z-10 h-96 w-96" aria-hidden="true" />
        <div className="cb-aurora cb-aurora-magenta right-1/3 top-10 -z-10 h-56 w-56" aria-hidden="true" />
        <div className="cb-dots absolute inset-0 -z-10" aria-hidden="true" />

        <div className="grid items-center gap-12 lg:grid-cols-[1.02fr_0.98fr]">
          <div>
            <div
              className="cb-rise inline-flex items-center gap-3 rounded-full border border-[var(--border)] bg-[var(--card)] py-2 pl-2 pr-4 text-xs font-bold text-[var(--muted)]"
              style={delay(0)}
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[rgb(var(--cb-cyan)/0.15)] text-[rgb(var(--cb-cyan))]">
                <Sparkles size={14} />
              </span>
              <span>Say hello in</span>
              <span key={greet.l} className="cb-word text-[var(--text)]">
                {greet.l}:&nbsp;
                <span className="text-[rgb(var(--cb-cyan))]">{greet.w}</span>
              </span>
            </div>

            <h1
              className="cb-display cb-rise mt-7 text-[2.6rem] text-[var(--text)] sm:text-6xl lg:text-[4.3rem]"
              style={delay(120)}
            >
              Where cultures
              <span className="block cb-gradient-text">connect</span>
              and teams grow.
            </h1>

            <p
              className="cb-rise mt-7 max-w-xl text-base leading-8 text-[var(--muted)] sm:text-lg"
              style={delay(260)}
            >
              CultureBridge is a corporate learning platform for cross-cultural
              communication, diversity and inclusion, and global workplace
              etiquette, with workshops, interactive scenarios and progress
              tracking in one place.
            </p>

            <div className="cb-rise mt-9 flex flex-col gap-3 sm:flex-row" style={delay(380)}>
              <Link href="/register" className="cb-btn">
                Get started
                <ArrowRight size={18} />
              </Link>
              <Link href="/login" className="cb-btn-ghost">
                Sign in
                <ArrowUpRight size={18} />
              </Link>
              <a
                href={ANDROID_APP_BUILD_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="cb-btn-ghost inline-flex items-center justify-center gap-2"
                aria-label="Open CultureBridge Android app download page on Expo"
              >
                <Download size={18} />
                Download Android app
                <ArrowUpRight size={16} />
              </a>
            </div>

            <ul
              className="cb-rise mt-9 flex flex-wrap gap-x-6 gap-y-3 text-xs font-semibold text-[var(--muted)]"
              style={delay(500)}
            >
              {["Workshops & scenarios", "Free and premium modules", "Certificates on completion"].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <CheckCircle2 size={15} className="text-[rgb(var(--cb-cyan))]" />
                  {t}
                </li>
              ))}
            </ul>
          </div>

          {/* ---- Interactive globe ---- */}
          <div className="cb-rise relative mx-auto aspect-square w-full max-w-[34rem]" style={delay(250)}>
            <GlobeCanvas />
            <span className="cb-chip cb-float-a absolute left-0 top-[12%]" aria-hidden="true">
              <Globe2 size={14} className="text-[rgb(var(--cb-cyan))]" /> Cross-cultural communication
            </span>
            <span className="cb-chip cb-float-b absolute bottom-[14%] left-[2%]" aria-hidden="true">
              <Users size={14} className="text-[rgb(var(--cb-violet))]" /> Inclusive leadership
            </span>
            <span className="cb-chip cb-float-c absolute right-0 top-[30%]" aria-hidden="true">
              <span className="cb-pulse" /> Workshop in progress
            </span>
            <p className="absolute bottom-0 right-2 text-[10px] font-semibold text-[var(--muted)]">
              Drag the globe to explore
            </p>
          </div>
        </div>
      </section>

      {/* ========================== GREETINGS ========================= */}
      <div className="space-y-3" aria-hidden="true">
        {[false, true].map((rev) => (
          <div key={String(rev)} className={`cb-marquee ${rev ? "cb-marquee-rev" : ""}`}>
            <div className="cb-marquee-track">
              {[0, 1].map((g) => (
                <div key={g} className="cb-marquee-group">
                  {(rev ? [...greetings].reverse() : greetings).map((x) => (
                    <span key={`${g}-${x.l}`} className="cb-pill">
                      <span className="text-lg font-bold text-[var(--text)]">{x.w}</span>
                      <span className="text-[11px] font-semibold uppercase tracking-widest text-[var(--muted)]">
                        {x.l}
                      </span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* ============================ PLATFORM ======================== */}
      <section id="platform" className="cb-anchor">
        <div className="cb-reveal max-w-3xl">
          <p className="cb-kicker">The platform</p>
          <h2 className="cb-display mt-5 text-4xl text-[var(--text)] sm:text-5xl">
            One platform. <span className="cb-gradient-text">Four ways to learn.</span>
          </h2>
        </div>

        <div className="cb-reveal mt-10" style={delay(100)}>
          <div className="cb-tabbar" role="tablist" aria-label="Platform capabilities">
            {tabs.map((t, i) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  role="tab"
                  id={`cb-tab-${t.id}`}
                  type="button"
                  aria-selected={i === tabIdx}
                  aria-controls="cb-platform-tab-panel"
                  tabIndex={i === tabIdx ? 0 : -1}
                  className="cb-tab"
                  onClick={() => {
                    setTabIdx(i);
                    setAutoTabs(false);
                  }}
                >
                  <Icon size={16} />
                  {t.label}
                </button>
              );
            })}
          </div>

          <div
            key={tab.id}
            id="cb-platform-tab-panel"
            role="tabpanel"
            aria-labelledby={`cb-tab-${tab.id}`}
            className="cb-panel cb-card mt-6 grid gap-8 p-6 sm:p-10 lg:grid-cols-2 lg:gap-12"
            onMouseMove={spot}
          >
            <div>
              <h3 className="cb-display text-3xl text-[var(--text)] sm:text-4xl">{tab.title}</h3>
              <p className="mt-4 leading-8 text-[var(--muted)]">{tab.text}</p>
              <ul className="mt-6 space-y-3">
                {tab.points.map((p) => (
                  <li key={p} className="flex items-start gap-3 text-sm font-semibold text-[var(--text)]">
                    <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[rgb(var(--cb-cyan))]" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <TabVisual id={tab.id} />
              <p className="mt-4 text-[10px] font-semibold uppercase tracking-widest text-[var(--muted)]">
                Illustrative preview
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ============================ FEATURES ======================== */}
      <section id="features" className="cb-anchor">
        <div className="cb-reveal max-w-3xl">
          <p className="cb-kicker">Capabilities</p>
          <h2 className="cb-display mt-5 text-4xl text-[var(--text)] sm:text-5xl">
            Everything a global learning programme needs.
          </h2>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {features.map((f, i) => {
            const Icon = f.icon;
            return (
              <article
                key={f.title}
                className="cb-card cb-reveal p-7"
                style={delay((i % 3) * 110)}
                onMouseMove={spot}
              >
                <span className="cb-icon">
                  <Icon size={24} />
                </span>
                <h3 className="mt-6 text-xl font-bold text-[var(--text)]">{f.title}</h3>
                <p className="mt-3 text-sm leading-7 text-[var(--muted)]">{f.text}</p>
              </article>
            );
          })}
        </div>
      </section>

      {/* ============================= JOURNEY ======================== */}
      <section id="journey" className="cb-anchor">
        <div className="cb-reveal max-w-3xl">
          <p className="cb-kicker">The learning journey</p>
          <h2 className="cb-display mt-5 text-4xl text-[var(--text)] sm:text-5xl">
            Discover. Practise. Learn. <span className="cb-gradient-text">Improve.</span>
          </h2>
        </div>

        <div className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {journey.map((s, i) => (
            <div key={s.n} className="cb-reveal" style={delay(i * 140)}>
              <div className="cb-journey-line" style={delay(i * 300)}>
                <div className="cb-journey-fill" style={delay(300 + i * 300)} />
              </div>
              <p className="cb-display mt-6 text-5xl text-[rgb(var(--cb-cyan)/0.9)]">{s.n}</p>
              <h3 className="mt-3 text-xl font-bold text-[var(--text)]">{s.title}</h3>
              <p className="mt-2 text-sm leading-7 text-[var(--muted)]">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ============================== IMPACT ======================== */}
      <section id="impact" className="cb-anchor">
        <div className="cb-card cb-reveal grid items-center gap-10 p-6 sm:p-10 lg:grid-cols-2 lg:p-14" onMouseMove={spot}>
          <div>
            <p className="cb-kicker">Corporate impact</p>
            <h2 className="cb-display mt-5 text-4xl text-[var(--text)] sm:text-5xl">
              Build a shared learning culture.
            </h2>
            <p className="mt-5 leading-8 text-[var(--muted)]">
              Give people, culture and L&amp;D teams the tools to organise
              learning, support participation and see progress.
            </p>
            <ul className="mt-7 space-y-4">
              {impact.map((p) => (
                <li key={p} className="flex items-start gap-3 text-sm font-semibold text-[var(--text)]">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[rgb(var(--cb-cyan)/0.15)] text-[rgb(var(--cb-cyan))]">
                    <CheckCircle2 size={14} />
                  </span>
                  {p}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <Radar />
            <p className="mt-2 text-center text-[10px] font-semibold uppercase tracking-widest text-[var(--muted)]">
              Illustrative skills profile
            </p>
          </div>
        </div>
      </section>

      {/* ============================ WORKSPACES ====================== */}
      <section id="workspaces" className="cb-anchor">
        <div className="cb-reveal max-w-3xl">
          <p className="cb-kicker">Workspaces by role</p>
          <h2 className="cb-display mt-5 text-4xl text-[var(--text)] sm:text-5xl">
            The right space for every role.
          </h2>
          <p className="mt-5 leading-8 text-[var(--muted)]">
            Sign in and CultureBridge takes you to the workspace that matches your role.
          </p>
        </div>

        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          {workspaces.map((w, i) => {
            const Icon = w.icon;
            return (
              <Link
                key={w.label}
                href="/login"
                className="cb-card cb-reveal group block p-7"
                style={delay(i * 120)}
                onMouseMove={spot}
              >
                <span className="cb-icon">
                  <Icon size={24} />
                </span>
                <p className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-[var(--champagne)]">
                  {w.label}
                </p>
                <h3 className="mt-2 text-2xl font-extrabold tracking-tight text-[var(--text)]">{w.title}</h3>
                <p className="mt-3 text-sm leading-7 text-[var(--muted)]">{w.text}</p>
                <span className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[rgb(var(--cb-cyan))] transition-all group-hover:gap-3">
                  Sign in to open <ArrowRight size={16} />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ============================== CTA =========================== */}
      <section className="cb-reveal">
        <div className="cb-spin-border">
          <div className="cb-spin-inner relative overflow-hidden px-6 py-16 text-center sm:px-10 sm:py-20">
            <div className="cb-aurora cb-aurora-cyan -left-16 -top-20 h-64 w-64" aria-hidden="true" />
            <div className="cb-aurora cb-aurora-magenta -bottom-24 right-0 h-72 w-72" aria-hidden="true" />
            <div className="relative">
              <div className="mx-auto mb-6 flex justify-center">
                <BridgeMark size={52} />
              </div>
              <h2 className="cb-display mx-auto max-w-3xl text-4xl text-[var(--text)] sm:text-6xl">
                Ready to build <span className="cb-gradient-text">bridges?</span>
              </h2>
              <p className="mx-auto mt-6 max-w-xl leading-8 text-[var(--muted)]">
                Whether you are learning for yourself or organising learning for
                a team, CultureBridge gives you a clear place to begin.
              </p>
              <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link href="/register" className="cb-btn">
                  Create your account <ArrowRight size={18} />
                </Link>
                <Link href="/login" className="cb-btn-ghost">
                  Sign in <ArrowUpRight size={18} />
                </Link>
                <a
                  href={ANDROID_APP_BUILD_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cb-btn-ghost inline-flex items-center justify-center gap-2"
                  aria-label="Open CultureBridge Android app download page on Expo"
                >
                  <Download size={18} />
                  Get the Android app <ArrowUpRight size={16} />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================== FOOTER ======================== */}
      <footer className="border-t border-[var(--border)] pt-12">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-3">
              <BridgeMark size={34} />
              <span className="text-xl font-extrabold tracking-tight text-[var(--text)]">CultureBridge</span>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-7 text-[var(--muted)]">
              Corporate learning for cross-cultural communication, inclusion and
              global workplace etiquette.
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--champagne)]">Explore</p>
            <ul className="mt-4 space-y-3 text-sm font-semibold text-[var(--muted)]">
              {dockLinks.map((l) => (
                <li key={l.id}>
                  <a href={`#${l.id}`} className="hover-accent">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--champagne)]">Account</p>
            <ul className="mt-4 space-y-3 text-sm font-semibold text-[var(--muted)]">
              <li>
                <Link href="/login" className="hover-accent">
                  Sign in
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover-accent">
                  Create an account
                </Link>
              </li>
              <li>
                <a
                  href={ANDROID_APP_BUILD_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover-accent inline-flex items-center gap-2"
                >
                  <Download size={15} /> Download Android app
                </a>
              </li>
            </ul>
          </div>
        </div>
        <p className="mt-12 text-xs text-[var(--muted)]">
          © {new Date().getFullYear()} CultureBridge. All rights reserved.
        </p>
      </footer>

      {/* Floating section dock */}
      <nav className={`cb-dock ${showDock ? "cb-dock-show" : ""}`} aria-label="Page sections">
        {dockLinks.map((l) => (
          <a
            key={l.id}
            href={`#${l.id}`}
            aria-current={activeId === l.id ? "true" : undefined}
            tabIndex={showDock ? 0 : -1}
          >
            {l.label}
          </a>
        ))}
      </nav>

      <style jsx global>{`
        .cb-home {
          --cb-cyan: 34 211 238;
          --cb-violet: 167 139 250;
          --cb-magenta: 236 72 153;
          --cb-ink: 244 247 255;
          --champagne: #e7d4a8;
          position: relative;
          isolation: isolate;
          color: var(--text);
        }

        [data-theme="light"] .cb-home {
          --cb-cyan: 8 145 178;
          --cb-violet: 124 58 237;
          --cb-magenta: 219 39 119;
          --cb-ink: 23 33 58;
          --champagne: #92733d;
        }

        .cb-progress {
          position: fixed;
          inset: 0 auto auto 0;
          z-index: 80;
          width: 100%;
          height: 3px;
          pointer-events: none;
          transform: scaleX(0);
          transform-origin: left center;
          background: linear-gradient(90deg, rgb(var(--cb-cyan)), rgb(var(--cb-violet)), rgb(var(--cb-magenta)));
          box-shadow: 0 0 18px rgba(34, 211, 238, .42);
        }

        .cb-hero {
          position: relative;
          isolation: isolate;
          overflow: hidden;
          background:
            radial-gradient(ellipse at 15% 10%, rgba(34, 211, 238, .12), transparent 40%),
            radial-gradient(ellipse at 90% 85%, rgba(167, 139, 250, .15), transparent 42%),
            linear-gradient(135deg, #101a2c 0%, #0b1220 55%, #17132a 100%);
          box-shadow: 0 30px 90px rgba(0, 0, 0, .22);
        }

        [data-theme="light"] .cb-hero {
          background:
            radial-gradient(ellipse at 15% 10%, rgba(8, 145, 178, .13), transparent 40%),
            radial-gradient(ellipse at 90% 85%, rgba(124, 58, 237, .12), transparent 42%),
            linear-gradient(135deg, #ffffff 0%, #f0f5ff 55%, #f7f0fb 100%);
        }

        .cb-aurora {
          position: absolute;
          border-radius: 9999px;
          filter: blur(70px);
          pointer-events: none;
          opacity: .55;
          animation: cb-aurora-drift 15s ease-in-out infinite alternate;
        }

        .cb-aurora-cyan { background: rgba(34, 211, 238, .32); }
        .cb-aurora-violet { background: rgba(139, 92, 246, .30); animation-delay: -5s; }
        .cb-aurora-magenta { background: rgba(236, 72, 153, .22); animation-delay: -9s; }

        .cb-dots {
          pointer-events: none;
          opacity: .18;
          background-image: radial-gradient(rgba(148, 163, 184, .45) .7px, transparent .7px);
          background-size: 24px 24px;
          mask-image: linear-gradient(90deg, transparent, #000 18%, #000 82%, transparent);
        }

        .cb-display {
          font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          font-weight: 820;
          letter-spacing: -.052em;
          line-height: 1.04;
          text-wrap: balance;
        }

        .cb-gradient-text {
          background: linear-gradient(105deg, #48d9e9 0%, #a78bfa 52%, #f078bd 100%);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
        }

        .cb-word {
          display: inline-block;
          animation: cb-word-in .45s cubic-bezier(.2,.8,.2,1);
        }

        .cb-rise {
          opacity: 0;
          animation: cb-rise-in .75s cubic-bezier(.2,.75,.2,1) forwards;
          animation-delay: var(--d, 0ms);
        }

        .cb-js .cb-reveal {
          opacity: 0;
          transform: translateY(26px);
          transition: opacity .75s ease, transform .75s cubic-bezier(.2,.7,.2,1);
        }

        .cb-js .cb-reveal.is-visible {
          opacity: 1;
          transform: translateY(0);
        }

        .cb-canvas {
          display: block;
          overflow: visible;
          touch-action: pan-y;
          cursor: grab;
          filter: drop-shadow(0 20px 45px rgba(34, 211, 238, .10));
        }

        .cb-canvas:active { cursor: grabbing; }

        .cb-chip {
          z-index: 2;
          display: inline-flex;
          align-items: center;
          gap: .55rem;
          max-width: min(90%, 260px);
          border: 1px solid rgba(148, 163, 184, .22);
          border-radius: 9999px;
          padding: .7rem .9rem;
          background: rgba(12, 20, 36, .84);
          color: #e9f1ff;
          font-size: 11px;
          font-weight: 700;
          line-height: 1.35;
          box-shadow: 0 12px 32px rgba(0, 0, 0, .24);
          backdrop-filter: blur(16px);
        }

        [data-theme="light"] .cb-chip {
          background: rgba(255,255,255,.9);
          color: #17213a;
        }

        .cb-float-a { animation: cb-float 6s ease-in-out infinite; }
        .cb-float-b { animation: cb-float 7s ease-in-out -2s infinite; }
        .cb-float-c { animation: cb-float 5.5s ease-in-out -1s infinite; }

        .cb-pulse {
          display: inline-block;
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #4ade80;
          box-shadow: 0 0 0 0 rgba(74, 222, 128, .55);
          animation: cb-pulse-ring 1.8s ease-out infinite;
        }

        .cb-btn,
        .cb-btn-ghost {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: .6rem;
          min-height: 48px;
          border-radius: 13px;
          padding: .85rem 1.15rem;
          font-size: 13px;
          font-weight: 800;
          text-decoration: none;
          transition: transform .22s ease, box-shadow .22s ease, border-color .22s ease, background .22s ease;
        }

        .cb-btn {
          color: #061421;
          background: linear-gradient(105deg, #42d5e4, #9b8bf2 56%, #ec78bc);
          box-shadow: 0 12px 30px rgba(77, 125, 220, .22);
        }

        .cb-btn:hover {
          transform: translateY(-3px);
          box-shadow: 0 16px 38px rgba(77, 125, 220, .32);
        }

        .cb-btn-ghost {
          border: 1px solid rgba(148, 163, 184, .24);
          background: rgba(255,255,255,.045);
          color: var(--text);
        }

        .cb-btn-ghost:hover {
          transform: translateY(-2px);
          border-color: rgba(34, 211, 238, .65);
          background: rgba(34, 211, 238, .08);
        }

        .cb-marquee {
          position: relative;
          overflow: hidden;
          border-block: 1px solid var(--border);
          padding: 13px 0;
          mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
        }

        .cb-marquee-track {
          display: flex;
          width: max-content;
          animation: cb-marquee 42s linear infinite;
        }

        .cb-marquee:hover .cb-marquee-track { animation-play-state: paused; }
        .cb-marquee-rev .cb-marquee-track { animation-direction: reverse; animation-duration: 54s; }

        .cb-marquee-group {
          display: flex;
          flex: 0 0 auto;
          align-items: center;
          gap: 12px;
          padding-right: 12px;
        }

        .cb-pill {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          border: 1px solid var(--border);
          border-radius: 9999px;
          background: var(--surface);
          padding: 9px 16px;
          white-space: nowrap;
        }

        .cb-anchor { scroll-margin-top: 100px; }

        .cb-kicker {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          color: rgb(var(--cb-cyan));
          font-size: 11px;
          font-weight: 850;
          letter-spacing: .19em;
          line-height: 1.5;
          text-transform: uppercase;
        }

        .cb-kicker::before {
          width: 22px;
          height: 1px;
          background: currentColor;
          content: "";
        }

        .cb-tabbar {
          display: flex;
          width: fit-content;
          max-width: 100%;
          gap: 6px;
          overflow-x: auto;
          border: 1px solid var(--border);
          border-radius: 16px;
          background: var(--surface);
          padding: 6px;
          scrollbar-width: none;
        }

        .cb-tabbar::-webkit-scrollbar { display: none; }

        .cb-tab {
          display: inline-flex;
          flex: 0 0 auto;
          align-items: center;
          gap: 8px;
          border: 1px solid transparent;
          border-radius: 11px;
          padding: 11px 16px;
          color: var(--muted);
          font-size: 12px;
          font-weight: 800;
          transition: color .2s ease, background .2s ease, border-color .2s ease;
        }

        .cb-tab:hover { color: var(--text); background: var(--surface-2); }
        .cb-tab[aria-selected="true"] {
          color: var(--text);
          border-color: rgba(34, 211, 238, .24);
          background: linear-gradient(110deg, rgba(34,211,238,.14), rgba(139,92,246,.13));
          box-shadow: inset 0 0 18px rgba(34,211,238,.04);
        }

        .cb-card {
          position: relative;
          isolation: isolate;
          overflow: hidden;
          border: 1px solid var(--border);
          border-radius: 22px;
          background:
            linear-gradient(145deg, rgba(34,211,238,.045), transparent 48%),
            var(--surface);
          box-shadow: 0 18px 50px rgba(0,0,0,.10);
          transition: transform .25s ease, border-color .25s ease, box-shadow .25s ease;
        }

        .cb-card::before {
          position: absolute;
          inset: 0;
          z-index: -1;
          background: radial-gradient(360px circle at var(--mx, 50%) var(--my, 50%), rgba(34,211,238,.11), transparent 70%);
          opacity: 0;
          transition: opacity .25s ease;
          content: "";
          pointer-events: none;
        }

        .cb-card:hover {
          transform: translateY(-4px);
          border-color: rgba(34,211,238,.32);
          box-shadow: 0 24px 65px rgba(0,0,0,.16);
        }

        .cb-card:hover::before { opacity: 1; }

        .cb-panel {
          background:
            radial-gradient(ellipse at 90% 10%, rgba(167,139,250,.13), transparent 45%),
            linear-gradient(135deg, var(--surface), var(--surface-2));
        }

        .cb-icon {
          display: inline-flex;
          width: 52px;
          height: 52px;
          align-items: center;
          justify-content: center;
          border: 1px solid rgba(34,211,238,.23);
          border-radius: 16px;
          background: linear-gradient(145deg, rgba(34,211,238,.16), rgba(139,92,246,.15), rgba(236,72,153,.08));
          color: rgb(var(--cb-cyan));
          box-shadow: inset 0 1px 0 rgba(255,255,255,.07);
        }

        .cb-choice { cursor: pointer; }
        .cb-choice-selected {
          border-color: rgba(34,211,238,.65);
          background: linear-gradient(110deg, rgba(34,211,238,.13), rgba(139,92,246,.10));
          color: var(--text);
          box-shadow: 0 0 0 3px rgba(34,211,238,.06);
        }

        .cb-feedback {
          border-color: rgba(34,211,238,.28);
          background: linear-gradient(120deg, rgba(34,211,238,.08), rgba(139,92,246,.08));
        }

        .cb-journey-line {
          position: relative;
          height: 3px;
          overflow: hidden;
          border-radius: 999px;
          background: var(--border);
        }

        .cb-journey-fill {
          width: 100%;
          height: 100%;
          transform: scaleX(0);
          transform-origin: left;
          background: linear-gradient(90deg, rgb(var(--cb-cyan)), rgb(var(--cb-violet)), rgb(var(--cb-magenta)));
          animation: cb-line-in 1.2s ease forwards;
          animation-delay: var(--d, 0ms);
        }

        .cb-grow { transform: scaleX(0); transform-origin: left; animation: cb-grow-in 1.1s cubic-bezier(.2,.8,.2,1) forwards; }
        .cb-ringfill {
          stroke-dasharray: 276.46;
          stroke-dashoffset: 63.6;
          filter: drop-shadow(0 0 5px rgba(34,211,238,.25));
          animation: cb-ring-in 1.4s ease-out both;
        }

        .cb-spin-border {
          position: relative;
          overflow: hidden;
          border-radius: 28px;
          padding: 1px;
          background: linear-gradient(115deg, rgba(34,211,238,.65), rgba(139,92,246,.55), rgba(236,72,153,.55), rgba(34,211,238,.65));
          background-size: 250% 250%;
          animation: cb-border-flow 9s ease infinite;
          box-shadow: 0 24px 70px rgba(0,0,0,.16);
        }

        .cb-spin-inner {
          border-radius: 27px;
          background:
            radial-gradient(ellipse at 8% 0%, rgba(34,211,238,.12), transparent 48%),
            radial-gradient(ellipse at 92% 100%, rgba(236,72,153,.11), transparent 48%),
            var(--surface);
        }

        .cb-dock {
          position: fixed;
          z-index: 60;
          bottom: 18px;
          left: 50%;
          display: flex;
          max-width: calc(100vw - 24px);
          gap: 4px;
          overflow-x: auto;
          border: 1px solid rgba(148,163,184,.22);
          border-radius: 9999px;
          padding: 6px;
          background: rgba(12,19,33,.88);
          box-shadow: 0 18px 50px rgba(0,0,0,.28);
          backdrop-filter: blur(18px);
          opacity: 0;
          pointer-events: none;
          transform: translate(-50%, 18px);
          transition: opacity .25s ease, transform .25s ease;
          scrollbar-width: none;
        }

        .cb-dock-show {
          opacity: 1;
          pointer-events: auto;
          transform: translate(-50%, 0);
        }

        .cb-dock a {
          flex: 0 0 auto;
          border-radius: 9999px;
          padding: 10px 16px;
          color: #c8d3e7;
          font-size: 11px;
          font-weight: 800;
          text-decoration: none;
          transition: background .2s ease, color .2s ease;
        }

        .cb-dock a:hover,
        .cb-dock a[aria-current="true"] {
          color: #071421;
          background: linear-gradient(100deg, #35d0e4, #9c8bf2);
        }

        @keyframes cb-rise-in {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes cb-word-in {
          from { opacity: 0; transform: translateY(5px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes cb-aurora-drift {
          from { transform: translate3d(-2%, -1%, 0) scale(.96); }
          to { transform: translate3d(4%, 3%, 0) scale(1.08); }
        }

        @keyframes cb-float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-9px); }
        }

        @keyframes cb-pulse-ring {
          0% { box-shadow: 0 0 0 0 rgba(74,222,128,.48); }
          70% { box-shadow: 0 0 0 9px rgba(74,222,128,0); }
          100% { box-shadow: 0 0 0 0 rgba(74,222,128,0); }
        }

        @keyframes cb-marquee {
          from { transform: translateX(0); }
          to { transform: translateX(-50%); }
        }

        @keyframes cb-line-in {
          to { transform: scaleX(1); }
        }

        @keyframes cb-grow-in {
          to { transform: scaleX(1); }
        }

        @keyframes cb-ring-in {
          from { stroke-dashoffset: 276.46; }
          to { stroke-dashoffset: 63.6; }
        }

        @keyframes cb-border-flow {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }

        @media (max-width: 640px) {
          .cb-hero { border-radius: 22px; }
          .cb-chip { font-size: 9px; padding: .55rem .68rem; }
          .cb-dock { bottom: 10px; }
          .cb-dock a { padding: 9px 12px; font-size: 10px; }
          .cb-tab { padding: 10px 12px; }
          .cb-marquee { padding-block: 9px; }
        }

        @media (prefers-reduced-motion: reduce) {
          .cb-home *,
          .cb-home *::before,
          .cb-home *::after {
            animation-duration: .01ms !important;
            animation-iteration-count: 1 !important;
            scroll-behavior: auto !important;
            transition-duration: .01ms !important;
          }
          .cb-js .cb-reveal { opacity: 1 !important; transform: none !important; }
        }
      `}</style>
    </main>
  );
}
