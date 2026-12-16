ALTER TABLE public.characters DROP CONSTRAINT characters_class_check;
ALTER TABLE public.characters ADD CONSTRAINT characters_class_check CHECK (class = ANY (ARRAY['Bloodwarrior'::text,'Necromancer'::text,'Plague Bringer'::text,'Shadow Assassin'::text,'MageKnight'::text]));

CREATE TABLE public.season_titans(
 season integer PRIMARY KEY,
 character_id uuid,
 name text NOT NULL,
 class text NOT NULL,
 gender text NOT NULL,
 level integer NOT NULL,
 honor integer NOT NULL,
 starts_on date NOT NULL,
 ends_on date NOT NULL,
 crowned_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.season_titans TO authenticated;
GRANT ALL ON public.season_titans TO service_role;
ALTER TABLE public.season_titans ENABLE ROW LEVEL SECURITY;
CREATE POLICY season_titans_read ON public.season_titans FOR SELECT TO authenticated USING (season >= 1);

CREATE OR REPLACE FUNCTION public.dawn_season_number(p_at timestamptz DEFAULT now()) RETURNS integer LANGUAGE sql STABLE SET search_path TO 'public' AS $fn$
 SELECT (extract(year FROM p_at AT TIME ZONE 'UTC')::integer-2026)*3+(extract(month FROM p_at AT TIME ZONE 'UTC')::integer-1)/4-1
$fn$;
CREATE OR REPLACE FUNCTION public.dawn_season_start(p_season integer) RETURNS date LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $fn$
 SELECT make_date(2026+(p_season+1)/3,((p_season+1)%3)*4+1,1)
$fn$;
CREATE OR REPLACE FUNCTION public.dawn_season_settle() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $fn$
DECLARE prev integer:=public.dawn_season_number(now())-1; w public.characters;
BEGIN
 IF prev<1 OR EXISTS(SELECT 1 FROM public.season_titans WHERE season=prev) THEN RETURN; END IF;
 SELECT * INTO w FROM public.characters ch ORDER BY ch.honor DESC,ch.level DESC,ch.completed_missions DESC,ch.name LIMIT 1;
 IF NOT FOUND THEN RETURN; END IF;
 INSERT INTO public.season_titans(season,character_id,name,class,gender,level,honor,starts_on,ends_on)
 VALUES(prev,w.id,w.name,w.class,w.gender,w.level,w.honor,public.dawn_season_start(prev),public.dawn_season_start(prev+1))
 ON CONFLICT (season) DO NOTHING;
END $fn$;
REVOKE EXECUTE ON FUNCTION public.dawn_season_settle() FROM PUBLIC, anon, authenticated;

INSERT INTO public.gear_catalog(catalog_id,definition) VALUES
(348,'{"art": "rune-0", "name": "Runeforged Spellblade", "shop": "The Armory", "slot": "Main Hand", "stat": "str", "tier": 2, "class": "MageKnight", "requiredLevel": 12, "secondary": "pen"}'::jsonb),
(349,'{"art": "rune-1", "name": "Arcane Bastion Shield", "shop": "The Armory", "slot": "Off-Hand / Relic", "stat": "arm", "tier": 1, "class": "MageKnight", "requiredLevel": 5}'::jsonb),
(350,'{"art": "rune-2", "name": "Helm of the Spellsworn", "shop": "The Armory", "slot": "Head", "stat": "mag", "tier": 1, "class": "MageKnight", "requiredLevel": 5}'::jsonb),
(351,'{"art": "rune-3", "name": "Runeplate Cuirass", "shop": "The Armory", "slot": "Chest", "stat": "vit", "tier": 3, "class": "MageKnight", "requiredLevel": 25, "secondary": "arm"}'::jsonb),
(352,'{"art": "rune-4", "name": "Gauntlets of Bound Flame", "shop": "The Armory", "slot": "Gloves", "stat": "str", "tier": 0, "class": "MageKnight", "requiredLevel": 1}'::jsonb),
(353,'{"art": "rune-5", "name": "Sigil-Etched Greaves", "shop": "The Armory", "slot": "Boots", "stat": "spd", "tier": 0, "class": "MageKnight", "requiredLevel": 1}'::jsonb),
(354,'{"art": "rune-6", "name": "Battlemage’s Starmantle", "shop": "The Alchemist", "slot": "Cloak", "stat": "mag", "tier": 2, "class": "MageKnight", "requiredLevel": 12, "secondary": "arm"}'::jsonb),
(355,'{"art": "rune-7", "name": "Signet of the Arcane Order", "shop": "The Alchemist", "slot": "Ring", "stat": "wis", "tier": 3, "class": "MageKnight", "requiredLevel": 25}'::jsonb)
ON CONFLICT (catalog_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.dawn_shop_available(p_catalog integer, p_epoch bigint)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$ SELECT p_catalog BETWEEN 0 AND 355 AND mod(p_catalog%10+p_epoch,2)=0 $function$;

DO $mig$
DECLARE def text; pair text[]; pairs text[][];
BEGIN
 def:=pg_get_functiondef('public.dawn_combat()'::regprocedure);
 pairs:=ARRAY[
  ARRAY[$a$equipped_bonus int:=0;$a$, $a$equipped_bonus int:=0; ward bool:=false;$a$],
  ARRAY[$a$WHEN 'Plague Bringer' THEN floor(((c.attributes->>'mag')::numeric+(c.attributes->>'wis')::numeric)/2) ELSE$a$, $a$WHEN 'Plague Bringer' THEN floor(((c.attributes->>'mag')::numeric+(c.attributes->>'wis')::numeric)/2) WHEN 'MageKnight' THEN floor(((c.attributes->>'str')::numeric+(c.attributes->>'mag')::numeric)/2) ELSE$a$],
  ARRAY[$a$IF c.class IN ('Bloodwarrior','Necromancer') THEN dmg:=floor(dmg*1.08); END IF;$a$, $a$IF c.class IN ('Bloodwarrior','Necromancer') THEN dmg:=floor(dmg*1.08); END IF; IF c.class='MageKnight' THEN dmg:=floor(dmg*1.05); IF r%2=0 THEN dmg:=floor(dmg*1.12); END IF; END IF;$a$],
  ARRAY[$a$WHEN 'Plague Bringer' THEN 'Pestilence' ELSE 'Shadow Execution' END;$a$, $a$WHEN 'Plague Bringer' THEN 'Pestilence' WHEN 'MageKnight' THEN 'Runic Strike' ELSE 'Shadow Execution' END;$a$],
  ARRAY[$a$WHEN 'Shadow Assassin' THEN 1.75 ELSE 1 END));$a$, $a$WHEN 'Shadow Assassin' THEN 1.75 WHEN 'MageKnight' THEN 1.35 ELSE 1 END));$a$],
  ARRAY[$a$IF c.class='Plague Bringer' THEN poisoned:=3; END IF;$a$, $a$IF c.class='Plague Bringer' THEN poisoned:=3; END IF; IF c.class='MageKnight' THEN ward:=true; END IF;$a$],
  ARRAY[$a$IF c.class='Necromancer' AND r=1 THEN edmg:=greatest(1,floor(edmg*0.5)); END IF;$a$, $a$IF c.class='Necromancer' AND r=1 THEN edmg:=greatest(1,floor(edmg*0.5)); END IF; IF ward THEN edmg:=greatest(1,floor(edmg*0.75)); ward:=false; END IF;$a$]
 ];
 FOREACH pair SLICE 1 IN ARRAY pairs LOOP
  IF position(pair[1] in def)=0 THEN RAISE EXCEPTION 'dawn_combat: missing %',pair[1]; END IF;
  def:=replace(def,pair[1],pair[2]);
 END LOOP;
 EXECUTE def;

 SELECT pg_get_functiondef(p.oid) INTO def FROM pg_proc p WHERE p.proname='dawn_arena' AND p.pronamespace='public'::regnamespace;
 pairs:=ARRAY[
  ARRAY[$a$WHEN 'Plague Bringer' THEN ((c.attributes->>'wis')::numeric+(c.attributes->>'mag')::numeric)/2 ELSE$a$, $a$WHEN 'Plague Bringer' THEN ((c.attributes->>'wis')::numeric+(c.attributes->>'mag')::numeric)/2 WHEN 'MageKnight' THEN ((c.attributes->>'str')::numeric+(c.attributes->>'mag')::numeric)/2 ELSE$a$],
  ARRAY[$a$WHEN 'Plague Bringer' THEN ((o.attributes->>'wis')::numeric+(o.attributes->>'mag')::numeric)/2 ELSE$a$, $a$WHEN 'Plague Bringer' THEN ((o.attributes->>'wis')::numeric+(o.attributes->>'mag')::numeric)/2 WHEN 'MageKnight' THEN ((o.attributes->>'str')::numeric+(o.attributes->>'mag')::numeric)/2 ELSE$a$],
  ARRAY[$a$WHEN 'Plague Bringer' THEN 'Pestilence' ELSE 'Shadow Execution' END$a$, $a$WHEN 'Plague Bringer' THEN 'Pestilence' WHEN 'MageKnight' THEN 'Runic Strike' ELSE 'Shadow Execution' END$a$]
 ];
 FOREACH pair SLICE 1 IN ARRAY pairs LOOP
  IF position(pair[1] in def)=0 THEN RAISE EXCEPTION 'dawn_arena: missing %',pair[1]; END IF;
  def:=replace(def,pair[1],pair[2]);
 END LOOP;
 EXECUTE def;

 SELECT pg_get_functiondef(p.oid) INTO def FROM pg_proc p WHERE p.proname='dawn_social' AND p.pronamespace='public'::regnamespace;
 pairs:=ARRAY[
  ARRAY[$a$ELSIF p_action<>'state' THEN RAISE EXCEPTION 'Unknown social action.'; END IF;$a$, $a$ELSIF p_action<>'state' THEN RAISE EXCEPTION 'Unknown social action.'; END IF;
PERFORM public.dawn_season_settle();$a$],
  ARRAY[$a$ 'rankings',coalesce($a$, $a$ 'season',jsonb_build_object('number',public.dawn_season_number(now()),'starts',public.dawn_season_start(public.dawn_season_number(now())),'ends',public.dawn_season_start(public.dawn_season_number(now())+1)),
 'titans',coalesce((SELECT jsonb_agg(to_jsonb(x)) FROM(SELECT t.season,t.character_id,t.name,t.class,t.gender,t.level,t.honor,t.starts_on,t.ends_on FROM public.season_titans t ORDER BY t.season DESC LIMIT 12)x),'[]'::jsonb),
 'rankings',coalesce($a$]
 ];
 FOREACH pair SLICE 1 IN ARRAY pairs LOOP
  IF position(pair[1] in def)=0 THEN RAISE EXCEPTION 'dawn_social: missing %',pair[1]; END IF;
  def:=replace(def,pair[1],pair[2]);
 END LOOP;
 EXECUTE def;
END $mig$;