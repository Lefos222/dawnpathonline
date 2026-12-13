CREATE OR REPLACE FUNCTION public.dawn_shop_petals(p_catalog integer, p_seed bigint, p_tier integer)
 RETURNS integer
 LANGUAGE sql IMMUTABLE SET search_path TO 'public'
AS $f$ SELECT CASE WHEN p_tier<1 THEN 0 WHEN x.h%100 < (ARRAY[25,50,75])[1+(((p_seed%100003)*7919+13)%3)::int] THEN (1+(x.h/100)%11)::int ELSE 0 END
 FROM (SELECT ((p_seed%100003)*7919+p_catalog::bigint*104729+12345)%1000003 AS h) x $f$;
REVOKE ALL ON FUNCTION public.dawn_shop_petals(integer,bigint,integer) FROM PUBLIC, anon, authenticated;

DO $mig$
DECLARE def text; a text; b text;
BEGIN
 SELECT pg_get_functiondef(p.oid) INTO def FROM pg_proc p WHERE p.proname='dawn_loadout' AND p.pronamespace='public'::regnamespace;
 a:=$a$rarity:=(ARRAY['Common','Uncommon','Rare','Epic'])[(item->>'tier')::integer+1];
item:=item||jsonb_build_object('id',gen_random_uuid(),'rarity',rarity,'level',c.level,'bonus',c.level+1+(item->>'tier')::integer*2,'equipped',false,'sell',floor(cost*0.25));
c.inventory:=c.inventory||jsonb_build_array(item);c.gold:=c.gold-cost;c.shop_sold:=c.shop_sold||jsonb_build_array(idx);$a$;
 IF (length(def)-length(replace(def,a,'')))/length(a)<>1 THEN RAISE EXCEPTION 'purchase text not found once'; END IF;
 b:=$b$IF c.bloodstones<public.dawn_shop_petals(idx,floor(extract(epoch FROM now())/1800)::bigint+c.shop_reroll,coalesce((item->>'tier')::integer,0)) THEN RAISE EXCEPTION 'Not enough Petals.'; END IF;
c.bloodstones:=c.bloodstones-public.dawn_shop_petals(idx,floor(extract(epoch FROM now())/1800)::bigint+c.shop_reroll,coalesce((item->>'tier')::integer,0));
$b$;
 def:=replace(def,a,b||a);
 EXECUTE def;
END $mig$;
