CREATE OR REPLACE FUNCTION public.dawn_raid(p_action text, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE c public.characters; k public.castles; d public.characters; dk public.castles; r public.castle_raids;
  me uuid; target uuid; req uuid; today date; used int; cap int; mine int; base int; atk int; def int; dkeep int; won boolean;
  lw int:=0; ls int:=0; lg int:=0; vamp int:=0; wolf int:=0; tv int:=0; tw int:=0; lv int:=0; lf int:=0; outcome jsonb:=NULL; targets jsonb; chronicle jsonb;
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
  tv:=COALESCE((k.army->>'vampire')::int,0); tw:=COALESCE((k.army->>'werewolf')::int,0);
  BEGIN
   vamp:=least(tv,greatest(0,COALESCE((p_payload->>'vampire')::numeric::int,tv))); wolf:=least(tw,greatest(0,COALESCE((p_payload->>'werewolf')::numeric::int,tw)));
  EXCEPTION WHEN others THEN RAISE EXCEPTION 'Choose the soldiers to send.';
  END;
  IF vamp+wolf<1 THEN RAISE EXCEPTION 'A raid needs soldiers. Recruit vampires or werewolves in your Barracks and send at least one.'; END IF;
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
  UPDATE public.castles SET army=jsonb_build_object('vampire',tv-lv,'werewolf',tw-lf) WHERE character_id=c.id;
  outcome:=jsonb_build_object('won',won,'attack',atk,'defence',def,'wood',lw,'stone',ls,'gold',lg,'rival',d.name,'fallen',lv+lf,'sent',vamp+wolf);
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
 'raids',jsonb_build_object('base',mine,'left',greatest(0,3-used),'power',floor(mine*(1+0.02*vamp+0.01*wolf))::int,'home',jsonb_build_object('x',k.map_x,'y',k.map_y),'total',total,'targets',targets,'log',chronicle));
END $function$;

INSERT INTO public.gear_catalog(catalog_id,definition) VALUES
(260,'{"art": "grim-0", "name": "Executioner’s Glaive", "shop": "The Armory", "slot": "Main Hand", "stat": "str", "tier": 2, "class": "Bloodwarrior", "requiredLevel": 12}'::jsonb),
(261,'{"art": "grim-1", "name": "Moonsilver Rapier", "shop": "The Armory", "slot": "Main Hand", "stat": "agi", "tier": 1, "class": "Shadow Assassin", "requiredLevel": 5, "secondary": "pen"}'::jsonb),
(262,'{"art": "grim-2", "name": "Lich King’s Scepter", "shop": "The Alchemist", "slot": "Main Hand", "stat": "mag", "tier": 3, "class": "Necromancer", "requiredLevel": 25}'::jsonb),
(263,'{"art": "grim-3", "name": "Rotwood Totem Staff", "shop": "The Alchemist", "slot": "Main Hand", "stat": "wis", "tier": 0, "class": "Plague Bringer", "requiredLevel": 1}'::jsonb),
(264,'{"art": "grim-4", "name": "Bonebreaker Maul", "shop": "The Armory", "slot": "Main Hand", "stat": "str", "tier": 0, "class": "Bloodwarrior", "requiredLevel": 1, "secondary": "pen"}'::jsonb),
(265,'{"art": "grim-5", "name": "Nightglass Kunai", "shop": "The Armory", "slot": "Main Hand", "stat": "pre", "tier": 2, "class": "Shadow Assassin", "requiredLevel": 12}'::jsonb),
(266,'{"art": "grim-6", "name": "Crown of Thorns Helm", "shop": "The Armory", "slot": "Head", "stat": "vit", "tier": 2, "class": "Necromancer", "requiredLevel": 12}'::jsonb),
(267,'{"art": "grim-7", "name": "Plague Doctor Mask", "shop": "The Armory", "slot": "Head", "stat": "res", "tier": 1, "class": "Plague Bringer", "requiredLevel": 5, "secondary": "vit"}'::jsonb),
(268,'{"art": "grim-8", "name": "Gargoyle Pauldron Plate", "shop": "The Armory", "slot": "Chest", "stat": "arm", "tier": 1, "class": "Bloodwarrior", "requiredLevel": 5}'::jsonb),
(269,'{"art": "grim-9", "name": "Shadowsilk Vest", "shop": "The Armory", "slot": "Chest", "stat": "agi", "tier": 0, "class": "Shadow Assassin", "requiredLevel": 1}'::jsonb),
(270,'{"art": "grim-10", "name": "Bloodletter Gauntlets", "shop": "The Armory", "slot": "Gloves", "stat": "pen", "tier": 2, "class": "Bloodwarrior", "requiredLevel": 12, "secondary": "pre"}'::jsonb),
(271,'{"art": "grim-11", "name": "Gravedigger Mitts", "shop": "The Armory", "slot": "Gloves", "stat": "str", "tier": 0, "class": "Plague Bringer", "requiredLevel": 1}'::jsonb),
(272,'{"art": "grim-12", "name": "Hellhound Greaves", "shop": "The Armory", "slot": "Boots", "stat": "spd", "tier": 3, "class": "Shadow Assassin", "requiredLevel": 25}'::jsonb),
(273,'{"art": "grim-13", "name": "Bogwalker Boots", "shop": "The Armory", "slot": "Boots", "stat": "res", "tier": 0, "class": "Plague Bringer", "requiredLevel": 1, "secondary": "spd"}'::jsonb),
(274,'{"art": "grim-14", "name": "Coffin Lid Shield", "shop": "The Armory", "slot": "Off-Hand / Relic", "stat": "arm", "tier": 0, "class": "Bloodwarrior", "requiredLevel": 1}'::jsonb),
(275,'{"art": "grim-15", "name": "Demonhorn Greathelm", "shop": "The Armory", "slot": "Head", "stat": "arm", "tier": 3, "class": "Bloodwarrior", "requiredLevel": 25}'::jsonb),
(276,'{"art": "grim-16", "name": "Ring of Whispering Souls", "shop": "The Alchemist", "slot": "Ring", "stat": "mag", "tier": 1, "class": "Necromancer", "requiredLevel": 5, "secondary": "lck"}'::jsonb),
(277,'{"art": "grim-17", "name": "Thorned Wedding Band", "shop": "The Alchemist", "slot": "Ring", "stat": "vit", "tier": 0, "class": "Bloodwarrior", "requiredLevel": 1}'::jsonb),
(278,'{"art": "grim-18", "name": "Eye of the Abyss Ring", "shop": "The Alchemist", "slot": "Ring", "stat": "pre", "tier": 3, "class": "Shadow Assassin", "requiredLevel": 25}'::jsonb),
(279,'{"art": "grim-19", "name": "Ratking Signet", "shop": "The Alchemist", "slot": "Ring", "stat": "wis", "tier": 1, "class": "Plague Bringer", "requiredLevel": 5, "secondary": "lck"}'::jsonb),
(280,'{"art": "grim-20", "name": "Locket of the Lost Bride", "shop": "The Alchemist", "slot": "Amulet", "stat": "lee", "tier": 0, "class": "Necromancer", "requiredLevel": 1}'::jsonb),
(281,'{"art": "grim-21", "name": "Spider Queen Brooch", "shop": "The Alchemist", "slot": "Amulet", "stat": "agi", "tier": 2, "class": "Shadow Assassin", "requiredLevel": 12}'::jsonb),
(282,'{"art": "grim-22", "name": "Sunless Medallion", "shop": "The Alchemist", "slot": "Amulet", "stat": "res", "tier": 3, "class": "Necromancer", "requiredLevel": 25, "secondary": "vit"}'::jsonb),
(283,'{"art": "grim-23", "name": "Bell of the Dead", "shop": "The Alchemist", "slot": "Off-Hand / Relic", "stat": "wis", "tier": 1, "class": "Plague Bringer", "requiredLevel": 5}'::jsonb),
(284,'{"art": "grim-24", "name": "Jar of Damned Fireflies", "shop": "The Alchemist", "slot": "Off-Hand / Relic", "stat": "lck", "tier": 0, "class": "Plague Bringer", "requiredLevel": 1}'::jsonb),
(285,'{"art": "grim-25", "name": "Hand of Glory", "shop": "The Alchemist", "slot": "Off-Hand / Relic", "stat": "pen", "tier": 2, "class": "Necromancer", "requiredLevel": 12, "secondary": "res"}'::jsonb),
(286,'{"art": "grim-26", "name": "Stone Bat Idol", "shop": "The Alchemist", "slot": "Talisman", "stat": "spd", "tier": 0, "class": "Shadow Assassin", "requiredLevel": 1}'::jsonb),
(287,'{"art": "grim-27", "name": "Black Cat Charm", "shop": "The Alchemist", "slot": "Talisman", "stat": "lck", "tier": 2, "class": "Shadow Assassin", "requiredLevel": 12}'::jsonb),
(288,'{"art": "grim-28", "name": "Rune Bone Dice", "shop": "The Alchemist", "slot": "Talisman", "stat": "lck", "tier": 1, "class": "Bloodwarrior", "requiredLevel": 5, "secondary": "wis"}'::jsonb),
(289,'{"art": "grim-29", "name": "Gravekeeper’s Shroud", "shop": "The Armory", "slot": "Cloak", "stat": "res", "tier": 1, "class": "Plague Bringer", "requiredLevel": 5}'::jsonb),
(290,'{"art": "grim-30", "name": "Ravenfeather Cloak", "shop": "The Armory", "slot": "Cloak", "stat": "agi", "tier": 3, "class": "Shadow Assassin", "requiredLevel": 25}'::jsonb),
(291,'{"art": "grim-31", "name": "Frostbitten Fur Cape", "shop": "The Armory", "slot": "Cloak", "stat": "vit", "tier": 1, "class": "Bloodwarrior", "requiredLevel": 5, "secondary": "arm"}'::jsonb)
ON CONFLICT (catalog_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.dawn_shop_available(p_catalog integer, p_epoch bigint)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$ SELECT p_catalog BETWEEN 0 AND 291 AND mod(p_catalog%10+p_epoch,2)=0 $function$;
