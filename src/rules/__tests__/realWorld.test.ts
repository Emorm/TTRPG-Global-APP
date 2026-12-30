import { describe, expect, it } from 'vitest';

import { realWorldLink } from '../realWorld';

describe('realWorldLink', () => {
  it('sends compasses and maps to the maps app', () => {
    expect(realWorldLink('Homeward Compass', 'homeward-compass')?.kind).toBe('maps');
    expect(realWorldLink('Magical compass')?.kind).toBe('maps');
    expect(realWorldLink('Map', 'map')?.kind).toBe('maps');
    expect(realWorldLink('Treasure map')?.kind).toBe('maps');
  });
  it('opens a text message for Sending Stones', () => {
    expect(realWorldLink('Sending Stones', 'sending-stones')).toEqual({ kind: 'message', url: 'sms:' });
  });
  it('leaves other items alone', () => {
    expect(realWorldLink('Map or Scroll Case', 'map-or-scroll-case')).toBeUndefined();
    expect(realWorldLink('Longsword', 'longsword')).toBeUndefined();
  });
});
