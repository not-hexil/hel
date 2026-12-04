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
    title: "site status",
    groups: [
      [
        { icon: "▦", value: "Github Pages" },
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
  "#a89aa6",
  "#e0d4de",
  "#7fb4e6",
  "#b88ad6",
  "#8f86c9",
  "#f2ecf0",
  "#ec9cb8",
  "#e03fa8",
];

export const crashLog: { level: "fail" | "warn" | "info"; text: string }[] = [
  { level: "fail", text: "host os unreachable: not-hexil.service exited (signal 11, SIGSEGV)" },
  { level: "fail", text: "/dev/portfolio: no such device. contents not yet mounted" },
  { level: "warn", text: "dropping to recovery shell. type 'help' for commands" },
];

export const prompt = { user: "guest", host: "hel", cwd: "~" };

export const commands: Record<string, { about: string; run: (args: string[]) => string[] }> = {
  help: {
    about: "list commands",
    run: () =>
      Object.entries(commands).map(([name, c]) => `  ${name.padEnd(10)}${c.about}`),
  },
  whoami: { about: "who is this", run: () => ["not-hexil. personal site under construction."] },
  ls: { about: "list files", run: () => ["about.md  projects/  contact.txt  (unmounted)"] },
  cat: {
    about: "print a file",
    run: (args) =>
      args.length
        ? [`cat: ${args[0]}: Input/output error (host os is down)`]
        : ["usage: cat <file>"],
  },
  echo: { about: "print text", run: (args) => [args.join(" ")] },
  date: { about: "current time", run: () => [new Date().toString()] },
  sudo: { about: "elevate", run: () => ["guest is not in the sudoers file. This incident will be reported."] },
  clear: { about: "clear screen", run: () => [] },
  fetch: { about: "rerun fastfetch", run: () => [] },
  reboot: { about: "attempt to boot host os", run: () => [] },
};
