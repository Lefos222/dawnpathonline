"""Regression after a test character completes one adventure and an Arena duel."""
import asyncio
from playwright.async_api import async_playwright
from lovable_playwright_defaults import signed_in_context
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True);context=await signed_in_context(browser);page=await context.new_page();await page.goto('http://localhost:8080',wait_until='networkidle')
  result=await page.evaluate("""async()=>{
   const {supabase}=await import('/src/integrations/supabase/client.ts');
   const before=(await supabase.from('characters').select('*').single()).data;
   if(!before)throw Error('Prepared test character required');
   const refill=await supabase.rpc('dawn_expand',{p_action:'refill',p_payload:{}});
   const replay=await supabase.rpc('dawn_battle');
   const badPotion=await supabase.rpc('dawn_potion',{p_action:'potionbuy',p_payload:{stat:'gold'}});
   const stack=await supabase.rpc('dawn_potion',{p_action:'potionuse',p_payload:{stat:'str'}});
   const selfMail=await supabase.rpc('dawn_social',{p_action:'mailsend',p_payload:{recipient:before.name,body:'Forbidden self letter'}});
   const social=await supabase.rpc('dawn_social',{p_action:'state',p_payload:{}});
   const after=(await supabase.from('characters').select('*').single()).data;
   const tx=(await supabase.from('transactions').select('gold_delta').eq('action','mission_result').order('created_at',{ascending:false}).limit(1).single()).data;
   return {count:before.refill_count,refillDenied:!!refill.error,replayDenied:!!replay.error,badPotionDenied:!!badPotion.error,stackDenied:!!stack.error,selfMailDenied:!!selfMail.error,unchanged:before.gold===after.gold&&JSON.stringify(before.potion_buffs)===JSON.stringify(after.potion_buffs),remaining:after.potion_buffs.str.remaining,str:after.attributes.str,delta:tx.gold_delta,guildLevel:social.data.covens.find(g=>g.id===social.data.membership)?.level,ownRank:social.data.rankings.some(r=>r.id===before.id)};
  }""")
  assert result['count']==2
  assert result['refillDenied']
  assert result['replayDenied']
  assert result['badPotionDenied']
  assert result['stackDenied']
  assert result['selfMailDenied']
  assert result['unchanged']
  assert result['remaining']==1, 'Two battles must consume two of three potion charges'
  assert result['str']==15, 'Temporary potion must not become permanent training'
  assert result['delta']==125, 'The full 125 Gold reward must be credited without a fee'
  assert result['guildLevel']==2
  assert result['ownRank']
  print('PASS two refill limit, no completion fee, no replay reward, temporary potion consumption, invalid potion and self-mail rejection, saved Coven upgrade and ranking')
  await browser.close()
asyncio.run(main())
