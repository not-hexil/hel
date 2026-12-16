import type { Metadata } from "next";
import { Albert_Sans, JetBrains_Mono, Shantell_Sans } from "next/font/google";
import "@/app/globals.css";

const display = Shantell_Sans({ variable: "--font-shantell", subsets: ["latin"] });
const body = Albert_Sans({ variable: "--font-albert", subsets: ["latin"] });
const mono = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "hel", template: "%s, hel" },
  description: "The home page of helix",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
