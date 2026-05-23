import { useState, useEffect, useRef } from "react";

const CONTENT_TYPES = [
  { id: "linkedin", label: "LinkedIn summary" },
  { id: "bio", label: "Professional bio" },
  { id: "intro", label: "Self-introduction" },
  { id: "review", label: "Performance review" },
];

const BLOCKERS = {
  SILENCE: {
    label: "Silence",
    short: "Under-claiming & invisible language",
    color: "#4F7FCC",
    bg: "#EDF2FA",
  },
  SIGNAL_CONFUSION: {
    label: "Signal confusion",
    short: "Mixed messages & hedging",
    color: "#D4882A",
    bg: "#FDF5EA",
  },
  INCONSISTENCY: {
    label: "Inconsistency",
    short: "Narrative drift across contexts",
    color: "#C0432B",
    bg: "#FBF0EE",
  },
};

const LOADING_MSGS = [
  "Reading your professional signal…",
  "Identifying credibility blockers…",
  "Flagging invisible language…",
  "Drafting your rewrite…",
  "Building your action plan…",
];

const SAMPLE_TEXTS = {
  linkedin: `I'm a marketing professional with about 8 years of experience. I sort of specialise in B2B content strategy, though I also help with social media and email campaigns when needed. I've worked at a few different companies and I think I've developed a decent understanding of what works. I'm quite passionate about storytelling and hopefully helping businesses connect with their audiences in a more authentic way. I'm currently open to new opportunities and would love to chat if you think there might be a fit.`,
  bio: `Sarah is a consultant who has worked with various organisations on their digital transformation journeys. She has been involved in several projects across different industries and has helped teams navigate change. Sarah holds an MBA and has certifications in project management. She enjoys working collaboratively and tries to bring a practical approach to complex problems. Outside of work she is interested in sustainability and occasionally speaks at events.`,
  intro: `Hi, I'm Jamie. I work in product management — I've been doing it for about six years now. I sort of fell into it from an engineering background which I think gives me a slightly different perspective, though I'm not sure if that's always useful. I mainly focus on enterprise software but I've touched consumer products too. I guess my main strength is probably working across teams, though everyone says that don't they.`,
  review: `This year I was able to contribute to a number of projects. I tried to support the team wherever possible and I think I added some value to the Q3 launch, though that was very much a team effort. I have been working on improving my presentation skills as I know this is an area for development. I hope to take on more responsibility next year if the opportunity arises. I believe I work well with stakeholders but I know there is always room to improve.`,
};

function ScoreRing({ score }) {
  const r = 52;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  const color = score >= 70 ? "#2A9D5C" : score >= 45 ? "#D4882A" : "#C0432B";
  return (
    <svg width="130" height="130" viewBox="0 0 130 130">
      <circle cx="65" cy="65" r={r} fill="none" stroke="#E8ECF3" strokeWidth="10" />
      <circle
        cx="65" cy="65" r={r} fill="none"
        stroke={color} strokeWidth="10"
        strokeDasharray={`${dash} ${circ}`}
        strokeLinecap="round"
        transform="rotate(-90 65 65)"
        style={{ transition: "stroke-dasharray 1s ease" }}
      />
      <text x="65" y="60" textAnchor="middle" fill="#1B2B4B"
        style={{ font: "700 28px 'Cormorant Garamond', serif" }}>{score}</text>
      <text x="65" y="78" textAnchor="middle" fill="#7A8AA0"
        style={{ font: "500 11px 'DM Sans', sans-serif", letterSpacing: "0.05em", textTransform: "uppercase" }}>/ 100</text>
    </svg>
  );
}

export default function App() {
  const [text, setText] = useState("");
  const [type, setType] = useState("linkedin");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [tab, setTab] = useState("analysis");
  const [error, setError] = useState(null);
  const [loadMsg, setLoadMsg] = useState(LOADING_MSGS[0]);
  const [animIn, setAnimIn] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const msgIdx = useRef(0);
  const msgTimer = useRef(null);

  useEffect(() => {
    const link = document.createElement("link");
    link.href = "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=DM+Sans:wght@300;400;500;600&display=swap";
    link.rel = "stylesheet";
    document.head.appendChild(link);
  }, []);

  useEffect(() => {
    if (result) { setTimeout(() => setAnimIn(true), 50); }
    else { setAnimIn(false); }
  }, [result]);

  function startMsgCycle() {
    msgIdx.current = 0;
    setLoadMsg(LOADING_MSGS[0]);
    msgTimer.current = setInterval(() => {
      msgIdx.current = (msgIdx.current + 1) % LOADING_MSGS.length;
      setLoadMsg(LOADING_MSGS[msgIdx.current]);
    }, 1800);
  }

  function stopMsgCycle() {
    clearInterval(msgTimer.current);
  }

  async function analyse() {
    if (!text.trim() || text.trim().length < 40) {
      setError("Please paste at least a few sentences to analyse.");
      return;
    }
    setError(null);
    setResult(null);
    setLoading(true);
    setTab("analysis");
    startMsgCycle();

    const system = `You are the Credibility Current Analyser — a precision coaching tool built on the Credibility Current framework. You identify the exact patterns that make professional language invisible, hedged, or incoherent — and you rewrite them with authority.

The Credibility Current framework identifies three blockers:
1. SILENCE — Under-claiming, deflecting credit, hedging ownership. Language patterns: "I just...", "only...", "sort of", "I think", "hopefully", "I was lucky to", "I helped with", "I tried to", "I feel like", passive constructions hiding agency, waiting to be discovered.
2. SIGNAL_CONFUSION — Misaligned messages, over-qualification, apologetic framing, contradicting your own authority. Patterns: "I might be wrong but...", "Though I'm not sure...", "everyone says that", undercutting strengths immediately after stating them, hedging declarative sentences.
3. INCONSISTENCY — Narrative drift, vague positioning, shifting identity signals, no clear through-line. Patterns: trying to be everything, unclear audience, multiple contradictory identities, no consistent point of view.

Analyse the provided ${type === "linkedin" ? "LinkedIn summary" : type === "bio" ? "professional bio" : type === "intro" ? "self-introduction" : "performance review"} and respond ONLY with valid JSON — no markdown, no backticks, no preamble:

{
  "primary_blocker": "SILENCE"|"SIGNAL_CONFUSION"|"INCONSISTENCY",
  "secondary_blocker": "SILENCE"|"SIGNAL_CONFUSION"|"INCONSISTENCY"|null,
  "credibility_score": <integer 0-100>,
  "score_rationale": "<one sentence>",
  "blocker_description": "<2-3 sentences on how this blocker shows up specifically in their text>",
  "language_flags": [
    { "phrase": "<exact phrase from their text>", "issue": "<why this leaks credibility>", "fix": "<stronger alternative wording>" }
  ],
  "invisible_patterns": ["<what is absent that should be present — 3-4 items>"],
  "strengths": ["<genuine strength to preserve — 2 items>"],
  "rewrite": "<full rewritten version, same length, same authentic voice, dramatically stronger signal>",
  "three_actions": ["<specific action 1>", "<specific action 2>", "<specific action 3>"]
}

Be precise and direct. The language_flags must quote exact phrases from the input text. The rewrite must be substantively different — not just cosmetically adjusted. Score honestly: most uncoached professional text scores 30-60.`;

    try {
      const resp = await fetch("/api/analyse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 2000,
          system,
          messages: [{ role: "user", content: text.trim() }],
        }),
      });
      const data = await resp.json();
      const raw = data.content?.[0]?.text || "";
      const clean = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      setResult(parsed);
    } catch (e) {
      setError("Something went wrong with the analysis. Please try again.");
    } finally {
      stopMsgCycle();
      setLoading(false);
    }
  }

  const blocker = result ? BLOCKERS[result.primary_blocker] : null;

  function generatePDF() {
    if (!result) return;
    setPdfLoading(true);
    try {
      const e = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
      const sc = result.credibility_score;
      const scoreColor = sc>=70?"#2A9D5C":sc>=45?"#D4882A":"#C0432B";
      const bColor = result.primary_blocker==="SILENCE"?"#4F7FCC":result.primary_blocker==="SIGNAL_CONFUSION"?"#D4882A":"#C0432B";
      const bBg    = result.primary_blocker==="SILENCE"?"#EDF2FA":result.primary_blocker==="SIGNAL_CONFUSION"?"#FDF5EA":"#FBF0EE";
      const bLabel = BLOCKERS[result.primary_blocker]?.label||result.primary_blocker;
      const typeLbl= CONTENT_TYPES.find(c=>c.id===type)?.label||type;
      const date   = new Date().toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"});
      const secBadge= result.secondary_blocker&&BLOCKERS[result.secondary_blocker]
        ?`<span style="font-size:8pt;color:#7A8AA0;background:#F4F6FA;border-radius:4px;padding:2px 7px;margin-left:6px">+ ${e(BLOCKERS[result.secondary_blocker].label)} (secondary)</span>`:"";
      const flagsH=(result.language_flags||[]).map(f=>`
        <div style="border:.5px solid #E8DFDA;border-radius:6px;margin-bottom:7px;overflow:hidden;page-break-inside:avoid">
          <div style="background:#FBF0EE;padding:6px 10px;border-bottom:.5px solid #E8DFDA;font-size:9pt;font-weight:700;color:#C0432B;font-family:monospace">&ldquo;${e(f.phrase)}&rdquo;</div>
          <div style="padding:8px 10px;display:flex;gap:14px">
            <div style="flex:1"><div style="font-size:6.5pt;font-weight:700;text-transform:uppercase;letter-spacing:.07em;color:#C0432B;margin-bottom:3px">Issue</div><div style="font-size:8.5pt;color:#3A4A5C;line-height:1.5">${e(f.issue)}</div></div>
            <div style="flex:1"><div style="font-size:6.5pt;font-weight:700;text-transform:uppercase;letter-spacing:.07em;color:#2A7D4F;margin-bottom:3px">Stronger alternative</div><div style="font-size:8.5pt;color:#3A4A5C;line-height:1.5;font-style:italic">${e(f.fix)}</div></div>
          </div>
        </div>`).join("");
      const patsH=(result.invisible_patterns||[]).map(p=>`
        <div style="display:flex;gap:8px;margin-bottom:5px;font-size:9pt;color:#3A4A5C;line-height:1.5;align-items:flex-start">
          <span style="width:6px;height:6px;border-radius:50%;background:#8BA0BC;flex-shrink:0;margin-top:5px;display:inline-block"></span><span>${e(p)}</span>
        </div>`).join("");
      const strsH=(result.strengths||[]).map(s=>`
        <div style="background:#EDF7F2;border-radius:5px;padding:8px 12px;margin-bottom:6px;display:flex;gap:8px;font-size:9pt;color:#3A4A5C;line-height:1.5;page-break-inside:avoid;align-items:flex-start">
          <span style="color:#2A9D5C;font-weight:700;font-size:11pt;line-height:1.2">&#10003;</span><span>${e(s)}</span>
        </div>`).join("");
      const actsH=(result.three_actions||[]).map((a,i)=>`
        <div style="display:flex;gap:12px;align-items:flex-start;padding:10px 12px;border-radius:6px;margin-bottom:7px;background:${i===0?"#FBF0EE":"#F4F6FA"};page-break-inside:avoid">
          <div style="width:24px;height:24px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:9pt;font-weight:700;flex-shrink:0;background:${i===0?"#E05A2B":"#D8DFEA"};color:${i===0?"#fff":"#7A8AA0"}">${i+1}</div>
          <div style="font-size:9pt;color:#3A4A5C;line-height:1.55;padding-top:3px">${e(a)}</div>
        </div>`).join("");

      const html=`<!DOCTYPE html><html><head><meta charset="UTF-8">
<title>Credibility Current Analysis</title>
<script>window.addEventListener('load',function(){setTimeout(function(){window.print()},400)});<\/script>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:Arial,Helvetica,sans-serif;font-size:9.5pt;color:#1B2B4B;-webkit-print-color-adjust:exact;print-color-adjust:exact;padding:0}
@page{margin:14mm 16mm;size:A4}
@media print{body{padding:0}}
.lbl{font-size:7.5pt;font-weight:700;color:#E05A2B;text-transform:uppercase;letter-spacing:.08em;margin-bottom:8px}
.sec{margin-bottom:16px}
</style></head><body>
<div style="background:#1B2B4B;padding:14px 16px;display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
  <div style="display:flex;align-items:center;gap:8px">
    <div style="width:3px;height:22px;background:#E05A2B;border-radius:2px"></div>
    <div><div style="font-size:15pt;font-weight:700;color:#fff">Credibility Current</div><div style="font-size:8pt;color:#8BA0BC;margin-top:2px">Analysis Report</div></div>
  </div>
  <div style="font-size:8pt;color:#8BA0BC;text-align:right;line-height:1.6">${e(typeLbl)}<br>${e(date)}</div>
</div>
<div style="display:flex;gap:12px;margin-bottom:12px">
  <div style="width:110px;flex-shrink:0;background:#F4F6FA;border-radius:8px;padding:14px 10px;text-align:center">
    <div style="font-size:34pt;font-weight:700;color:${scoreColor};line-height:1">${sc}</div>
    <div style="font-size:6.5pt;font-weight:700;color:#7A8AA0;text-transform:uppercase;letter-spacing:.06em;margin-top:5px">Credibility score / 100</div>
  </div>
  <div style="flex:1;background:${bBg};border-radius:8px;padding:14px 16px">
    <div style="font-size:7pt;font-weight:700;color:#7A8AA0;text-transform:uppercase;letter-spacing:.06em;margin-bottom:5px">Primary blocker</div>
    <div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:7px">
      <div style="display:inline-flex;align-items:center;gap:6px;background:#fff;border:1.5px solid ${bColor};border-radius:5px;padding:4px 10px">
        <div style="width:8px;height:8px;border-radius:50%;background:${bColor};flex-shrink:0"></div>
        <div style="font-size:11pt;font-weight:700;color:${bColor}">${e(bLabel)}</div>
      </div>${secBadge}
    </div>
    <div style="font-size:9pt;color:#3A4A5C;line-height:1.55">${e(result.blocker_description)}</div>
  </div>
</div>
<div style="font-size:8.5pt;color:#7A8AA0;font-style:italic;margin-bottom:12px;padding-bottom:12px;border-bottom:.5px solid #D8DFEA">${e(result.score_rationale)}</div>
<div class="sec"><div class="lbl">Credibility leaks &mdash; exact phrases</div>${flagsH}</div>
<div class="sec"><div class="lbl">What&rsquo;s missing &mdash; invisible patterns</div>
  <div style="background:#F4F6FA;border-radius:6px;padding:10px 12px">${patsH}</div>
</div>
<div class="sec"><div class="lbl">What to keep &mdash; genuine strengths</div>${strsH}</div>
<div style="page-break-before:always;padding-top:4px">
  <div class="sec"><div class="lbl">Rewritten &mdash; credibility optimised</div>
    <div style="border-left:3px solid #E05A2B;background:#F8F9FC;padding:14px 16px;font-size:9.5pt;line-height:1.75;color:#1B2B4B;border-radius:0 6px 6px 0;margin-bottom:16px">${e(result.rewrite)}</div>
  </div>
  <div class="sec"><div class="lbl">Your next three moves</div>${actsH}</div>
  <div style="background:#1B2B4B;padding:12px 16px;margin-top:20px;border-radius:6px;display:flex;justify-content:space-between;align-items:center">
    <div><div style="font-size:10pt;font-weight:700;color:#fff;margin-bottom:3px">Credibility Current</div><div style="font-size:8pt;color:#8BA0BC">Ready to close the gap for good? Join the programme.</div></div>
    <div style="font-size:8.5pt;font-weight:700;color:#E05A2B">credibilitycurrent.com</div>
  </div>
</div>
</body></html>`;

      const blob = new Blob([html], {type:"text/html;charset=utf-8"});
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href = url; a.download = "credibility-current-analysis.html";
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(()=>URL.revokeObjectURL(url), 2000);
    } catch(err) {
      console.error(err);
    } finally {
      setPdfLoading(false);
    }
  }


  return (
    <div style={{
      fontFamily: "'DM Sans', sans-serif",
      background: "#F4F6FA",
      minHeight: "100vh",
      paddingBottom: 48,
    }}>
      {/* Header */}
      <div style={{
        background: "#1B2B4B",
        padding: "24px 32px 20px",
        display: "flex", alignItems: "flex-end", justifyContent: "space-between",
        flexWrap: "wrap", gap: 8,
      }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
            <div style={{
              width: 8, height: 28, background: "#E05A2B", borderRadius: 2,
            }} />
            <span style={{
              fontFamily: "'Cormorant Garamond', serif",
              fontSize: 22, fontWeight: 700, color: "#fff", letterSpacing: "0.01em",
            }}>Credibility Current</span>
          </div>
          <p style={{ color: "#8BA0BC", fontSize: 13, margin: 0, paddingLeft: 18 }}>
            Paste your professional text. Get a credibility gap analysis and a stronger rewrite.
          </p>
        </div>
        <div style={{
          background: "rgba(224,90,43,0.15)", border: "1px solid rgba(224,90,43,0.3)",
          borderRadius: 6, padding: "4px 12px",
          fontSize: 11, fontWeight: 600, color: "#E8906A", letterSpacing: "0.08em", textTransform: "uppercase",
        }}>Analyser</div>
      </div>

      <div style={{ maxWidth: 860, margin: "0 auto", padding: "28px 20px 0" }}>

        {/* Input card */}
        <div style={{
          background: "#fff", borderRadius: 12, border: "0.5px solid #D8DFEA",
          padding: "24px 28px", marginBottom: 20,
        }}>
          {/* Type selector */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: "#7A8AA0", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 8 }}>
              What are you sharing?
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {CONTENT_TYPES.map(ct => (
                <button key={ct.id} onClick={() => { setType(ct.id); setResult(null); }}
                  style={{
                    padding: "6px 14px", borderRadius: 20, fontSize: 13, fontWeight: 500, cursor: "pointer",
                    border: type === ct.id ? "1.5px solid #E05A2B" : "1px solid #D8DFEA",
                    background: type === ct.id ? "#FBF0EE" : "#F8F9FC",
                    color: type === ct.id ? "#E05A2B" : "#5A6A7A",
                    transition: "all 0.15s",
                  }}>{ct.label}</button>
              ))}
            </div>
          </div>

          {/* Textarea */}
          <textarea
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder={`Paste your ${CONTENT_TYPES.find(c=>c.id===type)?.label.toLowerCase()} here…`}
            style={{
              width: "100%", minHeight: 160, padding: "14px 16px",
              border: "1px solid #D8DFEA", borderRadius: 8, resize: "vertical",
              fontSize: 14, lineHeight: 1.7, color: "#1B2B4B",
              fontFamily: "'DM Sans', sans-serif", background: "#F8F9FC",
              outline: "none", boxSizing: "border-box",
            }}
          />

          {/* Sample text link + word count */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
            <button onClick={() => { setText(SAMPLE_TEXTS[type]); setResult(null); }}
              style={{
                background: "none", border: "none", color: "#8BA0BC", fontSize: 12,
                cursor: "pointer", padding: 0, textDecoration: "underline", textUnderlineOffset: 2,
              }}>
              Load a sample {CONTENT_TYPES.find(c=>c.id===type)?.label.toLowerCase()}
            </button>
            <span style={{ fontSize: 12, color: "#A0B0C0" }}>
              {text.trim().split(/\s+/).filter(Boolean).length} words
            </span>
          </div>

          {error && (
            <div style={{
              marginTop: 12, padding: "10px 14px", background: "#FBF0EE",
              border: "1px solid #F0B9A8", borderRadius: 6, color: "#C0432B", fontSize: 13,
            }}>{error}</div>
          )}

          <button onClick={analyse} disabled={loading || !text.trim()}
            style={{
              marginTop: 16, width: "100%", padding: "13px 0",
              background: loading ? "#C4896E" : "#E05A2B",
              color: "#fff", border: "none", borderRadius: 8,
              fontSize: 15, fontWeight: 600, cursor: loading ? "not-allowed" : "pointer",
              letterSpacing: "0.01em", transition: "background 0.2s",
            }}>
            {loading ? loadMsg : "Analyse my credibility signal →"}
          </button>
        </div>

        {/* Loading indicator */}
        {loading && (
          <div style={{ textAlign: "center", padding: "20px 0" }}>
            <div style={{ display: "flex", justifyContent: "center", gap: 6, marginBottom: 8 }}>
              {[0,1,2].map(i => (
                <div key={i} style={{
                  width: 8, height: 8, borderRadius: "50%", background: "#E05A2B",
                  animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite`,
                }} />
              ))}
            </div>
            <style>{`@keyframes pulse { 0%,100%{opacity:0.3;transform:scale(0.8)} 50%{opacity:1;transform:scale(1)} }`}</style>
          </div>
        )}

        {/* Results */}
        {result && (
          <div style={{
            opacity: animIn ? 1 : 0,
            transform: animIn ? "translateY(0)" : "translateY(12px)",
            transition: "opacity 0.5s ease, transform 0.5s ease",
          }}>
            {/* Score + blocker row */}
            <div style={{
              display: "grid", gridTemplateColumns: "140px 1fr", gap: 16, marginBottom: 16,
            }}>
              {/* Score card */}
              <div style={{
                background: "#fff", borderRadius: 12, border: "0.5px solid #D8DFEA",
                padding: "20px 16px", display: "flex", flexDirection: "column",
                alignItems: "center", justifyContent: "center",
              }}>
                <ScoreRing score={result.credibility_score} />
                <div style={{ fontSize: 11, fontWeight: 600, color: "#7A8AA0", letterSpacing: "0.07em", textTransform: "uppercase", textAlign: "center", marginTop: 6 }}>
                  Credibility score
                </div>
              </div>

              {/* Blocker + summary */}
              <div style={{ background: "#fff", borderRadius: 12, border: "0.5px solid #D8DFEA", padding: "20px 24px" }}>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 11, fontWeight: 600, color: "#7A8AA0", letterSpacing: "0.07em", textTransform: "uppercase", marginBottom: 8 }}>
                    Primary blocker
                  </div>
                  <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                    <div style={{
                      display: "inline-flex", alignItems: "center", gap: 6,
                      background: blocker.bg, border: `1.5px solid ${blocker.color}`,
                      borderRadius: 6, padding: "5px 12px",
                    }}>
                      <div style={{ width: 8, height: 8, borderRadius: "50%", background: blocker.color }} />
                      <span style={{ fontSize: 14, fontWeight: 600, color: blocker.color }}>{blocker.label}</span>
                    </div>
                    {result.secondary_blocker && BLOCKERS[result.secondary_blocker] && (
                      <div style={{
                        fontSize: 12, color: "#7A8AA0",
                        background: "#F4F6FA", borderRadius: 4, padding: "3px 8px",
                      }}>
                        + {BLOCKERS[result.secondary_blocker].label} (secondary)
                      </div>
                    )}
                  </div>
                </div>
                <p style={{ fontSize: 13, lineHeight: 1.7, color: "#3A4A5C", margin: "0 0 10px" }}>
                  {result.blocker_description}
                </p>
                <div style={{
                  fontSize: 12, color: "#7A8AA0", fontStyle: "italic",
                  borderTop: "0.5px solid #E8ECF3", paddingTop: 10,
                }}>
                  {result.score_rationale}
                </div>
              </div>
            </div>

            {/* Tab bar */}
            <div style={{
              background: "#fff", borderRadius: "12px 12px 0 0",
              border: "0.5px solid #D8DFEA", borderBottom: "none",
              display: "flex", alignItems: "center", justifyContent: "space-between",
            }}>
              <div style={{ display: "flex" }}>
                {[["analysis", "Gap analysis"], ["rewrite", "Rewritten version"]].map(([id, label]) => (
                  <button key={id} onClick={() => setTab(id)}
                    style={{
                      padding: "13px 22px", fontSize: 13, fontWeight: 600, cursor: "pointer",
                      border: "none", background: "none",
                      color: tab === id ? "#1B2B4B" : "#7A8AA0",
                      borderBottom: tab === id ? "2px solid #E05A2B" : "2px solid transparent",
                      transition: "all 0.15s",
                    }}>{label}</button>
                ))}
              </div>
              <button
                onClick={generatePDF}
                disabled={pdfLoading}
                title="Downloads a PDF-ready report file"
                style={{
                  display: "flex", alignItems: "center", gap: 6,
                  margin: "0 12px",
                  padding: "7px 14px", borderRadius: 7,
                  background: pdfLoading ? "#F4F6FA" : "#1B2B4B",
                  border: "none", cursor: pdfLoading ? "not-allowed" : "pointer",
                  fontSize: 12, fontWeight: 600,
                  color: pdfLoading ? "#A0B0C0" : "#fff",
                  transition: "background 0.2s",
                  whiteSpace: "nowrap",
                }}
              >
                {pdfLoading ? (
                  <>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
                    </svg>
                    Generating…
                  </>
                ) : (
                  <>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
                    </svg>
                    Export report
                  </>
                )}
              </button>
            </div>

            {/* Tab content */}
            <div style={{
              background: "#fff", borderRadius: "0 0 12px 12px",
              border: "0.5px solid #D8DFEA", borderTop: "none",
              padding: "24px 28px",
            }}>

              {tab === "analysis" && (
                <div>
                  {/* Language flags */}
                  <div style={{ marginBottom: 24 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: "#7A8AA0", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 12 }}>
                      Credibility leaks — exact phrases
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      {result.language_flags?.map((flag, i) => (
                        <div key={i} style={{
                          border: "0.5px solid #E8DFDA", borderRadius: 8,
                          overflow: "hidden",
                        }}>
                          <div style={{ background: "#FBF0EE", padding: "8px 14px", borderBottom: "0.5px solid #E8DFDA" }}>
                            <span style={{ fontSize: 13, fontWeight: 600, color: "#C0432B", fontFamily: "monospace" }}>
                              "{flag.phrase}"
                            </span>
                          </div>
                          <div style={{ padding: "10px 14px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                            <div>
                              <div style={{ fontSize: 10, fontWeight: 600, color: "#C0432B", letterSpacing: "0.07em", textTransform: "uppercase", marginBottom: 4 }}>Issue</div>
                              <div style={{ fontSize: 13, color: "#3A4A5C", lineHeight: 1.5 }}>{flag.issue}</div>
                            </div>
                            <div>
                              <div style={{ fontSize: 10, fontWeight: 600, color: "#2A7D4F", letterSpacing: "0.07em", textTransform: "uppercase", marginBottom: 4 }}>Stronger alternative</div>
                              <div style={{ fontSize: 13, color: "#3A4A5C", lineHeight: 1.5, fontStyle: "italic" }}>{flag.fix}</div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Invisible patterns */}
                  <div style={{ marginBottom: 24 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: "#7A8AA0", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 10 }}>
                      What's missing — invisible patterns
                    </div>
                    <div style={{
                      background: "#F4F6FA", borderRadius: 8, padding: "16px 18px",
                      display: "flex", flexDirection: "column", gap: 8,
                    }}>
                      {result.invisible_patterns?.map((p, i) => (
                        <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                          <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#8BA0BC", marginTop: 6, flexShrink: 0 }} />
                          <span style={{ fontSize: 13, color: "#3A4A5C", lineHeight: 1.6 }}>{p}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Strengths */}
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: "#7A8AA0", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 10 }}>
                      What to keep — genuine strengths
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {result.strengths?.map((s, i) => (
                        <div key={i} style={{
                          display: "flex", gap: 10, alignItems: "flex-start",
                          background: "#EDF7F2", borderRadius: 6, padding: "10px 14px",
                        }}>
                          <span style={{ fontSize: 16, color: "#2A9D5C" }}>✓</span>
                          <span style={{ fontSize: 13, color: "#3A4A5C", lineHeight: 1.6 }}>{s}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {tab === "rewrite" && (
                <div>
                  {/* Rewritten text */}
                  <div style={{ marginBottom: 28 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                      <div style={{ fontSize: 12, fontWeight: 600, color: "#7A8AA0", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                        Rewritten — credibility optimised
                      </div>
                      <button
                        onClick={() => navigator.clipboard?.writeText(result.rewrite)}
                        style={{
                          fontSize: 12, color: "#7A8AA0", background: "#F4F6FA",
                          border: "1px solid #D8DFEA", borderRadius: 5, padding: "4px 10px",
                          cursor: "pointer",
                        }}>Copy</button>
                    </div>
                    <div style={{
                      background: "#F8F9FC", border: "1px solid #D8DFEA", borderRadius: 8,
                      padding: "18px 20px", fontSize: 14, lineHeight: 1.8, color: "#1B2B4B",
                      borderLeft: "3px solid #E05A2B",
                    }}>
                      {result.rewrite}
                    </div>
                  </div>

                  {/* Three actions */}
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: "#7A8AA0", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 12 }}>
                      Your next three moves
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      {result.three_actions?.map((action, i) => (
                        <div key={i} style={{
                          display: "flex", gap: 14, alignItems: "flex-start",
                          background: i === 0 ? "#FBF0EE" : "#F4F6FA",
                          border: `0.5px solid ${i === 0 ? "#E8B09A" : "#D8DFEA"}`,
                          borderRadius: 8, padding: "13px 16px",
                        }}>
                          <div style={{
                            width: 26, height: 26, borderRadius: "50%", flexShrink: 0,
                            background: i === 0 ? "#E05A2B" : "#D8DFEA",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            fontSize: 13, fontWeight: 700,
                            color: i === 0 ? "#fff" : "#7A8AA0",
                          }}>{i + 1}</div>
                          <span style={{ fontSize: 13, color: "#3A4A5C", lineHeight: 1.6 }}>{action}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* CTA */}
                  <div style={{
                    marginTop: 24, padding: "16px 20px", background: "#1B2B4B",
                    borderRadius: 10, display: "flex", justifyContent: "space-between",
                    alignItems: "center", flexWrap: "wrap", gap: 12,
                  }}>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 600, color: "#fff", marginBottom: 3 }}>
                        Ready to close the gap for good?
                      </div>
                      <div style={{ fontSize: 12, color: "#8BA0BC" }}>
                        Join the Credibility Current programme — 12 weeks to a permanently stronger signal.
                      </div>
                    </div>
                    <button style={{
                      background: "#E05A2B", color: "#fff", border: "none",
                      borderRadius: 7, padding: "10px 20px", fontSize: 13, fontWeight: 600,
                      cursor: "pointer", whiteSpace: "nowrap",
                    }}>
                      Learn more →
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
