"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { update, useHeist } from "@/lib/heist";
import { parts } from "@/lib/parts";
import { Doodle } from "./doodle";

export function Header() {
  const path = usePathname();
  const home = path === "/";
  const [blog, game] = [path.startsWith("/blog"), path.startsWith("/mosaic")];
  const { found, paused } = useHeist();
  return (
    <header className="site-head">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Link className="wordmark" href="/" aria-label="hel, home">
        hel
      </Link>
      {home && (
        <nav aria-label="Parts of the machine">
          <ul className="tracker">
            {parts.map((p) => (
              <li key={p.id}>
                <a href={`#${p.id}`} data-found={found.includes(p.id) || undefined} title={p.id}>
                  <Doodle name={p.icon} size={26} />
                  <span className="visually-hidden">{p.id}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <div className="head-end">
        {home && (
          <button type="button" className="quiet" onClick={() => update({ paused: !paused })}>
            {paused ? "Let it wobble" : "Hold still"}
          </button>
        )}
        <Link href="/mosaic/" aria-current={game ? "page" : undefined}>
          Play
        </Link>
        <Link href="/blog/" aria-current={blog ? "page" : undefined}>
          Blog
        </Link>
      </div>
    </header>
  );
}
