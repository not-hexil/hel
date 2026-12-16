export const banner = "not-hexil";
export const logoFile = "logo.txt";

export function trimArt(art: string) {
  const blank = (l: string) => !l.replace(/[\s\u2800]/g, "");
  const lines = art.replace(/\r/g, "").split("\n").map((l) => l.trimEnd().replace(/\u2800+$/, ""));
  while (lines.length && blank(lines[0])) lines.shift();
  while (lines.length && blank(lines[lines.length - 1])) lines.pop();
  const indent = Math.min(
    ...lines.filter((l) => !blank(l)).map((l) => l.match(/^[ \u2800]*/)![0].length),
  );
  return lines.map((l) => l.slice(indent)).join("\n");
}

export type Row = {
  icon?: string;
  label?: string;
  value: string;
};

export type Fetch = {
  title: string;
  groups: Row[][];
  plain?: boolean;
};

export const sections: Fetch[] = [
  {
    title: "Identity",
    groups: [
      [
        { icon: "◈", value: "not-hexil" },
        { icon: "◈", value: "aspiring engineer" },
        { icon: "◈", value: "somewhere on earth (UTC+1)" },
        { icon: "◈", value: "github.com/not-hexil" },
        { icon: "▣", value: "currently building: escapement, diptych" },
      ],
    ],
  },
  {
    title: "Site status",
    groups: [
      [
        { icon: "▦", value: "GitHub Pages" },
        { icon: "⚙", value: "TypeScript · CSS" },
        { icon: "⚙", value: "Next.js · Tailwind" },
        { icon: "▭", value: "fish · zed" },
      ],
    ],
  },
  {
    title: "Uptime / Age",
    plain: true,
    groups: [
      [
        { label: "Coding since", value: "2024" },
        { label: "Uptime", value: "{uptime}" },
      ],
    ],
  },
];

export const palette = [
  "var(--color-paper-3)",
  "var(--color-muted)",
  "var(--color-copper)",
  "var(--color-amber)",
  "var(--color-ink)",
  "var(--color-accent)",
  "var(--color-verdigris)",
  "var(--color-verdigris-deep)",
];

export type LogLine = { level: "fail" | "warn" | "info"; text: string };

export const sites: { name: string; about: string; url?: string }[] = [
  {
    name: "cartographier",
    about: "Cartographier le chaos, my personal blog",
    url: "https://not-hexil.github.io/cartographier-le-chaos/",
  },
  { name: "hel-atelier", about: "the workshop for hobby projects" },
  { name: "portfolio", about: "the formal one" },
  { name: "blog", about: "a bigger blog, still unnamed" },
];

export const prompt = { user: "guest", host: "hel", cwd: "~" };

export const commands: Record<string, { about: string; run: (args: string[]) => string[] }> = {
  help: {
    about: "list commands",
    run: () =>
      Object.entries(commands).map(([name, c]) => `  ${name.padEnd(10)}${c.about}`),
  },
  whoami: { about: "who is this", run: () => ["a raccoon, apparently. hello. i am hel."] },
  ls: { about: "list my other sites", run: () => [] },
  open: { about: "open <site>", run: () => [] },
  exit: { about: "back to the start", run: () => [] },
  cat: {
    about: "print a file",
    run: (args) =>
      args.length
        ? [`cat: ${args[0]}: that is private`]
        : ["usage: cat <file>"],
  },
  echo: { about: "print text", run: (args) => [args.join(" ")] },
  ps: {
    about: "what is running",
    run: () => ["  PID TTY      CMD", "    1 ?        raccoon", "    2 ?        raccoon --watchdog", "   64 ?        escapement", "   65 ?        diptych"],
  },
  kill: { about: "kill <pid>", run: (args) => [args[0] ? `kill: (${args[0]}): operation not permitted. it looked at me.` : "usage: kill <pid>"] },
  date: { about: "current time", run: () => [new Date().toString()] },
  sudo: { about: "elevate", run: () => ["guest is not in the sudoers file. This incident will be reported."] },
  clear: { about: "clear screen", run: () => [] },
  fetch: { about: "rerun fastfetch", run: () => [] },
  reboot: { about: "blink slowly", run: () => [] },
};
