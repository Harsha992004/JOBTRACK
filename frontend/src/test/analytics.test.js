import { describe, it, expect, vi, afterEach } from 'vitest';
import { getMonthlyData, getWeeklyData, getApplicationMetrics } from '../data/applications';

afterEach(() => {
  vi.useRealTimers();
});

describe('getMonthlyData', () => {
  it('returns the last 12 months including empty months', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 13));

    const data = getMonthlyData([
      { appliedDate: '2026-12-13' },
      { appliedDate: '2026-12-01' },
      { appliedDate: '2026-01-05' },
      { appliedDate: '2025-12-31' },
    ]);

    expect(data).toHaveLength(12);
    expect(data[0]).toEqual({ month: 'Jan 26', count: 1 });
    expect(data.at(-1)).toEqual({ month: 'Dec 26', count: 2 });
    expect(data.some((m) => m.month === 'Dec 25')).toBe(false);
  });
});

describe('getWeeklyData', () => {
  it('returns the last 8 weeks grouped by application week', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 13));

    const data = getWeeklyData([
      { appliedDate: '2026-12-13' },
      { appliedDate: '2026-12-08' },
      { appliedDate: '2026-12-06' },
      { appliedDate: '2026-10-01' },
    ]);

    expect(data).toHaveLength(8);
    expect(data.at(-1).count).toBe(1);
    expect(data.at(-2).count).toBe(2);
  });
});

describe('getApplicationMetrics', () => {
  it('calculates success, interview conversion, response, and win rates', () => {
    const metrics = getApplicationMetrics([
      { status: 'Applied', statusHistory: [{ status: 'Applied' }] },
      { status: 'Rejected', statusHistory: [{ status: 'Applied' }, { status: 'Interview' }, { status: 'Rejected' }] },
      { status: 'Selected', statusHistory: [{ status: 'Applied' }, { status: 'Interview' }, { status: 'Selected' }] },
      { status: 'Interview' },
    ]);

    expect(metrics.total).toBe(4);
    expect(metrics.successRate).toBe(25);
    expect(metrics.interviewConversionRate).toBe(75);
    expect(metrics.responseRate).toBe(75);
    expect(metrics.winRate).toBe(50);
    expect(metrics.decided).toBe(2);
  });
});
