import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { CreateExchangeForm } from "@/components/CreateExchangeForm";
import { HeaderSignInButton } from "@/components/HeaderSignInButton";
import { InteractiveShowcase } from "@/components/InteractiveShowcase";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { MagneticWrap } from "@/components/ui/MagneticButton";
import { WinterVillageFooter } from "@/components/ui/WinterVillageFooter";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-surface bg-editorial-grid">
      <header className="sticky top-0 z-30 border-b border-black/10 bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 px-4 py-3 sm:px-6 sm:py-3.5 lg:px-8">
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

      <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <div className="grid items-start gap-10 lg:grid-cols-[0.95fr_1.15fr] lg:gap-12">
          <InteractiveShowcase />

          <section className="min-w-0">
            <CreateExchangeForm />
          </section>
        </div>
      </main>

      <WinterVillageFooter />
    </div>
  );
}
