import { Footer } from "./Footer";
import { Hero } from "./Hero";
import { Marble } from "./Marble";
import { RetroInstall } from "./RetroInstall";
import { ScrollyChat } from "./ScrollyChat";
import { TopBar } from "./TopBar";

/** The new home page, built up step by step on marbled paper. */
export function Home() {
  return (
    <>
      <Marble />
      <TopBar />
      <main className="relative z-10">
        <Hero />
        {/* Room to scroll: the marble settles into clean paper over this stretch. */}
        <div aria-hidden className="h-[55vh]" />
        <ScrollyChat />
        <div aria-hidden className="h-[20vh]" />
        <RetroInstall />
        <div aria-hidden className="h-[24vh]" />
      </main>
      <Footer />
    </>
  );
}
