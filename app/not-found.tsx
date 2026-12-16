import type { Metadata } from "next";
import Link from "next/link";
import { Raccoon } from "@/components/heist/raccoon";

export const metadata: Metadata = { title: "Page fault" };

export default function NotFound() {
  return (
    <main id="main" className="fault wrap">
      <Raccoon pose="carry" />
      <h1>Page fault</h1>
      <p className="lede">There was a page at this address. You can see who has it.</p>
      <Link className="button" href="/">Back to the crime scene</Link>
    </main>
  );
}
