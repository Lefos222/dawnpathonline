"""Authoritative Inn regression; run only as a signed-in temporary test character."""
import asyncio
from playwright.async_api import async_playwright
from lovable_playwright_defaults import signed_in_context
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(headless=True);context=await signed_in_context(browser);page=await context.new_page();await page.goto('http://localhost:8080',wait_until='networkidle')
  result=await page.evaluate("""async()=>{
   const {supabase}=await import('/src/integrations/supabase/client.ts');
   const action=async(a,p={})=>{const r=await supabase.rpc('dawn_expand',{p_action:a,p_payload:p});if(r.error)throw Error(r.error.message);return r.data;};
   let initial=await action('state');if(!initial.character)throw Error('Temporary test character required');if(initial.character.activity)throw Error('Finish the test character activity first');
   for(const hours of [0,11,1.5]){const r=await supabase.rpc('dawn_expand',{p_action:'watch',p_payload:{hours,post:'toilet'}});if(!r.error)throw Error('Invalid guard hours accepted');}
   const absent=await supabase.rpc('dawn_expand',{p_action:'watch',p_payload:{post:'toilet'}});if(!absent.error)throw Error('Missing hours accepted');
   const shift=await action('watch',{hours:2,post:'toilet'});if(shift.character.activity.name!=='Guarding the Inn toilet'||shift.character.activity.gold!==shift.character.level*70)throw Error('Guard name or pay mismatch');
   const early=await supabase.rpc('dawn_expand',{p_action:'complete',p_payload:{}});if(!early.error)throw Error('Early guard Gold allowed');await action('cancel');
   const after=await action('state');if(after.character.gold!==initial.character.gold||after.character.activity)throw Error('Cancellation changed balance');
   const {data:catalog,error}=await supabase.from('gear_catalog').select('catalog_id,definition').gte('catalog_id',188);if(error||catalog.length!==8)throw Error('New gear missing');
   let loot=null;let victory=false;let battles=0;
   for(let i=0;i<15&&!loot;i++){
    await action('mission',{id:1});await action('instant');const fight=await supabase.rpc('dawn_battle');if(fight.error)throw Error(fight.error.message);battles++;victory ||= fight.data.result.victory;loot=fight.data.result.loot??null;
   }
   if(!victory||!loot)throw Error('No victory gear drop after fifteen test battles');
   const saved=await action('state');if(!saved.character.inventory.some(item=>item.id===loot.id))throw Error('Loot not saved');if(loot.class!==saved.character.class)throw Error('Wrong class drop');
   const replay=await supabase.rpc('dawn_battle');if(!replay.error)throw Error('Battle replay accepted');
   return {battles,loot:loot.name,class:loot.class,savedLoot:true,guardGold:shift.character.activity.gold,earlyDenied:true,cancelNoGold:true,newGearCount:catalog.length};
  }""")
  print('PASS saved Inn guard rules and victory equipment drops:',result);await browser.close()
asyncio.run(main())
