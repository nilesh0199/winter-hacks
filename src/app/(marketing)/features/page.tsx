import type { Metadata } from "next";
import { Reveal } from "@/components/site/Reveal";
import { CtaBand, PageHero, Section } from "@/components/site/PageShell";

export const metadata: Metadata = {
  title: "Features · Secret Santa, Sorted",
  description: "Room-first setup, PIN-locked scratch-off reveals, anonymous codename chat, dropout repair, and zero-waste gift-fit checks.",
};

const FEATURES = [
  {
    t: "Room-first invite links",
    b: "Create a room once and share one join code or link. Friends enter their own city, timezone, wishlist, and Vibe Quiz instead of making the organizer type everything.",
  },
  {
    t: "Pre-draw conflict checks",
    b: "Spots impossible exclusions and forced two-person swaps before you seal the draw, explaining what to relax in plain language.",
  },
  {
    t: "Minimal-change dropout repair",
    b: "When a guest steps out after drawing, only the fewest possible matches update so the rest of the group keeps shopping normally.",
  },
  {
    t: "PIN-locked private portals",
    b: "Every guest portal sits behind a personal 4-digit PIN (or signed-in account), and organizer endpoints never receive assignments, addresses, wishlists, or chat.",
  },
  {
    t: "Golden scratch-off reveal",
    b: "Skip boring static emails. Guests scratch off a golden holiday card — or spin the reveal drum — when they are ready to meet their match.",
  },
  {
    t: "Holiday Vibe Card Deck",
    b: "A quick 10-card swipeable deck plus “please skip” dealbreakers (no mugs, no nuts, no wool) so your Santa buys something you actually want.",
  },
  {
    t: "Two-channel anonymous chat",
    b: "Message your recipient and reply to your own Santa in separate threads using playful codenames, unread counters, browser reply alerts, and quiet-hour hints.",
  },
  {
    t: "Zero-waste gift-fit check",
    b: "Type any gift idea to check it against interests, allergies, climate, and budget before spending. Works even offline with a built-in fallback analyzer.",
  },
  {
    t: "Gift journey stamp trail",
    b: "Secretly stamp progress from Picked → Ordered → Wrapped → Shipped with an optional note so your recipient feels the build-up without learning who you are.",
  },
  {
    t: "Reveal Night guess game",
    b: "Once gift-open time arrives, guests can lock in their guess for who their Secret Santa was and celebrate the reveal together.",
  },
];

const INCLUDED = [
  ["Sign-in options", "Username & password (no email needed), Google sign-in, or quick 4-digit PIN"],
  ["Currencies & time", "INR and IST by default, with global currencies and per-guest local times"],
  ["Guest departure", "Leave a draft room directly; post-draw dropouts repaired by the organizer"],
  ["Forgotten PINs", "Organizer can safely clear a guest’s PIN so they can set a new one"],
  ["Live sandbox", "Try exclusions, dropouts, and gift-fit scoring anytime at /demo"],
];

export default function FeaturesPage() {
  return (
    <>
      <PageHero
        eyebrow="Features"
        title="Everything a fair exchange needs,"
        accent="nothing it doesn’t."
        lead="Built around the real things that make Secret Santa fun — and the snags that usually ruin it: leaked matches, late dropouts, and gifts nobody uses."
        gift="cream"
      />

      <Section>
        <Reveal>
          <p className="eyebrow">What it does</p>
          <h2 className="h2">
            Ten thoughtful details, <em>working together.</em>
          </h2>
        </Reveal>
        <div className="feat-grid">
          {FEATURES.map((f, i) => (
            <Reveal key={f.t} className="cell" delay={(i % 2) * 70}>
              <span className="cell__n">{String(i + 1).padStart(2, "0")}</span>
              <h3>{f.t}</h3>
              <p>{f.b}</p>
            </Reveal>
          ))}
        </div>
      </Section>

      <Section tone="tint">
        <Reveal>
          <p className="eyebrow">Included in every room</p>
          <h2 className="h2">
            Ready out of <em>the box.</em>
          </h2>
          <table className="spec">
            <tbody>
              {INCLUDED.map(([k, v]) => (
                <tr key={k}>
                  <th scope="row">{k}</th>
                  <td>{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Reveal>
      </Section>

      <CtaBand />
    </>
  );
}
