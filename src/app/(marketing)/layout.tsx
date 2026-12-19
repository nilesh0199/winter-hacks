import { HeaderSignInButton } from "@/components/HeaderSignInButton";
import { SiteLinks } from "@/components/site/SiteLinks";
import { SiteNav } from "@/components/site/SiteNav";
import { WinterVillageFooter } from "@/components/ui/WinterVillageFooter";

/** Shared chrome for the public landing & info pages: floating oval nav, sitemap, and winter footer. */
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-surface bg-editorial-grid">
      <SiteNav right={<HeaderSignInButton />} />
      <div className="site-main">{children}</div>
      <SiteLinks />
      <WinterVillageFooter noTopMargin />
    </div>
  );
}
