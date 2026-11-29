import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { GameResponse } from './game-rules';

export const gameAction = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ action: z.enum(['state','create','mission','instant','complete','attribute','watch','cancel','battle','refill','point','mount','daily','buy','refresh','equip','sell','settings','magicbuy','hunt']), payload: z.record(z.union([z.string().max(100), z.number().finite(), z.boolean()])).default({}) }))
  .handler(async ({ data, context }): Promise<GameResponse> => {
    const { data: response, error } = data.action === 'battle'
      ? await context.supabase.rpc('dawn_battle')
      : await context.supabase.rpc('dawn_expand', { p_action: data.action, p_payload: data.payload });
    if (error) throw new Error(error.message);
    return response as unknown as GameResponse;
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