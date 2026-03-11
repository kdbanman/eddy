import { useState, useEffect, useCallback, useRef } from "react";

const COLORS = {
  bg: "#0d1117",
  surface: "#161b22",
  surfaceHover: "#1c2129",
  border: "#30363d",
  text: "#e6edf3",
  textMuted: "#8b949e",
  textDim: "#484f58",
  accent: "#58a6ff",
  green: "#3fb950",
  red: "#f85149",
  orange: "#d29922",
  purple: "#bc8cff",
  pink: "#f778ba",
  cyan: "#39d353",
  yellow: "#e3b341",
  mainBranch: "#58a6ff",
  featureBranch: "#bc8cff",
  mergeCommit: "#f778ba",
  rebasedCommit: "#39d353",
};

const fonts = {
  mono: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace",
  body: "'Inter', -apple-system, sans-serif",
};

const style = {
  fontImport: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&display=swap",
};

// ─── Commit Graph Renderer ──────────────────────────────────────
function CommitGraph({ commits, highlight = [], animateIn = false, compact = false }) {
  const nodeR = compact ? 14 : 16;
  const rowH = compact ? 52 : 60;
  const colW = compact ? 90 : 110;
  const padX = 50;
  const padY = 30;

  // Build position map
  const positions = {};
  commits.forEach((c, i) => {
    const x = padX + (c.col || 0) * colW;
    const y = padY + i * rowH;
    positions[c.id] = { x, y };
  });

  const svgH = padY * 2 + commits.length * rowH;
  const maxCol = Math.max(...commits.map(c => c.col || 0));
  const svgW = padX * 2 + maxCol * colW + 60;

  return (
    <svg
      viewBox={`0 0 ${svgW} ${svgH}`}
      width="100%"
      style={{ maxWidth: svgW, display: "block", margin: "0 auto" }}
    >
      {/* Edges */}
      {commits.map((c) =>
        (c.parents || []).map((pid) => {
          const from = positions[c.id];
          const to = positions[pid];
          if (!from || !to) return null;
          const isMerge = (c.parents || []).length > 1;
          const dx = to.x - from.x;
          const dy = to.y - from.y;
          const path =
            dx === 0
              ? `M ${from.x} ${from.y} L ${to.x} ${to.y}`
              : `M ${from.x} ${from.y} C ${from.x} ${from.y + dy * 0.5}, ${to.x} ${to.y - dy * 0.5}, ${to.x} ${to.y}`;
          return (
            <path
              key={`${c.id}-${pid}`}
              d={path}
              fill="none"
              stroke={isMerge && pid !== c.parents[0] ? COLORS.featureBranch : c.color || COLORS.mainBranch}
              strokeWidth={2}
              opacity={0.5}
              style={animateIn ? { animation: `fadeIn 0.4s ease forwards`, opacity: 0 } : {}}
            />
          );
        })
      )}
      {/* Nodes */}
      {commits.map((c, i) => {
        const pos = positions[c.id];
        const isHighlighted = highlight.includes(c.id);
        const col = c.color || COLORS.mainBranch;
        return (
          <g
            key={c.id}
            style={
              animateIn
                ? { animation: `fadeIn 0.3s ${i * 0.07}s ease forwards`, opacity: 0 }
                : {}
            }
          >
            {isHighlighted && (
              <circle cx={pos.x} cy={pos.y} r={nodeR + 6} fill={col} opacity={0.15}>
                <animate attributeName="r" values={`${nodeR + 4};${nodeR + 8};${nodeR + 4}`} dur="1.5s" repeatCount="indefinite" />
              </circle>
            )}
            <circle
              cx={pos.x}
              cy={pos.y}
              r={nodeR}
              fill={COLORS.bg}
              stroke={col}
              strokeWidth={isHighlighted ? 3 : 2}
            />
            <text
              x={pos.x}
              y={pos.y + 1}
              textAnchor="middle"
              dominantBaseline="central"
              fill={col}
              fontSize={compact ? 9 : 10}
              fontFamily={fonts.mono}
              fontWeight="600"
            >
              {c.label}
            </text>
            {c.branchLabel && (
              <g>
                <rect
                  x={pos.x + nodeR + 8}
                  y={pos.y - 10}
                  width={c.branchLabel.length * 7.5 + 12}
                  height={20}
                  rx={4}
                  fill={col}
                  opacity={0.15}
                />
                <text
                  x={pos.x + nodeR + 14}
                  y={pos.y + 1}
                  dominantBaseline="central"
                  fill={col}
                  fontSize={10}
                  fontFamily={fonts.mono}
                  fontWeight="600"
                >
                  {c.branchLabel}
                </text>
              </g>
            )}
            {c.message && (
              <text
                x={pos.x + nodeR + (c.branchLabel ? c.branchLabel.length * 7.5 + 24 : 8)}
                y={pos.y + 1}
                dominantBaseline="central"
                fill={COLORS.textMuted}
                fontSize={11}
                fontFamily={fonts.mono}
              >
                {c.message}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

// ─── Reusable UI Components ─────────────────────────────────────
function Button({ children, onClick, variant = "primary", disabled, small, style: s }) {
  const base = {
    padding: small ? "6px 14px" : "10px 20px",
    borderRadius: 8,
    border: "none",
    cursor: disabled ? "default" : "pointer",
    fontFamily: fonts.mono,
    fontSize: small ? 12 : 13,
    fontWeight: 600,
    transition: "all 0.2s",
    opacity: disabled ? 0.4 : 1,
    ...s,
  };
  const variants = {
    primary: { background: COLORS.accent, color: "#fff" },
    ghost: { background: "transparent", color: COLORS.textMuted, border: `1px solid ${COLORS.border}` },
    success: { background: COLORS.green, color: "#fff" },
    danger: { background: COLORS.red, color: "#fff" },
  };
  return (
    <button onClick={disabled ? undefined : onClick} style={{ ...base, ...variants[variant] }}>
      {children}
    </button>
  );
}

function ChoiceButton({ children, onClick, selected, correct, incorrect, disabled }) {
  let bg = COLORS.surface;
  let border = COLORS.border;
  let color = COLORS.text;
  if (selected && correct) { bg = "rgba(63,185,80,0.15)"; border = COLORS.green; color = COLORS.green; }
  else if (selected && incorrect) { bg = "rgba(248,81,73,0.15)"; border = COLORS.red; color = COLORS.red; }
  else if (selected) { bg = "rgba(88,166,255,0.15)"; border = COLORS.accent; color = COLORS.accent; }

  return (
    <button
      onClick={disabled ? undefined : onClick}
      style={{
        display: "block",
        width: "100%",
        padding: "12px 16px",
        marginBottom: 8,
        borderRadius: 8,
        border: `1.5px solid ${border}`,
        background: bg,
        color,
        fontFamily: fonts.mono,
        fontSize: 13,
        textAlign: "left",
        cursor: disabled ? "default" : "pointer",
        transition: "all 0.2s",
      }}
    >
      {children}
    </button>
  );
}

function Feedback({ type, children }) {
  const styles = {
    correct: { bg: "rgba(63,185,80,0.08)", border: COLORS.green, icon: "✓" },
    incorrect: { bg: "rgba(248,81,73,0.08)", border: COLORS.red, icon: "✗" },
    hint: { bg: "rgba(210,153,34,0.08)", border: COLORS.orange, icon: "💡" },
    info: { bg: "rgba(88,166,255,0.08)", border: COLORS.accent, icon: "→" },
  };
  const s = styles[type] || styles.info;
  return (
    <div
      style={{
        padding: "12px 16px",
        borderRadius: 8,
        border: `1px solid ${s.border}`,
        background: s.bg,
        color: COLORS.text,
        fontFamily: fonts.body,
        fontSize: 14,
        lineHeight: 1.6,
        marginTop: 12,
        animation: "fadeIn 0.3s ease",
      }}
    >
      <span style={{ marginRight: 8 }}>{s.icon}</span>
      {children}
    </div>
  );
}

// ─── Step Definitions ───────────────────────────────────────────

// STEP 0: The Mental Model
function StepGraph({ onComplete }) {
  const [phase, setPhase] = useState(0);
  const [answer, setAnswer] = useState(null);
  const [showFeedback, setShowFeedback] = useState(false);

  const commits = [
    { id: "c1", label: "c1", col: 0, parents: [], color: COLORS.mainBranch, message: "initial commit" },
    { id: "c2", label: "c2", col: 0, parents: ["c1"], color: COLORS.mainBranch, message: "add README" },
    { id: "c3", label: "c3", col: 0, parents: ["c2"], color: COLORS.mainBranch, branchLabel: "main", message: "setup config" },
  ];

  const handleAnswer = (a) => {
    setAnswer(a);
    setShowFeedback(true);
    if (a === "parent") setTimeout(() => setPhase(1), 1200);
  };

  return (
    <div>
      <h2 style={{ fontFamily: fonts.mono, color: COLORS.accent, fontSize: 20, marginBottom: 4 }}>
        The Commit Graph
      </h2>
      <p style={{ color: COLORS.textMuted, fontSize: 14, lineHeight: 1.7, marginBottom: 20 }}>
        Before we can understand merge and rebase, we need to see what git is actually storing. Every commit in git is a <strong style={{ color: COLORS.text }}>snapshot</strong> of your project — not a diff, a full snapshot. And each commit points backward to its parent.
      </p>

      <div style={{ background: COLORS.bg, borderRadius: 12, padding: "16px 8px", border: `1px solid ${COLORS.border}`, marginBottom: 20 }}>
        <CommitGraph commits={commits} animateIn />
      </div>

      {phase === 0 && (
        <div>
          <p style={{ color: COLORS.text, fontSize: 14, marginBottom: 12 }}>
            Each circle is a commit. The lines show parent relationships. <strong style={{ color: COLORS.accent }}>Quick check:</strong> which direction do the arrows point?
          </p>
          <ChoiceButton
            onClick={() => handleAnswer("parent")}
            selected={answer === "parent"}
            correct={answer === "parent" && showFeedback}
            disabled={showFeedback}
          >
            Each commit points to its parent (backward in time)
          </ChoiceButton>
          <ChoiceButton
            onClick={() => handleAnswer("child")}
            selected={answer === "child"}
            incorrect={answer === "child" && showFeedback}
            disabled={showFeedback}
          >
            Each commit points to its child (forward in time)
          </ChoiceButton>
          {showFeedback && answer === "child" && (
            <Feedback type="incorrect">
              Actually, commits point <em>backward</em> to their parents. A commit knows where it came from, but a parent doesn't know about its children. This is why git can never "lose" history by appending — only by rewriting.
            </Feedback>
          )}
          {showFeedback && answer === "parent" && (
            <Feedback type="correct">
              Exactly. Commits point backward. This is fundamental — a parent has no idea what children exist. Keep this in mind; it's why rebase "rewrites history."
            </Feedback>
          )}
        </div>
      )}

      {phase === 1 && (
        <div style={{ animation: "fadeIn 0.5s ease" }}>
          <p style={{ color: COLORS.text, fontSize: 14, lineHeight: 1.7, marginBottom: 12 }}>
            One more crucial fact: each commit has a <strong style={{ color: COLORS.orange }}>hash</strong> (like <code style={{ color: COLORS.orange, fontFamily: fonts.mono, fontSize: 12 }}>a3f2b9c</code>) computed from its content, its parent's hash, the author, and the timestamp. Change <em>any</em> of those inputs, and you get a completely different hash — a different commit.
          </p>
          <Feedback type="info">
            This means: if you change a commit's parent, you haven't moved the commit — you've created a <em>brand new</em> commit. Remember this. It's the key to understanding rebase.
          </Feedback>
          <div style={{ marginTop: 16 }}>
            <Button onClick={onComplete}>Got it — show me branching →</Button>
          </div>
        </div>
      )}
    </div>
  );
}

// STEP 1: Branching divergence
function StepBranch({ onComplete }) {
  const [revealed, setRevealed] = useState(false);

  const commits = [
    { id: "c1", label: "c1", col: 0, parents: [], color: COLORS.mainBranch },
    { id: "c2", label: "c2", col: 0, parents: ["c1"], color: COLORS.mainBranch },
    { id: "c3", label: "c3", col: 0, parents: ["c2"], color: COLORS.mainBranch, message: "add auth" },
    { id: "c4", label: "c4", col: 0, parents: ["c3"], color: COLORS.mainBranch, branchLabel: "main", message: "fix typo" },
    { id: "f1", label: "f1", col: 1, parents: ["c2"], color: COLORS.featureBranch, message: "new navbar" },
    { id: "f2", label: "f2", col: 1, parents: ["f1"], color: COLORS.featureBranch, branchLabel: "feature", message: "add links" },
  ];

  return (
    <div>
      <h2 style={{ fontFamily: fonts.mono, color: COLORS.accent, fontSize: 20, marginBottom: 4 }}>
        When Branches Diverge
      </h2>
      <p style={{ color: COLORS.textMuted, fontSize: 14, lineHeight: 1.7, marginBottom: 20 }}>
        You branched off <code style={{ fontFamily: fonts.mono, color: COLORS.featureBranch }}>feature</code> from <code style={{ fontFamily: fonts.mono, color: COLORS.mainBranch }}>main</code> at commit <strong>c2</strong>. Since then, both branches have new commits. This is the <strong style={{ color: COLORS.text }}>divergence</strong> that merge and rebase both solve.
      </p>

      <div style={{ background: COLORS.bg, borderRadius: 12, padding: "16px 8px", border: `1px solid ${COLORS.border}`, marginBottom: 20 }}>
        <CommitGraph commits={commits} animateIn />
      </div>

      <p style={{ color: COLORS.text, fontSize: 14, marginBottom: 12 }}>
        The question is: <strong style={{ color: COLORS.accent }}>how do we combine these two lines of work?</strong> Git gives you two fundamentally different strategies. Let's see what each one actually does to this graph.
      </p>

      {!revealed ? (
        <Button onClick={() => setRevealed(true)}>Show me merge first →</Button>
      ) : (
        <div style={{ animation: "fadeIn 0.4s ease" }}>
          <Feedback type="info">
            Both merge and rebase start from this exact same diverged state. They just transform the graph in completely different ways. Let's start with the one you know — merge — and look under the hood.
          </Feedback>
          <div style={{ marginTop: 16 }}>
            <Button onClick={onComplete}>Let's go →</Button>
          </div>
        </div>
      )}
    </div>
  );
}

// STEP 2: Merge under the hood
function StepMerge({ onComplete }) {
  const [phase, setPhase] = useState(0);
  const [answer, setAnswer] = useState(null);
  const [showFeedback, setShowFeedback] = useState(false);

  const beforeCommits = [
    { id: "c1", label: "c1", col: 0, parents: [], color: COLORS.mainBranch },
    { id: "c2", label: "c2", col: 0, parents: ["c1"], color: COLORS.mainBranch },
    { id: "c3", label: "c3", col: 0, parents: ["c2"], color: COLORS.mainBranch, branchLabel: "main" },
    { id: "f1", label: "f1", col: 1, parents: ["c2"], color: COLORS.featureBranch },
    { id: "f2", label: "f2", col: 1, parents: ["f1"], color: COLORS.featureBranch, branchLabel: "feature" },
  ];

  const afterCommits = [
    { id: "c1", label: "c1", col: 0, parents: [], color: COLORS.mainBranch },
    { id: "c2", label: "c2", col: 0, parents: ["c1"], color: COLORS.mainBranch },
    { id: "c3", label: "c3", col: 0, parents: ["c2"], color: COLORS.mainBranch },
    { id: "f1", label: "f1", col: 1, parents: ["c2"], color: COLORS.featureBranch },
    { id: "f2", label: "f2", col: 1, parents: ["f1"], color: COLORS.featureBranch, branchLabel: "feature" },
    { id: "m1", label: "M", col: 0, parents: ["c3", "f2"], color: COLORS.mergeCommit, branchLabel: "main", message: "merge commit" },
  ];

  const handleQ1 = (a) => {
    setAnswer(a);
    setShowFeedback(true);
    if (a === "two") setTimeout(() => setPhase(1), 1500);
  };

  const handleQ2 = (a) => {
    setAnswer(a);
    setShowFeedback(true);
    if (a === "three-way") setTimeout(() => setPhase(2), 1500);
  };

  return (
    <div>
      <h2 style={{ fontFamily: fonts.mono, color: COLORS.mergeCommit, fontSize: 20, marginBottom: 4 }}>
        git merge — Under the Hood
      </h2>
      <p style={{ color: COLORS.textMuted, fontSize: 14, lineHeight: 1.7, marginBottom: 12 }}>
        You run <code style={{ fontFamily: fonts.mono, color: COLORS.text }}>git checkout main && git merge feature</code>. What actually happens?
      </p>

      {phase === 0 && (
        <div>
          <div style={{ background: COLORS.bg, borderRadius: 12, padding: "16px 8px", border: `1px solid ${COLORS.border}`, marginBottom: 16 }}>
            <CommitGraph commits={beforeCommits} animateIn />
          </div>
          <p style={{ color: COLORS.text, fontSize: 14, marginBottom: 12 }}>
            Git creates a new <strong style={{ color: COLORS.mergeCommit }}>merge commit</strong>. What's special about it?
          </p>
          <ChoiceButton onClick={() => handleQ1("two")} selected={answer === "two"} correct={answer === "two" && showFeedback} disabled={showFeedback}>
            It has two parents — it points to both branch tips
          </ChoiceButton>
          <ChoiceButton onClick={() => handleQ1("one")} selected={answer === "one"} incorrect={answer === "one" && showFeedback} disabled={showFeedback}>
            It has one parent, like any other commit
          </ChoiceButton>
          <ChoiceButton onClick={() => handleQ1("copy")} selected={answer === "copy"} incorrect={answer === "copy" && showFeedback} disabled={showFeedback}>
            It copies the feature commits onto main
          </ChoiceButton>
          {showFeedback && answer === "two" && (
            <Feedback type="correct">Yes! The merge commit is unique because it has <strong>two parents</strong>. This is the only type of commit in git that has more than one parent.</Feedback>
          )}
          {showFeedback && answer !== "two" && answer !== null && (
            <Feedback type="incorrect">Not quite. A merge commit is special precisely because it has <strong>two parents</strong> — one from each branch. No commits are copied or moved.</Feedback>
          )}
        </div>
      )}

      {phase === 1 && (
        <div style={{ animation: "fadeIn 0.5s ease" }}>
          <div style={{ background: COLORS.bg, borderRadius: 12, padding: "16px 8px", border: `1px solid ${COLORS.border}`, marginBottom: 16 }}>
            <CommitGraph commits={afterCommits} highlight={["m1"]} animateIn />
          </div>
          <p style={{ color: COLORS.text, fontSize: 14, marginBottom: 12 }}>
            See the <strong style={{ color: COLORS.mergeCommit }}>M</strong> commit? It has two parent lines — one to <strong>c3</strong> (main's tip) and one to <strong>f2</strong> (feature's tip). But how does git figure out the <em>content</em> of this merge commit?
          </p>
          <ChoiceButton onClick={() => handleQ2("three-way")} selected={answer === "three-way"} correct={answer === "three-way" && showFeedback} disabled={showFeedback}>
            Three-way merge: compare both tips against their common ancestor (c2)
          </ChoiceButton>
          <ChoiceButton onClick={() => handleQ2("diff")} selected={answer === "diff"} incorrect={answer === "diff" && showFeedback} disabled={showFeedback}>
            Apply the diff from feature on top of main
          </ChoiceButton>
          <ChoiceButton onClick={() => handleQ2("latest")} selected={answer === "latest"} incorrect={answer === "latest" && showFeedback} disabled={showFeedback}>
            Take whichever file was modified more recently
          </ChoiceButton>
          {showFeedback && answer === "three-way" && (
            <Feedback type="correct">Exactly! Git finds the <strong>merge base</strong> (the common ancestor, c2) and does a three-way comparison. For each file: if only one side changed it, take that change. If both sides changed the same lines, that's a <strong>conflict</strong>.</Feedback>
          )}
          {showFeedback && answer !== "three-way" && answer !== null && (
            <Feedback type="incorrect">Git uses a <strong>three-way merge</strong>. It finds the common ancestor (c2) and compares both branch tips against it. This lets git determine what each side actually changed — neither "latest wins" nor a simple diff.</Feedback>
          )}
        </div>
      )}

      {phase === 2 && (
        <div style={{ animation: "fadeIn 0.5s ease" }}>
          <div style={{ background: COLORS.bg, borderRadius: 12, padding: "16px 8px", border: `1px solid ${COLORS.border}`, marginBottom: 16 }}>
            <CommitGraph commits={afterCommits} highlight={["m1"]} />
          </div>
          <Feedback type="info">
            <strong>Key properties of merge:</strong><br />
            • No existing commits are changed — c1, c2, c3, f1, f2 all keep their hashes<br />
            • History is preserved exactly as it happened<br />
            • A new merge commit (M) is added with two parents<br />
            • The graph gets "wider" — you can see the branch topology
          </Feedback>
          <p style={{ color: COLORS.textMuted, fontSize: 13, marginTop: 16, marginBottom: 8 }}>
            Now let's see what rebase does differently...
          </p>
          <Button onClick={onComplete}>Show me rebase →</Button>
        </div>
      )}
    </div>
  );
}

// STEP 3: Rebase under the hood
function StepRebase({ onComplete }) {
  const [phase, setPhase] = useState(0);
  const [answer, setAnswer] = useState(null);
  const [showFeedback, setShowFeedback] = useState(false);

  const beforeCommits = [
    { id: "c1", label: "c1", col: 0, parents: [], color: COLORS.mainBranch },
    { id: "c2", label: "c2", col: 0, parents: ["c1"], color: COLORS.mainBranch },
    { id: "c3", label: "c3", col: 0, parents: ["c2"], color: COLORS.mainBranch, branchLabel: "main" },
    { id: "f1", label: "f1", col: 1, parents: ["c2"], color: COLORS.featureBranch },
    { id: "f2", label: "f2", col: 1, parents: ["f1"], color: COLORS.featureBranch, branchLabel: "feature" },
  ];

  const duringCommits = [
    { id: "c1", label: "c1", col: 0, parents: [], color: COLORS.mainBranch },
    { id: "c2", label: "c2", col: 0, parents: ["c1"], color: COLORS.mainBranch },
    { id: "c3", label: "c3", col: 0, parents: ["c2"], color: COLORS.mainBranch, branchLabel: "main" },
    { id: "f1", label: "f1", col: 1, parents: ["c2"], color: COLORS.textDim, message: "(orphaned)" },
    { id: "f2", label: "f2", col: 1, parents: ["f1"], color: COLORS.textDim, message: "(orphaned)" },
    { id: "f1p", label: "f1'", col: 0, parents: ["c3"], color: COLORS.rebasedCommit, message: "same changes, new commit" },
    { id: "f2p", label: "f2'", col: 0, parents: ["f1p"], color: COLORS.rebasedCommit, branchLabel: "feature", message: "same changes, new commit" },
  ];

  const afterCommits = [
    { id: "c1", label: "c1", col: 0, parents: [], color: COLORS.mainBranch },
    { id: "c2", label: "c2", col: 0, parents: ["c1"], color: COLORS.mainBranch },
    { id: "c3", label: "c3", col: 0, parents: ["c2"], color: COLORS.mainBranch, branchLabel: "main" },
    { id: "f1p", label: "f1'", col: 0, parents: ["c3"], color: COLORS.rebasedCommit },
    { id: "f2p", label: "f2'", col: 0, parents: ["f1p"], color: COLORS.rebasedCommit, branchLabel: "feature" },
  ];

  const handleQ = (a) => {
    setAnswer(a);
    setShowFeedback(true);
    if (a === "new") setTimeout(() => setPhase(1), 1500);
  };

  const handleQ2 = (a) => {
    setAnswer(a);
    setShowFeedback(true);
    if (a === "different") setTimeout(() => setPhase(2), 1500);
  };

  return (
    <div>
      <h2 style={{ fontFamily: fonts.mono, color: COLORS.rebasedCommit, fontSize: 20, marginBottom: 4 }}>
        git rebase — Under the Hood
      </h2>
      <p style={{ color: COLORS.textMuted, fontSize: 14, lineHeight: 1.7, marginBottom: 12 }}>
        You run <code style={{ fontFamily: fonts.mono, color: COLORS.text }}>git checkout feature && git rebase main</code>. Let's watch what happens.
      </p>

      {phase === 0 && (
        <div>
          <p style={{ color: COLORS.text, fontSize: 14, marginBottom: 8 }}>Starting state (same as before):</p>
          <div style={{ background: COLORS.bg, borderRadius: 12, padding: "16px 8px", border: `1px solid ${COLORS.border}`, marginBottom: 16 }}>
            <CommitGraph commits={beforeCommits} />
          </div>
          <p style={{ color: COLORS.text, fontSize: 14, marginBottom: 12 }}>
            Rebase says: "take the changes from f1 and f2, and replay them on top of main's tip (c3)." But from what you learned about hashes — what does "replay" actually mean?
          </p>
          <ChoiceButton onClick={() => handleQ("new")} selected={answer === "new"} correct={answer === "new" && showFeedback} disabled={showFeedback}>
            It creates brand new commits with the same changes but different parents (and thus different hashes)
          </ChoiceButton>
          <ChoiceButton onClick={() => handleQ("move")} selected={answer === "move"} incorrect={answer === "move" && showFeedback} disabled={showFeedback}>
            It moves the existing f1 and f2 commits to sit after c3
          </ChoiceButton>
          <ChoiceButton onClick={() => handleQ("copy")} selected={answer === "copy"} incorrect={answer === "copy" && showFeedback} disabled={showFeedback}>
            It creates exact copies of f1 and f2 with the same hashes
          </ChoiceButton>
          {showFeedback && answer === "new" && (
            <Feedback type="correct">
              Yes! Since the parent changes, the hash changes — so these are entirely new commits. That's why rebased commits are labeled <strong style={{ color: COLORS.rebasedCommit }}>f1'</strong> and <strong style={{ color: COLORS.rebasedCommit }}>f2'</strong> — same changes, different identity.
            </Feedback>
          )}
          {showFeedback && answer === "move" && (
            <Feedback type="incorrect">
              Remember: a commit's hash depends on its parent. If the parent changes, the hash changes. You can't "move" a commit — you can only create a new one with a different parent. The original still exists (for a while) in git's object store.
            </Feedback>
          )}
          {showFeedback && answer === "copy" && (
            <Feedback type="incorrect">
              Close — the changes are the same, but the hashes can't be the same because the parent hash is different. A commit's hash includes its parent's hash, so new parent = new hash = technically a different commit.
            </Feedback>
          )}
        </div>
      )}

      {phase === 1 && (
        <div style={{ animation: "fadeIn 0.5s ease" }}>
          <p style={{ color: COLORS.text, fontSize: 14, marginBottom: 8 }}>Here's what the graph looks like during the rebase:</p>
          <div style={{ background: COLORS.bg, borderRadius: 12, padding: "16px 8px", border: `1px solid ${COLORS.border}`, marginBottom: 16 }}>
            <CommitGraph commits={duringCommits} highlight={["f1p", "f2p"]} animateIn />
          </div>
          <p style={{ color: COLORS.text, fontSize: 14, marginBottom: 12 }}>
            The old <span style={{ color: COLORS.textDim }}>f1</span> and <span style={{ color: COLORS.textDim }}>f2</span> are <em>orphaned</em> — nothing points to them anymore. The new <strong style={{ color: COLORS.rebasedCommit }}>f1'</strong> and <strong style={{ color: COLORS.rebasedCommit }}>f2'</strong> sit on top of c3. Now: are f1 and f1' the "same" commit?
          </p>
          <ChoiceButton onClick={() => handleQ2("different")} selected={answer === "different"} correct={answer === "different" && showFeedback} disabled={showFeedback}>
            No — same changes, but different commits (different hashes)
          </ChoiceButton>
          <ChoiceButton onClick={() => handleQ2("same")} selected={answer === "same"} incorrect={answer === "same" && showFeedback} disabled={showFeedback}>
            Yes — they represent the same work, so they're the same commit
          </ChoiceButton>
          {showFeedback && answer === "different" && (
            <Feedback type="correct">
              Exactly. Same diff, different commit. This is why <strong>rebase rewrites history</strong> — it replaces old commits with new ones. The old ones linger in the reflog for ~30 days, then get garbage collected.
            </Feedback>
          )}
          {showFeedback && answer === "same" && (
            <Feedback type="incorrect">
              They carry the same changes, but to git, identity = hash. Different parent → different hash → different commit. This distinction is why "rewriting history" matters.
            </Feedback>
          )}
        </div>
      )}

      {phase === 2 && (
        <div style={{ animation: "fadeIn 0.5s ease" }}>
          <p style={{ color: COLORS.text, fontSize: 14, marginBottom: 8 }}>The final result after rebase — a clean, linear history:</p>
          <div style={{ background: COLORS.bg, borderRadius: 12, padding: "16px 8px", border: `1px solid ${COLORS.border}`, marginBottom: 16 }}>
            <CommitGraph commits={afterCommits} highlight={["f1p", "f2p"]} animateIn />
          </div>
          <Feedback type="info">
            <strong>Key properties of rebase:</strong><br />
            • Creates new commits — the originals are abandoned<br />
            • History becomes linear — it looks like feature was built on top of main all along<br />
            • No merge commit needed<br />
            • The graph stays "narrow" — one clean line
          </Feedback>
          <p style={{ color: COLORS.textMuted, fontSize: 13, marginTop: 16, marginBottom: 8 }}>
            Now that you've seen both — let's put them side by side...
          </p>
          <Button onClick={onComplete}>Compare them →</Button>
        </div>
      )}
    </div>
  );
}

// STEP 4: Side by side comparison
function StepCompare({ onComplete }) {
  const [revealed, setRevealed] = useState(false);

  const mergeGraph = [
    { id: "c1", label: "c1", col: 0, parents: [], color: COLORS.mainBranch },
    { id: "c2", label: "c2", col: 0, parents: ["c1"], color: COLORS.mainBranch },
    { id: "c3", label: "c3", col: 0, parents: ["c2"], color: COLORS.mainBranch },
    { id: "f1", label: "f1", col: 1, parents: ["c2"], color: COLORS.featureBranch },
    { id: "f2", label: "f2", col: 1, parents: ["f1"], color: COLORS.featureBranch },
    { id: "m1", label: "M", col: 0, parents: ["c3", "f2"], color: COLORS.mergeCommit, branchLabel: "main" },
  ];

  const rebaseGraph = [
    { id: "c1", label: "c1", col: 0, parents: [], color: COLORS.mainBranch },
    { id: "c2", label: "c2", col: 0, parents: ["c1"], color: COLORS.mainBranch },
    { id: "c3", label: "c3", col: 0, parents: ["c2"], color: COLORS.mainBranch },
    { id: "f1p", label: "f1'", col: 0, parents: ["c3"], color: COLORS.rebasedCommit },
    { id: "f2p", label: "f2'", col: 0, parents: ["f1p"], color: COLORS.rebasedCommit, branchLabel: "main" },
  ];

  return (
    <div>
      <h2 style={{ fontFamily: fonts.mono, color: COLORS.accent, fontSize: 20, marginBottom: 4 }}>
        Side by Side
      </h2>
      <p style={{ color: COLORS.textMuted, fontSize: 14, lineHeight: 1.7, marginBottom: 16 }}>
        Same starting point, same code changes, completely different graph shapes. Both produce a working result — but they tell different stories about how you got there.
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
        <div>
          <div style={{ fontFamily: fonts.mono, fontSize: 12, color: COLORS.mergeCommit, textAlign: "center", marginBottom: 8, fontWeight: 600 }}>
            git merge
          </div>
          <div style={{ background: COLORS.bg, borderRadius: 12, padding: "12px 4px", border: `1px solid ${COLORS.border}` }}>
            <CommitGraph commits={mergeGraph} compact />
          </div>
        </div>
        <div>
          <div style={{ fontFamily: fonts.mono, fontSize: 12, color: COLORS.rebasedCommit, textAlign: "center", marginBottom: 8, fontWeight: 600 }}>
            git rebase + merge
          </div>
          <div style={{ background: COLORS.bg, borderRadius: 12, padding: "12px 4px", border: `1px solid ${COLORS.border}` }}>
            <CommitGraph commits={rebaseGraph} compact />
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, fontSize: 13, color: COLORS.textMuted, lineHeight: 1.7 }}>
        <div style={{ padding: 12, borderRadius: 8, border: `1px solid ${COLORS.border}` }}>
          <div style={{ color: COLORS.mergeCommit, fontWeight: 600, marginBottom: 4, fontFamily: fonts.mono, fontSize: 12 }}>merge</div>
          Preserves true history — you can see exactly when and where the branch existed. Adds a merge commit. No commits are changed.
        </div>
        <div style={{ padding: 12, borderRadius: 8, border: `1px solid ${COLORS.border}` }}>
          <div style={{ color: COLORS.rebasedCommit, fontWeight: 600, marginBottom: 4, fontFamily: fonts.mono, fontSize: 12 }}>rebase</div>
          Creates a linear history — cleaner to read, easier to bisect. Rewrites commits. Original commits are replaced by new ones.
        </div>
      </div>

      {!revealed ? (
        <div style={{ marginTop: 20 }}>
          <Button onClick={() => setRevealed(true)}>Now test my understanding →</Button>
        </div>
      ) : (
        <div style={{ animation: "fadeIn 0.4s ease", marginTop: 16 }}>
          <Feedback type="info">
            Time to put it all together with a few challenges. Don't worry about getting them all right — the goal is to solidify your mental model.
          </Feedback>
          <div style={{ marginTop: 12 }}>
            <Button onClick={onComplete}>Let's go →</Button>
          </div>
        </div>
      )}
    </div>
  );
}

// STEP 5: Challenge questions
function StepChallenge({ onComplete }) {
  const [q, setQ] = useState(0);
  const [answer, setAnswer] = useState(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [score, setScore] = useState(0);

  const questions = [
    {
      question: "You rebase your feature branch onto main, then push. Your teammate, who also has the feature branch, does 'git pull'. What could go wrong?",
      options: [
        { id: "conflict", text: "They might get duplicate commits — the old ones (they had) and the new rebased ones (from the push) represent the same changes with different hashes" },
        { id: "nothing", text: "Nothing — git is smart enough to recognize rebased commits" },
        { id: "lost", text: "Their local changes are deleted" },
      ],
      correct: "conflict",
      feedback: {
        conflict: "Exactly right! Since rebase creates new commits, git sees them as unrelated to the old ones. Your teammate ends up with both sets — a mess of duplicated changes. This is why the golden rule is: never rebase commits that others have pulled.",
        nothing: "Unfortunately git can't recognize that the new commits are 'the same' as the old ones — they have different hashes. Your teammate ends up with duplicate commits.",
        lost: "Their changes aren't deleted, but something arguably worse happens: they get duplicate commits — both the old versions and the new rebased versions, because git sees them as unrelated.",
      },
    },
    {
      question: "When you rebase, each commit is replayed one at a time onto the new base. If a conflict occurs, where does it happen?",
      options: [
        { id: "each", text: "At each commit that conflicts — you might have to resolve conflicts multiple times, once per commit being replayed" },
        { id: "once", text: "Once, at the end, just like a merge conflict" },
        { id: "first", text: "At the first conflicting commit — then rebase stops permanently" },
      ],
      correct: "each",
      feedback: {
        each: "Right! Since rebase replays commits one by one, you might hit conflicts at multiple steps. This is a real trade-off — merge gives you one (potentially larger) conflict, rebase might give you several smaller ones.",
        once: "Actually, since rebase replays commits individually, you can hit conflicts at each step. You resolve, run 'git rebase --continue', and it moves to the next commit.",
        first: "It does pause at the first conflict, but it doesn't stop permanently. You resolve it, run 'git rebase --continue', and it replays the next commit — which might also conflict.",
      },
    },
    {
      question: "After running 'git rebase main' on your feature branch, you realize it was a mistake. Can you undo it?",
      options: [
        { id: "reflog", text: "Yes — the old commits still exist in the reflog; 'git reflog' shows the pre-rebase state and you can reset back to it" },
        { id: "no", text: "No — the old commits are permanently destroyed by rebase" },
        { id: "ctrl", text: "Only if you haven't closed your terminal yet" },
      ],
      correct: "reflog",
      feedback: {
        reflog: "Exactly! Git's reflog keeps a record of where HEAD pointed, and the orphaned commits still exist in the object store. Running 'git reset --hard ORIG_HEAD' or finding the pre-rebase entry in 'git reflog' will restore your branch. The old commits persist for ~30 days before garbage collection.",
        no: "Actually, they're not destroyed! Git's reflog and object store keep them around for ~30 days. You can always use 'git reflog' to find the pre-rebase state and reset back to it.",
        ctrl: "The terminal doesn't matter — git's reflog persists across sessions. The old commits exist in git's object store for ~30 days. 'git reflog' will show you the pre-rebase HEAD position.",
      },
    },
  ];

  const current = questions[q];

  const handleAnswer = (a) => {
    setAnswer(a);
    setShowFeedback(true);
    if (a === current.correct) setScore(s => s + 1);
  };

  const advance = () => {
    if (q < questions.length - 1) {
      setQ(q + 1);
      setAnswer(null);
      setShowFeedback(false);
    } else {
      onComplete();
    }
  };

  return (
    <div>
      <h2 style={{ fontFamily: fonts.mono, color: COLORS.accent, fontSize: 20, marginBottom: 4 }}>
        Challenge Round
      </h2>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
        <div style={{ fontFamily: fonts.mono, fontSize: 12, color: COLORS.textMuted }}>
          Question {q + 1} of {questions.length}
        </div>
        <div style={{ flex: 1, height: 3, background: COLORS.border, borderRadius: 2 }}>
          <div style={{ width: `${((q + (showFeedback ? 1 : 0)) / questions.length) * 100}%`, height: "100%", background: COLORS.accent, borderRadius: 2, transition: "width 0.4s ease" }} />
        </div>
        <div style={{ fontFamily: fonts.mono, fontSize: 12, color: COLORS.green }}>
          {score}/{q + (showFeedback ? 1 : 0)}
        </div>
      </div>

      <p style={{ color: COLORS.text, fontSize: 14, lineHeight: 1.7, marginBottom: 16 }}>
        {current.question}
      </p>

      {current.options.map((opt) => (
        <ChoiceButton
          key={opt.id}
          onClick={() => handleAnswer(opt.id)}
          selected={answer === opt.id}
          correct={answer === opt.id && showFeedback && opt.id === current.correct}
          incorrect={answer === opt.id && showFeedback && opt.id !== current.correct}
          disabled={showFeedback}
        >
          {opt.text}
        </ChoiceButton>
      ))}

      {showFeedback && (
        <div style={{ animation: "fadeIn 0.3s ease" }}>
          <Feedback type={answer === current.correct ? "correct" : "incorrect"}>
            {current.feedback[answer]}
          </Feedback>
          <div style={{ marginTop: 16 }}>
            <Button onClick={advance}>
              {q < questions.length - 1 ? "Next question →" : "See the golden rule →"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

// STEP 6: Golden rule + workflow
function StepGoldenRule({ onComplete }) {
  const [showSources, setShowSources] = useState(false);

  return (
    <div>
      <h2 style={{ fontFamily: fonts.mono, color: COLORS.orange, fontSize: 20, marginBottom: 4 }}>
        The Golden Rule of Rebase
      </h2>

      <div style={{
        background: "rgba(210,153,34,0.08)",
        border: `1.5px solid ${COLORS.orange}`,
        borderRadius: 12,
        padding: "20px 24px",
        marginBottom: 20,
        textAlign: "center",
      }}>
        <p style={{ color: COLORS.orange, fontSize: 18, fontFamily: fonts.mono, fontWeight: 700, margin: 0 }}>
          Never rebase commits that exist outside your local repository.
        </p>
        <p style={{ color: COLORS.textMuted, fontSize: 13, marginTop: 8, marginBottom: 0 }}>
          If anyone else has pulled those commits, rebase will cause duplicate history.
        </p>
      </div>

      <h3 style={{ fontFamily: fonts.mono, color: COLORS.text, fontSize: 15, marginBottom: 8 }}>A common workflow</h3>

      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 20 }}>
        {[
          { cmd: "git checkout feature", desc: "switch to your feature branch" },
          { cmd: "git rebase main", desc: "replay your work onto main's latest" },
          { cmd: "# resolve conflicts if any, then:", desc: "" },
          { cmd: "git checkout main", desc: "switch to main" },
          { cmd: "git merge feature", desc: "this is now a fast-forward merge!" },
        ].map((step, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "8px 12px",
              borderRadius: 6,
              background: step.desc ? COLORS.surface : "transparent",
            }}
          >
            <code style={{ fontFamily: fonts.mono, fontSize: 13, color: step.desc ? COLORS.accent : COLORS.textDim, flexShrink: 0 }}>
              {step.cmd}
            </code>
            {step.desc && (
              <span style={{ color: COLORS.textMuted, fontSize: 12 }}>
                ← {step.desc}
              </span>
            )}
          </div>
        ))}
      </div>

      <Feedback type="info">
        After rebasing, the merge becomes a <strong>fast-forward</strong> — main just moves its pointer forward along the linear history. No merge commit needed. This is why teams that prefer clean history use the "rebase then merge" workflow.
      </Feedback>

      <div style={{ marginTop: 24, paddingTop: 16, borderTop: `1px solid ${COLORS.border}` }}>
        <h3 style={{ fontFamily: fonts.mono, color: COLORS.text, fontSize: 15, marginBottom: 8 }}>When to use which?</h3>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div style={{ padding: 12, borderRadius: 8, border: `1px solid ${COLORS.mergeCommit}30`, background: `${COLORS.mergeCommit}08` }}>
            <div style={{ fontFamily: fonts.mono, fontSize: 12, color: COLORS.mergeCommit, fontWeight: 600, marginBottom: 6 }}>Use merge when:</div>
            <ul style={{ color: COLORS.textMuted, fontSize: 13, lineHeight: 1.7, margin: 0, paddingLeft: 16 }}>
              <li>Working on shared/public branches</li>
              <li>You want to preserve the true history</li>
              <li>You want a clear record of when work was integrated</li>
            </ul>
          </div>
          <div style={{ padding: 12, borderRadius: 8, border: `1px solid ${COLORS.rebasedCommit}30`, background: `${COLORS.rebasedCommit}08` }}>
            <div style={{ fontFamily: fonts.mono, fontSize: 12, color: COLORS.rebasedCommit, fontWeight: 600, marginBottom: 6 }}>Use rebase when:</div>
            <ul style={{ color: COLORS.textMuted, fontSize: 13, lineHeight: 1.7, margin: 0, paddingLeft: 16 }}>
              <li>Cleaning up a local feature branch before merging</li>
              <li>You want a linear, readable history</li>
              <li>Your commits haven't been pushed/shared</li>
            </ul>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 24 }}>
        <Button onClick={() => setShowSources(!showSources)} variant="ghost" small>
          {showSources ? "Hide" : "Show"} Sources & Further Reading
        </Button>
        {showSources && (
          <div style={{ marginTop: 12, padding: 16, borderRadius: 8, background: COLORS.surface, fontSize: 13, color: COLORS.textMuted, lineHeight: 1.8, animation: "fadeIn 0.3s ease" }}>
            <strong style={{ color: COLORS.text }}>Sources & Further Reading:</strong><br />
            • <em>Pro Git</em> by Scott Chacon & Ben Straub — Chapter 3: Git Branching (especially 3.6: Rebasing). Free at <span style={{ color: COLORS.accent }}>git-scm.com/book</span><br />
            • Official Git documentation: <span style={{ color: COLORS.accent }}>git-scm.com/docs/git-rebase</span>, <span style={{ color: COLORS.accent }}>git-scm.com/docs/git-merge</span><br />
            • Atlassian Git Tutorials: "Merging vs. Rebasing" — <span style={{ color: COLORS.accent }}>atlassian.com/git/tutorials/merging-vs-rebasing</span><br />
            • The Git internals model (commit objects, DAG structure) is described in <em>Pro Git</em> Chapter 10: Git Internals
          </div>
        )}
      </div>

      <div style={{ marginTop: 20 }}>
        <Button onClick={onComplete} variant="success">Finish lesson ✓</Button>
      </div>
    </div>
  );
}

// STEP 7: Summary
function StepSummary() {
  return (
    <div style={{ textAlign: "center" }}>
      <div style={{ fontSize: 48, marginBottom: 16 }}>🎯</div>
      <h2 style={{ fontFamily: fonts.mono, color: COLORS.green, fontSize: 22, marginBottom: 8 }}>
        Lesson Complete
      </h2>
      <p style={{ color: COLORS.textMuted, fontSize: 14, lineHeight: 1.7, maxWidth: 460, margin: "0 auto 24px" }}>
        You now have the mental model. Both merge and rebase combine diverged branches — merge preserves topology with a two-parent commit, rebase linearizes by replaying commits onto a new base (creating new commits with new hashes).
      </p>

      <div style={{
        display: "inline-block",
        textAlign: "left",
        background: COLORS.surface,
        borderRadius: 12,
        padding: "16px 24px",
        border: `1px solid ${COLORS.border}`,
      }}>
        <div style={{ fontFamily: fonts.mono, fontSize: 12, color: COLORS.textMuted, marginBottom: 8 }}>Key takeaways:</div>
        <div style={{ fontSize: 13, color: COLORS.text, lineHeight: 2 }}>
          <span style={{ color: COLORS.mainBranch }}>▸</span> Commits point backward to parents; hash = identity<br />
          <span style={{ color: COLORS.mergeCommit }}>▸</span> Merge creates a new commit with <strong>two parents</strong><br />
          <span style={{ color: COLORS.rebasedCommit }}>▸</span> Rebase creates <strong>new commits</strong> (new hashes) on a new base<br />
          <span style={{ color: COLORS.orange }}>▸</span> Never rebase commits others have pulled<br />
          <span style={{ color: COLORS.purple }}>▸</span> Rebase for clean local history → merge for integration
        </div>
      </div>
    </div>
  );
}

// ─── Main App ───────────────────────────────────────────────────
const STEPS = [
  { title: "Commit Graph", component: StepGraph },
  { title: "Divergence", component: StepBranch },
  { title: "Merge", component: StepMerge },
  { title: "Rebase", component: StepRebase },
  { title: "Compare", component: StepCompare },
  { title: "Challenge", component: StepChallenge },
  { title: "Golden Rule", component: StepGoldenRule },
  { title: "Summary", component: StepSummary },
];

export default function GitMergeRebase() {
  const [step, setStep] = useState(0);
  const containerRef = useRef(null);

  const advance = useCallback(() => {
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }, []);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [step]);

  const StepComponent = STEPS[step].component;

  return (
    <>
      <style>{`
        @import url('${style.fontImport}');
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
      <div
        ref={containerRef}
        style={{
          background: COLORS.bg,
          minHeight: "100vh",
          color: COLORS.text,
          fontFamily: fonts.body,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          padding: "0 16px",
          overflowY: "auto",
        }}
      >
        {/* Header */}
        <div style={{
          width: "100%",
          maxWidth: 640,
          padding: "20px 0 12px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: `1px solid ${COLORS.border}`,
          marginBottom: 24,
          position: "sticky",
          top: 0,
          background: COLORS.bg,
          zIndex: 10,
        }}>
          <div style={{ fontFamily: fonts.mono, fontSize: 13, color: COLORS.accent, fontWeight: 600 }}>
            git merge vs rebase
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            {STEPS.map((s, i) => (
              <div
                key={i}
                title={s.title}
                style={{
                  width: i <= step ? 24 : 8,
                  height: 4,
                  borderRadius: 2,
                  background: i <= step ? COLORS.accent : COLORS.border,
                  transition: "all 0.4s ease",
                  cursor: i <= step ? "pointer" : "default",
                }}
                onClick={() => i <= step && setStep(i)}
              />
            ))}
            <span style={{ fontFamily: fonts.mono, fontSize: 11, color: COLORS.textMuted, marginLeft: 8 }}>
              {step + 1}/{STEPS.length}
            </span>
          </div>
        </div>

        {/* Content */}
        <div style={{
          width: "100%",
          maxWidth: 640,
          paddingBottom: 60,
          animation: "fadeIn 0.4s ease",
        }}
          key={step}
        >
          <StepComponent onComplete={advance} />
        </div>
      </div>
    </>
  );
}
