import { Analytics } from "@vercel/analytics/react";
import { Home } from "./home/Home";
import { Button } from "./shared/Button";
import { Docs } from "./shared/Docs";
import { REPO_URL } from "./shared/lib";
import { LogoMark } from "./shared/Logo";
import { Nav } from "./shared/Nav";
import TargetCursor from "./vendor/TargetCursor";

const HOME = "/";
const DOCS = "/docs/";

function Footer() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-[1120px] flex-col items-center justify-between gap-3 px-5 py-8 text-[13px] text-faint sm:flex-row">
        <span className="flex items-center gap-2">
          <LogoMark className="size-4" /> Sketchy · MIT License
        </span>
        <span className="flex flex-wrap justify-center gap-x-5 gap-y-2">
          {[
            [DOCS, "Docs"],
            [`${REPO_URL}/blob/main/CHANGELOG.md`, "Changelog"],
            [REPO_URL, "GitHub"],
            ["https://davidkubus.dev/impressum", "Impressum"],
            ["https://davidkubus.dev/datenschutz", "Datenschutz"],
          ].map(([href, text]) => (
            <a key={text} href={href} className="cursor-target hover:text-foreground">
              {text}
            </a>
          ))}
        </span>
      </div>
    </footer>
  );
}

export default function App({ page }: { page: "home" | "docs" }) {
  return (
    <>
      <Analytics />
      <TargetCursor targetSelector=".cursor-target" spinDuration={2.4} hideDefaultCursor />
      {page === "home" ? (
        <Home />
      ) : (
        <>
          <Nav
            home={HOME}
            docs={DOCS}
            cta={
              <Button href={`${HOME}#install`} primary size="sm">
                Install
              </Button>
            }
          />
          <Docs />
          <Footer />
        </>
      )}
    </>
  );
}
