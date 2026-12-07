ALTER TABLE public.characters ADD COLUMN owner_id uuid;
UPDATE public.characters SET owner_id=user_id WHERE owner_id IS NULL;
ALTER TABLE public.characters ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.characters ADD COLUMN shop_reroll integer NOT NULL DEFAULT 0;
CREATE INDEX characters_owner_id_idx ON public.characters(owner_id);

CREATE OR REPLACE FUNCTION public.dawn_character_slot() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
BEGIN
 NEW.owner_id:=coalesce(NEW.owner_id,NEW.user_id);
 IF NEW.owner_id IS NULL THEN RAISE EXCEPTION 'A character needs an account.'; END IF;
 IF (SELECT count(*) FROM public.characters WHERE owner_id=NEW.owner_id)>=3 THEN RAISE EXCEPTION 'An account holds at most three characters.'; END IF;
 RETURN NEW;
END $f$;
REVOKE EXECUTE ON FUNCTION public.dawn_character_slot() FROM public, anon, authenticated;
CREATE TRIGGER dawn_character_slot BEFORE INSERT ON public.characters FOR EACH ROW EXECUTE FUNCTION public.dawn_character_slot();

CREATE OR REPLACE FUNCTION public.dawn_roster(p_action text, p_payload jsonb DEFAULT '{}'::jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE uid uuid:=auth.uid(); target public.characters; total integer;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Sign in to enter the world.'; END IF;
 PERFORM 1 FROM public.profiles WHERE id=uid FOR UPDATE;
 IF p_action IN ('select','delete') THEN
  SELECT * INTO target FROM public.characters WHERE id=(p_payload->>'id')::uuid AND owner_id=uid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'That character is not yours.'; END IF;
 END IF;
 IF p_action='select' THEN
  UPDATE public.characters SET user_id=NULL WHERE owner_id=uid AND user_id IS NOT NULL AND id<>target.id;
  UPDATE public.characters SET user_id=uid WHERE id=target.id;
 ELSIF p_action='release' THEN
  SELECT count(*) INTO total FROM public.characters WHERE owner_id=uid;
  IF total>=3 THEN RAISE EXCEPTION 'An account holds at most three characters. Delete one first.'; END IF;
  UPDATE public.characters SET user_id=NULL WHERE owner_id=uid AND user_id IS NOT NULL;
 ELSIF p_action='delete' THEN
  IF p_payload->>'name' IS DISTINCT FROM target.name THEN RAISE EXCEPTION 'Type the character’s name exactly to delete it.'; END IF;
  IF EXISTS(SELECT 1 FROM public.covens g JOIN public.coven_members m ON m.coven_id=g.id WHERE g.leader_id=target.id AND m.character_id<>target.id) THEN RAISE EXCEPTION 'This character leads a Coven that still has members. Dismiss them first.'; END IF;
  DELETE FROM public.arena_duels WHERE challenger_id=target.id OR opponent_id=target.id;
  DELETE FROM public.characters WHERE id=target.id;
 ELSIF p_action<>'list' THEN RAISE EXCEPTION 'Unknown character action.';
 END IF;
 RETURN coalesce((SELECT jsonb_agg(jsonb_build_object('id',id,'name',name,'race',race,'class',class,'gender',gender,'level',level,'xp',xp,'gold',gold,'bloodstones',bloodstones,'hearts',hearts,'active',user_id IS NOT NULL) ORDER BY created_at) FROM public.characters WHERE owner_id=uid),'[]'::jsonb);
END $f$;
REVOKE EXECUTE ON FUNCTION public.dawn_roster(text,jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.dawn_roster(text,jsonb) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.dawn_loadout(text,jsonb) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.dawn_shop_available(p_catalog integer, p_epoch bigint) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $f$ SELECT p_catalog BETWEEN 0 AND 227 AND mod(p_catalog%10+p_epoch,2)=0 $f$;

INSERT INTO public.gear_catalog(catalog_id,definition) VALUES
(212,'{"art":"relic-0","class":"Bloodwarrior","name":"Gravetide Halberd","requiredLevel":5,"shop":"The Armory","slot":"Main Hand","stat":"str","tier":1}'),
(213,'{"art":"relic-1","class":"Shadow Assassin","name":"Crimson Fang Katana","requiredLevel":12,"shop":"The Armory","slot":"Main Hand","stat":"agi","tier":2,"secondary":"pen"}'),
(214,'{"art":"relic-2","class":"Necromancer","name":"Staff of the Weeping Moon","requiredLevel":5,"shop":"The Alchemist","slot":"Main Hand","stat":"mag","tier":1}'),
(215,'{"art":"relic-3","class":"Plague Bringer","name":"Plaguebell Mace","requiredLevel":1,"shop":"The Alchemist","slot":"Main Hand","stat":"wis","tier":0}'),
(216,'{"art":"relic-4","class":"Bloodwarrior","name":"Dreadknight Cuirass","requiredLevel":12,"shop":"The Armory","slot":"Chest","stat":"arm","tier":2,"secondary":"vit"}'),
(217,'{"art":"relic-5","class":"Necromancer","name":"Bloodthorn Crown","requiredLevel":5,"shop":"The Armory","slot":"Head","stat":"vit","tier":1}'),
(218,'{"art":"relic-6","class":"Plague Bringer","name":"Gravewarden Greaves","requiredLevel":1,"shop":"The Armory","slot":"Boots","stat":"spd","tier":0}'),
(219,'{"art":"relic-7","class":"Shadow Assassin","name":"Talon Gauntlets","requiredLevel":5,"shop":"The Armory","slot":"Gloves","stat":"pre","tier":1,"secondary":"vit"}'),
(220,'{"art":"relic-8","class":"Bloodwarrior","name":"Ring of the Red Eclipse","requiredLevel":12,"shop":"The Alchemist","slot":"Ring","stat":"lck","tier":2}'),
(221,'{"art":"relic-9","class":"Necromancer","name":"Bonewrought Band","requiredLevel":1,"shop":"The Alchemist","slot":"Ring","stat":"pen","tier":0}'),
(222,'{"art":"relic-10","class":"Plague Bringer","name":"Heart of the Martyr","requiredLevel":12,"shop":"The Alchemist","slot":"Off-Hand / Relic","stat":"lee","tier":2,"secondary":"res"}'),
(223,'{"art":"relic-11","class":"Shadow Assassin","name":"Chalice of Black Tears","requiredLevel":5,"shop":"The Alchemist","slot":"Off-Hand / Relic","stat":"mag","tier":1}'),
(224,'{"art":"relic-12","class":"Bloodwarrior","name":"Raven Skull Amulet","requiredLevel":1,"shop":"The Alchemist","slot":"Amulet","stat":"res","tier":0}'),
(225,'{"art":"relic-13","class":"Necromancer","name":"Nightveil Shroud","requiredLevel":5,"shop":"The Armory","slot":"Cloak","stat":"agi","tier":1,"secondary":"arm"}'),
(226,'{"art":"relic-14","class":"Plague Bringer","name":"Coffin-Nail Talisman","requiredLevel":1,"shop":"The Alchemist","slot":"Talisman","stat":"str","tier":0}'),
(227,'{"art":"relic-15","class":"Shadow Assassin","name":"Vampire Lord’s Mantle","requiredLevel":12,"shop":"The Armory","slot":"Cloak","stat":"vit","tier":2}');

DO $do$
DECLARE d text; n text;
BEGIN
 d:=pg_get_functiondef('public.dawn_wheel(text,jsonb)'::regprocedure);
 n:=replace(d,'cost:=CASE WHEN spins=0 THEN 0 ELSE 10 END;','cost:=CASE WHEN spins=0 THEN 0 ELSE 1 END;');
 IF n=d THEN RAISE EXCEPTION 'wheel price patch missed'; END IF; EXECUTE n;

 d:=pg_get_functiondef('public.dawn_game(text,jsonb)'::regprocedure);
 n:=replace(d,'WHEN ''Pale Mare'' THEN 100 WHEN ''Shadow Direwolf'' THEN 500 WHEN ''Winged Gargoyle'' THEN 1500 WHEN ''Abyssal Nightmare'' THEN 0 ELSE -1 END','WHEN ''Pale Mare'' THEN 10000 WHEN ''Shadow Direwolf'' THEN 20000 WHEN ''Winged Gargoyle'' THEN 35000 WHEN ''Abyssal Nightmare'' THEN 50000 ELSE -1 END');
 IF n=d THEN RAISE EXCEPTION 'steed gold patch missed'; END IF; d:=n;
 n:=replace(d,'stones:=CASE k WHEN ''Winged Gargoyle'' THEN 1 WHEN','stones:=CASE k WHEN ''Winged Gargoyle'' THEN 5 WHEN');
 IF n=d THEN RAISE EXCEPTION 'steed petal patch missed'; END IF; EXECUTE n;

 d:=pg_get_functiondef('public.dawn_loadout(text,jsonb)'::regprocedure);
 n:=replace(d,'IF NOT public.dawn_shop_available(idx,floor(extract(epoch FROM now())/1800)::bigint) THEN','IF c.shop_epoch<>floor(extract(epoch FROM now())/1800)::bigint THEN c.shop_epoch:=floor(extract(epoch FROM now())/1800)::bigint;c.shop_sold:=''[]'';c.shop_reroll:=0; END IF; IF p_payload ? ''reroll'' AND (p_payload->>''reroll'')::integer<>c.shop_reroll THEN RAISE EXCEPTION ''The shop has refreshed. Select from the new stock.''; END IF; IF NOT public.dawn_shop_available(idx,floor(extract(epoch FROM now())/1800)::bigint+c.shop_reroll) THEN');
 IF n=d THEN RAISE EXCEPTION 'shipment check patch missed'; END IF; d:=n;
 n:=replace(d,'ELSIF p_action=''equip'' THEN','ELSIF p_action=''shopship'' THEN IF c.shop_epoch<>floor(extract(epoch FROM now())/1800)::bigint THEN c.shop_epoch:=floor(extract(epoch FROM now())/1800)::bigint;c.shop_reroll:=0; END IF; IF c.bloodstones<1 THEN RAISE EXCEPTION ''A new shipment costs 1 Petal.''; END IF; c.bloodstones:=c.bloodstones-1;c.shop_reroll:=c.shop_reroll+1;c.shop_sold:=''[]'';
ELSIF p_action=''equip'' THEN');
 IF n=d THEN RAISE EXCEPTION 'shipment action patch missed'; END IF; d:=n;
 n:=replace(d,'UPDATE public.characters SET shop_epoch=c.shop_epoch,','UPDATE public.characters SET shop_reroll=c.shop_reroll,bloodstones=c.bloodstones,shop_epoch=c.shop_epoch,');
 IF n=d THEN RAISE EXCEPTION 'shipment save patch missed'; END IF; d:=n;
 n:=replace(d,'VALUES(c.id,p_action,c.gold-beforegold,0);','VALUES(c.id,p_action,c.gold-beforegold,CASE WHEN p_action=''shopship'' THEN -1 ELSE 0 END);');
 IF n=d THEN RAISE EXCEPTION 'shipment ledger patch missed'; END IF; EXECUTE n;
END $do$;