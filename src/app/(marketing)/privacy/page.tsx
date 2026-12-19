import type { Metadata } from "next";
import { Reveal } from "@/components/site/Reveal";
import { CtaBand, PageHero } from "@/components/site/PageShell";

export const metadata: Metadata = {
  title: "Privacy · Secret Santa, Sorted",
  description: "Plain-language guide to what Secret Santa, Sorted stores, who can see it, and how portals stay private.",
};

const TOC = [
  ["collect", "What we store"],
  ["see", "Who can see what"],
  ["access", "How portals stay locked"],
  ["ai", "The gift-fit check"],
  ["cookies", "Cookies and browser storage"],
  ["choices", "Your choices"],
  ["contact", "Contact"],
];

export default function PrivacyPage() {
  return (
    <>
      <PageHero
        eyebrow="Privacy"
        title="Your match is a secret."
        accent="We built it that way."
        lead="This page explains plainly what the app stores, who can see each piece, and how private portals stay locked."
        gift="crimson"
      />

      <div style={{ background: "var(--s-paper)", padding: "52px clamp(20px,4vw,56px) 0" }}>
        <Reveal className="facts">
          <div className="fact">
            <b>Organizer-blind</b>
            <span>Organizer screens and APIs never return matches, addresses, wishlists, or chat messages.</span>
          </div>
          <div className="fact">
            <b>PIN-protected links</b>
            <span>A forwarded URL alone cannot open someone’s portal — it requires their personal PIN or signed-in account.</span>
          </div>
          <div className="fact">
            <b>No ad trackers</b>
            <span>Zero advertising pixels or third-party analytics scripts.</span>
          </div>
        </Reveal>
      </div>

      <div style={{ background: "var(--s-paper)", padding: "0 clamp(20px,4vw,56px) clamp(56px,8vw,100px)" }}>
        <div className="legal">
          <aside className="toc" aria-label="On this page">
            <p>On this page</p>
            <ol>
              {TOC.map(([id, label]) => (
                <li key={id}>
                  <a href={`#${id}`}>{label}</a>
                </li>
              ))}
            </ol>
          </aside>

          <article className="prose">
            <section id="collect">
              <h2>What we store</h2>
              <p>Only the details an exchange needs to run:</p>
              <ul>
                <li><strong>Room details:</strong> title, optional welcome note, budget and currency, shipping deadline, reveal date/time, and timezone.</li>
                <li><strong>Guest profile:</strong> display name, optional city/timezone, wishlist items, Vibe Quiz choices, and delivery address or notes if added.</li>
                <li><strong>Exclusions:</strong> which pairs should not be matched.</li>
                <li><strong>Anonymous chat &amp; progress:</strong> messages between paired guests, random codenames, and optional gift journey stamps.</li>
                <li><strong>Optional accounts &amp; PINs:</strong> username, display name, and hashed passwords or 4-digit PINs (never stored as plain text).</li>
              </ul>
            </section>

            <section id="see">
              <h2>Who can see what</h2>
              <table>
                <thead>
                  <tr>
                    <th>Information</th>
                    <th>You (guest)</th>
                    <th>Organizer</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Who you drew</td>
                    <td><i className="yes" />Only you</td>
                    <td><i className="no" />Never</td>
                  </tr>
                  <tr>
                    <td>Who drew you</td>
                    <td><i className="no" />Hidden until Reveal Night</td>
                    <td><i className="no" />Never</td>
                  </tr>
                  <tr>
                    <td>Delivery address &amp; notes</td>
                    <td><i className="yes" />You &amp; your Santa only</td>
                    <td><i className="no" />Never</td>
                  </tr>
                  <tr>
                    <td>Wishlist &amp; Vibe Quiz</td>
                    <td><i className="yes" />You &amp; your Santa only</td>
                    <td><i className="no" />Never</td>
                  </tr>
                  <tr>
                    <td>Anonymous chat messages</td>
                    <td><i className="yes" />Your two threads</td>
                    <td><i className="no" />Never</td>
                  </tr>
                  <tr>
                    <td>Names, cities, timezones &amp; exclusions</td>
                    <td><i className="yes" />Names &amp; cities</td>
                    <td><i className="yes" />Yes</td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section id="access">
              <h2>How portals stay locked</h2>
              <p>Organizer dashboards and every participant portal require verification before showing private data. Guests verify with a personal PIN (with rate limiting on repeated wrong guesses) or by signing into their linked account. Once verified, a signed HttpOnly cookie keeps you unlocked in your own browser.</p>
              <p>Anonymous chat separates the two conversations — one to the person you are gifting and one from your Secret Santa — using playful codenames so neither side sees the other’s real name.</p>
            </section>

            <section id="ai">
              <h2>The gift-fit check</h2>
              <p>When you check a gift idea, the app compares it against your recipient’s wishlist, Vibe Quiz answers, dealbreakers, and budget. If the server host has configured Gemini or OpenAI, those preference details may be sent to generate suggestions. Otherwise, the built-in server analyzer runs locally and nothing leaves the server.</p>
            </section>

            <section id="cookies">
              <h2>Cookies and browser storage</h2>
              <ul>
                <li><strong>Session &amp; portal unlock cookies:</strong> HttpOnly cookies used solely to remember that you unlocked a room or signed into your account.</li>
                <li><strong>Recent exchanges &amp; preferences:</strong> stored only inside your own browser (theme choice, recently opened links, and sound toggle).</li>
              </ul>
              <p>We do not set advertising or analytics cookies.</p>
            </section>

            <section id="choices">
              <h2>Your choices</h2>
              <ul>
                <li>Join with just a room code and 4-digit PIN — no email required.</li>
                <li>Leave a draft room directly before the draw, or ask the organizer to repair the draw if you must step out afterward.</li>
                <li>Leave wishlist items, delivery notes, or Vibe Quiz cards blank whenever you prefer.</li>
                <li>Sign out at any time to clear your session cookie.</li>
              </ul>
            </section>

            <section id="contact">
              <h2>Contact</h2>
              <p>
                Questions or bug reports? Open an issue on the{" "}
                <a href="https://github.com/nilesh0199/winter-hacks" target="_blank" rel="noreferrer">
                  project repository
                </a>
                . Whoever hosts a copy of the app controls its retention settings and contact address.
              </p>
              <p className="mono" style={{ fontSize: 12.5, color: "var(--s-muted)" }}>
                Last updated December 19, 2026
              </p>
            </section>
          </article>
        </div>
      </div>

      <CtaBand title="Keep the surprise." body="Create a room where even the organizer can’t peek." />
    </>
  );
}
