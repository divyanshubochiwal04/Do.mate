import * as chrono from 'chrono-node';

export interface ParsedDateResult {
  date: Date | null;
  textExtracted: string | null;
}

export function parseNaturalDate(input: string, referenceDate: Date = new Date()): ParsedDateResult {
  if (!input) return { date: null, textExtracted: null };

  const parsedResults = chrono.parse(input, referenceDate, { forwardDate: true });

  if (parsedResults.length === 0 || !parsedResults[0]) {
    return { date: null, textExtracted: null };
  }

  const firstMatch = parsedResults[0];
  const date = firstMatch.start.date();

  return {
    date,
    textExtracted: firstMatch.text,
  };
}

export function extractTimeOfDay(input: string): string | null {
  if (!input) return null;

  // 1. English 12h format with AM/PM (e.g. "11:59 pm", "5pm", "5:30 am", "12 am", "12 pm")
  const match12h = input.match(/\b(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*(am|pm)\b/i);
  if (match12h && match12h[1] && match12h[3]) {
    let hour = parseInt(match12h[1], 10);
    const minute = match12h[2] || '00';
    const period = match12h[3].toLowerCase();
    if (period === 'pm' && hour < 12) hour += 12;
    if (period === 'am' && hour === 12) hour = 0;
    return `${hour.toString().padStart(2, '0')}:${minute}`;
  }

  // 2. Roman Hindi format (e.g. "subah 7 baje", "shaam 6:30 baje", "raat 12 baje", "raat 10 baje", "dopahar 12 baje", "dopahar 2 baje")
  const hindiTimeMatch = input.match(
    /\b(subah|shaam|dopahar|raat|morning|evening|afternoon|night)\s*(\d{1,2})(?::(\d{2}))?\s*(baje|o'clock)?\b/i
  ) || input.match(/\b(\d{1,2})(?::(\d{2}))?\s*(baje)\s*(subah|shaam|dopahar|raat|morning|evening|afternoon|night)?\b/i);

  if (hindiTimeMatch) {
    const period = (hindiTimeMatch[1] && isNaN(Number(hindiTimeMatch[1])) ? hindiTimeMatch[1] : (hindiTimeMatch[4] || '')).toLowerCase();
    const rawHourStr = !isNaN(Number(hindiTimeMatch[1])) ? hindiTimeMatch[1] : hindiTimeMatch[2];
    let hour = parseInt(rawHourStr || '0', 10);
    const minute = (hindiTimeMatch[3] || '00');

    if (hour >= 1 && hour <= 24) {
      if (period === 'raat' || period === 'night') {
        if (hour === 12) {
          hour = 0; // Raat 12 baje = Midnight (00:00)
        } else if (hour >= 6 && hour < 12) {
          hour += 12;
        }
      } else if (period === 'shaam' || period === 'evening' || period === 'dopahar' || period === 'afternoon') {
        if (hour < 12) hour += 12;
      } else if ((period === 'subah' || period === 'morning') && hour === 12) {
        hour = 0;
      }
      return `${hour.toString().padStart(2, '0')}:${minute}`;
    }
  }

  // 3. Standalone 24h format (e.g. "17:30", "00:01", "07:00")
  const match24h = input.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (match24h && match24h[0]) {
    return match24h[0].padStart(5, '0');
  }

  // 4. Standalone baje format (e.g. "5 baje", "10 baje")
  const standaloneBaje = input.match(/\b(\d{1,2})(?::(\d{2}))?\s*baje\b/i);
  if (standaloneBaje && standaloneBaje[1]) {
    const hour = parseInt(standaloneBaje[1], 10);
    const minute = standaloneBaje[2] || '00';
    if (hour >= 0 && hour <= 23) {
      return `${hour.toString().padStart(2, '0')}:${minute}`;
    }
  }

  return null;
}
