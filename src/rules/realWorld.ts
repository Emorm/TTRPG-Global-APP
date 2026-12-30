/**
 * A few items that reach out of the game for fun: a compass or a map opens the phone's maps, Sending
 * Stones open a text message. Matched by catalogue id or, for custom items, by name.
 */
export type RealWorldKind = 'maps' | 'message';

export interface RealWorldLink {
  kind: RealWorldKind;
  url: string;
}

const MAPS = 'https://www.google.com/maps';

export function realWorldLink(name: string, itemId?: string): RealWorldLink | undefined {
  const n = name.toLowerCase();
  if (itemId === 'sending-stones' || /\bsending stones?\b/.test(n)) return { kind: 'message', url: 'sms:' };
  if (itemId === 'map' || /\bcompass\b/.test(n) || /^(?:a |an )?(?:treasure |world |city |sea |star )?map$/.test(n)) return { kind: 'maps', url: MAPS };
  return undefined;
}
