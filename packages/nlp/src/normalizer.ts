/**
 * Text and Roman Hindi / Hinglish normalizer
 */

const HINDI_ROMAN_MAP: Record<string, string> = {
  // Verbs / Actions
  banao: 'create',
  banado: 'create',
  karo: 'do',
  kar: 'do',
  khatam: 'complete',
  pura: 'complete',
  poora: 'complete',
  hatao: 'delete',
  mitao: 'delete',
  badlo: 'update',
  chalu: 'start',
  shuru: 'start',
  rok: 'pause',
  roko: 'pause',
  dikha: 'show',
  dikhaye: 'show',
  dikhao: 'show',
  batao: 'show',
  bhejo: 'send',
  dena: 'give',

  // Time / Dates
  aaj: 'today',
  kal: 'tomorrow',
  parso: 'day after tomorrow',
  subah: 'morning',
  shaam: 'evening',
  dopahar: 'afternoon',
  raat: 'night',
  hafta: 'week',
  mahina: 'month',
  baje: "o'clock",

  // Priorities
  zaruri: 'urgent',
  zaroori: 'urgent',
  jaruri: 'urgent',

  // Domains / Concepts
  kaam: 'task',
  karya: 'task',
  yaad: 'remind',
  ghanti: 'alarm',
  yojana: 'plan',
};

export function normalizeText(input: string): string {
  if (!input) return '';

  let text = input.toLowerCase().trim();

  // Multi-word phrase replacements
  text = text.replace(/yaad\s+dila\s+dena/g, 'remind me');
  text = text.replace(/yaad\s+dilana/g, 'remind');
  text = text.replace(/karna\s+hai/g, 'task');
  text = text.replace(/karni\s+hai/g, 'task');

  // Replace common punctuation with spaces, keeping dashes and colons for time
  text = text.replace(/[,!?;"]/g, ' ');

  // Collapse multiple whitespace
  text = text.replace(/\s+/g, ' ');

  return text;
}

export function normalizeRomanHindi(input: string): string {
  const normalized = normalizeText(input);
  const words = normalized.split(' ');

  const translatedWords = words.map((w) => HINDI_ROMAN_MAP[w] || w);
  return translatedWords.join(' ');
}
