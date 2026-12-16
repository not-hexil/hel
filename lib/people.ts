export type Person = {
  id: string;
  name: string;
  is?: string;
  steals?: string;
  after?: string;
  memory?: string;
};

export const people: Person[] = [
  { id: "samdani", name: "samdani", is: "the one in the chair", steals: "a steady voice", after: "You pulled every cable, and samdani talked you through the dark." },
  { id: "shafin", name: "Shafin", is: "Emperor", steals: "presence", after: "You stole the crown, and everyone bowed lower to Shafin without it." },
  { id: "ramya", name: "Ramya", is: "politician, very corrupt", steals: "nerve", after: "You won the envelope, and it was full of your own things." },
  { id: "nafis", name: "nafis", is: "photographer", steals: "an eye for the moment", after: "You ruined every photo, and nafis kept the worst one, because it was the best." },
  { id: "afreen", name: "afreen", is: "sorcerer", steals: "imagination", after: "You let your drawings loose in the library, and afreen gave them wings." },
  { id: "fariba", name: "fariba", is: "surely not a witch", steals: "mystery", after: "You locked every way out, and fariba was behind you." },
  { id: "tansiba", name: "tansiba", is: "forest fairy, listens for a living", steals: "a way of understanding people", after: "You stayed for tea, and tansiba read you back to yourself in plants." },
  { id: "wasi", name: "wasi", is: "politician, fair and unbothered", steals: "calm", after: "You pushed everything off the desk, then sat down, which is what worked." },
  { id: "minsu", name: "minsu", is: "gymnast and scientist", steals: "a knack for fitting in", after: "You got a hoop, a ladder, a ball and minsu into one bag." },
  { id: "pam", name: "pam", is: "small, loud, usually right", steals: "honesty", after: "You robbed the swear jar until it was full, and pam spent all of it on you." },
  { id: "orko", name: "orko", is: "footballer", steals: "trust in a pass", after: "You could not get past orko, so you passed." },
  { id: "sephi", name: "sephi", is: "gamer, still up", steals: "refusing to go out", after: "You opened the window, nearly lost the candle, and held on to it until everyone came." },
  { id: "sana", name: "sana", is: "singer and actress", steals: "the art of never breaking character", after: "You swapped every prop, and sana made each one part of the story. Including you." },
  { id: "priti", name: "priti", is: "dancer", steals: "moving without overthinking", after: "You got the steps wrong, and priti learned them." },
  { id: "tonima", name: "tonima" },
  { id: "fahim", name: "fahim bhai" },
  { id: "saad", name: "saad" },
  { id: "arafat", name: "arafat" },
  { id: "sadia", name: "sadia" },
  { id: "shafia", name: "shafia" },
  { id: "fariha", name: "fariha" },
];

export const FIRST = "samdani";
export const LAST = "sephi";
export const person = (id: string) => people.find((p) => p.id === id)!;
export const credited = (stolen: readonly string[]) => stolen.includes(FIRST) && stolen.includes(LAST);
export const complete = (stolen: readonly string[]) => people.every((p) => !p.after || stolen.includes(p.id));
