import type { LucideIcon } from 'lucide-react';
import { Backpack, Castle, Compass, Crosshair, FlaskConical, Mail, Rabbit, ScrollText, Skull, Sparkles, Swords, Trophy, UserRound, Users, Wine } from 'lucide-react';

export type NavItem = {
  name: string;
  label: string;
  icon: LucideIcon;
  /** Missions opens the Inn with the contract board already raised. */
  missions?: boolean;
  ariaLabel?: string;
};

export type NavGroup = { id: string; label: string; items: NavItem[] };

export const navGroups: NavGroup[] = [
  {
    id: 'hero',
    label: 'Hero',
    items: [
      { name: 'The Sanctum', label: 'Character', icon: UserRound },
      { name: 'Inventory', label: 'Equipment & Pack', icon: Backpack },
      { name: 'Skills', label: 'Bloodline Arts', icon: Sparkles },
    ],
  },
  {
    id: 'adventure',
    label: 'Adventure',
    items: [
      { name: 'The Inn', label: 'Missions', icon: ScrollText, missions: true, ariaLabel: 'Missions' },
      { name: 'The Inn', label: 'The Inn', icon: Wine },
      { name: 'Blood Arena', label: 'Arena', icon: Swords },
      { name: 'Abyssal Catacombs', label: 'Catacombs', icon: Skull },
    ],
  },
  {
    id: 'social',
    label: 'Coven & Chronicle',
    items: [
      { name: 'The Coven', label: 'Guild', icon: Users },
      { name: 'Mail', label: 'Raven Post', icon: Mail },
      { name: 'Hall of Fame', label: 'Hall of Fame', icon: Trophy },
    ],
  },
  {
    id: 'shops',
    label: 'Merchants',
    items: [
      { name: 'The Armory', label: 'Weapon Shop', icon: Crosshair },
      { name: 'The Alchemist', label: 'Magic Shop', icon: FlaskConical },
      { name: 'The Stable', label: 'Stable', icon: Rabbit },
    ],
  },
  {
    id: 'world',
    label: 'World',
    items: [
      { name: 'Travel', label: 'Travel', icon: Compass },
      { name: 'Cathedral', label: 'Cathedral', icon: Castle },
    ],
  },
];

export const quickItems: NavItem[] = [
  { name: 'The Sanctum', label: 'Character', icon: UserRound },
  { name: 'Inventory', label: 'Pack', icon: Backpack },
  { name: 'Blood Arena', label: 'Arena', icon: Swords },
  { name: 'Travel', label: 'Travel', icon: Compass },
];

export function isActiveNavItem(item: NavItem, location: string, boardOpen: boolean) {
  if (item.missions) return location === 'The Inn' && boardOpen;
  if (item.name === 'The Inn') return location === 'The Inn' && !boardOpen;
  return location === item.name;
}
