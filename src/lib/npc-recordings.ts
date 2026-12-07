// Recorded lines live in public/ so they always load from the game's own host.
export const npcRecordings: Record<string, { url: string; line: string }> = {
  'The Inn': { url: '/audio/npc/innkeeper.mp3', line: 'Come in from the night, traveller... the fire is warm, and the wine is red as blood.' },
  'The Coinkeeper': { url: '/audio/npc/coinkeeper.mp3', line: 'Gold glitters, blood stains... wager what you dare, mortal.' },
  'The Armory': { url: '/audio/npc/weaponsmith.mp3', line: 'Steel forged under a dead moon... it will never fail you, nor show mercy.' },
  'The Alchemist': { url: '/audio/npc/magic_shop.mp3', line: 'Potions brewed in shadow, relics cursed by night... what darkness do you seek?' },
};
