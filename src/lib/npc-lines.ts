/** The keeper of every location and the lines their voice can speak. */
export type NpcVoice = { name: string; lines: string[] };

export const npcVoices: Record<string, NpcVoice> = {
  Cathedral: {
    name: 'The Bellkeeper',
    lines: [
      'The bells remember every soul that passes these gates.',
      'Choose your path. The night has no mercy for the undecided.',
      'Even the darkest bloodline may rise without end.',
    ],
  },
  'The Inn': {
    name: 'The Innkeeper',
    lines: [
      'A warm hearth, a cold blade. Which will it be tonight?',
      'There is always another contract for a willing soul.',
      'Keep your blood close, and your bargains closer.',
    ],
  },
  'The Hooded One': {
    name: 'The Hooded One',
    lines: [
      'Every heart has a price. Look as long as you like.',
      'Fresh hearts… still warm. Soon, traveller. Soon.',
      'I do not sell tonight. I only let you dream.',
    ],
  },
  'The Grave Digger': {
    name: 'Old Morrow the Grave Digger',
    lines: [
      'Every grave pays, traveller. The dead have no use for their Souls.',
      'Dig deep. The Crypt Heart beats louder the further down you go.',
      'Bring me Souls, and I will make you stronger than death allows.',
    ],
  },
  'The Castle': {
    name: 'Steward Mordecai',
    lines: [
      'Brick by brick, my liege. Even eternity is built one stone at a time.',
      'Wood from the dead forest, Stone from the grey cliffs. Gather both.',
      'Raise the Keep, and the rest may rise beneath it.',
    ],
  },
  'The Armory': {
    name: 'Graveforger',
    lines: [
      'Steel does not care what blood runs through your veins.',
      'A blade is only as strong as the hand that trains with it.',
      'Bring me gold, and I shall give the darkness something to fear.',
    ],
  },
  'The Alchemist': {
    name: 'Mistress Vesper',
    lines: [
      'Every relic has a price. Some prices are written in blood.',
      'Power can be distilled. Wisdom cannot.',
      'A little soulglass can turn a whisper into a storm.',
    ],
  },
  'The Stable': {
    name: 'The Stablemaster',
    lines: [
      'These beasts fear neither graves nor the dawn.',
      'Your mount will shorten the road, not the danger.',
      'The pale mare knows the way through the blackwood.',
    ],
  },
  'Abyssal Catacombs': {
    name: 'The Ferryman',
    lines: [
      'The deeper you go, the louder the dead become.',
      'Another monster waits beyond every victory.',
      'Do not spend your last breath bargaining with the abyss.',
    ],
  },
  'Blood Arena': {
    name: 'The Marshal',
    lines: [
      'Your rivals are flesh and blood. Let their names be remembered.',
      'Challenge another bloodline. The Arena belongs to players.',
      'Armor keeps you standing. Precision ends the fight.',
    ],
  },
  'The Sanctum': {
    name: 'The Bloodwarden',
    lines: [
      'Train according to your hunger, not another soul’s command.',
      'Twelve paths of power. None are closed to you.',
      'Your class is a beginning, never a cage.',
    ],
  },
  'The Coven': {
    name: 'Elder Draven',
    lines: [
      'The realm speaks with many voices. Listen.',
      'Blood binds us. Ambition divides us.',
      'A lone wanderer need not remain alone.',
    ],
  },
  'Hall of Fame': {
    name: 'The Archivist',
    lines: [
      'No final chapter is written for the ambitious.',
      'History favors those who return from the darkness.',
      'Names fade. Deeds remain.',
    ],
  },
};

const fallbacks: Record<string, NpcVoice> = {};

/** A stable voice for a location with no written keeper, so effects never re-run. */
export function npcVoiceFor(location: string): NpcVoice {
  return (
    npcVoices[location] ??
    (fallbacks[location] ??= {
      name: location === 'Inventory' ? 'The Bloodwarden' : 'The Keeper',
      lines: ['The night is listening.', 'There is always another road to power.'],
    })
  );
}
