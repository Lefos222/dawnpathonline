ALTER TABLE public.characters ADD COLUMN equipment jsonb NOT NULL DEFAULT '{}', ADD COLUMN honor integer NOT NULL DEFAULT 0, ADD COLUMN arena_ready_at timestamptz;
UPDATE public.characters c SET equipment=coalesce((SELECT jsonb_object_agg(value->>'slot',value) FROM jsonb_array_elements(c.inventory) WHERE coalesce((value->>'equipped')::boolean,false)),'{}'::jsonb), inventory=coalesce((SELECT jsonb_agg(value) FROM jsonb_array_elements(c.inventory) WHERE NOT coalesce((value->>'equipped')::boolean,false)),'[]'::jsonb) WHERE EXISTS(SELECT 1 FROM jsonb_array_elements(c.inventory) WHERE coalesce((value->>'equipped')::boolean,false));
CREATE TABLE public.arena_duels(id uuid PRIMARY KEY,challenger_id uuid NOT NULL REFERENCES public.characters(id),opponent_id uuid NOT NULL REFERENCES public.characters(id),victory boolean NOT NULL,honor_delta integer NOT NULL,gold_reward integer NOT NULL,result jsonb NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.arena_duels TO authenticated; GRANT ALL ON public.arena_duels TO service_role;
ALTER TABLE public.arena_duels ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_arena_duels ON public.arena_duels FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.characters c WHERE c.user_id=auth.uid() AND c.id IN(challenger_id,opponent_id)));
CREATE INDEX arena_duels_pair ON public.arena_duels(challenger_id,opponent_id,created_at DESC);
CREATE FUNCTION public.dawn_loadout(p_action text,p_payload jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.characters; item jsonb; olditem jsonb; idx integer; target text; stat text; slots text[]:=ARRAY['Head','Chest','Gloves','Boots','Main Hand','Off-Hand / Relic','Amulet','Ring','Talisman','Cloak']; beforegold integer; cost integer; rarity text; name text; artkey text; BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to manage equipment.'; END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Create a character first.'; END IF; beforegold:=c.gold;
IF p_action='gearbuy' THEN
idx:=(p_payload->>'slot')::integer; IF idx IS NULL OR idx NOT BETWEEN 0 AND 11 THEN RAISE EXCEPTION 'Unknown equipment.'; END IF;
IF jsonb_array_length(c.inventory)>=15 THEN RAISE EXCEPTION 'Your backpack is full.'; END IF;
cost:=c.level*(30+idx*10); IF c.gold<cost THEN RAISE EXCEPTION 'Not enough Gold.'; END IF;
name:=(ARRAY['Bloodforged Blade','Soulglass Staff','Pestilent Scythe','Nightfang Daggers','Gravekeeper Helm','Crimson Cuirass','Ironbound Gauntlets','Cryptwalker Boots','Shadowwoven Cloak','Crimson Signet','Wraith Amulet','Whispering Grimoire'])[idx+1];
artkey:=(ARRAY['blade','staff','scythe','daggers','helmet','chest','gloves','boots','cloak','ring','amulet','relic'])[idx+1];
target:=(ARRAY['Main Hand','Main Hand','Main Hand','Main Hand','Head','Chest','Gloves','Boots','Cloak','Ring','Amulet','Off-Hand / Relic'])[idx+1];
stat:=(ARRAY['str','mag','wis','agi','arm','vit','pre','spd','res','lck','lee','mag'])[idx+1]; rarity:=CASE WHEN idx=11 THEN 'Epic' WHEN idx IN(5,9,10) THEN 'Rare' ELSE 'Uncommon' END;
item:=jsonb_build_object('id',gen_random_uuid(),'name',name,'art',artkey,'slot',target,'stat',stat,'rarity',rarity,'level',c.level,'bonus',c.level+2+idx/4,'equipped',false,'sell',floor(cost*0.3)); c.inventory:=c.inventory||jsonb_build_array(item);c.gold:=c.gold-cost;
ELSIF p_action='equip' THEN
SELECT ordinality::integer-1,value INTO idx,item FROM jsonb_array_elements(c.inventory) WITH ORDINALITY WHERE value->>'id'=p_payload->>'id';
IF item IS NULL THEN
 SELECT key,value INTO target,item FROM jsonb_each(c.equipment) WHERE value->>'id'=p_payload->>'id';
 IF item IS NULL THEN RAISE EXCEPTION 'This item is not owned by your character.'; END IF;
 IF jsonb_array_length(c.inventory)>=15 THEN RAISE EXCEPTION 'Make room in your backpack to unequip.'; END IF;
 stat:=coalesce(item->>'stat','str');c.attributes:=jsonb_set(c.attributes,ARRAY[stat],to_jsonb((c.attributes->>stat)::integer-(item->>'bonus')::integer));c.inventory:=c.inventory||jsonb_build_array(jsonb_set(item,'{equipped}','false'));c.equipment:=c.equipment-target;
ELSE
 target:=coalesce(p_payload->>'target',item->>'slot'); IF NOT(target=ANY(slots)) THEN RAISE EXCEPTION 'Unknown equipment position.'; END IF;
 IF target IS DISTINCT FROM item->>'slot' THEN RAISE EXCEPTION 'That item does not fit this position.'; END IF;
 IF (item->>'level')::integer>c.level THEN RAISE EXCEPTION 'Your level is too low.'; END IF;
 olditem:=c.equipment->target;
 c.inventory:=c.inventory-idx;
 IF olditem IS NOT NULL THEN
 stat:=coalesce(olditem->>'stat','str');c.attributes:=jsonb_set(c.attributes,ARRAY[stat],to_jsonb((c.attributes->>stat)::integer-(olditem->>'bonus')::integer));c.inventory:=c.inventory||jsonb_build_array(jsonb_set(olditem,'{equipped}','false'));
 END IF;
 stat:=coalesce(item->>'stat','str');c.attributes:=jsonb_set(c.attributes,ARRAY[stat],to_jsonb((c.attributes->>stat)::integer+(item->>'bonus')::integer));c.equipment:=jsonb_set(c.equipment,ARRAY[target],jsonb_set(item,'{equipped}','true'));
END IF;
ELSIF p_action='sell' THEN
SELECT ordinality::integer-1,value INTO idx,item FROM jsonb_array_elements(c.inventory) WITH ORDINALITY WHERE value->>'id'=p_payload->>'id';
IF item IS NULL THEN RAISE EXCEPTION 'Unequip this item before selling it.'; END IF;
IF coalesce((p_payload->>'confirmed')::boolean,false)=false THEN RAISE EXCEPTION 'Confirm the sale first.'; END IF;
c.gold:=c.gold+(item->>'sell')::integer;c.inventory:=c.inventory-idx;
ELSE RAISE EXCEPTION 'Unknown equipment action.'; END IF;
UPDATE public.characters SET inventory=c.inventory,equipment=c.equipment,attributes=c.attributes,gold=c.gold WHERE id=c.id;
INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,p_action,c.gold-beforegold,0);
RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'result','{}'::jsonb); END; $$;
REVOKE ALL ON FUNCTION public.dawn_loadout(text,jsonb) FROM PUBLIC,anon;GRANT EXECUTE ON FUNCTION public.dawn_loadout(text,jsonb) TO authenticated;
DO $patch$ DECLARE f text; BEGIN f:=pg_get_functiondef('public.dawn_game(text,jsonb)'::regprocedure);f:=replace(f,$old$IF p_action IN ('state','create','mission','instant','complete','attribute','watch','cancel') THEN$old$,$new$IF p_action IN ('equip','sell','gearbuy') THEN RETURN public.dawn_loadout(p_action,p_payload); END IF;
IF p_action IN ('state','create','mission','instant','complete','attribute','watch','cancel') THEN$new$);EXECUTE f; END $patch$;
CREATE FUNCTION public.dawn_arena_opponents(p_search text DEFAULT '') RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE c public.characters; BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to enter the Arena.'; END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid();IF NOT FOUND THEN RAISE EXCEPTION 'Create a character first.'; END IF;
RETURN coalesce((SELECT jsonb_agg(row_to_json(o)) FROM(SELECT id,name,race,class,gender,level,honor,(SELECT sum(value::numeric) FROM jsonb_each_text(attributes))::integer AS rating,NOT EXISTS(SELECT 1 FROM public.arena_duels d WHERE d.challenger_id=c.id AND d.opponent_id=characters.id AND d.created_at>now()-interval '24 hours') AS challengeable FROM public.characters WHERE id<>c.id AND name ILIKE '%'||left(coalesce(p_search,''),16)||'%' ORDER BY abs(level-c.level),abs(honor-c.honor),name LIMIT 3)o),'[]'::jsonb);END; $$;
REVOKE ALL ON FUNCTION public.dawn_arena_opponents(text) FROM PUBLIC,anon;GRANT EXECUTE ON FUNCTION public.dawn_arena_opponents(text) TO authenticated;
CREATE FUNCTION public.dawn_arena(p_opponent uuid,p_request uuid,p_bypass boolean DEFAULT false) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.characters; o public.characters; existing public.arena_duels; php integer; ohp integer; maxhp integer; omax integer; dmg integer; odmg integer; atk numeric; oatk numeric; r integer:=0; log jsonb:='[]'; ability text; victory boolean; reward integer; delta integer; stones integer; result jsonb; BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to duel.'; END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid();IF NOT FOUND THEN RAISE EXCEPTION 'Create a character first.'; END IF;
IF p_opponent IS NULL OR p_opponent=c.id OR p_request IS NULL THEN RAISE EXCEPTION 'Choose another player.'; END IF;
PERFORM id FROM public.characters WHERE id IN(c.id,p_opponent) ORDER BY id FOR UPDATE;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid();SELECT * INTO o FROM public.characters WHERE id=p_opponent;
IF o.id IS NULL THEN RAISE EXCEPTION 'This player is no longer available.'; END IF;
SELECT * INTO existing FROM public.arena_duels WHERE id=p_request;
IF FOUND THEN IF existing.challenger_id<>c.id THEN RAISE EXCEPTION 'Invalid duel request.'; END IF;RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'result',existing.result);END IF;
IF c.activity IS NOT NULL THEN RAISE EXCEPTION 'Finish your current activity before a duel.'; END IF;
IF EXISTS(SELECT 1 FROM public.arena_duels WHERE challenger_id=c.id AND opponent_id=o.id AND created_at>now()-interval '24 hours') THEN RAISE EXCEPTION 'You may challenge this player again tomorrow.'; END IF;
stones:=c.bloodstones;
IF c.arena_ready_at>now() THEN IF NOT p_bypass THEN RAISE EXCEPTION 'The Arena cooldown is ten minutes.'; END IF;IF c.bloodstones<1 THEN RAISE EXCEPTION 'A cooldown bypass costs one Bloodstone.';END IF;c.bloodstones:=c.bloodstones-1;END IF;
maxhp:=greatest(1,(c.attributes->>'vit')::integer*5*(c.level+1));omax:=greatest(1,(o.attributes->>'vit')::integer*5*(o.level+1));IF c.class='Bloodwarrior' THEN maxhp:=floor(maxhp*1.05);END IF;IF o.class='Bloodwarrior' THEN omax:=floor(omax*1.05);END IF;php:=maxhp;ohp:=omax;
atk:=CASE c.class WHEN 'Bloodwarrior' THEN (c.attributes->>'str')::numeric WHEN 'Shadow Assassin' THEN (c.attributes->>'agi')::numeric WHEN 'Plague Bringer' THEN ((c.attributes->>'wis')::numeric+(c.attributes->>'mag')::numeric)/2 ELSE (c.attributes->>'mag')::numeric END;
oatk:=CASE o.class WHEN 'Bloodwarrior' THEN (o.attributes->>'str')::numeric WHEN 'Shadow Assassin' THEN (o.attributes->>'agi')::numeric WHEN 'Plague Bringer' THEN ((o.attributes->>'wis')::numeric+(o.attributes->>'mag')::numeric)/2 ELSE (o.attributes->>'mag')::numeric END;
WHILE php>0 AND ohp>0 AND r<60 LOOP
r:=r+1;ability:=CASE WHEN r%3<>0 THEN 'Attack' ELSE CASE c.class WHEN 'Bloodwarrior' THEN 'Blood Cleave' WHEN 'Necromancer' THEN 'Soul Drain' WHEN 'Plague Bringer' THEN 'Pestilence' ELSE 'Shadow Execution' END END;
dmg:=greatest(1,floor((10+c.level*2)*(1+atk/10)*(0.85+random()*0.3)*(1+(c.attributes->>'pen')::numeric/500)*(1-least(0.65,((o.attributes->>'arm')::numeric+(o.attributes->>'res')::numeric)/(c.level*200)))*(CASE WHEN r%3=0 THEN 1.4 ELSE 1 END)));
IF random()<least(0.5,((c.attributes->>'lck')::numeric+(c.attributes->>'pre')::numeric)/200) THEN dmg:=dmg*2;ability:=ability||' · Critical';END IF;
IF random()<least(0.4,((o.attributes->>'agi')::numeric+(o.attributes->>'spd')::numeric)/300) THEN dmg:=0;END IF;
ohp:=greatest(0,ohp-dmg);php:=least(maxhp,php+floor(dmg*least(0.15,(c.attributes->>'lee')::numeric/1000))+(CASE WHEN c.class='Necromancer' AND r%3=0 THEN floor(dmg*0.08) ELSE 0 END));
log:=log||jsonb_build_array(jsonb_build_object('actor','player','ability',ability,'damage',dmg,'round',r,'playerHp',php,'enemyHp',ohp));IF ohp=0 THEN EXIT;END IF;
ability:=CASE WHEN r%3<>0 THEN 'Attack' ELSE CASE o.class WHEN 'Bloodwarrior' THEN 'Blood Cleave' WHEN 'Necromancer' THEN 'Soul Drain' WHEN 'Plague Bringer' THEN 'Pestilence' ELSE 'Shadow Execution' END END;
odmg:=greatest(1,floor((10+o.level*2)*(1+oatk/10)*(0.85+random()*0.3)*(1+(o.attributes->>'pen')::numeric/500)*(1-least(0.65,((c.attributes->>'arm')::numeric+(c.attributes->>'res')::numeric)/(o.level*200)))*(CASE WHEN r%3=0 THEN 1.4 ELSE 1 END)));
IF random()<least(0.5,((o.attributes->>'lck')::numeric+(o.attributes->>'pre')::numeric)/200) THEN odmg:=odmg*2;ability:=ability||' · Critical';END IF;
IF random()<least(0.4,((c.attributes->>'agi')::numeric+(c.attributes->>'spd')::numeric)/300) THEN odmg:=0;END IF;
php:=greatest(0,php-odmg);ohp:=least(omax,ohp+floor(odmg*least(0.15,(o.attributes->>'lee')::numeric/1000))+(CASE WHEN o.class='Necromancer' AND r%3=0 THEN floor(odmg*0.08) ELSE 0 END));
log:=log||jsonb_build_array(jsonb_build_object('actor','enemy','ability',ability,'damage',odmg,'round',r,'playerHp',php,'enemyHp',ohp));END LOOP;
victory:=php>0 AND ohp=0;delta:=CASE WHEN victory THEN 20 ELSE -10 END;reward:=CASE WHEN victory THEN c.level*25 ELSE 0 END;c.honor:=greatest(0,c.honor+delta);c.gold:=c.gold+reward;c.arena_ready_at:=now()+interval '10 minutes';
result:=jsonb_build_object('title',CASE WHEN victory THEN 'Arena Victory' ELSE 'Arena Defeat' END,'victory',victory,'gold',reward,'xp',0,'honor',delta,'log',log,'maxHp',maxhp,'enemyMaxHp',omax,'opponent',jsonb_build_object('name',o.name,'class',o.class,'gender',o.gender,'race',o.race));
UPDATE public.characters SET gold=c.gold,honor=c.honor,arena_ready_at=c.arena_ready_at,bloodstones=c.bloodstones WHERE id=c.id;
INSERT INTO public.arena_duels(id,challenger_id,opponent_id,victory,honor_delta,gold_reward,result) VALUES(p_request,c.id,o.id,victory,delta,reward,result);
INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,'arena_duel',reward,c.bloodstones-stones);
RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'result',result);END; $$;
REVOKE ALL ON FUNCTION public.dawn_arena(uuid,uuid,boolean) FROM PUBLIC,anon;GRANT EXECUTE ON FUNCTION public.dawn_arena(uuid,uuid,boolean) TO authenticated;