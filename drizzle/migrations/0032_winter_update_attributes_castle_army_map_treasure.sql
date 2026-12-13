ALTER TABLE public.castles ADD COLUMN IF NOT EXISTS army jsonb NOT NULL DEFAULT '{"vampire":0,"werewolf":0}'::jsonb;

CREATE OR REPLACE FUNCTION public.dawn_attribute_group(p text) RETURNS text[] LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $g$ SELECT CASE p WHEN 'strength' THEN ARRAY['str','pen'] WHEN 'dexterity' THEN ARRAY['agi','spd','pre'] WHEN 'intelligence' THEN ARRAY['mag','wis'] WHEN 'constitution' THEN ARRAY['vit','arm','res'] WHEN 'luck' THEN ARRAY['lck','lee'] END $g$;

CREATE OR REPLACE FUNCTION public.dawn_core(p_action text, p_payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE c public.characters; grp text[]; s text; lean numeric; ticks int; cost int; k text; p int; mins int; mult int; gm int; title text; oldgold int; oldstones int; rxp int:=0; rgold int:=0; result jsonb:='{}';
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to enter the world.'; END IF;
IF p_action='create' THEN
 INSERT INTO public.characters(user_id,name,race,class,gender,bloodstones) VALUES(auth.uid(),p_payload->>'name',p_payload->>'race',p_payload->>'class',p_payload->>'gender',15) RETURNING * INTO c;
 RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now());
END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF NOT FOUND THEN RETURN jsonb_build_object('character',null,'serverTime',now()); END IF;
oldgold:=c.gold; oldstones:=c.bloodstones;
ticks:=greatest(0,floor(extract(epoch FROM now()-c.energy_updated_at)/300)::int);
IF c.energy_date IS DISTINCT FROM (now() AT TIME ZONE 'Europe/Athens')::date THEN c.energy_date:=(now() AT TIME ZONE 'Europe/Athens')::date; c.blood_energy:=100; c.energy_updated_at:=now(); ticks:=0; END IF;
IF c.blood_energy=100 THEN c.energy_updated_at:=now(); ELSIF ticks>0 THEN c.blood_energy:=least(100,c.blood_energy+ticks); c.energy_updated_at:=c.energy_updated_at+ticks*interval '5 minutes'; END IF;
IF p_action='mission' THEN
 IF c.activity IS NOT NULL THEN RAISE EXCEPTION 'Finish your current activity first.'; END IF;
 p:=(p_payload->>'id')::int;
 IF p NOT IN (1,2,3) THEN RAISE EXCEPTION 'Unknown mission.'; END IF;
 lean:=CASE p_payload->>'lean' WHEN 'gold' THEN 1.5 WHEN 'xp' THEN 0.6 ELSE 1 END; mins:=p*5; mult:=CASE p WHEN 1 THEN 12 WHEN 2 THEN 20 ELSE 32 END; gm:=CASE p WHEN 1 THEN 6 WHEN 2 THEN 11 ELSE 17 END;
 title:=CASE WHEN p_payload->>'name' ~ '^[A-Za-z’ -]{3,60}$' THEN p_payload->>'name' WHEN p=1 THEN 'Hunt the Inquisition Scout' WHEN p=2 THEN 'Clear the Forgotten Crypt' ELSE 'Raid the Alchemist’s Carriage' END;
 IF c.blood_energy<mins THEN RAISE EXCEPTION 'Not enough Blood Energy.'; END IF;
 c.blood_energy:=c.blood_energy-mins; c.activity:=jsonb_build_object('type','mission','name',title,'id',p,'look',CASE WHEN p_payload->>'look' ~ '^[0-9]{1,2}$' AND (p_payload->>'look')::int<36 THEN (p_payload->>'look')::int ELSE p-1 END,'ends',now()+mins*interval '1 minute','xp',floor(c.level*mult*(CASE lean WHEN 1.5 THEN 0.6 WHEN 0.6 THEN 1.5 ELSE 1 END))::int,'gold',20+floor(public.dawn_gold_scale(c.level)*gm*5*lean*(CASE WHEN c.race='Human' THEN 1.03 ELSE 1 END)));
ELSIF p_action='instant' THEN
 IF c.activity->>'type' IS DISTINCT FROM 'mission' THEN RAISE EXCEPTION 'No mission is active.'; END IF;
 cost:=greatest(0,ceil(extract(epoch FROM (c.activity->>'ends')::timestamptz-now())/300)::int);
 IF c.hearts<cost THEN RAISE EXCEPTION 'Not enough Hearts.'; END IF;
 UPDATE public.characters SET hearts=hearts-cost WHERE id=c.id; c.hearts:=c.hearts-cost; c.activity:=jsonb_set(c.activity,'{ends}',to_jsonb(now()));
ELSIF p_action='watch' THEN
 IF c.activity IS NOT NULL THEN RAISE EXCEPTION 'Finish your current activity first.'; END IF;
 IF coalesce(p_payload->>'hours','') !~ '^(10|[1-9])$' THEN RAISE EXCEPTION 'Choose 1 to 10 whole hours.'; END IF; p:=(p_payload->>'hours')::int; IF coalesce(p_payload->>'post','watch') NOT IN ('watch','toilet') THEN RAISE EXCEPTION 'Unknown guard post.'; END IF;
 c.activity:=jsonb_build_object('type','watch','name',CASE WHEN p_payload->>'post'='toilet' THEN 'Guarding the Inn toilet' ELSE 'The Night Watch' END,'ends',now()+p*interval '1 hour','gold',floor(public.dawn_gold_scale(c.level)*35*p)::int);
ELSIF p_action='cancel' THEN
 IF c.activity->>'type' IS DISTINCT FROM 'watch' THEN RAISE EXCEPTION 'Only a watch shift can be abandoned.'; END IF; c.activity:=null;
ELSIF p_action='complete' THEN
 IF c.activity IS NULL THEN RAISE EXCEPTION 'Already collected.'; END IF;
 IF (c.activity->>'ends')::timestamptz>now() THEN RAISE EXCEPTION 'This activity is not finished.'; END IF;
 IF c.activity->>'type'='mission' THEN RAISE EXCEPTION 'Use battle completion for missions.'; END IF;
 rgold:=(c.activity->>'gold')::int; result:=jsonb_build_object('title','Shift complete','gold',rgold,'xp',0); c.activity:=null;
ELSIF p_action='attribute' THEN
 k:=p_payload->>'attribute'; grp:=public.dawn_attribute_group(k); IF grp IS NULL THEN RAISE EXCEPTION 'Unknown attribute.'; END IF;
 p:=coalesce((c.bought->>grp[1])::int,0); cost:=least(100000000,(floor(5*power(1.12,least(p,130)))+p*2)*2);
 IF c.gold<cost THEN RAISE EXCEPTION 'Not enough Gold.'; END IF;
 c.gold:=c.gold-cost;
 FOREACH s IN ARRAY grp LOOP c.attributes:=jsonb_set(c.attributes,ARRAY[s],to_jsonb(coalesce((c.attributes->>s)::int,10)+1)); c.bought:=jsonb_set(c.bought,ARRAY[s],to_jsonb(coalesce((c.bought->>s)::int,0)+1)); END LOOP;
ELSIF p_action<>'state' THEN RAISE EXCEPTION 'Unknown action.';
END IF;
c.gold:=c.gold+rgold; c.xp:=c.xp+rxp;
UPDATE public.characters SET gold=c.gold,bloodstones=c.bloodstones,blood_energy=c.blood_energy,energy_updated_at=c.energy_updated_at,energy_date=c.energy_date,attributes=c.attributes,bought=c.bought,activity=c.activity WHERE id=c.id;
IF p_action<>'state' THEN INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,p_action,c.gold-oldgold,c.bloodstones-oldstones); END IF;
RETURN jsonb_build_object('character',to_jsonb(c),'result',result,'serverTime',now());
EXCEPTION WHEN unique_violation THEN RAISE EXCEPTION 'That name is taken, or you already have a character.';
END; $function$;

CREATE OR REPLACE FUNCTION public.dawn_game(p_action text, p_payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE response jsonb; c public.characters; grp text[]; s text; item jsonb; inv jsonb; idx int; cost int; stones int; k text; beforegold int; beforestones int; speed numeric; settings jsonb; result jsonb:='{}'; d date:=(now() AT TIME ZONE 'Europe/Athens')::date;
BEGIN
IF p_action IN ('buy','magicbuy','refresh') THEN RAISE EXCEPTION 'Visit the class equipment collection.'; END IF; IF p_action='daily' THEN RAISE EXCEPTION 'Claim today’s gift on the daily board.'; END IF; IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to enter the world.'; END IF;
IF p_action IN ('equip','sell','gearbuy') THEN RETURN public.dawn_loadout(p_action,p_payload); END IF;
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
 IF c.refill_count<2 THEN
  IF c.blood_energy>50 THEN RAISE EXCEPTION 'Use Blood until 50 or less before a free refill.'; END IF;
  c.blood_energy:=least(100,c.blood_energy+50); c.refill_count:=c.refill_count+1;
 ELSE
  IF c.blood_energy>=100 THEN RAISE EXCEPTION 'Blood Energy is already full.'; END IF;
  IF c.bloodstones<1 THEN RAISE EXCEPTION 'A refill now costs 1 Red Petal.'; END IF;
  c.bloodstones:=c.bloodstones-1; c.blood_energy:=least(100,c.blood_energy+20);
 END IF;
ELSIF p_action='point' THEN
 k:=p_payload->>'attribute'; grp:=public.dawn_attribute_group(k); IF grp IS NULL THEN RAISE EXCEPTION 'Unknown attribute.'; END IF;
 IF c.attribute_points<1 THEN RAISE EXCEPTION 'No attribute points are available.'; END IF;
 c.attribute_points:=c.attribute_points-1; FOREACH s IN ARRAY grp LOOP c.attributes:=jsonb_set(c.attributes,ARRAY[s],to_jsonb(coalesce((c.attributes->>s)::int,10)+1)); END LOOP;
ELSIF p_action='mount' THEN
 k:=p_payload->>'mount'; cost:=CASE k WHEN 'Pale Mare' THEN 10000 WHEN 'Shadow Direwolf' THEN 20000 WHEN 'Winged Gargoyle' THEN 35000 WHEN 'Abyssal Nightmare' THEN 50000 ELSE -1 END;
 stones:=CASE k WHEN 'Winged Gargoyle' THEN 5 WHEN 'Abyssal Nightmare' THEN 25 ELSE 0 END;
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
  IF jsonb_array_length(c.inventory)>=10 THEN RAISE EXCEPTION 'Make room in your backpack first.'; END IF;
  item:=jsonb_build_object('id',gen_random_uuid(),'name','Crimson Signet','rarity','Crimson','slot','Ring','level',c.level,'bonus',c.level+3,'equipped',false,'sell',c.level*20);
  c.inventory:=c.inventory||jsonb_build_array(item);
 END IF;
 result:=jsonb_build_object('title','Daily reward · Day '||idx,'gold',c.gold-beforegold,'xp',(CASE WHEN idx=4 THEN c.level*8 ELSE 0 END));
ELSIF p_action='buy' THEN
 idx:=(p_payload->>'slot')::int; IF idx<0 OR idx>5 THEN RAISE EXCEPTION 'Unknown shop item.'; END IF;
 IF c.shop_sold @> jsonb_build_array(idx) THEN RAISE EXCEPTION 'This item has already been purchased.'; END IF;
 IF jsonb_array_length(c.inventory)>=10 THEN RAISE EXCEPTION 'Your backpack is full.'; END IF;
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
  IF (item->>'equipped')::bool THEN c.attributes:=jsonb_set(c.attributes,ARRAY[coalesce(item->>'stat','str')],to_jsonb((c.attributes->>coalesce(item->>'stat','str'))::int-(item->>'bonus')::int)); END IF;
  c.gold:=c.gold+(item->>'sell')::int; c.inventory:=c.inventory-idx;
 ELSE
  IF (item->>'level')::int>c.level THEN RAISE EXCEPTION 'Your level is too low.'; END IF;
  k:=item->>'slot'; inv:='[]';
  FOR item IN SELECT value FROM jsonb_array_elements(c.inventory) LOOP
   IF item->>'id'=p_payload->>'id' THEN
    c.attributes:=jsonb_set(c.attributes,ARRAY[coalesce(item->>'stat','str')],to_jsonb((c.attributes->>coalesce(item->>'stat','str'))::int+(CASE WHEN (item->>'equipped')::bool THEN -1 ELSE 1 END)*(item->>'bonus')::int));
    item:=jsonb_set(item,'{equipped}',to_jsonb(NOT (item->>'equipped')::bool));
   ELSIF item->>'slot'=k AND (item->>'equipped')::bool THEN
    c.attributes:=jsonb_set(c.attributes,ARRAY[coalesce(item->>'stat','str')],to_jsonb((c.attributes->>coalesce(item->>'stat','str'))::int-(item->>'bonus')::int)); item:=jsonb_set(item,'{equipped}','false');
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
WHILE c.xp>=floor(40*power(c.level,1.4)) LOOP c.xp:=c.xp-floor(40*power(c.level,1.4)); c.level:=c.level+1; c.attribute_points:=c.attribute_points+5; IF c.level%5=0 THEN c.bloodstones:=c.bloodstones+2; END IF; END LOOP;
UPDATE public.characters SET gold=c.gold,bloodstones=c.bloodstones,blood_energy=c.blood_energy,attributes=c.attributes,attribute_points=c.attribute_points,level=c.level,xp=c.xp,inventory=c.inventory,mount=c.mount,daily_date=c.daily_date,daily_streak=c.daily_streak,shop_date=c.shop_date,shop_sold=c.shop_sold,refill_date=c.refill_date,refill_count=c.refill_count WHERE id=c.id;
INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,p_action,c.gold-beforegold,c.bloodstones-beforestones);
RETURN jsonb_build_object('character',to_jsonb(c),'result',result,'serverTime',now());
END; $function$;

CREATE OR REPLACE FUNCTION public.dawn_combat()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE c public.characters; php int; maxhp int; ehp int; enemymax int; r int:=0; dmg int; edmg int; ability text; log jsonb:='[]'; victory bool; rxp int; rgold int; oldstones int; crit numeric; dodge numeric; primary_stat int; poison int:=0; poisoned int:=0; poison_total int:=0; cap int; enemykind text; resist numeric; equipped_bonus int:=0;
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to fight.'; END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF NOT FOUND OR c.activity->>'type' IS DISTINCT FROM 'mission' THEN RAISE EXCEPTION 'This mission has already been completed.'; END IF;
IF (c.activity->>'ends')::timestamptz>now() THEN RAISE EXCEPTION 'Your mission is still underway.'; END IF;
c.attributes:=public.dawn_effective_attributes(c.attributes,c.potion_buffs);
maxhp:=(c.attributes->>'vit')::int*5*(c.level+1);
IF c.class='Bloodwarrior' THEN maxhp:=floor(maxhp*1.05); END IF;
IF c.race='Human' THEN maxhp:=floor(maxhp*1.05); ELSIF c.race='Elf' THEN maxhp:=floor(maxhp*0.95); END IF;
php:=maxhp; enemymax:=CASE WHEN c.activity ? 'stage' THEN floor(8.19*(12+4*(c.activity->>'stage')::numeric)*(2.6+0.8*(c.activity->>'stage')::numeric)) ELSE floor((80+c.level*20)*(1+coalesce((c.activity->>'monster')::numeric,0)*0.12)*power(c.level::float8,0.08::float8)) END; ehp:=enemymax; cap:=floor(enemymax*0.10);
primary_stat:=CASE c.class WHEN 'Bloodwarrior' THEN (c.attributes->>'str')::int WHEN 'Necromancer' THEN (c.attributes->>'mag')::int WHEN 'Plague Bringer' THEN floor(((c.attributes->>'mag')::numeric+(c.attributes->>'wis')::numeric)/2) ELSE (c.attributes->>'agi')::int END;
crit:=least(0.50,(c.attributes->>'pre')::numeric/1000+((c.attributes->>'lck')::numeric*5/(c.level*2))/100);
dodge:=least(0.35,(c.attributes->>'spd')::numeric/1000+(c.attributes->>'agi')::numeric/(c.level*12)/100);
IF c.race='Elf' THEN dodge:=dodge+0.04; END IF;
IF c.class='Shadow Assassin' THEN crit:=crit+0.05; dodge:=dodge+0.05; END IF;
WHILE php>0 AND ehp>0 AND r<100 LOOP
 r:=r+1; ability:='Attack';
 IF poisoned>0 AND poison_total<cap THEN
  poison:=least(floor(enemymax*0.05),cap-poison_total); poison_total:=poison_total+poison; ehp:=greatest(0,ehp-poison); poisoned:=poisoned-1;
  log:=log||jsonb_build_array(jsonb_build_object('actor','player','ability','Poison','damage',poison,'round',r,'playerHp',php,'enemyHp',ehp));
 END IF;
 IF ehp<=0 THEN EXIT; END IF;
 dmg:=greatest(1,floor((10+c.level*2)*(1+primary_stat/10.0)*0.9*(1+greatest(0,r-4)*0.15)));
 IF c.class IN ('Bloodwarrior','Necromancer') THEN dmg:=floor(dmg*1.08); END IF;
 IF c.class='Plague Bringer' AND poisoned>0 THEN dmg:=floor(dmg*1.08); END IF;
 IF r%3=0 THEN
  ability:=CASE c.class WHEN 'Bloodwarrior' THEN 'Blood Cleave' WHEN 'Necromancer' THEN 'Soul Drain' WHEN 'Plague Bringer' THEN 'Pestilence' ELSE 'Shadow Execution' END;
  dmg:=floor(dmg*(CASE c.class WHEN 'Bloodwarrior' THEN 1.5 WHEN 'Necromancer' THEN 1.2 WHEN 'Shadow Assassin' THEN 1.75 ELSE 1 END));
  IF c.class='Plague Bringer' THEN poisoned:=3; END IF;
  IF c.class='Necromancer' THEN php:=least(maxhp,php+floor(dmg*0.08)); END IF;
  IF c.class='Bloodwarrior' AND random()<0.2 THEN php:=least(maxhp,php+floor(maxhp*0.05)); END IF;
 END IF;
 IF random()<least(0.75,crit+(CASE WHEN ability='Shadow Execution' THEN 0.2 ELSE 0 END)) THEN
  dmg:=floor(dmg*(CASE c.race WHEN 'Vampire' THEN 2.15 WHEN 'Human' THEN 1.9 ELSE 2 END)); ability:=ability||' · Critical';
 END IF;
 dmg:=floor(dmg*(1+(c.attributes->>'pen')::numeric/500)); IF c.race='Spirit' THEN dmg:=greatest(1,floor(dmg*0.95)); END IF; php:=least(maxhp,php+floor(dmg*least(0.17,(c.attributes->>'lee')::numeric/1000+(CASE WHEN c.race='Vampire' THEN 0.02 ELSE 0 END)))); ehp:=greatest(0,ehp-dmg); log:=log||jsonb_build_array(jsonb_build_object('actor','player','ability',ability,'damage',dmg,'round',r,'playerHp',php,'enemyHp',ehp));
 IF ehp>0 THEN
  resist:=least(0.5,(c.attributes->>'str')::numeric/(c.level*200));
  IF (c.activity->>'id')::int=2 THEN resist:=least(0.5,(c.attributes->>'mag')::numeric/(c.level*200)+(CASE WHEN c.race='Spirit' THEN 0.03 ELSE 0 END)); END IF;
  resist:=least(0.65,resist+(c.attributes->>'arm')::numeric/(c.level*200)+(c.attributes->>'res')::numeric/(c.level*300)+(CASE WHEN c.race='Spirit' THEN 0.05 ELSE 0 END)); edmg:=greatest(1,floor((CASE WHEN c.activity ? 'stage' THEN 0.625*(13+6*(c.activity->>'stage')::numeric)*(2+2*(c.activity->>'stage')::numeric) ELSE (9+c.level*2)*(1+coalesce((c.activity->>'monster')::numeric,0)*0.08)*power(c.level::float8,0.08::float8) END)*(0.8+random()*0.4)*(1-resist)*(1+greatest(0,r-4)*0.15)));
  IF c.race='Vampire' THEN edmg:=ceil(edmg*1.05)::int; END IF;
  IF random()<least(0.4,dodge) THEN edmg:=0; END IF;
  php:=greatest(0,php-edmg); log:=log||jsonb_build_array(jsonb_build_object('actor','enemy','ability',(CASE WHEN edmg=0 THEN 'Dodged' ELSE 'Attack' END),'damage',edmg,'round',r,'playerHp',php,'enemyHp',ehp));
 END IF;
END LOOP;
victory:=php>0 AND ehp=0;
rxp:=CASE WHEN victory THEN (c.activity->>'xp')::int ELSE floor((c.activity->>'xp')::int*0.25) END;
rgold:=CASE WHEN victory THEN floor((c.activity->>'gold')::numeric*(1+coalesce((SELECT g.level FROM public.coven_members m JOIN public.covens g ON g.id=m.coven_id WHERE m.character_id=c.id),0)*0.02)) ELSE 0 END;
IF extract(dow FROM now() AT TIME ZONE 'UTC') IN (0,6) THEN rxp:=floor(rxp*1.15); rgold:=floor(rgold*1.15); END IF;
oldstones:=c.bloodstones; c.gold:=c.gold+rgold; c.xp:=c.xp+rxp;
WHILE c.xp>=floor(40*power(c.level,1.4)) LOOP
 c.xp:=c.xp-floor(40*power(c.level,1.4)); c.level:=c.level+1; c.attribute_points:=c.attribute_points+5;
 IF c.level%5=0 THEN c.bloodstones:=c.bloodstones+2; END IF;
END LOOP;
c.activity:=null; c.completed_missions:=c.completed_missions+1;
UPDATE public.characters SET gold=c.gold,xp=c.xp,level=c.level,attribute_points=c.attribute_points,bloodstones=c.bloodstones,activity=null,completed_missions=c.completed_missions WHERE id=c.id;
INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,'mission_result',rgold,c.bloodstones-oldstones);
UPDATE public.characters SET potion_buffs=coalesce((SELECT jsonb_object_agg(key,jsonb_set(value,'{remaining}',to_jsonb(greatest(0,(value->>'remaining')::integer-1)))) FROM jsonb_each(potion_buffs)),'{}') WHERE id=c.id;SELECT * INTO c FROM public.characters WHERE id=c.id;RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'result',jsonb_build_object('victory',victory,'title',(CASE WHEN victory THEN 'Victory' ELSE 'Defeat' END),'gold',rgold,'fee',0,'xp',rxp,'log',log,'maxHp',maxhp,'enemyMaxHp',enemymax));
END; $function$;

CREATE OR REPLACE FUNCTION public.dawn_heart_drop()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
 IF NEW.action IN ('mission_result','hunt','arena_duel') AND NEW.gold_delta>0 AND random()<(CASE WHEN extract(dow FROM now() AT TIME ZONE 'UTC') IN (0,6) THEN 0.65 ELSE 0.45 END) THEN
  UPDATE public.characters SET hearts=hearts+1+floor(random()*3)::int WHERE id=NEW.character_id;
 END IF;
 RETURN NEW;
END; $function$;

CREATE OR REPLACE FUNCTION public.dawn_arena(p_opponent uuid, p_request uuid, p_bypass boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
IF c.arena_ready_at>now() THEN IF NOT p_bypass THEN RAISE EXCEPTION 'The Arena cooldown is ten minutes.'; END IF;IF c.bloodstones<1 THEN RAISE EXCEPTION 'A cooldown bypass costs one Red Petal.';END IF;c.bloodstones:=c.bloodstones-1;END IF;
c.attributes:=public.dawn_effective_attributes(c.attributes,c.potion_buffs);o.attributes:=public.dawn_effective_attributes(o.attributes,o.potion_buffs);maxhp:=greatest(1,(c.attributes->>'vit')::integer*5*(c.level+1));omax:=greatest(1,(o.attributes->>'vit')::integer*5*(o.level+1));IF c.class='Bloodwarrior' THEN maxhp:=floor(maxhp*1.05);END IF;IF o.class='Bloodwarrior' THEN omax:=floor(omax*1.05);END IF;php:=maxhp;ohp:=omax;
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
victory:=php>0 AND ohp=0;delta:=CASE WHEN victory THEN 20 ELSE -10 END;reward:=CASE WHEN victory THEN floor(public.dawn_gold_scale(c.level)*25*(CASE WHEN extract(dow FROM now() AT TIME ZONE 'UTC') IN (0,6) THEN 1.15 ELSE 1 END))::int ELSE 0 END;c.honor:=greatest(0,c.honor+delta);c.gold:=c.gold+reward;c.arena_ready_at:=now()+interval '10 minutes';
result:=jsonb_build_object('title',CASE WHEN victory THEN 'Arena Victory' ELSE 'Arena Defeat' END,'victory',victory,'gold',reward,'xp',0,'honor',delta,'log',log,'maxHp',maxhp,'enemyMaxHp',omax,'opponent',jsonb_build_object('name',o.name,'class',o.class,'gender',o.gender,'race',o.race));
UPDATE public.characters SET gold=c.gold,honor=c.honor,arena_ready_at=c.arena_ready_at,bloodstones=c.bloodstones WHERE id=c.id;
INSERT INTO public.arena_duels(id,challenger_id,opponent_id,victory,honor_delta,gold_reward,result) VALUES(p_request,c.id,o.id,victory,delta,reward,result);
INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,'arena_duel',reward,c.bloodstones-stones);
UPDATE public.characters SET potion_buffs=coalesce((SELECT jsonb_object_agg(key,jsonb_set(value,'{remaining}',to_jsonb(greatest(0,(value->>'remaining')::integer-1)))) FROM jsonb_each(potion_buffs)),'{}') WHERE id=c.id;SELECT * INTO c FROM public.characters WHERE id=c.id;RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'result',result);END; $function$;

CREATE OR REPLACE FUNCTION public.dawn_catacomb(p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE c public.characters; s int; e int;
names text[]:=ARRAY['Inquisition Scout','Crypt Wraith','Vampire Raider','Plague Ghoul','Grave Knight','Abyssal Demon','Stone Gargoyle','Mourning Banshee','Bone Bishop','Blackwood Werewolf','Thorn Witch','Crimson Executioner','Mire Horror','Vampire Revenant','Widow Queen','Frostbound Soldier','Bone Serpent','Elder Demon','Crimson Gargoyle','Veiled Countess','Plague Surgeon','Wolfbound Knight','Thorn Revenant','Ashlord','Grave Hound','Hollow Nun','Cursed Scarecrow','Drowned Sailor','Carrion Harpy','Night Hag','Rotting Ogre','Iron Maiden','Lich Scholar','Blood Baron','Bat Swarm','Dawnbreaker Seraph'];
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to enter the world.'; END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Create a character first.'; END IF;
s:=c.catacomb_stage;
IF (p_payload->>'slot') IS NULL OR (p_payload->>'slot')::numeric<>s THEN RAISE EXCEPTION 'That enemy is not next on your path.'; END IF;
IF s>=100 THEN RAISE EXCEPTION 'You have conquered all one hundred stages of the Catacombs.'; END IF;
IF c.activity IS NOT NULL THEN RAISE EXCEPTION 'Finish your current activity first.'; END IF;
IF c.blood_energy<10 THEN RAISE EXCEPTION 'Not enough Blood Energy.'; END IF;
e:=1+2*s;
c.blood_energy:=c.blood_energy-10;
c.activity:=jsonb_build_object('type','mission','id',2,'monster',s%36,'stage',s,'name',names[s%36+1]||CASE WHEN s>=36 THEN ' · Depth '||(s/36+1) ELSE '' END,'started',now(),'ends',now()+least(300,60+s*10)*interval '1 second','xp',floor(20*power(e::float8,1.4::float8))::int,'gold',floor((40+60*power(e::float8,0.7::float8))*(CASE WHEN c.race='Human' THEN 1.03 ELSE 1 END))::int);
UPDATE public.characters SET blood_energy=c.blood_energy,activity=c.activity WHERE id=c.id;
INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,'hunt',0,0);
RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'result','{}'::jsonb);
END $function$;

CREATE OR REPLACE FUNCTION public.dawn_battle()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE response jsonb;c public.characters;item jsonb;monster integer;stage integer;tier integer;idx integer;roll numeric; BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to fight.'; END IF;
SELECT coalesce((activity->>'monster')::integer,(activity->>'look')::integer,(activity->>'id')::integer-1),(activity->>'stage')::integer INTO monster,stage FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
response:=public.dawn_combat();
IF stage IS NOT NULL AND (response->'result'->>'victory')::boolean THEN UPDATE public.characters SET bloodstones=bloodstones+(CASE WHEN catacomb_stage<=stage AND (stage+1)%10=0 THEN 5 ELSE 0 END),catacomb_stage=greatest(catacomb_stage,stage+1) WHERE user_id=auth.uid(); END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF (response->'result'->>'victory')::boolean AND (stage IS NOT NULL OR random()<0.30) AND jsonb_array_length(c.inventory)<10 THEN
roll:=random();tier:=CASE WHEN c.level>=25 AND roll<0.03 THEN 3 WHEN c.level>=12 AND roll<0.12 THEN 2 WHEN c.level>=5 AND roll<0.35 THEN 1 ELSE 0 END;
SELECT catalog_id,definition INTO idx,item FROM public.gear_catalog WHERE (definition->>'requiredLevel')::integer<=c.level AND (definition->>'tier')::integer=tier ORDER BY random() LIMIT 1; IF item IS NULL THEN RAISE EXCEPTION 'No eligible class equipment'; END IF;
item:=item||jsonb_build_object('id',gen_random_uuid(),'rarity',(ARRAY['Common','Uncommon','Rare','Epic'])[tier+1],'level',c.level,'bonus',c.level+1+tier*2,'equipped',false,'sell',c.level*15);
c.inventory:=c.inventory||jsonb_build_array(item);UPDATE public.characters SET inventory=c.inventory WHERE id=c.id;response:=jsonb_set(response,'{result,loot}',item);END IF;
response:=jsonb_set(response,'{result,monster}',to_jsonb(coalesce(monster,0)));
IF stage IS NOT NULL THEN response:=jsonb_set(response,'{result,stage}',to_jsonb(stage)); END IF;
RETURN jsonb_set(response,'{character}',to_jsonb(c));END $function$;

CREATE OR REPLACE FUNCTION public.dawn_castle(p_action text, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE c public.characters; k public.castles; n int; kind text; want text; vamp int; wolf int; b text; lvl int; nxt int; cw int; cs int; cg int; secs int; cap int; rate float8; hours float8; acc int; gain int; res text; cost int; remaining float8; beforegold int; beforestones int; bw int; bs int; bg int; ends timestamptz; result jsonb:='{}'::jsonb; finish boolean:=false;
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to enter the world.'; END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Create a character first.'; END IF;
INSERT INTO public.castles(character_id) VALUES(c.id) ON CONFLICT DO NOTHING;
SELECT * INTO k FROM public.castles WHERE character_id=c.id FOR UPDATE;
beforegold:=c.gold; beforestones:=c.bloodstones;
IF p_action='castlefinish' THEN
 IF k.construction IS NULL OR (k.construction->>'ends')::timestamptz<=now() THEN RAISE EXCEPTION 'Nothing is under construction.'; END IF;
 remaining:=extract(epoch FROM (k.construction->>'ends')::timestamptz-now());
 cost:=greatest(1,ceil(remaining/300.0)::int);
 IF c.bloodstones<cost THEN RAISE EXCEPTION 'Not enough Petals.'; END IF;
 c.bloodstones:=c.bloodstones-cost; finish:=true;
END IF;
IF k.construction IS NOT NULL AND (finish OR (k.construction->>'ends')::timestamptz<=now()) THEN
 b:=k.construction->>'building'; ends:=CASE WHEN finish THEN now() ELSE (k.construction->>'ends')::timestamptz END;
 lvl:=COALESCE((k.buildings->>b)::int,0)+1;
 k.buildings:=jsonb_set(k.buildings,ARRAY[b],to_jsonb(lvl));
 IF lvl=1 THEN
  IF b='lumber' THEN k.wood_at:=ends; ELSIF b='quarry' THEN k.stone_at:=ends; ELSIF b='vault' THEN k.gold_at:=ends; ELSIF b='academy' THEN k.xp_at:=ends; END IF;
 END IF;
 k.construction:=NULL;
END IF;
cap:=300+400*COALESCE((k.buildings->>'store')::int,0);
IF p_action IN ('castle','castlefinish') THEN
 NULL;
ELSIF p_action='castlegather' THEN
 res:=p_payload->>'resource';
 IF res IS NULL OR res NOT IN ('wood','stone') THEN RAISE EXCEPTION 'Choose Wood or Stone.'; END IF;
 IF c.blood_energy<5 THEN RAISE EXCEPTION 'Not enough Blood Energy.'; END IF;
 gain:=12+4*COALESCE((k.buildings->>(CASE WHEN res='wood' THEN 'lumber' ELSE 'quarry' END))::int,0);
 IF res='wood' THEN
  IF k.wood>=cap THEN RAISE EXCEPTION 'Your Storehouse is full.'; END IF;
  gain:=least(gain,cap-k.wood); k.wood:=k.wood+gain;
 ELSE
  IF k.stone>=cap THEN RAISE EXCEPTION 'Your Storehouse is full.'; END IF;
  gain:=least(gain,cap-k.stone); k.stone:=k.stone+gain;
 END IF;
 c.blood_energy:=c.blood_energy-5;
 result:=jsonb_build_object('gain',jsonb_build_object('kind',res,'amount',gain));
ELSIF p_action='castlecollect' THEN
 b:=p_payload->>'building';
 IF b IS NULL OR b NOT IN ('lumber','quarry','vault','academy') THEN RAISE EXCEPTION 'Nothing to collect there.'; END IF;
 lvl:=COALESCE((k.buildings->>b)::int,0);
 IF lvl<1 THEN RAISE EXCEPTION 'Build it first.'; END IF;
 rate:=CASE b WHEN 'lumber' THEN 30*lvl WHEN 'quarry' THEN 30*lvl WHEN 'vault' THEN 10*lvl*public.dawn_gold_scale(c.level) ELSE 2*lvl*c.level END;
 ends:=CASE b WHEN 'lumber' THEN k.wood_at WHEN 'quarry' THEN k.stone_at WHEN 'vault' THEN k.gold_at ELSE k.xp_at END;
 hours:=least(8.0,greatest(0.0,extract(epoch FROM now()-ends)/3600.0));
 acc:=floor(rate*hours)::int;
 IF acc<1 THEN RAISE EXCEPTION 'Nothing to collect yet.'; END IF;
 gain:=acc;
 IF b='lumber' THEN
  gain:=least(acc,cap-k.wood); IF gain<1 THEN RAISE EXCEPTION 'Your Storehouse is full.'; END IF; k.wood:=k.wood+gain;
 ELSIF b='quarry' THEN
  gain:=least(acc,cap-k.stone); IF gain<1 THEN RAISE EXCEPTION 'Your Storehouse is full.'; END IF; k.stone:=k.stone+gain;
 ELSIF b='vault' THEN c.gold:=c.gold+gain;
 ELSE
  c.xp:=c.xp+gain;
  WHILE c.xp>=floor(40*power(c.level,1.4)) LOOP c.xp:=c.xp-floor(40*power(c.level,1.4)); c.level:=c.level+1; c.attribute_points:=c.attribute_points+5; IF c.level%5=0 THEN c.bloodstones:=c.bloodstones+2; END IF; END LOOP;
 END IF;
 ends:=now()-make_interval(secs=>greatest(0.0,(rate*hours-gain)/rate*3600.0));
 IF b='lumber' THEN k.wood_at:=ends; ELSIF b='quarry' THEN k.stone_at:=ends; ELSIF b='vault' THEN k.gold_at:=ends; ELSE k.xp_at:=ends; END IF;
 result:=jsonb_build_object('gain',jsonb_build_object('kind',CASE b WHEN 'lumber' THEN 'wood' WHEN 'quarry' THEN 'stone' WHEN 'vault' THEN 'gold' ELSE 'xp' END,'amount',gain));
ELSIF p_action='castlebuild' THEN
 b:=p_payload->>'building';
 IF b IS NULL OR b NOT IN ('keep','lumber','quarry','store','vault','academy','quarters','farm','trader','walls','barracks') THEN RAISE EXCEPTION 'Unknown building.'; END IF;
 IF k.construction IS NOT NULL THEN RAISE EXCEPTION 'Your builders are busy.'; END IF;
 lvl:=COALESCE((k.buildings->>b)::int,0); nxt:=lvl+1;
 IF nxt>20 THEN RAISE EXCEPTION 'This building is complete.'; END IF;
 IF b<>'keep' AND nxt>COALESCE((k.buildings->>'keep')::int,0) THEN RAISE EXCEPTION 'Raise your Keep first.'; END IF;
 bw:=CASE b WHEN 'keep' THEN 40 WHEN 'lumber' THEN 10 WHEN 'quarry' THEN 25 WHEN 'store' THEN 30 WHEN 'vault' THEN 45 WHEN 'academy' THEN 50 WHEN 'farm' THEN 30 WHEN 'trader' THEN 40 WHEN 'walls' THEN 20 WHEN 'barracks' THEN 45 ELSE 35 END;
 bs:=CASE b WHEN 'keep' THEN 50 WHEN 'lumber' THEN 25 WHEN 'quarry' THEN 10 WHEN 'store' THEN 30 WHEN 'vault' THEN 45 WHEN 'academy' THEN 40 WHEN 'farm' THEN 15 WHEN 'trader' THEN 40 WHEN 'walls' THEN 60 WHEN 'barracks' THEN 45 ELSE 35 END;
 bg:=CASE b WHEN 'keep' THEN 100 WHEN 'lumber' THEN 40 WHEN 'quarry' THEN 40 WHEN 'store' THEN 50 WHEN 'vault' THEN 0 WHEN 'academy' THEN 80 WHEN 'farm' THEN 40 WHEN 'trader' THEN 120 WHEN 'walls' THEN 80 WHEN 'barracks' THEN 100 ELSE 60 END;
 cw:=floor(bw*power(nxt::float8,1.6::float8))::int; cs:=floor(bs*power(nxt::float8,1.6::float8))::int; cg:=floor(bg*power(nxt::float8,1.5::float8))::int;
 IF k.wood<cw THEN RAISE EXCEPTION 'Not enough Wood.'; END IF;
 IF k.stone<cs THEN RAISE EXCEPTION 'Not enough Stone.'; END IF;
 IF c.gold<cg THEN RAISE EXCEPTION 'Not enough Gold.'; END IF;
 secs:=floor(90*power(nxt::float8,2.1::float8)*(1-least(0.5,0.05*COALESCE((k.buildings->>'quarters')::int,0))))::int;
 k.wood:=k.wood-cw; k.stone:=k.stone-cs; c.gold:=c.gold-cg;
 k.construction:=jsonb_build_object('building',b,'level',nxt,'started',now(),'ends',now()+make_interval(secs=>secs));
ELSIF p_action='castletribute' THEN
 lvl:=COALESCE((p_payload->>'loads')::numeric::int,1);
 IF lvl<1 OR lvl>50 THEN RAISE EXCEPTION 'Send between 1 and 50 loads.'; END IF;
 IF k.wood<100*lvl OR k.stone<100*lvl THEN RAISE EXCEPTION 'Not enough Wood and Stone.'; END IF;
 k.wood:=k.wood-100*lvl; k.stone:=k.stone-100*lvl;
 gain:=floor(40*public.dawn_gold_scale(c.level)*lvl)::int; acc:=8*c.level*lvl;
 c.gold:=c.gold+gain; c.xp:=c.xp+acc;
 WHILE c.xp>=floor(40*power(c.level,1.4)) LOOP c.xp:=c.xp-floor(40*power(c.level,1.4)); c.level:=c.level+1; c.attribute_points:=c.attribute_points+5; IF c.level%5=0 THEN c.bloodstones:=c.bloodstones+2; END IF; END LOOP;
 result:=jsonb_build_object('gain',jsonb_build_object('kind','gold','amount',gain),'caravanXp',acc);
ELSIF p_action='castlerecruit' THEN
 kind:=p_payload->>'kind'; n:=COALESCE((p_payload->>'count')::numeric::int,1);
 IF kind IS NULL OR kind NOT IN ('vampire','werewolf') THEN RAISE EXCEPTION 'Choose vampires or werewolves.'; END IF;
 IF COALESCE((k.buildings->>'barracks')::int,0)<1 THEN RAISE EXCEPTION 'Build the Barracks first.'; END IF;
 vamp:=COALESCE((k.army->>'vampire')::int,0); wolf:=COALESCE((k.army->>'werewolf')::int,0);
 IF n<1 OR n>100 OR vamp+wolf+n>3*COALESCE((k.buildings->>'farm')::int,0)+2*COALESCE((k.buildings->>'barracks')::int,0) THEN RAISE EXCEPTION 'Your Farm cannot feed more soldiers.'; END IF;
 cost:=floor((CASE kind WHEN 'vampire' THEN 60 ELSE 40 END)*public.dawn_gold_scale(c.level))::int*n;
 IF c.gold<cost THEN RAISE EXCEPTION 'Not enough Gold.'; END IF;
 IF kind='vampire' THEN
  IF k.stone<30*n THEN RAISE EXCEPTION 'Not enough Stone.'; END IF; k.stone:=k.stone-30*n; vamp:=vamp+n;
 ELSE
  IF k.wood<30*n THEN RAISE EXCEPTION 'Not enough Wood.'; END IF; k.wood:=k.wood-30*n; wolf:=wolf+n;
 END IF;
 c.gold:=c.gold-cost; k.army:=jsonb_build_object('vampire',vamp,'werewolf',wolf);
ELSIF p_action='castletrade' THEN
 kind:=p_payload->>'give'; want:=p_payload->>'want'; n:=COALESCE((p_payload->>'loads')::numeric::int,1); lvl:=COALESCE((k.buildings->>'trader')::int,0);
 IF lvl<1 THEN RAISE EXCEPTION 'Build the Trader first.'; END IF;
 IF kind IS NULL OR want IS NULL OR kind NOT IN ('wood','stone','gold') OR want NOT IN ('wood','stone') OR kind=want THEN RAISE EXCEPTION 'The Trader does not deal in that.'; END IF;
 IF n<1 OR n>50 THEN RAISE EXCEPTION 'Trade between 1 and 50 loads.'; END IF;
 gain:=(CASE WHEN kind='gold' THEN 100 ELSE least(95,50+5*lvl) END)*n;
 IF (CASE want WHEN 'wood' THEN k.wood ELSE k.stone END)+gain>cap THEN RAISE EXCEPTION 'Your Storehouse cannot hold that much.'; END IF;
 IF kind='gold' THEN
  cost:=floor(120*public.dawn_gold_scale(c.level)*(1-least(0.4,0.02*lvl)))::int*n;
  IF c.gold<cost THEN RAISE EXCEPTION 'Not enough Gold.'; END IF; c.gold:=c.gold-cost;
 ELSIF kind='wood' THEN
  IF k.wood<100*n THEN RAISE EXCEPTION 'Not enough Wood.'; END IF; k.wood:=k.wood-100*n;
 ELSE
  IF k.stone<100*n THEN RAISE EXCEPTION 'Not enough Stone.'; END IF; k.stone:=k.stone-100*n;
 END IF;
 IF want='wood' THEN k.wood:=k.wood+gain; ELSE k.stone:=k.stone+gain; END IF;
 result:=jsonb_build_object('gain',jsonb_build_object('kind',want,'amount',gain));
ELSE RAISE EXCEPTION 'Unknown castle action.';
END IF;
UPDATE public.characters SET gold=c.gold,xp=c.xp,level=c.level,attribute_points=c.attribute_points,bloodstones=c.bloodstones,blood_energy=c.blood_energy WHERE id=c.id;
UPDATE public.castles SET wood=k.wood,stone=k.stone,buildings=k.buildings,wood_at=k.wood_at,stone_at=k.stone_at,gold_at=k.gold_at,xp_at=k.xp_at,construction=k.construction,army=k.army WHERE character_id=c.id;
IF c.gold<>beforegold OR c.bloodstones<>beforestones THEN INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,p_action,c.gold-beforegold,c.bloodstones-beforestones); END IF;
RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'castle',to_jsonb(k),'result',result);
END $function$;

CREATE OR REPLACE FUNCTION public.dawn_raid(p_action text, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE c public.characters; k public.castles; d public.characters; dk public.castles; r public.castle_raids;
  me uuid; target uuid; req uuid; today date; used int; cap int; mine int; base int; atk int; def int; dkeep int; won boolean;
  lw int:=0; ls int:=0; lg int:=0; vamp int:=0; wolf int:=0; lv int:=0; lf int:=0; outcome jsonb:=NULL; targets jsonb; chronicle jsonb;
  nx0 numeric; ny0 numeric; nx1 numeric; ny1 numeric; vx0 int; vy0 int; vx1 int; vy1 int; mid_x numeric; mid_y numeric; total int;
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to enter the world.'; END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Create a character first.'; END IF;
me:=COALESCE(c.owner_id,c.user_id);
today:=(now() AT TIME ZONE 'Europe/Athens')::date;
INSERT INTO public.castles(character_id) VALUES(c.id) ON CONFLICT DO NOTHING;
mine:=c.level*20+COALESCE((SELECT sum(value::integer) FROM jsonb_each_text(c.attributes)),0);
IF p_action='raidattack' THEN
 BEGIN
  target:=(p_payload->>'target')::uuid; req:=(p_payload->>'request')::uuid;
 EXCEPTION WHEN others THEN RAISE EXCEPTION 'Choose a castle to attack.';
 END;
 IF target IS NULL OR req IS NULL THEN RAISE EXCEPTION 'Choose a castle to attack.'; END IF;
 SELECT * INTO r FROM public.castle_raids WHERE attacker_id=c.id AND request_id=req;
 IF FOUND THEN
  outcome:=jsonb_build_object('won',r.won,'attack',r.attack,'defence',r.defence,'wood',r.wood,'stone',r.stone,'gold',r.gold,'rival',r.defender_name);
 ELSE
  SELECT count(*) INTO used FROM public.castle_raids WHERE attacker_id=c.id AND raid_day=today;
  IF used>=3 THEN RAISE EXCEPTION 'Your warband has ridden out three times today.'; END IF;
  SELECT * INTO d FROM public.characters WHERE id=target;
  IF NOT FOUND OR d.id=c.id OR COALESCE(d.owner_id,d.user_id) IS NOT DISTINCT FROM me THEN RAISE EXCEPTION 'You cannot attack that castle.'; END IF;
  INSERT INTO public.castles(character_id) VALUES(d.id) ON CONFLICT DO NOTHING;
  PERFORM 1 FROM public.castles WHERE character_id IN (c.id,d.id) ORDER BY character_id FOR UPDATE;
  SELECT * INTO k FROM public.castles WHERE character_id=c.id;
  SELECT * INTO dk FROM public.castles WHERE character_id=d.id;
  IF dk.shield_until IS NOT NULL AND dk.shield_until>now() THEN RAISE EXCEPTION 'That castle is still smouldering. Let it rebuild first.'; END IF;
  vamp:=COALESCE((k.army->>'vampire')::int,0); wolf:=COALESCE((k.army->>'werewolf')::int,0);
  cap:=300+400*COALESCE((k.buildings->>'store')::int,0);
  dkeep:=COALESCE((dk.buildings->>'keep')::int,0);
  base:=d.level*20+COALESCE((SELECT sum(value::integer) FROM jsonb_each_text(d.attributes)),0);
  atk:=floor(mine*(1+0.02*vamp+0.01*wolf)*(0.9+random()*0.2))::int;
  def:=floor(base*(1+0.03*dkeep+0.05*COALESCE((dk.buildings->>'walls')::int,0)+0.01*(COALESCE((dk.army->>'vampire')::int,0)+COALESCE((dk.army->>'werewolf')::int,0)))*(0.9+random()*0.2))::int;
  won:=atk>def;
  IF won THEN
   lw:=least(floor(dk.wood*least(0.5,0.2*(1+0.03*wolf)))::int,greatest(0,cap-k.wood));
   ls:=least(floor(dk.stone*least(0.5,0.2*(1+0.03*wolf)))::int,greatest(0,cap-k.stone));
   lg:=floor(60*public.dawn_gold_scale(c.level)*(1+0.05*dkeep)*(1+0.03*wolf))::int;
   UPDATE public.castles SET wood=wood-lw,stone=stone-ls,shield_until=now()+interval '2 hours' WHERE character_id=d.id;
   UPDATE public.castles SET wood=wood+lw,stone=stone+ls WHERE character_id=c.id;
   UPDATE public.characters SET gold=gold+lg WHERE id=c.id;
   c.gold:=c.gold+lg;
   INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,'raidattack',lg,0);
  END IF;
  INSERT INTO public.castle_raids(attacker_id,defender_id,attacker_name,defender_name,request_id,raid_day,won,attack,defence,wood,stone,gold)
   VALUES(c.id,d.id,c.name,d.name,req,today,won,atk,def,lw,ls,lg);
  lv:=(CASE WHEN won THEN floor(vamp*0.25) ELSE ceil(vamp*0.5) END)::int; lf:=(CASE WHEN won THEN floor(wolf*0.25) ELSE ceil(wolf*0.5) END)::int;
  UPDATE public.castles SET army=jsonb_build_object('vampire',vamp-lv,'werewolf',wolf-lf) WHERE character_id=c.id;
  outcome:=jsonb_build_object('won',won,'attack',atk,'defence',def,'wood',lw,'stone',ls,'gold',lg,'rival',d.name,'fallen',lv+lf);
 END IF;
ELSIF p_action<>'raidmap' THEN RAISE EXCEPTION 'Unknown raid action.';
END IF;
SELECT * INTO k FROM public.castles WHERE character_id=c.id;
SELECT count(*) INTO used FROM public.castle_raids WHERE attacker_id=c.id AND raid_day=today;
cap:=300+400*COALESCE((k.buildings->>'store')::int,0);
vamp:=COALESCE((k.army->>'vampire')::int,0); wolf:=COALESCE((k.army->>'werewolf')::int,0);
-- The part of the endless map the player is looking at, in map cells; without one, the land around their own castle.
BEGIN
 nx0:=(p_payload->>'x0')::numeric; ny0:=(p_payload->>'y0')::numeric; nx1:=(p_payload->>'x1')::numeric; ny1:=(p_payload->>'y1')::numeric;
EXCEPTION WHEN others THEN nx0:=NULL; ny0:=NULL; nx1:=NULL; ny1:=NULL;
END;
IF nx0 IS NULL OR ny0 IS NULL OR nx1 IS NULL OR ny1 IS NULL THEN
 vx0:=k.map_x-9; vx1:=k.map_x+9; vy0:=k.map_y-6; vy1:=k.map_y+6;
ELSE
 vx0:=floor(greatest(-100000,least(100000,least(nx0,nx1))))::int; vx1:=ceil(greatest(-100000,least(100000,greatest(nx0,nx1))))::int;
 vy0:=floor(greatest(-100000,least(100000,least(ny0,ny1))))::int; vy1:=ceil(greatest(-100000,least(100000,greatest(ny0,ny1))))::int;
END IF;
mid_x:=(vx0+vx1)/2.0; mid_y:=(vy0+vy1)/2.0;
SELECT count(*) INTO total FROM public.castles;
SELECT COALESCE(jsonb_agg(to_jsonb(t)-'rn' ORDER BY t.rn),'[]'::jsonb) INTO targets FROM (
 SELECT ch.id, ch.name, ch.level, ch.class, ch.gender, ch.race,
  COALESCE((ck.buildings->>'keep')::int,0) AS keep,
  floor((ch.level*20+COALESCE((SELECT sum(value::integer) FROM jsonb_each_text(ch.attributes)),0))*(1+0.03*COALESCE((ck.buildings->>'keep')::int,0)+0.05*COALESCE((ck.buildings->>'walls')::int,0)+0.01*(COALESCE((ck.army->>'vampire')::int,0)+COALESCE((ck.army->>'werewolf')::int,0))))::int AS defence,
  least(floor(ck.wood*least(0.5,0.2*(1+0.03*wolf)))::int,greatest(0,cap-k.wood)) AS wood,
  least(floor(ck.stone*least(0.5,0.2*(1+0.03*wolf)))::int,greatest(0,cap-k.stone)) AS stone,
  floor(60*public.dawn_gold_scale(c.level)*(1+0.05*COALESCE((ck.buildings->>'keep')::int,0))*(1+0.03*wolf))::int AS gold,
  CASE WHEN ck.shield_until>now() THEN ck.shield_until END AS shield,
  ck.map_x AS x, ck.map_y AS y,
  (COALESCE(ch.owner_id,ch.user_id) IS NOT DISTINCT FROM me) AS own,
  row_number() OVER (ORDER BY (ck.map_x-mid_x)*(ck.map_x-mid_x)+(ck.map_y-mid_y)*(ck.map_y-mid_y), ck.map_slot) AS rn
 FROM public.castles ck JOIN public.characters ch ON ch.id=ck.character_id
 WHERE ck.map_x BETWEEN vx0 AND vx1 AND ck.map_y BETWEEN vy0 AND vy1 AND ch.id<>c.id
 ORDER BY (ck.map_x-mid_x)*(ck.map_x-mid_x)+(ck.map_y-mid_y)*(ck.map_y-mid_y), ck.map_slot LIMIT 800) t;
SELECT COALESCE(jsonb_agg(to_jsonb(l) ORDER BY l.at DESC),'[]'::jsonb) INTO chronicle FROM (
 SELECT x.id, x.attacker_name AS attacker, x.defender_name AS defender, (x.attacker_id=c.id) AS mine, x.won, x.wood, x.stone, x.gold, x.created_at AS at
 FROM public.castle_raids x WHERE x.attacker_id=c.id OR x.defender_id=c.id ORDER BY x.created_at DESC LIMIT 6) l;
RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'castle',to_jsonb(k),
 'result',CASE WHEN outcome IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('raid',outcome) END,
 'raids',jsonb_build_object('left',greatest(0,3-used),'power',floor(mine*(1+0.02*vamp+0.01*wolf))::int,'home',jsonb_build_object('x',k.map_x,'y',k.map_y),'total',total,'targets',targets,'log',chronicle));
END $function$;

CREATE OR REPLACE FUNCTION public.dawn_foe(p_action text, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE c public.characters; k public.castles; today date; nx numeric; ny numeric; fx int; fy int; req text; fkey text;
  h int; rnk int; kd int; pet int:=0; dropc numeric; mine int; foe int; atk int; def int; won boolean; lg int:=0; lw int:=0; ls int:=0; cap int;
  item jsonb; idx int; roll numeric; tier int; outcome jsonb:=NULL;
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to enter the world.'; END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Create a character first.'; END IF;
INSERT INTO public.castles(character_id) VALUES(c.id) ON CONFLICT DO NOTHING;
SELECT * INTO k FROM public.castles WHERE character_id=c.id FOR UPDATE;
today:=(now() AT TIME ZONE 'Europe/Athens')::date;
IF k.foe_day IS DISTINCT FROM today THEN k.foe_day:=today; k.foe_fights:=0; k.foe_slain:='[]'::jsonb; END IF;
mine:=c.level*20+COALESCE((SELECT sum(value::integer) FROM jsonb_each_text(c.attributes)),0);
IF p_action='foefight' THEN
 BEGIN
  nx:=(p_payload->>'x')::numeric; ny:=(p_payload->>'y')::numeric; req:=p_payload->>'request';
 EXCEPTION WHEN others THEN RAISE EXCEPTION 'Choose an enemy to fight.';
 END;
 IF nx IS NULL OR ny IS NULL OR req IS NULL OR length(req)>64 OR nx<>floor(nx) OR ny<>floor(ny) OR abs(nx)>5000000 OR abs(ny)>5000000 THEN RAISE EXCEPTION 'Choose an enemy to fight.'; END IF;
 fx:=nx::int; fy:=ny::int;
 IF k.foe_last->>'request'=req THEN
  outcome:=k.foe_last->'outcome';
 ELSE
  IF k.foe_fights>=20 THEN RAISE EXCEPTION 'You have hunted twenty enemies today.'; END IF;
  fkey:=fx||':'||fy;
  IF k.foe_slain ? fkey THEN RAISE EXCEPTION 'That enemy is already slain.'; END IF;
  h:=(((fx*7+fy*13)%10)+10)%10;
  rnk:=CASE WHEN h<=4 THEN 0 WHEN h<=7 THEN 1 WHEN h=8 THEN 2 WHEN (((fx+fy)%3)+3)%3=0 THEN 4 ELSE 3 END;
  kd:=(((fx*11+fy*17)%12)+12)%12;
  cap:=300+400*COALESCE((k.buildings->>'store')::int,0);
  k.foe_fights:=k.foe_fights+1;
  IF kd=0 THEN
   won:=true; atk:=mine; def:=0; rnk:=0;
   lg:=floor(40*public.dawn_gold_scale(c.level))::int; dropc:=0.5;
   IF random()<0.10 THEN pet:=1; END IF;
  ELSIF kd=1 THEN
   rnk:=2; foe:=floor((c.level*26+130)*1.3)::int;
   atk:=floor(mine*(0.9+random()*0.2))::int; def:=floor(foe*(0.9+random()*0.2))::int; won:=atk>def; dropc:=0;
   IF won THEN lg:=floor(108*public.dawn_gold_scale(c.level))::int; ls:=least(20,greatest(0,cap-k.stone)); END IF;
  ELSE
   foe:=floor((c.level*26+130)*(ARRAY[0.85,1.0,1.2,1.45,1.9])[rnk+1])::int;
   atk:=floor(mine*(0.9+random()*0.2))::int; def:=floor(foe*(0.9+random()*0.2))::int; won:=atk>def;
   dropc:=(ARRAY[0.08,0.14,0.22,0.35,0.5])[rnk+1];
   IF won THEN
    lg:=floor(18*public.dawn_gold_scale(c.level)*(ARRAY[1,1.6,2.5,4,7])[rnk+1])::int;
    lw:=least(4+rnk*4,greatest(0,cap-k.wood)); ls:=least(4+rnk*4,greatest(0,cap-k.stone));
   END IF;
  END IF;
  IF won THEN
   k.foe_slain:=k.foe_slain||to_jsonb(fkey);
   k.wood:=k.wood+lw; k.stone:=k.stone+ls; c.gold:=c.gold+lg; c.bloodstones:=c.bloodstones+pet;
   IF random()<dropc AND jsonb_array_length(c.inventory)<10 THEN
    roll:=random();
    tier:=CASE WHEN c.level>=25 AND roll<0.03 THEN 3 WHEN c.level>=12 AND roll<0.12 THEN 2 WHEN c.level>=5 AND roll<0.35 THEN 1 ELSE 0 END;
    SELECT catalog_id,definition INTO idx,item FROM public.gear_catalog WHERE (definition->>'requiredLevel')::integer<=c.level AND (definition->>'tier')::integer=tier ORDER BY random() LIMIT 1;
    IF item IS NOT NULL THEN
     item:=item||jsonb_build_object('id',gen_random_uuid(),'rarity',(ARRAY['Common','Uncommon','Rare','Epic'])[tier+1],'level',c.level,'bonus',c.level+1+tier*2,'equipped',false,'sell',c.level*15);
     c.inventory:=c.inventory||jsonb_build_array(item);
    END IF;
   END IF;
   UPDATE public.characters SET gold=c.gold,bloodstones=c.bloodstones,inventory=c.inventory WHERE id=c.id;
   INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,'foefight',lg,pet);
  END IF;
  outcome:=jsonb_build_object('won',won,'attack',atk,'defence',def,'gold',lg,'wood',lw,'stone',ls,'petals',pet,'rank',rnk,'kind',kd,'x',fx,'y',fy,'loot',item);
  k.foe_last:=jsonb_build_object('request',req,'outcome',outcome);
 END IF;
ELSIF p_action<>'foestate' THEN RAISE EXCEPTION 'Unknown hunt action.';
END IF;
UPDATE public.castles SET foe_day=k.foe_day,foe_fights=k.foe_fights,foe_slain=k.foe_slain,foe_last=k.foe_last,wood=k.wood,stone=k.stone WHERE character_id=c.id;
RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'castle',to_jsonb(k),
 'result',CASE WHEN outcome IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('foe',outcome) END,
 'foes',jsonb_build_object('left',greatest(0,20-k.foe_fights),'power',mine,'slain',k.foe_slain));
END $function$;

INSERT INTO public.gear_catalog(catalog_id,definition) VALUES
(228,'{"art": "nova-0", "name": "Butcher’s Greataxe", "shop": "The Armory", "slot": "Main Hand", "stat": "str", "tier": 1, "class": "Bloodwarrior", "requiredLevel": 5, "secondary": "pen"}'::jsonb),
(229,'{"art": "nova-1", "name": "Reaper Sickles", "shop": "The Armory", "slot": "Main Hand", "stat": "agi", "tier": 0, "class": "Shadow Assassin", "requiredLevel": 1}'::jsonb),
(230,'{"art": "nova-2", "name": "Gravefire Staff", "shop": "The Alchemist", "slot": "Main Hand", "stat": "mag", "tier": 2, "class": "Necromancer", "requiredLevel": 12}'::jsonb),
(231,'{"art": "nova-3", "name": "Plague Censer", "shop": "The Alchemist", "slot": "Main Hand", "stat": "wis", "tier": 1, "class": "Plague Bringer", "requiredLevel": 5, "secondary": "pen"}'::jsonb),
(232,'{"art": "nova-4", "name": "Bulwark of Spikes", "shop": "The Armory", "slot": "Off-Hand / Relic", "stat": "arm", "tier": 1, "class": "Bloodwarrior", "requiredLevel": 5}'::jsonb),
(233,'{"art": "nova-5", "name": "Horned Warhelm", "shop": "The Armory", "slot": "Head", "stat": "arm", "tier": 0, "class": "Bloodwarrior", "requiredLevel": 1}'::jsonb),
(234,'{"art": "nova-6", "name": "Ribcage Hauberk", "shop": "The Armory", "slot": "Chest", "stat": "vit", "tier": 2, "class": "Necromancer", "requiredLevel": 12, "secondary": "arm"}'::jsonb),
(235,'{"art": "nova-7", "name": "Flayer’s Gloves", "shop": "The Armory", "slot": "Gloves", "stat": "pre", "tier": 0, "class": "Shadow Assassin", "requiredLevel": 1}'::jsonb),
(236,'{"art": "nova-8", "name": "Impaler Sabatons", "shop": "The Armory", "slot": "Boots", "stat": "spd", "tier": 1, "class": "Bloodwarrior", "requiredLevel": 5}'::jsonb),
(237,'{"art": "nova-9", "name": "Witch-Hunter Crossbow", "shop": "The Armory", "slot": "Main Hand", "stat": "pre", "tier": 2, "class": "Shadow Assassin", "requiredLevel": 12, "secondary": "pen"}'::jsonb),
(238,'{"art": "nova-10", "name": "Sawtooth Greatsword", "shop": "The Armory", "slot": "Main Hand", "stat": "str", "tier": 3, "class": "Bloodwarrior", "requiredLevel": 25}'::jsonb),
(239,'{"art": "nova-11", "name": "Thornlash Whip", "shop": "The Armory", "slot": "Main Hand", "stat": "agi", "tier": 1, "class": "Plague Bringer", "requiredLevel": 5}'::jsonb),
(240,'{"art": "nova-12", "name": "Raven Hood", "shop": "The Armory", "slot": "Head", "stat": "res", "tier": 1, "class": "Shadow Assassin", "requiredLevel": 5, "secondary": "vit"}'::jsonb),
(241,'{"art": "nova-13", "name": "Bloodsworn Cuirass", "shop": "The Armory", "slot": "Chest", "stat": "arm", "tier": 3, "class": "Bloodwarrior", "requiredLevel": 25}'::jsonb),
(242,'{"art": "nova-14", "name": "Chainbound Gauntlets", "shop": "The Armory", "slot": "Gloves", "stat": "str", "tier": 1, "class": "Plague Bringer", "requiredLevel": 5}'::jsonb),
(243,'{"art": "nova-15", "name": "Direwolf Treads", "shop": "The Armory", "slot": "Boots", "stat": "spd", "tier": 2, "class": "Necromancer", "requiredLevel": 12, "secondary": "vit"}'::jsonb),
(244,'{"art": "nova-16", "name": "Batwing Ruby Ring", "shop": "The Alchemist", "slot": "Ring", "stat": "lck", "tier": 2, "class": "Bloodwarrior", "requiredLevel": 12}'::jsonb),
(245,'{"art": "nova-17", "name": "Emerald Bone Ring", "shop": "The Alchemist", "slot": "Ring", "stat": "wis", "tier": 0, "class": "Plague Bringer", "requiredLevel": 1}'::jsonb),
(246,'{"art": "nova-18", "name": "Serpent Coil Ring", "shop": "The Alchemist", "slot": "Ring", "stat": "agi", "tier": 1, "class": "Shadow Assassin", "requiredLevel": 5, "secondary": "lck"}'::jsonb),
(247,'{"art": "nova-19", "name": "Fang Signet", "shop": "The Alchemist", "slot": "Ring", "stat": "pen", "tier": 3, "class": "Bloodwarrior", "requiredLevel": 25}'::jsonb),
(248,'{"art": "nova-20", "name": "Blood Vial Pendant", "shop": "The Alchemist", "slot": "Amulet", "stat": "lee", "tier": 1, "class": "Necromancer", "requiredLevel": 5}'::jsonb),
(249,'{"art": "nova-21", "name": "Crescent of the Pale Moon", "shop": "The Alchemist", "slot": "Amulet", "stat": "mag", "tier": 0, "class": "Necromancer", "requiredLevel": 1, "secondary": "vit"}'::jsonb),
(250,'{"art": "nova-22", "name": "Crowclaw Amulet", "shop": "The Alchemist", "slot": "Amulet", "stat": "pre", "tier": 2, "class": "Shadow Assassin", "requiredLevel": 12}'::jsonb),
(251,'{"art": "nova-23", "name": "Grimoire of the Watching Eye", "shop": "The Alchemist", "slot": "Off-Hand / Relic", "stat": "mag", "tier": 3, "class": "Necromancer", "requiredLevel": 25}'::jsonb),
(252,'{"art": "nova-24", "name": "Crystal Skull", "shop": "The Alchemist", "slot": "Off-Hand / Relic", "stat": "wis", "tier": 2, "class": "Plague Bringer", "requiredLevel": 12, "secondary": "res"}'::jsonb),
(253,'{"art": "nova-25", "name": "Ghostflame Lantern", "shop": "The Alchemist", "slot": "Off-Hand / Relic", "stat": "res", "tier": 0, "class": "Necromancer", "requiredLevel": 1}'::jsonb),
(254,'{"art": "nova-26", "name": "Hourglass of Red Sand", "shop": "The Alchemist", "slot": "Talisman", "stat": "spd", "tier": 1, "class": "Shadow Assassin", "requiredLevel": 5}'::jsonb),
(255,'{"art": "nova-27", "name": "Pinned Effigy", "shop": "The Alchemist", "slot": "Talisman", "stat": "lck", "tier": 0, "class": "Plague Bringer", "requiredLevel": 1, "secondary": "wis"}'::jsonb),
(256,'{"art": "nova-28", "name": "Wolf Tooth Charm", "shop": "The Alchemist", "slot": "Talisman", "stat": "str", "tier": 1, "class": "Bloodwarrior", "requiredLevel": 5}'::jsonb),
(257,'{"art": "nova-29", "name": "Tattered Crimson Cloak", "shop": "The Armory", "slot": "Cloak", "stat": "vit", "tier": 0, "class": "Bloodwarrior", "requiredLevel": 1}'::jsonb),
(258,'{"art": "nova-30", "name": "Batwing Cape", "shop": "The Armory", "slot": "Cloak", "stat": "agi", "tier": 2, "class": "Shadow Assassin", "requiredLevel": 12, "secondary": "arm"}'::jsonb),
(259,'{"art": "nova-31", "name": "Yule Wolf Mantle", "shop": "The Armory", "slot": "Cloak", "stat": "res", "tier": 1, "class": "Necromancer", "requiredLevel": 5}'::jsonb)
ON CONFLICT (catalog_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.dawn_shop_available(p_catalog integer, p_epoch bigint)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$ SELECT p_catalog BETWEEN 0 AND 259 AND mod(p_catalog%10+p_epoch,2)=0 $function$;
