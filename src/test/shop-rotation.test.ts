import { describe, it, expect } from 'vitest';
import { shopRefreshSeconds, shopEpoch, shopAvailable, shopSecondsRemaining, gearCatalog } from '@/lib/game-rules';
describe('thirty-minute equipment rotation',()=>{
 it('refreshes exactly every thirty minutes',()=>{expect(shopRefreshSeconds).toBe(1800);expect(shopEpoch(1799999)).toBe(0);expect(shopEpoch(1800000)).toBe(1);expect(shopSecondsRemaining(1799000)).toBe(1);expect(shopSecondsRemaining(1800000)).toBe(1800);});
 it('offers different equipment on consecutive shipments in both shops',()=>{for(const shop of ['The Armory','The Alchemist']){const indices=gearCatalog.map((item,index)=>({item,index})).filter(({item})=>item.shop===shop&&item.class==='Bloodwarrior'&&item.tier===0).map(({index})=>index);const first=indices.filter(i=>shopAvailable(i,0));const next=indices.filter(i=>shopAvailable(i,1));expect(first.length).toBeGreaterThan(0);expect(next.length).toBeGreaterThan(0);expect(first.filter(i=>next.includes(i))).toEqual([]);}});
});