"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import {
  banner,
  commands,
  crashLog,
  palette,
  prompt,
  sections,
  type Row,
  type Fetch,
} from "@/lib/terminal";

const NOISE = "▓▒░█▚▞#%&@$*?!<>/\\|=+~^";

function Glitchy({ text, className }: { text: string; className?: string }) {
  const [shown, setShown] = useState(text);

  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timer = setTimeout(() => {
        if (!alive) return;
        const chars = [...text];
        const hits = 1 + Math.floor(Math.random() * 3);
        for (let i = 0; i < hits; i++) {
          const at = Math.floor(Math.random() * chars.length);
          if (chars[at] !== " ") chars[at] = NOISE[Math.floor(Math.random() * NOISE.length)];
        }
        setShown(chars.join(""));
        timer = setTimeout(() => {
          if (!alive) return;
          setShown(text);
          schedule();
        }, 90 + Math.random() * 120);
      }, 2500 + Math.random() * 9000);
    };
    schedule();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [text]);

  return <span className={className}>{shown}</span>;
}

function useUptime() {
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const id = setInterval(() => setSecs(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(id);
  }, []);
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  const parts = [];
  if (h) parts.push(`${h} hour${h === 1 ? "" : "s"}`);
  if (h || m) parts.push(`${m} min${m === 1 ? "" : "s"}`);
  parts.push(`${s} sec${s === 1 ? "" : "s"}`);
  return parts.join(", ");
}

function useClock() {
  const [time, setTime] = useState("--:--");
  useEffect(() => {
    const tick = () =>
      setTime(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false }));
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 10_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);
  return time;
}

function tree(groupIdx: number, groups: Row[][], rowIdx: number) {
  const lastGroup = groupIdx === groups.length - 1;
  const lastRow = rowIdx === groups[groupIdx].length - 1;
  const outer = lastGroup && lastRow ? "└" : "│";
  const inner = lastRow ? "└" : "├";
  return `${outer} ${inner}`;
}

function Box({ section, uptime }: { section: Fetch; uptime: string }) {
  return (
    <fieldset className="box">
      <legend>{section.title}</legend>
      {section.groups.map((group, g) => (
        <div key={g} className="group">
          {group.map((row, r) => {
            const value = row.value.replace("{uptime}", uptime);
            return (
              <div key={r} className="row">
                {!section.plain && <span className="tree">{tree(g, section.groups, r)}</span>}
                {row.icon && <span className="icon">{row.icon}</span>}
                {row.label && <span className="label">{row.label}</span>}
                <span className="colon">:</span>{" "}
                {row.value.includes("{uptime}") ? (
                  <span className="value">{value}</span>
                ) : (
                  <Glitchy className="value" text={value} />
                )}
              </div>
            );
          })}
        </div>
      ))}
    </fieldset>
  );
}

function Fetch({ uptime, logo }: { uptime: string; logo: string }) {
  return (
    <div className="fetch">
      <h1
        className="banner glitch"
        data-text={banner}
        style={{ "--chars": banner.length } as React.CSSProperties}
      >
        {banner}
      </h1>
      <div className="fetch-body">
        {logo && (
          <pre className="logo glitch" data-text={logo} aria-hidden>
            {logo}
          </pre>
        )}
        <div className="boxes">
          {sections.map((s) => (
            <Box key={s.title} section={s} uptime={uptime} />
          ))}
          <div className="dots" aria-hidden>
            {palette.map((c) => (
              <span key={c} style={{ background: c }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const TAG = { fail: "FAILED", warn: " WARN ", info: "  OK  " } as const;

function Crash({ instant }: { instant?: boolean }) {
  const [count, setCount] = useState(instant ? crashLog.length : 0);
  useEffect(() => {
    if (count >= crashLog.length) return;
    const id = setTimeout(() => setCount((c) => c + 1), 350 + Math.random() * 400);
    return () => clearTimeout(id);
  }, [count]);
  return (
    <div className="crash">
      {crashLog.slice(0, count).map((line, i) => (
        <div key={i} className="log">
          [<span className={`tag ${line.level}`}>{TAG[line.level]}</span>]{" "}
          <Glitchy text={line.text} />
        </div>
      ))}
    </div>
  );
}

type Entry =
  | { id: number; kind: "fetch" }
  | { id: number; kind: "crash"; instant?: boolean }
  | { id: number; kind: "cmd"; text: string }
  | { id: number; kind: "out"; lines: string[] };

type NewEntry = Entry extends infer E ? (E extends Entry ? Omit<E, "id"> : never) : never;

let nextId = 0;
const boot = (): Entry[] => [
  { id: nextId++, kind: "fetch" },
  { id: nextId++, kind: "crash" },
];

function PromptLine({ children }: { children: React.ReactNode }) {
  return (
    <div className="prompt">
      <span className="p-user">{prompt.user}</span>
      <span className="p-dim">@</span>
      <span className="p-host">{prompt.host}</span> <span className="p-cwd">{prompt.cwd}</span>{" "}
      <span className="p-arrow">❯</span> {children}
    </div>
  );
}

type Power = "on" | "glitch-out" | "shutdown" | "off" | "boot" | "glitch-in";

const REBOOT: [Power, number][] = [
  ["glitch-out", 900],
  ["shutdown", 700],
  ["off", 900],
  ["boot", 900],
  ["glitch-in", 450],
];

export default function Terminal({ logo }: { logo: string }) {
  const [base, setBase] = useState<Entry[]>(boot);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState(-1);
  const [power, setPower] = useState<Power>("on");
  const busy = power !== "on";
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const uptime = useUptime();
  const clock = useClock();

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [entries]);

  const push = (...e: NewEntry[]) =>
    setEntries((prev) => [...prev, ...e.map((x) => ({ ...x, id: nextId++ }) as Entry)]);

  const run = (raw: string) => {
    const text = raw.trim();
    push({ kind: "cmd", text: raw });
    if (!text) return;
    setHistory((h) => [text, ...h]);
    setHistIdx(-1);

    const [name, ...args] = text.split(/\s+/);
    if (name === "clear") return setEntries([]);
    if (name === "fetch" || name === "fastfetch") return push({ kind: "fetch" });
    if (name === "reboot") {
      push({ kind: "out", lines: ["attempting to boot host os..."] });
      let at = 300;
      for (const [phase, ms] of REBOOT) {
        setTimeout(() => {
          if (phase === "boot") {
            setEntries([]);
            setBase(boot());
          }
          setPower(phase);
        }, at);
        at += ms;
      }
      setTimeout(() => setPower("on"), at);
      return;
    }
    const cmd = commands[name];
    push({
      kind: "out",
      lines: cmd ? cmd.run(args) : [`fish: Unknown command: ${name}`],
    });
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      run(input);
      setInput("");
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const i = Math.min(histIdx + 1, history.length - 1);
      if (i >= 0) {
        setHistIdx(i);
        setInput(history[i]);
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      const i = histIdx - 1;
      setHistIdx(Math.max(i, -1));
      setInput(i < 0 ? "" : history[i]);
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      setEntries([]);
    }
  };

  return (
    <>
    {power === "off" && <div className="crt-dot" aria-hidden />}
    <div className={`screen power-${power}`} onClick={() => inputRef.current?.focus()}>
      <div className="scroll">
        <div className="stage">
        {[...base, ...entries].map((e) => {
          switch (e.kind) {
            case "fetch":
              return <Fetch key={e.id} uptime={uptime} logo={logo} />;
            case "crash":
              return <Crash key={e.id} instant={e.instant} />;
            case "cmd":
              return (
                <PromptLine key={e.id}>
                  <span>{e.text}</span>
                </PromptLine>
              );
            case "out":
              return (
                <pre key={e.id} className="out">
                  {e.lines.join("\n")}
                </pre>
              );
          }
        })}
        {!busy && (
          <PromptLine>
            <span className="typed">{input}</span>
            <span className="cursor" aria-hidden />
            <input
              ref={inputRef}
              className="hidden-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKey}
              autoFocus
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              aria-label="terminal input"
            />
          </PromptLine>
        )}
        <div ref={endRef} />
        </div>
      </div>

      <div className="statusbar" aria-hidden>
        <span>
          <span className="p-dim">⏎</span> <i>0s</i> <span className="p-dim">✓</span>
        </span>
        <span>
          <span className="p-dim">▢</span> <b>{prompt.host}</b> <span className="p-dim">△</span>{" "}
          <i>main</i> <span className="p-dim">│</span> <span className="fail">host down</span>{" "}
          <span className="p-dim">│</span> <i>{clock}</i>
        </span>
      </div>
    </div>
    </>
  );
}
