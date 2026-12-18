ALTER TABLE public.characters
  ADD COLUMN IF NOT EXISTS gems jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS gem_sockets jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS gem_day date,
  ADD COLUMN IF NOT EXISTS gem_digs integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS rite_date date,
  ADD COLUMN IF NOT EXISTS rite_streak integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS rite_total integer NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.dawn_gem_stats(p_kind text) RETURNS text[] LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $f$
 SELECT CASE p_kind WHEN 'ruby' THEN ARRAY['str','pen'] WHEN 'topaz' THEN ARRAY['agi','spd','pre'] WHEN 'sapphire' THEN ARRAY['mag','wis'] WHEN 'onyx' THEN ARRAY['vit','arm','res'] WHEN 'opal' THEN ARRAY['lck','lee'] END $f$;

CREATE OR REPLACE FUNCTION public.dawn_arcane(p_action text, p_payload jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE c public.characters; today date:=(now() AT TIME ZONE 'utc')::date; kind text; lvl int; base int; key text; have int; cost int; slot text; old jsonb; s text; delta int; streak int; mult float8; gain int; favor boolean:=false; beforegold int; beforestones int; result jsonb:='{}'::jsonb;
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to enter the world.'; END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Create a character first.'; END IF;
beforegold:=c.gold; beforestones:=c.bloodstones;
IF c.gem_day IS DISTINCT FROM today THEN c.gem_day:=today; c.gem_digs:=0; END IF;
base:=1+greatest(0,c.level-50)/20;
IF p_action LIKE 'gem%' AND c.level<50 THEN RAISE EXCEPTION 'The Gemwright opens his mine at level 50.'; END IF;
IF p_action IN ('gembuy','gemfuse','gemsocket') THEN
 kind:=p_payload->>'kind';
 IF kind IS NULL OR public.dawn_gem_stats(kind) IS NULL THEN RAISE EXCEPTION 'Unknown gem.'; END IF;
END IF;
IF p_action IN ('gemfuse','gemsocket') THEN
 IF coalesce(p_payload->>'level','') !~ '^[0-9]{1,4}$' THEN RAISE EXCEPTION 'Unknown gem.'; END IF;
 lvl:=(p_payload->>'level')::int;
 IF lvl<1 THEN RAISE EXCEPTION 'Unknown gem.'; END IF;
END IF;
IF p_action='gemdig' THEN
 IF c.gem_digs>=8 THEN RAISE EXCEPTION 'The mine is spent for today.'; END IF;
 IF c.gem_digs>=3 THEN
  IF c.bloodstones<2 THEN RAISE EXCEPTION 'Not enough Petals.'; END IF;
  c.bloodstones:=c.bloodstones-2;
 END IF;
 c.gem_digs:=c.gem_digs+1;
 kind:=(ARRAY['ruby','topaz','sapphire','onyx','opal'])[1+least(4,floor(random()*5)::int)];
 lvl:=base+CASE WHEN random()<0.2 THEN 1 ELSE 0 END;
 key:=kind||':'||lvl;
 c.gems:=jsonb_set(c.gems,ARRAY[key],to_jsonb(coalesce((c.gems->>key)::int,0)+1));
 result:=jsonb_build_object('arcane',jsonb_build_object('kind',kind,'level',lvl,'did','dig'));
ELSIF p_action='gembuy' THEN
 cost:=floor(public.dawn_gold_scale(c.level)*500*base)::int;
 IF c.gold<cost THEN RAISE EXCEPTION 'Not enough Gold.'; END IF;
 c.gold:=c.gold-cost; key:=kind||':'||base;
 c.gems:=jsonb_set(c.gems,ARRAY[key],to_jsonb(coalesce((c.gems->>key)::int,0)+1));
 result:=jsonb_build_object('arcane',jsonb_build_object('kind',kind,'level',base,'did','buy'));
ELSIF p_action='gemfuse' THEN
 IF lvl>9998 THEN RAISE EXCEPTION 'Unknown gem.'; END IF;
 key:=kind||':'||lvl; have:=coalesce((c.gems->>key)::int,0);
 IF have<3 THEN RAISE EXCEPTION 'Fusing needs three gems of the same kind and level.'; END IF;
 cost:=floor(public.dawn_gold_scale(c.level)*120*lvl)::int;
 IF c.gold<cost THEN RAISE EXCEPTION 'Not enough Gold.'; END IF;
 c.gold:=c.gold-cost;
 IF have=3 THEN c.gems:=c.gems-key; ELSE c.gems:=jsonb_set(c.gems,ARRAY[key],to_jsonb(have-3)); END IF;
 key:=kind||':'||(lvl+1);
 c.gems:=jsonb_set(c.gems,ARRAY[key],to_jsonb(coalesce((c.gems->>key)::int,0)+1));
 result:=jsonb_build_object('arcane',jsonb_build_object('kind',kind,'level',lvl+1,'did','fuse'));
ELSIF p_action IN ('gemsocket','gemunsocket') THEN
 slot:=p_payload->>'slot';
 IF slot IS NULL OR slot NOT IN ('Head','Chest','Gloves','Boots','Main Hand','Off-Hand / Relic','Amulet','Ring','Talisman','Cloak') THEN RAISE EXCEPTION 'Unknown socket.'; END IF;
 old:=c.gem_sockets->slot;
 IF p_action='gemsocket' THEN
  key:=kind||':'||lvl; have:=coalesce((c.gems->>key)::int,0);
  IF have<1 THEN RAISE EXCEPTION 'You do not hold that gem.'; END IF;
  IF have=1 THEN c.gems:=c.gems-key; ELSE c.gems:=jsonb_set(c.gems,ARRAY[key],to_jsonb(have-1)); END IF;
 ELSIF old IS NULL THEN RAISE EXCEPTION 'That socket is empty.';
 END IF;
 IF old IS NOT NULL THEN
  delta:=2+3*(old->>'level')::int;
  FOREACH s IN ARRAY public.dawn_gem_stats(old->>'kind') LOOP
   c.attributes:=jsonb_set(c.attributes,ARRAY[s],to_jsonb(coalesce((c.attributes->>s)::int,10)-delta));
  END LOOP;
  key:=(old->>'kind')||':'||(old->>'level');
  c.gems:=jsonb_set(c.gems,ARRAY[key],to_jsonb(coalesce((c.gems->>key)::int,0)+1));
  c.gem_sockets:=c.gem_sockets-slot;
 END IF;
 IF p_action='gemsocket' THEN
  delta:=2+3*lvl;
  FOREACH s IN ARRAY public.dawn_gem_stats(kind) LOOP
   c.attributes:=jsonb_set(c.attributes,ARRAY[s],to_jsonb(coalesce((c.attributes->>s)::int,10)+delta));
  END LOOP;
  c.gem_sockets:=jsonb_set(c.gem_sockets,ARRAY[slot],jsonb_build_object('kind',kind,'level',lvl));
 END IF;
 result:=jsonb_build_object('arcane',jsonb_build_object('did',p_action));
ELSIF p_action='rite' THEN
 IF c.rite_date=today THEN RAISE EXCEPTION 'The altar is sated until tomorrow.'; END IF;
 kind:=p_payload->>'rite';
 IF kind IS NULL OR kind NOT IN ('greed','lore','vigor') THEN RAISE EXCEPTION 'Unknown rite.'; END IF;
 streak:=CASE WHEN c.rite_date=today-1 THEN c.rite_streak+1 ELSE 1 END;
 mult:=1+0.05*(least(streak,30)-1);
 IF kind='greed' THEN
  gain:=floor(public.dawn_gold_scale(c.level)*120*mult)::int; c.gold:=c.gold+gain;
 ELSIF kind='lore' THEN
  gain:=floor(c.level*25*mult)::int; c.xp:=c.xp+gain;
  WHILE c.xp>=floor(40*power(c.level,1.4)) LOOP c.xp:=c.xp-floor(40*power(c.level,1.4))::int; c.level:=c.level+1; c.attribute_points:=c.attribute_points+5; END LOOP;
 ELSE
  gain:=25; c.blood_energy:=least(100,c.blood_energy+25);
 END IF;
 c.rite_date:=today; c.rite_streak:=streak; c.rite_total:=c.rite_total+1;
 IF c.rite_total%7=0 THEN
  favor:=true; c.bloodstones:=c.bloodstones+2;
  FOREACH s IN ARRAY ARRAY['str','agi','mag','vit','lck','wis','pre','spd','arm','res','pen','lee'] LOOP
   c.attributes:=jsonb_set(c.attributes,ARRAY[s],to_jsonb(coalesce((c.attributes->>s)::int,10)+1));
  END LOOP;
 END IF;
 result:=jsonb_build_object('arcane',jsonb_build_object('did','rite','rite',kind,'amount',gain,'streak',streak,'favor',favor));
ELSE RAISE EXCEPTION 'Unknown action.';
END IF;
UPDATE public.characters SET gold=c.gold,xp=c.xp,level=c.level,attribute_points=c.attribute_points,bloodstones=c.bloodstones,blood_energy=c.blood_energy,attributes=c.attributes,gems=c.gems,gem_sockets=c.gem_sockets,gem_day=c.gem_day,gem_digs=c.gem_digs,rite_date=c.rite_date,rite_streak=c.rite_streak,rite_total=c.rite_total WHERE id=c.id;
IF c.gold<>beforegold OR c.bloodstones<>beforestones THEN INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,p_action,c.gold-beforegold,c.bloodstones-beforestones); END IF;
RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'result',result);
END $function$;

REVOKE ALL ON FUNCTION public.dawn_arcane(text,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.dawn_arcane(text,jsonb) TO authenticated;