export type LexiconCategory =
  | "Spells & Charms"
  | "Library & Lore"
  | "Artifacts & Creatures";

export type LexiconBadge = "Spell" | "Archive" | "Artifact";

export interface LexiconEntry {
  term: string;
  phonetic: string;
  category: LexiconCategory;
  badge: LexiconBadge;
  uiMapping: string;
  meaning: string;
}

export const LEXICON_CATEGORIES: Array<"All" | LexiconCategory> = [
  "All",
  "Spells & Charms",
  "Library & Lore",
  "Artifacts & Creatures",
];

export const ARCANE_LEXICON: LexiconEntry[] = [
  {
    term: "Alohomora",
    phonetic: "ah-LOH-ho-MOR-ah",
    category: "Spells & Charms",
    badge: "Spell",
    uiMapping: "Login Gate CTA",
    meaning:
      "Unlocking Charm used on the Sign-In button to unseal the Great Library.",
  },
  {
    term: "Lumos",
    phonetic: "LOO-mos",
    category: "Spells & Charms",
    badge: "Spell",
    uiMapping: "Intro & Footer",
    meaning:
      "Illuminates the wand tip; cast when the library gates awaken.",
  },
  {
    term: "Nox",
    phonetic: "NOKS",
    category: "Spells & Charms",
    badge: "Spell",
    uiMapping: "Logout Action",
    meaning:
      "Extinguishes wandlight; seals the session and revokes the JWT token.",
  },
  {
    term: "Accio",
    phonetic: "AK-ee-oh",
    category: "Spells & Charms",
    badge: "Spell",
    uiMapping: "All Search Bars",
    meaning:
      "Summoning Charm used across Books, Authors, Publishers, and Lexicon search.",
  },
  {
    term: "Transfigure",
    phonetic: "trans-FIG-yur",
    category: "Spells & Charms",
    badge: "Spell",
    uiMapping: "Edit Buttons",
    meaning:
      "Alters an existing tome, author, or publishing house record.",
  },
  {
    term: "Evanesco",
    phonetic: "eh-vah-NES-koh",
    category: "Spells & Charms",
    badge: "Spell",
    uiMapping: "Delete Buttons",
    meaning:
      "Vanishing Spell used to permanently remove an entry when permitted.",
  },
  {
    term: "Revelio",
    phonetic: "reh-VEL-ee-oh",
    category: "Spells & Charms",
    badge: "Spell",
    uiMapping: "Dashboard Filter",
    meaning:
      "Reveals hidden catalog analytics across the Pensieve realm filter.",
  },
  {
    term: "Protego",
    phonetic: "pro-TAY-goh",
    category: "Spells & Charms",
    badge: "Spell",
    uiMapping: "409 Conflict Guard",
    meaning:
      "Shield Charm protecting authors/houses with linked books from deletion.",
  },
  {
    term: "Colloportus",
    phonetic: "kol-loh-POR-tus",
    category: "Spells & Charms",
    badge: "Spell",
    uiMapping: "Relational Lock",
    meaning:
      "Seals strict 1 : N referential integrity on ta_mtr_publishers & ta_mtr_authors.",
  },
  {
    term: "I Solemnly Swear...",
    phonetic: "Marauder Oath",
    category: "Library & Lore",
    badge: "Archive",
    uiMapping: "Sign-In Heading",
    meaning:
      "Opening incantation displayed atop the enchanted login grimoire card.",
  },
  {
    term: "Mischief Managed",
    phonetic: "Closing Oath",
    category: "Library & Lore",
    badge: "Archive",
    uiMapping: "Sign-Out Label",
    meaning:
      "Closing incantation paired with Nox to end the authenticated session.",
  },
  {
    term: "Restricted Section",
    phonetic: "Library Wing",
    category: "Library & Lore",
    badge: "Archive",
    uiMapping: "Auth Guard",
    meaning:
      "Protected admin routes accessible only with a valid, non-revoked JWT.",
  },
  {
    term: "The Great Hall",
    phonetic: "Central Chamber",
    category: "Library & Lore",
    badge: "Archive",
    uiMapping: "Dashboard Home",
    meaning:
      "Primary analytics hub displaying KPIs, charts, and recent scrolls.",
  },
  {
    term: "Quill of Acceptance",
    phonetic: "Enchanted Quill",
    category: "Artifacts & Creatures",
    badge: "Artifact",
    uiMapping: "Authors Page",
    meaning:
      "Symbolizes the Hall of Master Authors registry.",
  },
  {
    term: "Pensieve",
    phonetic: "PEN-seev",
    category: "Artifacts & Creatures",
    badge: "Artifact",
    uiMapping: "Analytics Filter",
    meaning:
      "Basin for reviewing patterns; inspires the filterable dashboard.",
  },
  {
    term: "Time-Turner",
    phonetic: "Chrono Relic",
    category: "Artifacts & Creatures",
    badge: "Artifact",
    uiMapping: "Replay & Era Chart",
    meaning:
      "Replays the astrolabe intro and tracks books published across eras.",
  },
  {
    term: "Owl Post",
    phonetic: "Wizarding Mail",
    category: "Artifacts & Creatures",
    badge: "Artifact",
    uiMapping: "Email & Familiar",
    meaning:
      "Represents the user email field and free-flying owl companion.",
  },
  {
    term: "Grimoire",
    phonetic: "grim-WAHR",
    category: "Library & Lore",
    badge: "Archive",
    uiMapping: "Cards & Modals",
    meaning:
      "Ancient spellbook inspiring the warm parchment cards and modals.",
  },
];
