import type { Metadata } from "next";
import { CtaBand, PageHero } from "@/components/site/PageShell";

export const metadata: Metadata = {
  title: "Terms · Secret Santa, Sorted",
  description: "Plain-language rules for using Secret Santa, Sorted.",
};

export default function TermsPage() {
  return (
    <>
      <PageHero
        eyebrow="Terms"
        title="The small print,"
        accent="kept small."
        lead="Simple, plain-language rules for using Secret Santa, Sorted."
        gift="lilac"
      />
      <div style={{ background: "var(--s-paper)", padding: "52px clamp(20px,4vw,56px) clamp(56px,8vw,100px)" }}>
        <article className="prose" style={{ maxWidth: 760, margin: "0 auto" }}>
          <section>
            <h2>Using the app</h2>
            <p>Use Secret Santa, Sorted to organize friendly gift exchanges. Respect other participants, keep anonymous chat kind, and don’t attempt to guess other people’s PINs or overload the service.</p>
          </section>
          <section>
            <h2>Organizers and guests</h2>
            <p>Organizers manage who is invited, the budget, dates, and exclusion rules. Guests are responsible for keeping their own PIN private and adding accurate wishlist or shipping details.</p>
          </section>
          <section>
            <h2>Gifts are between participants</h2>
            <p>The app helps with matching, wishlists, and anonymous coordination. Buying and shipping gifts happens between participants. The gift-fit check offers guidance only — always double-check allergies and sizes.</p>
          </section>
          <section>
            <h2>Availability</h2>
            <p>This open-source project is provided as is and may be updated over time. See our <a href="/privacy">privacy page</a> for how data is handled.</p>
            <p className="mono" style={{ fontSize: 12.5, color: "var(--s-muted)" }}>
              Last updated December 19, 2026
            </p>
          </section>
        </article>
      </div>
      <CtaBand />
    </>
  );
}
