import { Header } from "@/components/chrome";
import { DoodleFilter } from "@/components/doodle";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <DoodleFilter />
      <Header />
      <main id="main">{children}</main>
    </>
  );
}
