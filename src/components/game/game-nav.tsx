import { ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { isActiveNavItem, navGroups, quickItems } from '@/lib/navigation';

export function GameNav({ location, boardOpen, onGo }: { location: string; boardOpen: boolean; onGo: (name: string, missions?: boolean) => void }) {
  return <nav className="reference-nav" aria-label="Realm destinations">
    <div className="quick-nav" aria-label="Quick access">
      {quickItems.map((item) => {
        const Icon = item.icon;
        const active = isActiveNavItem(item, location, boardOpen);
        return <Button key={item.label} variant="ghost" className={`quick-nav-chip ${active ? 'selected' : ''}`} aria-label={`Quick travel: ${item.label}`} title={`Quick travel: ${item.label}`} onClick={() => onGo(item.name)}><Icon /><span>{item.label}</span></Button>;
      })}
    </div>
    {navGroups.map((group) => <div className="nav-group" key={group.id}>
      <div className="nav-group-heading"><span>{group.label}</span><i aria-hidden="true" /></div>
      {group.items.map((item) => {
        const Icon = item.icon;
        const active = isActiveNavItem(item, location, boardOpen);
        return <Button
          key={`${group.id}-${item.label}`}
          variant="ghost"
          className={`reference-nav-button clean-nav-item ${active ? 'selected' : ''}`}
          aria-label={item.ariaLabel ?? item.name}
          aria-current={active ? 'page' : undefined}
          title={item.label}
          onClick={() => onGo(item.name, item.missions)}
        >
          <Icon className="nav-icon" />
          <span className="link-label">{item.label}</span>
          <ChevronRight className="nav-arrow" aria-hidden="true" />
        </Button>;
      })}
    </div>)}
  </nav>;
}
