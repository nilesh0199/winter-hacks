import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CreateExchangeForm } from "@/components/CreateExchangeForm";
import { InteractiveShowcase } from "@/components/InteractiveShowcase";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { WinterVillageFooter } from "@/components/ui/WinterVillageFooter";

export const metadata: Metadata = {
  title: "Create a gift room · Secret Santa, Sorted",
  description: "Set up a private Secret Santa room with exclusions, budgets, and shareable invite links.",
};

/**
 * Dedicated room-creation page without the floating marketing navigation bar,
 * keeping organizers focused while setting up their exchange.
 */
export default function CreateExchangePage() {
  return (
    <div className="min-h-screen bg-surface bg-editorial-grid">
      <header className="sticky top-0 z-30 border-b border-black/10 bg-surface-card/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <Link
              href="/"
              aria-label="Back to home"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-black/10 bg-surface text-ink transition-colors hover:bg-surface-subtle"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <BrandLogo size="md" href="/" />
            <div className="min-w-0">
              <p className="truncate font-serif text-base font-medium leading-tight text-ink sm:text-lg">
                Create a gift room
              </p>
              <p className="hidden text-xs text-ink-muted sm:block">
                Set up your room once, then share one invite link with your group.
              </p>
            </div>
          </div>
          <ThemeToggle compact />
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
