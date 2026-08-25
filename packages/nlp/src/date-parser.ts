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
  const match = input.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (match && match[0]) {
    return match[0].padStart(5, '0');
  }

  const match12h = input.match(/\b(1[0-2]|0?[1-9])\s*(am|pm)\b/i);
  if (match12h && match12h[1] && match12h[2]) {
    let hour = parseInt(match12h[1], 10);
    const period = match12h[2].toLowerCase();
    if (period === 'pm' && hour < 12) hour += 12;
    if (period === 'am' && hour === 12) hour = 0;
    return `${hour.toString().padStart(2, '0')}:00`;
  }

  return null;
}
