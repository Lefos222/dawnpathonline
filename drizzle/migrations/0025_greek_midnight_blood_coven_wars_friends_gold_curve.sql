CREATE OR REPLACE FUNCTION public.dawn_gold_scale(p_level integer) RETURNS double precision LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $f$ SELECT power(greatest(1,p_level)::float8,0.6::float8) $f$;

ALTER TABLE public.characters ALTER COLUMN bloodstones SET DEFAULT 15;
ALTER TABLE public.characters ALTER COLUMN hearts SET DEFAULT 70;
ALTER TABLE public.characters ADD COLUMN energy_date date;

ALTER TABLE public.covens ADD COLUMN glory integer NOT NULL DEFAULT 0, ADD COLUMN treasury integer NOT NULL DEFAULT 0, ADD COLUMN wins integer NOT NULL DEFAULT 0, ADD COLUMN losses integer NOT NULL DEFAULT 0, ADD COLUMN war_ready_at timestamptz;
ALTER TABLE public.coven_members ADD COLUMN donated integer NOT NULL DEFAULT 0;

CREATE TABLE public.coven_wars(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 attacker_id uuid NOT NULL REFERENCES public.covens(id) ON DELETE CASCADE,
 defender_id uuid NOT NULL REFERENCES public.covens(id) ON DELETE CASCADE,
 attacker_name text NOT NULL, defender_name text NOT NULL,
 attacker_power integer NOT NULL, defender_power integer NOT NULL,
 attacker_won boolean NOT NULL, plunder integer NOT NULL DEFAULT 0,
 created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.coven_wars TO authenticated;
GRANT ALL ON public.coven_wars TO service_role;
ALTER TABLE public.coven_wars ENABLE ROW LEVEL SECURITY;
CREATE POLICY coven_wars_read ON public.coven_wars FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.characters ch WHERE ch.user_id=(SELECT auth.uid())));

CREATE TABLE public.friendships(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 requester_id uuid NOT NULL REFERENCES public.characters(id) ON DELETE CASCADE,
 recipient_id uuid NOT NULL REFERENCES public.characters(id) ON DELETE CASCADE,
 status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted')),
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK (requester_id<>recipient_id));
CREATE UNIQUE INDEX friendships_pair ON public.friendships(least(requester_id,recipient_id),greatest(requester_id,recipient_id));
GRANT SELECT ON public.friendships TO authenticated;
GRANT ALL ON public.friendships TO service_role;
ALTER TABLE public.friendships ENABLE ROW LEVEL SECURITY;
CREATE POLICY friendships_own ON public.friendships FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.characters ch WHERE ch.user_id=(SELECT auth.uid()) AND ch.id IN (friendships.requester_id,friendships.recipient_id)));

ALTER POLICY gear_catalog_read ON public.gear_catalog USING (catalog_id>=0);
CREATE OR REPLACE FUNCTION public.dawn_shop_available(p_catalog integer, p_epoch bigint) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $f$ SELECT p_catalog BETWEEN 0 AND 211 AND mod(p_catalog%10+p_epoch,2)=0 $f$;

INSERT INTO public.gear_catalog(catalog_id,definition)
SELECT v.id, jsonb_build_object('art','forge-'||(v.id-196),'name',v.name,'shop',v.shop,'slot',v.slot,'stat',v.stat,'tier',v.tier,'class',v.class,'requiredLevel',CASE v.tier WHEN 0 THEN 1 WHEN 1 THEN 5 ELSE 12 END)
 || CASE WHEN v.id%3=0 THEN jsonb_build_object('secondary',CASE WHEN m.sec=v.stat THEN (CASE WHEN v.stat='vit' THEN 'arm' ELSE 'vit' END) ELSE m.sec END) ELSE '{}'::jsonb END
FROM (VALUES
 (196,'Bonecrusher Maul','The Armory','Main Hand','str',0,'Bloodwarrior'),
 (197,'Bloodoath Greatsword','The Armory','Main Hand','pen',2,'Bloodwarrior'),
 (198,'Warden’s Tower Shield','The Armory','Off-Hand / Relic','arm',1,'Bloodwarrior'),
 (199,'Wolfpelt War Cloak','The Armory','Cloak','vit',1,'Bloodwarrior'),
 (200,'Gravewhisper Scythe','The Alchemist','Main Hand','mag',0,'Necromancer'),
 (201,'Skull of the First Lich','The Alchemist','Off-Hand / Relic','mag',2,'Necromancer'),
 (202,'Tome of Hollow Names','The Alchemist','Talisman','wis',1,'Necromancer'),
 (203,'Shroud of Mourners','The Alchemist','Cloak','res',1,'Necromancer'),
 (204,'Leechglass Flail','The Alchemist','Main Hand','wis',0,'Plague Bringer'),
 (205,'Miasma Lantern','The Alchemist','Off-Hand / Relic','mag',2,'Plague Bringer'),
 (206,'Sporebloom Amulet','The Alchemist','Amulet','lee',1,'Plague Bringer'),
 (207,'Ratcatcher’s Boots','The Armory','Boots','spd',1,'Plague Bringer'),
 (208,'Fang of the Eclipse','The Armory','Main Hand','agi',0,'Shadow Assassin'),
 (209,'Bloodthorn Rapier','The Armory','Main Hand','pen',2,'Shadow Assassin'),
 (210,'Smokeglass Talisman','The Alchemist','Talisman','lck',1,'Shadow Assassin'),
 (211,'Widowsilk Amulet','The Alchemist','Amulet','lee',1,'Shadow Assassin')
) AS v(id,name,shop,slot,stat,tier,class)
JOIN (VALUES ('Main Hand','pen'),('Head','res'),('Chest','arm'),('Gloves','pre'),('Boots','spd'),('Off-Hand / Relic','res'),('Amulet','vit'),('Ring','lck'),('Talisman','wis'),('Cloak','arm')) AS m(slot,sec) ON m.slot=v.slot;

CREATE OR REPLACE FUNCTION pg_temp.dawn_patch(fn regprocedure, old text, new text) RETURNS void LANGUAGE plpgsql AS $f$
DECLARE d text; BEGIN
 d:=pg_get_functiondef(fn);
 IF position(old in d)=0 THEN RAISE EXCEPTION 'Patch target missing in %: %', fn, old; END IF;
 EXECUTE replace(d,old,new);
END $f$;

SELECT pg_temp.dawn_patch('public.dawn_core(text,jsonb)', $o$p_payload->>'gender',300)$o$, $n$p_payload->>'gender',15)$n$);
SELECT pg_temp.dawn_patch('public.dawn_core(text,jsonb)', $o$IF c.blood_energy=100 THEN c.energy_updated_at:=now();$o$, $n$IF c.energy_date IS DISTINCT FROM (now() AT TIME ZONE 'Europe/Athens')::date THEN c.energy_date:=(now() AT TIME ZONE 'Europe/Athens')::date; c.blood_energy:=100; c.energy_updated_at:=now(); ticks:=0; END IF;
IF c.blood_energy=100 THEN c.energy_updated_at:=now();$n$);
SELECT pg_temp.dawn_patch('public.dawn_core(text,jsonb)', $o$blood_energy=c.blood_energy,energy_updated_at=c.energy_updated_at,$o$, $n$blood_energy=c.blood_energy,energy_updated_at=c.energy_updated_at,energy_date=c.energy_date,$n$);
SELECT pg_temp.dawn_patch('public.dawn_core(text,jsonb)', $o$'gold',20+floor(c.level*gm*5*$o$, $n$'gold',20+floor(public.dawn_gold_scale(c.level)*gm*5*$n$);
SELECT pg_temp.dawn_patch('public.dawn_core(text,jsonb)', $o$'gold',c.level*35*p)$o$, $n$'gold',floor(public.dawn_gold_scale(c.level)*35*p)::int)$n$);

SELECT pg_temp.dawn_patch('public.dawn_game(text,jsonb)', $o$d date:=(now() AT TIME ZONE 'UTC')::date$o$, $n$d date:=(now() AT TIME ZONE 'Europe/Athens')::date$n$);

SELECT pg_temp.dawn_patch('public.dawn_combat()', $o$ELSE floor((80+c.level*20)*(1+coalesce((c.activity->>'monster')::numeric,0)*0.12)) END$o$, $n$ELSE floor((80+c.level*20)*(1+coalesce((c.activity->>'monster')::numeric,0)*0.12)*power(c.level::float8,0.08::float8)) END$n$);
SELECT pg_temp.dawn_patch('public.dawn_combat()', $o$ELSE (9+c.level*2)*(1+coalesce((c.activity->>'monster')::numeric,0)*0.08) END$o$, $n$ELSE (9+c.level*2)*(1+coalesce((c.activity->>'monster')::numeric,0)*0.08)*power(c.level::float8,0.08::float8) END$n$);

SELECT pg_temp.dawn_patch('public.dawn_loadout(text,jsonb)', $o$cost:=floor(c.level*(90+(idx%10)*15)$o$, $n$cost:=floor(public.dawn_gold_scale(c.level)*(90+(idx%10)*15)$n$);
SELECT pg_temp.dawn_patch('public.dawn_board(text,jsonb)', $o$WHEN 'gold' THEN c.level*(30+2*n)$o$, $n$WHEN 'gold' THEN floor(public.dawn_gold_scale(c.level)*(30+2*n))::int$n$);
SELECT pg_temp.dawn_patch('public.dawn_wheel(text,jsonb)', $o$WHEN 0 THEN 40*c.level$o$, $n$WHEN 0 THEN floor(40*public.dawn_gold_scale(c.level))::int$n$);
SELECT pg_temp.dawn_patch('public.dawn_wheel(text,jsonb)', $o$WHEN 6 THEN 150*c.level$o$, $n$WHEN 6 THEN floor(150*public.dawn_gold_scale(c.level))::int$n$);
SELECT pg_temp.dawn_patch('public.dawn_arena(uuid,uuid,boolean)', $o$THEN c.level*25 ELSE 0 END$o$, $n$THEN floor(public.dawn_gold_scale(c.level)*25)::int ELSE 0 END$n$);
SELECT pg_temp.dawn_patch('public.dawn_castle(text,jsonb)', $o$WHEN 'vault' THEN 10*lvl*c.level$o$, $n$WHEN 'vault' THEN 10*lvl*public.dawn_gold_scale(c.level)$n$);
SELECT pg_temp.dawn_patch('public.dawn_castle(text,jsonb)', $o$gain:=40*c.level*lvl;$o$, $n$gain:=floor(40*public.dawn_gold_scale(c.level)*lvl)::int;$n$);
SELECT pg_temp.dawn_patch('public.dawn_catacomb(jsonb)', $o$'gold',floor((40+60*e)*$o$, $n$'gold',floor((40+60*power(e::float8,0.7::float8))*$n$);
SELECT pg_temp.dawn_patch('public.dawn_expand(text,jsonb)', $o$IF p_action IN ('guildcreate','guildjoin','guildleave','guildupgrade','mailsend','mailread','maildelete') THEN$o$, $n$IF p_action LIKE 'guild%' OR p_action LIKE 'mail%' OR p_action LIKE 'friend%' THEN$n$);

CREATE OR REPLACE FUNCTION public.dawn_social(p_action text, p_payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE c public.characters; g public.covens; foe public.covens; f public.friendships; gid uuid; target uuid; cost integer; amount integer; mine integer; theirs integer; won boolean; plunder integer:=0; result jsonb:='{}'::jsonb;
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first.'; END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Create a character first.'; END IF;
SELECT coven_id INTO gid FROM public.coven_members WHERE character_id=c.id;
IF p_action='guildcreate' THEN
 IF gid IS NOT NULL THEN RAISE EXCEPTION 'Leave your current Coven first.'; END IF;
 IF c.gold<200 THEN RAISE EXCEPTION 'Creating a Coven costs 200 Gold.'; END IF;
 IF char_length(trim(coalesce(p_payload->>'name',''))) NOT BETWEEN 3 AND 30 THEN RAISE EXCEPTION 'Choose a Coven name of 3 to 30 characters.'; END IF;
 INSERT INTO public.covens(name,leader_id) VALUES(trim(p_payload->>'name'),c.id) RETURNING id INTO gid;
 INSERT INTO public.coven_members(character_id,coven_id) VALUES(c.id,gid);
 c.gold:=c.gold-200; UPDATE public.characters SET gold=c.gold WHERE id=c.id;
 INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,'guildcreate',-200,0);
ELSIF p_action='guildjoin' THEN
 IF gid IS NOT NULL THEN RAISE EXCEPTION 'You already belong to a Coven.'; END IF;
 SELECT * INTO g FROM public.covens WHERE id=(p_payload->>'id')::uuid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Coven not found.'; END IF;
 IF (SELECT count(*) FROM public.coven_members WHERE coven_id=g.id)>=30 THEN RAISE EXCEPTION 'This Coven is full.'; END IF;
 INSERT INTO public.coven_members(character_id,coven_id) VALUES(c.id,g.id);
ELSIF p_action='guildleave' THEN
 SELECT * INTO g FROM public.covens WHERE id=gid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'You are not in a Coven.'; END IF;
 IF g.leader_id=c.id THEN
  IF (SELECT count(*) FROM public.coven_members WHERE coven_id=g.id)>1 THEN RAISE EXCEPTION 'The founder must remain while others still follow.'; END IF;
  DELETE FROM public.coven_members WHERE coven_id=g.id;
  DELETE FROM public.covens WHERE id=g.id;
 ELSE DELETE FROM public.coven_members WHERE character_id=c.id; END IF;
ELSIF p_action='guildkick' THEN
 SELECT * INTO g FROM public.covens WHERE id=gid FOR UPDATE;
 IF g.id IS NULL OR g.leader_id<>c.id THEN RAISE EXCEPTION 'Only the founder may cast someone out.'; END IF;
 target:=(p_payload->>'id')::uuid;
 IF target=c.id THEN RAISE EXCEPTION 'You cannot cast yourself out.'; END IF;
 DELETE FROM public.coven_members WHERE character_id=target AND coven_id=g.id;
ELSIF p_action='guilddonate' THEN
 SELECT * INTO g FROM public.covens WHERE id=gid FOR UPDATE;
 IF g.id IS NULL THEN RAISE EXCEPTION 'Join a Coven first.'; END IF;
 IF coalesce(p_payload->>'amount','') !~ '^[0-9]{1,7}$' THEN RAISE EXCEPTION 'Choose an amount of Gold.'; END IF;
 amount:=(p_payload->>'amount')::integer;
 IF amount<10 THEN RAISE EXCEPTION 'Give at least 10 Gold.'; END IF;
 IF c.gold<amount THEN RAISE EXCEPTION 'Not enough Gold.'; END IF;
 c.gold:=c.gold-amount; UPDATE public.characters SET gold=c.gold WHERE id=c.id;
 UPDATE public.covens SET treasury=treasury+amount WHERE id=g.id;
 UPDATE public.coven_members SET donated=donated+amount WHERE character_id=c.id;
 INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,'guilddonate',-amount,0);
ELSIF p_action='guildupgrade' THEN
 SELECT * INTO g FROM public.covens WHERE id=gid FOR UPDATE;
 IF g.id IS NULL OR g.leader_id<>c.id THEN RAISE EXCEPTION 'Only the founder may upgrade a Coven.'; END IF;
 IF g.level>=20 THEN RAISE EXCEPTION 'Coven is fully upgraded.'; END IF;
 cost:=g.level*250;
 IF g.treasury<cost THEN RAISE EXCEPTION 'The Coven treasury needs % Gold.',cost; END IF;
 UPDATE public.covens SET level=level+1,treasury=treasury-cost WHERE id=g.id;
ELSIF p_action='guildwar' THEN
 target:=(p_payload->>'id')::uuid;
 IF gid IS NULL OR target IS NULL OR target=gid THEN RAISE EXCEPTION 'Choose a rival Coven.'; END IF;
 PERFORM 1 FROM public.covens WHERE id IN (gid,target) ORDER BY id FOR UPDATE;
 SELECT * INTO g FROM public.covens WHERE id=gid;
 SELECT * INTO foe FROM public.covens WHERE id=target;
 IF foe.id IS NULL THEN RAISE EXCEPTION 'That Coven no longer exists.'; END IF;
 IF g.leader_id<>c.id THEN RAISE EXCEPTION 'Only the founder may declare war.'; END IF;
 IF g.war_ready_at IS NOT NULL AND g.war_ready_at>now() THEN RAISE EXCEPTION 'Your Coven is still recovering from its last war.'; END IF;
 IF EXISTS(SELECT 1 FROM public.coven_wars w WHERE w.attacker_id=g.id AND w.defender_id=foe.id AND w.created_at>now()-interval '24 hours') THEN RAISE EXCEPTION 'You may attack the same Coven once a day.'; END IF;
 SELECT floor(coalesce(sum(ch.level*20+(SELECT sum(value::integer) FROM jsonb_each_text(ch.attributes))),0)*(1+g.level*0.02)*(0.9+random()*0.2))::integer INTO mine FROM public.coven_members m JOIN public.characters ch ON ch.id=m.character_id WHERE m.coven_id=g.id;
 SELECT floor(coalesce(sum(ch.level*20+(SELECT sum(value::integer) FROM jsonb_each_text(ch.attributes))),0)*(1+foe.level*0.02)*(0.9+random()*0.2))::integer INTO theirs FROM public.coven_members m JOIN public.characters ch ON ch.id=m.character_id WHERE m.coven_id=foe.id;
 won:=mine>theirs;
 IF won THEN
  plunder:=floor(foe.treasury*0.10)::integer;
  UPDATE public.covens SET glory=glory+15,wins=wins+1,treasury=treasury+plunder,war_ready_at=now()+interval '8 hours' WHERE id=g.id;
  UPDATE public.covens SET glory=greatest(0,glory-8),losses=losses+1,treasury=treasury-plunder WHERE id=foe.id;
 ELSE
  UPDATE public.covens SET glory=greatest(0,glory-5),losses=losses+1,war_ready_at=now()+interval '8 hours' WHERE id=g.id;
  UPDATE public.covens SET glory=glory+10,wins=wins+1 WHERE id=foe.id;
 END IF;
 INSERT INTO public.coven_wars(attacker_id,defender_id,attacker_name,defender_name,attacker_power,defender_power,attacker_won,plunder) VALUES(g.id,foe.id,g.name,foe.name,mine,theirs,won,plunder);
 result:=jsonb_build_object('war',jsonb_build_object('won',won,'mine',mine,'theirs',theirs,'plunder',plunder,'rival',foe.name));
ELSIF p_action='friendrequest' THEN
 SELECT id INTO target FROM public.characters WHERE lower(name)=lower(trim(coalesce(p_payload->>'name','')));
 IF target IS NULL OR target=c.id THEN RAISE EXCEPTION 'Choose another existing player.'; END IF;
 SELECT * INTO f FROM public.friendships WHERE least(requester_id,recipient_id)=least(c.id,target) AND greatest(requester_id,recipient_id)=greatest(c.id,target) FOR UPDATE;
 IF FOUND THEN
  IF f.status='accepted' THEN RAISE EXCEPTION 'You are already friends.'; END IF;
  IF f.requester_id=c.id THEN RAISE EXCEPTION 'Your request is still waiting for an answer.'; END IF;
  UPDATE public.friendships SET status='accepted' WHERE id=f.id;
 ELSE
  IF (SELECT count(*) FROM public.friendships WHERE c.id IN (requester_id,recipient_id))>=50 THEN RAISE EXCEPTION 'Your friend list is full.'; END IF;
  INSERT INTO public.friendships(requester_id,recipient_id) VALUES(c.id,target);
 END IF;
ELSIF p_action='friendaccept' THEN
 UPDATE public.friendships SET status='accepted' WHERE id=(p_payload->>'id')::uuid AND recipient_id=c.id AND status='pending';
 IF NOT FOUND THEN RAISE EXCEPTION 'That request is gone.'; END IF;
ELSIF p_action='frienddecline' THEN
 DELETE FROM public.friendships WHERE id=(p_payload->>'id')::uuid AND recipient_id=c.id AND status='pending';
ELSIF p_action='friendremove' THEN
 DELETE FROM public.friendships WHERE id=(p_payload->>'id')::uuid AND c.id IN (requester_id,recipient_id);
ELSIF p_action='mailsend' THEN
 SELECT id INTO target FROM public.characters WHERE lower(name)=lower(trim(p_payload->>'recipient'));
 IF target IS NULL OR target=c.id THEN RAISE EXCEPTION 'Choose another existing player.'; END IF;
 IF char_length(trim(coalesce(p_payload->>'body',''))) NOT BETWEEN 1 AND 1000 THEN RAISE EXCEPTION 'Letters must contain 1 to 1000 characters.'; END IF;
 IF EXISTS(SELECT 1 FROM public.private_letters WHERE sender_id=c.id AND created_at>now()-interval '10 seconds') THEN RAISE EXCEPTION 'Wait ten seconds between letters.'; END IF;
 INSERT INTO public.private_letters(sender_id,recipient_id,body) VALUES(c.id,target,trim(p_payload->>'body'));
ELSIF p_action='mailread' THEN UPDATE public.private_letters SET read_at=coalesce(read_at,now()) WHERE id=(p_payload->>'id')::uuid AND recipient_id=c.id;
ELSIF p_action='maildelete' THEN DELETE FROM public.private_letters WHERE id=(p_payload->>'id')::uuid AND sender_id=c.id;
ELSIF p_action<>'state' THEN RAISE EXCEPTION 'Unknown social action.'; END IF;
SELECT coven_id INTO gid FROM public.coven_members WHERE character_id=c.id;
RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'result',result,
 'covens',coalesce((SELECT jsonb_agg(to_jsonb(x)) FROM(SELECT cv.id,cv.name,cv.leader_id,cv.level,cv.glory,cv.treasury,cv.wins,cv.losses,cv.war_ready_at,count(m.character_id)::integer AS members FROM public.covens cv LEFT JOIN public.coven_members m ON m.coven_id=cv.id GROUP BY cv.id ORDER BY cv.glory DESC,cv.level DESC,cv.created_at LIMIT 50)x),'[]'::jsonb),
 'membership',gid,
 'members',coalesce((SELECT jsonb_agg(to_jsonb(x)) FROM(SELECT ch.id,ch.name,ch.class,ch.gender,ch.level,m.donated FROM public.coven_members m JOIN public.characters ch ON ch.id=m.character_id WHERE m.coven_id=gid ORDER BY ch.level DESC,ch.name)x),'[]'::jsonb),
 'wars',coalesce((SELECT jsonb_agg(to_jsonb(x)) FROM(SELECT w.id,w.attacker_name,w.defender_name,w.attacker_power,w.defender_power,w.plunder,w.created_at,w.attacker_id=gid AS attacking,(w.attacker_id=gid)=w.attacker_won AS won FROM public.coven_wars w WHERE gid IN (w.attacker_id,w.defender_id) ORDER BY w.created_at DESC LIMIT 12)x),'[]'::jsonb),
 'friends',coalesce((SELECT jsonb_agg(to_jsonb(x)) FROM(SELECT fr.id,fr.status,fr.recipient_id=c.id AS incoming,ch.name,ch.class,ch.gender,ch.level FROM public.friendships fr JOIN public.characters ch ON ch.id=CASE WHEN fr.requester_id=c.id THEN fr.recipient_id ELSE fr.requester_id END WHERE c.id IN (fr.requester_id,fr.recipient_id) ORDER BY fr.status DESC,ch.name)x),'[]'::jsonb),
 'letters',coalesce((SELECT jsonb_agg(to_jsonb(x)) FROM(SELECT l.id,l.body,l.created_at,l.read_at,s.name AS sender,r.name AS recipient,l.sender_id=c.id AS sent FROM public.private_letters l JOIN public.characters s ON s.id=l.sender_id JOIN public.characters r ON r.id=l.recipient_id WHERE c.id IN(l.sender_id,l.recipient_id) ORDER BY l.created_at DESC LIMIT 50)x),'[]'::jsonb),
 'rankings',coalesce((SELECT jsonb_agg(to_jsonb(x)) FROM(SELECT ch.id,ch.name,ch.class,ch.gender,ch.level,ch.honor,ch.completed_missions FROM public.characters ch ORDER BY ch.honor DESC,ch.level DESC,ch.completed_missions DESC,ch.name LIMIT 100)x),'[]'::jsonb));
END $function$;