import Link from "next/link";
import { github } from "@/lib/content";
import { Raccoon } from "./heist/raccoon";

export function Footer() {
  return (
    <footer className="site-foot wrap">
      <Raccoon pose="asleep" />
      <p>
        Written by helix. Back to <Link href="/">the crime scene</Link>, or find me on <a href={github}>GitHub</a>.
      </p>
    </footer>
  );
}
