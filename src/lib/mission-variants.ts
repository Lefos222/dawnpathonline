// Innkeeper contracts stay aligned with the authoritative server tiers (ids 1-3,
// same minutes, energy and rewards) while the story, enemy and artwork rotate.
// The server still settles the contract by tier id, so presentation can never
// change what a mission pays out.

import { monsters } from './game-assets';

const defaultMonsterNames = monsters.map(monster => monster.name);

export type MissionVariant = {
  name: string;
  description: string;
  /** Index into the shared illustrated monster manifest. */
  monster: number;
  /** Whether the contract pays more Gold, more Experience, or both evenly. */
  lean?: 'even' | 'gold' | 'xp';
};

export const missionVariants: Record<number, MissionVariant[]> = {
  1: [
    { name: 'Hunt the Inquisition Scout', description: 'A silver-cloaked scout watches the cathedral road. Ensure his report never reaches the dawn.', monster: 0 },
    { name: 'Silence the Crypt Wraith', description: 'A cold whisper has slipped from the burial vaults. Send it back before it learns your name.', monster: 1 },
    { name: 'Break the Stone Gargoyle', description: 'The old gate guardian has woken hungry. Crack it before it reaches the inn door.', monster: 6 },
    { name: 'Banish the Mourning Banshee', description: 'Her wail empties the streets after dark. Give the night one less reason to grieve.', monster: 7 },
    { name: 'Shatter the Crimson Gargoyle', description: 'A blood-red watcher circles the bell tower. Bring it down before the bells ring again.', monster: 18 },
    { name: 'Seize the Plague Surgeon', description: 'He sells cures by day and poisons by night. The Innkeeper wants his ledger, not his mercy.', monster: 20 },
  ],
  2: [
    { name: 'Raid the Alchemist’s Carriage', description: 'Stolen blood is being carried through the blackwood. Intercept the carriage before sunrise.', monster: 2 },
    { name: 'Clear the Forgotten Crypt', description: 'Something stirs beneath the old burial ground. Descend into the crypt and silence it.', monster: 3 },
    { name: 'Topple the Bone Bishop', description: 'He preaches to the dead in a chapel no living soul should enter. End the sermon.', monster: 8 },
    { name: 'Track the Blackwood Werewolf', description: 'A trail of torn cloaks leads into the pines. Follow it before the moon turns.', monster: 9 },
    { name: 'Break the Crimson Executioner', description: 'The block still stands in the square, and the axe still thirsts. Take the square back.', monster: 11 },
    { name: 'Unmask the Veiled Countess', description: 'She has bought half the court and buried the other half. Bring her veil to the Innkeeper.', monster: 19 },
  ],
  3: [
    { name: 'Storm the Grave Knight’s Vigil', description: 'An oathbound knight guards a door that should have stayed shut. Break the oath.', monster: 4 },
    { name: 'Bind the Abyssal Demon', description: 'A rift below the catacombs has begun to breathe. Close it before something breathes back.', monster: 5 },
    { name: 'End the Vampire Revenant', description: 'He has returned from his own grave with a list of names. Yours is near the top.', monster: 13 },
    { name: 'Slay the Bone Serpent', description: 'The ossuary tunnels have grown a spine. Cut it out before the whole vault wakes.', monster: 16 },
    { name: 'Cast Down the Elder Demon', description: 'The old pact has come due. Remind the abyss that the Innkeeper collects first.', monster: 17 },
    { name: 'Face the Ashlord', description: 'The eastern sky is burning black. Stand in the ash and send its master home.', monster: 23 },
  ],
};

export const missionRotationSeconds = 10 * 60;
export const missionEpoch = (milliseconds: number) => Math.floor(milliseconds / (missionRotationSeconds * 1000));

const hash = (value: number) => {
  let h = (value * 2654435761) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519) >>> 0;
  h ^= h >>> 13;
  return h >>> 0;
};

// Endless contracts: every board is written from these parts, so the Innkeeper
// practically never offers the same job twice. Names use only letters, spaces,
// hyphens and ’ because the game keeps the accepted contract's name.
const verbs: Record<number, string[]> = {
  1: ['Hunt', 'Silence', 'Chase off', 'Banish', 'Trap', 'Scatter', 'Ambush', 'Unmask'],
  2: ['Raid', 'Topple', 'Track', 'Break', 'Purge', 'Outwit', 'Bleed', 'Corner'],
  3: ['Slay', 'Destroy', 'Cast down', 'End', 'Behead', 'Entomb', 'Storm', 'Unmake'],
};
const places = ['on the Cathedral Road', 'in the Blackwood', 'at the Old Mill', 'under the Bell Tower', 'in the Burial Vaults', 'at Hangman’s Cross', 'in the Sunken Chapel', 'on Gallows Hill', 'in the Plague Quarter', 'at the Weeping Well', 'in the Ashen Fields', 'at Widow’s Bridge', 'in the Bone Orchard', 'on the Moonless Moor', 'in the Crimson Court', 'at the Drowned Docks', 'in the Thorn Maze', 'at Raven’s Rest', 'in the Salt Mines', 'on the Black Stair', 'at the Leper Gate', 'in the Howling Pass', 'at Saint Varga’s Tomb', 'in the Frozen Abbey'];
const reasons = ['The Innkeeper wants it finished before the next bell.', 'Three patrons have already failed. Do not be the fourth.', 'Bring back proof, or do not come back.', 'The reward doubles if nobody hears about it.', 'It has been feeding well. That ends tonight.', 'Someone powerful wants this done quietly.', 'The villagers have stopped leaving their doors unbarred.', 'It owes the Inn a debt it cannot pay in coin.', 'The dawn patrols are closing in. Finish it first.', 'An old grudge, and the Innkeeper never forgets one.'];
/** How many different contracts each tier can produce. */
export const missionVariety = (monsterCount: number) => monsterCount * verbs[1]!.length * places.length;

/** Three contracts for the current rotation. Ids stay 1-3 so the server tier is unchanged. */
export function missionOffers(completedMissions: number, epoch: number, reroll = 0, monsterNames: readonly string[] = defaultMonsterNames) {
  const used = new Set<number>();
  return [1, 2, 3].map((id) => {
    const seed = hash((completedMissions + 1) * 97 + epoch * 13 + reroll * 31 + id * 7919);
    let monster = seed % monsterNames.length;
    while (used.has(monster)) monster = (monster + 1) % monsterNames.length;
    used.add(monster);
    const verb = verbs[id]![(seed >>> 8) % verbs[id]!.length]!;
    const place = places[(seed >>> 12) % places.length]!;
    const foe = monsterNames[monster]!;
    const variant: MissionVariant = { name: `${verb} the ${foe} ${place}`, description: `The ${foe} was last seen ${place}. ${reasons[(seed >>> 18) % reasons.length]}`, monster, lean: (['even', 'gold', 'xp'] as const)[(seed >>> 22) % 3] ?? 'even' };
    return { id, variant };
  });
}

export const innkeeperContractLines = [
  'Fresh ink, fresh blood. Pick a contract before the candles gutter.',
  'The night left these on my doorstep. I would rather they became your problem.',
  'Every name on this board owes me something. Collect it.',
  'I do not ask what happened out there. I only ask that it stops happening here.',
  'Take the work. The hearth stays warm for those who come back.',
];

export const innkeeperLine = (seed: number) => innkeeperContractLines[seed % innkeeperContractLines.length] ?? innkeeperContractLines[0]!;
