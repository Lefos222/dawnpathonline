import { createServerFn } from '@tanstack/react-start';
// zod's default export is the `z` namespace itself. Importing it this way keeps the
// validator working in the app bundle and in the Vitest transform, which drops the
// `z` named re-export.
import z from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { GameResponse, ArenaOpponent } from './game-rules';
import type { SocialState } from './social-types';
import type { ArenaHistoryEntry } from './combat-stats';

export const socialState=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async({context}):Promise<SocialState>=>{
 const {data,error}=await context.supabase.rpc('dawn_social',{p_action:'state',p_payload:{}});
 if(error)throw new Error(error.message);
 return data as unknown as SocialState;
});

export const gameAction = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ action: z.enum(['state','create','mission','instant','complete','attribute','watch','cancel','battle','refill','point','mount','daily','buy','refresh','equip','sell','settings','magicbuy','hunt','gearbuy','arena','potionbuy','potionuse','guildcreate','guildjoin','guildleave','guildupgrade','mailsend','mailread','maildelete','gamble']), payload: z.record(z.union([z.string().max(1000), z.number().finite(), z.boolean()])).default({}) }))
  .handler(async ({ data, context }): Promise<GameResponse> => {
    const { data: response, error } = data.action === 'arena'
      ? await context.supabase.rpc('dawn_arena',{p_opponent:z.string().uuid().parse(data.payload['opponent']),p_request:z.string().uuid().parse(data.payload['request']),p_bypass:data.payload['bypass']===true})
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

export const arenaHistory = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).handler(async ({ context }): Promise<ArenaHistoryEntry[]> => {
  const { data: me, error: meError } = await context.supabase.from('characters').select('id').maybeSingle();
  if (meError) throw new Error(meError.message);
  if (!me) return [];
  const { data, error } = await context.supabase.from('arena_duels').select('id,victory,honor_delta,gold_reward,result,created_at').eq('challenger_id', me.id).order('created_at', { ascending: false }).limit(20);
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => {
    const result = row.result as unknown as { opponent?: { name?: string; class?: string; gender?: string; race?: string } } | null;
    const opponent = result?.opponent;
    return {
      id: row.id,
      victory: row.victory,
      honor: row.honor_delta,
      gold: row.gold_reward,
      createdAt: row.created_at,
      opponent: opponent?.name && opponent.class && opponent.gender && opponent.race
        ? { name: opponent.name, class: opponent.class, gender: opponent.gender, race: opponent.race }
        : null,
    };
  });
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