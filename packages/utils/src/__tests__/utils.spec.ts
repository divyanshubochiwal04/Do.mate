import { describe, it, expect } from 'vitest';
import {
  formatDateToIsoDateString,
  startOfDay,
  endOfDay,
  addDays,
  addMinutes,
  clamp,
  calculatePercentage,
  normalizeWhitespace,
  slugify,
  truncate,
  generateRandomNumericOtp,
  createPaginatedResponse,
} from '../index';

describe('Utils Package Tests', () => {
  it('handles date utilities correctly', () => {
    const testDate = new Date('2026-08-23T10:30:00.000Z');
    expect(formatDateToIsoDateString(testDate)).toBe('2026-08-23');

    const start = startOfDay(testDate);
    expect(start.getHours()).toBe(0);
    expect(start.getMinutes()).toBe(0);

    const end = endOfDay(testDate);
    expect(end.getHours()).toBe(23);
    expect(end.getMinutes()).toBe(59);

    const future = addDays(testDate, 2);
    expect(future.getDate()).toBe(testDate.getDate() + 2);

    const futureMin = addMinutes(testDate, 30);
    expect(futureMin.getTime() - testDate.getTime()).toBe(30 * 60000);
  });

  it('handles string utilities correctly', () => {
    expect(normalizeWhitespace('  hello    world \n\t ')).toBe('hello world');
    expect(slugify('Design Landing Page!')).toBe('design-landing-page');
    expect(truncate('Super long task title', 10)).toBe('Super l...');

    const otp = generateRandomNumericOtp(6);
    expect(otp).toHaveLength(6);
    expect(/^\d{6}$/.test(otp)).toBe(true);
  });

  it('handles math utilities correctly', () => {
    expect(clamp(15, 0, 10)).toBe(10);
    expect(clamp(-5, 0, 10)).toBe(0);
    expect(clamp(5, 0, 10)).toBe(5);

    expect(calculatePercentage(3, 4)).toBe(75);
    expect(calculatePercentage(0, 0)).toBe(0);
  });

  it('handles pagination correctly', () => {
    const items = [1, 2, 3];
    const paginated = createPaginatedResponse(items, 10, 1, 3);
    expect(paginated.data).toEqual(items);
    expect(paginated.meta.total).toBe(10);
    expect(paginated.meta.totalPages).toBe(4);
    expect(paginated.meta.hasNextPage).toBe(true);
    expect(paginated.meta.hasPrevPage).toBe(false);
  });
});
