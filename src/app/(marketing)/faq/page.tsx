import type { Metadata } from "next";
import { Reveal } from "@/components/site/Reveal";
import { CtaBand, PageHero, Section } from "@/components/site/PageShell";

export const metadata: Metadata = {
  title: "FAQ · Secret Santa, Sorted",
  description: "Straight answers about PIN locks, leaving a room, dropout repair, anonymous chat, and the gift-fit check.",
};

const QA = [
  [
    "Can the organizer see who I got?",
    "No. Organizer views and endpoints never include assignments, delivery addresses, wishlists, or chat messages. Only you can unlock and scratch off your match.",
  ],
  [
    "What happens if someone shares my portal link?",
    "A bare URL cannot open your account. Every portal requires your personal 4-digit PIN (or signed-in account), and repeated wrong PIN attempts are rate-limited.",
  ],
  [
    "Can someone leave before the draw is sealed?",
    "Yes. Guests can leave a draft room right from their portal, and organizers can remove a guest with an inline confirmation before sealing the draw.",
  ],
  [
    "What if someone drops out after the draw?",
    "The organizer taps Dropout Repair to reshuffle only the fewest possible guests while respecting every exclusion rule. Most of the group keeps their original match.",
  ],
  [
    "How does anonymous chat keep names secret?",
    "Every guest gets two separate threads — one to the person they are gifting and one from their Secret Santa — displayed under playful codenames you can shuffle anytime, with a reminder not to reveal clues.",
  ],
  [
    "Can I stop couples or roommates from drawing each other?",
    "Yes. Add exclusions before drawing, and optionally block mutual two-person swaps so gift chains run through at least three people.",
  ],
  [
    "What if no valid draw exists?",
    "You find out before drawing. The planner explains which exclusions collide in plain language so you can loosen one and run the check again.",
  ],
  [
    "Do guests need an email or account?",
    "No. Friends join through your shared room link with just their name and a quick 4-digit PIN. Creating a username/password or Google account is completely optional.",
  ],
  [
    "Does the gift-fit check work without an AI key?",
    "Yes. When a host configures Gemini or OpenAI it uses them for suggestions; otherwise a built-in fallback analyzer runs on the server automatically.",
  ],
  [
    "I forgot my link or PIN. How do I get back in?",
    "Click “Resume link” in the top bar and enter your group code with your name and PIN (or sign in). If you forgot your PIN, ask your organizer to click Clear PIN next to your name so you can set a new one.",
  ],
];

export default function FaqPage() {
  return (
    <>
      <PageHero
        eyebrow="FAQ"
        title="Good questions,"
        accent="straight answers."
        lead="Everything groups ask before setting up a Secret Santa room."
        gift="butter"
      />
      <Section>
        <Reveal className="faq">
          {QA.map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <i aria-hidden="true" />
              </summary>
              <div className="faq__a">
                <p>{a}</p>
              </div>
            </details>
          ))}
        </Reveal>
      </Section>
      <CtaBand title="Still curious?" body="Try dropping a friend or blocking a pair live in the interactive sandbox." />
    </>
  );
}
