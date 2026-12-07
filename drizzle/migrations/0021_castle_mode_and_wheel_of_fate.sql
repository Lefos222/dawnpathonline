CREATE TABLE public.castles(
 character_id uuid PRIMARY KEY REFERENCES public.characters(id) ON DELETE CASCADE,
 wood integer NOT NULL DEFAULT 60,
 stone integer NOT NULL DEFAULT 60,
 buildings jsonb NOT NULL DEFAULT '{"keep":0,"lumber":0,"quarry":0,"store":0,"vault":0,"academy":0,"quarters":0}'::jsonb,
 wood_at timestamptz NOT NULL DEFAULT now(),
 stone_at timestamptz NOT NULL DEFAULT now(),
 gold_at timestamptz NOT NULL DEFAULT now(),
 xp_at timestamptz NOT NULL DEFAULT now(),
 construction jsonb,
 created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.castles TO authenticated;
GRANT ALL ON public.castles TO service_role;
ALTER TABLE public.castles ENABLE ROW LEVEL SECURITY;
CREATE POLICY castles_owner ON public.castles FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.characters c WHERE c.id=character_id AND c.user_id=auth.uid()));

CREATE TABLE public.wheel_spins(
 character_id uuid NOT NULL REFERENCES public.characters(id) ON DELETE CASCADE,
 request_id uuid NOT NULL,
 spin_date date NOT NULL,
 segment integer NOT NULL,
 prize text NOT NULL,
 amount integer NOT NULL,
 cost integer NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(character_id,request_id));
CREATE INDEX wheel_spins_day_idx ON public.wheel_spins(character_id,spin_date);
GRANT SELECT ON public.wheel_spins TO authenticated;
GRANT ALL ON public.wheel_spins TO service_role;
ALTER TABLE public.wheel_spins ENABLE ROW LEVEL SECURITY;
CREATE POLICY wheel_spins_owner ON public.wheel_spins FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.characters c WHERE c.id=character_id AND c.user_id=auth.uid()));

CREATE OR REPLACE FUNCTION public.dawn_castle(p_action text,p_payload jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.characters; k public.castles; b text; lvl int; nxt int; cw int; cs int; cg int; secs int; cap int; rate float8; hours float8; acc int; gain int; res text; cost int; remaining float8; beforegold int; beforestones int; bw int; bs int; bg int; ends timestamptz; result jsonb:='{}'::jsonb; finish boolean:=false;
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
 rate:=CASE b WHEN 'lumber' THEN 30*lvl WHEN 'quarry' THEN 30*lvl WHEN 'vault' THEN 10*lvl*c.level ELSE 2*lvl*c.level END;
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
 IF b IS NULL OR b NOT IN ('keep','lumber','quarry','store','vault','academy','quarters') THEN RAISE EXCEPTION 'Unknown building.'; END IF;
 IF k.construction IS NOT NULL THEN RAISE EXCEPTION 'Your builders are busy.'; END IF;
 lvl:=COALESCE((k.buildings->>b)::int,0); nxt:=lvl+1;
 IF nxt>20 THEN RAISE EXCEPTION 'This building is complete.'; END IF;
 IF b<>'keep' AND nxt>COALESCE((k.buildings->>'keep')::int,0) THEN RAISE EXCEPTION 'Raise your Keep first.'; END IF;
 bw:=CASE b WHEN 'keep' THEN 40 WHEN 'lumber' THEN 10 WHEN 'quarry' THEN 25 WHEN 'store' THEN 30 WHEN 'vault' THEN 45 WHEN 'academy' THEN 50 ELSE 35 END;
 bs:=CASE b WHEN 'keep' THEN 50 WHEN 'lumber' THEN 25 WHEN 'quarry' THEN 10 WHEN 'store' THEN 30 WHEN 'vault' THEN 45 WHEN 'academy' THEN 40 ELSE 35 END;
 bg:=CASE b WHEN 'keep' THEN 100 WHEN 'lumber' THEN 40 WHEN 'quarry' THEN 40 WHEN 'store' THEN 50 WHEN 'vault' THEN 0 WHEN 'academy' THEN 80 ELSE 60 END;
 cw:=floor(bw*power(nxt::float8,1.6::float8))::int; cs:=floor(bs*power(nxt::float8,1.6::float8))::int; cg:=floor(bg*power(nxt::float8,1.5::float8))::int;
 IF k.wood<cw THEN RAISE EXCEPTION 'Not enough Wood.'; END IF;
 IF k.stone<cs THEN RAISE EXCEPTION 'Not enough Stone.'; END IF;
 IF c.gold<cg THEN RAISE EXCEPTION 'Not enough Gold.'; END IF;
 secs:=floor(60*power(nxt::float8,1.7::float8)*(1-least(0.5,0.05*COALESCE((k.buildings->>'quarters')::int,0))))::int;
 k.wood:=k.wood-cw; k.stone:=k.stone-cs; c.gold:=c.gold-cg;
 k.construction:=jsonb_build_object('building',b,'level',nxt,'started',now(),'ends',now()+make_interval(secs=>secs));
ELSE RAISE EXCEPTION 'Unknown castle action.';
END IF;
UPDATE public.characters SET gold=c.gold,xp=c.xp,level=c.level,attribute_points=c.attribute_points,bloodstones=c.bloodstones,blood_energy=c.blood_energy WHERE id=c.id;
UPDATE public.castles SET wood=k.wood,stone=k.stone,buildings=k.buildings,wood_at=k.wood_at,stone_at=k.stone_at,gold_at=k.gold_at,xp_at=k.xp_at,construction=k.construction WHERE character_id=c.id;
IF c.gold<>beforegold OR c.bloodstones<>beforestones THEN INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,p_action,c.gold-beforegold,c.bloodstones-beforestones); END IF;
RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'castle',to_jsonb(k),'result',result);
END $$;
REVOKE ALL ON FUNCTION public.dawn_castle(text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.dawn_castle(text,jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.dawn_wheel(p_action text,p_payload jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.characters; k public.castles; s public.wheel_spins; request uuid; today date:=(now() AT TIME ZONE 'utc')::date; spins int; cost int; r float8; seg int; prize text; amount int; beforegold int; beforestones int; result jsonb:='{}'::jsonb;
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to play.'; END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Create a character first.'; END IF;
INSERT INTO public.castles(character_id) VALUES(c.id) ON CONFLICT DO NOTHING;
SELECT * INTO k FROM public.castles WHERE character_id=c.id FOR UPDATE;
beforegold:=c.gold; beforestones:=c.bloodstones;
SELECT count(*) INTO spins FROM public.wheel_spins WHERE character_id=c.id AND spin_date=today;
IF p_action='wheel' THEN
 request:=(p_payload->>'request')::uuid;
 IF request IS NULL THEN RAISE EXCEPTION 'The wheel did not hear you.'; END IF;
 SELECT * INTO s FROM public.wheel_spins WHERE character_id=c.id AND request_id=request;
 IF NOT FOUND THEN
  IF spins>=10 THEN RAISE EXCEPTION 'The wheel rests until tomorrow.'; END IF;
  cost:=CASE WHEN spins=0 THEN 0 ELSE 10 END;
  IF c.bloodstones<cost THEN RAISE EXCEPTION 'Not enough Petals.'; END IF;
  r:=random()*100;
  seg:=CASE WHEN r<24 THEN 0 WHEN r<40 THEN 1 WHEN r<58 THEN 2 WHEN r<64 THEN 3 WHEN r<80 THEN 4 WHEN r<90 THEN 5 WHEN r<98 THEN 6 ELSE 7 END;
  prize:=(ARRAY['gold','wood','xp','petals','stone','blood','gold','petals'])[seg+1];
  amount:=CASE seg WHEN 0 THEN 40*c.level WHEN 1 THEN 40+10*c.level WHEN 2 THEN 15*c.level WHEN 3 THEN 5 WHEN 4 THEN 40+10*c.level WHEN 5 THEN 25 WHEN 6 THEN 150*c.level ELSE 25 END;
  c.bloodstones:=c.bloodstones-cost;
  IF prize='gold' THEN c.gold:=c.gold+amount;
  ELSIF prize='petals' THEN c.bloodstones:=c.bloodstones+amount;
  ELSIF prize='blood' THEN c.blood_energy:=least(100,c.blood_energy+amount);
  ELSIF prize='wood' THEN k.wood:=k.wood+amount;
  ELSIF prize='stone' THEN k.stone:=k.stone+amount;
  ELSE
   c.xp:=c.xp+amount;
   WHILE c.xp>=floor(40*power(c.level,1.4)) LOOP c.xp:=c.xp-floor(40*power(c.level,1.4)); c.level:=c.level+1; c.attribute_points:=c.attribute_points+5; IF c.level%5=0 THEN c.bloodstones:=c.bloodstones+2; END IF; END LOOP;
  END IF;
  INSERT INTO public.wheel_spins(character_id,request_id,spin_date,segment,prize,amount,cost) VALUES(c.id,request,today,seg,prize,amount,cost) RETURNING * INTO s;
  spins:=spins+1;
  UPDATE public.characters SET gold=c.gold,xp=c.xp,level=c.level,attribute_points=c.attribute_points,bloodstones=c.bloodstones,blood_energy=c.blood_energy WHERE id=c.id;
  UPDATE public.castles SET wood=k.wood,stone=k.stone WHERE character_id=c.id;
  INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,'wheel',c.gold-beforegold,c.bloodstones-beforestones);
 END IF;
 result:=jsonb_build_object('spin',jsonb_build_object('segment',s.segment,'prize',s.prize,'amount',s.amount,'cost',s.cost));
ELSIF p_action<>'wheelstate' THEN RAISE EXCEPTION 'Unknown wheel action.';
END IF;
RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'castle',to_jsonb(k),'wheel',jsonb_build_object('spins',spins),'result',result);
END $$;
REVOKE ALL ON FUNCTION public.dawn_wheel(text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.dawn_wheel(text,jsonb) TO authenticated;