import type { Metadata } from "next";
import { Game } from "@/components/mosaic/game";
import "@/components/mosaic/mosaic.css";

export const metadata: Metadata = {
  title: "Mosaic",
  description: "You're a fellow raccoon, reliving the heists that made me who I am!",
};

export default function Mosaic() {
  return <Game />;
}
