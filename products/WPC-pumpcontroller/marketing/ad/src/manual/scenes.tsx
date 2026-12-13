import React from "react";
import { interpolate } from "remotion";
import {
  Antenna,
  Appear,
  Arrow,
  BODY,
  Btn,
  C,
  Card,
  DISPLAY,
  FLOAT_H,
  GAppear,
  L,
  Lang,
  Led,
  LevelBox,
  MasterBoard,
  Packet,
  Phone,
  PumpBoard,
  PumpRow,
  PumpSet,
  Ring,
  Sump,
  Switch,
  TEAL,
  Tap,
  WIFI_PATTERNS,
  Waves,
  blink,
  ph,
  sp,
} from "./ui";

export type SceneProps = { f: number; dur: number; lang: Lang };
const W = 1100;
const H = 1000;
const Svg: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: 0, top: 0, fontFamily: BODY }}>
    {children}
  </svg>
);
const T = (dur: number) => (x: number) => Math.round(dur * x);
const Label: React.FC<{ x: number; y: number; children: React.ReactNode; size?: number; color?: string; anchor?: "start" | "middle" | "end" }> = ({ x, y, children, size = 28, color = C.ink, anchor = "middle" }) => (
  <text x={x} y={y} textAnchor={anchor} fontSize={size} fontWeight={800} fill={color} fontFamily={DISPLAY}>
    {children}
  </text>
);

/* 0 ── Intro */
const Intro: React.FC<SceneProps> = ({ f, lang }) => (
  <>
    <Svg>
      <MasterBoard x={300} y={330} lang={lang} f={f} levels={[true, true, false]} wifi="double" lora />
      <Waves f={f} x={630} y={190} size={110} />
      {[0, 1, 2].map((i) => (
        <GAppear key={i} f={f} at={20 + i * 10}>
          <PumpBoard x={60 + i * 340} y={760} scale={0.62} lang={lang} f={f + i * 7} relay={i !== 1} lora="both" />
        </GAppear>
      ))}
    </Svg>
    <Appear f={f} at={4} style={{ position: "absolute", left: 0, top: 30, width: 520, textAlign: "center" }}>
      <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 150, color: C.green, lineHeight: 1 }}>WPC</div>
      <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: 46, color: C.ink }}>{lang === "hi" ? "यूज़र मैनुअल" : "User manual"}</div>
    </Appear>
  </>
);

/* 1 ── What's in the system */
const Box: React.FC<SceneProps> = ({ f, dur, lang }) => {
  const t = T(dur);
  const items: [string, React.ReactNode][] = [
    [L(lang, "Master"), <MasterBoard key="m" x={20} y={70} scale={0.55} lang={lang} f={f} showAntenna />],
    [`${L(lang, "Pump Node")} × ${L(lang, "up to 20")}`, <PumpBoard key="p" x={40} y={80} scale={0.58} lang={lang} f={f} />],
    [L(lang, "Antenna"), <g key="a"><Antenna x={150} y={240} h={170} /><Antenna x={200} y={240} h={170} /></g>],
    [L(lang, "8 V adapter"), <g key="ad"><rect x={110} y={100} width={110} height={90} rx={14} fill="#333" /><rect x={135} y={70} width={14} height={34} fill="#999" /><rect x={180} y={70} width={14} height={34} fill="#999" /><path d="M165 190 C 165 240, 230 230, 240 260" stroke="#333" strokeWidth={8} fill="none" /><text x={165} y={155} textAnchor="middle" fontSize={26} fill="#fff" fontWeight={800}>8V</text></g>],
    [L(lang, "Float switches"), <g key="fl">{[0, 1, 2].map((i) => <g key={i} transform={`translate(${80 + i * 70} ${110 + i * 30})`}><ellipse cx={0} cy={40} rx={28} ry={18} fill="#FFB547" stroke="#333" strokeWidth={3} /><path d={`M0 22 C 0 -20, 60 -10, 60 -60`} stroke="#333" strokeWidth={4} fill="none" /></g>)}</g>],
    [L(lang, "WPC app"), <g key="ph"><rect x={120} y={50} width={110} height={200} rx={18} fill="#111" /><rect x={128} y={62} width={94} height={176} rx={10} fill={TEAL.surface} /><rect x={138} y={80} width={74} height={18} rx={4} fill={TEAL.primary} /><rect x={138} y={110} width={74} height={40} rx={6} fill="#FFF8E1" stroke="#FFD54F" /><rect x={138} y={160} width={74} height={40} rx={6} fill="#F5F5F5" stroke="#DDD" /></g>],
  ];
  return (
    <Svg>
      {items.map(([name, art], i) => {
        const cx = (i % 3) * 360 + 10;
        const cy = Math.floor(i / 3) * 470 + 40;
        return (
          <GAppear key={i} f={f} at={t(0.05) + i * t(0.12)} x={cx} y={cy}>
            <rect width={340} height={430} rx={28} fill="#FFFFFF" stroke="#E3DAC3" strokeWidth={4} />
            {art}
            <text x={170} y={395} textAnchor="middle" fontSize={i === 1 ? 26 : 32} fontWeight={800} fill={C.ink} fontFamily={DISPLAY}>
              {name}
            </text>
          </GAppear>
        );
      })}
    </Svg>
  );
};

/* 2 ── How it works */
const How: React.FC<SceneProps> = ({ f, dur, lang }) => {
  const t = T(dur);
  const lvl = 0.35 + 0.2 * ph(f, t(0.1), t(0.9));
  const phoneAt = t(0.68);
  return (
    <>
      <Svg>
        <GAppear f={f} at={t(0.03)}>
          <Sump x={60} y={330} w={240} h={420} level={lvl} lang={lang} f={f} />
          <path d="M360 420 C 400 420, 400 300, 440 300" stroke="#444" strokeWidth={6} fill="none" strokeDasharray="10 8" />
        </GAppear>
        <GAppear f={f} at={t(0.2)}>
          <MasterBoard x={380} y={230} scale={0.62} lang={lang} f={f} levels={[true, false, false]} lora wifi="double" />
        </GAppear>
        {[0, 1, 2].map((i) => (
          <GAppear key={i} f={f} at={t(0.4) + i * 8}>
            <PumpBoard x={760} y={60 + i * 300} scale={0.5} lang={lang} f={f + i * 9} relay lora="both" />
            <PumpSet x={760} y={200 + i * 300} f={f} run lang={lang} scale={0.5} />
            <Packet f={f} x1={600} y1={240} x2={800} y2={90 + i * 300} offset={i * 15} on={f > t(0.4)} />
          </GAppear>
        ))}
        {f > t(0.4) && <Label x={690} y={170} size={26} color={C.amberDark}>LoRa</Label>}
      </Svg>
      <Appear f={f} at={phoneAt} style={{ position: "absolute", left: 360, top: 560 }}>
        <Phone x={0} y={0} scale={0.45} f={f} tab={0}>
          <LevelBox level={1} active>
            <PumpRow f={f} p={{ name: "Pump 1", online: true, relay: true, flow: true }} />
            <PumpRow f={f} p={{ name: "Pump 2", online: true, relay: true, flow: true }} />
          </LevelBox>
        </Phone>
      </Appear>
    </>
  );
};

/* 3 ── Float switches */
const Floats: React.FC<SceneProps> = ({ f, dur, lang }) => {
  const t = T(dur);
  const level = interpolate(f, [t(0.1), t(0.85)], [0.12, 0.92], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const lv = FLOAT_H.map((h) => level >= h);
  const sx = 80, sy = 280, sw = 340, sh = 560;
  const wireAt = t(0.3);
  const termX = [0, 0, 2, 3, 4, 5].map((i) => 560 + 14 * 0.9 + (4 + i * 56 + 28) * 0.9);
  return (
    <Svg>
      <Sump x={sx} y={sy} w={sw} h={sh} level={level} lang={lang} f={f} />
      <GAppear f={f} at={t(0.15)}>
        <MasterBoard x={560} y={120} scale={0.9} lang={lang} f={f} levels={lv} hiTerm={f > wireAt ? [2, 3, 4, 5] : []} wifi="slow" />
      </GAppear>
      {f > wireAt &&
        FLOAT_H.map((h, i) => {
          const fy = sy + sh - h * sh;
          const tx = termX[i + 2];
          const draw = ph(f, wireAt + i * 10, wireAt + i * 10 + 25);
          const colors = ["#E53935", "#FDD835", "#1E88E5"];
          return (
            <path key={i} d={`M${sx + sw + 60} ${fy} C ${sx + sw + 140} ${fy}, ${tx} ${560 - i * 20}, ${tx} 412`} stroke={colors[i]} strokeWidth={6} fill="none" pathLength={1} strokeDasharray={`${draw} 1`} />
          );
        })}
      {f > wireAt + 30 && <path d={`M${sx + sw + 30} ${sy + sh - 10} C ${sx + sw + 200} ${sy + sh}, ${termX[5]} 640, ${termX[5]} 412`} stroke="#222" strokeWidth={6} fill="none" pathLength={1} strokeDasharray={`${ph(f, wireAt + 30, wireAt + 55)} 1`} />}
      {f > wireAt + 30 && <Label x={termX[5] + 20} y={700} size={24} anchor="start">COM</Label>}
      {lv.map((on, i) => (on ? <Ring key={i} f={f} x={560 + (60 + [0, 90, 175][i]) * 0.9} y={120 + 215 * 0.9} r={22} color="#3BE36B" from={0} /> : null))}
      <Label x={780} y={940} size={30} color={C.green}>
        {L(lang, "Water here")} → L{lv.filter(Boolean).length || "-"} LED
      </Label>
    </Svg>
  );
};

/* 4 ── Install the Master */
const MasterScene: React.FC<SceneProps> = ({ f, dur, lang }) => {
  const t = T(dur);
  const ant = interpolate(f, [t(0.12), t(0.28)], [260, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const plug = ph(f, t(0.5), t(0.62));
  const power = plug >= 1;
  const npAt = t(0.75);
  const s = 1.25;
  const termX = (i: number) => 230 + (14 + 4 + i * 56 + 28) * s;
  const termY = 330 + 290 * s;
  return (
    <Svg>
      <rect x={150} y={180} width={800} height={640} rx={30} fill="#D9D2BF" stroke="#9C9483" strokeWidth={6} />
      <Label x={550} y={225} size={24} color="#6B6250">IP65 box</Label>
      <MasterBoard x={230} y={330} scale={s} lang={lang} f={f} power={power} wifi="slow" antennaDrop={ant} hiTerm={power ? (f > npAt ? [6] : [0, 1]) : []} />
      {f < t(0.3) && f > t(0.1) && <Ring f={f} x={230 + 330 * s} y={330 - 40} r={36} />}
      {f > t(0.12) && f < t(0.4) && <Label x={850} y={160} size={30} color={C.red}>① {L(lang, "Antenna")}</Label>}
      {/* adapter cable */}
      <g opacity={ph(f, t(0.45), t(0.5))}>
        <rect x={40 - 300 * (1 - plug)} y={900} width={130} height={80} rx={14} fill="#333" />
        <text x={105 - 300 * (1 - plug)} y={950} textAnchor="middle" fontSize={26} fill="#fff" fontWeight={800}>8V</text>
        <path d={`M${170 - 300 * (1 - plug)} 940 C 260 940, ${termX(0)} 980, ${termX(0)} ${termY + 20}`} stroke="#C62828" strokeWidth={7} fill="none" />
        <path d={`M${170 - 300 * (1 - plug)} 955 C 280 960, ${termX(1)} 990, ${termX(1)} ${termY + 20}`} stroke="#222" strokeWidth={7} fill="none" />
      </g>
      {power && <Label x={850} y={160} size={30} color={C.green}>② +8V ✓</Label>}
      {power && <Ring f={f} x={230 + 150 * s} y={330 + 130 * s} r={26} color="#3AA0FF" from={t(0.62)} to={t(0.75)} />}
      {f > npAt && (
        <g>
          <path d={`M1000 990 C 900 990, ${termX(6)} 1000, ${termX(6)} ${termY + 20}`} stroke="#7B1FA2" strokeWidth={7} fill="none" strokeDasharray="14 10" />
          <Label x={1000} y={960} size={24} anchor="end" color="#7B1FA2">{L(lang, "Power sense")} → NO PWR</Label>
        </g>
      )}
    </Svg>
  );
};

/* 5 ── Pump Node at the pump */
const PumpScene: React.FC<SceneProps> = ({ f, dur, lang }) => {
  const t = T(dur);
  const wired = ph(f, t(0.25), t(0.45));
  const run = f > t(0.85);
  const s = 1.05;
  const termX = (i: number) => 60 + (14 + 4 + i * 52 + 26) * s;
  const termY = 160 + 230 * s;
  return (
    <Svg>
      <PumpBoard x={60} y={160} scale={s} lang={lang} f={f} relay={run} i1={run && f > t(0.9)} i2={f > t(0.75)} lora="both" hiTerm={f > t(0.25) ? (f > t(0.6) ? [4, 5] : [2, 3]) : []} />
      <PumpSet x={640} y={120} f={f} run={run} lang={lang} scale={1.15} name={L(lang, "Pump")} />
      {/* relay to starter */}
      <path d={`M${termX(2)} ${termY + 30} C ${termX(2)} 560, 600 560, 680 290`} stroke="#E65100" strokeWidth={7} fill="none" pathLength={1} strokeDasharray={`${wired} 1`} />
      <path d={`M${termX(3)} ${termY + 30} C ${termX(3)} 600, 640 600, 720 290`} stroke="#E65100" strokeWidth={7} fill="none" pathLength={1} strokeDasharray={`${wired} 1`} />
      {/* warning */}
      <GAppear f={f} at={t(0.3)} x={560} y={560}>
        <rect width={480} height={130} rx={20} fill="#FFF3E0" stroke="#E65100" strokeWidth={4} />
        <text x={30} y={55} fontSize={34} fontWeight={800} fill="#B71C1C" fontFamily={DISPLAY}>⚠ {L(lang, "Electrician")}</text>
        <text x={30} y={100} fontSize={28} fontWeight={700} fill="#B71C1C" fontFamily={BODY}>{L(lang, "Mains OFF")} · dry contact</text>
      </GAppear>
      {/* optional inputs */}
      <GAppear f={f} at={t(0.6)}>
        <path d={`M${termX(4)} ${termY + 30} C ${termX(4)} 820, 760 860, 860 860`} stroke="#1E88E5" strokeWidth={6} fill="none" strokeDasharray="12 8" />
        <rect x={860} y={830} width={60} height={60} rx={10} fill="#1E88E5" />
        <Label x={890} y={930} size={24}>{L(lang, "Water flow switch")} → I1</Label>
        <path d={`M${termX(5)} ${termY + 30} C ${termX(5)} 760, 400 760, 380 880`} stroke="#7B1FA2" strokeWidth={6} fill="none" strokeDasharray="12 8" />
        <Label x={380} y={930} size={24}>{L(lang, "Power sense")} → I2</Label>
      </GAppear>
      {run && <Ring f={f} x={60 + 125 * s} y={160 + 100 * s} r={24} color="#FFD23A" />}
    </Svg>
  );
};

/* 6 ── The app */
const AppScene: React.FC<SceneProps> = ({ f, dur }) => {
  const t = T(dur);
  const tab = f < t(0.35) ? 0 : f < t(0.45) ? 1 : 2;
  const hiTab = f > t(0.22) && f < t(0.55) ? tab : -1;
  const hiMode = f > t(0.58) && f < t(0.75);
  const wifiList = f > t(0.75);
  return (
    <>
      <Appear f={f} at={4} style={{ position: "absolute", left: 80, top: 30 }}>
        <Phone x={0} y={0} scale={1.03} f={f} tab={tab as 0 | 1 | 2} hiTab={hiTab} hiMode={hiMode}>
          {tab === 0 && (
            <>
              <div style={{ padding: "10px 16px", fontSize: 15, color: "#555" }}>Master: D9BD2A58 · fw 1.1.0 · Internet: connected</div>
              <LevelBox level={2} active={false}>
                <PumpRow f={f} p={{ name: "Well near road", online: true, relay: true, flow: true }} />
              </LevelBox>
              <LevelBox level={1} active>
                <PumpRow f={f} p={{ name: "Borewell 2", online: true, relay: false }} />
              </LevelBox>
            </>
          )}
          {tab === 1 && <AssignBody f={f} chips={[true, false, true, true]} />}
          {tab === 2 && <ProvisionBody f={f} joined typed="D9BD2A58" />}
        </Phone>
      </Appear>
      <Appear f={f} at={t(0.75)} style={{ position: "absolute", left: 620, top: 220, width: 420 }}>
        {wifiList && <WifiSettings f={f} pick={-1} />}
      </Appear>
    </>
  );
};

const WifiSettings: React.FC<{ f: number; pick: number; names?: string[] }> = ({ f, pick, names = ["WPC-Master-D9BD2A58", "WPC-Pump-6088", "WPC-Pump-0264", "FarmNet"] }) => (
  <div style={{ background: "#fff", borderRadius: 28, padding: 24, boxShadow: "0 20px 40px rgba(0,0,0,0.25)", fontFamily: BODY }}>
    <div style={{ fontSize: 28, fontWeight: 800, marginBottom: 10 }}>Wi-Fi</div>
    {names.map((n, i) => (
      <div key={n} style={{ display: "flex", justifyContent: "space-between", padding: "14px 10px", fontSize: 22, borderRadius: 12, background: i === pick ? `rgba(255,181,71,${0.4 + 0.2 * Math.sin(f / 4)})` : "transparent", fontWeight: i === pick ? 800 : 500 }}>
        <span>📶 {n}</span>
        <span style={{ color: "#888" }}>{n.startsWith("WPC") ? "open" : "🔒"}</span>
      </div>
    ))}
  </div>
);

const ProvisionBody: React.FC<{ f: number; joined: boolean; typed: string; savePressed?: boolean; connecting?: boolean }> = ({ f, joined, typed, savePressed, connecting }) => (
  <>
    <Card>
      <div style={{ fontWeight: 800, fontSize: 19, marginBottom: 6 }}>Current Identity</div>
      <div style={{ fontSize: 16, lineHeight: 1.6 }}>
        Pump ID: 6088
        <br />
        Target Master: {typed.length === 8 && (joined || connecting) ? typed : "none"}
        <br />
        <span style={{ fontWeight: 800, color: joined ? "#2E7D32" : "#C62828", fontSize: 18, background: joined ? `rgba(102,187,106,${0.25 + 0.15 * Math.sin(f / 4)})` : "transparent", padding: "0 6px", borderRadius: 6 }}>Joined: {joined ? "Yes" : "No"}</span>
        <br />
        Relay: OFF · Power: OK · Water flow: no
      </div>
      {connecting && !joined && <div style={{ fontSize: 14, color: "#555", marginTop: 6 }}>Connecting to Master -- this can take up to about 15 seconds.</div>}
    </Card>
    <Card>
      <div style={{ fontWeight: 800, fontSize: 19, marginBottom: 8 }}>Link to Master</div>
      <div style={{ border: `2px solid ${TEAL.primary}`, borderRadius: 8, padding: "10px 12px", fontSize: 22, letterSpacing: 3, fontFamily: "monospace", minHeight: 30 }}>
        {typed}
        <span style={{ opacity: Math.floor(f / 10) % 2 ? 1 : 0 }}>|</span>
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
        <Btn pressed={savePressed}>Save</Btn>
        <Btn filled={false} danger>Forget this Master</Btn>
      </div>
    </Card>
    <Card>
      <div style={{ fontWeight: 800, fontSize: 19 }}>Pump Radio TX Power</div>
      <Slider v={0.72} label="14 dBm" />
    </Card>
  </>
);

const Slider: React.FC<{ v: number; label: string; hi?: boolean }> = ({ v, label, hi }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 6 }}>
    <div style={{ flex: 1, height: 8, borderRadius: 4, background: "#CFE3DF", position: "relative" }}>
      <div style={{ width: `${v * 100}%`, height: 8, borderRadius: 4, background: TEAL.primary }} />
      <div style={{ position: "absolute", left: `calc(${v * 100}% - 12px)`, top: -8, width: 24, height: 24, borderRadius: 12, background: TEAL.primary, boxShadow: hi ? "0 0 0 8px rgba(255,181,71,0.8)" : undefined }} />
    </div>
    <span style={{ fontWeight: 700, fontSize: 16 }}>{label}</span>
  </div>
);

const AssignBody: React.FC<{ f: number; chips: boolean[]; levelsHi?: boolean; renaming?: string; nameHi?: boolean }> = ({ f, chips, levelsHi, renaming, nameHi }) => {
  const names = [renaming ?? "Pump 6088", "Borewell 2"];
  const glow = (on?: boolean) => (on ? { boxShadow: `0 0 0 ${5 + 3 * Math.sin(f / 4)}px rgba(255,181,71,0.85)` } : {});
  return (
    <>
      <Card style={glow(levelsHi)}>
        <div style={{ fontWeight: 800, fontSize: 18 }}>Number of Levels</div>
        <div style={{ display: "flex", marginTop: 8, border: `1.5px solid #8A9A97`, borderRadius: 20, overflow: "hidden" }}>
          {["1", "2", "3"].map((n) => (
            <div key={n} style={{ flex: 1, textAlign: "center", padding: "6px 0", fontWeight: 700, background: n === "3" ? TEAL.container : "#fff", borderLeft: n !== "1" ? "1.5px solid #8A9A97" : undefined }}>
              {n === "3" ? "✓ 3" : n}
            </div>
          ))}
        </div>
      </Card>
      <Card style={glow(nameHi)}>
        <div style={{ fontWeight: 800, fontSize: 18 }}>Available Pumps</div>
        {names.map((n) => (
          <div key={n} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 17 }}>
            <span>{n}</span>
            <span style={{ color: TEAL.primary }}>✎ 🗑</span>
          </div>
        ))}
      </Card>
      {[3, 2, 1].map((lv, k) => {
        // Example assignment: L3 = both pumps, L2 = first pump, L1 = second pump.
        const on = [[chips[0], chips[1]], [chips[2], false], [false, chips[3]]][k];
        return (
          <Card key={lv}>
            <div style={{ fontWeight: 800, fontSize: 17, marginBottom: 6 }}>Level {lv}</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {names.map((n, j) => (
                <div key={n} style={{ padding: "4px 10px", borderRadius: 8, fontSize: 15, fontWeight: 600, border: `1.5px solid ${on[j] ? TEAL.primary : "#B8C6C3"}`, background: on[j] ? TEAL.container : "#fff" }}>
                  {on[j] ? "✓ " : ""}
                  {n}
                </div>
              ))}
            </div>
          </Card>
        );
      })}
      <Card>
        <div style={{ fontWeight: 800, fontSize: 17 }}>Level Debounce Time</div>
        <Slider v={0.1} label="30s" />
      </Card>
    </>
  );
};

/* 7 ── Pair a pump */
const Pair: React.FC<SceneProps> = ({ f, dur, lang }) => {
  const t = T(dur);
  const id = "D9BD2A58";
  const inApp = f > t(0.3);
  const typed = id.slice(0, Math.floor(interpolate(f, [t(0.42), t(0.58)], [0, 8], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })));
  const saveAt = t(0.64);
  const joined = f > t(0.8);
  return (
    <>
      <Svg>
        <PumpBoard x={640} y={560} scale={0.95} lang={lang} f={f} lora={f > saveAt ? "both" : false} />
        <MasterBoard x={720} y={120} scale={0.6} lang={lang} f={f} lora={f > saveAt} wifi="slow" />
        {f > saveAt && <Packet f={f} x1={940} y1={560} x2={900} y2={300} period={40} />}
        {joined && <Label x={830} y={960} size={34} color={C.green}>Joined ✓</Label>}
      </Svg>
      <Appear f={f} at={4} style={{ position: "absolute", left: 60, top: 40 }}>
        {!inApp ? (
          <Phone x={0} y={0} f={f} tab={-1}>
            <div style={{ padding: 16 }}>
              <WifiSettings f={f} pick={f > t(0.12) ? 1 : -1} />
            </div>
            <Tap f={f} at={t(0.18)} x={180} y={200} />
          </Phone>
        ) : (
          <Phone x={0} y={0} f={f} tab={2} wifi="WPC-Pump-6088">
            <div style={{ margin: "8px 14px", padding: 8, borderRadius: 10, background: "#E3F2FD", fontSize: 14 }}>Connect your phone to this Pump's own Wi-Fi first.</div>
            <ProvisionBody f={f} joined={joined} typed={typed} savePressed={f > saveAt - 4 && f < saveAt + 8} connecting={f > saveAt} />
            <Tap f={f} at={saveAt} x={70} y={480} />
          </Phone>
        )}
      </Appear>
    </>
  );
};

/* 8 ── Assign levels */
const Assign: React.FC<SceneProps> = ({ f, dur }) => {
  const t = T(dur);
  const name = "Well near road";
  const typed = f > t(0.38) ? name.slice(0, Math.floor(interpolate(f, [t(0.38), t(0.55)], [0, name.length], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }))) : undefined;
  const chips = [f > t(0.62), f > t(0.68), f > t(0.74), f > t(0.8)];
  return (
    <>
      <Appear f={f} at={4} style={{ position: "absolute", left: 60, top: 40 }}>
        <Phone x={0} y={0} f={f} tab={1} wifi="WPC-Master-D9BD2A58">
          <AssignBody f={f} chips={chips} levelsHi={f > t(0.2) && f < t(0.36)} renaming={typed && typed.length ? typed : undefined} nameHi={f > t(0.36) && f < t(0.58)} />
        </Phone>
      </Appear>
      <Appear f={f} at={t(0.6)} style={{ position: "absolute", left: 580, top: 300, width: 460, fontFamily: BODY }}>
        <div style={{ background: "#fff", borderRadius: 24, padding: 26, border: "4px solid #E3DAC3", fontSize: 26, lineHeight: 1.6 }}>
          <div style={{ fontFamily: DISPLAY, fontSize: 34, fontWeight: 800, marginBottom: 8 }}>Example</div>
          <div>Level 3: {name}, Borewell 2</div>
          <div>Level 2: {name}</div>
          <div>Level 1: Borewell 2</div>
        </div>
      </Appear>
    </>
  );
};

/* 9 ── Automatic logic */
const Auto: React.FC<SceneProps> = ({ f, dur, lang }) => {
  const t = T(dur);
  // fill, then drain and restart
  const level =
    f < t(0.62)
      ? interpolate(f, [t(0.05), t(0.58)], [0.15, 0.95], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
      : interpolate(f, [t(0.62), t(0.9)], [0.95, 0.15], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const pumps = [
    { name: "P1", lv: 1 },
    { name: "P2", lv: 2 },
    { name: "P3", lv: 3 },
  ];
  const draining = f >= t(0.62);
  return (
    <Svg>
      <Sump x={80} y={200} w={360} h={620} level={level} lang={lang} f={f} />
      {pumps.map((p, i) => {
        const below = level < FLOAT_H[p.lv - 1];
        const on = below;
        const y = 150 + i * 270;
        return (
          <g key={i}>
            <PumpSet x={620} y={y} f={f} run={on} lang={lang} scale={0.9} />
            <rect x={600} y={y - 50} width={440} height={44} rx={12} fill={on ? "#E8F5E9" : "#ECEFF1"} />
            <text x={620} y={y - 18} fontSize={28} fontWeight={800} fill={C.ink} fontFamily={DISPLAY}>
              {p.name} → Level {p.lv}
            </text>
            <text x={1020} y={y - 18} textAnchor="end" fontSize={26} fontWeight={800} fill={on ? "#2E7D32" : "#888"} fontFamily={DISPLAY}>
              {on ? "ON" : "OFF"}
            </text>
          </g>
        );
      })}
      {draining && (
        <Label x={820} y={970} size={30} color={C.amberDark}>
          L3 → L2 → L1 …
        </Label>
      )}
      {!draining && level > 0.9 && <Label x={260} y={170} size={34} color={C.green}>{L(lang, "Full")} ✓</Label>}
    </Svg>
  );
};

/* 10 ── Status screen */
const Status: React.FC<SceneProps> = ({ f, dur }) => {
  const t = T(dur);
  const hi = f < t(0.3) ? ["state"] : f < t(0.5) ? ["sensors"] : f < t(0.72) ? ["link"] : [];
  const noPower = f > t(0.74);
  const notes = [
    [t(0.12), "Running · Idle · Offline"],
    [t(0.32), "Power OK · Flow confirmed"],
    [t(0.52), "LoRa good · weak · poor"],
    [t(0.74), "No Power detected"],
  ] as const;
  return (
    <>
      <Appear f={f} at={4} style={{ position: "absolute", left: 60, top: 40 }}>
        <Phone x={0} y={0} f={f} tab={0}>
          <div style={{ padding: "8px 16px", fontSize: 14, color: "#555" }}>Master: D9BD2A58 · Internet: connected</div>
          {noPower && (
            <div style={{ margin: "6px 12px", padding: 10, borderRadius: 10, background: "#FFEBEE", border: "1.5px solid #E57373", color: "#C62828", fontWeight: 800, fontSize: 17, transform: `scale(${0.9 + 0.1 * sp(f, t(0.74))})` }}>⏻ No Power detected</div>
          )}
          <LevelBox level={3} active={false}>
            <PumpRow f={f} hi={hi} p={{ name: "Well near road", online: true, relay: true, flow: true, power: !noPower }} />
          </LevelBox>
          <LevelBox level={2} active={false}>
            <PumpRow f={f} hi={hi} p={{ name: "Borewell 2", online: true, relay: true, flow: false, link: "weak", power: !noPower }} />
          </LevelBox>
          <LevelBox level={1} active>
            <PumpRow f={f} hi={hi} p={{ name: "Canal pump", online: false, relay: false }} />
          </LevelBox>
        </Phone>
      </Appear>
      <div style={{ position: "absolute", left: 580, top: 160, display: "flex", flexDirection: "column", gap: 28 }}>
        {notes.map(([at, txt], i) => (
          <Appear key={i} f={f} at={at} style={{ padding: "18px 26px", borderRadius: 20, background: i === 3 ? "#FFEBEE" : "#fff", border: `4px solid ${i === 3 ? "#E57373" : C.amber}`, fontFamily: DISPLAY, fontWeight: 800, fontSize: 32, color: C.ink }}>
            {txt}
          </Appear>
        ))}
      </div>
    </>
  );
};

/* 11 ── Manual ON/OFF */
const Manual: React.FC<SceneProps> = ({ f, dur, lang }) => {
  const t = T(dur);
  const manual = f > t(0.18) && f < t(0.72);
  const state = f > t(0.32) ? true : undefined;
  const relay = manual && f > t(0.4);
  return (
    <>
      <Appear f={f} at={4} style={{ position: "absolute", left: 60, top: 40 }}>
        <Phone x={0} y={0} f={f} tab={0}>
          <div style={{ padding: "8px 16px", fontSize: 14, color: "#555" }}>Master: D9BD2A58 · Internet: connected</div>
          <LevelBox level={1} active>
            <PumpRow f={f} hi={manual && f > t(0.42) ? ["hand"] : []} p={{ name: "Well near road", online: true, relay, flow: relay, manual, manualState: state }} />
            <PumpRow f={f} p={{ name: "Borewell 2", online: true, relay: false }} />
          </LevelBox>
          <Tap f={f} at={t(0.18)} x={60} y={250} />
          <Tap f={f} at={t(0.32)} x={190} y={250} />
          <Tap f={f} at={t(0.72)} x={60} y={250} />
        </Phone>
      </Appear>
      <Svg>
        <PumpSet x={620} y={360} f={f} run={relay} lang={lang} scale={1.2} name="Well near road" />
        <Label x={820} y={250} size={44} color={manual ? "#E65100" : C.green}>
          {manual ? "✋ Manual" : "Auto"}
        </Label>
      </Svg>
    </>
  );
};

/* 12 ── Cloud */
const Cloud: React.FC<SceneProps> = ({ f, dur, lang }) => {
  const t = T(dur);
  const phase2 = f > t(0.6);
  const pw = "●●●●●●●●".slice(0, Math.floor(interpolate(f, [t(0.3), t(0.4)], [0, 8], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })));
  const saved = f > t(0.45);
  const online = f > t(0.5);
  if (!phase2)
    return (
      <>
        <Appear f={f} at={4} style={{ position: "absolute", left: 60, top: 40 }}>
          <Phone x={0} y={0} f={f} tab={-1} wifi="WPC-Master-D9BD2A58">
            <div style={{ padding: "14px 18px", fontSize: 24, fontWeight: 700 }}>← Connection</div>
            <Card>
              <div style={{ fontWeight: 800, fontSize: 18 }}>Master internet (farm WiFi)</div>
              <Btn filled={false} pressed={f > t(0.1) && f < t(0.14)} style={{ marginTop: 8, fontSize: 16 }}>
                📶 Scan for WiFi networks
              </Btn>
              {f > t(0.14) && (
                <div style={{ marginTop: 8, fontSize: 17 }}>
                  {["FarmNet", "Airtel_Home", "JioFiber-5G"].map((n, i) => (
                    <div key={n} style={{ padding: "7px 8px", borderRadius: 8, background: i === 0 && f > t(0.22) ? "rgba(255,181,71,0.5)" : "transparent" }}>
                      {["▂▄▆", "▂▄", "▂"][i]} {n} 🔒
                    </div>
                  ))}
                </div>
              )}
              <div style={{ marginTop: 8, border: "1.5px solid #8A9A97", borderRadius: 8, padding: "8px 10px", fontSize: 17 }}>SSID: {f > t(0.22) ? "FarmNet" : ""}</div>
              <div style={{ marginTop: 8, border: "1.5px solid #8A9A97", borderRadius: 8, padding: "8px 10px", fontSize: 17 }}>Password: {pw}</div>
              <Btn pressed={f > t(0.43) && f < t(0.47)} style={{ marginTop: 10 }}>
                Save to Master
              </Btn>
              {saved && <div style={{ marginTop: 8, fontSize: 16, color: online ? "#2E7D32" : "#555", fontWeight: 700 }}>{online ? "Farm WiFi: connected ✓" : "Joining FarmNet…"}</div>}
            </Card>
          </Phone>
        </Appear>
        <Svg>
          <MasterBoard x={580} y={300} scale={0.95} lang={lang} f={f} wifi={online ? "double" : "fast"} />
          {online && <Ring f={f} x={580 + 150 * 0.95} y={300 + 130 * 0.95} r={24} color="#3AA0FF" />}
          {online && <Label x={810} y={720} size={30} color={C.green}>{L(lang, "Double blink")} = {L(lang, "On internet")}</Label>}
        </Svg>
      </>
    );
  const p2 = f - t(0.6);
  return (
    <>
      <Svg>
        <GAppear f={p2} at={0}>
          <MasterBoard x={40} y={560} scale={0.6} lang={lang} f={f} wifi="double" lora />
          <Label x={190} y={810} size={26}>{L(lang, "Farm Wi-Fi")}</Label>
        </GAppear>
        <GAppear f={p2} at={10}>
          <path d="M470 330 a60 60 0 0 1 110 -40 a70 70 0 0 1 130 30 a50 50 0 0 1 -10 100 h-220 a50 50 0 0 1 -10 -90 z" fill="#E3F2FD" stroke="#1E88E5" strokeWidth={6} />
          <Label x={590} y={395} size={30} color="#1565C0">{L(lang, "Internet")}</Label>
        </GAppear>
        <line x1={260} y1={560} x2={500} y2={420} stroke="#1E88E5" strokeWidth={4} strokeDasharray="10 8" opacity={ph(p2, 15, 25)} />
        <line x1={850} y1={500} x2={700} y2={420} stroke="#1E88E5" strokeWidth={4} strokeDasharray="10 8" opacity={ph(p2, 15, 25)} />
        <Packet f={f} x1={260} y1={560} x2={500} y2={420} period={50} color="#1E88E5" on={p2 > 15} />
        <Packet f={f} x1={850} y1={500} x2={700} y2={420} period={50} offset={25} color="#1E88E5" on={p2 > 15} />
        <Label x={880} y={160} size={30} color={C.amberDark}>{L(lang, "Anywhere")} 🌍</Label>
      </Svg>
      <Appear f={p2} at={20} style={{ position: "absolute", left: 760, top: 200 }}>
        <Phone x={0} y={0} scale={0.68} f={f} tab={0} mode="Girish Farm" hiMode>
          <div style={{ padding: "8px 16px", fontSize: 14, color: "#555" }}>Master: D9BD2A58 · Updated 4s ago</div>
          <LevelBox level={1} active>
            <PumpRow f={f} p={{ name: "Well near road", online: true, relay: true, flow: true }} />
            <PumpRow f={f} p={{ name: "Borewell 2", online: true, relay: false }} />
          </LevelBox>
        </Phone>
      </Appear>
    </>
  );
};

/* 13 ── Safety */
const Safety: React.FC<SceneProps> = ({ f, dur, lang }) => {
  const t = T(dur);
  const secs = Math.max(0, 60 - Math.floor(interpolate(f, [t(0.08), t(0.3)], [0, 60], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })));
  const off = secs === 0;
  const cutAt = t(0.5);
  const back = f > t(0.62);
  return (
    <>
      <Svg>
        <GAppear f={f} at={4} x={0} y={0}>
          <rect x={20} y={20} width={1060} height={420} rx={28} fill="#fff" stroke="#E3DAC3" strokeWidth={4} />
          <PumpBoard x={60} y={160} scale={0.75} lang={lang} f={f} relay={!off} lora={false} />
          <line x1={420} y1={180} x2={520} y2={280} stroke={C.red} strokeWidth={12} />
          <line x1={520} y1={180} x2={420} y2={280} stroke={C.red} strokeWidth={12} />
          <Label x={470} y={340} size={26} color={C.red}>{L(lang, "No contact 60 s")}</Label>
          <text x={800} y={250} textAnchor="middle" fontSize={120} fontWeight={800} fill={off ? C.red : C.ink} fontFamily={DISPLAY}>{secs}s</text>
          {off && <Label x={800} y={340} size={40} color={C.red}>{L(lang, "Pump OFF")} ✓</Label>}
        </GAppear>
        <GAppear f={f} at={t(0.4)} x={0} y={460}>
          <rect x={20} y={0} width={1060} height={340} rx={28} fill="#fff" stroke="#E3DAC3" strokeWidth={4} />
          <MasterBoard x={60} y={95} scale={0.68} lang={lang} f={f} power={f < cutAt || back} wifi="slow" />
          {f > cutAt && !back && <text x={700} y={240} textAnchor="middle" fontSize={130}>⚡</text>}
          <Label x={760} y={200} size={36} color={back ? C.green : C.red}>{f > cutAt ? (back ? L(lang, "Back in Auto") + " ✓" : L(lang, "Power cut")) : ""}</Label>
          {back && <Label x={760} y={270} size={28} color="#555">Manual → Auto</Label>}
        </GAppear>
      </Svg>
      <Appear f={f} at={t(0.75)} style={{ position: "absolute", left: 120, top: 850, width: 860 }}>
        <div style={{ padding: "18px 22px", borderRadius: 16, background: "#FFF3E0", border: "3px solid #FFB74D", color: "#E65100", fontFamily: BODY, fontWeight: 700, fontSize: 24 }}>
          ☁ This Master is offline. What you see below is its last known state, not live.
        </div>
      </Appear>
    </>
  );
};

/* 14 ── LED guide */
const Leds: React.FC<SceneProps> = ({ f, dur, lang }) => {
  const t = T(dur);
  const rows: [number, string, string, boolean, string][] = [
    [t(0.06), L(lang, "Slow blink"), L(lang, "Ready"), blink(f, WIFI_PATTERNS.slow), "#3AA0FF"],
    [t(0.12), L(lang, "Fast blink"), L(lang, "Phone connected"), blink(f, WIFI_PATTERNS.fast), "#3AA0FF"],
    [t(0.18), L(lang, "Double blink"), L(lang, "On internet"), blink(f, WIFI_PATTERNS.double), "#3AA0FF"],
    [t(0.32), "L1 · L2 · L3", L(lang, "Water here"), true, "#3BE36B"],
    [t(0.5), "PUMP", L(lang, "Relay ON"), true, "#FFD23A"],
    [t(0.62), "LoRa ×1", L(lang, "Sent"), blink(f, [80, 1100]), "#3AA0FF"],
    [t(0.68), "LoRa ×2", L(lang, "Received"), blink(f, [80, 100, 80, 920]), "#3AA0FF"],
  ];
  const head = (y: number, txt: string, at: number) => (
    <GAppear f={f} at={at}>
      <Label x={60} y={y} size={34} anchor="start" color={C.green}>{txt}</Label>
    </GAppear>
  );
  const ys = [130, 230, 330, 500, 670, 770, 870];
  return (
    <Svg>
      {head(70, L(lang, "Master Wi-Fi LED"), t(0.03))}
      {head(440, L(lang, "Level LEDs"), t(0.3))}
      {head(610, L(lang, "Pump Node LEDs"), t(0.48))}
      {rows.map(([at, a, b, on, col], i) => (
        <GAppear key={i} f={f} at={at}>
          <rect x={60} y={ys[i] - 45} width={980} height={80} rx={18} fill="#fff" stroke="#E3DAC3" strokeWidth={3} />
          {i === 3 ? (
            [0, 1, 2].map((k) => <Led key={k} x={110 + k * 50} y={ys[i] - 5} on={k < 2} color={col} r={16} />)
          ) : (
            <Led x={130} y={ys[i] - 5} on={on} color={col} r={18} />
          )}
          <text x={290} y={ys[i] + 6} fontSize={32} fontWeight={800} fill={C.ink} fontFamily={DISPLAY}>{a}</text>
          <text x={1010} y={ys[i] + 6} textAnchor="end" fontSize={30} fontWeight={700} fill="#4E5B51" fontFamily={BODY}>= {b}</text>
        </GAppear>
      ))}
    </Svg>
  );
};

/* 15 ── Troubleshooting */
const Trouble: React.FC<SceneProps> = ({ f, dur, lang }) => {
  const t = T(dur);
  const cards: [number, React.ReactNode][] = [
    [
      t(0.03),
      <>
        <Antenna x={120} y={290 - 60 * ph(f, t(0.1), t(0.2))} h={150} />
        <rect x={70} y={290 - 60 * ph(f, t(0.1), t(0.2))} width={100} height={70} rx={12} fill="#1F5C3A" />
        <Arrow x1={230} y1={300} x2={230} y2={160} color={C.green} />
        <text x={280} y={200} fontSize={30} fontWeight={800} fill={C.ink} fontFamily={DISPLAY}>{L(lang, "Raise antenna")}</text>
        <text x={280} y={250} fontSize={24} fill="#555" fontFamily={BODY}>{L(lang, "Fewer walls and trees")}</text>
      </>,
    ],
    [
      t(0.27),
      <>
        <text x={40} y={140} fontSize={26} fontWeight={800} fill={C.ink} fontFamily={DISPLAY}>{L(lang, "Raise radio power")}</text>
        {["Master (Assign)", "Pump (Provision)"].map((n, i) => {
          const v = 0.55 + 0.3 * ph(f, t(0.32) + i * 20, t(0.4) + i * 20);
          return (
            <g key={n} transform={`translate(40 ${190 + i * 80})`}>
              <text x={0} y={0} fontSize={22} fill="#555" fontFamily={BODY}>{n}</text>
              <rect x={0} y={16} width={330} height={10} rx={5} fill="#CFE3DF" />
              <rect x={0} y={16} width={330 * v} height={10} rx={5} fill={TEAL.primary} />
              <circle cx={330 * v} cy={21} r={14} fill={TEAL.primary} />
              <text x={360} y={30} fontSize={22} fontWeight={700} fill={C.ink}>{Math.round(-9 + 31 * v)} dBm</text>
            </g>
          );
        })}
      </>,
    ],
    [
      t(0.52),
      <>
        <foreignObject x={20} y={100} width={500} height={200}>
          <div style={{ background: TEAL.surface, borderRadius: 14, padding: "6px 14px" }}>
            <PumpRow f={f} hi={["sensors"]} p={{ name: "Borewell 2", online: true, relay: true, flow: false }} />
          </div>
        </foreignObject>
        <text x={40} y={330} fontSize={22} fill="#555" fontFamily={BODY}>pump · starter · water source</text>
      </>,
    ],
    [
      t(0.72),
      <>
        <foreignObject x={20} y={110} width={520} height={220}>
          <div style={{ display: "flex", flexDirection: "column", gap: 16, fontFamily: BODY }}>
            <div style={{ fontSize: 20, color: "#555" }}>Master · Status ⋮</div>
            <Btn danger>Unpair this pump</Btn>
            <div style={{ fontSize: 20, color: "#555" }}>+ Pump · Provision</div>
            <Btn danger filled={false}>Forget this Master</Btn>
          </div>
        </foreignObject>
      </>,
    ],
  ];
  return (
    <Svg>
      {cards.map(([at, art], i) => (
        <GAppear key={i} f={f} at={at} x={(i % 2) * 545 + 10} y={Math.floor(i / 2) * 490 + 20}>
          <rect width={530} height={460} rx={28} fill="#fff" stroke="#E3DAC3" strokeWidth={4} />
          <circle cx={50} cy={55} r={30} fill={C.amber} />
          <text x={50} y={66} textAnchor="middle" fontSize={32} fontWeight={800} fill={C.ink} fontFamily={DISPLAY}>{i + 1}</text>
          {art}
        </GAppear>
      ))}
    </Svg>
  );
};

/* 16 ── End */
const End: React.FC<SceneProps> = ({ f, lang }) => (
  <>
    <Svg>
      <MasterBoard x={310} y={240} lang={lang} f={f} levels={[true, true, true]} wifi="double" lora />
      <Waves f={f} x={640} y={100} size={260} />
    </Svg>
    <Appear f={f} at={10} style={{ position: "absolute", left: 100, top: 680, width: 900, textAlign: "center", fontFamily: DISPLAY }}>
      <div style={{ fontSize: 48, fontWeight: 800, color: C.ink }}>{L(lang, "Help")}: +91 70629 41806</div>
      <div style={{ fontSize: 34, fontWeight: 600, color: "#4E5B51", marginTop: 10, fontFamily: BODY }}>Agri Sensors and Controls</div>
    </Appear>
  </>
);

export const SCENES: Record<string, React.FC<SceneProps>> = {
  intro: Intro,
  box: Box,
  how: How,
  floats: Floats,
  master: MasterScene,
  pump: PumpScene,
  app: AppScene,
  pair: Pair,
  assign: Assign,
  auto: Auto,
  status: Status,
  manual: Manual,
  cloud: Cloud,
  safety: Safety,
  leds: Leds,
  trouble: Trouble,
  end: End,
};

export { Switch };
