-- Some pieces of gear now grant a second stat as well as their main one.
-- Mirrors catalogSecondary(), secondaryGearBonus() and itemStats() in
-- src/lib/game-rules.ts, so the shop preview and the awarded item always agree.

CREATE OR REPLACE FUNCTION public.dawn_item_stats(p_item jsonb) RETURNS jsonb
LANGUAGE sql IMMUTABLE SET search_path=public AS $$
  SELECT CASE
    WHEN jsonb_typeof(p_item->'stats')='object' AND p_item->'stats'<>'{}'::jsonb THEN p_item->'stats'
    ELSE jsonb_build_object(coalesce(p_item->>'stat','str'),coalesce((p_item->>'bonus')::integer,0))
  END
$$;
REVOKE ALL ON FUNCTION public.dawn_item_stats(jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.dawn_item_stats(jsonb) TO authenticated;

DO $patch$
DECLARE f text; old text; replacement text;
BEGIN

-- 1. Shop purchases write both stats onto the item.
f:=pg_get_functiondef('public.dawn_loadout(text,jsonb)'::regprocedure);
old:='rarity text; name text; artkey text; BEGIN';
IF position(old IN f)=0 THEN RAISE EXCEPTION 'Loadout declare anchor missing'; END IF;
f:=replace(f,old,'rarity text; name text; artkey text; bonus integer; BEGIN');
old:='item:=item||jsonb_build_object(''id'',gen_random_uuid(),''rarity'',rarity,''level'',c.level,''bonus'',c.level+1+(item->>''tier'')::integer*2,''equipped'',false,''sell'',floor(cost*0.25));';
IF position(old IN f)=0 THEN RAISE EXCEPTION 'Shop item anchor missing'; END IF;
replacement:='bonus:=c.level+1+(item->>''tier'')::integer*2;item:=item||jsonb_build_object(''id'',gen_random_uuid(),''rarity'',rarity,''level'',c.level,''bonus'',bonus,''equipped'',false,''sell'',floor(cost*0.25),''stats'',jsonb_build_object(item->>''stat'',bonus)||CASE WHEN item->>''secondary'' IS NOT NULL THEN jsonb_build_object(item->>''secondary'',greatest(1,bonus/2)) ELSE ''{}''::jsonb END);';
f:=replace(f,old,replacement);

-- 2. Equipping and unequipping moves every stat the piece grants.
old:='stat:=coalesce(item->>''stat'',''str'');c.attributes:=jsonb_set(c.attributes,ARRAY[stat],to_jsonb((c.attributes->>stat)::integer-(item->>''bonus'')::integer));c.inventory:=c.inventory||jsonb_build_array(jsonb_set(item,''{equipped}'',''false''));c.equipment:=c.equipment-target;';
IF position(old IN f)=0 THEN RAISE EXCEPTION 'Unequip branch anchor missing'; END IF;
replacement:='FOR stat,bonus IN SELECT key,(value)::integer FROM jsonb_each(public.dawn_item_stats(item)) LOOP c.attributes:=jsonb_set(c.attributes,ARRAY[stat],to_jsonb(coalesce((c.attributes->>stat)::integer,0)-bonus)); END LOOP;c.inventory:=c.inventory||jsonb_build_array(jsonb_set(item,''{equipped}'',''false''));c.equipment:=c.equipment-target;';
f:=replace(f,old,replacement);
old:='stat:=coalesce(olditem->>''stat'',''str'');c.attributes:=jsonb_set(c.attributes,ARRAY[stat],to_jsonb((c.attributes->>stat)::integer-(olditem->>''bonus'')::integer));c.inventory:=c.inventory||jsonb_build_array(jsonb_set(olditem,''{equipped}'',''false''));';
IF position(old IN f)=0 THEN RAISE EXCEPTION 'Swap unequip anchor missing'; END IF;
replacement:='FOR stat,bonus IN SELECT key,(value)::integer FROM jsonb_each(public.dawn_item_stats(olditem)) LOOP c.attributes:=jsonb_set(c.attributes,ARRAY[stat],to_jsonb(coalesce((c.attributes->>stat)::integer,0)-bonus)); END LOOP;c.inventory:=c.inventory||jsonb_build_array(jsonb_set(olditem,''{equipped}'',''false''));';
f:=replace(f,old,replacement);
old:='stat:=coalesce(item->>''stat'',''str'');c.attributes:=jsonb_set(c.attributes,ARRAY[stat],to_jsonb((c.attributes->>stat)::integer+(item->>''bonus'')::integer));c.equipment:=jsonb_set(c.equipment,ARRAY[target],jsonb_set(item,''{equipped}'',''true''));';
IF position(old IN f)=0 THEN RAISE EXCEPTION 'Equip branch anchor missing'; END IF;
replacement:='FOR stat,bonus IN SELECT key,(value)::integer FROM jsonb_each(public.dawn_item_stats(item)) LOOP c.attributes:=jsonb_set(c.attributes,ARRAY[stat],to_jsonb(coalesce((c.attributes->>stat)::integer,0)+bonus)); END LOOP;c.equipment:=jsonb_set(c.equipment,ARRAY[target],jsonb_set(item,''{equipped}'',''true''));';
f:=replace(f,old,replacement);
EXECUTE f;

-- 3. Victory drops write both stats onto the item.
f:=pg_get_functiondef('public.dawn_battle()'::regprocedure);
old:='classidx integer;idx integer;roll numeric; BEGIN';
IF position(old IN f)=0 THEN RAISE EXCEPTION 'Battle declare anchor missing'; END IF;
f:=replace(f,old,'classidx integer;idx integer;roll numeric;bonus integer; BEGIN');
old:='item:=item||jsonb_build_object(''id'',gen_random_uuid(),''rarity'',(ARRAY[''Common'',''Uncommon'',''Rare'',''Epic''])[tier+1],''level'',c.level,''bonus'',c.level+1+tier*2,''equipped'',false,''sell'',c.level*15);';
IF position(old IN f)=0 THEN RAISE EXCEPTION 'Drop item anchor missing'; END IF;
replacement:='bonus:=c.level+1+tier*2;item:=item||jsonb_build_object(''id'',gen_random_uuid(),''rarity'',(ARRAY[''Common'',''Uncommon'',''Rare'',''Epic''])[tier+1],''level'',c.level,''bonus'',bonus,''equipped'',false,''sell'',c.level*15,''stats'',jsonb_build_object(item->>''stat'',bonus)||CASE WHEN item->>''secondary'' IS NOT NULL THEN jsonb_build_object(item->>''secondary'',greatest(1,bonus/2)) ELSE ''{}''::jsonb END);';
f:=replace(f,old,replacement);

-- 4. Tag the catalog: every third piece carries a second stat chosen by its slot.
--    Runs last so a missing anchor above leaves the catalog untouched.
UPDATE public.gear_catalog SET definition = (definition - 'secondary') || jsonb_build_object('secondary',
  CASE
    WHEN (CASE definition->>'slot'
            WHEN 'Main Hand' THEN 'pen' WHEN 'Head' THEN 'res' WHEN 'Chest' THEN 'arm'
            WHEN 'Gloves' THEN 'pre' WHEN 'Boots' THEN 'spd' WHEN 'Off-Hand / Relic' THEN 'res'
            WHEN 'Amulet' THEN 'vit' WHEN 'Ring' THEN 'lck' WHEN 'Talisman' THEN 'wis'
            WHEN 'Cloak' THEN 'arm' ELSE 'vit' END) IS DISTINCT FROM definition->>'stat'
      THEN (CASE definition->>'slot'
            WHEN 'Main Hand' THEN 'pen' WHEN 'Head' THEN 'res' WHEN 'Chest' THEN 'arm'
            WHEN 'Gloves' THEN 'pre' WHEN 'Boots' THEN 'spd' WHEN 'Off-Hand / Relic' THEN 'res'
            WHEN 'Amulet' THEN 'vit' WHEN 'Ring' THEN 'lck' WHEN 'Talisman' THEN 'wis'
            WHEN 'Cloak' THEN 'arm' ELSE 'vit' END)
    WHEN definition->>'stat'='vit' THEN 'arm'
    ELSE 'vit'
  END)
WHERE catalog_id % 3 = 0;
UPDATE public.gear_catalog SET definition = definition - 'secondary' WHERE catalog_id % 3 <> 0 AND definition ? 'secondary';

EXECUTE f;

END $patch$;
