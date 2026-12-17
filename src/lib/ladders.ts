import type { MarkerSeed } from "./types";

/**
 * Starter ladders. Not lesson plans: the markers people in that world actually use to size each other up.
 * Tiers 0..4 = first steps / getting there / solid / advanced / elite. `counts: false` is flavour: it marks
 * the timeline (a surf trip says a lot about commitment) but doesn't move your tier.
 */
export const LADDERS: Record<string, MarkerSeed[]> = {
  surfing: [
    { key: "whitewater", label: "Stood up on whitewater", tier: 0, kind: "did" },
    { key: "paddle-out", label: "Paddled out past the break", detail: "On your own, on a normal day", tier: 0, kind: "did" },
    { key: "green-wave", label: "Caught a green wave", detail: "An unbroken one, and rode it", tier: 1, kind: "did" },
    { key: "turn", label: "Turned on the face", detail: "Bottom turn, top turn, back down", tier: 1, kind: "did" },
    { key: "real-board", label: "Bought a real board", detail: "Not a foamie", tier: 1, kind: "did", counts: false },
    { key: "surf-trip", label: "Went on a surf trip", detail: "Travelled somewhere for the waves", tier: 2, kind: "did", counts: false },
    { key: "linked-turns", label: "Linked turns down the line", tier: 2, kind: "did" },
    { key: "overhead", label: "Surfed overhead", tier: 3, kind: "did" },
    { key: "barrel", label: "Got barreled", detail: "In and out. Counts even if it was short.", tier: 3, kind: "did" },
    { key: "reef", label: "Surfed a heavy reef break", tier: 4, kind: "did" },
    { key: "air", label: "Landed an air", tier: 4, kind: "did" },
    { key: "contest", label: "Competed in a contest", tier: 3, kind: "standing" },
    { key: "qs", label: "Competed on the QS", detail: "Or a national tour", tier: 4, kind: "standing" },
  ],
  snowboarding: [
    { key: "lift", label: "Got off the lift without falling", tier: 0, kind: "did", counts: false },
    { key: "linked", label: "Linked turns down a green", tier: 0, kind: "did" },
    { key: "blue", label: "Rode a blue top to bottom", detail: "Without stopping to sit down", tier: 1, kind: "did" },
    { key: "switch", label: "Rode switch", tier: 1, kind: "did" },
    { key: "black", label: "Rode a black run", tier: 2, kind: "did" },
    { key: "park-jump", label: "Cleared a park jump", tier: 2, kind: "did" },
    { key: "powder", label: "Rode a real powder day", tier: 2, kind: "did", counts: false },
    { key: "360", label: "Spun a 360 off a jump", tier: 3, kind: "did" },
    { key: "backcountry", label: "Rode backcountry", detail: "Hiked or split for it", tier: 3, kind: "did" },
    { key: "cliff", label: "Dropped a cliff", tier: 4, kind: "did" },
    { key: "instructor", label: "Taught it", detail: "Instructor, coach, guide", tier: 4, kind: "standing" },
  ],
  skateboarding: [
    { key: "push", label: "Pushed around comfortably", tier: 0, kind: "did" },
    { key: "ollie", label: "Landed an ollie", tier: 0, kind: "did" },
    { key: "drop-in", label: "Dropped in on a ramp", tier: 1, kind: "did" },
    { key: "kickflip", label: "Landed a kickflip", tier: 1, kind: "did" },
    { key: "grind", label: "Did a 50-50 on a ledge", tier: 2, kind: "did" },
    { key: "stairs", label: "Ollied a 5-stair", tier: 2, kind: "did" },
    { key: "tre", label: "Landed a tre flip", tier: 3, kind: "did" },
    { key: "handrail", label: "Did a handrail", tier: 3, kind: "did" },
    { key: "part", label: "Filmed a full part", tier: 4, kind: "standing" },
    { key: "sponsor", label: "Got flow or sponsored", tier: 4, kind: "standing" },
  ],
  running: [
    { key: "5k", label: "Ran 5k without stopping", tier: 0, kind: "did" },
    { key: "10k", label: "Ran a 10k", tier: 1, kind: "did" },
    { key: "half", label: "Ran a half marathon", tier: 1, kind: "did" },
    { key: "marathon", label: "Finished a marathon", tier: 2, kind: "threshold", group: "marathon" },
    { key: "sub4", label: "Marathon under 4 hours", tier: 2, kind: "threshold", group: "marathon" },
    { key: "sub330", label: "Marathon under 3:30", tier: 3, kind: "threshold", group: "marathon" },
    { key: "sub3", label: "Marathon under 3 hours", tier: 4, kind: "threshold", group: "marathon" },
    { key: "bq", label: "Qualified for Boston", tier: 4, kind: "standing" },
    { key: "ultra", label: "Finished an ultra", tier: 3, kind: "did" },
    { key: "club", label: "Joined a running club", tier: 1, kind: "did", counts: false },
  ],
  cooking: [
    { key: "eggs", label: "Cooked eggs you'd serve someone", tier: 0, kind: "did" },
    { key: "no-recipe", label: "Made dinner without a recipe", tier: 1, kind: "did" },
    { key: "onion", label: "Diced an onion without thinking", tier: 1, kind: "did" },
    { key: "stock", label: "Made stock from scratch", tier: 2, kind: "did" },
    { key: "six", label: "Fed six people, on time", tier: 2, kind: "did" },
    { key: "bread", label: "Baked a real loaf", detail: "Yeast or sourdough, not a tin mix", tier: 2, kind: "did" },
    { key: "chicken", label: "Broke down a whole chicken", tier: 3, kind: "did" },
    { key: "three-course", label: "Cooked a three-course dinner", tier: 3, kind: "did" },
    { key: "mother-sauce", label: "Made a mother sauce from memory", tier: 4, kind: "did" },
    { key: "paid", label: "Cooked for money", tier: 4, kind: "standing" },
    { key: "recipe-asked", label: "Someone asked for your recipe", tier: 2, kind: "did", counts: false },
  ],
  "moving-to-a-new-country": [
    { key: "arrived", label: "Arrived with somewhere to sleep", tier: 0, kind: "did" },
    { key: "shop", label: "Did the first grocery shop", tier: 0, kind: "did" },
    { key: "bank", label: "Opened a local bank account", tier: 1, kind: "did" },
    { key: "papers", label: "Got the papers sorted", detail: "Visa, permit, registration", tier: 1, kind: "did" },
    { key: "friend", label: "Made a friend who isn't from your country", tier: 2, kind: "did" },
    { key: "joke", label: "Got a joke in the local language", tier: 2, kind: "did" },
    { key: "evening", label: "Spent a whole evening in the local language", tier: 3, kind: "did" },
    { key: "visit-home", label: "Went 'home' and felt like a visitor", tier: 3, kind: "did", counts: false },
    { key: "directions", label: "A local asked you for directions, and you knew", tier: 3, kind: "did", counts: false },
    { key: "residency", label: "Got permanent residency or citizenship", tier: 4, kind: "standing" },
  ],
  sex: [
    { key: "first", label: "First time", tier: 0, kind: "did" },
    { key: "asked", label: "Asked for what you wanted, out loud", tier: 1, kind: "did" },
    { key: "no", label: "Said no to something and it was fine", tier: 1, kind: "did" },
    { key: "laugh", label: "Laughed in the middle of it and it was fine", tier: 2, kind: "did" },
    { key: "read", label: "Read a partner without words", tier: 3, kind: "did" },
    { key: "taught", label: "Taught someone something, kindly", tier: 4, kind: "did" },
  ],
};

/** A template for whoever opens a new room. Lines are prompts, not markers. */
export const LADDER_PROMPTS = [
  "The first thing a total beginner manages. The day-one win.",
  "What you can do once you're not a beginner any more.",
  "What tells people you're solid at this.",
  "The markers people brag about. Hard, rare, earned.",
  "What only the best do. Competed, got paid, taught it.",
];
