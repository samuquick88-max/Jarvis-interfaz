import { useEffect, useRef } from "react";

export type JarvisState =
  | "reposo"
  | "escuchando"
  | "procesando"
  | "respondiendo"
  | "error";

const PARAMS: Record<
  JarvisState,
  { amp: number; speed: number; freq: number; width: number; alpha: number }
> = {
  reposo: { amp: 0.16, speed: 0.22, freq: 1, width: 0.5, alpha: 0.9 },
  escuchando: { amp: 0.22, speed: 0.55, freq: 1.2, width: 0.7, alpha: 1 },
  procesando: { amp: 0.34, speed: 1.5, freq: 2.1, width: 0.35, alpha: 1 },
  respondiendo: { amp: 0.28, speed: 0.7, freq: 1.4, width: 0.9, alpha: 1 },
  error: { amp: 0.03, speed: 0.05, freq: 0.6, width: 0.1, alpha: 0.45 },
};

const W = 900;
const H = 420;
const STEPS = 24;
const STRANDS = 5;

function smooth(pts: [number, number][]) {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += `C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

export function Ribbon({
  state,
  levelRef,
  frozen,
  className,
}: {
  state: JarvisState;
  levelRef?: React.MutableRefObject<number>;
  frozen?: boolean;
  className?: string;
}) {
  const fills = useRef<(SVGPathElement | null)[]>([]);
  const lines = useRef<(SVGPathElement | null)[]>([]);
  const cur = useRef({ ...PARAMS.reposo });
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    let raf = 0;
    let t = 0;
    let last = performance.now();
    const draw = () => {
      const target = PARAMS[stateRef.current];
      const c = cur.current;
      const level = levelRef?.current ?? 0;
      const k = 0.06;
      c.amp += (target.amp + (stateRef.current === "escuchando" ? level * 0.5 : 0) - c.amp) * k;
      c.speed += (target.speed - c.speed) * k;
      c.freq += (target.freq - c.freq) * k;
      c.width += (target.width - c.width) * k;
      c.alpha += (target.alpha - c.alpha) * k;
      for (let s = 0; s < STRANDS; s++) {
        const top: [number, number][] = [];
        const bot: [number, number][] = [];
        for (let i = 0; i <= STEPS; i++) {
          const u = i / STEPS;
          const x = -30 + u * (W + 60);
          const env = Math.pow(Math.max(u, 0.001), 0.55) * Math.pow(Math.max(1 - u, 0.001), 0.35) * 2.1;
          const ph = s * 0.9;
          const wave =
            Math.sin(u * 5.2 * c.freq + t * 0.9 + ph) * 0.62 +
            Math.sin(u * 9.1 * c.freq - t * 0.6 + ph * 1.7) * 0.28 +
            Math.sin(u * 2.3 + t * 0.35 + ph * 0.4) * 0.5;
          const y = H / 2 + wave * c.amp * H * env + (s - 2) * 9 * c.width;
          const thick = (6 + 34 * c.width * env) * (0.55 + 0.45 * Math.sin(u * 4 - t * 0.5 + s));
          top.push([x, y - thick / 2]);
          bot.push([x, y + thick / 2]);
        }
        const fwd = smooth(top);
        const back = smooth([...bot].reverse()).replace(/^M[^C]*/, "");
        const f = fills.current[s];
        const l = lines.current[s];
        if (f) f.setAttribute("d", `${fwd}L${bot[STEPS][0]},${bot[STEPS][1]}${back}Z`);
        if (l) l.setAttribute("d", fwd);
      }
      const g = fills.current[0]?.ownerSVGElement;
      if (g) g.style.opacity = String(c.alpha);
    };
    if (frozen) {
      t = 3;
      for (let i = 0; i < 80; i++) draw();
      return;
    }
    const loop = (now: number) => {
      t += Math.min((now - last) / 1000, 0.05) * cur.current.speed * 2.2;
      last = now;
      draw();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [frozen, levelRef]);

  const isError = state === "error";
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      className={className}
      role="img"
      aria-label={`Jarvis: ${state}`}
    >
      <defs>
        <linearGradient id="jv-grad" x1="0" x2="1" y1="0" y2="0.4">
          <stop offset="0" stopColor="hsl(var(--jv-2))" stopOpacity="0" />
          <stop offset="0.35" stopColor="hsl(var(--jv-2))" stopOpacity="0.55" />
          <stop offset="0.75" stopColor="hsl(var(--jv))" stopOpacity="0.85" />
          <stop offset="1" stopColor="hsl(var(--jv))" stopOpacity="0.1" />
        </linearGradient>
        <filter id="jv-blur" x="-10%" y="-30%" width="120%" height="160%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
      </defs>
      <g filter="url(#jv-blur)" opacity="0.5">
        <path ref={(e) => { fills.current[0] = e; }} fill="url(#jv-grad)" />
      </g>
      {Array.from({ length: STRANDS }).map((_, s) => (
        <g key={s}>
          {s > 0 && (
            <path
              ref={(e) => { fills.current[s] = e; }}
              fill="url(#jv-grad)"
              fillOpacity={0.16 + s * 0.04}
              style={isError ? { filter: "grayscale(1)" } : undefined}
            />
          )}
          <path
            ref={(e) => { lines.current[s] = e; }}
            fill="none"
            stroke="hsl(30 20% 96%)"
            strokeOpacity={0.12 + s * 0.05}
            strokeWidth={0.8}
            strokeDasharray={isError ? "3 9" : undefined}
          />
        </g>
      ))}
    </svg>
  );
}
