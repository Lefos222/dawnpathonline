import { ArrowRight, Award, Compass, Crosshair, Droplets, Flame, Sparkles, Swords } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { classes, races } from '@/lib/game-assets';
import { artDamage, bloodlineArts, combatStatRows, combatStats, progressionMilestones, progressionPerks } from '@/lib/combat-stats';
import type { Character } from '@/lib/game-rules';

export function SkillsPanel({ character, onGo }: { character: Character; onGo: (name: string) => void }) {
  const art = bloodlineArts[character.class];
  const stats = combatStats(character);
  const damage = artDamage(character, stats);
  const classInfo = classes.find((entry) => entry.name === character.class);
  const raceInfo = races.find((entry) => entry.name === character.race);
  return <section className="skills-screen">
    <div className="skills-heading">
      <div><span className="character-overline">{character.class}</span><h2>Bloodline Arts</h2><p>Every bloodline fights in its own tongue. These are the arts your class brings to the Arena and the Abyss.</p></div>
      <span className="skills-class-mark"><Sparkles />{character.race}</span>
    </div>

    {art && <article className="art-card">
      <div className="art-card-header"><span className="art-cadence">{art.cadence}</span><h3>{art.name}</h3></div>
      <p className="art-description">{art.description}</p>
      <div className="art-numbers">
        <div><span>Estimated strike</span><strong>{damage.toLocaleString()}</strong><small>before the rival’s warding</small></div>
        <div><span>Base attack</span><strong>{stats.attack.toLocaleString()}</strong><small>{art.multiplier}× on the art round</small></div>
      </div>
      <p className="art-effect"><Swords />{art.effect}</p>
    </article>}

    <div className="skills-columns">
      <div className="sheet-block">
        <div className="sheet-subhead"><Award /><h3>Passives</h3></div>
        <ul className="passive-list">
          <li><strong>{character.class}</strong><span>{classInfo?.passive ?? 'A bloodline forged for the eternal night.'}</span></li>
          <li><strong>{character.race}</strong><span>{raceInfo?.passive ?? 'An ancient lineage.'}</span></li>
          <li><strong>Bloodline path</strong><span>{classInfo?.description ?? 'Your class shapes every strike.'}</span></li>
        </ul>
      </div>
      <div className="sheet-block">
        <div className="sheet-subhead"><Crosshair /><h3>Combat mastery</h3></div>
        <ul className="mastery-list">{combatStatRows(stats).slice(0, 8).map((row) => <li key={row.key} title={row.hint}><span>{row.label}</span><strong>{row.value}</strong></li>)}</ul>
      </div>
    </div>

    <div className="sheet-block">
      <div className="sheet-subhead"><Flame /><h3>Progression milestones</h3><small>Level {character.level}</small></div>
      <ol className="milestone-list">{progressionMilestones.map((milestone) => {
        const unlocked = character.level >= milestone.level;
        return <li key={milestone.level} className={unlocked ? 'is-unlocked' : ''}>
          <span className="milestone-level">{milestone.level}</span>
          <div><strong>{milestone.label}</strong><small>{milestone.detail}</small></div>
          <span className="milestone-state">{unlocked ? 'Unlocked' : `Level ${milestone.level}`}</span>
        </li>;
      })}</ol>
      <ul className="perk-list">{progressionPerks.map((perk) => <li key={perk}><Droplets />{perk}</li>)}</ul>
    </div>

    <div className="skills-actions">
      <Button variant="outline" onClick={() => onGo('The Sanctum')}>Raise attributes<ArrowRight /></Button>
      <Button variant="outline" onClick={() => onGo('Inventory')}>Examine equipment<ArrowRight /></Button>
      <Button variant="outline" onClick={() => onGo('Blood Arena')}>Test the art<Compass /></Button>
    </div>
  </section>;
}
