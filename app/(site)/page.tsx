import { readFile } from "node:fs/promises";
import path from "node:path";
import Link from "next/link";
import { Press_Start_2P } from "next/font/google";
import { Getaway, Screen } from "@/components/heist/ending";
import { Glitch } from "@/components/heist/glitch";
import { Machine } from "@/components/heist/machine";
import { Part } from "@/components/heist/part";
import { Raccoon } from "@/components/heist/raccoon";
import { visibleGlitches } from "@/lib/glitches";
import { parts } from "@/lib/parts";
import { logoFile, trimArt } from "@/lib/terminal";

const pixel = Press_Start_2P({ variable: "--font-pixel", weight: "400", subsets: ["latin"] });

export default async function Home() {
  const logo = await readFile(path.join(process.cwd(), "public", "assets", logoFile), "utf8").catch(() => "");
  return (
    <>
      <div className={`story ${pixel.variable}`}>
        <Machine />
        <section className="beat hero" data-scene id="top">
          <div className="opening">
            <h6>Do I contradict myself?</h6>
            <h6>Very well then I contradict myself,</h6>
            <h1>I am large!</h1>
            <h3>I contain multitudes.</h3>
            <p className="lede">Hi, I&apos;m Galib, but you might also know me as helix. This little robot is something of a manifestation of who I am.</p>
            <p className="start">
              <a className="button" href={`#${parts[0].id}`}>Take me apart</a>
              <Link href="/mosaic/">or meet the people I stole it all from</Link>
            </p>
          </div>
          <Raccoon pose="carry" className="stand-in" />
        </section>
        {parts.map((p, i) => <Part key={p.id} index={i} />)}
        <section className="beat awake" data-scene id="awake">
          <div className="reassembly">
            <h2>Put them all back together, and it wakes up</h2>
            <p className="lead">Six parts, and one stubborn machine. Go on, talk to it.</p>
          </div>
        </section>
        <section className="shell" data-scene aria-label="hel, awake"><div><Screen logo={trimArt(logo)} /></div></section>
        <section className="beat awake" data-scene id="fin">
          <div className="reassembly">
            <h2>Everything I am is a fragment of someone else in my life.</h2>
            <p className="lead">Every part came from somebody, stolen with consent. <Link href="/mosaic/">Come and steal them with me</Link>.</p>
          </div>
        </section>
      </div>
      <Getaway />
      <Glitch pool={visibleGlitches(process.env.NODE_ENV === "development")} />
    </>
  );
}
