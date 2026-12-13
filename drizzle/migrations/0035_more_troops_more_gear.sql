CREATE OR REPLACE FUNCTION public.dawn_soldiers()
 RETURNS TABLE(unit text, attack numeric, plunder numeric, gold integer, res text)
 LANGUAGE sql IMMUTABLE SET search_path TO 'public'
AS $f$ VALUES ('vampire',0.02,0.00,60,'stone'),('werewolf',0.01,0.03,40,'wood'),('ghoul',0.00,0.05,30,'wood'),('banshee',0.03,0.02,90,'wood'),('gargoyle',0.04,0.00,110,'stone'),('knight',0.06,0.01,160,'stone') $f$;
REVOKE ALL ON FUNCTION public.dawn_soldiers() FROM PUBLIC, anon, authenticated;

DO $mig$
DECLARE def text; pair text[]; pairs text[][];
BEGIN
 def:=pg_get_functiondef('public.dawn_castle(text,jsonb)'::regprocedure);
 pairs:=ARRAY[
  ARRAY[$a$kind NOT IN ('vampire','werewolf') THEN RAISE EXCEPTION 'Choose vampires or werewolves.'$a$, $a$NOT EXISTS (SELECT 1 FROM public.dawn_soldiers() s WHERE s.unit=kind) THEN RAISE EXCEPTION 'Choose a kind of soldier.'$a$],
  ARRAY[$a$vamp+wolf+n>$a$, $a$COALESCE((SELECT sum(value::int) FROM jsonb_each_text(COALESCE(k.army,'{}'::jsonb))),0)+n>$a$],
  ARRAY[$a$(CASE kind WHEN 'vampire' THEN 60 ELSE 40 END)$a$, $a$(SELECT s.gold FROM public.dawn_soldiers() s WHERE s.unit=kind)$a$],
  ARRAY[$a$IF kind='vampire' THEN$a$, $a$IF (SELECT s.res FROM public.dawn_soldiers() s WHERE s.unit=kind)='stone' THEN$a$],
  ARRAY[$a$k.army:=jsonb_build_object('vampire',vamp,'werewolf',wolf);$a$, $a$k.army:=jsonb_set(COALESCE(k.army,'{}'::jsonb),ARRAY[kind],to_jsonb(COALESCE((k.army->>kind)::int,0)+n));$a$]];
 FOREACH pair SLICE 1 IN ARRAY pairs LOOP
  IF position(pair[1] in def)=0 THEN RAISE EXCEPTION 'castle text not found: %', pair[1]; END IF;
  def:=replace(def,pair[1],pair[2]);
 END LOOP;
 EXECUTE def;

 def:=pg_get_functiondef('public.dawn_raid(text,jsonb)'::regprocedure);
 pairs:=ARRAY[
  ARRAY[$a$outcome jsonb:=NULL;$a$, $a$outcome jsonb:=NULL; ab numeric:=0; pb numeric:=0; sent jsonb:='{}'::jsonb; kept jsonb:='{}'::jsonb; nsent int:=0; nfall int:=0; rec record;$a$],
  ARRAY[$a$IF vamp+wolf<1 THEN RAISE EXCEPTION 'A raid needs soldiers. Recruit vampires or werewolves in your Barracks and send at least one.'; END IF;$a$,
        $a$FOR rec IN SELECT * FROM public.dawn_soldiers() LOOP
    tv:=COALESCE((k.army->>rec.unit)::int,0);
    BEGIN tw:=least(tv,greatest(0,COALESCE((p_payload->>rec.unit)::numeric::int,tv))); EXCEPTION WHEN others THEN RAISE EXCEPTION 'Choose the soldiers to send.'; END;
    sent:=jsonb_set(sent,ARRAY[rec.unit],to_jsonb(tw)); nsent:=nsent+tw; ab:=ab+rec.attack*tw; pb:=pb+rec.plunder*tw;
   END LOOP;
   IF nsent<1 THEN RAISE EXCEPTION 'A raid needs soldiers. Recruit some in your Barracks and send at least one.'; END IF;$a$],
  ARRAY[$a$(1+0.02*vamp+0.01*wolf)$a$, $a$(1+ab)$a$],
  ARRAY[$a$0.03*wolf$a$, $a$pb$a$],
  ARRAY[$a$0.01*(COALESCE((dk.army->>'vampire')::int,0)+COALESCE((dk.army->>'werewolf')::int,0))$a$, $a$0.01*COALESCE((SELECT sum(value::int) FROM jsonb_each_text(COALESCE(dk.army,'{}'::jsonb))),0)$a$],
  ARRAY[$a$0.01*(COALESCE((ck.army->>'vampire')::int,0)+COALESCE((ck.army->>'werewolf')::int,0))$a$, $a$0.01*COALESCE((SELECT sum(value::int) FROM jsonb_each_text(COALESCE(ck.army,'{}'::jsonb))),0)$a$],
  ARRAY[$a$lv:=(CASE WHEN won THEN floor(vamp*0.25) ELSE ceil(vamp*0.5) END)::int; lf:=(CASE WHEN won THEN floor(wolf*0.25) ELSE ceil(wolf*0.5) END)::int;$a$,
        $a$kept:=COALESCE(k.army,'{}'::jsonb); nfall:=0;
   FOR rec IN SELECT * FROM public.dawn_soldiers() LOOP
    tw:=COALESCE((sent->>rec.unit)::int,0);
    lv:=(CASE WHEN won THEN floor(tw*0.25) ELSE ceil(tw*0.5) END)::int;
    nfall:=nfall+lv;
    kept:=jsonb_set(kept,ARRAY[rec.unit],to_jsonb(COALESCE((k.army->>rec.unit)::int,0)-lv));
   END LOOP;$a$],
  ARRAY[$a$SET army=jsonb_build_object('vampire',tv-lv,'werewolf',tw-lf)$a$, $a$SET army=kept$a$],
  ARRAY[$a$'fallen',lv+lf,'sent',vamp+wolf$a$, $a$'fallen',nfall,'sent',nsent$a$],
  ARRAY[$a$vamp:=COALESCE((k.army->>'vampire')::int,0); wolf:=COALESCE((k.army->>'werewolf')::int,0);
-- The part$a$, $a$SELECT COALESCE(sum(s.attack*COALESCE((k.army->>s.unit)::int,0)),0), COALESCE(sum(s.plunder*COALESCE((k.army->>s.unit)::int,0)),0) INTO ab, pb FROM public.dawn_soldiers() s;
-- The part$a$]];
 FOREACH pair SLICE 1 IN ARRAY pairs LOOP
  IF position(pair[1] in def)=0 THEN RAISE EXCEPTION 'raid text not found: %', pair[1]; END IF;
  def:=replace(def,pair[1],pair[2]);
 END LOOP;
 IF position('wolf)' in def)>0 AND position('0.01*wolf' in def)>0 THEN RAISE EXCEPTION 'old troop maths left behind'; END IF;
 EXECUTE def;
END $mig$;

INSERT INTO public.gear_catalog(catalog_id,definition) VALUES
(332,'{"art": "eclipse-0", "name": "Hellforged Zweihander", "shop": "The Armory", "slot": "Main Hand", "stat": "str", "tier": 2, "class": "Bloodwarrior", "requiredLevel": 12}'::jsonb),
(333,'{"art": "eclipse-1", "name": "Crimson Lance of the Order", "shop": "The Armory", "slot": "Main Hand", "stat": "pen", "tier": 1, "class": "Bloodwarrior", "requiredLevel": 5, "secondary": "vit"}'::jsonb),
(334,'{"art": "eclipse-2", "name": "Moonlit Twin Sabres", "shop": "The Armory", "slot": "Main Hand", "stat": "agi", "tier": 1, "class": "Shadow Assassin", "requiredLevel": 5}'::jsonb),
(335,'{"art": "eclipse-3", "name": "Throwing Stars of Dusk", "shop": "The Armory", "slot": "Main Hand", "stat": "pre", "tier": 0, "class": "Shadow Assassin", "requiredLevel": 1}'::jsonb),
(336,'{"art": "eclipse-4", "name": "Grimoire-Staff of Whispers", "shop": "The Alchemist", "slot": "Main Hand", "stat": "mag", "tier": 3, "class": "Necromancer", "requiredLevel": 25, "secondary": "pen"}'::jsonb),
(337,'{"art": "eclipse-5", "name": "Spinebone Scythe", "shop": "The Alchemist", "slot": "Main Hand", "stat": "wis", "tier": 1, "class": "Necromancer", "requiredLevel": 5}'::jsonb),
(338,'{"art": "eclipse-6", "name": "Blightspore Mace", "shop": "The Armory", "slot": "Main Hand", "stat": "str", "tier": 1, "class": "Plague Bringer", "requiredLevel": 5}'::jsonb),
(339,'{"art": "eclipse-7", "name": "Plague Rat Flail", "shop": "The Alchemist", "slot": "Main Hand", "stat": "wis", "tier": 0, "class": "Plague Bringer", "requiredLevel": 1, "secondary": "pen"}'::jsonb),
(340,'{"art": "eclipse-8", "name": "Vampire Lord’s Crown", "shop": "The Armory", "slot": "Head", "stat": "lee", "tier": 3, "class": "Bloodwarrior", "requiredLevel": 25}'::jsonb),
(341,'{"art": "eclipse-9", "name": "Shadowveil Cowl", "shop": "The Armory", "slot": "Head", "stat": "spd", "tier": 1, "class": "Shadow Assassin", "requiredLevel": 5}'::jsonb),
(342,'{"art": "eclipse-10", "name": "Deathshroud Vestments", "shop": "The Armory", "slot": "Chest", "stat": "mag", "tier": 2, "class": "Necromancer", "requiredLevel": 12, "secondary": "arm"}'::jsonb),
(343,'{"art": "eclipse-11", "name": "Carapace of the Hive", "shop": "The Armory", "slot": "Chest", "stat": "res", "tier": 2, "class": "Plague Bringer", "requiredLevel": 12}'::jsonb),
(344,'{"art": "eclipse-12", "name": "Bloodthorn Bracers", "shop": "The Armory", "slot": "Gloves", "stat": "pen", "tier": 0, "class": "Bloodwarrior", "requiredLevel": 1}'::jsonb),
(345,'{"art": "eclipse-13", "name": "Wraithstep Greaves", "shop": "The Armory", "slot": "Boots", "stat": "agi", "tier": 3, "class": "Shadow Assassin", "requiredLevel": 25, "secondary": "spd"}'::jsonb),
(346,'{"art": "eclipse-14", "name": "Signet of the Crimson Court", "shop": "The Alchemist", "slot": "Ring", "stat": "lck", "tier": 1, "class": "Necromancer", "requiredLevel": 5}'::jsonb),
(347,'{"art": "eclipse-15", "name": "Heart of the Plague Mother", "shop": "The Alchemist", "slot": "Amulet", "stat": "vit", "tier": 3, "class": "Plague Bringer", "requiredLevel": 25}'::jsonb)
ON CONFLICT (catalog_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.dawn_shop_available(p_catalog integer, p_epoch bigint)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$ SELECT p_catalog BETWEEN 0 AND 347 AND mod(p_catalog%10+p_epoch,2)=0 $function$;
