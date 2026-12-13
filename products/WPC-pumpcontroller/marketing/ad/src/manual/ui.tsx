import React from "react";
import { interpolate, spring } from "remotion";
import { BODY, C, DISPLAY, clamp } from "../common";
import content from "./content.json";

export type Lang = "en" | "hi";
export const FPS = 30;

/** Illustration label in the video's language (English is the key). */
export const L = (lang: Lang, en: string): string =>
  lang === "hi" ? ((content.labels.hi as Record<string, string>)[en] ?? en) : en;

/** 0 to 1 between frames a and b. */
export const ph = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], clamp);

/** Spring 0 to 1 starting at frame `at`. */
export const sp = (f: number, at: number, damping = 13) => spring({ frame: f - at, fps: FPS, config: { damping, mass: 0.8 } });

/** LED blink: `ms` lists on/off phase lengths starting with ON. */
export const blink = (f: number, ms: number[]) => {
  const total = ms.reduce((a, b) => a + b, 0);
  let t = ((f * 1000) / FPS) % total;
  for (let i = 0; i < ms.length; i++) {
    if (t < ms[i]) return i % 2 === 0;
    t -= ms[i];
  }
  return false;
};
export const WIFI_PATTERNS = {
  slow: [1000, 1000],
  fast: [50, 50],
  double: [100, 100, 100, 1000],
};

export const TEAL = { primary: "#006A63", container: "#9EF2E7", surface: "#F4FBF9", onSurface: "#161D1C", muted: "#5F6F6C", line: "#D6E3E0" };

/** Appears with a spring from frame `at`. */
export const Appear: React.FC<{ f: number; at: number; children: React.ReactNode; style?: React.CSSProperties; rise?: number }> = ({ f, at, children, style, rise = 30 }) => {
  const s = sp(f, at);
  return (
    <div style={{ ...style, opacity: ph(f, at, at + 6), transform: `${style?.transform ?? ""} translateY(${(1 - s) * rise}px) scale(${0.9 + 0.1 * s})` }}>
      {children}
    </div>
  );
};

/** SVG group that springs in at `at`. */
export const GAppear: React.FC<{ f: number; at: number; x?: number; y?: number; children: React.ReactNode }> = ({ f, at, x = 0, y = 0, children }) => {
  const s = sp(f, at);
  return (
    <g transform={`translate(${x} ${y + (1 - s) * 30})`} opacity={ph(f, at, at + 6)}>
      {children}
    </g>
  );
};

/** Pulsing ring to draw the eye to a spot. */
export const Ring: React.FC<{ f: number; x: number; y: number; r?: number; color?: string; from?: number; to?: number }> = ({ f, x, y, r = 40, color = C.amber, from = 0, to = 1e9 }) => {
  if (f < from || f > to) return null;
  const p = ((f - from) % 30) / 30;
  return <circle cx={x} cy={y} r={r + p * 30} fill="none" stroke={color} strokeWidth={8 * (1 - p)} opacity={1 - p} />;
};

/** Radio waves leaving (x,y). */
export const Waves: React.FC<{ f: number; x: number; y: number; on?: boolean; color?: string; size?: number }> = ({ f, x, y, on = true, color = C.amber, size = 120 }) =>
  on ? (
    <g>
      {[0, 10, 20].map((o) => {
        const p = ((f + o) % 30) / 30;
        return <circle key={o} cx={x} cy={y} r={10 + p * size} fill="none" stroke={color} strokeWidth={6 * (1 - p)} opacity={1 - p} />;
      })}
    </g>
  ) : null;

/** A packet dot moving along a straight line, repeating every `period` frames. */
export const Packet: React.FC<{ f: number; x1: number; y1: number; x2: number; y2: number; period?: number; offset?: number; color?: string; on?: boolean }> = ({ f, x1, y1, x2, y2, period = 45, offset = 0, color = C.amber, on = true }) => {
  if (!on) return null;
  const p = (((f + offset) % period) + period) % period / period;
  if (p > 0.7) return null;
  const q = p / 0.7;
  return <circle cx={x1 + (x2 - x1) * q} cy={y1 + (y2 - y1) * q} r={11} fill={color} stroke="#fff" strokeWidth={3} />;
};

export const Antenna: React.FC<{ x: number; y: number; h?: number; drop?: number }> = ({ x, y, h = 120, drop = 0 }) => (
  <g transform={`translate(0 ${-drop})`}>
    <rect x={x - 9} y={y - h} width={18} height={h} rx={9} fill="#222" />
    <rect x={x - 14} y={y - 18} width={28} height={22} rx={4} fill="#C9A227" />
  </g>
);

export const Led: React.FC<{ x: number; y: number; on: boolean; color: string; label?: string; r?: number; labelSize?: number }> = ({ x, y, on, color, label, r = 13, labelSize = 18 }) => (
  <g>
    {on && <circle cx={x} cy={y} r={r * 2.1} fill={color} opacity={0.3} />}
    <circle cx={x} cy={y} r={r} fill={on ? color : "#4A4F4A"} stroke="#111" strokeWidth={2} />
    {label && (
      <text x={x} y={y + r + labelSize + 4} textAnchor="middle" fontSize={labelSize} fontWeight={700} fill="#E9F1EA" fontFamily={BODY}>
        {label}
      </text>
    )}
  </g>
);

const Terminal: React.FC<{ x: number; y: number; labels: string[]; hi?: number[]; w?: number }> = ({ x, y, labels, hi = [], w = 58 }) => (
  <g>
    <rect x={x} y={y} width={labels.length * w + 8} height={64} rx={6} fill="#2E7D4F" stroke="#14351F" strokeWidth={3} />
    {labels.map((l, i) => (
      <g key={i}>
        <rect x={x + 4 + i * w + 6} y={y + 6} width={w - 12} height={26} rx={4} fill="#A9B4AA" stroke="#333" strokeWidth={2} />
        <circle cx={x + 4 + i * w + w / 2} cy={y + 19} r={7} fill="#666" />
        <text x={x + 4 + i * w + w / 2} y={y + 54} textAnchor="middle" fontSize={labels.length > 7 ? 14 : 16} fontWeight={700} fill={hi.includes(i) ? C.amber : "#fff"} fontFamily={BODY}>
          {l}
        </text>
      </g>
    ))}
  </g>
);

export type MasterState = { f: number; power?: boolean; wifi?: keyof typeof WIFI_PATTERNS | "off"; levels?: boolean[]; noPwr?: boolean; lora?: boolean; antennaDrop?: number; hiTerm?: number[]; showAntenna?: boolean };

/** The Master: enclosure with antenna, LEDs and the terminal strip (silkscreen names). */
export const MasterBoard: React.FC<MasterState & { x: number; y: number; scale?: number; lang: Lang }> = ({ x, y, scale = 1, lang, f, power = true, wifi = "slow", levels = [false, false, false], noPwr = false, lora = false, antennaDrop = 0, hiTerm = [], showAntenna = true }) => {
  const wifiOn = power && wifi !== "off" && blink(f, WIFI_PATTERNS[wifi as keyof typeof WIFI_PATTERNS]);
  const loraOn = power && lora && blink(f, [60, 60, 60, 900]);
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {showAntenna && <Antenna x={330} y={0} h={150} drop={antennaDrop} />}
      <rect x={0} y={0} width={480} height={330} rx={26} fill="#1F5C3A" stroke={C.line} strokeWidth={6} />
      <text x={30} y={52} fontSize={34} fontWeight={800} fill="#fff" fontFamily={DISPLAY}>
        WPC {L(lang, "Master")}
      </text>
      <text x={30} y={82} fontSize={18} fill="#BFD8C8" fontFamily={BODY}>
        Wireless Pump Controller
      </text>
      <Led x={60} y={130} on={power} color="#FF4B3A" label="PWR-ON" />
      <Led x={150} y={130} on={wifiOn} color="#3AA0FF" label="WIFI" />
      <Led x={235} y={130} on={loraOn} color="#FFD23A" label="LoRa" />
      <Led x={60} y={215} on={power && levels[0]} color="#3BE36B" label="L1" />
      <Led x={150} y={215} on={power && levels[1]} color="#3BE36B" label="L2" />
      <Led x={235} y={215} on={power && levels[2]} color="#3BE36B" label="L3" />
      <Led x={330} y={215} on={power && noPwr && blink(f, [150, 150])} color="#FF4B3A" label="NO PWR" />
      <Terminal x={14} y={258} labels={["+8V", "GND", "IN-L1", "IN-L2", "IN-L3", "COM", "NO PWR", "G"]} hi={hiTerm} w={56} />
    </g>
  );
};

export type PumpState = { f: number; power?: boolean; relay?: boolean; lora?: "tx" | "rx" | "both" | false; i1?: boolean; i2?: boolean; hiTerm?: number[]; label?: string };

/** The Pump Node: LEDs PWR(G), PUMP(Y), LoRa(B), I1, I2 and its terminals. */
export const PumpBoard: React.FC<PumpState & { x: number; y: number; scale?: number; lang: Lang }> = ({ x, y, scale = 1, lang, f, power = true, relay = false, lora = false, i1 = false, i2 = false, hiTerm = [], label }) => {
  const pat = lora === "tx" ? [60, 940] : lora === "rx" ? [60, 60, 60, 820] : [60, 300, 60, 60, 60, 460];
  const loraOn = power && !!lora && blink(f, pat);
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <Antenna x={300} y={0} h={120} />
      <rect x={0} y={0} width={400} height={270} rx={22} fill="#24506E" stroke={C.line} strokeWidth={6} />
      <text x={26} y={46} fontSize={30} fontWeight={800} fill="#fff" fontFamily={DISPLAY}>
        {label ?? L(lang, "Pump Node")}
      </text>
      <Led x={50} y={100} on={power} color="#3BE36B" label="PWR" />
      <Led x={125} y={100} on={power && relay} color="#FFD23A" label="PUMP" />
      <Led x={200} y={100} on={loraOn} color="#3AA0FF" label="LoRa" />
      <Led x={275} y={100} on={power && i1} color="#3BE36B" label="I1" />
      <Led x={345} y={100} on={power && i2} color="#3BE36B" label="I2" />
      <Terminal x={14} y={190} labels={["+8V", "GND", "PUMP", "PUMP", "I1", "I2", "G"]} hi={hiTerm} w={52} />
    </g>
  );
};

/** Sump cross-section with three floats. `level` 0..1 of the drawn height. */
export const FLOAT_H = [0.28, 0.55, 0.82];
export const Sump: React.FC<{ x: number; y: number; w?: number; h?: number; level: number; lang: Lang; labels?: boolean; f: number }> = ({ x, y, w = 360, h = 520, level, lang, labels = true, f }) => {
  const wl = y + h - level * h;
  const wave = Math.sin(f / 6) * 4;
  return (
    <g>
      <rect x={x - 14} y={y - 10} width={w + 28} height={h + 24} rx={10} fill="#9C9483" />
      <rect x={x} y={y} width={w} height={h} fill="#E9E3D2" />
      <path d={`M${x} ${wl} Q${x + w / 4} ${wl - 8 + wave} ${x + w / 2} ${wl} T${x + w} ${wl} L${x + w} ${y + h} L${x} ${y + h} Z`} fill={C.water} opacity={0.85} />
      {FLOAT_H.map((fh, i) => {
        const fy = y + h - fh * h;
        const up = level >= fh;
        const ang = up ? -28 : 28;
        return (
          <g key={i}>
            <line x1={x + w - 10} y1={fy} x2={x + w + 60} y2={fy} stroke="#333" strokeWidth={4} />
            <g transform={`rotate(${ang} ${x + w - 10} ${fy})`}>
              <line x1={x + w - 10} y1={fy} x2={x + w - 90} y2={fy} stroke="#333" strokeWidth={5} />
              <ellipse cx={x + w - 105} cy={fy} rx={26} ry={16} fill={up ? "#FFB547" : "#F2E6C9"} stroke="#333" strokeWidth={3} />
            </g>
            {labels && (
              <text x={x - 30} y={fy + 9} textAnchor="end" fontSize={28} fontWeight={800} fill={up ? "#1F8A45" : "#666"} fontFamily={DISPLAY}>
                L{i + 1}
              </text>
            )}
          </g>
        );
      })}
      <text x={x + w / 2} y={y + h + 56} textAnchor="middle" fontSize={30} fontWeight={800} fill={C.ink} fontFamily={DISPLAY}>
        {L(lang, "Sump")}
      </text>
    </g>
  );
};

/** Pump motor with starter box. `run` spins the fan and sends water. */
export const PumpSet: React.FC<{ x: number; y: number; f: number; run: boolean; lang: Lang; scale?: number; name?: string }> = ({ x, y, f, run, lang, scale = 1, name }) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <rect x={0} y={0} width={110} height={140} rx={10} fill="#C9CCC8" stroke="#333" strokeWidth={4} />
    <text x={55} y={30} textAnchor="middle" fontSize={18} fontWeight={700} fill="#222" fontFamily={BODY}>
      {L(lang, "Starter")}
    </text>
    <circle cx={35} cy={75} r={14} fill={run ? "#2DBE5E" : "#1B5E30"} stroke="#222" strokeWidth={3} />
    <circle cx={75} cy={75} r={14} fill="#C8472F" stroke="#222" strokeWidth={3} />
    <rect x={20} y={102} width={70} height={22} rx={4} fill={run ? "#2DBE5E" : "#555"} />
    <g transform="translate(150 30)">
      <rect x={0} y={20} width={150} height={90} rx={30} fill="#3D6FA8" stroke="#222" strokeWidth={4} />
      <g transform={`rotate(${run ? f * 24 : 0} 75 65)`}>
        <line x1={75} y1={40} x2={75} y2={90} stroke="#fff" strokeWidth={6} />
        <line x1={50} y1={65} x2={100} y2={65} stroke="#fff" strokeWidth={6} />
      </g>
      <rect x={150} y={50} width={60} height={26} fill="#777" />
      {run && <path d={`M210 63 q 30 ${8 + Math.sin(f / 3) * 4} 50 40`} stroke={C.water} strokeWidth={14} fill="none" strokeLinecap="round" />}
    </g>
    <line x1={110} y1={70} x2={150} y2={95} stroke="#222" strokeWidth={5} />
    {name && (
      <text x={170} y={175} textAnchor="middle" fontSize={24} fontWeight={800} fill={C.ink} fontFamily={DISPLAY}>
        {name}
      </text>
    )}
  </g>
);

export const Arrow: React.FC<{ x1: number; y1: number; x2: number; y2: number; color?: string; w?: number; dash?: boolean }> = ({ x1, y1, x2, y2, color = C.ink, w = 6, dash }) => {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const h = 22;
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2 - Math.cos(a) * h * 0.7} y2={y2 - Math.sin(a) * h * 0.7} stroke={color} strokeWidth={w} strokeDasharray={dash ? "14 10" : undefined} strokeLinecap="round" />
      <polygon points={`${x2},${y2} ${x2 - Math.cos(a - 0.45) * h},${y2 - Math.sin(a - 0.45) * h} ${x2 - Math.cos(a + 0.45) * h},${y2 - Math.sin(a + 0.45) * h}`} fill={color} />
    </g>
  );
};

/* ---------- Phone and app screens (HTML) ---------- */

export const Phone: React.FC<{ x: number; y: number; scale?: number; tab?: 0 | 1 | 2 | -1; title?: string; mode?: string; hiTab?: number; hiMode?: boolean; children: React.ReactNode; f: number; wifi?: string }> = ({ x, y, scale = 1, tab = 0, title, mode = "Local", hiTab = -1, hiMode = false, children, f, wifi }) => {
  const titles = ["WPC Status", "Assign Levels", "Provision Pump"];
  const tabs = [
    ["▦", "Status"],
    ["☰", "Assign"],
    ["📡", "Provision"],
  ];
  const glow = (on: boolean) => (on ? { boxShadow: `0 0 0 ${6 + 4 * Math.sin(f / 4)}px rgba(255,181,71,0.85)`, borderRadius: 20 } : {});
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 440, height: 900, transform: `scale(${scale})`, transformOrigin: "top left" }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: 60, background: "#111", boxShadow: "0 30px 60px rgba(0,0,0,0.35)" }} />
      <div style={{ position: "absolute", left: 18, top: 18, right: 18, bottom: 18, borderRadius: 44, background: TEAL.surface, overflow: "hidden", fontFamily: BODY, color: TEAL.onSurface, display: "flex", flexDirection: "column" }}>
        <div style={{ height: 38, display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0 30px", fontSize: 16, fontWeight: 700 }}>
          <span>9:41</span>
          <span style={{ fontSize: 15 }}>{wifi ? `Wi-Fi: ${wifi}` : "▲ 4G"}</span>
        </div>
        {tab >= 0 && (
          <div style={{ height: 64, display: "flex", alignItems: "center", padding: "0 16px", gap: 10, background: TEAL.surface, borderBottom: `1px solid ${TEAL.line}` }}>
            <div style={{ width: 30, height: 30, borderRadius: 8, background: "#1F8A45", color: "#fff", fontSize: 13, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>NB</div>
            <div style={{ flex: 1, fontSize: 22, fontWeight: 600 }}>{title ?? titles[tab]}</div>
            <div style={{ padding: "6px 12px", borderRadius: 20, color: TEAL.primary, fontWeight: 700, fontSize: 17, ...glow(hiMode) }}>{mode === "Local" ? "📶 Local" : `☁ ${mode}`}</div>
          </div>
        )}
        <div style={{ flex: 1, position: "relative", overflow: "hidden" }}>{children}</div>
        {tab >= 0 && (
          <div style={{ height: 92, display: "flex", background: "#E6F0EE", borderTop: `1px solid ${TEAL.line}` }}>
            {tabs.map(([ic, lb], i) => (
              <div key={lb} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4, ...glow(hiTab === i) }}>
                <div style={{ padding: "4px 20px", borderRadius: 16, background: tab === i ? TEAL.container : "transparent", fontSize: 22 }}>{ic}</div>
                <div style={{ fontSize: 16, fontWeight: tab === i ? 800 : 500 }}>{lb}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const Card: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ margin: "10px 14px", padding: "12px 14px", borderRadius: 14, background: "#fff", border: `1px solid ${TEAL.line}`, ...style }}>{children}</div>
);

export const Btn: React.FC<{ children: React.ReactNode; filled?: boolean; pressed?: boolean; danger?: boolean; style?: React.CSSProperties }> = ({ children, filled = true, pressed, danger, style }) => (
  <div
    style={{
      display: "inline-block",
      padding: "10px 20px",
      borderRadius: 24,
      fontWeight: 700,
      fontSize: 18,
      background: filled ? (danger ? "#B3261E" : TEAL.primary) : "transparent",
      color: filled ? "#fff" : danger ? "#B3261E" : TEAL.primary,
      border: filled ? "none" : `2px solid ${danger ? "#B3261E" : TEAL.line}`,
      transform: pressed ? "scale(0.92)" : undefined,
      boxShadow: pressed ? "0 0 0 8px rgba(255,181,71,0.8)" : undefined,
      ...style,
    }}
  >
    {children}
  </div>
);

/** Fake finger tap at (x,y) inside the phone screen, visible between frames a and b. */
export const Tap: React.FC<{ f: number; at: number; x: number; y: number }> = ({ f, at, x, y }) => {
  if (f < at - 12 || f > at + 14) return null;
  const p = ph(f, at, at + 14);
  return (
    <div style={{ position: "absolute", left: x - 30, top: y - 30, width: 60, height: 60, borderRadius: 30, background: "rgba(255,181,71,0.55)", border: "4px solid #FFB547", transform: `scale(${f < at ? 1 : 1 + p})`, opacity: f < at ? 1 : 1 - p, zIndex: 20 }} />
  );
};

export type PumpRowData = { name: string; online: boolean; relay: boolean; power?: boolean; flow?: boolean; manual?: boolean; manualState?: boolean; link?: "good" | "weak" | "poor"; misses?: string };

/** One pump row exactly as the Status screen draws it. */
export const PumpRow: React.FC<{ p: PumpRowData; hi?: string[]; f: number }> = ({ p, hi = [], f }) => {
  const glow = (k: string) => (hi.includes(k) ? { background: `rgba(255,181,71,${0.35 + 0.15 * Math.sin(f / 4)})`, borderRadius: 8 } : {});
  const stateText = !p.online ? "Offline" : p.relay ? "Running" : "Idle";
  const stateColor = !p.online ? "#D32F2F" : p.relay ? "#2E7D32" : "#888";
  const link = p.link ?? "good";
  const lc = link === "good" ? "#2E7D32" : link === "weak" ? "#E65100" : "#C62828";
  const bars = link === "good" ? "▂▄▆" : link === "weak" ? "▂▄" : "▂";
  return (
    <div style={{ padding: "8px 0", borderTop: `1px solid #EEF3F2`, fontSize: 17 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, ...glow("state") }}>
        <span style={{ color: !p.online ? "#E57373" : p.relay ? "#43A047" : "#999", fontSize: 18 }}>⏻</span>
        <span style={{ flex: 1, fontWeight: 600 }}>{p.name}</span>
        {p.manual && <span style={{ fontSize: 16, ...glow("hand") }}>✋</span>}
        <span style={{ color: stateColor, fontWeight: 700 }}>{stateText}</span>
        <span style={{ color: "#999", padding: "0 2px" }}>⋮</span>
      </div>
      {p.online && (
        <div style={{ display: "flex", gap: 12, marginLeft: 26, marginTop: 3, fontSize: 14, ...glow("sensors") }}>
          <span style={{ color: p.power === false ? "#D32F2F" : "#555" }}>{p.power === false ? "⚡ No power" : "⚡ Power OK"}</span>
          <span style={{ color: p.relay && !p.flow ? "#E65100" : "#555", fontWeight: p.relay && !p.flow ? 700 : 400 }}>
            💧 {p.flow ? "Flow confirmed" : p.relay ? "No flow yet" : "No flow"}
          </span>
        </div>
      )}
      {p.online && (
        <div style={{ display: "flex", gap: 8, marginLeft: 26, marginTop: 3, fontSize: 13, color: lc, whiteSpace: "nowrap", ...glow("link") }}>
          <span style={{ fontWeight: 700 }}>
            {bars} LoRa {link}
          </span>
          <span style={{ color: "#666" }}>{p.misses ?? (link === "good" ? "↑ -71 dBm ↓ -68 dBm · missed 0/42" : link === "weak" ? "↑ -104 dBm · missed 3/40" : "↑ -116 dBm · missed 9/31")}</span>
        </div>
      )}
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginLeft: 26, marginTop: 4, ...glow("manual") }}>
        <Switch on={!!p.manual} />
        <span style={{ fontSize: 14, color: "#555" }}>Manual</span>
        {p.manual && (
          <>
            <Chip on={p.manualState === true}>ON</Chip>
            <Chip on={p.manualState === false}>OFF</Chip>
          </>
        )}
      </div>
    </div>
  );
};

export const Switch: React.FC<{ on: boolean }> = ({ on }) => (
  <div style={{ width: 46, height: 26, borderRadius: 13, background: on ? TEAL.primary : "#DDE5E3", border: `2px solid ${on ? TEAL.primary : "#8A9A97"}`, position: "relative" }}>
    <div style={{ position: "absolute", top: on ? 3 : 5, left: on ? 23 : 5, width: on ? 18 : 14, height: on ? 18 : 14, borderRadius: 10, background: on ? "#fff" : "#8A9A97" }} />
  </div>
);

export const Chip: React.FC<{ on: boolean; children: React.ReactNode }> = ({ on, children }) => (
  <div style={{ padding: "3px 12px", borderRadius: 8, fontSize: 14, fontWeight: 700, border: `1.5px solid ${on ? TEAL.primary : "#B8C6C3"}`, background: on ? TEAL.container : "#fff" }}>
    {on ? "✓ " : ""}
    {children}
  </div>
);

/** Level box from the Status screen. */
export const LevelBox: React.FC<{ level: number; active: boolean; children: React.ReactNode }> = ({ level, active, children }) => (
  <div style={{ margin: "8px 12px", padding: "8px 12px", borderRadius: 12, background: active ? "#FFF8E1" : "#F5F5F5", border: `1.5px solid ${active ? "#FFD54F" : "#DDD"}` }}>
    <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 800, fontSize: 17 }}>
      <span style={{ color: active ? "#FF8F00" : "#999" }}>{active ? "💧" : "○"}</span> Level {level}
    </div>
    {children}
  </div>
);

export { BODY, DISPLAY, C };
