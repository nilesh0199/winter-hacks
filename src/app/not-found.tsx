import { RecoveryActionsBar } from "@/components/HeaderSignInButton";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { SleepingCatIllustration } from "@/components/ui/SleepingCatIllustration";
import { WinterVillageFooter } from "@/components/ui/WinterVillageFooter";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col justify-between bg-surface bg-editorial-grid">
      <main className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="w-full rounded-xl border border-black/15 bg-white p-6 text-center sm:p-8">
          <div className="mb-3 flex justify-center">
            <BrandLogo size="lg" />
          </div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-accent">
            404 · Page Not Found
          </p>

          <div className="my-2">
            <SleepingCatIllustration />
          </div>

          <h1 className="font-serif text-2xl font-medium tracking-tight text-ink sm:text-3xl">
            Shh… this page curled up for a nap
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-ink-muted">
            We couldn&apos;t find that Secret Santa route or invite link.
            Recover your portal with your Group Code &amp; Name, or head back
            home.
          </p>
          <RecoveryActionsBar />
        </div>
      </main>
      <WinterVillageFooter />
    </div>
  );
}
