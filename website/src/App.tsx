import { Analytics } from "@vercel/analytics/react";
import { Footer } from "./home/Footer";
import { Home } from "./home/Home";
import { TopBar } from "./home/TopBar";
import { Docs } from "./shared/Docs";
import TargetCursor from "./vendor/TargetCursor";

export default function App({ page }: { page: "home" | "docs" }) {
  return (
    <>
      <Analytics />
      <TargetCursor targetSelector=".cursor-target" spinDuration={2.4} hideDefaultCursor />
      {page === "home" ? (
        <Home />
      ) : (
        <>
          <TopBar install="/#install" />
          <Docs />
          <Footer />
        </>
      )}
    </>
  );
}
