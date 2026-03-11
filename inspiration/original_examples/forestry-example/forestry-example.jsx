import { useState, useEffect, useRef, useCallback } from "react";

const TOTAL_STEPS = 9;

// Color palette - forest/earth tones with government blue accent
const C = {
  bg: "#1a1f16",
  bgLight: "#232a1d",
  bgCard: "#2a3323",
  bgCardHover: "#323d2a",
  green: "#7db856",
  greenDark: "#5a8a3a",
  greenLight: "#a8d47e",
  gold: "#d4a843",
  goldLight: "#e8c76a",
  blue: "#4a8fb8",
  blueLight: "#6bb0d6",
  red: "#c45c4a",
  redLight: "#e07a68",
  text: "#e8e4d8",
  textDim: "#a8a490",
  textMuted: "#7a7768",
  bark: "#8b6f4e",
  barkLight: "#a8875e",
};

const fonts = `
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=Source+Sans+3:wght@300;400;600;700&display=swap');
`;

// ─── Reusable Components ───

function ProgressBar({ step }) {
  return (
    <div style={{ display: "flex", gap: 4, padding: "16px 0" }}>
      {Array.from({ length: TOTAL_STEPS }, (_, i) => (
        <div
          key={i}
          style={{
            flex: 1,
            height: 4,
            borderRadius: 2,
            background: i < step ? C.green : i === step ? C.gold : C.bgCard,
            transition: "background 0.5s ease",
          }}
        />
      ))}
    </div>
  );
}

function StepLabel({ step }) {
  return (
    <div style={{ color: C.textMuted, fontFamily: "'Source Sans 3'", fontSize: 13, letterSpacing: 1, textTransform: "uppercase", marginBottom: 8 }}>
      Step {step + 1} of {TOTAL_STEPS}
    </div>
  );
}

function Title({ children }) {
  return (
    <h2 style={{
      fontFamily: "'Playfair Display', serif",
      fontSize: "clamp(22px, 4vw, 30px)",
      color: C.text,
      margin: "0 0 8px 0",
      fontWeight: 700,
      lineHeight: 1.25,
    }}>
      {children}
    </h2>
  );
}

function Subtitle({ children }) {
  return (
    <p style={{
      fontFamily: "'Source Sans 3', sans-serif",
      fontSize: 16,
      color: C.textDim,
      margin: "0 0 24px 0",
      lineHeight: 1.55,
      fontWeight: 300,
    }}>
      {children}
    </p>
  );
}

function Body({ children, style }) {
  return (
    <p style={{
      fontFamily: "'Source Sans 3', sans-serif",
      fontSize: 15,
      color: C.textDim,
      margin: "0 0 16px 0",
      lineHeight: 1.6,
      fontWeight: 300,
      ...style,
    }}>
      {children}
    </p>
  );
}

function Highlight({ children, color = C.green }) {
  return <span style={{ color, fontWeight: 600 }}>{children}</span>;
}

function ChoiceButton({ text, selected, correct, revealed, onClick, feedback }) {
  let bg = C.bgCard;
  let border = "2px solid transparent";
  if (selected && !revealed) {
    bg = C.bgCardHover;
    border = `2px solid ${C.gold}`;
  }
  if (revealed && correct) {
    bg = "#2a3d22";
    border = `2px solid ${C.green}`;
  }
  if (revealed && selected && !correct) {
    bg = "#3d2222";
    border = `2px solid ${C.red}`;
  }

  return (
    <div style={{ marginBottom: 8 }}>
      <button
        onClick={onClick}
        disabled={revealed}
        style={{
          width: "100%",
          textAlign: "left",
          padding: "14px 18px",
          background: bg,
          border,
          borderRadius: 8,
          color: C.text,
          fontFamily: "'Source Sans 3', sans-serif",
          fontSize: 15,
          cursor: revealed ? "default" : "pointer",
          transition: "all 0.2s ease",
          lineHeight: 1.45,
        }}
      >
        {text}
      </button>
      {revealed && selected && !correct && feedback && (
        <div style={{
          padding: "10px 18px",
          color: C.redLight,
          fontFamily: "'Source Sans 3'",
          fontSize: 14,
          lineHeight: 1.5,
          fontStyle: "italic",
        }}>
          {feedback}
        </div>
      )}
      {revealed && correct && (
        <div style={{
          padding: "10px 18px",
          color: C.greenLight,
          fontFamily: "'Source Sans 3'",
          fontSize: 14,
          lineHeight: 1.5,
        }}>
          {feedback}
        </div>
      )}
    </div>
  );
}

function NextButton({ onClick, disabled, label = "Continue" }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        marginTop: 16,
        padding: "12px 32px",
        background: disabled ? C.bgCard : C.green,
        color: disabled ? C.textMuted : "#1a1f16",
        border: "none",
        borderRadius: 8,
        fontFamily: "'Source Sans 3', sans-serif",
        fontSize: 15,
        fontWeight: 600,
        cursor: disabled ? "default" : "pointer",
        transition: "all 0.3s ease",
        opacity: disabled ? 0.5 : 1,
      }}
    >
      {label} →
    </button>
  );
}

function InfoBox({ children, icon = "💡" }) {
  return (
    <div style={{
      background: "rgba(125,184,86,0.08)",
      border: `1px solid rgba(125,184,86,0.2)`,
      borderRadius: 10,
      padding: "16px 18px",
      marginBottom: 20,
    }}>
      <div style={{ fontFamily: "'Source Sans 3'", fontSize: 15, color: C.text, lineHeight: 1.6 }}>
        {icon} {children}
      </div>
    </div>
  );
}

// ─── STEP 0: The Opening Question ───

function Step0({ onNext }) {
  const [selected, setSelected] = useState(null);
  const [revealed, setRevealed] = useState(false);

  const check = () => {
    if (selected !== null) setRevealed(true);
  };

  const choices = [
    { text: "The forestry companies that harvest it", correct: false, feedback: "A reasonable guess — companies do manage and harvest it. But they don't own it. They operate under agreements that grant them specific rights on someone else's land." },
    { text: "The federal government of Canada", correct: false, feedback: "Close! In Canada, Crown land is publicly owned. But in BC, it's the provincial Crown — meaning the BC government — that controls forest lands, not Ottawa." },
    { text: "The provincial government (the Crown), on behalf of the public", correct: true, feedback: "Exactly right. About 95% of BC's forest land is Crown land — owned by the provincial government on behalf of the people of BC. This one fact is the foundation everything else is built on." },
    { text: "Nobody — it's an open commons", correct: false, feedback: "This is actually the scenario the entire tenure system was designed to prevent. Without clear ownership and management rules, you get the 'tragedy of the commons' — everyone races to cut as much as possible." },
  ];

  return (
    <div>
      <StepLabel step={0} />
      <Title>Who owns BC's forests?</Title>
      <Subtitle>
        Before we get into how forestry companies operate, we need to establish something fundamental.
        British Columbia has about 57 million hectares of forest — roughly the size of France. Who owns it?
      </Subtitle>
      {choices.map((c, i) => (
        <ChoiceButton
          key={i}
          text={c.text}
          selected={selected === i}
          correct={c.correct}
          revealed={revealed}
          onClick={() => { if (!revealed) setSelected(i); }}
          feedback={c.feedback}
        />
      ))}
      {!revealed && (
        <NextButton onClick={check} disabled={selected === null} label="Check answer" />
      )}
      {revealed && <NextButton onClick={onNext} />}
    </div>
  );
}

// ─── STEP 1: What is a Tenure? ───

function Step1({ onNext }) {
  const [phase, setPhase] = useState(0);
  const [draggedItem, setDraggedItem] = useState(null);
  const [matches, setMatches] = useState({});
  const [allCorrect, setAllCorrect] = useState(false);

  const terms = [
    { id: "tenure", label: "Tenure" },
    { id: "forest_act", label: "Forest Act" },
    { id: "stumpage", label: "Stumpage" },
  ];

  const defs = [
    { id: "tenure", text: "The way in which rights to use Crown land are held — not a right itself, but the form of the agreement that grants rights" },
    { id: "forest_act", text: "The key provincial law that defines the types of agreements and the rules for harvesting Crown timber" },
    { id: "stumpage", text: "The fee companies pay the government for the right to harvest trees — essentially a per-unit royalty on timber" },
  ];

  const shuffledDefs = useRef([...defs].sort(() => Math.random() - 0.5));

  const handleDrop = (defId) => {
    if (draggedItem) {
      const newMatches = { ...matches, [draggedItem]: defId };
      setMatches(newMatches);
      setDraggedItem(null);
      if (Object.keys(newMatches).length === 3) {
        const correct = terms.every(t => newMatches[t.id] === t.id);
        if (correct) setAllCorrect(true);
      }
    }
  };

  if (phase === 0) {
    return (
      <div>
        <StepLabel step={1} />
        <Title>The Crown's problem</Title>
        <Subtitle>
          So the public owns 95% of the forest. But the public can't exactly go out and run a logging operation.
          The province needs the forest harvested — it generates billions in economic activity and tens of thousands of jobs. But it also needs the forest protected for future generations.
        </Subtitle>
        <Body>
          The solution? <Highlight>Don't sell the land.</Highlight> Instead, create <Highlight>agreements</Highlight> that let private companies harvest timber under strict conditions — while the Crown keeps ownership and ultimate control.
        </Body>
        <Body>
          These agreements are called <Highlight color={C.gold}>tenures</Highlight>. A tenure isn't a right to the land. It's a specific, legally binding contract that says: "You may harvest this much timber, from this area, over this time period, if you follow these rules and pay these fees."
        </Body>
        <InfoBox>
          Think of it like renting an apartment. You get specific rights (to live there), under specific conditions (pay rent, don't damage the walls), for a specific time period. You never own the building.
        </InfoBox>
        <NextButton onClick={() => setPhase(1)} label="Now let's check your understanding" />
      </div>
    );
  }

  return (
    <div>
      <StepLabel step={1} />
      <Title>Match the terms</Title>
      <Subtitle>Drag each term to its definition. These three concepts are the building blocks of everything that follows.</Subtitle>

      <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 24 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
          {terms.filter(t => !Object.keys(matches).includes(t.id)).map(t => (
            <button
              key={t.id}
              draggable
              onDragStart={() => setDraggedItem(t.id)}
              onClick={() => setDraggedItem(draggedItem === t.id ? null : t.id)}
              style={{
                padding: "8px 16px",
                background: draggedItem === t.id ? C.gold : C.bgCard,
                color: draggedItem === t.id ? C.bg : C.text,
                border: `1px solid ${draggedItem === t.id ? C.gold : C.textMuted}`,
                borderRadius: 6,
                fontFamily: "'Source Sans 3'",
                fontSize: 14,
                fontWeight: 600,
                cursor: "grab",
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {shuffledDefs.current.map((d) => {
          const matchedTerm = Object.entries(matches).find(([_, v]) => v === d.id)?.[0];
          const isCorrect = matchedTerm === d.id;
          const isWrong = matchedTerm && !isCorrect;

          return (
            <div
              key={d.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(d.id)}
              onClick={() => { if (draggedItem) handleDrop(d.id); }}
              style={{
                padding: "14px 16px",
                background: isCorrect ? "rgba(125,184,86,0.1)" : isWrong ? "rgba(196,92,74,0.1)" : C.bgCard,
                border: `1px dashed ${isCorrect ? C.green : isWrong ? C.red : C.textMuted}`,
                borderRadius: 8,
                cursor: draggedItem ? "pointer" : "default",
                minHeight: 60,
              }}
            >
              {matchedTerm && (
                <div style={{
                  display: "inline-block",
                  padding: "2px 10px",
                  background: isCorrect ? C.green : C.red,
                  color: C.bg,
                  borderRadius: 4,
                  fontSize: 13,
                  fontWeight: 600,
                  fontFamily: "'Source Sans 3'",
                  marginBottom: 6,
                }}>
                  {terms.find(t => t.id === matchedTerm)?.label} {isCorrect ? "✓" : "✗"}
                </div>
              )}
              <div style={{ color: C.textDim, fontFamily: "'Source Sans 3'", fontSize: 14, lineHeight: 1.5 }}>
                {d.text}
              </div>
            </div>
          );
        })}
      </div>

      {Object.keys(matches).length === 3 && !allCorrect && (
        <div style={{ marginBottom: 12 }}>
          <Body style={{ color: C.redLight }}>Not quite — try again. Click a term above, then click the definition it belongs to.</Body>
          <button
            onClick={() => { setMatches({}); setDraggedItem(null); }}
            style={{
              padding: "8px 20px",
              background: "transparent",
              border: `1px solid ${C.textMuted}`,
              color: C.textDim,
              borderRadius: 6,
              fontFamily: "'Source Sans 3'",
              cursor: "pointer",
              fontSize: 14,
            }}
          >
            Reset
          </button>
        </div>
      )}

      {allCorrect && (
        <>
          <InfoBox icon="✓">
            Perfect. The <strong>Forest Act</strong> defines the rules. <strong>Tenure</strong> is the form those agreements take. <strong>Stumpage</strong> is the price of admission. These three things structure the entire relationship between government and industry.
          </InfoBox>
          <NextButton onClick={onNext} />
        </>
      )}
    </div>
  );
}

// ─── STEP 2: The Two Kinds of Tenure ───

function Step2({ onNext }) {
  const [activeTab, setActiveTab] = useState(null);
  const [answered, setAnswered] = useState(false);
  const [selected, setSelected] = useState(null);
  const [revealed, setRevealed] = useState(false);

  return (
    <div>
      <StepLabel step={2} />
      <Title>Two ways to carve up a forest</Title>
      <Subtitle>
        The Crown needs to divide harvesting rights among many companies. There are two fundamentally different approaches. Tap each to explore.
      </Subtitle>

      <div style={{ display: "flex", gap: 12, marginBottom: 20 }}>
        {[
          { id: "area", label: "Area-Based", icon: "🗺️", color: C.blue },
          { id: "volume", label: "Volume-Based", icon: "📦", color: C.gold },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              flex: 1,
              padding: "16px",
              background: activeTab === tab.id ? `${tab.color}18` : C.bgCard,
              border: `2px solid ${activeTab === tab.id ? tab.color : "transparent"}`,
              borderRadius: 10,
              cursor: "pointer",
              textAlign: "center",
              transition: "all 0.3s ease",
            }}
          >
            <div style={{ fontSize: 28 }}>{tab.icon}</div>
            <div style={{ color: tab.color, fontFamily: "'Source Sans 3'", fontWeight: 600, fontSize: 15, marginTop: 4 }}>
              {tab.label}
            </div>
          </button>
        ))}
      </div>

      {activeTab === "area" && (
        <div style={{
          background: `${C.blue}10`,
          border: `1px solid ${C.blue}33`,
          borderRadius: 10,
          padding: 20,
          marginBottom: 20,
          animation: "fadeIn 0.3s ease",
        }}>
          <div style={{ fontFamily: "'Playfair Display'", fontSize: 18, color: C.blueLight, marginBottom: 8 }}>
            Tree Farm Licence (TFL)
          </div>
          <Body>
            The company gets <Highlight color={C.blueLight}>exclusive rights to a specific geographic area</Highlight>. Think of it as being given a parcel of forest to manage. Within that area, you're essentially the sole operator.
          </Body>
          <Body>
            With those rights come heavy responsibilities: you build the roads, you plan the harvesting, you replant after cutting. You're acting almost like a land manager — but you still don't own the land.
          </Body>
          <Body style={{ color: C.textMuted, fontSize: 14 }}>
            TFLs are long-term (25 years) and <strong style={{ color: C.text }}>replaceable</strong> — the government must offer you a renewal, effectively making them near-permanent. About 80% of existing TFLs are held by just five large corporations.
          </Body>
        </div>
      )}

      {activeTab === "volume" && (
        <div style={{
          background: `${C.gold}10`,
          border: `1px solid ${C.gold}33`,
          borderRadius: 10,
          padding: 20,
          marginBottom: 20,
          animation: "fadeIn 0.3s ease",
        }}>
          <div style={{ fontFamily: "'Playfair Display'", fontSize: 18, color: C.goldLight, marginBottom: 8 }}>
            Forest Licence (FL)
          </div>
          <Body>
            The company gets <Highlight color={C.goldLight}>the right to harvest a set volume of timber per year</Highlight> from within a larger region called a Timber Supply Area (TSA). They don't get an exclusive area — multiple companies share the same TSA.
          </Body>
          <Body>
            Think of it less like "your parcel" and more like a fishing quota. You're entitled to catch a certain amount, but you share the waters with other fishers. The companies informally work out who operates where.
          </Body>
          <Body style={{ color: C.textMuted, fontSize: 14 }}>
            Forest licences can be up to 20 years. Replaceable ones get renewed; non-replaceable ones specify a total volume and then expire. The ministry retains more direct control than with TFLs.
          </Body>
        </div>
      )}

      {activeTab && !answered && (
        <button
          onClick={() => setAnswered(true)}
          style={{
            padding: "8px 20px",
            background: "transparent",
            border: `1px solid ${C.textMuted}`,
            color: C.textDim,
            borderRadius: 6,
            fontFamily: "'Source Sans 3'",
            cursor: "pointer",
            fontSize: 14,
          }}
        >
          {activeTab === "area" ? "Now read Volume-Based →" : "Now read Area-Based →"}
        </button>
      )}

      {(activeTab !== null && (activeTab === "area" ? answered : true) && (activeTab === "volume" ? answered : true)) || answered ? (
        <div style={{ marginTop: 20 }}>
          <Body style={{ color: C.text, fontWeight: 600 }}>Quick check — which statement is true?</Body>
          {[
            { text: "A TFL holder owns the land they operate on", correct: false, fb: "Nobody owns it but the Crown. The TFL grants rights to use it, not ownership." },
            { text: "Multiple Forest Licence holders can share the same Timber Supply Area", correct: true, fb: "Exactly. Volume-based licences share a region — you get a volume quota, not exclusive territory. The companies work out operating areas by consensus, but none has an exclusive right to any particular patch." },
            { text: "Volume-based tenures give companies more control than area-based ones", correct: false, fb: "It's the reverse. Area-based TFLs give companies more control (road building, planning, reforestation). Volume-based Forest Licences leave the ministry with more oversight." },
          ].map((c, i) => (
            <ChoiceButton
              key={i}
              text={c.text}
              selected={selected === i}
              correct={c.correct}
              revealed={revealed}
              onClick={() => { if (!revealed) setSelected(i); }}
              feedback={c.fb}
            />
          ))}
          {!revealed && <NextButton onClick={() => { if (selected !== null) setRevealed(true); }} disabled={selected === null} label="Check answer" />}
          {revealed && <NextButton onClick={onNext} />}
        </div>
      ) : null}
    </div>
  );
}

// ─── STEP 3: The Speed Limit — AAC ───

function Step3({ onNext }) {
  const [aac, setAac] = useState(500000);
  const [years, setYears] = useState(0);
  const [running, setRunning] = useState(false);
  const [harvested, setHarvested] = useState(0);
  const [showExplanation, setShowExplanation] = useState(false);
  const timerRef = useRef(null);
  const totalForest = 5000000; // 5 million cubic metres standing timber

  const startSim = () => {
    setYears(0);
    setHarvested(0);
    setRunning(true);
  };

  useEffect(() => {
    if (running && years < 50) {
      timerRef.current = setTimeout(() => {
        setYears(y => y + 1);
        setHarvested(h => h + aac);
      }, 200);
    } else if (years >= 50) {
      setRunning(false);
      setShowExplanation(true);
    }
    return () => clearTimeout(timerRef.current);
  }, [running, years, aac]);

  const regrowth = years * (aac * 0.7); // forest regrows at ~70% of sustainable rate
  const netForest = Math.max(0, totalForest - harvested + regrowth);
  const pct = (netForest / totalForest) * 100;
  const sustainable = aac <= 350000;
  const depleting = aac > 350000;

  return (
    <div>
      <StepLabel step={3} />
      <Title>The speed limit: Allowable Annual Cut</Title>
      <Subtitle>
        Every tenure comes with a limit on how much timber can be harvested each year. This number — the <strong style={{ color: C.gold }}>Allowable Annual Cut (AAC)</strong> — is the single most important control mechanism in the entire system.
      </Subtitle>
      <Body>
        The BC Chief Forester determines the AAC for every Timber Supply Area and Tree Farm Licence at least once every 10 years. This is an <Highlight>independent professional judgment</Highlight> — the Minister of Forests cannot direct the Chief Forester's decision.
      </Body>
      <Body>
        Why does it matter so much? Try it yourself. Use the slider to set a harvest rate, then run the simulation to see what happens over 50 years.
      </Body>

      <div style={{
        background: C.bgCard,
        borderRadius: 12,
        padding: 20,
        marginBottom: 20,
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <span style={{ color: C.textDim, fontFamily: "'Source Sans 3'", fontSize: 14 }}>
            Annual harvest rate:
          </span>
          <span style={{ color: C.gold, fontFamily: "'Source Sans 3'", fontSize: 18, fontWeight: 700 }}>
            {(aac / 1000).toFixed(0)}k m³/year
          </span>
        </div>
        <input
          type="range"
          min={100000}
          max={800000}
          step={50000}
          value={aac}
          onChange={(e) => { if (!running) setAac(Number(e.target.value)); }}
          disabled={running}
          style={{ width: "100%", accentColor: C.gold }}
        />
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "'Source Sans 3'", fontSize: 12, color: C.textMuted }}>
          <span>Conservative</span>
          <span>Aggressive</span>
        </div>

        <div style={{
          marginTop: 20,
          background: C.bg,
          borderRadius: 8,
          padding: 16,
          position: "relative",
          overflow: "hidden",
          height: 80,
        }}>
          <div style={{
            position: "absolute",
            left: 0,
            bottom: 0,
            height: `${Math.max(5, pct)}%`,
            width: "100%",
            background: pct > 60 ? `linear-gradient(to top, ${C.greenDark}, ${C.green})` : pct > 30 ? `linear-gradient(to top, ${C.gold}, ${C.goldLight})` : `linear-gradient(to top, ${C.red}, ${C.redLight})`,
            transition: "height 0.2s ease, background 0.5s ease",
            borderRadius: "0 0 8px 8px",
          }} />
          <div style={{ position: "relative", zIndex: 1, textAlign: "center" }}>
            <div style={{ fontFamily: "'Source Sans 3'", fontSize: 24, fontWeight: 700, color: C.text }}>
              {pct.toFixed(0)}%
            </div>
            <div style={{ fontFamily: "'Source Sans 3'", fontSize: 12, color: C.textDim }}>
              Forest remaining — Year {years}
            </div>
          </div>
        </div>

        <div style={{ textAlign: "center", marginTop: 16 }}>
          {!running && !showExplanation && (
            <button
              onClick={startSim}
              style={{
                padding: "10px 28px",
                background: C.green,
                color: C.bg,
                border: "none",
                borderRadius: 8,
                fontFamily: "'Source Sans 3'",
                fontWeight: 600,
                cursor: "pointer",
                fontSize: 15,
              }}
            >
              ▶ Run 50 years
            </button>
          )}
          {running && (
            <div style={{ color: C.textMuted, fontFamily: "'Source Sans 3'", fontSize: 14 }}>
              Simulating... Year {years}
            </div>
          )}
        </div>
      </div>

      {showExplanation && (
        <>
          <InfoBox icon={sustainable ? "🌲" : "⚠️"}>
            {sustainable
              ? <>At <strong>{(aac / 1000).toFixed(0)}k m³/year</strong>, the forest sustains itself — harvest stays below regrowth. This is what the AAC is designed to achieve: a harvest rate the forest can support indefinitely.</>
              : <>At <strong>{(aac / 1000).toFixed(0)}k m³/year</strong>, you're cutting faster than the forest regrows. Left unchecked, this depletes the timber base. The Chief Forester's job is to set the AAC at a rate that prevents this — balancing harvest with long-term sustainability.</>
            }
          </InfoBox>
          <Body style={{ fontSize: 14, color: C.textMuted }}>
            (This simulation is simplified — real AAC determinations account for tree species, terrain, fire risk, beetle infestations, wildlife habitat, First Nations consultations, and more. But the core principle is exactly this: set a speed limit that the forest can sustain.)
          </Body>
          <button
            onClick={() => { setShowExplanation(false); setRunning(false); }}
            style={{
              padding: "8px 20px",
              background: "transparent",
              border: `1px solid ${C.textMuted}`,
              color: C.textDim,
              borderRadius: 6,
              fontFamily: "'Source Sans 3'",
              cursor: "pointer",
              fontSize: 14,
              marginBottom: 12,
            }}
          >
            Try a different rate
          </button>
          <br />
          <NextButton onClick={onNext} />
        </>
      )}
    </div>
  );
}

// ─── STEP 4: The Deal — What Companies Pay and Owe ───

function Step4({ onNext }) {
  const [revealed, setRevealed] = useState({});
  const allRevealed = Object.keys(revealed).length >= 4;

  const obligations = [
    {
      id: "stumpage",
      label: "Stumpage Fees",
      icon: "💰",
      desc: "A per-cubic-metre royalty paid to the Crown for every tree harvested. Rates vary by species, timber quality, location, and current market value. This is the public's direct financial return on its resource.",
    },
    {
      id: "reforest",
      label: "Reforestation",
      icon: "🌱",
      desc: "After harvesting, the company must establish a 'free growing stand' — meaning they must replant and ensure the new trees are growing successfully, free from competing brush. This obligation follows the company until it's met.",
    },
    {
      id: "roads",
      label: "Road Building & Maintenance",
      icon: "🛤️",
      desc: "Companies build and maintain forest service roads needed for harvesting. Under TFLs, this is the company's responsibility. Under Forest Licences, it's often shared with the ministry. These roads also serve fire suppression and recreation access.",
    },
    {
      id: "practices",
      label: "Forest Practices (FRPA)",
      icon: "📋",
      desc: "The Forest and Range Practices Act (FRPA) sets rules for how harvesting is done — protecting riparian zones along streams, maintaining wildlife habitat, managing soil disturbance, and preserving old growth. Violations carry administrative penalties.",
    },
  ];

  return (
    <div>
      <StepLabel step={4} />
      <Title>The deal: rights come with obligations</Title>
      <Subtitle>
        A tenure isn't free access to public timber. It's a contract. The company gets harvesting rights; in exchange, they owe the Crown several things. Tap each to reveal.
      </Subtitle>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 20 }}>
        {obligations.map(o => (
          <button
            key={o.id}
            onClick={() => setRevealed(r => ({ ...r, [o.id]: true }))}
            style={{
              padding: 16,
              background: revealed[o.id] ? `${C.green}12` : C.bgCard,
              border: `1px solid ${revealed[o.id] ? C.green + "44" : "transparent"}`,
              borderRadius: 10,
              cursor: "pointer",
              textAlign: "left",
              transition: "all 0.3s ease",
              minHeight: 100,
            }}
          >
            <div style={{ fontSize: 24, marginBottom: 6 }}>{o.icon}</div>
            <div style={{ fontFamily: "'Source Sans 3'", fontWeight: 600, fontSize: 14, color: C.text, marginBottom: 4 }}>
              {o.label}
            </div>
            {revealed[o.id] ? (
              <div style={{ fontFamily: "'Source Sans 3'", fontSize: 13, color: C.textDim, lineHeight: 1.5 }}>
                {o.desc}
              </div>
            ) : (
              <div style={{ fontFamily: "'Source Sans 3'", fontSize: 13, color: C.textMuted, fontStyle: "italic" }}>
                Tap to reveal
              </div>
            )}
          </button>
        ))}
      </div>

      {allRevealed && (
        <>
          <InfoBox>
            Notice the pattern: the Crown retains ownership and sets the rules. The company gets to profit from harvesting, but only if it pays the royalties and leaves the forest in a state that can produce timber again. If it doesn't? The government can reduce their AAC, refuse to renew their licence, or impose penalties.
          </InfoBox>
          <NextButton onClick={onNext} />
        </>
      )}
    </div>
  );
}

// ─── STEP 5: The Regulatory Stack ───

function Step5({ onNext }) {
  const [selected, setSelected] = useState(null);
  const [revealed, setRevealed] = useState(false);

  const layers = [
    { name: "Forest Act", role: "Defines tenure types, AAC process, who can hold licences, transfer rules", color: C.blue },
    { name: "FRPA", role: "Governs how harvesting is actually done — practices on the ground", color: C.green },
    { name: "Chief Forester", role: "Independent determination of AAC — how much can be cut", color: C.gold },
    { name: "Minister of Forests", role: "Apportions AAC to licence types, approves transfers, sets policy direction", color: C.bark },
  ];

  return (
    <div>
      <StepLabel step={5} />
      <Title>The regulatory architecture</Title>
      <Subtitle>
        You mentioned that forestry was "governed by the ministry rather than fully self-governed." Here's what that actually looks like. There's a deliberate separation of powers built into the system.
      </Subtitle>

      <div style={{ marginBottom: 24 }}>
        {layers.map((l, i) => (
          <div
            key={i}
            style={{
              padding: "14px 18px",
              marginBottom: 6,
              background: C.bgCard,
              borderLeft: `4px solid ${l.color}`,
              borderRadius: "0 8px 8px 0",
              cursor: "default",
            }}
          >
            <div style={{ fontFamily: "'Source Sans 3'", fontWeight: 700, fontSize: 15, color: l.color }}>
              {l.name}
            </div>
            <div style={{ fontFamily: "'Source Sans 3'", fontSize: 14, color: C.textDim, lineHeight: 1.5 }}>
              {l.role}
            </div>
          </div>
        ))}
      </div>

      <Body>
        The critical separation: the <Highlight color={C.gold}>Chief Forester</Highlight> determines how much can be harvested (AAC), and the <Highlight color={C.bark}>Minister</Highlight> decides how to divide that amount among licence holders. The Chief Forester's determination is independent — the Minister cannot overrule it. This prevents political pressure from inflating harvest levels.
      </Body>

      <Body style={{ color: C.text, fontWeight: 600, marginTop: 16 }}>
        Why is this separation important?
      </Body>
      {[
        { text: "It prevents the minister from setting the harvest rate to win votes or please industry donors", correct: true, fb: "Right. Separating the 'how much' decision (science-based, independent) from the 'who gets it' decision (political, policy-based) is a deliberate safeguard. The Chief Forester can set unpopular AAC levels — like the 26% reduction for TFL 49 near Vernon — without political interference." },
        { text: "It makes the system more efficient by having two people instead of one", correct: false, fb: "Efficiency isn't the goal — accountability is. Having one person control both 'how much' and 'who gets it' would concentrate too much power and make the harvest rate vulnerable to lobbying." },
        { text: "It's just historical accident — they used to be the same role", correct: false, fb: "This separation is very intentional. It was designed to prevent the kind of political pressure that led to overharvesting in other jurisdictions. The Chief Forester's independence is written into the Forest Act." },
      ].map((c, i) => (
        <ChoiceButton
          key={i}
          text={c.text}
          selected={selected === i}
          correct={c.correct}
          revealed={revealed}
          onClick={() => { if (!revealed) setSelected(i); }}
          feedback={c.fb}
        />
      ))}
      {!revealed && <NextButton onClick={() => { if (selected !== null) setRevealed(true); }} disabled={selected === null} label="Check answer" />}
      {revealed && <NextButton onClick={onNext} />}
    </div>
  );
}

// ─── STEP 6: BC Timber Sales ───

function Step6({ onNext }) {
  const [bid, setBid] = useState(25);
  const [submitted, setSubmitted] = useState(false);
  const marketValue = 40; // $/m³
  const upsetPrice = 28; // 70% of market

  return (
    <div>
      <StepLabel step={6} />
      <Title>BC Timber Sales: the market benchmark</Title>
      <Subtitle>
        So far we've talked about licences held by specific companies. But about 20% of BC's AAC goes through a completely different channel: <strong style={{ color: C.gold }}>BC Timber Sales (BCTS)</strong> — a competitive auction.
      </Subtitle>
      <Body>
        BCTS is a government-run program that prepares timber blocks and sells them via sealed bid. Anyone can bid. The highest bidder wins. This serves a critical dual purpose: it gives smaller operators access to timber, and it provides a <Highlight>market-based price benchmark</Highlight> that informs stumpage calculations across the whole system.
      </Body>

      <div style={{
        background: C.bgCard,
        borderRadius: 12,
        padding: 20,
        marginBottom: 20,
      }}>
        <div style={{ fontFamily: "'Playfair Display'", fontSize: 16, color: C.text, marginBottom: 12 }}>
          Try a sealed bid auction
        </div>
        <Body style={{ fontSize: 14 }}>
          A block of timber is available. The government sets an "upset" (minimum) stumpage of <strong style={{ color: C.gold }}>${upsetPrice}/m³</strong>. You submit a "bonus bid" on top. Highest total bid wins.
        </Body>
        <div style={{ marginBottom: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
            <span style={{ color: C.textDim, fontFamily: "'Source Sans 3'", fontSize: 14 }}>Your bonus bid:</span>
            <span style={{ color: C.gold, fontFamily: "'Source Sans 3'", fontSize: 16, fontWeight: 700 }}>${bid}/m³</span>
          </div>
          <input
            type="range"
            min={0}
            max={60}
            value={bid}
            onChange={(e) => { if (!submitted) setBid(Number(e.target.value)); }}
            disabled={submitted}
            style={{ width: "100%", accentColor: C.gold }}
          />
          <div style={{ fontFamily: "'Source Sans 3'", fontSize: 13, color: C.textMuted }}>
            Total stumpage you'd pay: <strong style={{ color: C.text }}>${upsetPrice + bid}/m³</strong>
          </div>
        </div>

        {!submitted && (
          <button
            onClick={() => setSubmitted(true)}
            style={{
              padding: "10px 24px",
              background: C.gold,
              color: C.bg,
              border: "none",
              borderRadius: 8,
              fontFamily: "'Source Sans 3'",
              fontWeight: 600,
              cursor: "pointer",
              fontSize: 14,
            }}
          >
            Submit sealed bid
          </button>
        )}

        {submitted && (
          <div style={{
            marginTop: 12,
            padding: 16,
            background: C.bg,
            borderRadius: 8,
          }}>
            <div style={{ fontFamily: "'Source Sans 3'", fontSize: 14, color: C.textDim, marginBottom: 8 }}>
              Other bidders: Competitor A bid <strong style={{ color: C.text }}>${18}/m³</strong> bonus, Competitor B bid <strong style={{ color: C.text }}>${32}/m³</strong> bonus.
            </div>
            {bid >= 32 ? (
              <div style={{ color: C.greenLight, fontFamily: "'Source Sans 3'", fontWeight: 600 }}>
                🏆 You won! Your total stumpage: ${upsetPrice + bid}/m³. {bid > 45 && "Though you might have overpaid — your profit margins will be tight at that price."}
              </div>
            ) : (
              <div style={{ color: C.redLight, fontFamily: "'Source Sans 3'", fontWeight: 600 }}>
                You lost. Competitor B won at ${upsetPrice + 32}/m³ total. You needed a bonus bid of at least $32/m³.
              </div>
            )}
          </div>
        )}
      </div>

      {submitted && (
        <>
          <InfoBox>
            These auction prices reveal the real market value of Crown timber. That information flows back into the stumpage calculations for major licence holders who aren't in the auction system — ensuring they're paying something close to fair market value. It's also important for international trade: the US has long argued that BC's stumpage system underprices timber, which is a core issue in the softwood lumber dispute.
          </InfoBox>
          <NextButton onClick={onNext} />
        </>
      )}
    </div>
  );
}

// ─── STEP 7: Transfers & Control ───

function Step7({ onNext }) {
  const [selected, setSelected] = useState(null);
  const [revealed, setRevealed] = useState(false);

  return (
    <div>
      <StepLabel step={7} />
      <Title>Can tenures be bought and sold?</Title>
      <Subtitle>
        You asked about transfers. Here's where the public interest and private interest tension gets sharp.
      </Subtitle>
      <Body>
        Tenure holders <em>can</em> transfer (sell) their licences to another party. But the Minister must approve the transfer, and the Forest Act sets conditions — notably that a transfer must not <Highlight>unduly restrict competition</Highlight> in timber, log, or chip markets.
      </Body>
      <Body>
        The government can also reduce a company's AAC if they fail to meet obligations, refuse to renew their licence, or even cancel it outright in serious cases. And here's a powerful lever: the province has the constitutional authority to <Highlight color={C.gold}>reallocate tenure rights through legislation without compensation</Highlight> — though politically, this is extremely difficult to do.
      </Body>
      <Body>
        In practice, concentration has increased over decades. Through mergers and acquisitions, a small number of large companies have come to hold the majority of the province's harvesting rights — which some critics argue has harmed rural communities and small operators.
      </Body>

      <Body style={{ color: C.text, fontWeight: 600, marginTop: 16 }}>
        Given what you've learned, which of these is a real constraint on how freely tenures can be traded?
      </Body>
      {[
        { text: "The minister must approve, and can block transfers that would reduce competition in timber markets", correct: true, fb: "Correct. The competition test is written right into the Forest Act. This is one of the Crown's tools for preventing monopolistic concentration — though critics argue it hasn't been applied aggressively enough, given how concentrated the industry has become." },
        { text: "Tenures can only be sold to other BC-based companies", correct: false, fb: "Not exactly. There's no strict 'BC-only' rule in the Forest Act. The key tests are about competition, obligations being maintained, and public interest — not the buyer's address." },
        { text: "Tenures automatically expire when sold and must be re-bid through BCTS", correct: false, fb: "That's not how it works — a transfer keeps the tenure in its existing form. The buyer inherits the rights and the obligations. The competitive auction (BCTS) is a separate stream with its own timber sale licences." },
      ].map((c, i) => (
        <ChoiceButton
          key={i}
          text={c.text}
          selected={selected === i}
          correct={c.correct}
          revealed={revealed}
          onClick={() => { if (!revealed) setSelected(i); }}
          feedback={c.fb}
        />
      ))}
      {!revealed && <NextButton onClick={() => { if (selected !== null) setRevealed(true); }} disabled={selected === null} label="Check answer" />}
      {revealed && <NextButton onClick={onNext} />}
    </div>
  );
}

// ─── STEP 8: The Big Picture ───

function Step8({ onNext }) {
  const [showSources, setShowSources] = useState(false);

  return (
    <div>
      <StepLabel step={8} />
      <Title>The whole picture</Title>
      <Subtitle>
        Let's pull it all together. Here's the mental model you can now carry with you.
      </Subtitle>

      <div style={{
        background: C.bgCard,
        borderRadius: 12,
        padding: 24,
        marginBottom: 24,
      }}>
        {/* Flow diagram */}
        {[
          { label: "The Crown", sub: "Owns 95% of BC forest land on behalf of the public", color: C.blue, arrow: true },
          { label: "Forest Act", sub: "Defines the tenure types, rules, and the process for granting rights", color: C.blueLight, arrow: true },
          { label: "Chief Forester → AAC", sub: "Independently determines how much can be harvested (the speed limit)", color: C.gold, arrow: true },
          { label: "Minister → Apportionment", sub: "Divides the AAC among licence types: TFLs, Forest Licences, BCTS, community forests, woodlots, First Nations", color: C.bark, arrow: true },
          { label: "Tenure Holders", sub: "Harvest timber under contract — paying stumpage, reforesting, following FRPA practices", color: C.green, arrow: true },
          { label: "Public Benefit", sub: "Revenue, jobs, sustainable forests, ecosystem services, recreation", color: C.greenLight, arrow: false },
        ].map((item, i) => (
          <div key={i}>
            <div style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 14,
              padding: "10px 0",
            }}>
              <div style={{
                width: 12,
                height: 12,
                borderRadius: "50%",
                background: item.color,
                flexShrink: 0,
                marginTop: 5,
              }} />
              <div>
                <div style={{ fontFamily: "'Source Sans 3'", fontWeight: 700, fontSize: 15, color: item.color }}>
                  {item.label}
                </div>
                <div style={{ fontFamily: "'Source Sans 3'", fontSize: 14, color: C.textDim, lineHeight: 1.5 }}>
                  {item.sub}
                </div>
              </div>
            </div>
            {item.arrow && (
              <div style={{ color: C.textMuted, fontSize: 16, paddingLeft: 3, lineHeight: 1 }}>↓</div>
            )}
          </div>
        ))}
      </div>

      <Body>
        You had the right intuition: the law's job is to make sure both the public interest (sustainable forests, ecosystem health, revenue) and the private interest (profitable timber operations) are pursued fairly. The tenure system is the mechanism. Not ownership — conditional access. Not self-governance — regulated freedom within a framework of obligations.
      </Body>

      <Body>
        The system isn't without its tensions. Critics from the environmental side argue that area-based tenures give too much control to corporations. Critics from the industry side argue that stumpage fees and regulations make BC timber uncompetitive. First Nations are increasingly asserting their rights and title, which predates and complicates the Crown's tenure system. These are live, contested questions — but the underlying structure you now understand is the arena where those debates play out.
      </Body>

      <div style={{ marginTop: 24 }}>
        <button
          onClick={() => setShowSources(!showSources)}
          style={{
            padding: "10px 20px",
            background: "transparent",
            border: `1px solid ${C.textMuted}`,
            color: C.textDim,
            borderRadius: 6,
            fontFamily: "'Source Sans 3'",
            cursor: "pointer",
            fontSize: 14,
            marginBottom: 12,
          }}
        >
          {showSources ? "Hide" : "Show"} Sources & Further Reading
        </button>
        {showSources && (
          <div style={{
            background: C.bgCard,
            borderRadius: 10,
            padding: 18,
            marginBottom: 20,
          }}>
            <div style={{ fontFamily: "'Source Sans 3'", fontSize: 14, color: C.textDim, lineHeight: 1.8 }}>
              <div style={{ color: C.text, fontWeight: 600, marginBottom: 8 }}>Primary Sources</div>
              • BC Government — <em>Forest Tenures</em> (gov.bc.ca/forestry/forest-tenures)<br />
              • BC Government — <em>Timber Harvesting Rights</em> (gov.bc.ca)<br />
              • BC Government — <em>Timber Supply Review and AAC</em> (gov.bc.ca)<br />
              • BC Government — <em>Managing Your New Timber Tenure</em> (PDF guide)<br />
              • <em>Forest Act</em>, RSBC 1996 c.157 (bclaws.gov.bc.ca)<br />
              • <em>Forest and Range Practices Act</em> (bclaws.gov.bc.ca)<br />
              <div style={{ color: C.text, fontWeight: 600, margin: "12px 0 8px" }}>Secondary / Analytical</div>
              • Open Textbook BC — <em>Forest Tree Tenures</em> (opentextbc.ca/geography)<br />
              • West Coast Environmental Law — <em>Forest Policy Review Brief</em> (wcel.org)<br />
              • Plowright, A. — <em>Government Regulation of Forestry in BC</em> (UBC open library)<br />
              • BC Forest Practices Board — Glossary and reports (bcfpb.ca)<br />
            </div>
          </div>
        )}
      </div>

      <NextButton onClick={onNext} label="Final check →" />
    </div>
  );
}

// ─── STEP 9: Final Synthesis ───

function Step9() {
  const questions = [
    {
      q: "A logging company holds a Forest Licence in the Prince George TSA. What kind of tenure is this?",
      choices: ["Area-based — they control a specific geographic area", "Volume-based — they can harvest a set volume per year within the TSA", "A one-time cutting permit"],
      correct: 1,
      feedback: [
        "Forest Licences are volume-based, not area-based. TFLs are the area-based ones.",
        "Correct! A Forest Licence grants a volume quota within a shared Timber Supply Area. Multiple licence holders operate in the same TSA.",
        "Forest Licences are ongoing agreements (up to 20 years, often replaceable) — not one-time permits.",
      ],
    },
    {
      q: "The Minister of Forests wants to increase the AAC in a popular timber supply area to boost jobs before an election. Can they?",
      choices: ["Yes — the minister controls all forestry decisions", "No — only the Chief Forester can determine the AAC, independently", "Yes, but only with Cabinet approval"],
      correct: 1,
      feedback: [
        "The minister has many powers, but AAC determination isn't one of them. That separation is deliberate.",
        "Exactly. The Chief Forester's independence is a cornerstone of the system — insulating the 'how much' question from political pressure.",
        "No level of political approval can override the Chief Forester's independent authority on AAC. The minister apportions the AAC after it's set, but can't change the total.",
      ],
    },
    {
      q: "A TFL holder clearcuts a hillside but doesn't replant. What can the government do?",
      choices: [
        "Nothing — the company owns the area under a TFL",
        "Reduce or withhold the company's AAC, impose penalties under FRPA, or refuse to renew the licence",
        "Sue the company in civil court for breach of contract only",
      ],
      correct: 1,
      feedback: [
        "A TFL doesn't grant ownership — it grants conditional use rights. The Crown still owns the land and retains enforcement power.",
        "Right. The government has a graduated toolkit: penalties under FRPA, AAC reductions, and ultimately refusing to renew or cancelling the tenure. The reforestation obligation legally follows the company until fulfilled.",
        "While the tenure is a contract, the government's enforcement tools go beyond civil litigation. The Forest Act and FRPA give administrative remedies that are faster and more direct.",
      ],
    },
  ];

  const [answers, setAnswers] = useState(Array(questions.length).fill(null));
  const [revealedQ, setRevealedQ] = useState(Array(questions.length).fill(false));
  const allDone = revealedQ.every(Boolean);
  const score = questions.filter((q, i) => answers[i] === q.correct).length;

  return (
    <div>
      <StepLabel step={8} />
      <Title>Putting it all together</Title>
      <Subtitle>Three scenarios to test your understanding of the full system.</Subtitle>

      {questions.map((q, qi) => (
        <div key={qi} style={{ marginBottom: 28 }}>
          <Body style={{ color: C.text, fontWeight: 600, fontSize: 15 }}>
            {qi + 1}. {q.q}
          </Body>
          {q.choices.map((c, ci) => (
            <ChoiceButton
              key={ci}
              text={c}
              selected={answers[qi] === ci}
              correct={ci === q.correct}
              revealed={revealedQ[qi]}
              onClick={() => {
                if (!revealedQ[qi]) {
                  const newA = [...answers];
                  newA[qi] = ci;
                  setAnswers(newA);
                }
              }}
              feedback={q.feedback[ci]}
            />
          ))}
          {!revealedQ[qi] && answers[qi] !== null && (
            <button
              onClick={() => {
                const newR = [...revealedQ];
                newR[qi] = true;
                setRevealedQ(newR);
              }}
              style={{
                padding: "6px 16px",
                background: C.gold,
                color: C.bg,
                border: "none",
                borderRadius: 6,
                fontFamily: "'Source Sans 3'",
                fontWeight: 600,
                cursor: "pointer",
                fontSize: 13,
              }}
            >
              Check
            </button>
          )}
        </div>
      ))}

      {allDone && (
        <div style={{
          textAlign: "center",
          padding: 32,
          background: `${C.green}10`,
          borderRadius: 12,
          border: `1px solid ${C.green}33`,
        }}>
          <div style={{ fontSize: 40, marginBottom: 8 }}>
            {score === 3 ? "🌲" : score >= 2 ? "🌿" : "🌱"}
          </div>
          <div style={{ fontFamily: "'Playfair Display'", fontSize: 22, color: C.text, marginBottom: 8 }}>
            {score}/3 — {score === 3 ? "You've got the full picture." : score >= 2 ? "Strong understanding — review the one you missed." : "Worth re-reading the earlier steps."}
          </div>
          <div style={{ fontFamily: "'Source Sans 3'", fontSize: 15, color: C.textDim, lineHeight: 1.6, maxWidth: 500, margin: "0 auto" }}>
            You now understand the fundamental architecture: Crown ownership → Forest Act framework → independent AAC determination → conditional tenure agreements → obligations and enforcement. Every specific question about BC forestry — log exports, old growth protection, First Nations rights, softwood lumber trade — connects back to this structure.
          </div>
        </div>
      )}
    </div>
  );
}

// ─── MAIN APP ───

export default function BCForestryTenure() {
  const [step, setStep] = useState(0);
  const containerRef = useRef(null);

  const goNext = useCallback(() => {
    setStep(s => Math.min(s + 1, TOTAL_STEPS - 1));
    containerRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const steps = [
    <Step0 onNext={goNext} />,
    <Step1 onNext={goNext} />,
    <Step2 onNext={goNext} />,
    <Step3 onNext={goNext} />,
    <Step4 onNext={goNext} />,
    <Step5 onNext={goNext} />,
    <Step6 onNext={goNext} />,
    <Step7 onNext={goNext} />,
    <Step8 onNext={goNext} />,
    <Step9 />,
  ];

  return (
    <>
      <style>{fonts}{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        input[type="range"] {
          -webkit-appearance: none;
          appearance: none;
          height: 6px;
          border-radius: 3px;
          background: ${C.bgCard};
          outline: none;
        }
        input[type="range"]::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          cursor: pointer;
        }
        input[type="range"]:disabled {
          opacity: 0.5;
        }
        * { box-sizing: border-box; }
        body { margin: 0; }
      `}</style>
      <div
        ref={containerRef}
        style={{
          minHeight: "100vh",
          background: C.bg,
          color: C.text,
          fontFamily: "'Source Sans 3', sans-serif",
          overflowY: "auto",
        }}
      >
        <div style={{ maxWidth: 640, margin: "0 auto", padding: "20px 24px 60px" }}>
          {/* Header */}
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            marginBottom: 4,
          }}>
            <div style={{ fontSize: 24 }}>🌲</div>
            <div>
              <div style={{
                fontFamily: "'Playfair Display', serif",
                fontSize: 14,
                color: C.greenLight,
                letterSpacing: 0.5,
              }}>
                BC Forest Tenure System
              </div>
              <div style={{
                fontFamily: "'Source Sans 3'",
                fontSize: 12,
                color: C.textMuted,
              }}>
                Who owns the forest, and who gets to cut it?
              </div>
            </div>
          </div>

          <ProgressBar step={step} />

          <div key={step} style={{ animation: "fadeIn 0.4s ease" }}>
            {steps[step]}
          </div>

          {/* Step nav for going back */}
          {step > 0 && (
            <div style={{ marginTop: 32, borderTop: `1px solid ${C.bgCard}`, paddingTop: 16 }}>
              <button
                onClick={() => { setStep(s => s - 1); containerRef.current?.scrollTo({ top: 0, behavior: "smooth" }); }}
                style={{
                  padding: "6px 16px",
                  background: "transparent",
                  border: `1px solid ${C.textMuted}`,
                  color: C.textMuted,
                  borderRadius: 6,
                  fontFamily: "'Source Sans 3'",
                  cursor: "pointer",
                  fontSize: 13,
                }}
              >
                ← Previous step
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}