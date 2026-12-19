export type GiftJourneyStep = "picked" | "ordered" | "wrapped" | "dispatched";

export interface GiftJourneyMeta {
  id: GiftJourneyStep;
  label: string;
  recipientMessage: string;
  shortLabel: string;
}

export const GIFT_JOURNEY_STEPS: GiftJourneyMeta[] = [
  {
    id: "picked",
    label: "Idea picked",
    shortLabel: "Picked",
    recipientMessage: "Your Secret Santa has picked a gift idea for you.",
  },
  {
    id: "ordered",
    label: "Ordered",
    shortLabel: "Ordered",
    recipientMessage: "Your gift has been ordered and is on the way to wrapping.",
  },
  {
    id: "wrapped",
    label: "Wrapped",
    shortLabel: "Wrapped",
    recipientMessage: "Your gift is wrapped and ready for dispatch.",
  },
  {
    id: "dispatched",
    label: "Dispatched",
    shortLabel: "Shipped",
    recipientMessage: "Your Secret Santa has dispatched your gift!",
  },
];

export function getGiftJourneyMeta(
  step?: GiftJourneyStep
): GiftJourneyMeta | null {
  if (!step) return null;
  return GIFT_JOURNEY_STEPS.find((s) => s.id === step) ?? null;
}

export const SANTA_CODENAMES = [
  "Pine Courier",
  "Cinnamon Elf",
  "Frost Dispatch",
  "Mitten Express",
  "Nutmeg Owl",
  "Holly Runner",
  "Cedar Fox",
  "Tinsel Post",
  "Starlight Sled",
  "Cocoa Carrier",
  "Lantern Wren",
  "Winter Mail",
] as const;

export function pickRandomCodename(exclude?: string): string {
  const pool = SANTA_CODENAMES.filter((c) => c !== exclude);
  const idx = Math.floor(Math.random() * pool.length);
  return pool[idx] ?? SANTA_CODENAMES[0];
}

export const QUICK_REACTIONS = [
  "Got it",
  "Great hint",
  "Thanks!",
  "Noted",
] as const;

export interface VibeQuestion {
  id: string;
  prompt: string;
  deck: "cranberry" | "pine" | "gold";
  core?: boolean;
  options: [
    { value: string; label: string; hint: string; iconKey: string },
    { value: string; label: string; hint: string; iconKey: string },
  ];
}

export const VIBE_QUIZ_QUESTIONS: VibeQuestion[] = [
  {
    id: "treat",
    prompt: "Movie-night snack box?",
    deck: "cranberry",
    core: true,
    options: [
      { value: "sweet", label: "Sweet & chocolatey", hint: "Truffles, cookies, cocoa", iconKey: "cookie" },
      { value: "savory", label: "Savory & crunchy", hint: "Spiced nuts, chips, ramen", iconKey: "flame" },
    ],
  },
  {
    id: "weekend",
    prompt: "Your dream winter Sunday?",
    deck: "pine",
    core: true,
    options: [
      { value: "cozy", label: "Cozy indoor cocoon", hint: "Blankets, books, warm lamp", iconKey: "home" },
      { value: "outdoors", label: "Roads & adventures", hint: "Trips, cafes, long walks", iconKey: "compass" },
    ],
  },
  {
    id: "giftStyle",
    prompt: "Which gift wins instantly?",
    deck: "gold",
    core: true,
    options: [
      { value: "practical", label: "Daily-use upgrade", hint: "Gear I'll use every week", iconKey: "wrench" },
      { value: "fun", label: "Playful desk delight", hint: "Charming, quirky, smile-worthy", iconKey: "sparkles" },
    ],
  },
  {
    id: "brew",
    prompt: "Pick your fuel of choice",
    deck: "cranberry",
    core: true,
    options: [
      { value: "coffee", label: "Bold coffee", hint: "Pour-over, cold brew, espresso", iconKey: "coffee" },
      { value: "tea", label: "Tea or hot cocoa", hint: "Chai, matcha, winter chocolate", iconKey: "cup" },
    ],
  },
  {
    id: "surprise",
    prompt: "How brave should Santa be?",
    deck: "pine",
    core: true,
    options: [
      { value: "surprise", label: "Surprise me wildly", hint: "Go off-script with a twist", iconKey: "wand" },
      { value: "wishlist", label: "Stay near wishlist", hint: "Safe bets I already love", iconKey: "bookmark" },
    ],
  },
  // Fun rotating bonus rounds
  {
    id: "aesthetic",
    prompt: "Your room energy is more…",
    deck: "gold",
    options: [
      { value: "minimal", label: "Clean & minimal", hint: "Matte, calm, clutter-free", iconKey: "layers" },
      { value: "eclectic", label: "Warm & eclectic", hint: "Posters, textures, color pops", iconKey: "palette" },
    ],
  },
  {
    id: "evening",
    prompt: "Pick a Friday night vibe",
    deck: "cranberry",
    options: [
      { value: "boardgames", label: "Games & group chaos", hint: "Cards, trivia, loud laughs", iconKey: "dice" },
      { value: "chill", label: "Vinyl, movie & calm", hint: "Slow evening, headphones on", iconKey: "music" },
    ],
  },
  {
    id: "flavor",
    prompt: "Heat tolerance check",
    deck: "pine",
    options: [
      { value: "spicy", label: "Bring the chili crisp", hint: "Bold spices & tangy kicks", iconKey: "flame" },
      { value: "mild", label: "Classic & comforting", hint: "Buttery, mellow, cozy", iconKey: "star" },
    ],
  },
  {
    id: "craft",
    prompt: "What feels more thoughtful?",
    deck: "gold",
    options: [
      { value: "handmade", label: "Artisan & handmade", hint: "Small-batch, local, crafty", iconKey: "heart" },
      { value: "techy", label: "Clever gadgetry", hint: "Sleek, tactile, smart tools", iconKey: "cpu" },
    ],
  },
  {
    id: "schedule",
    prompt: "Honestly, you are a…",
    deck: "cranberry",
    options: [
      { value: "morning", label: "Early-bird starter", hint: "Sunrise playlists & routines", iconKey: "sun" },
      { value: "nightowl", label: "Midnight creator", hint: "Late snacks & glowing screens", iconKey: "moon" },
    ],
  },
];

export const VIBE_DEALBREAKERS = [
  "No mugs",
  "No scented candles",
  "No keychains",
  "No showpieces",
  "No dairy / lactose",
  "No nuts",
  "No wool",
  "No caffeine",
] as const;

export interface VibePersona {
  id: string;
  title: string;
  tagline: string;
  stampCode: string;
  theme: "pine" | "cranberry" | "gold";
  clues: string[];
}

export function computeVibePersona(quiz: Record<string, string>): VibePersona {
  const cozy = quiz.weekend === "cozy";
  const sweet = quiz.treat === "sweet";
  const practical = quiz.giftStyle === "practical";
  const coffee = quiz.brew === "coffee";
  const surprise = quiz.surprise === "surprise";

  if (cozy && sweet && !coffee) {
    return {
      id: "hearthkeeper",
      title: "The Hearthside Dreamer",
      tagline: "Runs on warm blankets, cocoa refills, and slow Sunday magic.",
      stampCode: "WINTER · 01",
      theme: "cranberry",
      clues: ["Cozy throws", "Artisan cocoa", "Slow-evening treats"],
    };
  }
  if (coffee && practical) {
    return {
      id: "caffeine-builder",
      title: "The Espresso Tactician",
      tagline: "Loves daily gear that earns its desk space — and great beans.",
      stampCode: "WINTER · 02",
      theme: "pine",
      clues: ["Specialty coffee", "Sleek daily carry", "Zero clutter"],
    };
  }
  if (!cozy && surprise) {
    return {
      id: "trailblazer",
      title: "The Frostbound Explorer",
      tagline: "Built for spontaneous detours, carry-on hacks, and plot twists.",
      stampCode: "WINTER · 03",
      theme: "gold",
      clues: ["Travel-friendly gear", "Bold snacks", "Fun surprises"],
    };
  }
  if (!practical && surprise) {
    return {
      id: "curator",
      title: "The Desk-Joy Curator",
      tagline: "Turns ordinary desks into museums of charming little finds.",
      stampCode: "WINTER · 04",
      theme: "cranberry",
      clues: ["Quirky desk objects", "Small-batch craft", "Color pops"],
    };
  }
  if (cozy && practical) {
    return {
      id: "minimalist",
      title: "The Quiet Atelier",
      tagline: "Prefers fewer, better things with clean craft and lasting warmth.",
      stampCode: "WINTER · 05",
      theme: "pine",
      clues: ["Refined essentials", "Clean materials", "Calm rituals"],
    };
  }
  return {
    id: "wildcard",
    title: "The Holiday Wildcard",
    tagline: "Hard to box in — just bring heart, flavor, and zero novelty mugs.",
    stampCode: "WINTER · 06",
    theme: "gold",
    clues: ["Consumable favorites", "Thoughtful wildcards", "Personal notes"],
  };
}

const VIBE_LABEL_MAP: Record<string, string> = VIBE_QUIZ_QUESTIONS.reduce(
  (acc, q) => {
    for (const opt of q.options) {
      acc[opt.value] = opt.label;
    }
    return acc;
  },
  {} as Record<string, string>
);

export function formatVibeAnswer(value: string): string {
  return VIBE_LABEL_MAP[value] ?? value;
}

export function summarizeVibeQuiz(quiz?: Record<string, string>): string {
  if (!quiz) return "";
  const answers = VIBE_QUIZ_QUESTIONS.map((q) => quiz[q.id])
    .filter(Boolean)
    .map((v) => formatVibeAnswer(v));
  if (quiz._dealbreakers) {
    const skips = quiz._dealbreakers.split("|").filter(Boolean);
    if (skips.length > 0) {
      answers.push(`Skip: ${skips.join(", ")}`);
    }
  }
  return answers.join(", ");
}

export function buildWhatsAppShareUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export const CHEER_PRESETS = [
  "Draw is sealed — tap your envelope to see your match!",
  "Friendly reminder: add your wishlist & vibe quiz hints!",
  "One week left — time to order or wrap your gift.",
  "Reveal Night is almost here — keep those matches secret!",
] as const;

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    return null;
  }
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) audioCtx = new Ctor();
  if (audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => undefined);
  }
  return audioCtx;
}

/**
 * Plays a gentle synthesized winter chime via Web Audio API.
 * Strictly opt-in (call only when user enabled sound chimes).
 */
export function playFestiveChime(
  kind: "open" | "stamp" | "cheer" | "reveal" = "open"
) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes =
      kind === "stamp"
        ? [523.25, 659.25]
        : kind === "cheer"
          ? [587.33, 739.99, 880]
          : kind === "reveal"
            ? [523.25, 659.25, 783.99, 1046.5]
            : [523.25, 783.99];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.055, now + idx * 0.08 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.45);
    });
  } catch {
    // Ignore audio restrictions silently
  }
}

export function isSoundEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem("sss-sound") === "on";
  } catch {
    return false;
  }
}

export function setSoundEnabled(enabled: boolean) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem("sss-sound", enabled ? "on" : "off");
  } catch {
    // Ignore storage error
  }
}
