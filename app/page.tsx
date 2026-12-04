import { readFile } from "node:fs/promises";
import path from "node:path";
import Terminal from "@/components/terminal";
import { logoFile, trimArt } from "@/lib/terminal";

async function getLogo() {
  const raw = await readFile(path.join(process.cwd(), "public", "assets", logoFile), "utf8").catch(() => "");
  return trimArt(raw);
}

export default async function Home() {
  const logo = await getLogo();
  return (
    <main className="flex-1 flex flex-col">
      <Terminal logo={logo} />
    </main>
  );
}
