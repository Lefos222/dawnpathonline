import cathedral from '@/assets/cathedral.webp.asset.json';
import inn from '@/assets/inn.webp.asset.json';
import logo from '@/assets/logo.webp.asset.json';
import portrait from '@/assets/portrait.webp.asset.json';
import human from '@/assets/human.webp.asset.json';
import elf from '@/assets/elf.webp.asset.json';
import vampire from '@/assets/vampire.webp.asset.json';
import spirit from '@/assets/spirit.webp.asset.json';
import warrior from '@/assets/warrior.webp.asset.json';
import necromancer from '@/assets/necromancer.webp.asset.json';
import plague from '@/assets/plague.webp.asset.json';
import assassin from '@/assets/assassin.webp.asset.json';

export const art = { cathedral: cathedral.url, inn: inn.url, logo: logo.url, portrait: portrait.url };
export const races = [
  { name: 'Human', image: human.url, passive: '+3% mission Gold', description: 'In the face of eternal night, humanity endures.' },
  { name: 'Elf', image: elf.url, passive: '+3% dodge effectiveness', description: 'Ancient blood. Unerring precision. A fading kingdom.' },
  { name: 'Spirit', image: spirit.url, passive: '+3% magic resistance', description: 'Death was not the end of your story.' },
  { name: 'Vampire', image: vampire.url, passive: '+3% critical damage', description: 'The night belongs to those who hunger.' },
] as const;
export const classes = [
  { name: 'Bloodwarrior', image: warrior.url, ability: 'Blood Cleave', description: 'Forged in blood. Unbroken in battle.', passive: '+8% physical damage · +5% maximum HP' },
  { name: 'Necromancer', image: necromancer.url, ability: 'Soul Drain', description: 'Command the dead. Consume the living.', passive: '+8% magic damage' },
  { name: 'Plague Bringer', image: plague.url, ability: 'Pestilence', description: 'Masters of toxins and virulent plagues.', passive: '+8% damage against afflicted enemies' },
  { name: 'Shadow Assassin', image: assassin.url, ability: 'Shadow Execution', description: 'A whisper in the dark. A blade at your throat.', passive: '+5% critical chance · +5% dodge chance' },
] as const;