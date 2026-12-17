import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { CreateExchangeForm } from "@/components/CreateExchangeForm";
import { HeaderSignInButton } from "@/components/HeaderSignInButton";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { MagneticWrap } from "@/components/ui/MagneticButton";
import { WinterVillageFooter } from "@/components/ui/WinterVillageFooter";

const PILLARS = [
  {
    num: "01",
    title: "Pre-Draw Feasibility Diagnostics",
    body: "Detects Hall bottlenecks, impossible exclusions, and forced 2-person swaps before you draw — and explains the exact constraint conflict in plain language.",
  },
  {
    num: "02",
    title: "Minimal-Change Dropout Repair",
    body: "Bridges a 1-person bypass when permitted, or solves exact minimum-cost Hungarian cycle repair when exclusions block the bypass.",
  },
  {
    num: "03",
    title: "Organizer-Blind Seal & Zero-Waste Fit Check",
    body: "Matches stay encrypted with AES-256-GCM. Givers get anonymous gift chat and a private AI fit check that catches allergies or clutter before buying.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-surface bg-editorial-grid">
      <header className="sticky top-0 z-30 border-b border-black/10 bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-6 sm:py-3.5">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-2 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:gap-2.5"
          >
            <BrandLogo size="md" href={null} />
            <span className="hidden truncate whitespace-nowrap font-serif text-base font-medium tracking-tight text-ink min-[410px]:inline">
              Secret Santa<span className="hidden sm:inline">, Sorted</span>
            </span>
          </Link>
          <nav className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <HeaderSignInButton />
            <MagneticWrap strength={0.16} className="hidden sm:inline-block">
              <Link
                href="/demo"
                className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-full border border-black/15 bg-white px-3.5 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle"
              >
                <Sparkles className="h-3.5 w-3.5 text-accent" />
                <span>Algorithm Sandbox</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-ink-muted" />
              </Link>
            </MagneticWrap>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
        <div className="grid items-start gap-12 lg:grid-cols-[1fr_1.1fr]">
          <section className="space-y-8 lg:pt-2">
            <div>
              <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted">
                <span>Remote Exchange · 2026</span>
                <span className="h-px flex-1 bg-black/15" />
              </div>

              <div className="mt-4 overflow-hidden">
                <h1 className="animate-mask-wipe font-serif text-4xl font-medium leading-[1.08] tracking-[-0.025em] text-ink sm:text-[44px]">
                  Fair gift matching that survives late dropouts without
                  spoiling the draw.
                </h1>
              </div>

              <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-ink-muted">
                Built for friends across cities. Verify tricky exclusions before
                drawing, keep matches sealed even from the organizer, and repair
                dropouts by reassigning the smallest possible set of people.
              </p>
            </div>

            {/* Numbered editorial ledger — flat on paper, no card-in-card slop */}
            <div className="divide-y divide-black/10 border-y border-black/10">
              {PILLARS.map((item) => (
                <div
                  key={item.num}
                  className="grid grid-cols-[36px_1fr] gap-3 py-4"
                >
                  <span className="pt-0.5 font-mono text-xs font-medium text-accent">
                    {item.num}
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-ink">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                      {item.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <CreateExchangeForm />
          </section>
        </div>
      </main>

      <WinterVillageFooter />
    </div>
  );
}
