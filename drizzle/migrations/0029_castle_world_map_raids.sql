ALTER TABLE public.castles ADD COLUMN IF NOT EXISTS shield_until timestamptz;

CREATE TABLE public.castle_raids (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attacker_id uuid NOT NULL REFERENCES public.characters(id) ON DELETE CASCADE,
  defender_id uuid NOT NULL REFERENCES public.characters(id) ON DELETE CASCADE,
  attacker_name text NOT NULL,
  defender_name text NOT NULL,
  request_id uuid NOT NULL,
  raid_day date NOT NULL,
  won boolean NOT NULL,
  attack integer NOT NULL,
  defence integer NOT NULL,
  wood integer NOT NULL DEFAULT 0,
  stone integer NOT NULL DEFAULT 0,
  gold integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (attacker_id, request_id)
);
CREATE INDEX castle_raids_attacker_day_idx ON public.castle_raids (attacker_id, raid_day);
CREATE INDEX castle_raids_defender_idx ON public.castle_raids (defender_id, created_at DESC);
GRANT SELECT ON public.castle_raids TO authenticated;
GRANT ALL ON public.castle_raids TO service_role;
ALTER TABLE public.castle_raids ENABLE ROW LEVEL SECURITY;
CREATE POLICY castle_raids_read ON public.castle_raids FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.characters ch WHERE ch.user_id = (SELECT auth.uid()) AND ch.id IN (castle_raids.attacker_id, castle_raids.defender_id)));

CREATE OR REPLACE FUNCTION public.dawn_raid(p_action text, p_payload jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $fn$
DECLARE c public.characters; k public.castles; d public.characters; dk public.castles; r public.castle_raids;
  me uuid; target uuid; req uuid; today date; used int; cap int; mine int; base int; atk int; def int; dkeep int; won boolean;
  lw int:=0; ls int:=0; lg int:=0; outcome jsonb:=NULL; targets jsonb; chronicle jsonb;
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
SELECT COALESCE(jsonb_agg(to_jsonb(t)-'rn' ORDER BY t.rn),'[]'::jsonb) INTO targets FROM (
 SELECT ch.id, ch.name, ch.level, ch.class, ch.gender, ch.race,
  COALESCE((ck.buildings->>'keep')::int,0) AS keep,
  floor((ch.level*20+COALESCE((SELECT sum(value::integer) FROM jsonb_each_text(ch.attributes)),0))*(1+0.03*COALESCE((ck.buildings->>'keep')::int,0)))::int AS defence,
  least(floor(COALESCE(ck.wood,60)*0.2)::int,greatest(0,cap-k.wood)) AS wood,
  least(floor(COALESCE(ck.stone,60)*0.2)::int,greatest(0,cap-k.stone)) AS stone,
  floor(60*public.dawn_gold_scale(c.level)*(1+0.05*COALESCE((ck.buildings->>'keep')::int,0)))::int AS gold,
  CASE WHEN ck.shield_until>now() THEN ck.shield_until END AS shield,
  row_number() OVER (ORDER BY abs(ch.level-c.level), md5(ch.id::text||today::text)) AS rn
 FROM public.characters ch LEFT JOIN public.castles ck ON ck.character_id=ch.id
 WHERE ch.id<>c.id AND COALESCE(ch.owner_id,ch.user_id) IS DISTINCT FROM me
 ORDER BY abs(ch.level-c.level), md5(ch.id::text||today::text) LIMIT 8) t;
SELECT COALESCE(jsonb_agg(to_jsonb(l) ORDER BY l.at DESC),'[]'::jsonb) INTO chronicle FROM (
 SELECT x.id, x.attacker_name AS attacker, x.defender_name AS defender, (x.attacker_id=c.id) AS mine, x.won, x.wood, x.stone, x.gold, x.created_at AS at
 FROM public.castle_raids x WHERE x.attacker_id=c.id OR x.defender_id=c.id ORDER BY x.created_at DESC LIMIT 6) l;
RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'castle',to_jsonb(k),
 'result',CASE WHEN outcome IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('raid',outcome) END,
 'raids',jsonb_build_object('left',greatest(0,3-used),'power',mine,'targets',targets,'log',chronicle));
END $fn$;
REVOKE EXECUTE ON FUNCTION public.dawn_raid(text,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.dawn_raid(text,jsonb) TO authenticated, service_role;