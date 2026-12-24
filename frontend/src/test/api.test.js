import { describe, it, expect } from 'vitest';
import { toFrontend, toBackend, toBackendPartial } from '../api';

const backendJob = {
  _id: 'abc123',
  companyName: 'TechNova',
  jobRole: 'Frontend Dev',
  location: 'Remote',
  salary: '₹10L',
  jobType: 'Remote',
  applicationDate: '2026-12-01T00:00:00.000Z',
  status: 'Interview',
  jobUrl: 'https://x.com',
  description: 'desc',
  source: 'LinkedIn',
  priority: 'High',
  tags: ['react'],
  notes: 'note',
  followUpDate: '2026-12-20T00:00:00.000Z',
  interview: { date: '2026-12-16T14:00:00.000Z', mode: 'Online', interviewer: 'Jane', notes: 'R1' },
  statusHistory: [{ status: 'Applied', changedAt: '2026-12-01T00:00:00.000Z', note: '' }],
};

describe('toFrontend', () => {
  it('maps backend fields to frontend shape', () => {
    const app = toFrontend(backendJob);
    expect(app.id).toBe('abc123');
    expect(app.company).toBe('TechNova');
    expect(app.role).toBe('Frontend Dev');
    expect(app.appliedDate).toBe('2026-12-01');
    expect(app.url).toBe('https://x.com');
    expect(app.source).toBe('LinkedIn');
    expect(app.priority).toBe('High');
    expect(app.tags).toEqual(['react']);
    expect(app.followUpDate).toBe('2026-12-20');
    expect(app.interview.mode).toBe('Online');
    expect(app.interview.date).toBe('2026-12-16T14:00');
    expect(app.statusHistory).toHaveLength(1);
  });

  it('handles missing optional fields', () => {
    const app = toFrontend({ _id: 'x', companyName: 'C', jobRole: 'R', location: 'L', applicationDate: '2026-01-01', status: 'Applied' });
    expect(app.tags).toEqual([]);
    expect(app.interview.date).toBe('');
    expect(app.statusHistory).toEqual([]);
  });
});

describe('toBackend', () => {
  it('maps frontend fields to backend shape', () => {
    const fe = toFrontend(backendJob);
    const be = toBackend(fe);
    expect(be.companyName).toBe('TechNova');
    expect(be.jobRole).toBe('Frontend Dev');
    expect(be.applicationDate).toBe('2026-12-01');
    expect(be.jobUrl).toBe('https://x.com');
    expect(be.interview.date).toBe(new Date('2026-12-16T14:00').toISOString());
    expect(be.tags).toEqual(['react']);
  });

  it('clears interview when no date', () => {
    const fe = { ...toFrontend(backendJob), interview: { date: '', mode: '', interviewer: '', notes: '' } };
    const be = toBackend(fe);
    expect(be.interview.date).toBeNull();
  });
});

describe('toBackendPartial', () => {
  it('only includes provided fields', () => {
    const out = toBackendPartial({ status: 'Selected', priority: 'Low' });
    expect(out).toEqual({ status: 'Selected', priority: 'Low' });
    expect(out.companyName).toBeUndefined();
  });

  it('maps renamed fields', () => {
    const out = toBackendPartial({ company: 'NewCo', appliedDate: '2026-12-05' });
    expect(out.companyName).toBe('NewCo');
    expect(out.applicationDate).toBe('2026-12-05');
  });

  it('passes statusNote through', () => {
    const out = toBackendPartial({ status: 'Interview', statusNote: 'called' });
    expect(out.statusNote).toBe('called');
  });
});
