import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { GameResponse } from './game-rules';

export const gameAction = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ action: z.enum(['state','create','mission','instant','complete','attribute','watch','cancel','battle','refill','point','mount','daily','buy','refresh','equip','sell','settings']), payload: z.record(z.union([z.string().max(100), z.number().finite(), z.boolean()])).default({}) }))
  .handler(async ({ data, context }): Promise<GameResponse> => {
    const { data: response, error } = data.action === 'battle'
      ? await context.supabase.rpc('dawn_battle')
      : await context.supabase.rpc('dawn_game', { p_action: data.action, p_payload: data.payload });
    if (error) throw new Error(error.message);
    return response as unknown as GameResponse;
  });