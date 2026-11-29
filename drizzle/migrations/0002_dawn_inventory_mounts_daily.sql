ALTER TABLE public.characters ADD COLUMN inventory jsonb NOT NULL DEFAULT '[]', ADD COLUMN mount jsonb, ADD COLUMN daily_date date, ADD COLUMN daily_streak int NOT NULL DEFAULT 0, ADD COLUMN refill_date date, ADD COLUMN refill_count int NOT NULL DEFAULT 0, ADD COLUMN shop_date date, ADD COLUMN shop_sold jsonb NOT NULL DEFAULT '[]';
ALTER FUNCTION public.dawn_game(text,jsonb) RENAME TO dawn_core;
CREATE FUNCTION public.dawn_game(p_action text,p_payload jsonb DEFAULT '{}') RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE response jsonb; c public.characters; item jsonb; inv jsonb; idx int; cost int; stones int; k text; beforegold int; beforestones int; speed numeric; settings jsonb; result jsonb:='{}'; d date:=(now() AT TIME ZONE 'UTC')::date;
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to enter the world.'; END IF;
IF p_action IN ('state','create','mission','instant','complete','attribute','watch','cancel') THEN
 response:=public.dawn_core(p_action,p_payload);
 IF response->'character'='null'::jsonb THEN RETURN response; END IF;
 SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
 IF c.mount IS NOT NULL AND (c.mount->>'expires')::timestamptz<=now() THEN c.mount:=null; END IF;
 IF c.shop_date IS DISTINCT FROM d THEN c.shop_date:=d; c.shop_sold:='[]'; END IF;
 IF c.refill_date IS DISTINCT FROM d THEN c.refill_date:=d; c.refill_count:=0; END IF;
 IF p_action='mission' AND c.mount IS NOT NULL THEN
  speed:=(c.mount->>'speed')::numeric;
  c.activity:=jsonb_set(c.activity,'{ends}',to_jsonb(now()+((c.activity->>'ends')::timestamptz-now())*(1-speed)));
 END IF;
 UPDATE public.characters SET activity=c.activity,mount=c.mount,shop_date=c.shop_date,shop_sold=c.shop_sold,refill_date=c.refill_date,refill_count=c.refill_count WHERE id=c.id;
 RETURN jsonb_set(response,'{character}',to_jsonb(c));
END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Create your character first.'; END IF;
beforegold:=c.gold; beforestones:=c.bloodstones;
IF c.shop_date IS DISTINCT FROM d THEN c.shop_date:=d; c.shop_sold:='[]'; END IF;
IF c.refill_date IS DISTINCT FROM d THEN c.refill_date:=d; c.refill_count:=0; END IF;
IF p_action='refill' THEN
 IF c.refill_count>=3 THEN RAISE EXCEPTION 'Only three refills are allowed each day.'; END IF;
 IF c.bloodstones<5 THEN RAISE EXCEPTION 'A refill costs 5 Bloodstones.'; END IF;
 IF c.blood_energy=100 THEN RAISE EXCEPTION 'Blood Energy is already full.'; END IF;
 c.bloodstones:=c.bloodstones-5; c.blood_energy:=least(100,c.blood_energy+50); c.refill_count:=c.refill_count+1;
ELSIF p_action='point' THEN
 k:=p_payload->>'attribute'; IF k NOT IN ('str','agi','mag','vit','lck') THEN RAISE EXCEPTION 'Unknown attribute.'; END IF;
 IF c.attribute_points<1 THEN RAISE EXCEPTION 'No attribute points are available.'; END IF;
 c.attribute_points:=c.attribute_points-1; c.attributes:=jsonb_set(c.attributes,ARRAY[k],to_jsonb((c.attributes->>k)::int+1));
ELSIF p_action='mount' THEN
 k:=p_payload->>'mount'; cost:=CASE k WHEN 'Pale Mare' THEN 100 WHEN 'Shadow Direwolf' THEN 500 WHEN 'Winged Gargoyle' THEN 1500 WHEN 'Abyssal Nightmare' THEN 0 ELSE -1 END;
 stones:=CASE k WHEN 'Winged Gargoyle' THEN 1 WHEN 'Abyssal Nightmare' THEN 25 ELSE 0 END;
 IF cost<0 THEN RAISE EXCEPTION 'Unknown mount.'; END IF;
 IF c.gold<cost OR c.bloodstones<stones THEN RAISE EXCEPTION 'You cannot afford this mount.'; END IF;
 c.gold:=c.gold-cost; c.bloodstones:=c.bloodstones-stones;
 c.mount:=jsonb_build_object('name',k,'speed',(CASE k WHEN 'Pale Mare' THEN 0.1 WHEN 'Shadow Direwolf' THEN 0.2 WHEN 'Winged Gargoyle' THEN 0.3 ELSE 0.5 END),'expires',now()+interval '14 days');
ELSIF p_action='daily' THEN
 IF c.daily_date=d THEN RAISE EXCEPTION 'Today’s reward has already been claimed.'; END IF;
 c.daily_streak:=CASE WHEN c.daily_date=d-1 THEN c.daily_streak+1 ELSE 1 END; c.daily_date:=d;
 idx:=1+(c.daily_streak-1)%7;
 IF idx IN (1,4) THEN c.gold:=c.gold+c.level*25; END IF;
 IF idx=2 THEN c.blood_energy:=least(100,c.blood_energy+50); END IF;
 IF idx IN (3,6) THEN c.bloodstones:=c.bloodstones+2; END IF;
 IF idx=4 THEN c.xp:=c.xp+c.level*8; END IF;
 IF idx IN (5,7) THEN
  IF jsonb_array_length(c.inventory)>=15 THEN RAISE EXCEPTION 'Make room in your backpack first.'; END IF;
  item:=jsonb_build_object('id',gen_random_uuid(),'name','Crimson Signet','rarity','Crimson','slot','Ring','level',c.level,'bonus',c.level+3,'equipped',false,'sell',c.level*20);
  c.inventory:=c.inventory||jsonb_build_array(item);
 END IF;
 result:=jsonb_build_object('title','Daily reward · Day '||idx,'gold',c.gold-beforegold,'xp',(CASE WHEN idx=4 THEN c.level*8 ELSE 0 END));
ELSIF p_action='buy' THEN
 idx:=(p_payload->>'slot')::int; IF idx<0 OR idx>5 THEN RAISE EXCEPTION 'Unknown shop item.'; END IF;
 IF c.shop_sold @> jsonb_build_array(idx) THEN RAISE EXCEPTION 'This item has already been purchased.'; END IF;
 IF jsonb_array_length(c.inventory)>=15 THEN RAISE EXCEPTION 'Your backpack is full.'; END IF;
 cost:=c.level*(30+idx*15); IF c.gold<cost THEN RAISE EXCEPTION 'Not enough Gold.'; END IF;
 item:=jsonb_build_object('id',gen_random_uuid(),'name',(ARRAY['Ashen Blade','Gravekeeper’s Helm','Crimson Signet','Cryptwalker Boots','Nightbound Amulet','Cursed Relic'])[idx+1],'rarity',(CASE WHEN idx=5 THEN 'Cursed' WHEN idx=2 THEN 'Crimson' ELSE 'Ashen' END),'slot',(ARRAY['Main Hand','Head','Ring','Boots','Amulet','Off-Hand / Relic'])[idx+1],'level',c.level,'bonus',c.level+idx+1,'equipped',false,'sell',floor(cost*0.3));
 c.inventory:=c.inventory||jsonb_build_array(item); c.gold:=c.gold-cost; c.shop_sold:=c.shop_sold||jsonb_build_array(idx);
ELSIF p_action='refresh' THEN
 IF c.bloodstones<1 THEN RAISE EXCEPTION 'A refresh costs 1 Bloodstone.'; END IF; c.bloodstones:=c.bloodstones-1; c.shop_sold:='[]';
ELSIF p_action IN ('equip','sell') THEN
 SELECT ordinality::int-1,value INTO idx,item FROM jsonb_array_elements(c.inventory) WITH ORDINALITY WHERE value->>'id'=p_payload->>'id';
 IF item IS NULL THEN RAISE EXCEPTION 'This item is not in your backpack.'; END IF;
 IF p_action='sell' THEN
  IF item->>'rarity'<>'Ashen' AND COALESCE((p_payload->>'confirmed')::bool,false)=false THEN RAISE EXCEPTION 'Confirm the sale of this valuable item.'; END IF;
  IF (item->>'equipped')::bool THEN c.attributes:=jsonb_set(c.attributes,'{str}',to_jsonb((c.attributes->>'str')::int-(item->>'bonus')::int)); END IF;
  c.gold:=c.gold+(item->>'sell')::int; c.inventory:=c.inventory-idx;
 ELSE
  IF (item->>'level')::int>c.level THEN RAISE EXCEPTION 'Your level is too low.'; END IF;
  k:=item->>'slot'; inv:='[]';
  FOR item IN SELECT value FROM jsonb_array_elements(c.inventory) LOOP
   IF item->>'id'=p_payload->>'id' THEN
    c.attributes:=jsonb_set(c.attributes,'{str}',to_jsonb((c.attributes->>'str')::int+(CASE WHEN (item->>'equipped')::bool THEN -1 ELSE 1 END)*(item->>'bonus')::int));
    item:=jsonb_set(item,'{equipped}',to_jsonb(NOT (item->>'equipped')::bool));
   ELSIF item->>'slot'=k AND (item->>'equipped')::bool THEN
    c.attributes:=jsonb_set(c.attributes,'{str}',to_jsonb((c.attributes->>'str')::int-(item->>'bonus')::int)); item:=jsonb_set(item,'{equipped}','false');
   END IF;
   inv:=inv||jsonb_build_array(item);
  END LOOP; c.inventory:=inv;
 END IF;
ELSIF p_action='settings' THEN
 IF (p_payload->>'master')::int NOT BETWEEN 0 AND 100 OR (p_payload->>'music')::int NOT BETWEEN 0 AND 100 OR (p_payload->>'effects')::int NOT BETWEEN 0 AND 100 THEN RAISE EXCEPTION 'Volume must be between 0 and 100.'; END IF;
 settings:=jsonb_build_object('audio',(p_payload->>'audio')::bool,'master',(p_payload->>'master')::int,'music',(p_payload->>'music')::int,'effects',(p_payload->>'effects')::int);
 UPDATE public.profiles SET settings=settings WHERE id=auth.uid();
ELSE RAISE EXCEPTION 'Unknown game action.';
END IF;
WHILE c.level<150 AND c.xp>=floor(100*power(c.level,1.35)) LOOP c.xp:=c.xp-floor(100*power(c.level,1.35)); c.level:=c.level+1; c.attribute_points:=c.attribute_points+5; IF c.level%5=0 THEN c.bloodstones:=c.bloodstones+2; END IF; END LOOP;
UPDATE public.characters SET gold=c.gold,bloodstones=c.bloodstones,blood_energy=c.blood_energy,attributes=c.attributes,attribute_points=c.attribute_points,level=c.level,xp=c.xp,inventory=c.inventory,mount=c.mount,daily_date=c.daily_date,daily_streak=c.daily_streak,shop_date=c.shop_date,shop_sold=c.shop_sold,refill_date=c.refill_date,refill_count=c.refill_count WHERE id=c.id;
INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,p_action,c.gold-beforegold,c.bloodstones-beforestones);
RETURN jsonb_build_object('character',to_jsonb(c),'result',result,'serverTime',now());
END; $$;
REVOKE ALL ON FUNCTION public.dawn_game(text,jsonb) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.dawn_game(text,jsonb) TO authenticated;
ALTER FUNCTION public.dawn_battle() RENAME TO dawn_combat;
CREATE FUNCTION public.dawn_battle() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE response jsonb; c public.characters; item jsonb;
BEGIN
response:=public.dawn_combat();
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF (response->'result'->>'victory')::bool AND random()<0.25 AND jsonb_array_length(c.inventory)<15 THEN
 item:=jsonb_build_object('id',gen_random_uuid(),'name','Ashen Signet','rarity','Ashen','slot','Ring','level',c.level,'bonus',c.level+2,'equipped',false,'sell',c.level*10);
 c.inventory:=c.inventory||jsonb_build_array(item); UPDATE public.characters SET inventory=c.inventory WHERE id=c.id;
 response:=jsonb_set(response,'{result,loot}',item);
END IF;
RETURN jsonb_set(response,'{character}',to_jsonb(c));
END; $$;
REVOKE ALL ON FUNCTION public.dawn_battle() FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.dawn_battle() TO authenticated;