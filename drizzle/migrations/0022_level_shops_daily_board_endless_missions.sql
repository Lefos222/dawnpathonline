ALTER TABLE public.characters ADD COLUMN IF NOT EXISTS board_month text, ADD COLUMN IF NOT EXISTS board_claims integer NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS board_date date;

CREATE OR REPLACE FUNCTION public.dawn_board(p_action text, p_payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE c public.characters; k public.castles; d date:=(now() AT TIME ZONE 'utc')::date; mkey text; days int; seed int; n int; kind text; amount int; beforegold int; beforestones int;
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to enter the world.'; END IF;
IF p_action<>'boardclaim' THEN RAISE EXCEPTION 'Unknown board action.'; END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Create a character first.'; END IF;
INSERT INTO public.castles(character_id) VALUES(c.id) ON CONFLICT DO NOTHING;
SELECT * INTO k FROM public.castles WHERE character_id=c.id FOR UPDATE;
beforegold:=c.gold; beforestones:=c.bloodstones;
mkey:=to_char(d,'YYYY-MM'); days:=extract(day FROM (date_trunc('month',d)+interval '1 month'-interval '1 day'))::int; seed:=extract(year FROM d)::int*12+extract(month FROM d)::int;
IF c.board_month IS DISTINCT FROM mkey THEN c.board_month:=mkey; c.board_claims:=0; END IF;
IF c.board_date=d THEN RAISE EXCEPTION 'Today’s gift has already been claimed.'; END IF;
IF c.board_claims>=days THEN RAISE EXCEPTION 'This month’s board is complete.'; END IF;
n:=c.board_claims+1;
IF n=days THEN kind:='petals'; amount:=50;
ELSIF n%7=0 THEN kind:='petals'; amount:=10;
ELSE kind:=(ARRAY['gold','xp','wood','stone','blood','gold'])[(n+seed)%6+1];
 amount:=CASE kind WHEN 'gold' THEN c.level*(30+2*n) WHEN 'xp' THEN c.level*(8+n) WHEN 'blood' THEN 30 ELSE 40+5*n END;
END IF;
IF kind='gold' THEN c.gold:=c.gold+amount;
ELSIF kind='petals' THEN c.bloodstones:=c.bloodstones+amount;
ELSIF kind='blood' THEN c.blood_energy:=least(100,c.blood_energy+amount);
ELSIF kind='wood' THEN k.wood:=k.wood+amount;
ELSIF kind='stone' THEN k.stone:=k.stone+amount;
ELSE c.xp:=c.xp+amount;
 WHILE c.xp>=floor(40*power(c.level,1.4)) LOOP c.xp:=c.xp-floor(40*power(c.level,1.4)); c.level:=c.level+1; c.attribute_points:=c.attribute_points+5; IF c.level%5=0 THEN c.bloodstones:=c.bloodstones+2; END IF; END LOOP;
END IF;
c.board_claims:=n; c.board_date:=d;
UPDATE public.characters SET gold=c.gold,xp=c.xp,level=c.level,attribute_points=c.attribute_points,bloodstones=c.bloodstones,blood_energy=c.blood_energy,board_month=c.board_month,board_claims=c.board_claims,board_date=c.board_date WHERE id=c.id;
UPDATE public.castles SET wood=k.wood,stone=k.stone WHERE character_id=c.id;
INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,'boardclaim',c.gold-beforegold,c.bloodstones-beforestones);
RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'castle',to_jsonb(k),'result',jsonb_build_object('board',jsonb_build_object('day',n,'kind',kind,'amount',amount)));
END $function$;
REVOKE ALL ON FUNCTION public.dawn_board(text,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.dawn_board(text,jsonb) TO authenticated, service_role;

DO $patch$
DECLARE s text; a text; b text;
BEGIN
 -- Shops: every stocked piece is sold at the buyer's level.
 s:=pg_get_functiondef('public.dawn_loadout(text,jsonb)'::regprocedure);
 a:=$a$IF (item->>'requiredLevel')::integer>c.level THEN RAISE EXCEPTION 'Reach level$a$; b:=$b$IF false THEN RAISE EXCEPTION 'Reach level$b$;
 IF position(a in s)=0 THEN RAISE EXCEPTION 'loadout level gate not found'; END IF; s:=replace(s,a,b);
 a:=$a$cost:=floor(greatest(c.level,(item->>'requiredLevel')::integer)*$a$; b:=$b$cost:=floor(c.level*$b$;
 IF position(a in s)=0 THEN RAISE EXCEPTION 'loadout price not found'; END IF; s:=replace(s,a,b);
 EXECUTE s;
 -- Missions keep the contract's own name and enemy portrait; rewards still follow the tier.
 s:=pg_get_functiondef('public.dawn_core(text,jsonb)'::regprocedure);
 a:=$a$title:=CASE p WHEN 1 THEN 'Hunt the Inquisition Scout' WHEN 2 THEN 'Clear the Forgotten Crypt' ELSE$a$; b:=$b$title:=CASE WHEN p_payload->>'name' ~ '^[A-Za-z’ -]{3,60}$' THEN p_payload->>'name' WHEN p=1 THEN 'Hunt the Inquisition Scout' WHEN p=2 THEN 'Clear the Forgotten Crypt' ELSE$b$;
 IF position(a in s)=0 THEN RAISE EXCEPTION 'mission title not found'; END IF; s:=replace(s,a,b);
 a:=$a$c.activity:=jsonb_build_object('type','mission','name',title,'id',p,$a$; b:=$b$c.activity:=jsonb_build_object('type','mission','name',title,'id',p,'look',CASE WHEN p_payload->>'look' ~ '^[0-9]{1,2}$' AND (p_payload->>'look')::int<36 THEN (p_payload->>'look')::int ELSE p-1 END,$b$;
 IF position(a in s)=0 THEN RAISE EXCEPTION 'mission activity not found'; END IF; s:=replace(s,a,b);
 EXECUTE s;
 s:=pg_get_functiondef('public.dawn_battle()'::regprocedure);
 a:=$a$coalesce((activity->>'monster')::integer,(activity->>'id')::integer-1)$a$; b:=$b$coalesce((activity->>'monster')::integer,(activity->>'look')::integer,(activity->>'id')::integer-1)$b$;
 IF position(a in s)=0 THEN RAISE EXCEPTION 'battle monster not found'; END IF; s:=replace(s,a,b);
 EXECUTE s;
 -- Catacombs: twelve more enemies.
 s:=pg_get_functiondef('public.dawn_expand(text,jsonb)'::regprocedure);
 a:=$a$idx NOT BETWEEN 0 AND 23$a$; b:=$b$idx NOT BETWEEN 0 AND 35$b$;
 IF position(a in s)=0 THEN RAISE EXCEPTION 'hunt range not found'; END IF; s:=replace(s,a,b);
 a:=$a$'Thorn Revenant','Ashlord']$a$; b:=$b$'Thorn Revenant','Ashlord','Grave Hound','Hollow Nun','Cursed Scarecrow','Drowned Sailor','Carrion Harpy','Night Hag','Rotting Ogre','Iron Maiden','Lich Scholar','Blood Baron','Bat Swarm','Dawnbreaker Seraph']$b$;
 IF position(a in s)=0 THEN RAISE EXCEPTION 'hunt names not found'; END IF; s:=replace(s,a,b);
 a:=$a$cost:=c.level*(40+idx*20);$a$; b:=$b$IF idx>5 THEN RAISE EXCEPTION 'Unknown selection.'; END IF; cost:=c.level*(40+idx*20);$b$;
 IF position(a in s)=0 THEN RAISE EXCEPTION 'magic range not found'; END IF; s:=replace(s,a,b);
 EXECUTE s;
 -- The monthly board replaces the old seven-day reward.
 s:=pg_get_functiondef('public.dawn_game(text,jsonb)'::regprocedure);
 a:=$a$IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to enter the world.'; END IF;$a$; b:=$b$IF p_action='daily' THEN RAISE EXCEPTION 'Claim today’s gift on the daily board.'; END IF; IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to enter the world.'; END IF;$b$;
 IF position(a in s)=0 THEN RAISE EXCEPTION 'game entry not found'; END IF; s:=replace(s,a,b);
 EXECUTE s;
END $patch$;