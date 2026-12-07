import { createFileRoute } from '@tanstack/react-router';
import { GameEntry } from '@/components/game/game-entry';

export const Route = createFileRoute('/')({
  head: () => ({ meta: [
    { title: 'DAWN PATH — The Eternal Night' },
    { name: 'description', content: 'Enter DAWN PATH, a gothic fantasy world. Choose your bloodline, take missions at the Inn, and forge your destiny.' },
    { property: 'og:title', content: 'DAWN PATH — The Eternal Night' },
    { property: 'og:description', content: 'Choose your bloodline and forge your destiny in a persistent gothic fantasy world.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: GameEntry,
});
