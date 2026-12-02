import {describe,it,expect} from 'vitest';
import {startingPetals,gambleWinChance,gambleWins,gambleGoldDelta,dungeonRegions} from '@/lib/inn-rules';
import {newMonsters} from '@/lib/inn-expansion-assets';
import {huntRules} from '@/lib/game-rules';
describe('Inn expansion rules',()=>{
 it('starts every new player with 300 Petals',()=>expect(startingPetals).toBe(300));
 it('wins exactly 30 percent of uniformly distributed guesses',()=>{expect(gambleWinChance).toBe(.30);expect(Array.from({length:1000},(_,i)=>gambleWins(i/1000)).filter(Boolean)).toHaveLength(300);expect(gambleWins(.30)).toBe(false);});
 it('returns double stake on a win and loses only the stake otherwise',()=>{expect(gambleGoldDelta(50,true)).toBe(50);expect(gambleGoldDelta(50,false)).toBe(-50);});
 it('adds six distinct enemies across two additional regions',()=>{expect(newMonsters).toHaveLength(6);expect(new Set(newMonsters.map(m=>m.name)).size).toBe(6);expect(dungeonRegions).toHaveLength(8);});
 it('previews authoritative Gold and level gates for the added enemies',()=>{expect(huntRules(22,23)).toEqual({requiredLevel:22,seconds:1335,energy:12,gold:4312,xp:1078});});
});
