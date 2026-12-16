"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { startOver, steal, useProgress } from "@/lib/mosaic";
import { music, useQuiet } from "@/lib/music";
import { complete, credited, FIRST, LAST, people, person } from "@/lib/people";
import { actions } from "@/lib/sprite";
import type { Hot, Stage } from "@/lib/stage";
import { Credits } from "./credits";
import type { direct, Scene } from "./director";

type Show = ReturnType<typeof direct>;
const named = (name: string) => name[0].toUpperCase() + name.slice(1);

export function Game() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<"title" | "loading" | "failed" | "playing" | "plain">("title");
  const [show, setShow] = useState<Show | null>(null);
  const [scene, setScene] = useState<Scene | null>(null);
  const { stolen } = useProgress();
  const [endings, setEndings] = useState(0);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => void (endings && title.current?.focus({ preventScroll: true })), [endings]);

  const quiet = useQuiet();

  const onScene = (next: Scene) => {
    const last = next === "ending" || (typeof next === "object" && next.id === LAST);
    music.fade(last ? 0.25 : 1);
    if (next !== "over") return setScene(next);
    music.stop();
    setShow(null);
    setScene(null);
    setState("title");
    setEndings((n) => n + 1);
  };
  const begin = async () => {
    setState("loading");
    music.start();
    const files = await Promise.all([import("./director"), import("@/lib/props").then((m) => m.loadProps())]).catch(() => null);
    if (!canvas.current) return;
    if (!files) {
      music.stop();
      return setState("failed");
    }
    const [{ direct }, props] = files;
    try {
      setShow(direct(canvas.current, matchMedia("(prefers-reduced-motion: reduce)").matches, props, onScene));
      setState("playing");
    } catch {
      music.stop();
      setState("plain");
    }
  };
  useEffect(() => () => show?.destroy(), [show]);
  useEffect(() => music.stop, []);

  if (state === "plain") return <Plain />;
  const visiting = scene && typeof scene === "object" ? person(scene.id) : null;
  const opened = stolen.includes(FIRST);
  const whole = complete(stolen);
  return (
    <div className="theatre" data-playing={state === "playing" || undefined}>
      <canvas key={endings} ref={canvas} aria-hidden="true" />
      {state !== "playing" && (
        <section className="title">
          <h1 ref={title} tabIndex={-1}>{whole ? "Now there is a bit of you in here, too" : "I am a mosaic of everyone I've ever loved, even for a heartbeat..."}</h1>
          <p className="lede">
            {whole
              ? "You stole something from everyone who had a story to tell, and left a paw print on the way out. Come back any time. They'll pretend not to see you."
              : "You're a raccoon, mischief is your craft. Everyone in here has something worth stealing. Stir trouble until it shows itself."}
          </p>
          <p className="start">
            <button type="button" className="button" onClick={begin} disabled={state === "loading"}>
              {state === "loading" ? "Sneaking in…" : opened ? "Sneak back in" : "Sneak in"}
            </button>
            {opened && <button type="button" className="quiet" onClick={startOver}>Give everything back and start over</button>}
          </p>
          {state === "failed" && <p role="alert">The theatre did not load. Check your connection and try again, or reload the page.</p>}
          <span className="lurker" aria-hidden="true" style={{ backgroundImage: `url(${actions.sneak.sheet.src})` }} />
          <noscript>This one needs JavaScript. The raccoon is very sorry.</noscript>
        </section>
      )}
      <button type="button" className="quiet tune" onClick={music.toggle}>Music {quiet ? "off" : "on"}</button>
      {show && <Overlay stage={show.stage} />}
      {visiting && (
        <p className="ways">
          {opened && <button type="button" className="quiet" onClick={show!.leave}>Back to the others</button>}
          <button type="button" className="quiet" onClick={show!.skip}>{visiting.id === LAST ? "Let go already" : "Just grab it and run"}</button>
        </p>
      )}
      {scene === "hub" && opened && <p className="count">{stolen.length} of {people.length} pieces are home</p>}
      {scene === "credits" && <Credits onDone={show!.applaud} />}
    </div>
  );
}

const none = { hots: [], bubble: null, loot: null };

function Overlay({ stage }: { stage: Stage }) {
  const { hots, bubble, loot } = useSyncExternalStore(stage.subscribe, stage.hud, () => none);
  return (
    <div className="overlay">
      {hots.map((h) => <Spot key={h.id} hot={h} stage={stage} />)}
      <div role="status" className="said">
        {bubble && (
          <div className="bubble" key={bubble.text} ref={(el) => stage.attach("bubble", el)} data-thought={!bubble.who || undefined}>
            {/* eslint-disable-next-line @next/next/no-img-element -- a data url or a static export, nothing to optimise */}
            {bubble.who && <p className="who"><img src={bubble.face} alt="" width={36} height={36} /> {bubble.who.name}</p>}
            <p>{bubble.text}</p>
            {bubble.options.length > 0 && (
              <p className="options">
                {bubble.options.map((o, i) => <button key={o} type="button" className="chip" autoFocus={i === 0} onClick={() => bubble.pick(i)}>{o}</button>)}
              </p>
            )}
          </div>
        )}
      </div>
      {loot && (
        <div className="loot" role="dialog" aria-label="Stolen">
          <h2>You stole {loot.person.steals}</h2>
          <p>{loot.person.after}</p>
          {loot.person.memory ? <p className="memory">{loot.person.memory}</p> : process.env.NODE_ENV === "development" && <p className="log">{loot.person.id}: no memory line yet, see lib/people.ts</p>}
          <button type="button" className="button" autoFocus onClick={loot.done}>Run</button>
        </div>
      )}
    </div>
  );
}

function Spot({ hot, stage }: { hot: Hot; stage: Stage }) {
  const from = useRef<{ x: number; y: number; moving: boolean } | null>(null);
  const keys = (type: "press" | "release") => (e: React.KeyboardEvent) => {
    if ((e.key !== " " && e.key !== "Enter") || !hot.press) return;
    e.preventDefault();
    if (!e.repeat) hot[type]?.();
  };
  const finish = () => {
    if (from.current?.moving) hot.drag?.end();
    hot.release?.();
  };
  return (
    <button
      type="button"
      className="spot"
      ref={(el) => stage.attach(hot.id, el)}
      data-copper={hot.copper || undefined}
      data-dim={hot.dim || undefined}
      data-hold={hot.press ? true : undefined}
      onPointerEnter={hot.near}
      onFocus={hot.near}
      onPointerDown={(e) => {
        if (e.button) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        from.current = { x: e.clientX, y: e.clientY, moving: false };
        hot.press?.();
      }}
      onPointerMove={(e) => {
        const f = from.current;
        if (!f || !hot.drag) return;
        if (!f.moving && Math.hypot(e.clientX - f.x, e.clientY - f.y) > 8) {
          f.moving = true;
          hot.drag.start(f.x, f.y);
        }
        if (f.moving) hot.drag.move(e.clientX, e.clientY);
      }}
      onPointerUp={finish}
      onPointerCancel={finish}
      onKeyDown={keys("press")}
      onKeyUp={keys("release")}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => {
        const dragged = from.current?.moving;
        from.current = null;
        if (!dragged) hot.tap?.();
      }}
    >
      <span className={hot.named ? undefined : "visually-hidden"}>{hot.label}</span>
    </button>
  );
}

function Plain() {
  const { stolen } = useProgress();
  return (
    <section className="plain wrap">
      <h1>I am made of other people</h1>
      <p className="lede">The theatre needs WebGL, and this browser has none. Here is who you would have met.</p>
      <ul>
        {people.map((p) => (
          <li key={p.id}>
            <h2>{named(p.name)} {p.is && p.after && <small>{p.is}</small>}</h2>
            {!p.after ? <p>In the workshop.</p> : stolen.includes(p.id) ? <p>{p.after} You stole {p.steals}.</p> : <button type="button" className="chip" onClick={() => steal(p.id)}>Steal something</button>}
          </li>
        ))}
      </ul>
      {credited(stolen) && <Credits />}
    </section>
  );
}
