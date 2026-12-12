import emblem from '@/assets/castle/landmarks/emblem.webp.asset.json';
import chapel from '@/assets/castle/landmarks/chapel.webp.asset.json';
import tower from '@/assets/castle/landmarks/tower.webp.asset.json';
import runes from '@/assets/castle/landmarks/runes.webp.asset.json';
import bridge from '@/assets/castle/landmarks/bridge.webp.asset.json';
import cave from '@/assets/castle/landmarks/cave.webp.asset.json';
import caravan from '@/assets/castle/landmarks/caravan.webp.asset.json';
import crypt from '@/assets/castle/landmarks/crypt.webp.asset.json';
import shrine from '@/assets/castle/landmarks/shrine.webp.asset.json';
import { raidCell, type RaidRegion } from './raid-rules';

export const mapEmblem = emblem.url;
const sights = [
  { art: chapel.url, name: 'Chapel of the Last Bell', lore: 'The bell has no clapper, yet the valley hears it every midnight. Crimson candles still burn beneath the broken altar.' },
  { art: tower.url, name: 'The Forsaken Watch', lore: 'A torn banner points against the wind. From this abandoned watch, the old wardens once counted every army crossing the valley.' },
  { art: runes.url, name: 'Circle of the First Blood', lore: 'Seven stones remember an oath older than the castles. Rain runs red through their carved runes, though the sky is clear.' },
  { art: bridge.url, name: 'The Widow’s Crossing', lore: 'Stone beasts guard a crossing over still, dark water. Travellers leave a ribbon for those who crossed and never returned.' },
  { art: cave.url, name: 'The Hollow Maw', lore: 'Warm air rises through the teeth of this ancient cavern. Deep below, something scratches a slow rhythm into the rock.' },
  { art: caravan.url, name: 'The Scarlet Caravan', lore: 'A lantern marks the resting place of wandering merchants. Their wheel tracks disappear at dawn, only to return along another road.' },
  { art: crypt.url, name: 'Sepulchre of Nameless Kings', lore: 'Every crown on these tombs has been chiselled away. The gates remain chained from the inside.' },
  { art: shrine.url, name: 'The Winterheart Shrine', lore: 'A blue crystal holds a flame that gives no warmth. Even in summer, frost gathers on the pilgrims’ worn steps.' },
  { art: chapel.url, name: 'Abbey of the Veiled Choir', lore: 'No living singer has entered the abbey in a hundred years. Follow the candlelit windows: each bears the name of a voice still heard within.' },
  { art: tower.url, name: 'The Raven Beacon', lore: 'Black feathers fill the staircase of this ruined signal tower. Its brazier was extinguished on the night the northern kingdoms vanished.' },
  { art: runes.url, name: 'The Thirteen Witnesses', lore: 'Thirteen names encircle a stone basin, but only twelve shadows fall across it. Bootprints lead to the centre and never lead away.' },
  { art: bridge.url, name: 'Bridge of Borrowed Names', lore: 'Pilgrims once whispered false names before crossing. The river beneath remembers the true ones and murmurs them through the reeds.' },
  { art: cave.url, name: 'The Wyrm’s Empty Nest', lore: 'Glass-black scales lie among the stones. The nest is cold, yet every nearby tree leans away from its entrance.' },
  { art: caravan.url, name: 'Camp of the Candle Traders', lore: 'The merchants have departed, leaving lanterns lit beside their wagons. Each flame burns a different colour; none casts a shadow.' },
  { art: crypt.url, name: 'The Queen Beneath the Roots', lore: 'Roots have forced their way through a royal tomb. Flowers bloom only beside its sealed door, pale as the fingers carved upon it.' },
  { art: shrine.url, name: 'The Lantern of Lost Roads', lore: 'Travellers carved directions into this shrine, then crossed them all out. Its blue light points toward a road no map remembers.' },
  { art: chapel.url, name: 'Sanctuary of Ashen Vows', lore: 'A marriage veil hangs above an altar buried in ash. Two sets of footprints approach it; a single set returns to the road.' },
  { art: tower.url, name: 'The Sleepless Sentinel', lore: 'An iron helmet watches from the highest window. When the fog thickens, a second helmet appears beside it.' },
  { art: runes.url, name: 'The Moonless Covenant', lore: 'These standing stones remain dark under the brightest moon. Their inscriptions describe a kingdom that existed for only one night.' },
  { art: bridge.url, name: 'The Mourner’s Causeway', lore: 'Carved faces line the parapet, all turned toward the distant mountains. One has fresh tears despite centuries of weathered stone.' },
  { art: cave.url, name: 'The Whispering Salt Mine', lore: 'Abandoned carts stand beside white seams of salt. Hold your breath at the entrance and the mine seems to breathe for you.' },
  { art: caravan.url, name: 'The Last Pilgrim’s Rest', lore: 'A weathered journal lies beside a cold cooking pot. Its final page describes this very camp, down to the stranger reading it.' },
  { art: crypt.url, name: 'Vault of the Broken Crowns', lore: 'Shattered crowns are piled before the barred entrance. A narrow trail of rust-red dust winds between them and into the dark.' },
  { art: shrine.url, name: 'The Star Beneath the Ice', lore: 'A fallen star glimmers inside the shrine’s crystal. The surrounding frost preserves leaves from a forest that no longer grows here.' },
  { art: chapel.url, name: 'The Chapel of Black Roses', lore: 'Black roses climb through the shattered windows. Beneath each blossom hangs a silver bell, silent even when the wind shakes the walls.' },
  { art: tower.url, name: 'The Hangman’s Watch', lore: 'An empty rope sways from the tower’s balcony. The staircase bears a thousand footsteps, all climbing upward.' },
  { art: runes.url, name: 'The Circle of Unspoken Wishes', lore: 'Offerings surround these stones, untouched by beasts or rain. Each inscription ends just before its final word.' },
  { art: bridge.url, name: 'The Drowned Procession', lore: 'Tiny lanterns glow beneath the bridge’s dark water. They drift upstream in pairs, following a road submerged long ago.' },
  { art: cave.url, name: 'The Cathedral Below', lore: 'Stone pillars descend into an enormous cavern. Somewhere beyond the entrance, water falls with the rhythm of a distant organ.' },
  { art: caravan.url, name: 'The Red Lantern Refuge', lore: 'A traveller’s cloak warms an empty chair beside the wagons. The lantern above it has been burning since the first winter of the realm.' },
  { art: crypt.url, name: 'The Tomb of the False Saint', lore: 'Every statue turns its face away from this tomb. Fresh flowers cover a name that the stonecutters tried to erase.' },
  { art: shrine.url, name: 'The Mirror of Winter', lore: 'The crystal reflects snow-covered mountains even beneath a summer sky. Look closely and a lone figure waits upon their highest ridge.' },
] as const;
export type MapLandmark = { id: string; x: number; y: number; name: string; lore: string; art: string; region: string };
/** Stable landmarks between castle cells; discoveries are a local travel journal, never rewards. */
export function mapLandmarks(region: RaidRegion): MapLandmark[] {
  const seed = (Math.imul(region.rx, 73856093) ^ Math.imul(region.ry, 19349663)) >>> 0;
  const positions = [[0.22, 0.28], [0.72, 0.32], [0.48, 0.76]] as const;
  return positions.map(([px, py], i) => {
    const sight = sights[(seed + i * 3) % sights.length] ?? sights[0];
    // Half-cell sites leave the permanent castle sites clear.
    const x = (Math.floor((region.x + region.size * px) / raidCell) + 0.5) * raidCell;
    const y = (Math.floor((region.y + region.size * py) / raidCell) + 0.5) * raidCell;
    return { ...sight, id: `${region.rx}:${region.ry}:${i}`, x, y, region: region.name };
  });
}