import { SantaHero } from "@/components/hero/SantaHero";
import { HomeSections } from "@/components/site/HomeSections";
import { Marquee } from "@/components/site/Marquee";
import { CtaBand } from "@/components/site/PageShell";

export default function HomePage() {
  return (
    <div>
      <SantaHero />
      <Marquee />
      <HomeSections />
      <CtaBand
        title="Ready to draw names?"
        body="Set up a private gift room in a minute, then share one link with your group."
      />
    </div>
  );
}
