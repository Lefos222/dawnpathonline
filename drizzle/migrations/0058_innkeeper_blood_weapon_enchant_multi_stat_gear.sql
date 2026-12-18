CREATE OR REPLACE FUNCTION public.dawn_item_stats(p_item jsonb) RETURNS jsonb LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $f$
 SELECT CASE WHEN jsonb_typeof(p_item->'stats')='object' AND p_item->'stats'<>'{}'::jsonb THEN p_item->'stats'
  ELSE jsonb_build_object(coalesce(p_item->>'stat','str'),coalesce((p_item->>'bonus')::integer,0)) END $f$;

CREATE OR REPLACE FUNCTION public.dawn_apply_item(p_attributes jsonb, p_item jsonb, p_sign integer) RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path TO 'public' AS $f$
DECLARE k text; v text; r jsonb:=p_attributes;
BEGIN
 FOR k,v IN SELECT * FROM jsonb_each_text(public.dawn_item_stats(p_item)) LOOP
  r:=jsonb_set(r,ARRAY[k],to_jsonb(coalesce((r->>k)::integer,10)+p_sign*v::integer));
 END LOOP;
 RETURN r;
END $f$;

CREATE OR REPLACE FUNCTION public.dawn_forge_item(p_item jsonb) RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path TO 'public' AS $f$
DECLARE b integer:=coalesce((p_item->>'bonus')::integer,1); half integer; s jsonb; e text;
BEGIN
 half:=greatest(1,b/2);
 s:=jsonb_build_object(coalesce(p_item->>'stat','str'),b);
 IF p_item->>'secondary' IS NOT NULL AND NOT s ? (p_item->>'secondary') THEN s:=s||jsonb_build_object(p_item->>'secondary',half); END IF;
 IF jsonb_typeof(p_item->'extra')='array' THEN
  FOR e IN SELECT jsonb_array_elements_text(p_item->'extra') LOOP
   IF NOT s ? e THEN s:=s||jsonb_build_object(e,half); END IF;
  END LOOP;
 END IF;
 RETURN p_item||jsonb_build_object('stats',s);
END $f$;

DO $do$
DECLARE d text; n text;
BEGIN
 d:=pg_get_functiondef('public.dawn_battle()'::regprocedure);
 IF position($s$'equipped',false,'sell',c.level*15);$s$ in d)=0 THEN RAISE EXCEPTION 'dawn_battle drop not found'; END IF;
 EXECUTE replace(d,$s$'equipped',false,'sell',c.level*15);$s$,$s$'equipped',false,'sell',c.level*15); item:=public.dawn_forge_item(item);$s$);

 d:=pg_get_functiondef('public.dawn_foe(text,jsonb)'::regprocedure);
 IF position($s$'equipped',false,'sell',c.level*15);$s$ in d)=0 THEN RAISE EXCEPTION 'dawn_foe drop not found'; END IF;
 EXECUTE replace(d,$s$'equipped',false,'sell',c.level*15);$s$,$s$'equipped',false,'sell',c.level*15); item:=public.dawn_forge_item(item);$s$);

 d:=pg_get_functiondef('public.dawn_loadout(text,jsonb)'::regprocedure);
 IF position($s$'equipped',false,'sell',floor(cost*0.25));$s$ in d)=0
  OR position($s$stat:=coalesce(item->>'stat','str');c.attributes:=jsonb_set(c.attributes,ARRAY[stat],to_jsonb((c.attributes->>stat)::integer-(item->>'bonus')::integer));$s$ in d)=0
  OR position($s$stat:=coalesce(olditem->>'stat','str');c.attributes:=jsonb_set(c.attributes,ARRAY[stat],to_jsonb((c.attributes->>stat)::integer-(olditem->>'bonus')::integer));$s$ in d)=0
  OR position($s$stat:=coalesce(item->>'stat','str');c.attributes:=jsonb_set(c.attributes,ARRAY[stat],to_jsonb((c.attributes->>stat)::integer+(item->>'bonus')::integer));$s$ in d)=0
 THEN RAISE EXCEPTION 'dawn_loadout statements not found'; END IF;
 d:=replace(d,$s$'equipped',false,'sell',floor(cost*0.25));$s$,$s$'equipped',false,'sell',floor(cost*0.25)); item:=public.dawn_forge_item(item);$s$);
 d:=replace(d,$s$stat:=coalesce(item->>'stat','str');c.attributes:=jsonb_set(c.attributes,ARRAY[stat],to_jsonb((c.attributes->>stat)::integer-(item->>'bonus')::integer));$s$,$s$c.attributes:=public.dawn_apply_item(c.attributes,item,-1);$s$);
 d:=replace(d,$s$stat:=coalesce(olditem->>'stat','str');c.attributes:=jsonb_set(c.attributes,ARRAY[stat],to_jsonb((c.attributes->>stat)::integer-(olditem->>'bonus')::integer));$s$,$s$c.attributes:=public.dawn_apply_item(c.attributes,olditem,-1);$s$);
 d:=replace(d,$s$stat:=coalesce(item->>'stat','str');c.attributes:=jsonb_set(c.attributes,ARRAY[stat],to_jsonb((c.attributes->>stat)::integer+(item->>'bonus')::integer));$s$,$s$c.attributes:=public.dawn_apply_item(c.attributes,item,1);$s$);
 EXECUTE d;

 d:=pg_get_functiondef('public.dawn_game(text,jsonb)'::regprocedure);
 n:=regexp_replace(d,'IF c\.refill_count<2 THEN.*?c\.blood_energy\+20\);\s*END IF;',$r$IF c.refill_count>=10 THEN RAISE EXCEPTION 'The Innkeeper has poured your ten cups for today.'; END IF;
  IF c.blood_energy>=100 THEN RAISE EXCEPTION 'Blood Energy is already full.'; END IF;
  IF c.bloodstones<1 THEN RAISE EXCEPTION 'A cup of Blood costs 1 Red Petal.'; END IF;
  c.bloodstones:=c.bloodstones-1; c.blood_energy:=least(100,c.blood_energy+25); c.refill_count:=c.refill_count+1;$r$);
 IF n=d THEN RAISE EXCEPTION 'dawn_game refill not found'; END IF;
 EXECUTE n;
END $do$;

CREATE OR REPLACE FUNCTION public.dawn_arcane(p_action text, p_payload jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE c public.characters; today date:=(now() AT TIME ZONE 'utc')::date; kind text; lvl int; base int; key text; have int; cost int; slot text; old jsonb; s text; v text; delta int; n int; pw int; item jsonb; st jsonb; beforegold int; beforestones int; result jsonb:='{}'::jsonb;
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to enter the world.'; END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Create a character first.'; END IF;
beforegold:=c.gold; beforestones:=c.bloodstones;
IF c.gem_day IS DISTINCT FROM today THEN c.gem_day:=today; c.gem_digs:=0; END IF;
base:=1+greatest(0,c.level-50)/20;
IF p_action='rite' THEN RAISE EXCEPTION 'The Dark Altar has been torn down.'; END IF;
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
 IF slot IS NULL OR slot NOT IN ('Head','Chest','Gloves','Boots','Main Hand','Main Hand II','Off-Hand / Relic','Amulet','Ring','Talisman','Cloak') THEN RAISE EXCEPTION 'Unknown socket.'; END IF;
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
ELSIF p_action='enchant' THEN
 item:=c.equipment->'Main Hand';
 IF item IS NULL THEN RAISE EXCEPTION 'Wear a weapon to enchant it.'; END IF;
 n:=coalesce((item->>'enchant')::int,0);
 st:=public.dawn_item_stats(item);
 SELECT coalesce(sum(value::int),0) INTO pw FROM jsonb_each_text(st);
 cost:=pw*15*(n+1);
 IF c.gold<cost THEN RAISE EXCEPTION 'Not enough Gold.'; END IF;
 c.gold:=c.gold-cost;
 c.attributes:=public.dawn_apply_item(c.attributes,item,-1);
 FOR s,v IN SELECT * FROM jsonb_each_text(public.dawn_item_stats(item)) LOOP
  st:=jsonb_set(st,ARRAY[s],to_jsonb(v::int+greatest(1,v::int/20)));
 END LOOP;
 item:=item||jsonb_build_object('stats',st,'enchant',n+1,'bonus',coalesce((st->>coalesce(item->>'stat','str'))::int,(item->>'bonus')::int));
 c.attributes:=public.dawn_apply_item(c.attributes,item,1);
 c.equipment:=jsonb_set(c.equipment,ARRAY['Main Hand'],item);
 result:=jsonb_build_object('arcane',jsonb_build_object('did','enchant','level',n+1));
ELSE RAISE EXCEPTION 'Unknown action.';
END IF;
UPDATE public.characters SET gold=c.gold,bloodstones=c.bloodstones,attributes=c.attributes,equipment=c.equipment,gems=c.gems,gem_sockets=c.gem_sockets,gem_day=c.gem_day,gem_digs=c.gem_digs WHERE id=c.id;
IF c.gold<>beforegold OR c.bloodstones<>beforestones THEN INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,p_action,c.gold-beforegold,c.bloodstones-beforestones); END IF;
RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'result',result);
END $function$;

COMMENT ON COLUMN public.characters.rite_date IS 'DEPRECATED: the Dark Altar was removed';
COMMENT ON COLUMN public.characters.rite_streak IS 'DEPRECATED: the Dark Altar was removed';
COMMENT ON COLUMN public.characters.rite_total IS 'DEPRECATED: the Dark Altar was removed';