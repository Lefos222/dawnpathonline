DROP FUNCTION IF EXISTS public.dawn_grave(text, jsonb);
REVOKE ALL ON TABLE public.graveyards FROM PUBLIC, anon, authenticated;
COMMENT ON TABLE public.graveyards IS 'DEPRECATED: Grave Digger removed from the game on 18 December 2026; retained only as inaccessible historical data';
COMMENT ON COLUMN public.castles.foe_haste_day IS 'DEPRECATED: Grave Digger paid extra hunts removed on 18 December 2026';
COMMENT ON COLUMN public.castles.foe_haste IS 'DEPRECATED: Grave Digger paid extra hunts removed on 18 December 2026';