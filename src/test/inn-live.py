"""Regression for a temporary signed-in player with a completed Inn guess."""
import asyncio
from playwright.async_api import async_playwright
from lovable_playwright_defaults import signed_in_context
async def main():
 async with async_playwright() as p:
  b=await p.chromium.launch(headless=True);context=await signed_in_context(b);page=await context.new_page();await page.goto('http://localhost:8080',wait_until='networkidle')
  results=await page.evaluate("""async()=>{
   const {supabase}=await import('/src/integrations/supabase/client.ts');
   const {data:c,error}=await supabase.from('characters').select('id,gold,bloodstones').single();if(error||!c)throw Error('Signed-in test character required');
   const {data:b}=await supabase.from('gold_guesses').select('*').eq('character_id',c.id).order('created_at',{ascending:false}).limit(1).single();if(!b)throw Error('Completed Gold bet required');
   const replay=await supabase.rpc('dawn_guess',{p_payload:{stake:b.stake,guess:b.guess,request:b.request_id}});
   const changed=await supabase.rpc('dawn_guess',{p_payload:{stake:b.stake+1,guess:b.guess,request:b.request_id}});
   const invalid=await supabase.rpc('dawn_guess',{p_payload:{stake:9,guess:1,request:crypto.randomUUID()}});
   const excessive=await supabase.rpc('dawn_guess',{p_payload:{stake:1001,guess:1,request:crypto.randomUUID()}});
   const {data:after}=await supabase.from('characters').select('gold,bloodstones').single();
   const {data:others}=await supabase.from('gold_guesses').select('character_id').neq('character_id',c.id);
   return {petals:c.bloodstones,replayOk:!replay.error,goldUnchanged:after.gold===c.gold,changedDenied:!!changed.error,invalidDenied:!!invalid.error,excessiveDenied:!!excessive.error,othersHidden:others.length===0,validDelta:b.delta===(b.won?b.stake:-b.stake)};
  }""")
  assert results['petals']==300,'New character did not start with 300 Petals'
  for key in ['replayOk','goldUnchanged','changedDenied','invalidDenied','excessiveDenied','othersHidden','validDelta']:assert results[key],key
  print('PASS 300 starting Petals, saved payout, replay safety, limits and private bets');await b.close()
asyncio.run(main())
