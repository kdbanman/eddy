import { useState, useCallback, useRef } from "react";

// --- Markdown-lite renderer ---
const renderMd = (text) => {
  if (!text) return null;
  const lines = text.split("\n");
  const elements = [];
  let i = 0;
  let codeBlock = null;
  let codeLines = [];

  const inlineFormat = (str, ki = 0) => {
    const parts = [];
    const regex = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*]+\*)|(\[[^\]]+\]\([^)]+\))/g;
    let last = 0;
    let m;
    while ((m = regex.exec(str)) !== null) {
      if (m.index > last) parts.push(<span key={`${ki}-t-${last}`}>{str.slice(last, m.index)}</span>);
      if (m[1]) parts.push(<code key={`${ki}-c-${m.index}`} style={{ color: "#a3e635", background: "rgba(163,230,53,0.08)", padding: "1px 5px", borderRadius: 3, fontSize: "0.9em", fontFamily: "'Source Code Pro', monospace" }}>{m[1].slice(1, -1)}</code>);
      else if (m[2]) parts.push(<strong key={`${ki}-b-${m.index}`} style={{ color: "#e2e8f0", fontWeight: 600 }}>{m[2].slice(2, -2)}</strong>);
      else if (m[3]) parts.push(<em key={`${ki}-i-${m.index}`}>{m[3].slice(1, -1)}</em>);
      else if (m[4]) { const lt = m[4]; const ti = lt.indexOf("]("); parts.push(<a key={`${ki}-a-${m.index}`} href={lt.slice(ti + 2, -1)} target="_blank" rel="noreferrer" style={{ color: "#818cf8", textDecoration: "underline" }}>{lt.slice(1, ti)}</a>); }
      last = m.index + m[0].length;
    }
    if (last < str.length) parts.push(<span key={`${ki}-e`}>{str.slice(last)}</span>);
    return parts.length ? parts : str;
  };

  while (i < lines.length) {
    const line = lines[i];
    if (line.startsWith("```")) {
      if (codeBlock !== null) {
        elements.push(<pre key={`code-${i}`} style={{ background: "rgba(0,0,0,0.4)", borderRadius: 8, padding: "12px 16px", overflowX: "auto", fontFamily: "'Source Code Pro', monospace", fontSize: 12, lineHeight: 1.7, color: "#a3e635", border: "1px solid rgba(255,255,255,0.06)", margin: "12px 0" }}><code>{codeLines.join("\n")}</code></pre>);
        codeBlock = null; codeLines = [];
      } else { codeBlock = i; codeLines = []; }
      i++; continue;
    }
    if (codeBlock !== null) { codeLines.push(line); i++; continue; }
    if (line.startsWith("### ")) { elements.push(<h4 key={i} style={{ fontSize: 14, fontWeight: 700, color: "#e2e8f0", margin: "16px 0 6px" }}>{inlineFormat(line.slice(4), i)}</h4>); }
    else if (line.startsWith("## ")) { elements.push(<h3 key={i} style={{ fontSize: 16, fontWeight: 700, color: "#e2e8f0", margin: "18px 0 8px" }}>{inlineFormat(line.slice(3), i)}</h3>); }
    else if (line.startsWith("# ")) { elements.push(<h2 key={i} style={{ fontSize: 18, fontWeight: 700, color: "#f1f5f9", margin: "20px 0 8px" }}>{inlineFormat(line.slice(2), i)}</h2>); }
    else if (line.startsWith("- ") || line.startsWith("* ")) { elements.push(<div key={i} style={{ paddingLeft: 16, position: "relative", lineHeight: 1.7, margin: "3px 0" }}><span style={{ position: "absolute", left: 4, color: "#4b5563" }}>•</span>{inlineFormat(line.slice(2), i)}</div>); }
    else if (/^\d+\.\s/.test(line)) { const dot = line.indexOf(". "); elements.push(<div key={i} style={{ paddingLeft: 20, position: "relative", lineHeight: 1.7, margin: "3px 0" }}><span style={{ position: "absolute", left: 0, color: "#6b7280", fontWeight: 600, fontSize: 12 }}>{line.slice(0, dot + 1)}</span>{inlineFormat(line.slice(dot + 2), i)}</div>); }
    else if (line.startsWith("> ")) { elements.push(<div key={i} style={{ borderLeft: "3px solid rgba(163,230,53,0.3)", paddingLeft: 14, color: "#94a3b8", fontStyle: "italic", margin: "10px 0", lineHeight: 1.7 }}>{inlineFormat(line.slice(2), i)}</div>); }
    else if (line.trim() === "") { elements.push(<div key={i} style={{ height: 8 }} />); }
    else { elements.push(<p key={i} style={{ lineHeight: 1.7, margin: "4px 0" }}>{inlineFormat(line, i)}</p>); }
    i++;
  }
  if (codeBlock !== null) {
    elements.push(<pre key="code-end" style={{ background: "rgba(0,0,0,0.4)", borderRadius: 8, padding: "12px 16px", overflowX: "auto", fontFamily: "'Source Code Pro', monospace", fontSize: 12, lineHeight: 1.7, color: "#a3e635", border: "1px solid rgba(255,255,255,0.06)", margin: "12px 0" }}><code>{codeLines.join("\n")}</code></pre>);
  }
  return elements;
};

// --- Spinner ---
const Spinner = () => (
  <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "16px 0" }}>
    <div style={{ width: 18, height: 18, border: "2px solid rgba(163,230,53,0.15)", borderTop: "2px solid #a3e635", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
    <span style={{ color: "#6b7280", fontSize: 13 }}>Searching & thinking...</span>
    <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
  </div>
);

// --- Ask the Tutor ---
const buildSystemPrompt = (moduleTitle, moduleContent, moduleIndex) =>
`You are a Docker tutor embedded in an interactive lesson. The student knows Linux, bash/zsh, and VMs well but is building Docker intuition from first principles.

They are on module ${moduleIndex + 1}/6: "${moduleTitle}".

## Module content they've just studied:
${moduleContent}

## What they've learned so far (modules 1-${moduleIndex + 1}):
- Module 1 "The Big Lie": Containers ≠ VMs. No guest kernel. Container = process making real syscalls to host kernel. uname -r returns host kernel.
- Module 2 "Just a Process": Containers are host PIDs. PID namespace gives them their own PID 1. kill from host kills container.
- Module 3 "The Six Walls": 6 Linux namespaces (PID, MNT, NET, UTS, IPC, USER) + cgroups. clone() flags. --net=host skips NET namespace.
- Module 4 "Layers": Images = stacked read-only layers. Overlay filesystem. Copy-on-write writable layer per container. Shared base layers.
- Module 5 "docker run flags": Each flag maps to namespace config, cgroup limit, or overlay manipulation. Docker = orchestration.
- Module 6 "Derive Don't Memorize": Three truths: process + namespaces, image = layers, Docker = orchestration.

## Instructions:
- Answer concisely: 2-6 short paragraphs max. Be terse and technical.
- Use markdown: **bold**, \`code\`, code blocks, bullet lists where helpful.
- Ground answers in the mental model: containers = namespaced processes, images = overlay layers, Docker = orchestration.
- Reference kernel primitives (namespaces, cgroups, overlay2, clone(), mount --bind, iptables) when relevant.
- If you use web search, synthesize findings into the answer naturally.
- The student is sharp — no hand-holding, no fluff.`;

const AskTutor = ({ moduleTitle, moduleContent, moduleIndex }) => {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  // Proper multi-turn: array of { role: "user"|"assistant", content: string }
  const [messages, setMessages] = useState([]);
  const bottomRef = useRef(null);

  const ask = async () => {
    const q = input.trim();
    if (!q || loading) return;
    setInput("");
    setLoading(true);
    setError(null);

    // Build the full messages array for multi-turn conversation
    const apiMessages = [
      ...messages.map(m => ({ role: m.role, content: m.content })),
      { role: "user", content: q },
    ];

    const tryCall = async (useWebSearch) => {
      const body = {
        model: "claude-sonnet-4-20250514",
        max_tokens: 1024,
        system: buildSystemPrompt(moduleTitle, moduleContent, moduleIndex),
        messages: apiMessages,
      };
      if (useWebSearch) {
        body.tools = [{ type: "web_search_20250305", name: "web_search" }];
      }

      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errBody = await response.text();
        throw new Error(`API error ${response.status}: ${errBody.slice(0, 200)}`);
      }

      const data = await response.json();

      // Extract all text blocks (skip tool_use, tool_result, etc.)
      const textParts = data.content
        .filter(block => block.type === "text")
        .map(block => block.text);

      const answer = textParts.join("\n\n").trim();
      if (!answer) throw new Error("Empty response — try rephrasing?");
      return answer;
    };

    try {
      let answer;
      try {
        // Try with web search first
        answer = await tryCall(true);
      } catch (wsErr) {
        // Fall back to without web search
        console.warn("Web search call failed, retrying without:", wsErr.message);
        answer = await tryCall(false);
      }

      // Append both user and assistant turns to maintain multi-turn history
      setMessages(prev => [
        ...prev,
        { role: "user", content: q },
        { role: "assistant", content: answer },
      ]);

      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 120);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(); }
  };

  // Derive display pairs from messages
  const pairs = [];
  for (let i = 0; i < messages.length; i += 2) {
    if (messages[i] && messages[i + 1]) {
      pairs.push({ q: messages[i].content, a: messages[i + 1].content });
    }
  }

  return (
    <div style={{ marginTop: 36, borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: 24 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
        <div style={{
          width: 30, height: 30, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center",
          background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.2)", fontSize: 15, color: "#a5b4fc",
        }}>?</div>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#a5b4fc", letterSpacing: 0.5 }}>Ask the tutor</div>
          <div style={{ fontSize: 11, color: "#4b5563" }}>Follow-up on this module · web-grounded · multi-turn</div>
        </div>
        {pairs.length > 0 && (
          <button onClick={() => setMessages([])} style={{
            marginLeft: "auto", fontSize: 11, color: "#4b5563", background: "none",
            border: "1px solid rgba(255,255,255,0.06)", borderRadius: 6, padding: "4px 10px",
            cursor: "pointer",
          }}>Clear</button>
        )}
      </div>

      {/* Conversation history */}
      {pairs.map((pair, i) => (
        <div key={i} style={{ marginBottom: 20 }}>
          <div style={{
            padding: "10px 14px", background: "rgba(99,102,241,0.06)", borderRadius: "10px 10px 10px 2px",
            border: "1px solid rgba(99,102,241,0.12)", marginBottom: 10, fontSize: 14, color: "#c7d2fe", lineHeight: 1.6,
          }}>{pair.q}</div>
          <div style={{
            padding: "14px 18px", background: "rgba(255,255,255,0.02)", borderRadius: "10px 10px 2px 10px",
            border: "1px solid rgba(255,255,255,0.06)", fontSize: 14, color: "#94a3b8", lineHeight: 1.7,
          }}>{renderMd(pair.a)}</div>
        </div>
      ))}

      {loading && <Spinner />}
      {error && (
        <div style={{ padding: "10px 14px", background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.15)", borderRadius: 8, color: "#fca5a5", fontSize: 13, marginBottom: 12, lineHeight: 1.5 }}>
          {error}
        </div>
      )}

      <div ref={bottomRef} />

      {/* Input */}
      <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={pairs.length === 0
            ? "e.g. How does Docker networking route packets between containers?"
            : "Follow up..."}
          rows={2}
          style={{
            flex: 1, padding: "10px 14px", background: "rgba(0,0,0,0.3)", border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: 10, color: "#e2e8f0", fontSize: 14, fontFamily: "inherit", resize: "vertical",
            outline: "none", lineHeight: 1.5, minHeight: 44,
          }}
          onFocus={(e) => { e.target.style.borderColor = "rgba(99,102,241,0.4)"; }}
          onBlur={(e) => { e.target.style.borderColor = "rgba(255,255,255,0.08)"; }}
        />
        <button
          onClick={ask}
          disabled={!input.trim() || loading}
          style={{
            padding: "10px 18px", background: input.trim() && !loading ? "rgba(99,102,241,0.15)" : "rgba(255,255,255,0.02)",
            border: `1px solid ${input.trim() && !loading ? "rgba(99,102,241,0.3)" : "rgba(255,255,255,0.06)"}`,
            borderRadius: 10, color: input.trim() && !loading ? "#a5b4fc" : "#374151",
            cursor: input.trim() && !loading ? "pointer" : "default", fontSize: 13, fontWeight: 600,
            transition: "all 0.2s", whiteSpace: "nowrap", height: 44,
          }}
        >Ask</button>
      </div>
    </div>
  );
};

// --- Shared UI Components ---
const QuizOption = ({ text, selected, correct, revealed, onClick, letter }) => {
  let bg = "rgba(255,255,255,0.03)";
  let border = "1px solid rgba(255,255,255,0.08)";
  let textColor = "#cbd5e1";
  if (selected && !revealed) { bg = "rgba(99,102,241,0.15)"; border = "1px solid rgba(99,102,241,0.4)"; textColor = "#a5b4fc"; }
  if (revealed && selected && correct) { bg = "rgba(34,197,94,0.12)"; border = "1px solid rgba(34,197,94,0.4)"; textColor = "#86efac"; }
  if (revealed && selected && !correct) { bg = "rgba(239,68,68,0.12)"; border = "1px solid rgba(239,68,68,0.4)"; textColor = "#fca5a5"; }
  if (revealed && !selected && correct) { bg = "rgba(34,197,94,0.06)"; border = "1px solid rgba(34,197,94,0.2)"; textColor = "#86efac"; }
  return (
    <button onClick={onClick} disabled={revealed} style={{
      display: "flex", alignItems: "flex-start", gap: 12, padding: "12px 16px", background: bg,
      border, borderRadius: 10, cursor: revealed ? "default" : "pointer", width: "100%",
      textAlign: "left", transition: "all 0.2s", marginBottom: 8, opacity: revealed && !selected && !correct ? 0.5 : 1,
    }}>
      <span style={{ fontFamily: "'Source Code Pro', monospace", fontSize: 12, color: textColor,
        minWidth: 22, height: 22, display: "flex", alignItems: "center", justifyContent: "center",
        border: `1px solid ${textColor}33`, borderRadius: 6, flexShrink: 0, marginTop: 1 }}>{letter}</span>
      <span style={{ color: textColor, fontSize: 14, lineHeight: 1.5 }}>{text}</span>
    </button>
  );
};

const Quiz = ({ question, options, correctIndex, explanation, onComplete }) => {
  const [selected, setSelected] = useState(null);
  const [revealed, setRevealed] = useState(false);
  const letters = ["A", "B", "C", "D"];
  return (
    <div style={{ margin: "24px 0", padding: 24, background: "rgba(99,102,241,0.04)", border: "1px solid rgba(99,102,241,0.12)", borderRadius: 14 }}>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 2, color: "#818cf8", marginBottom: 12, textTransform: "uppercase" }}>Check your understanding</div>
      <div style={{ fontSize: 15, color: "#e2e8f0", marginBottom: 18, lineHeight: 1.6 }}>{question}</div>
      {options.map((opt, i) => (
        <QuizOption key={i} text={opt} letter={letters[i]} selected={selected === i}
          correct={i === correctIndex} revealed={revealed} onClick={() => { if (!revealed) setSelected(i); }} />
      ))}
      {!revealed && selected !== null && (
        <button onClick={() => { setRevealed(true); if (onComplete) onComplete(selected === correctIndex); }} style={{
          marginTop: 8, padding: "10px 28px", background: "rgba(99,102,241,0.2)",
          border: "1px solid rgba(99,102,241,0.4)", borderRadius: 8, color: "#a5b4fc",
          cursor: "pointer", fontSize: 14, fontWeight: 500,
        }}>Check</button>
      )}
      {revealed && (
        <div style={{
          marginTop: 16, padding: 16, background: selected === correctIndex ? "rgba(34,197,94,0.06)" : "rgba(239,68,68,0.06)",
          border: `1px solid ${selected === correctIndex ? "rgba(34,197,94,0.15)" : "rgba(239,68,68,0.15)"}`,
          borderRadius: 10, fontSize: 14, lineHeight: 1.6, color: "#cbd5e1"
        }}>
          <span style={{ fontWeight: 600, color: selected === correctIndex ? "#86efac" : "#fca5a5" }}>
            {selected === correctIndex ? "Exactly right." : "Not quite."}
          </span>{" "}{explanation}
        </div>
      )}
    </div>
  );
};

const Insight = ({ children }) => (
  <div style={{ margin: "20px 0", padding: "16px 20px", borderLeft: "3px solid #a3e635", background: "rgba(163,230,53,0.04)", borderRadius: "0 10px 10px 0", fontSize: 14, lineHeight: 1.7, color: "#d1d5db" }}>{children}</div>
);

const SectionTitle = ({ children, sub }) => (
  <div style={{ marginBottom: sub ? 12 : 20, marginTop: sub ? 24 : 0 }}>
    <h2 style={{ fontSize: sub ? 18 : 22, fontWeight: 700, color: "#f1f5f9", margin: 0, lineHeight: 1.3 }}>{children}</h2>
  </div>
);

const NavButton = ({ onClick, label }) => (
  <button onClick={onClick} style={{
    marginTop: 8, padding: "12px 24px", background: "rgba(163,230,53,0.1)",
    border: "1px solid rgba(163,230,53,0.3)", borderRadius: 10, color: "#a3e635",
    cursor: "pointer", fontSize: 14, fontWeight: 600, transition: "all 0.2s",
  }}>{label}</button>
);

// ===== MODULE CONTENT (markdown for tutor context) =====
const MC = [
`# The Big Lie — Containers ≠ VMs
VM stack: Real Hardware → Host Kernel → Hypervisor → Virtual Hardware → Guest Kernel → Guest Libraries → App. A VM emulates an entire computer with its own kernel.
Container stack: Real Hardware → Host Kernel (shared!) → namespaces + cgroups → Bundled Libraries → App. A container is just a process on the host. No guest kernel. No virtual hardware. The host kernel runs code directly — just hides things using namespaces and limits with cgroups.
Key insight: A VM lies by emulating hardware. A container lies by hiding parts of the host OS. Container processes make real syscalls to the real host kernel. No translation layer. Containers start in milliseconds because there's nothing to boot. uname -r inside a container returns the host kernel version.`,

`# Just a Process — PIDs & Process Trees
docker run nginx triggers: dockerd → containerd → clone() with namespace flags. Host kernel creates a normal process (e.g. PID 4832), child of containerd. Inside the container, nginx sees itself as PID 1 — PID namespace creates isolated number space. kill 4832 from host kills the container. "Stopping a container" = killing a process. "Container logs" = stdout/stderr. "Container CPU" = process CPU time.`,

`# The Six Walls — Linux Namespaces
Six namespaces: PID (process IDs), MNT (filesystem mounts), NET (network stack), UTS (hostname), IPC (shared memory/semaphores), USER (uid/gid mapping). clone() accepts CLONE_NEWPID | CLONE_NEWNET | CLONE_NEWNS etc. cgroups add resource limits on top. Namespaces = "what can you see?" Cgroups = "how much can you use?" --net=host skips NET namespace. --pid=host skips PID namespace. These flags remove walls.`,

`# Layers — Overlay Filesystems
Docker image = stack of read-only filesystem layers. Each Dockerfile instruction = one layer. At runtime, Docker adds thin writable layer on top using overlay filesystem. Copy-on-write: modifying a lower-layer file copies it to writable layer first. Layers are shared: 20 containers using alpine:3.18 share that base layer on disk. Each container has its own writable layer — changes in one are invisible to others.`,

`# Decoding docker run — Flag → Kernel Primitive
docker run -d --name web -p 8080:80 -v /data:/app/data -e DB_HOST=10.0.0.5 --memory=512m nginx:alpine
-d = daemonize. -p 8080:80 = iptables DNAT. -v = bind mount (mount --bind), punches hole in MNT namespace. -e = process env var. --memory=512m = cgroup memory.max. Image = overlay layers + writable layer mounted as root. Every flag = namespace config OR cgroup limit OR overlay manipulation.`,

`# Final Challenge — Derive, Don't Memorize
Three truths: 1) A container is a host process with namespace isolation. 2) An image is a stack of read-only filesystem layers. 3) Docker is orchestration — the kernel does the actual work.`
];

// ===== NAMESPACE DATA =====
const nsData = [
  { name: "PID", key: "pid", color: "#818cf8", desc: "Isolates process ID number space",
    on: "Container sees its own PID 1. Can't see host processes.", off: "Process shares host PID space.",
    example: ["PID   CMD", " 1    nginx", " 12   nginx: worker"], exampleOff: ["PID   CMD", " 1    systemd", " 234  sshd", " 891  dockerd", "4832  nginx"] },
  { name: "MNT", key: "mnt", color: "#a3e635", desc: "Isolates filesystem mount points",
    on: "Container sees only its image's filesystem. Host's /etc, /home invisible.", off: "Process sees entire host filesystem.",
    example: ["/            (overlay)", "/etc/nginx/  (from image)", "/var/log/    (from image)"], exampleOff: ["/            (host root)", "/home/you/   (your files)", "/etc/        (host config)"] },
  { name: "NET", key: "net", color: "#f472b6", desc: "Isolates the network stack",
    on: "Own interfaces, IP, port space. Port 80 inside ≠ port 80 on host.", off: "Shares host network directly.",
    example: ["eth0: 172.17.0.2/16", "lo:   127.0.0.1", "Listening: :80"], exampleOff: ["eth0: 192.168.1.50/24", "lo:   127.0.0.1", "Listening: :80 (conflicts!)"] },
  { name: "UTS", key: "uts", color: "#fb923c", desc: "Isolates hostname and domain name",
    on: "Container has its own hostname.", off: "Sees host's real hostname.",
    example: ["hostname: a3f8bc21d044"], exampleOff: ["hostname: my-workstation"] },
  { name: "IPC", key: "ipc", color: "#22d3ee", desc: "Isolates inter-process communication",
    on: "Only share memory with sibling processes.", off: "Access any shared memory segment on host.",
    example: ["shm: isolated (256MB)", "semaphores: container-only"], exampleOff: ["shm: host-shared", "semaphores: global"] },
  { name: "USER", key: "user", color: "#c084fc", desc: "Isolates user and group IDs",
    on: "Root (UID 0) inside maps to unprivileged user on host.", off: "UID 0 in container IS UID 0 on host ⚠️",
    example: ["container: root (uid 0)", "→ host: nobody (uid 65534)"], exampleOff: ["container: root (uid 0)", "→ host: root (uid 0) ⚠️"] },
];


// ===== LESSONS =====
const Lesson1 = ({ onNext }) => {
  const [vmEx, setVmEx] = useState(false);
  const [cEx, setCEx] = useState(false);
  const show = vmEx && cEx;
  return (
    <div>
      <SectionTitle>The Big Lie</SectionTitle>
      <p style={{ color: "#94a3b8", lineHeight: 1.8, fontSize: 15, marginBottom: 20 }}>You already know VMs well. So let's start there — and then break the analogy that's been confusing you.</p>
      <p style={{ color: "#cbd5e1", lineHeight: 1.8, fontSize: 15, marginBottom: 24 }}>Tap each architecture to expand it, then compare what's actually happening:</p>
      <div style={{ display: "flex", gap: 16, marginBottom: 24, flexWrap: "wrap" }}>
        <button onClick={() => setVmEx(!vmEx)} style={{ flex: "1 1 260px", padding: 20, background: vmEx ? "rgba(99,102,241,0.08)" : "rgba(255,255,255,0.02)", border: `1px solid ${vmEx ? "rgba(99,102,241,0.3)" : "rgba(255,255,255,0.06)"}`, borderRadius: 12, cursor: "pointer", textAlign: "left", transition: "all 0.3s" }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#818cf8", letterSpacing: 1, marginBottom: 12 }}>VIRTUAL MACHINE</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {["Your App", "Guest OS Libraries", "Guest Kernel (full Linux)", "Virtual Hardware (CPU, RAM, NIC)", "Hypervisor (KVM / VirtualBox)", "Host Kernel", "Real Hardware"].map((layer, i) => (
              <div key={i} style={{ padding: "8px 12px", borderRadius: 6, fontSize: 12, fontFamily: "monospace", textAlign: "center", color: i <= 3 ? "#fca5a5" : "#94a3b8", background: i <= 3 ? "rgba(239,68,68,0.08)" : "rgba(255,255,255,0.03)", border: `1px solid ${i <= 3 ? "rgba(239,68,68,0.15)" : "rgba(255,255,255,0.05)"}`, opacity: vmEx ? 1 : (i <= 1 ? 1 : 0.4), maxHeight: vmEx ? 50 : (i <= 1 ? 50 : 0), overflow: "hidden", transition: "all 0.4s ease" }}>{layer}</div>
            ))}
          </div>
          {vmEx && <div style={{ marginTop: 14, fontSize: 13, color: "#94a3b8", lineHeight: 1.6 }}>A VM <strong style={{ color: "#e2e8f0" }}>emulates an entire computer</strong>. Your app runs on its own kernel, its own virtual hardware. The hypervisor translates hardware calls.</div>}
        </button>
        <button onClick={() => setCEx(!cEx)} style={{ flex: "1 1 260px", padding: 20, background: cEx ? "rgba(163,230,53,0.06)" : "rgba(255,255,255,0.02)", border: `1px solid ${cEx ? "rgba(163,230,53,0.25)" : "rgba(255,255,255,0.06)"}`, borderRadius: 12, cursor: "pointer", textAlign: "left", transition: "all 0.3s" }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#a3e635", letterSpacing: 1, marginBottom: 12 }}>CONTAINER</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {["Your App", "Bundled Libraries", "── namespaces + cgroups ──", "Host Kernel (shared!)", "Real Hardware"].map((layer, i) => (
              <div key={i} style={{ padding: "8px 12px", borderRadius: 6, fontSize: 12, fontFamily: "monospace", textAlign: "center", color: i <= 1 ? "#86efac" : (i === 2 ? "#facc15" : "#94a3b8"), background: i <= 1 ? "rgba(34,197,94,0.08)" : (i === 2 ? "rgba(250,204,21,0.06)" : "rgba(255,255,255,0.03)"), border: `1px solid ${i <= 1 ? "rgba(34,197,94,0.15)" : (i === 2 ? "rgba(250,204,21,0.2)" : "rgba(255,255,255,0.05)")}`, opacity: cEx ? 1 : (i <= 1 ? 1 : 0.4), maxHeight: cEx ? 50 : (i <= 1 ? 50 : 0), overflow: "hidden", transition: "all 0.4s ease" }}>{layer}</div>
            ))}
          </div>
          {cEx && <div style={{ marginTop: 14, fontSize: 13, color: "#94a3b8", lineHeight: 1.6 }}>A container is <strong style={{ color: "#e2e8f0" }}>just a process on the host</strong>. No guest kernel. No virtual hardware. The host kernel runs your code directly — it just <em>hides things</em> using namespaces and limits with cgroups.</div>}
        </button>
      </div>
      {show && (
        <>
          <Insight>
            <strong style={{ color: "#a3e635" }}>The foundational insight:</strong> A VM lies by <em>emulating hardware</em>. A container lies by <em>hiding parts of the host OS</em>. The container's process makes real syscalls to the real host kernel. No translation layer. This is why containers start in milliseconds — there's nothing to boot.
          </Insight>
          <Quiz
            question="You run 'uname -r' inside a container. What kernel version do you see?"
            options={["The kernel compiled into the container image", "The host machine's kernel version", "A Docker-specific virtual kernel version", "It depends on the container's OS (Ubuntu, Alpine, etc.)"]}
            correctIndex={1}
            explanation={<span>Since there's no guest kernel, <code style={{ color: "#a3e635" }}>uname -r</code> goes straight to the host kernel via syscall. The container image's OS label only determines which <em>userland libraries</em> are available.</span>}
          />
          <NavButton onClick={onNext} label="Next: Just a Process →" />
          <AskTutor moduleTitle="The Big Lie" moduleContent={MC[0]} moduleIndex={0} />
        </>
      )}
    </div>
  );
};

const Lesson2 = ({ onNext }) => {
  const [step, setStep] = useState(0);
  const hostProcs = [
    { pid: 1, name: "systemd", indent: 0 }, { pid: 234, name: "sshd", indent: 1 },
    { pid: 891, name: "dockerd", indent: 1 }, { pid: 1024, name: "containerd", indent: 2 },
  ];
  return (
    <div>
      <SectionTitle>Just a Process</SectionTitle>
      <p style={{ color: "#94a3b8", lineHeight: 1.8, fontSize: 15, marginBottom: 20 }}>
        When you run <code style={{ color: "#a3e635", background: "rgba(163,230,53,0.08)", padding: "2px 6px", borderRadius: 4 }}>docker run nginx</code>, no virtual machine spins up. The Docker daemon asks the kernel to start a normal process — then wraps it in isolation.
      </p>
      <p style={{ color: "#cbd5e1", lineHeight: 1.8, fontSize: 15, marginBottom: 20 }}>Step through what happens:</p>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 20 }}>
        <div style={{ flex: "1 1 280px", padding: 16, background: "rgba(0,0,0,0.3)", borderRadius: 10, border: "1px solid rgba(255,255,255,0.06)" }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "#6b7280", letterSpacing: 1.5, marginBottom: 12 }}>HOST: <span style={{ color: "#94a3b8" }}>ps auxf</span></div>
          {hostProcs.map((p, i) => (
            <div key={i} style={{ paddingLeft: p.indent * 20, fontFamily: "monospace", fontSize: 13, color: "#94a3b8", lineHeight: 2 }}>
              {p.indent > 0 && <span style={{ color: "#4b5563" }}>└─ </span>}
              <span style={{ color: "#6b7280" }}>{p.pid}</span> {p.name}
            </div>
          ))}
          <div style={{ paddingLeft: 60, fontFamily: "monospace", fontSize: 13, lineHeight: 2, color: step >= 1 ? "#a3e635" : "transparent", transition: "all 0.5s" }}>
            <span style={{ color: "#4b5563" }}>└─ </span>
            <span style={{ color: step >= 1 ? "#a3e635" : "transparent" }}>4832</span>{" "}
            <span style={{ color: step >= 1 ? "#86efac" : "transparent" }}>nginx</span>
            {step >= 1 && <span style={{ color: "#6b7280", fontSize: 11 }}> ← the container</span>}
          </div>
        </div>
        <div style={{ flex: "1 1 280px", padding: 16, background: "rgba(0,0,0,0.3)", borderRadius: 10, border: `1px solid ${step >= 2 ? "rgba(163,230,53,0.15)" : "rgba(255,255,255,0.06)"}`, opacity: step >= 2 ? 1 : 0.3, transition: "all 0.5s" }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "#6b7280", letterSpacing: 1.5, marginBottom: 12 }}>INSIDE CONTAINER: <span style={{ color: "#94a3b8" }}>ps aux</span></div>
          {step >= 2 && (
            <div style={{ fontFamily: "monospace", fontSize: 13, color: "#a3e635", lineHeight: 2 }}>
              <span style={{ color: "#a3e635" }}>1</span>{" "}
              <span style={{ color: "#86efac" }}>nginx</span>
              <span style={{ color: "#6b7280", fontSize: 11 }}> ← thinks it's PID 1!</span>
            </div>
          )}
        </div>
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        {["1. docker run nginx", "2. Host sees PID 4832", "3. Inside: PID 1"].map((label, i) => (
          <button key={i} onClick={() => setStep(i)} style={{
            padding: "8px 14px", borderRadius: 8, fontSize: 12, cursor: "pointer",
            background: step === i ? "rgba(163,230,53,0.12)" : "rgba(255,255,255,0.03)",
            border: `1px solid ${step === i ? "rgba(163,230,53,0.3)" : "rgba(255,255,255,0.06)"}`,
            color: step === i ? "#a3e635" : "#6b7280", transition: "all 0.2s",
          }}>{label}</button>
        ))}
      </div>
      {step === 0 && <p style={{ color: "#94a3b8", fontSize: 14, lineHeight: 1.7 }}>You type the command. <code style={{ color: "#a3e635" }}>dockerd</code> calls <code style={{ color: "#a3e635" }}>containerd</code>, which calls the Linux <code style={{ color: "#a3e635" }}>clone()</code> syscall with special namespace flags.</p>}
      {step === 1 && <p style={{ color: "#94a3b8", fontSize: 14, lineHeight: 1.7 }}>The host kernel creates a normal process. PID 4832. It's right there in the process tree. You could <code style={{ color: "#a3e635" }}>kill 4832</code> from the host and the container would die. Because it <em>is</em> PID 4832.</p>}
      {step >= 2 && (
        <>
          <p style={{ color: "#94a3b8", fontSize: 14, lineHeight: 1.7 }}>But <em>inside</em> the container, nginx sees itself as PID 1. It can't see systemd, sshd, dockerd — the PID <strong style={{ color: "#e2e8f0" }}>namespace</strong> creates an isolated number space. Same process, different point of view.</p>
          <Insight><strong style={{ color: "#a3e635" }}>Derive from this:</strong> "Stopping a container" = killing a process. "Container logs" = stdout/stderr. "Container CPU" = that process's CPU time. No abstraction layer — just Linux process mechanics you already know.</Insight>
          <Quiz question="You're on the host and run 'kill -9 4832'. What happens to the container?" options={["Nothing — container has its own process space", "The container crashes — you just killed its main process", "Docker intercepts and gracefully shuts down", "The PID gets translated due to namespace"]} correctIndex={1} explanation={<span>No protection layer. PID 4832 on the host IS the container's main process. <code style={{ color: "#a3e635" }}>kill -9</code> kills it dead. Docker notices the process exited and updates status.</span>} />
          <NavButton onClick={onNext} label="Next: The Six Walls →" />
          <AskTutor moduleTitle="Just a Process" moduleContent={MC[1]} moduleIndex={1} />
        </>
      )}
    </div>
  );
};

const Lesson3 = ({ onNext }) => {
  const [active, setActive] = useState({});
  const toggle = (k) => setActive(prev => ({ ...prev, [k]: !prev[k] }));
  const allOn = Object.keys(active).filter(k => active[k]).length;
  return (
    <div>
      <SectionTitle>The Six Walls</SectionTitle>
      <p style={{ color: "#94a3b8", lineHeight: 1.8, fontSize: 15, marginBottom: 8 }}>Linux namespaces are the <em>entire</em> mechanism behind container isolation. No Docker magic — just six kernel features that each hide one aspect of the host.</p>
      <p style={{ color: "#cbd5e1", lineHeight: 1.8, fontSize: 15, marginBottom: 24 }}>Toggle each namespace on. Think of each as a one-way mirror: the host can still see in, but the process can't see out.</p>
      <div style={{ display: "grid", gap: 10, marginBottom: 24 }}>
        {nsData.map((ns) => {
          const isOn = active[ns.key];
          return (
            <button key={ns.key} onClick={() => toggle(ns.key)} style={{
              padding: "14px 18px", background: isOn ? `${ns.color}08` : "rgba(255,255,255,0.02)",
              border: `1px solid ${isOn ? `${ns.color}40` : "rgba(255,255,255,0.06)"}`,
              borderRadius: 10, cursor: "pointer", textAlign: "left", transition: "all 0.3s",
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: isOn ? 10 : 0, flexWrap: "wrap", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontFamily: "monospace", fontSize: 13, fontWeight: 700, color: ns.color, background: `${ns.color}15`, padding: "3px 8px", borderRadius: 5, letterSpacing: 1 }}>{ns.name}</span>
                  <span style={{ fontSize: 13, color: "#94a3b8" }}>{ns.desc}</span>
                </div>
                <span style={{ fontSize: 11, fontWeight: 700, color: isOn ? "#a3e635" : "#6b7280", background: isOn ? "rgba(163,230,53,0.1)" : "rgba(255,255,255,0.03)", padding: "3px 10px", borderRadius: 20, border: `1px solid ${isOn ? "rgba(163,230,53,0.2)" : "rgba(255,255,255,0.06)"}`, minWidth: 38, textAlign: "center" }}>{isOn ? "ON" : "OFF"}</span>
              </div>
              {isOn && (
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 8 }}>
                  <div style={{ flex: "1 1 200px" }}>
                    <div style={{ fontSize: 10, color: "#6b7280", letterSpacing: 1, marginBottom: 6, fontWeight: 700 }}>CONTAINER SEES</div>
                    <div style={{ background: "rgba(0,0,0,0.3)", borderRadius: 6, padding: 10, fontFamily: "monospace", fontSize: 11 }}>{ns.example.map((l, i) => <div key={i} style={{ color: ns.color, lineHeight: 1.8 }}>{l}</div>)}</div>
                    <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 8, lineHeight: 1.5 }}>{ns.on}</div>
                  </div>
                  <div style={{ flex: "1 1 200px" }}>
                    <div style={{ fontSize: 10, color: "#6b7280", letterSpacing: 1, marginBottom: 6, fontWeight: 700 }}>WITHOUT NAMESPACE</div>
                    <div style={{ background: "rgba(0,0,0,0.3)", borderRadius: 6, padding: 10, fontFamily: "monospace", fontSize: 11 }}>{ns.exampleOff.map((l, i) => <div key={i} style={{ color: "#6b7280", lineHeight: 1.8 }}>{l}</div>)}</div>
                    <div style={{ fontSize: 12, color: "#6b7280", marginTop: 8, lineHeight: 1.5 }}>{ns.off}</div>
                  </div>
                </div>
              )}
            </button>
          );
        })}
      </div>
      {allOn >= 4 ? (
        <>
          <Insight><strong style={{ color: "#a3e635" }}>See the pattern?</strong> Each namespace hides one "axis." Turn them all on → a process that can't see host processes, filesystems, network, hostname, shared memory, or UIDs. That's a container. <code style={{ color: "#a3e635" }}>clone()</code> accepts flags like <code style={{ color: "#a3e635" }}>CLONE_NEWPID | CLONE_NEWNET | CLONE_NEWNS</code>.</Insight>
          <p style={{ color: "#94a3b8", lineHeight: 1.8, fontSize: 14, marginBottom: 8 }}>And <strong style={{ color: "#e2e8f0" }}>cgroups</strong> add resource limits. Namespaces = "what can you see?" Cgroups = "how much can you use?"</p>
          <Quiz question="You run a container with '--net=host'. What does this mean at the namespace level?" options={["Docker creates a special bridge network", "Container doesn't get a NET namespace — uses host network directly", "Container gets a NET namespace configured to mirror the host's", "Docker sets up iptables rules to forward all traffic"]} correctIndex={1} explanation={<span><code style={{ color: "#a3e635" }}>--net=host</code> simply skips creating a NET namespace. Same pattern: <code style={{ color: "#a3e635" }}>--pid=host</code> skips PID namespace. These flags remove walls.</span>} />
          <NavButton onClick={onNext} label="Next: Layers All The Way Down →" />
          <AskTutor moduleTitle="The Six Walls" moduleContent={MC[2]} moduleIndex={2} />
        </>
      ) : <p style={{ color: "#4b5563", fontSize: 13, fontStyle: "italic", marginTop: 8 }}>Toggle at least 4 namespaces to continue...</p>}
    </div>
  );
};

const Lesson4 = ({ onNext }) => {
  const [vis, setVis] = useState(1);
  const [cow, setCow] = useState(false);
  const layers = [
    { name: "Base: alpine:3.18", color: "#6366f1", files: ["/bin/sh", "/lib/libc.so", "/etc/alpine-release"], size: "5 MB" },
    { name: "RUN apk add nginx", color: "#818cf8", files: ["/usr/sbin/nginx", "/etc/nginx/nginx.conf"], size: "+3 MB" },
    { name: "COPY app/ /var/www/", color: "#a78bfa", files: ["/var/www/index.html", "/var/www/style.css", "/var/www/app.js"], size: "+400 KB" },
    { name: "Container layer (writable)", color: "#a3e635", files: cow ? ["/var/log/nginx/access.log ← NEW", "/var/www/index.html ← COPY-UP"] : ["(empty at start)"], size: "0 → grows", writable: true },
  ];
  return (
    <div>
      <SectionTitle>Layers All The Way Down</SectionTitle>
      <p style={{ color: "#94a3b8", lineHeight: 1.8, fontSize: 15, marginBottom: 8 }}>MNT namespace gives the container its own filesystem view. But where does that filesystem <em>come from?</em></p>
      <p style={{ color: "#cbd5e1", lineHeight: 1.8, fontSize: 15, marginBottom: 24 }}>A Docker image is a stack of read-only layers. Each Dockerfile instruction = one layer. At runtime, an <strong style={{ color: "#e2e8f0" }}>overlay filesystem</strong> adds a thin writable layer on top.</p>
      <div style={{ display: "flex", flexDirection: "column-reverse", gap: 8, marginBottom: 20 }}>
        {layers.map((layer, i) => {
          const isV = i < vis;
          return (
            <div key={i} style={{ padding: "12px 16px", borderRadius: 10, background: isV ? `${layer.color}10` : "rgba(255,255,255,0.01)", border: `1px solid ${isV ? `${layer.color}30` : "rgba(255,255,255,0.04)"}`, opacity: isV ? 1 : 0.2, transition: "all 0.5s", transform: isV ? "translateX(0)" : "translateX(20px)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontFamily: "monospace", fontSize: 12, color: layer.color, fontWeight: 600 }}>{layer.name}</span>
                <span style={{ fontSize: 11, color: "#6b7280" }}>{layer.size}</span>
              </div>
              {isV && <div style={{ marginTop: 8, display: "flex", flexWrap: "wrap", gap: 4 }}>{layer.files.map((f, fi) => (<span key={fi} style={{ fontSize: 11, fontFamily: "monospace", padding: "2px 8px", borderRadius: 4, background: `${layer.color}10`, color: `${layer.color}cc`, border: `1px solid ${layer.color}20` }}>{f}</span>))}</div>}
              {layer.writable && isV && <div style={{ fontSize: 11, color: "#6b7280", marginTop: 6, fontStyle: "italic" }}>{cow ? "Nginx wrote a log and modified index.html → both copied to this layer" : "Only writable layer. Copy-on-write: modifications copy files here first."}</div>}
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
        {["Base image", "+ Install nginx", "+ Copy app", "+ Writable layer"].map((label, i) => (
          <button key={i} onClick={() => { setVis(i + 1); if (i < 3) setCow(false); }} style={{ padding: "8px 14px", borderRadius: 8, fontSize: 12, cursor: "pointer", background: vis === i + 1 ? "rgba(163,230,53,0.12)" : "rgba(255,255,255,0.03)", border: `1px solid ${vis === i + 1 ? "rgba(163,230,53,0.3)" : "rgba(255,255,255,0.06)"}`, color: vis === i + 1 ? "#a3e635" : "#6b7280", transition: "all 0.2s" }}>{label}</button>
        ))}
        {vis === 4 && <button onClick={() => setCow(!cow)} style={{ padding: "8px 14px", borderRadius: 8, fontSize: 12, cursor: "pointer", background: cow ? "rgba(250,204,21,0.12)" : "rgba(255,255,255,0.03)", border: `1px solid ${cow ? "rgba(250,204,21,0.3)" : "rgba(255,255,255,0.06)"}`, color: cow ? "#facc15" : "#6b7280", transition: "all 0.2s" }}>{cow ? "⟳ Reset" : "Simulate: nginx writes data"}</button>}
      </div>
      {vis >= 4 && (
        <>
          <Insight><strong style={{ color: "#a3e635" }}>Why layers matter:</strong> Layers are <em>shared</em>. 20 containers on <code style={{ color: "#a3e635" }}>alpine:3.18</code> share that base layer on disk. Each only adds its own thin writable layer.</Insight>
          <Quiz question="Two containers from the same image. Container A writes /var/data/file.txt. Container B sees:" options={["A's changes — they share image layers", "Original file (or nothing) — A's write went to A's writable layer", "Changes after a sync delay", "Depends on the storage driver"]} correctIndex={1} explanation={<span>Each container has its own writable layer. A's writes go there. B's overlay points to the pristine read-only layers. This is <strong>copy-on-write</strong>.</span>} />
          <NavButton onClick={onNext} label="Next: Decoding docker run →" />
          <AskTutor moduleTitle="Layers All The Way Down" moduleContent={MC[3]} moduleIndex={3} />
        </>
      )}
    </div>
  );
};

const Lesson5 = ({ onNext }) => {
  const [hp, setHp] = useState(null);
  const parts = [
    { text: "docker run", key: "run", color: "#6b7280", desc: "Asks dockerd to: pull image → create overlay → clone() with namespace flags → apply cgroup limits → exec entrypoint." },
    { text: " -d", key: "d", color: "#818cf8", desc: "Detach: daemonize the process. Like & in bash, but Docker manages lifecycle." },
    { text: " --name web", key: "name", color: "#22d3ee", desc: "Label in Docker's metadata. No effect on the process." },
    { text: " -p 8080:80", key: "port", color: "#f472b6", desc: "Sets up iptables DNAT rule: host:8080 → container:80. Just NAT — same tool as any Linux firewall." },
    { text: " -v /data:/app/data", key: "vol", color: "#fb923c", desc: "Bind mount (mount --bind). Punches a hole in MNT namespace. Container reads/writes host files directly. This is how data persists." },
    { text: " -e DB_HOST=10.0.0.5", key: "env", color: "#a3e635", desc: "Sets a process environment variable. Same as DB_HOST=x before a command in bash." },
    { text: " --memory=512m", key: "mem", color: "#c084fc", desc: "Writes to cgroup memory.max. Kernel OOM-kills if exceeded. Not Docker — the kernel." },
    { text: " nginx:alpine", key: "img", color: "#e2e8f0", desc: "Image: layers pulled, stacked into overlay, writable layer added, mounted as root via MNT namespace." },
  ];
  return (
    <div>
      <SectionTitle>Decoding <code style={{ fontWeight: 400 }}>docker run</code></SectionTitle>
      <p style={{ color: "#94a3b8", lineHeight: 1.8, fontSize: 15, marginBottom: 20 }}>Now map every flag to a kernel primitive. Hover or tap each part:</p>
      <div style={{ padding: 20, background: "rgba(0,0,0,0.4)", borderRadius: 12, border: "1px solid rgba(255,255,255,0.06)", marginBottom: 16, fontFamily: "'Source Code Pro', 'Fira Code', monospace", fontSize: 14, lineHeight: 2.2, overflowX: "auto", whiteSpace: "nowrap" }}>
        {parts.map((p) => (
          <span key={p.key} onMouseEnter={() => setHp(p.key)} onMouseLeave={() => setHp(null)} onClick={() => setHp(hp === p.key ? null : p.key)}
            style={{ color: hp === p.key ? p.color : (hp ? "#4b5563" : p.color), cursor: "pointer", transition: "color 0.2s", background: hp === p.key ? `${p.color}15` : "transparent", borderRadius: 4, padding: hp === p.key ? "2px 4px" : "2px 0" }}>{p.text}</span>
        ))}
      </div>
      {hp && (() => { const f = parts.find(p => p.key === hp); return (
        <div style={{ padding: 16, background: `${f.color}08`, border: `1px solid ${f.color}25`, borderRadius: 10, marginBottom: 20 }}>
          <div style={{ fontFamily: "monospace", fontSize: 12, color: f.color, marginBottom: 6, fontWeight: 700 }}>{f.text.trim()}</div>
          <div style={{ fontSize: 14, color: "#cbd5e1", lineHeight: 1.7 }}>{f.desc}</div>
        </div>
      ); })()}
      <Insight><strong style={{ color: "#a3e635" }}>Notice:</strong> Every flag = namespace config OR cgroup limit OR overlay manipulation. Docker is orchestration; the kernel does the work.</Insight>
      <Quiz question="Container runs with '-v /host/secrets:/secrets:ro'. Process writes to /secrets/key.pem. What happens?" options={["Write succeeds — bind mounts bypass restrictions", "Write fails: 'Read-only file system' — :ro = read-only bind mount", "Write succeeds but only in container's CoW layer", "Docker intercepts and returns permission error"]} correctIndex={1} explanation={<span><code style={{ color: "#a3e635" }}>:ro</code> = read-only bind mount (<code style={{ color: "#a3e635" }}>mount --bind -o ro</code>). Kernel rejects writes. Without <code style={{ color: "#a3e635" }}>:ro</code>, writes go straight to host.</span>} />
      <NavButton onClick={onNext} label="Final Challenge →" />
      <AskTutor moduleTitle="Decoding docker run" moduleContent={MC[4]} moduleIndex={4} />
    </div>
  );
};

const Lesson6 = () => {
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(0);
  return (
    <div>
      <SectionTitle>Derive, Don't Memorize</SectionTitle>
      <p style={{ color: "#94a3b8", lineHeight: 1.8, fontSize: 15, marginBottom: 20 }}>These require reasoning from the mental model — not recall.</p>
      {done >= 3 && (
        <div style={{ padding: 20, background: score === 3 ? "rgba(163,230,53,0.08)" : "rgba(99,102,241,0.08)", border: `1px solid ${score === 3 ? "rgba(163,230,53,0.2)" : "rgba(99,102,241,0.2)"}`, borderRadius: 12, marginBottom: 24, textAlign: "center" }}>
          <div style={{ fontSize: 36, fontWeight: 800, color: score === 3 ? "#a3e635" : "#818cf8" }}>{score}/3</div>
          <p style={{ color: "#94a3b8", fontSize: 14, marginTop: 8, lineHeight: 1.7 }}>{score === 3 ? "You've internalized the model. Compose, Kubernetes, multi-stage builds — all combinations of these primitives." : "Review the lessons. Derive each answer from: containers = namespaced processes + overlay filesystems."}</p>
        </div>
      )}
      <Quiz question="Container A runs 'apt-get install curl' from the same image as B. Can B use curl?" options={["Yes — installed into shared image layer", "No — install wrote to A's writable layer, invisible to B", "Yes, but only on same Docker network", "No — runtime installs aren't allowed"]} correctIndex={1} explanation={<span>Writes go to A's writable layer. B has its own. Shared read-only layers untouched.</span>} onComplete={(c) => { setDone(d => d + 1); if (c) setScore(s => s + 1); }} />
      <Quiz question="Container listens on port 3000 but you forgot -p. Can you reach localhost:3000 from host?" options={["Yes — Docker auto-exposes ports", "No — without -p, no iptables DNAT rule into the NET namespace", "Yes — via Docker bridge IP (172.17.x.x)", "No — needs EXPOSE in Dockerfile"]} correctIndex={1} explanation={<span>Container has its own NET namespace. Without <code style={{ color: "#a3e635" }}>-p</code>, no DNAT rule. Port open inside namespace, unreachable from host.</span>} onComplete={(c) => { setDone(d => d + 1); if (c) setScore(s => s + 1); }} />
      <Quiz question="Container's process segfaults. What does the host kernel see?" options={["Nothing — crash in container's kernel", "SIGSEGV to a normal process, same as any host segfault", "Docker catches it and triggers restart", "Crash in container's /proc, invisible to host"]} correctIndex={1} explanation={<span>No "container kernel." Host kernel runs the process directly. SIGSEGV like any other. <code style={{ color: "#a3e635" }}>dmesg</code> logs it.</span>} onComplete={(c) => { setDone(d => d + 1); if (c) setScore(s => s + 1); }} />
      {done >= 3 && (
        <div style={{ marginTop: 24, padding: 20, background: "rgba(255,255,255,0.02)", borderRadius: 12, border: "1px solid rgba(255,255,255,0.06)" }}>
          <SectionTitle sub>The Cheat Sheet</SectionTitle>
          <p style={{ color: "#94a3b8", lineHeight: 1.8, fontSize: 14, margin: 0 }}>Whenever Docker confuses you:</p>
          <div style={{ marginTop: 12, fontFamily: "monospace", fontSize: 13, lineHeight: 2.2, color: "#a3e635" }}>
            <div>1. A container is a host process with namespace isolation.</div>
            <div>2. An image is a stack of read-only filesystem layers.</div>
            <div>3. Docker is orchestration. The kernel does the actual work.</div>
          </div>
        </div>
      )}
      <AskTutor moduleTitle="Final Challenge" moduleContent={MC[5]} moduleIndex={5} />
    </div>
  );
};

// --- MAIN ---
export default function DockerDeepDive() {
  const [lesson, setLesson] = useState(0);
  const contentRef = useRef(null);
  const titles = ["The Big Lie", "Just a Process", "The Six Walls", "Layers", "docker run", "Final Challenge"];
  const goTo = useCallback((i) => { setLesson(i); if (contentRef.current) contentRef.current.scrollTop = 0; }, []);

  return (
    <div style={{ minHeight: "100vh", background: "#0a0a0f", color: "#e2e8f0", fontFamily: "'Inter', 'SF Pro Display', -apple-system, sans-serif" }}>
      <div style={{ padding: "20px 24px 16px", borderBottom: "1px solid rgba(255,255,255,0.06)", background: "rgba(0,0,0,0.3)" }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 3, color: "#a3e635", marginBottom: 4, textTransform: "uppercase" }}>Deep Dive</div>
        <h1 style={{ fontSize: 20, fontWeight: 800, color: "#f1f5f9", margin: 0, letterSpacing: -0.3 }}>Docker: What It Actually Is</h1>
        <p style={{ fontSize: 13, color: "#6b7280", margin: "4px 0 0" }}>From kernel primitives to intuition. For people who already know Linux.</p>
      </div>
      <div style={{ display: "flex", gap: 2, padding: "12px 24px", overflowX: "auto", borderBottom: "1px solid rgba(255,255,255,0.04)", background: "rgba(0,0,0,0.15)" }}>
        {titles.map((t, i) => (
          <button key={i} onClick={() => goTo(i)} style={{ padding: "6px 12px", borderRadius: 6, border: "none", cursor: "pointer", background: lesson === i ? "rgba(163,230,53,0.1)" : "transparent", transition: "all 0.2s", flexShrink: 0 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: lesson === i ? "#a3e635" : (i < lesson ? "#6b7280" : "#374151"), whiteSpace: "nowrap" }}>{i + 1}. {t}</div>
          </button>
        ))}
      </div>
      <div ref={contentRef} style={{ padding: "28px 24px 60px", maxWidth: 720, margin: "0 auto" }}>
        {lesson === 0 && <Lesson1 onNext={() => goTo(1)} />}
        {lesson === 1 && <Lesson2 onNext={() => goTo(2)} />}
        {lesson === 2 && <Lesson3 onNext={() => goTo(3)} />}
        {lesson === 3 && <Lesson4 onNext={() => goTo(4)} />}
        {lesson === 4 && <Lesson5 onNext={() => goTo(5)} />}
        {lesson === 5 && <Lesson6 />}
      </div>
    </div>
  );
}
