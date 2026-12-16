import { github } from "./content";
import type { PartId } from "./heist";

export type Part = {
  id: PartId;
  icon: string;
  does: string;
  text: string;
  links: { name: string; href: string }[];
};

export const parts: Part[] = [
  {
    id: "memory",
    icon: "book-open",
    does: "a",
    text: "b",
    links: [{ name: "Cartographier le chaos, my other blog", href: "https://not-hexil.github.io/cartographier-le-chaos/" }],
  },
  {
    id: "logic",
    icon: "chip",
    does: "decides, eventually",
    text: "h",
    links: [
      { name: "helELTE", href: `${github}/helELTE` },
      { name: "The open CS curriculum I follow", href: "https://cs.ossu.dev" },
    ],
  },
  {
    id: "nerves",
    icon: "link",
    does: "connect everything to everything",
    text: "a",
    links: [{ name: "helWIN, the same habit on Windows", href: `${github}/helWIN` }],
  },
  {
    id: "eyes",
    icon: "eye",
    does: "are always on some other world",
    text: "l",
    links: [
      { name: "Gravity in a Bottle", href: "https://gravity-in-a-bottle.vercel.app" },
      { name: "MP-platformer", href: `${github}/MP-platformer` },
    ],
  },
  {
    id: "power",
    icon: "bolt",
    does: "does the heavy lifting",
    text: ".....",
    links: [{ name: "The book I am learning it from", href: "https://mlsysbook.ai" }],
  },
  {
    id: "heartbeat",
    icon: "heart",
    does: "keeps it all going",
    text: "Mostly *curiosity*, with a compiler attached. I argue with computers a lot. I lose most of it, and go back the next day.",
    links: [{ name: "The evidence, on GitHub", href: github }],
  },
];
