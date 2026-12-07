import { monsters } from './game-assets';
import { dungeonRegions } from './inn-rules';

/**
 * A line of field notes for every huntable creature, in the same order as `monsters`
 * (and the hunt slot the server expects). The Abyss holds twelve regions of three.
 */
export const monsterLore: string[] = [
  'A silver-cloaked watcher of the Inquisition, sent to map the cathedral road before the dawn arrives.',
  'A grave-bound echo that remembers a name it can no longer speak, and hates you for still having one.',
  'A raider of the old blood who rides the blackwood for the simple joy of the chase.',
  'A ghoul swollen with plague, dragging a bell it rings to gather its kin.',
  'A knight buried in full plate, still keeping an oath to a lord who turned to dust centuries ago.',
  'A demon of the deep abyss, summoned by a bargain nobody survived to finish.',
  'A gargoyle that left its cathedral perch to hunt warmer prey than pigeons.',
  'A banshee whose mourning cry can stop a heart mid-beat.',
  'A bishop of bone who preaches that death is the only true congregation.',
  'A werewolf of the blackwood, wolf enough to hunt and man enough to enjoy it.',
  'A witch of thorn and root who grows her garden out of careless travellers.',
  'An executioner in crimson, still carrying out a sentence passed on the whole valley.',
  'A horror of the mire that wears the shapes of everyone it has ever drowned.',
  'A revenant vampire who crawled out of its own crypt to finish an old feud.',
  'The Widow Queen, who has outlived eight husbands and every one of their armies.',
  'A soldier frozen at his post, still obeying an order to hold a wall that no longer stands.',
  'A serpent of bone and gristle that coils through the crypts like a second spine.',
  'An elder demon whose patience is measured in centuries and whose hunger in villages.',
  'A gargoyle carved in crimson stone, animated by the last drop of its sculptor.',
  'The Veiled Countess, who hosts a court of the dead and never lets a guest leave early.',
  'A plague surgeon in a bone-white mask, treating the living with methods that kill the dead.',
  'A knight bound to a wolf-spirit, sharing one body and arguing about how to use it.',
  'A revenant grown through with thorns, bleeding sap where blood should be.',
  'The Ashlord, crowned in cinders, who rules the last floor of the abyss and knows your name.',
  'A hound that dug itself out of the pet cemetery and has been fetching bones ever since.',
  'A nun whose face was taken as penance; she now collects the faces of the faithless.',
  'A scarecrow stuffed with something that used to scream, left standing in a field nobody harvests.',
  'A sailor who went down with his ship and walked the whole way back along the seabed.',
  'A harpy that follows armies for the leftovers and has grown tired of waiting for battles to end.',
  'A hag who sits on sleeping chests and drinks the breath out of dreamers.',
  'An ogre stitched together from several smaller mistakes, all of them still angry.',
  'A torture casket that learned to walk once it ran out of prisoners to hold.',
  'A scholar who finished every book in the library and then started on the librarians.',
  'A baron who bathes in his tenants’ blood and still complains about the vintage.',
  'A thousand bats that think with one hunger and scream with one voice.',
  'A fallen seraph of the dawn, sworn to burn every vampire from the valley, starting with you.',
];

export type BestiaryEntry = {
  index: number;
  name: string;
  image: string;
  region: string;
  lore: string;
};

export const bestiary: BestiaryEntry[] = monsters.map((monster, index) => ({
  index,
  name: monster.name,
  image: monster.image,
  region: dungeonRegions[Math.floor(index / 3)] ?? 'The Elder Abyss',
  lore: monsterLore[index] ?? 'The records of this creature were lost to the dark.',
}));
