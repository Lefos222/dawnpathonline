import { createServerFn } from '@tanstack/react-start';
// zod's default export is the `z` namespace itself. Importing it this way keeps the
// validator working in the app bundle and in the Vitest transform, which drops the
// `z` named re-export.
import z from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { GameResponse, ArenaOpponent, RosterEntry } from './game-rules';
import type { SocialState } from './social-types';
import type { FollowState } from './redeem-rules';

export const socialState=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async({context}):Promise<SocialState>=>{
 const {data,error}=await context.supabase.rpc('dawn_social',{p_action:'state',p_payload:{}});
 if(error)throw new Error(error.message);
 return data as unknown as SocialState;
});

export const gameAction = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ action: z.enum(['state','create','mission','instant','complete','attribute','watch','cancel','battle','refill','point','mount','daily','buy','refresh','equip','sell','settings','magicbuy','hunt','gearbuy','shopship','arena','potionbuy','potionuse','guildcreate','guildjoin','guildleave','guildupgrade','guilddonate','guildkick','guildwar','friendrequest','friendaccept','frienddecline','friendremove','mailsend','mailread','maildelete','gamble','castle','castlecollectall','castlecollect','castlebuild','castlefinish','castletribute','castlerecruit','castletrade','raidmap','raidattack','foestate','foefight','wheel','wheelstate','boardclaim','redeem','gemdig','gembuy','gemfuse','gemsocket','gemunsocket','gemmeld','enchant','fightstart','fightturn','fightclose','smithsalvage','smithreforge','smithtemper','talent','talentreset','oathstate','oathclaim','titanstate','titanclaim']), payload: z.record(z.union([z.string().max(1000), z.number().finite(), z.boolean()])).default({}) }))
  .handler(async ({ data, context }): Promise<GameResponse> => {
    const { data: response, error } = data.action === 'arena'
      ? await context.supabase.rpc('dawn_arena',{p_opponent:z.string().uuid().parse(data.payload['opponent']),p_request:z.string().uuid().parse(data.payload['request']),p_bypass:data.payload['bypass']===true})
      : data.action.startsWith('castle')
      ? await context.supabase.rpc('dawn_castle', { p_action: data.action, p_payload: data.payload })
      : data.action.startsWith('raid')
      ? await context.supabase.rpc('dawn_raid', { p_action: data.action, p_payload: data.payload })
      : data.action.startsWith('fight')
      ? await context.supabase.rpc('dawn_fight', { p_action: data.action, p_payload: data.payload })
      : data.action.startsWith('smith') || data.action.startsWith('talent')
      ? await context.supabase.rpc('dawn_smith', { p_action: data.action, p_payload: data.payload })
      : data.action.startsWith('titan')
      ? await context.supabase.rpc('dawn_titan', { p_action: data.action, p_payload: data.payload })
      : data.action.startsWith('oath')
      ? await context.supabase.rpc('dawn_oath', { p_action: data.action, p_payload: data.payload })
      : data.action.startsWith('foe')
      ? await context.supabase.rpc('dawn_foe', { p_action: data.action, p_payload: data.payload })
      : data.action.startsWith('wheel')
      ? await context.supabase.rpc('dawn_wheel', { p_action: data.action, p_payload: data.payload })
      : data.action.startsWith('gem') || data.action === 'enchant'
      ? await context.supabase.rpc('dawn_arcane', { p_action: data.action, p_payload: data.payload })
      : data.action === 'shopship'
      ? await context.supabase.rpc('dawn_loadout', { p_action: data.action, p_payload: data.payload })
      : data.action === 'boardclaim'
      ? await context.supabase.rpc('dawn_board', { p_action: data.action, p_payload: data.payload })
      : data.action === 'redeem'
      ? await context.supabase.rpc('dawn_redeem', { p_payload: data.payload })
      : data.action === 'battle'
      ? await context.supabase.rpc('dawn_battle')
      : await context.supabase.rpc('dawn_expand', { p_action: data.action, p_payload: data.payload });
    if (error) throw new Error(error.message);
    return response as unknown as GameResponse;
  });

export const arenaOpponents=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({search:z.string().max(16).default('')})).handler(async({data,context}):Promise<ArenaOpponent[]>=>{
 const {data:rows,error}=await context.supabase.rpc('dawn_arena_opponents',{p_search:data.search});
 if(error)throw new Error(error.message);
 return rows as unknown as ArenaOpponent[];
});

export const worldMessages = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
  const {data,error}=await context.supabase.from('world_messages').select('id,character_name,body,created_at').order('created_at',{ascending:false}).limit(50);
  if(error) throw new Error('World chat could not be loaded.');
  return (data??[]).reverse();
});
export const sendWorldMessage = createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({body:z.string().trim().min(1).max(300)})).handler(async({data,context})=>{
  const {error}=await context.supabase.rpc('dawn_chat',{p_body:data.body});
  if(error) throw new Error(error.message);
  return {sent:true};
});

/** The account's characters (three at most): list them, make one the active hero, park the active one to start another, or delete one by name. */
export const rosterAction=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(z.object({action:z.enum(['list','select','release','delete']),id:z.string().uuid().optional(),name:z.string().max(16).optional()})).handler(async({data,context}):Promise<RosterEntry[]>=>{
 const payload:Record<string,string>={};if(data.id)payload['id']=data.id;if(data.name)payload['name']=data.name;
 const {data:rows,error}=await context.supabase.rpc('dawn_roster',{p_action:data.action,p_payload:payload});
 if(error)throw new Error(error.message);
 return rows as unknown as RosterEntry[];
});

/** The Instagram follow reward: a player sends their Instagram name and the database pays the active hero at once, once per hero. */
export const followReward = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ action: z.enum(['state', 'request']), handle: z.string().max(80).optional() }))
  .handler(async ({ data, context }): Promise<FollowState> => {
    const { data: state, error } = await context.supabase.rpc('dawn_instagram', { p_action: data.action, p_payload: { handle: data.handle ?? '' } });
    if (error) throw new Error(error.message);
    return state as unknown as FollowState;
  });
