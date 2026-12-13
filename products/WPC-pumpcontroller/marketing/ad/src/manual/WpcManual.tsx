import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import content from "./content.json";
import { MVO } from "./vo";
import { SCENES } from "./scenes";
import { Appear, BODY, C, DISPLAY, Lang, ph } from "./ui";

// WPC user manual: one scene per entry in content.json, each with its own
// voice-over clip. Left: illustration. Right: chapter tag, title and points
// that appear in step with the narration.
const STAGE_W = 1100;
const PANEL_X = 1180;

const Panel: React.FC<{ i: number; dur: number; lang: Lang; lead: number }> = ({ i, dur, lang, lead }) => {
  const f = useCurrentFrame();
  const sc = content.scenes[i][lang];
  const n = sc.points.length;
  const span = dur - lead - 60;
  const at = (k: number) => lead + 10 + Math.round((span * (k + 0.15)) / Math.max(n, 1));
  const total = content.scenes.length;
  return (
    <div style={{ position: "absolute", left: PANEL_X, top: 0, width: 1920 - PANEL_X, height: 1080, background: `linear-gradient(160deg, #245C3E, ${C.green} 55%, ${C.deep})`, padding: "80px 70px 0 70px", boxSizing: "border-box", display: "flex", flexDirection: "column" }}>
      <Appear f={f} at={2}>
        <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 28, color: C.amber, letterSpacing: lang === "en" ? 2 : 0, textTransform: lang === "en" ? "uppercase" : undefined }}>{sc.tag}</div>
      </Appear>
      <Appear f={f} at={6}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 800, fontSize: sc.title.length > 26 ? 58 : 68, lineHeight: 1.12, color: "#fff", marginTop: 14 }}>{sc.title}</div>
      </Appear>
      <div style={{ marginTop: 50, display: "flex", flexDirection: "column", gap: 30 }}>
        {sc.points.map((p, k) => {
          const active = f >= at(k) && (k === n - 1 || f < at(k + 1));
          return (
            <Appear key={k} f={f} at={at(k)} rise={20}>
              <div style={{ display: "flex", gap: 22, alignItems: "flex-start" }}>
                <div style={{ flex: "0 0 52px", height: 52, borderRadius: 26, background: active ? C.amber : "rgba(255,255,255,0.15)", color: active ? C.ink : "#fff", fontFamily: DISPLAY, fontWeight: 800, fontSize: 30, display: "flex", alignItems: "center", justifyContent: "center" }}>{k + 1}</div>
                <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 34, lineHeight: 1.3, color: active ? "#fff" : "#C9DBCF", paddingTop: 4 }}>{p}</div>
              </div>
            </Appear>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: 70, right: 70, bottom: 56, display: "flex", gap: 8, alignItems: "center" }}>
        {content.scenes.map((_, k) => (
          <div key={k} style={{ flex: 1, height: 8, borderRadius: 4, background: k < i ? C.amber : k === i ? `linear-gradient(90deg, ${C.amber} ${ph(f, 0, dur) * 100}%, rgba(255,255,255,0.2) 0)` : "rgba(255,255,255,0.2)" }} />
        ))}
        <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 22, color: "#C9DBCF", marginLeft: 14 }}>
          {i + 1}/{total}
        </div>
      </div>
    </div>
  );
};

const Stage: React.FC<{ i: number; dur: number; lang: Lang }> = ({ i, dur, lang }) => {
  const f = useCurrentFrame();
  const Scene = SCENES[content.scenes[i].key];
  const fade = Math.min(ph(f, 0, 8), 1 - ph(f, dur - 8, dur));
  return (
    <div style={{ position: "absolute", left: 40, top: 40, width: STAGE_W, height: 1000, opacity: fade }}>
      <Scene f={f} dur={dur} lang={lang} />
    </div>
  );
};

export const WpcManual: React.FC<{ lang: Lang }> = ({ lang }) => {
  const { durs, lead } = MVO[lang];
  let from = 0;
  return (
    <AbsoluteFill style={{ background: C.cream }}>
      {content.scenes.map((_, i) => {
        const start = from;
        from += durs[i];
        return (
          <Sequence key={i} from={start} durationInFrames={durs[i]}>
            <Stage i={i} dur={durs[i]} lang={lang} />
            <Panel i={i} dur={durs[i]} lang={lang} lead={lead} />
            <Sequence from={lead}>
              <Audio src={staticFile(`manual-vo/${lang}/s${i}.m4a`)} />
            </Sequence>
          </Sequence>
        );
      })}
      <Audio src={staticFile("wpc-music.wav")} loop volume={0.06} />
    </AbsoluteFill>
  );
};
