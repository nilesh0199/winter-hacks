import type { Metadata } from "next";
import { Reveal } from "@/components/site/Reveal";
import { CtaBand, PageHero, Section } from "@/components/site/PageShell";

export const metadata: Metadata = {
  title: "How it works · Secret Santa, Sorted",
  description: "From sharing one room link to a PIN-protected scratch-off reveal and dropout repair.",
};

const STEPS = [
  {
    title: "Create a room and share one link",
    body: "Name your exchange, pick a budget (rupees by default, other currencies available), set a shipping deadline, and choose the reveal date and time in your timezone. Drop the invite link into your group chat so everyone joins on their own.",
    notes: ["Defaults to INR and Indian Standard Time", "Local time shown for guests in other cities", "No spreadsheet needed"],
  },
  {
    title: "Guests join, set a PIN & fill their Vibe Deck",
    body: "Each friend joins with their name and a quick 4-digit PIN (or signs in with a username or Google). They add wishlist items, shipping notes, and flip through the 10-card Holiday Vibe Deck with optional “please skip” dealbreakers.",
    notes: ["Guests can leave freely before the draw", "Organizers can remove guests or clear a forgotten PIN", "Bare links never open an account"],
  },
  {
    title: "Add exclusions",
    body: "Partners, roommates, or last year’s match: mark who should not be paired. You can also prevent two-person mutual swaps so gift chains always flow through at least three guests.",
    notes: ["Exclusions apply in both directions", "Works cleanly with small and large groups"],
  },
  {
    title: "Check rules before sealing the draw",
    body: "Before anyone is matched, the planner verifies that a valid draw actually exists. If exclusions clash, it points out the exact conflict in plain language so you can tweak a rule instead of guessing.",
    notes: ["Catches impossible setups early", "Live sandbox available at /demo"],
  },
  {
    title: "Run the organizer-blind draw",
    body: "When the group is ready, run the randomized draw. Every guest’s assignment is sealed immediately and kept off the organizer’s dashboard, network responses, and exports.",
    notes: ["Randomized across valid arrangements", "Organizer never sees who drew whom"],
  },
  {
    title: "Scratch off, chat & check gift ideas",
    body: "Guests unlock their private portal and scratch off a golden card (or spin the reveal drum) to see their match. They can send anonymous questions using playful codenames, test gift ideas with the Fit Check, and stamp progress from Picked to Shipped.",
    notes: ["Two separate chat threads with unread badges", "Quiet-hours hint for remote timezones", "Gift Fit Check works even with no API key"],
  },
  {
    title: "Someone drops out? Repair without redrawing",
    body: "If a guest leaves after the draw, only the smallest possible set of assignments changes. Most of the time the group stays completely intact apart from one clean bypass.",
    notes: ["One-tap repair from the organizer dashboard", "Everyone else keeps their original match"],
  },
];

export default function HowItWorksPage() {
  return (
    <>
      <PageHero
        eyebrow="How it works"
        title="Seven calm steps from a group chat to"
        accent="a sealed draw."
        lead="Share one link once. Everyone adds their own wishlist and tastes, the planner checks your rules, and nobody sees who drew whom."
        gift="sage"
      />

      <Section>
        <ol className="steps">
          {STEPS.map((s, i) => (
            <Reveal as="li" key={s.title} className="step" delay={50}>
              <span className="step__num">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </div>
              <div className="step__note">
                <b>Good to know</b>
                {s.notes.map((n) => (
                  <div key={n}>{n}</div>
                ))}
              </div>
            </Reveal>
          ))}
        </ol>
      </Section>

      <Section tone="tint">
        <Reveal>
          <p className="eyebrow">Two roles</p>
          <h2 className="h2">
            The organizer runs it. <em>The guests keep the secret.</em>
          </h2>
        </Reveal>
        <Reveal className="roles" delay={70}>
          <div className="role">
            <h3>What the organizer manages</h3>
            <ul>
              <li>Creates the room, budget, dates, and invite link</li>
              <li>Adds exclusions and runs the pre-draw check</li>
              <li>Sees who has joined, locked their PIN, and opened their link</li>
              <li>Handles late dropouts with minimal-change repair</li>
            </ul>
          </div>
          <div className="role role--no">
            <h3>Never shown to the organizer</h3>
            <ul>
              <li>Who anyone drew</li>
              <li>Delivery addresses and gate notes</li>
              <li>Wishlists and Vibe Quiz picks</li>
              <li>Anonymous chat messages</li>
            </ul>
          </div>
        </Reveal>
      </Section>

      <CtaBand />
    </>
  );
}
