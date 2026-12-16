export type Glitch = { text: string; kind: "scribble" | "signal" | "note"; placeholder?: boolean };

export const glitches: Glitch[] = [
  { kind: "signal", text: "uptime: 20 years. segfaults admitted: 0" },
  { kind: "scribble", text: "I read fast, imagine faster, and write slowly, in fragments." },
  { kind: "note", text: "Things I argue with: page tables, Wayland protocols, tensors. I lose a lot of them." },
  { kind: "signal", text: "my backlog has more drafts than I can count" },
  { kind: "scribble", text: "Built mostly out of curiosity, with a compiler attached." },
  { kind: "note", text: "I am writing a novel called Aquamarine. Unlikely companions, a dying world. What could ever go wrong?" },
  { kind: "scribble", text: "The first thing I ever took apart was an RC Car. It never went back together."},
  { kind: "note", text: "Age 7: wanted to be a paleontogologist when I grew up."},
  { kind: "scribble", text: "The first game I could not put down: cadilacs and dinosaurs"},
  { kind: "note", text: "Dish I would fly home for: kacchi"},
  { kind: "signal", text: "warning: collects random pictures and will not explain why"},
  { kind: "scribble", text: "The book I have reread most: Invisibe life of addie LaRue."},
  { kind: "note", text: "First device: A Samsung Galaxy Tab A3.."},
  { kind: "signal", text: "i used to be pretty afraid of dogs actually"},
  { kind: "scribble", text: "The song I play when a build takes too long: f*ck it by new medicine."},
  { kind: "signal", text: "useless talent: instant sleep"},
];

export const visibleGlitches = (dev: boolean, list = glitches) => list.filter((g) => dev || !(g.placeholder || g.text.includes("____")));
