import { Hero } from "./Hero";
import { Marble } from "./Marble";
import { ScrollyChat } from "./ScrollyChat";
import { TicketInstall } from "./TicketInstall";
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
        <TicketInstall />
        <div aria-hidden className="h-[30vh]" />
      </main>
    </>
  );
}
