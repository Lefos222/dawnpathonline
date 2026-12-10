CREATE SEQUENCE IF NOT EXISTS public.castle_map_slot_seq MINVALUE 0 START 0;

CREATE OR REPLACE FUNCTION public.dawn_map_site(n integer, axis integer)
 RETURNS integer LANGUAGE plpgsql IMMUTABLE SET search_path TO 'public'
AS $function$
DECLARE k int; t int; m int; sx int; sy int;
BEGIN
 IF n IS NULL OR n<=0 THEN RETURN 0; END IF;
 k:=ceil((sqrt((n+1)::double precision)-1)/2)::int; t:=2*k; m:=(2*k+1)*(2*k+1)-1;
 IF n>=m-t THEN sx:=k-(m-n); sy:=-k;
 ELSIF n>=m-2*t THEN sx:=-k; sy:=-k+(m-t-n);
 ELSIF n>=m-3*t THEN sx:=-k+(m-2*t-n); sy:=k;
 ELSE sx:=k; sy:=k-(m-3*t-n);
 END IF;
 RETURN CASE WHEN axis=0 THEN sx ELSE sy END;
END $function$;

INSERT INTO public.castles(character_id) SELECT id FROM public.characters ON CONFLICT DO NOTHING;

ALTER TABLE public.castles ADD COLUMN IF NOT EXISTS map_slot integer NOT NULL DEFAULT nextval('public.castle_map_slot_seq');
ALTER SEQUENCE public.castle_map_slot_seq OWNED BY public.castles.map_slot;
ALTER TABLE public.castles ADD COLUMN IF NOT EXISTS map_x integer GENERATED ALWAYS AS (public.dawn_map_site(map_slot,0)) STORED;
ALTER TABLE public.castles ADD COLUMN IF NOT EXISTS map_y integer GENERATED ALWAYS AS (public.dawn_map_site(map_slot,1)) STORED;
CREATE UNIQUE INDEX IF NOT EXISTS castles_map_slot_key ON public.castles(map_slot);
CREATE INDEX IF NOT EXISTS castles_map_site_idx ON public.castles(map_x,map_y);

CREATE OR REPLACE FUNCTION public.dawn_character_castle()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
 INSERT INTO public.castles(character_id) VALUES(NEW.id) ON CONFLICT DO NOTHING;
 RETURN NEW;
END $function$;
REVOKE ALL ON FUNCTION public.dawn_character_castle() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS dawn_character_castle ON public.characters;
CREATE TRIGGER dawn_character_castle AFTER INSERT ON public.characters FOR EACH ROW EXECUTE FUNCTION public.dawn_character_castle();

CREATE OR REPLACE FUNCTION public.dawn_raid(p_action text, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE c public.characters; k public.castles; d public.characters; dk public.castles; r public.castle_raids;
  me uuid; target uuid; req uuid; today date; used int; cap int; mine int; base int; atk int; def int; dkeep int; won boolean;
  lw int:=0; ls int:=0; lg int:=0; outcome jsonb:=NULL; targets jsonb; chronicle jsonb;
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
  cap:=300+400*COALESCE((k.buildings->>'store')::int,0);
  dkeep:=COALESCE((dk.buildings->>'keep')::int,0);
  base:=d.level*20+COALESCE((SELECT sum(value::integer) FROM jsonb_each_text(d.attributes)),0);
  atk:=floor(mine*(0.9+random()*0.2))::int;
  def:=floor(base*(1+0.03*dkeep)*(0.9+random()*0.2))::int;
  won:=atk>def;
  IF won THEN
   lw:=least(floor(dk.wood*0.2)::int,greatest(0,cap-k.wood));
   ls:=least(floor(dk.stone*0.2)::int,greatest(0,cap-k.stone));
   lg:=floor(60*public.dawn_gold_scale(c.level)*(1+0.05*dkeep))::int;
   UPDATE public.castles SET wood=wood-lw,stone=stone-ls,shield_until=now()+interval '2 hours' WHERE character_id=d.id;
   UPDATE public.castles SET wood=wood+lw,stone=stone+ls WHERE character_id=c.id;
   UPDATE public.characters SET gold=gold+lg WHERE id=c.id;
   c.gold:=c.gold+lg;
   INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,'raidattack',lg,0);
  END IF;
  INSERT INTO public.castle_raids(attacker_id,defender_id,attacker_name,defender_name,request_id,raid_day,won,attack,defence,wood,stone,gold)
   VALUES(c.id,d.id,c.name,d.name,req,today,won,atk,def,lw,ls,lg);
  outcome:=jsonb_build_object('won',won,'attack',atk,'defence',def,'wood',lw,'stone',ls,'gold',lg,'rival',d.name);
 END IF;
ELSIF p_action<>'raidmap' THEN RAISE EXCEPTION 'Unknown raid action.';
END IF;
SELECT * INTO k FROM public.castles WHERE character_id=c.id;
SELECT count(*) INTO used FROM public.castle_raids WHERE attacker_id=c.id AND raid_day=today;
cap:=300+400*COALESCE((k.buildings->>'store')::int,0);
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
  floor((ch.level*20+COALESCE((SELECT sum(value::integer) FROM jsonb_each_text(ch.attributes)),0))*(1+0.03*COALESCE((ck.buildings->>'keep')::int,0)))::int AS defence,
  least(floor(ck.wood*0.2)::int,greatest(0,cap-k.wood)) AS wood,
  least(floor(ck.stone*0.2)::int,greatest(0,cap-k.stone)) AS stone,
  floor(60*public.dawn_gold_scale(c.level)*(1+0.05*COALESCE((ck.buildings->>'keep')::int,0)))::int AS gold,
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
 'raids',jsonb_build_object('left',greatest(0,3-used),'power',mine,'home',jsonb_build_object('x',k.map_x,'y',k.map_y),'total',total,'targets',targets,'log',chronicle));
END $function$;