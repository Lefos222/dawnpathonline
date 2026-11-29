ALTER TABLE public.characters DROP CONSTRAINT characters_level_check;
ALTER TABLE public.characters ADD CONSTRAINT characters_level_positive CHECK(level>=1);
UPDATE public.characters SET attributes='{"wis":10,"pre":10,"spd":10,"arm":10,"res":10,"pen":10,"lee":10}'::jsonb||attributes,bought='{"wis":0,"pre":0,"spd":0,"arm":0,"res":0,"pen":0,"lee":0}'::jsonb||bought;
CREATE TABLE public.world_messages(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL REFERENCES public.profiles(id),character_name text NOT NULL,body text NOT NULL CHECK(char_length(body) BETWEEN 1 AND 300),created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.world_messages TO authenticated; GRANT ALL ON public.world_messages TO service_role;
ALTER TABLE public.world_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY world_chat_read ON public.world_messages FOR SELECT TO authenticated USING(true);
CREATE INDEX world_chat_recent ON public.world_messages(created_at DESC);
ALTER PUBLICATION supabase_realtime ADD TABLE public.world_messages;
CREATE FUNCTION public.dawn_chat(p_body text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE c public.characters; m public.world_messages; BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to chat.'; END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Create a character to speak.'; END IF;
IF p_body IS NULL OR char_length(trim(p_body)) NOT BETWEEN 1 AND 300 THEN RAISE EXCEPTION 'Messages must contain 1 to 300 characters.'; END IF;
IF EXISTS(SELECT 1 FROM public.world_messages WHERE user_id=auth.uid() AND created_at>now()-interval '3 seconds') THEN RAISE EXCEPTION 'Wait three seconds between messages.'; END IF;
INSERT INTO public.world_messages(user_id,character_name,body) VALUES(auth.uid(),c.name,trim(p_body)) RETURNING * INTO m; RETURN to_jsonb(m); END; $$;
REVOKE ALL ON FUNCTION public.dawn_chat(text) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.dawn_chat(text) TO authenticated;
DO $patch$ DECLARE f text; BEGIN
f:=pg_get_functiondef('public.dawn_core(text,jsonb)'::regprocedure);
f:=replace(f,$old$IF k NOT IN ('str','agi','mag','vit','lck')$old$,$new$IF k NOT IN ('str','agi','mag','vit','lck','wis','pre','spd','arm','res','pen','lee')$new$);
f:=replace(f,'cost:=floor(5*power(1.12,p))+p*2;','cost:=least(100000000,floor(5*power(1.12,least(p,130)))+p*2);'); EXECUTE f;
f:=pg_get_functiondef('public.dawn_game(text,jsonb)'::regprocedure); f:=replace(f,'c.level<150 AND ','');
f:=replace(f,$old$IF k NOT IN ('str','agi','mag','vit','lck')$old$,$new$IF k NOT IN ('str','agi','mag','vit','lck','wis','pre','spd','arm','res','pen','lee')$new$);
f:=replace(f,$old$jsonb_set(c.attributes,'{str}',$old$,$new$jsonb_set(c.attributes,ARRAY[coalesce(item->>'stat','str')],$new$);
f:=replace(f,$old$(c.attributes->>'str')::int$old$,$new$(c.attributes->>coalesce(item->>'stat','str'))::int$new$); EXECUTE f;
f:=pg_get_functiondef('public.dawn_combat()'::regprocedure); f:=replace(f,'c.level<150 AND ','');
f:=replace(f,$old$primary_stat:=greatest((c.attributes->>'str')::int,(c.attributes->>'agi')::int,(c.attributes->>'mag')::int);$old$,$new$primary_stat:=CASE c.class WHEN 'Bloodwarrior' THEN (c.attributes->>'str')::int WHEN 'Necromancer' THEN (c.attributes->>'mag')::int WHEN 'Plague Bringer' THEN floor(((c.attributes->>'mag')::numeric+(c.attributes->>'wis')::numeric)/2) ELSE (c.attributes->>'agi')::int END;$new$);
f:=replace(f,'crit:=least(0.50,',$new$crit:=least(0.50,(c.attributes->>'pre')::numeric/1000+$new$);
f:=replace(f,'dodge:=least(0.35,',$new$dodge:=least(0.35,(c.attributes->>'spd')::numeric/1000+$new$);
f:=replace(f,'ehp:=greatest(0,ehp-dmg); log:=',$new$dmg:=floor(dmg*(1+(c.attributes->>'pen')::numeric/500)); php:=least(maxhp,php+floor(dmg*least(0.15,(c.attributes->>'lee')::numeric/1000))); ehp:=greatest(0,ehp-dmg); log:=$new$);
f:=replace(f,'edmg:=greatest(1,floor(',$new$resist:=least(0.65,resist+(c.attributes->>'arm')::numeric/(c.level*200)+(c.attributes->>'res')::numeric/(c.level*300)); edmg:=greatest(1,floor($new$); EXECUTE f;
END $patch$;
CREATE FUNCTION public.dawn_expand(p_action text,p_payload jsonb DEFAULT '{}') RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE c public.characters; response jsonb; item jsonb; idx int; cost int; k text; rarity text; beforegold int; BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to enter the world.'; END IF;
IF p_action NOT IN ('magicbuy','hunt') THEN
response:=public.dawn_game(p_action,p_payload);
IF p_action='create' THEN
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
c.attributes:='{"str":10,"agi":10,"mag":10,"vit":10,"lck":10,"wis":10,"pre":10,"spd":10,"arm":10,"res":10,"pen":10,"lee":10}'::jsonb || CASE c.class WHEN 'Bloodwarrior' THEN '{"str":14,"vit":13,"arm":12}'::jsonb WHEN 'Necromancer' THEN '{"mag":14,"wis":13,"lee":12}'::jsonb WHEN 'Plague Bringer' THEN '{"mag":13,"wis":14,"res":12}'::jsonb ELSE '{"agi":14,"spd":13,"pre":12}'::jsonb END;
c.bought:='{"str":0,"agi":0,"mag":0,"vit":0,"lck":0,"wis":0,"pre":0,"spd":0,"arm":0,"res":0,"pen":0,"lee":0}'; UPDATE public.characters SET attributes=c.attributes,bought=c.bought WHERE id=c.id; response:=jsonb_set(response,'{character}',to_jsonb(c)); END IF; RETURN response;
END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Create a character first.'; END IF;
beforegold:=c.gold; idx:=(p_payload->>'slot')::int; IF idx IS NULL OR idx NOT BETWEEN 0 AND 5 THEN RAISE EXCEPTION 'Unknown selection.'; END IF;
IF p_action='magicbuy' THEN
IF jsonb_array_length(c.inventory)>=15 THEN RAISE EXCEPTION 'Your backpack is full.'; END IF;
cost:=c.level*(40+idx*20); IF c.gold<cost THEN RAISE EXCEPTION 'Not enough Gold.'; END IF;
k:=(ARRAY['mag','wis','res','lee','vit','lck'])[idx+1]; rarity:=CASE WHEN idx=5 THEN 'Legendary' WHEN idx>=3 THEN 'Epic' WHEN idx>=1 THEN 'Rare' ELSE 'Uncommon' END;
item:=jsonb_build_object('id',gen_random_uuid(),'name',(ARRAY['Soulglass Staff','Whispering Grimoire','Ward of Thorns','Sanguine Charm','Revenant Seal','Fatebound Relic'])[idx+1],'rarity',rarity,'slot',(ARRAY['Main Hand','Off-Hand / Relic','Amulet','Ring','Head','Boots'])[idx+1],'stat',k,'level',c.level,'bonus',c.level+idx+2,'equipped',false,'sell',floor(cost*0.3)); c.inventory:=c.inventory||jsonb_build_array(item); c.gold:=c.gold-cost;
ELSE
IF c.activity IS NOT NULL THEN RAISE EXCEPTION 'Finish your current activity first.'; END IF;
IF c.blood_energy<5+idx THEN RAISE EXCEPTION 'Not enough Blood Energy.'; END IF;
c.blood_energy:=c.blood_energy-5-idx; c.activity:=jsonb_build_object('type','mission','id',2,'monster',idx,'name',(ARRAY['Grave Knight','Ravenous Ghoul','Widow of the Crypt','Plague Abomination','Hollow Wraith','Crimson Demon'])[idx+1],'ends',now()+(60+idx*30)*interval '1 second','xp',c.level*(12+idx*4),'gold',floor(c.level*(30+idx*12)*(CASE WHEN c.race='Human' THEN 1.03 ELSE 1 END))); END IF;
UPDATE public.characters SET gold=c.gold,inventory=c.inventory,blood_energy=c.blood_energy,activity=c.activity WHERE id=c.id;
INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,p_action,c.gold-beforegold,0); RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'result','{}'::jsonb); END; $$;
REVOKE ALL ON FUNCTION public.dawn_expand(text,jsonb) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.dawn_expand(text,jsonb) TO authenticated;
CREATE OR REPLACE FUNCTION public.dawn_battle() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE response jsonb; c public.characters; item jsonb; roll numeric; rarity text; idx int; monster int; BEGIN
SELECT (activity->>'monster')::int INTO monster FROM public.characters WHERE user_id=auth.uid(); response:=public.dawn_combat(); SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF (response->'result'->>'victory')::bool AND random()<0.35 AND jsonb_array_length(c.inventory)<15 THEN
roll:=random(); rarity:=CASE WHEN roll<0.01 THEN 'Legendary' WHEN roll<0.08 THEN 'Epic' WHEN roll<0.25 THEN 'Rare' WHEN roll<0.6 THEN 'Uncommon' ELSE 'Common' END; idx:=floor(random()*6)::int;
item:=jsonb_build_object('id',gen_random_uuid(),'name',(ARRAY['Graveforged Blade','Hollow Staff','Nightfang Daggers','Crypt Plate','Wraith Amulet','Revenant Seal'])[idx+1],'rarity',rarity,'slot',(ARRAY['Main Hand','Main Hand','Main Hand','Head','Amulet','Ring'])[idx+1],'stat',(ARRAY['str','mag','agi','arm','res','vit'])[idx+1],'level',c.level,'bonus',c.level+CASE rarity WHEN 'Legendary' THEN 12 WHEN 'Epic' THEN 8 WHEN 'Rare' THEN 5 WHEN 'Uncommon' THEN 3 ELSE 1 END,'equipped',false,'sell',c.level*10); c.inventory:=c.inventory||jsonb_build_array(item); UPDATE public.characters SET inventory=c.inventory WHERE id=c.id; response:=jsonb_set(response,'{result,loot}',item); END IF;
response:=jsonb_set(response,'{result,monster}',to_jsonb(coalesce(monster,0))); RETURN jsonb_set(response,'{character}',to_jsonb(c)); END; $$;