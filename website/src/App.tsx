import { Analytics } from "@vercel/analytics/react";
import { AnimatePresence, motion } from "motion/react";
import { useState, type ReactNode } from "react";
import { TAGLINE } from "./shared/content";
import { ChatDemo } from "./shared/demo/ChatDemo";
import { Exchange } from "./shared/demo/Exchange";
import { Gallery, Themes } from "./shared/demo/Gallery";
import { Docs } from "./shared/Docs";
import {
  CLAUDE_CODE_INSTALL,
  CURSOR_INSTALL_URL,
  REPO_URL,
  VSCODE_INSTALL_URL,
  useDownload,
} from "./shared/lib";
import { LogoMark } from "./shared/Logo";
import { GithubButton, Nav } from "./shared/Nav";
import { Mascot } from "./sketch/Mascot";
import { Toolbox } from "./sketch/Pencil";
import { Arrow, Rough } from "./sketch/Rough";
import { Mark, Note, SketchBox, SketchButton, Tape } from "./sketch/ui";

const ease = [0.22, 1, 0.36, 1] as const;
const up = (delay: number) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, delay, ease },
});

const HOME = "/";
const DOCS = "/docs/";

function DownloadIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 20h14" />
    </svg>
  );
}

function Landing() {
  const { version } = useDownload();
  return (
    <>
      <section className="relative">
        <div className="mx-auto grid max-w-[1120px] items-center gap-6 px-5 pb-10 pt-24 sm:pt-28 md:grid-cols-[minmax(0,1fr)_auto] md:gap-10 md:pb-16">
          <div className="text-center md:text-left">
            <motion.a
              {...up(0)}
              href={`${REPO_URL}/blob/main/CHANGELOG.md`}
              className="relative isolate mb-7 inline-block -rotate-2 px-4 py-1.5 font-hand text-[17px] text-foreground transition-transform hover:rotate-0"
            >
              <Rough fill="var(--marker)" fillStyle="solid" strokeWidth={1.2} inset={0} />
              <Tape className="-top-3 left-1/2 h-5 w-12 -translate-x-1/2 rotate-3 opacity-70" />
              v{version ?? "0.2.0"} · open source · free
            </motion.a>

            <motion.h1
              {...up(0.1)}
              className="font-hand text-[clamp(52px,8.4vw,104px)] font-bold leading-[0.98] tracking-[-0.01em]"
            >
              AI explains.
              <br />
              <Mark shape="circle" delay={0.9} strokeWidth={3}>
                Sketchy
              </Mark>{" "}
              <span className="text-accent">draws.</span>
            </motion.h1>
            <motion.p
              {...up(0.2)}
              className="mx-auto mt-7 max-w-[54ch] text-[clamp(16px,1.5vw,18.5px)] leading-relaxed text-muted-foreground md:mx-0"
            >
              {TAGLINE}
            </motion.p>
            <motion.div
              {...up(0.3)}
              className="mt-9 flex flex-wrap items-center justify-center gap-4 md:justify-start"
            >
              <SketchButton href="#install" look="primary" size="lg">
                <DownloadIcon />
                Get Sketchy
              </SketchButton>
              <GithubButton size="lg" />
            </motion.div>
            <motion.p
              {...up(0.4)}
              className="mt-6 font-hand text-[17px] text-faint"
            >
              MIT · Claude on web, desktop and phone · Claude Code · Cursor · VS Code
            </motion.p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 30, rotate: 8 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            transition={{ type: "spring", stiffness: 140, damping: 12, delay: 0.5 }}
            className="relative mx-auto pt-10 md:mx-0 md:pr-10 md:pt-12"
          >
            <Mascot size={190} className="max-md:hidden" />
            <Mascot size={96} className="md:hidden" />
          </motion.div>
        </div>

        <div className="relative mx-auto max-w-[1080px] px-3 pb-6 sm:px-5">
          <div className="pointer-events-none absolute -top-14 left-8 hidden items-end gap-1 lg:flex">
            <Note className="-rotate-3 pb-8">
              This is a real chat. Claude wrote the scene,
              <br />
              the real viewer draws it. Click around!
            </Note>
            <Arrow w={70} h={70} from={[4, 10]} to={[50, 62]} bend={-0.3} stroke="var(--note)" delay={1.2} />
          </div>
          {/* No filter or transform may stay on this wrapper: the drawing's fullscreen mode is position: fixed. */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.9, delay: 0.4, ease }}
          >
            <ChatDemo />
          </motion.div>
        </div>
      </section>

      <section className="mx-auto mt-24 flex max-w-[1000px] flex-col gap-28 px-5 sm:mt-32 sm:gap-36">
        <div className="mx-auto w-full max-w-[780px]">
          <Exchange prompt="What else can you draw?">
            <p>
              Whatever is easier to see than to read. I put real things on a stage and only say
              where they go: the pan on the stove, the drill in the wall. Sketchy places them, and
              every step changes the stage. Packs bring the things for each field, and your own repo
              or Arduino sketch works too.
            </p>
            <Gallery />
          </Exchange>
        </div>
        <div className="relative mx-auto w-full max-w-[780px]">
          <Exchange prompt="Can it look less like paper?">
            <p>
              One line changes the whole drawing.{" "}
              <Mark shape="marker">Try it on this page:</Mark>
            </p>
            <Themes />
          </Exchange>
        </div>
      </section>

      <Install />
      <Footer />
    </>
  );
}

type Mode = "chat" | "code";

const MODES: { id: Mode; title: string; hint: string }[] = [
  { id: "chat", title: "In the chat", hint: "Claude · web · desktop · phone" },
  { id: "code", title: "While coding", hint: "Claude Code · Cursor · VS Code" },
];

const swap = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.3, ease },
};

/** A number in a hand-drawn circle. */
function Num({ n }: { n: number }) {
  return (
    <Mark shape="circle" delay={0.2 + n * 0.15} strokeWidth={1.8} inset={-4} className="mr-3 w-5 text-center">
      <span className="font-hand text-[19px] font-bold text-accent">{n}</span>
    </Mark>
  );
}

/** Installing is one more turn of the chat: the answer holds the two ways in. */
function Install() {
  const { href, label, skillHref } = useDownload();
  const [mode, setMode] = useState<Mode>("chat");
  return (
    <section id="install" className="mx-auto mt-28 max-w-[1000px] scroll-mt-24 px-5 pb-16 sm:mt-36">
      <div className="mx-auto max-w-[780px]">
        <Exchange prompt="How do I get this?">
          <p>Two minutes. Where do you work?</p>
          <div role="group" aria-label="Where you use Sketchy" className="mt-5 flex flex-wrap gap-4">
            {MODES.map((m) => (
              <SketchButton key={m.id} pressed={mode === m.id} onClick={() => setMode(m.id)}>
                <span className="flex flex-col items-start leading-none">
                  {m.title}
                  <span className="mt-1 text-[13px] font-normal text-muted-foreground">{m.hint}</span>
                </span>
              </SketchButton>
            ))}
          </div>
          <AnimatePresence mode="wait" initial={false}>
            {mode === "chat" ? (
              <motion.div key="chat" {...swap} className="mt-8">
                <ol className="space-y-3 text-[16px] text-muted-foreground">
                  <li className="flex items-baseline">
                    <Num n={1} />
                    Download the Sketchy skill.
                  </li>
                  <li className="flex items-baseline">
                    <Num n={2} />
                    <span>
                      In Claude, open{" "}
                      <span className="text-foreground">Settings → Capabilities → Skills</span> and
                      upload it.
                    </span>
                  </li>
                  <li className="flex items-baseline">
                    <Num n={3} />
                    Ask Claude to explain something. The drawing appears right in the chat.
                  </li>
                </ol>
                <div className="mt-8">
                  <SketchButton href={skillHref} look="primary" size="lg">
                    <DownloadIcon />
                    Download the skill
                  </SketchButton>
                </div>
                <p className="mt-5 font-hand text-[16px] text-faint">
                  Web, desktop and phone · no server · updates itself
                </p>
              </motion.div>
            ) : (
              <motion.div key="code" {...swap} className="mt-8">
                <p className="text-[16px] text-muted-foreground">
                  The extension runs on your computer and adds photo labeling, SVG, PNG and
                  Excalidraw export and click-to-open files.
                </p>
                <p className="mt-6 text-[15px] text-muted-foreground">
                  Claude desktop app, then start a session in the{" "}
                  <span className="text-foreground">Code</span> tab:
                </p>
                <div className="mt-4">
                  <SketchButton href={href} look="primary">
                    <DownloadIcon />
                    Download for {label}
                  </SketchButton>
                </div>
                <p className="mt-7 text-[15px] text-muted-foreground">
                  Cursor or VS Code, one click (needs Node.js):
                </p>
                <div className="mt-4 flex flex-wrap gap-4">
                  <SketchButton href={CURSOR_INSTALL_URL}>+ Add to Cursor</SketchButton>
                  <SketchButton href={VSCODE_INSTALL_URL}>+ Add to VS Code</SketchButton>
                </div>
                <p className="mt-7 text-[15px] text-muted-foreground">Claude Code in the terminal:</p>
                <SketchBox fill="var(--card)" className="mt-3">
                  <pre className="overflow-x-auto p-4 text-left font-mono text-[12.5px] leading-relaxed text-foreground">
                    {CLAUDE_CODE_INSTALL}
                  </pre>
                </SketchBox>
              </motion.div>
            )}
          </AnimatePresence>
          <a
            href={DOCS}
            className="mt-8 inline-block font-hand text-[19px] font-bold text-foreground hover:text-accent"
          >
            <Mark shape="underline" delay={0.3} strokeWidth={1.8}>
              Read the docs →
            </Mark>
          </a>
        </Exchange>
      </div>
    </section>
  );
}

function FooterLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="hover:text-accent">
      {children}
    </a>
  );
}

function Footer() {
  return (
    <footer className="mx-auto flex max-w-[1000px] flex-col items-center justify-between gap-3 px-5 pb-20 pt-10 font-hand text-[17px] text-muted-foreground sm:flex-row">
      <span className="flex items-center gap-2">
        <LogoMark className="size-6" /> Drawn by hand, mostly · MIT
      </span>
      <span className="flex flex-wrap justify-center gap-x-5 gap-y-2">
        <FooterLink href={DOCS}>Docs</FooterLink>
        <FooterLink href={`${REPO_URL}/blob/main/CHANGELOG.md`}>Changelog</FooterLink>
        <FooterLink href={REPO_URL}>GitHub</FooterLink>
        <FooterLink href="https://davidkubus.dev/impressum">Impressum</FooterLink>
        <FooterLink href="https://davidkubus.dev/datenschutz">Datenschutz</FooterLink>
      </span>
    </footer>
  );
}

export default function App({ page }: { page: "home" | "docs" }) {
  return (
    <>
      <Analytics />
      <Toolbox />
      <Nav
        home={HOME}
        docs={DOCS}
        cta={
          <SketchButton href={`${HOME}#install`} look="primary" size="sm">
            Install
          </SketchButton>
        }
      />
      {page === "home" ? (
        <Landing />
      ) : (
        <>
          <Docs />
          <Footer />
        </>
      )}
    </>
  );
}
