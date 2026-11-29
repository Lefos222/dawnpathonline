"""Live regression for an authenticated test player after one Arena duel.

Run with a temporary signed-in session; no opponent records are changed.
"""
import asyncio
from playwright.async_api import async_playwright
from lovable_playwright_defaults import signed_in_context


async def main():
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(headless=True)
        context = await signed_in_context(browser)
        page = await context.new_page()
        await page.goto('http://localhost:8080', wait_until='networkidle')
        result = await page.evaluate("""async () => {
          const {supabase}=await import('/src/integrations/supabase/client.ts');
          const {data:before,error}=await supabase.from('characters').select('id,gold,honor,equipment,inventory,arena_ready_at').single();
          if(error||!before)throw new Error('Signed-in character required');
          const {data:duel}=await supabase.from('arena_duels').select('id,opponent_id').eq('challenger_id',before.id).order('created_at',{ascending:false}).limit(1).single();
          if(!duel)throw new Error('Completed duel required');
          const replay=await supabase.rpc('dawn_arena',{p_opponent:duel.opponent_id,p_request:duel.id,p_bypass:false});
          if(replay.error)throw new Error('Idempotent duel replay failed');
          const self=await supabase.rpc('dawn_arena',{p_opponent:before.id,p_request:crypto.randomUUID(),p_bypass:false});
          const repeat=await supabase.rpc('dawn_arena',{p_opponent:duel.opponent_id,p_request:crypto.randomUUID(),p_bypass:true});
          const invalid=await supabase.rpc('dawn_loadout',{p_action:'gearbuy',p_payload:{slot:99}});
          const {data:after}=await supabase.from('characters').select('gold,honor,equipment,inventory').single();
          return {unchanged:before.gold===after.gold&&before.honor===after.honor,
            selfDenied:!!self.error,repeatDenied:!!repeat.error,invalidDenied:!!invalid.error,
            equipped:Object.keys(after.equipment).length,capacity:after.inventory.length<=15,
            cooldown:Date.parse(before.arena_ready_at)>Date.now()};
        }""")
        assert result['unchanged'], 'Duel replay or rejected request changed rewards'
        assert result['selfDenied'], 'Self-duel allowed'
        assert result['repeatDenied'], 'Same-opponent farming allowed'
        assert result['invalidDenied'], 'Invalid shop slot allowed'
        assert result['capacity'], 'Backpack exceeds fifteen spaces'
        assert result['cooldown'], 'Arena cooldown not persisted'
        print('PASS: exactly-once duel rewards, self-duel protection, opponent farming protection, valid gear slots, backpack capacity and persisted cooldown')
        await browser.close()


asyncio.run(main())