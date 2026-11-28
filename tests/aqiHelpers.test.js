import { describe, expect, it } from 'vitest';
import { getAqiBarPercentage, getAqiMeta, getTimelineToneMeta } from '../src/utils/aqiHelpers';

describe('aqiHelpers', () => {
  it('maps US AQI ranges to accurate status labels and tones', () => {
    expect(getAqiMeta(25).label).toBe('Good');
    expect(getAqiMeta(50).label).toBe('Good');
    expect(getAqiMeta(51).label).toBe('Moderate');
    expect(getAqiMeta(125).label).toBe('Sensitive Groups');
    expect(getAqiMeta(175).label).toBe('Unhealthy');
    expect(getAqiMeta(250).label).toBe('Very Unhealthy');
  });

  it('clamps AQI bar percentage cleanly between 0 and 100', () => {
    expect(getAqiBarPercentage(-10)).toBe(0);
    expect(getAqiBarPercentage(0)).toBe(0);
    expect(getAqiBarPercentage(150)).toBe(50);
    expect(getAqiBarPercentage(300)).toBe(100);
    expect(getAqiBarPercentage(500)).toBe(100);
  });

  it('returns distinct timeline tone metadata for each level', () => {
    expect(getTimelineToneMeta('high').dotColor).toBe('#DC2626');
    expect(getTimelineToneMeta('better').dotColor).toBe('#15803D');
    expect(getTimelineToneMeta('increasing').dotColor).toBe('#EA580C');
    expect(getTimelineToneMeta('moderate').dotColor).toBe('#D97706');
  });
});
