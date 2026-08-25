/**
 * Text and Roman Hindi / Hinglish normalizer
 */

const HINDI_ROMAN_MAP: Record<string, string> = {
  // Verbs / Actions
  banao: 'create',
  banado: 'create',
  bana: 'create',
  karo: 'do',
  kar: 'do',
  khatam: 'complete',
  pura: 'complete',
  poora: 'complete',
  hatao: 'delete',
  mitao: 'delete',
  hata: 'delete',
  badlo: 'update',
  badal: 'update',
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

  // Priorities
  zaruri: 'urgent',
  zaroori: 'urgent',
  jaruri: 'urgent',

  // Domains / Concepts
  kaam: 'task',
  karya: 'task',
  ghanti: 'alarm',
  yojana: 'plan',
};

export function normalizeText(input: string): string {
  if (!input) return '';

  let text = input.toLowerCase().trim();

  // Multi-word phrase replacements for actions
  text = text.replace(/yaad\s+dila\s+dena/g, 'remind me');
  text = text.replace(/yaad\s+dilana/g, 'remind');
  text = text.replace(/yaad\s+dilao/g, 'remind');
  text = text.replace(/yaad\s+rakhna/g, 'remind');

  // Normalizing completion verbs
  text = text.replace(/complete\s+kar\s+(do|dijiye|karo)/g, 'complete task');
  text = text.replace(/(khatam|pura|poora)\s+kar\s+(do|dijiye|karo)/g, 'complete task');

  // Normalizing update & priority verbs
  text = text.replace(/priority\s+(high|low|urgent|medium|critical)\s+kar\s+(do|dijiye|karo)/g, 'set priority $1');
  text = text.replace(/shift\s+kar\s+(do|dijiye|karo)/g, 'reschedule task');
  text = text.replace(/postpone\s+kar\s+(do|dijiye|karo)/g, 'reschedule task');
  text = text.replace(/reschedule\s+kar\s+(do|dijiye|karo)/g, 'reschedule task');
  text = text.replace(/(time|date)\s+change\s+kar\s+(do|dijiye|karo)/g, 'reschedule task');
  text = text.replace(/(ko\s+)?complete\s+mark\s+kar\s+(do|dijiye|karo)/g, 'complete task');

  // Normalizing alarm triggers
  text = text.replace(/alarm\s+laga\s+(do|dena|karo)/g, 'set alarm');
  text = text.replace(/alarm\s+lagana/g, 'set alarm');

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
