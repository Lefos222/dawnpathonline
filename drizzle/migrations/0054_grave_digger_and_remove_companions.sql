DROP FUNCTION IF EXISTS public.dawn_pets(text, jsonb);
COMMENT ON TABLE public.pet_companions IS 'DEPRECATED: companions were removed from the game on 18 December 2026';
COMMENT ON COLUMN public.characters.active_pet IS 'DEPRECATED: companions were removed from the game';
COMMENT ON COLUMN public.characters.pet_stage IS 'DEPRECATED: companions were removed from the game';

CREATE TABLE public.graveyards (
  character_id uuid PRIMARY KEY REFERENCES public.characters(id) ON DELETE CASCADE,
  souls integer NOT NULL DEFAULT 40 CHECK (souls >= 0),
  buildings jsonb NOT NULL DEFAULT '{}'::jsonb,
  construction jsonb,
  souls_at timestamptz NOT NULL DEFAULT now(),
  gold_at timestamptz NOT NULL DEFAULT now(),
  xp_at timestamptz NOT NULL DEFAULT now(),
  dig_day date,
  digs integer NOT NULL DEFAULT 0,
  paid_digs integer NOT NULL DEFAULT 0,
  rites integer NOT NULL DEFAULT 0 CHECK (rites >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.graveyards ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.graveyards TO authenticated;
GRANT ALL ON public.graveyards TO service_role;
CREATE POLICY graveyards_owner_read ON public.graveyards FOR SELECT TO authenticated
  USING (character_id IN (SELECT id FROM public.characters WHERE user_id = (SELECT auth.uid())));

ALTER TABLE public.castles ADD COLUMN foe_haste_day date, ADD COLUMN foe_haste integer NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.dawn_grave(p_action text, p_payload jsonb DEFAULT '{}'::jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE
  c public.characters; g public.graveyards; k public.castles;
  b text; lvl int; nxt int; heart int; cs int; cg int; secs int; cost int; remaining float8;
  finish boolean := false; ends timestamptz; today date; rate float8; hours float8; gain int;
  sg int := 0; gg int := 0; xg int := 0; petal int := 0; result jsonb := '{}'::jsonb;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to enter the world.'; END IF;
  SELECT * INTO c FROM public.characters WHERE user_id = auth.uid() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Create a character first.'; END IF;
  today := (now() AT TIME ZONE 'Europe/Athens')::date;

  IF p_action = 'gravehunts' THEN
    SELECT * INTO k FROM public.castles WHERE character_id = c.id FOR UPDATE;
    IF NOT FOUND OR k.foe_day IS DISTINCT FROM today OR k.foe_fights < 5 THEN RAISE EXCEPTION 'Use at least five of today''s hunts first.'; END IF;
    IF k.foe_haste_day IS DISTINCT FROM today THEN k.foe_haste_day := today; k.foe_haste := 0; END IF;
    IF k.foe_haste >= 2 THEN RAISE EXCEPTION 'You have already bought extra hunts twice today.'; END IF;
    IF c.bloodstones < 3 THEN RAISE EXCEPTION 'Not enough Petals.'; END IF;
    c.bloodstones := c.bloodstones - 3;
    UPDATE public.characters SET bloodstones = c.bloodstones WHERE id = c.id;
    UPDATE public.castles SET foe_fights = k.foe_fights - 5, foe_haste_day = today, foe_haste = k.foe_haste + 1 WHERE character_id = c.id;
    RETURN jsonb_build_object('character', to_jsonb(c), 'serverTime', now());
  END IF;

  INSERT INTO public.graveyards(character_id) VALUES (c.id) ON CONFLICT DO NOTHING;
  SELECT * INTO g FROM public.graveyards WHERE character_id = c.id FOR UPDATE;
  IF g.dig_day IS DISTINCT FROM today THEN g.dig_day := today; g.digs := 0; g.paid_digs := 0; END IF;

  IF p_action = 'gravefinish' THEN
    IF g.construction IS NULL OR (g.construction->>'ends')::timestamptz <= now() THEN RAISE EXCEPTION 'Nothing is being dug.'; END IF;
    remaining := extract(epoch FROM (g.construction->>'ends')::timestamptz - now());
    cost := greatest(2, ceil(remaining / 1800.0)::int);
    IF c.bloodstones < cost THEN RAISE EXCEPTION 'Not enough Petals.'; END IF;
    c.bloodstones := c.bloodstones - cost; finish := true;
  END IF;

  IF g.construction IS NOT NULL AND (finish OR (g.construction->>'ends')::timestamptz <= now()) THEN
    b := g.construction->>'building';
    ends := CASE WHEN finish THEN now() ELSE (g.construction->>'ends')::timestamptz END;
    lvl := COALESCE((g.buildings->>b)::int, 0) + 1;
    g.buildings := jsonb_set(g.buildings, ARRAY[b], to_jsonb(lvl));
    IF lvl = 1 THEN
      IF b = 'well' THEN g.souls_at := ends; ELSIF b = 'pit' THEN g.gold_at := ends; ELSIF b = 'cell' THEN g.xp_at := ends; END IF;
    END IF;
    g.construction := NULL;
  END IF;
  heart := COALESCE((g.buildings->>'heart')::int, 0);

  IF p_action IN ('gravestate', 'gravefinish') THEN
    NULL;
  ELSIF p_action = 'gravebuild' THEN
    b := p_payload->>'building';
    IF b IS NULL OR b NOT IN ('heart','well','pit','hut','altar','cell') THEN RAISE EXCEPTION 'Nothing can be dug there.'; END IF;
    IF g.construction IS NOT NULL THEN RAISE EXCEPTION 'The diggers are already at work.'; END IF;
    lvl := COALESCE((g.buildings->>b)::int, 0); nxt := lvl + 1;
    IF nxt > 100 THEN RAISE EXCEPTION 'It cannot go any deeper.'; END IF;
    IF b <> 'heart' AND nxt > heart THEN RAISE EXCEPTION 'Deepen the Crypt Heart first.'; END IF;
    cs := floor((CASE WHEN b = 'heart' THEN 30 ELSE 20 END) * power(nxt, 1.6))::int;
    cg := floor(public.dawn_gold_scale(c.level) * (CASE WHEN b = 'heart' THEN 60 ELSE 40 END) * nxt)::int;
    secs := floor(1800 * power(nxt, 1.25))::int;
    IF g.souls < cs THEN RAISE EXCEPTION 'Not enough Souls.'; END IF;
    IF c.gold < cg THEN RAISE EXCEPTION 'Not enough Gold.'; END IF;
    g.souls := g.souls - cs; c.gold := c.gold - cg;
    g.construction := jsonb_build_object('building', b, 'started', now(), 'ends', now() + make_interval(secs => secs));
  ELSIF p_action = 'gravecollect' THEN
    FOREACH b IN ARRAY ARRAY['well','pit','cell'] LOOP
      lvl := COALESCE((g.buildings->>b)::int, 0);
      CONTINUE WHEN lvl < 1;
      rate := CASE b WHEN 'well' THEN 6 * lvl WHEN 'pit' THEN 8 * lvl * public.dawn_gold_scale(c.level) ELSE 2 * lvl * c.level END;
      ends := CASE b WHEN 'well' THEN g.souls_at WHEN 'pit' THEN g.gold_at ELSE g.xp_at END;
      hours := least(8.0, greatest(0.0, extract(epoch FROM now() - ends) / 3600.0));
      gain := COALESCE(floor(rate * hours)::int, 0);
      CONTINUE WHEN gain < 1;
      ends := now() - make_interval(secs => greatest(0.0, (rate * hours - gain) / rate * 3600.0));
      IF b = 'well' THEN g.souls := g.souls + gain; sg := gain; g.souls_at := ends;
      ELSIF b = 'pit' THEN c.gold := c.gold + gain; gg := gain; g.gold_at := ends;
      ELSE
        c.xp := c.xp + gain; xg := gain; g.xp_at := ends;
        WHILE c.xp >= floor(40 * power(c.level, 1.4)) LOOP c.xp := c.xp - floor(40 * power(c.level, 1.4)); c.level := c.level + 1; c.attribute_points := c.attribute_points + 5; IF c.level % 5 = 0 THEN c.bloodstones := c.bloodstones + 2; END IF; END LOOP;
      END IF;
    END LOOP;
    IF sg + gg + xg < 1 THEN RAISE EXCEPTION 'Nothing to collect yet.'; END IF;
    result := jsonb_build_object('grave', jsonb_build_object('souls', sg, 'gold', gg, 'xp', xg, 'petals', 0));
  ELSIF p_action = 'gravedig' THEN
    IF g.digs < 5 THEN g.digs := g.digs + 1;
    ELSIF COALESCE((p_payload->>'paid')::boolean, false) THEN
      IF g.paid_digs >= 10 THEN RAISE EXCEPTION 'Every grave is dug for today.'; END IF;
      IF c.bloodstones < 1 THEN RAISE EXCEPTION 'Not enough Petals.'; END IF;
      c.bloodstones := c.bloodstones - 1; g.paid_digs := g.paid_digs + 1;
    ELSE RAISE EXCEPTION 'No free graves are left today.';
    END IF;
    lvl := COALESCE((g.buildings->>'hut')::int, 0);
    sg := 10 + 4 * lvl; sg := sg + floor(random() * (sg / 2 + 1))::int;
    gg := floor(public.dawn_gold_scale(c.level) * (15 + 3 * heart))::int;
    IF random() < 0.08 THEN petal := 1; END IF;
    g.souls := g.souls + sg; c.gold := c.gold + gg; c.bloodstones := c.bloodstones + petal;
    result := jsonb_build_object('grave', jsonb_build_object('souls', sg, 'gold', gg, 'xp', 0, 'petals', petal));
  ELSIF p_action = 'graverite' THEN
    lvl := COALESCE((g.buildings->>'altar')::int, 0);
    IF g.rites >= 3 * lvl THEN RAISE EXCEPTION 'Raise the Ossuary Altar to perform more Rites.'; END IF;
    cs := 60 + 30 * g.rites;
    IF g.souls < cs THEN RAISE EXCEPTION 'Not enough Souls.'; END IF;
    g.souls := g.souls - cs; g.rites := g.rites + 1;
    c.attributes := (SELECT jsonb_object_agg(key, value::int + 1) FROM jsonb_each_text(c.attributes));
    result := jsonb_build_object('grave', jsonb_build_object('souls', 0, 'gold', 0, 'xp', 0, 'petals', 0, 'rite', g.rites));
  ELSE
    RAISE EXCEPTION 'Unknown graveyard action.';
  END IF;

  UPDATE public.characters SET gold = c.gold, bloodstones = c.bloodstones, xp = c.xp, level = c.level, attribute_points = c.attribute_points, attributes = c.attributes WHERE id = c.id;
  UPDATE public.graveyards SET souls = g.souls, buildings = g.buildings, construction = g.construction, souls_at = g.souls_at, gold_at = g.gold_at, xp_at = g.xp_at, dig_day = g.dig_day, digs = g.digs, paid_digs = g.paid_digs, rites = g.rites WHERE character_id = c.id;
  RETURN jsonb_build_object('character', to_jsonb(c), 'serverTime', now(), 'result', result,
    'grave', jsonb_build_object('souls', g.souls, 'buildings', g.buildings, 'construction', g.construction, 'soulsAt', g.souls_at, 'goldAt', g.gold_at, 'xpAt', g.xp_at, 'digs', g.digs, 'paidDigs', g.paid_digs, 'rites', g.rites));
END $function$;
REVOKE EXECUTE ON FUNCTION public.dawn_grave(text, jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.dawn_grave(text, jsonb) TO authenticated, service_role;