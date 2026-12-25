CREATE TABLE IF NOT EXISTS public.titan_wounds(
 week date NOT NULL, character_id uuid NOT NULL REFERENCES public.characters(id) ON DELETE CASCADE,
 wounds integer NOT NULL DEFAULT 0, best integer NOT NULL DEFAULT 0, assaults integer NOT NULL DEFAULT 0, day date, claimed jsonb NOT NULL DEFAULT '[]'::jsonb,
 PRIMARY KEY(week,character_id));
CREATE INDEX IF NOT EXISTS titan_wounds_character ON public.titan_wounds(character_id);
CREATE INDEX IF NOT EXISTS titan_wounds_rank ON public.titan_wounds(week,wounds DESC);
GRANT SELECT ON public.titan_wounds TO authenticated; GRANT ALL ON public.titan_wounds TO service_role;
ALTER TABLE public.titan_wounds ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Players read their own Titan wounds" ON public.titan_wounds;
CREATE POLICY "Players read their own Titan wounds" ON public.titan_wounds FOR SELECT TO authenticated USING (EXISTS(SELECT 1 FROM public.characters ch WHERE ch.id=character_id AND ch.user_id=auth.uid()));
CREATE OR REPLACE FUNCTION public.dawn_fight(p_action text, p_payload jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE c public.characters; k public.castles; s jsonb; today date:=(now() AT TIME ZONE 'Europe/Athens')::date; fx int; fy int; site jsonb; kd int; rnk int; mv text; foe jsonb; spoils jsonb:='{}'; win bool; e int; stp int; boss bool; g int; x int; item jsonb; pet int; old int; gk text; gem jsonb; hh jsonb; tw public.titan_wounds; wk date:=date_trunc('week',(now() AT TIME ZONE 'Europe/Athens')::date)::date; w int; last_ int:=60;
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to fight.'; END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Create a character first.'; END IF;
INSERT INTO public.castles(character_id) VALUES(c.id) ON CONFLICT DO NOTHING;
UPDATE public.castles SET foe_day=today,foe_fights=0,foe_slain='[]' WHERE character_id=c.id AND foe_day IS DISTINCT FROM today;
SELECT * INTO k FROM public.castles WHERE character_id=c.id FOR UPDATE;
s:=c.fight;
IF p_action='fightstart' THEN
 IF s IS NULL OR (s->>'done')::bool THEN
  IF p_payload->>'kind'='story' THEN
   stp:=c.story_step; boss:=stp%6=5; e:=1+floor(stp*1.6)::int;
   foe:=public.dawn_beast(e,CASE WHEN boss THEN 1.5 ELSE 0.95 END,CASE WHEN boss THEN 1.12 ELSE 0.95 END,CASE WHEN boss THEN stp/6 ELSE stp END);
   s:=jsonb_build_object('kind','story','step',stp,'boss',boss);
  ELSIF p_payload->>'kind'='titan' THEN
   INSERT INTO public.titan_wounds(week,character_id) VALUES(wk,c.id) ON CONFLICT DO NOTHING;
   UPDATE public.titan_wounds SET day=today,assaults=0 WHERE week=wk AND character_id=c.id AND day IS DISTINCT FROM today;
   SELECT * INTO tw FROM public.titan_wounds WHERE week=wk AND character_id=c.id FOR UPDATE;
   IF tw.assaults>=3 THEN RAISE EXCEPTION 'You have assaulted the Titan three times today.'; END IF;
   UPDATE public.titan_wounds SET assaults=assaults+1 WHERE week=wk AND character_id=c.id;
   foe:=public.dawn_beast(c.level,60,1.25,1);
   s:=jsonb_build_object('kind','titan','week',wk,'boss',true,'last',10);
  ELSE
   IF coalesce(p_payload->>'x','') !~ '^-?[0-9]{1,7}$' OR coalesce(p_payload->>'y','') !~ '^-?[0-9]{1,7}$' THEN RAISE EXCEPTION 'Choose an enemy to fight.'; END IF;
   fx:=(p_payload->>'x')::int; fy:=(p_payload->>'y')::int; site:=public.dawn_site(fx,fy); kd:=(site->>'kd')::int; rnk:=(site->>'rank')::int;
   IF kd=0 THEN RAISE EXCEPTION 'Nobody guards this chest.'; END IF;
   IF k.foe_fights>=20 THEN RAISE EXCEPTION 'You have hunted twenty enemies today.'; END IF;
   IF k.foe_slain ? (fx||':'||fy) THEN RAISE EXCEPTION 'That enemy is already slain.'; END IF;
   UPDATE public.castles SET foe_fights=foe_fights+1 WHERE character_id=c.id; k.foe_fights:=k.foe_fights+1;
   foe:=public.dawn_beast(c.level,CASE WHEN kd=3 THEN 2.0 ELSE (ARRAY[0.8,1.0,1.2,1.4,1.7])[rnk+1] END,CASE WHEN kd=3 THEN 1.42 ELSE (ARRAY[0.85,1.05,1.3,1.5,1.5])[rnk+1] END,abs(fx*3+fy*5));
   s:=jsonb_build_object('kind','foe','x',fx,'y',fy,'site',kd,'rank',rnk,'boss',rnk=4);
  END IF;
  hh:=public.dawn_fighter(c,(foe->>'level')::int)||'{"draughts":1}'::jsonb;
  s:=s||jsonb_build_object('r',0,'h',hh,'f',foe,'log','[]'::jsonb,'fury',CASE WHEN (s->>'boss')::bool THEN 0.32 ELSE 0.24 END,'intent',CASE WHEN random()<0.25 THEN 'heavy' ELSE 'attack' END);
 END IF;
ELSIF p_action='fightturn' THEN
 IF s IS NULL THEN RAISE EXCEPTION 'No battle is under way.'; END IF;
 mv:=p_payload->>'move';
 IF mv IS NULL OR mv NOT IN ('strike','power','guard','draught','auto','flee') THEN RAISE EXCEPTION 'Unknown move.'; END IF;
 IF NOT coalesce((s->>'done')::bool,false) AND coalesce(p_payload->>'turn','')=s->>'r' THEN
  s:=s||'{"log":[]}'; last_:=coalesce((s->>'last')::int,60);
  IF mv='flee' THEN s:=s||'{"fled":true}';
  ELSIF mv='auto' THEN
   WHILE (s->'h'->>'hp')::numeric>0 AND (s->'f'->>'hp')::numeric>0 AND (s->>'r')::int<last_ LOOP s:=public.dawn_round(s,public.dawn_instinct(s)); END LOOP;
  ELSE
   IF mv='power' AND (s->'h'->>'cd')::int>1 THEN RAISE EXCEPTION 'Your power is not ready yet.'; END IF;
   IF mv='draught' AND coalesce((s->'h'->>'draughts')::int,0)<1 THEN RAISE EXCEPTION 'Your draught is already spent.'; END IF;
   s:=public.dawn_round(s,mv);
  END IF;
  IF (s->>'fled')::bool OR (s->'h'->>'hp')::numeric<=0 OR (s->'f'->>'hp')::numeric<=0 OR (s->>'r')::int>=last_ THEN
   win:=(s->'h'->>'hp')::numeric>0 AND (s->'f'->>'hp')::numeric<=0 AND NOT coalesce((s->>'fled')::bool,false);
   c.potion_buffs:=coalesce((SELECT jsonb_object_agg(key,jsonb_set(value,'{remaining}',to_jsonb(greatest(0,(value->>'remaining')::integer-1)))) FROM jsonb_each(c.potion_buffs)),'{}');
   UPDATE public.characters SET potion_buffs=c.potion_buffs WHERE id=c.id;
   IF s->>'kind'='foe' THEN
    IF win THEN spoils:=public.dawn_spoils(c.id,(s->>'x')::int,(s->>'y')::int); END IF;
   ELSIF s->>'kind'='titan' THEN
    -- Wounds are damage weighed against a creature of the hero's own level, so every hero counts alike.
    w:=floor(100*((s->'f'->>'max')::numeric-(s->'f'->>'hp')::numeric)/((s->'f'->>'max')::numeric/60))::int; win:=w>0;
    g:=floor(40*public.dawn_gold_scale(c.level)*least(3,w/100.0))::int; x:=floor(10*c.level*least(3,w/100.0))::int;
    UPDATE public.titan_wounds SET wounds=wounds+w,best=greatest(best,w) WHERE week=(s->>'week')::date AND character_id=c.id;
    old:=c.bloodstones; c:=public.dawn_gain(c,g,x);
    UPDATE public.characters SET gold=c.gold,xp=c.xp,level=c.level,attribute_points=c.attribute_points,bloodstones=c.bloodstones WHERE id=c.id;
    INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,'titan',g,c.bloodstones-old);
    spoils:=jsonb_build_object('gold',g,'xp',x,'wounds',w);
   ELSE
    stp:=(s->>'step')::int; g:=0; old:=c.bloodstones;
    IF win AND c.story_step=stp THEN
     e:=1+floor(stp*1.6)::int; boss:=stp%6=5; pet:=CASE WHEN boss THEN 8 ELSE 0 END;
     g:=floor((50+70*power(e::float8,0.7::float8))*(CASE WHEN boss THEN 2.5 ELSE 1 END)*(1+0.02*coalesce((c.talents->>'greed')::int,0)))::int; x:=floor(18*power(e::float8,1.4::float8)*(CASE WHEN boss THEN 1.8 ELSE 1 END)*(1+0.02*coalesce((c.talents->>'lore')::int,0)))::int;
     IF boss THEN
      c.hearts:=c.hearts+5; c.iron:=c.iron+6;
      IF jsonb_array_length(c.inventory)<10 THEN
       fx:=2206+((stp/6)%10)*3+floor(random()*3)::int; SELECT definition INTO item FROM public.gear_catalog WHERE catalog_id=fx;
       IF item IS NOT NULL THEN item:=public.dawn_item_make(item||jsonb_build_object('id',gen_random_uuid(),'equipped',false,'sell',floor(public.dawn_gold_scale(c.level)*100)::int),c.level,3); c.inventory:=c.inventory||jsonb_build_array(item); END IF;
      END IF;
      IF c.level>=50 THEN gk:=(ARRAY['ruby','topaz','sapphire','onyx','opal'])[1+least(4,floor(random()*5)::int)]; gem:=jsonb_build_object('kind',gk,'level',public.dawn_gem_base(c.level)+1); c.gems:=jsonb_set(c.gems,ARRAY[gk||':'||(gem->>'level')],to_jsonb(coalesce((c.gems->>(gk||':'||(gem->>'level')))::int,0)+1)); END IF;
     END IF;
     c.bloodstones:=c.bloodstones+pet; c:=public.dawn_gain(c,g,x); c.story_step:=stp+1;
     UPDATE public.characters SET gold=c.gold,xp=c.xp,level=c.level,attribute_points=c.attribute_points,bloodstones=c.bloodstones,hearts=c.hearts,iron=c.iron,gems=c.gems,inventory=c.inventory,story_step=c.story_step WHERE id=c.id;
     spoils:=jsonb_build_object('gold',g,'xp',x,'petals',pet,'hearts',CASE WHEN boss THEN 5 ELSE 0 END,'iron',CASE WHEN boss THEN 6 ELSE 0 END,'loot',item,'gem',gem);
    END IF;
    IF NOT coalesce((s->>'fled')::bool,false) THEN INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,'story',g,c.bloodstones-old); END IF;
   END IF;
   s:=s||jsonb_build_object('done',true,'won',win,'spoils',spoils);
   SELECT * INTO c FROM public.characters WHERE id=c.id; SELECT * INTO k FROM public.castles WHERE character_id=c.id;
  END IF;
 END IF;
ELSIF p_action='fightclose' THEN IF (s->>'done')::bool THEN s:=NULL; END IF;
ELSE RAISE EXCEPTION 'Unknown battle action.';
END IF;
UPDATE public.characters SET fight=s WHERE id=c.id; c.fight:=s;
hh:=public.dawn_fighter(c,c.level);
RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'castle',to_jsonb(k),'result','{}'::jsonb,'fight',s,'foes',jsonb_build_object('left',greatest(0,20-k.foe_fights),'power',(hh->>'atk')::numeric,'health',(hh->>'max')::numeric,'slain',k.foe_slain));
END $f$;

-- The weekly Blood Titan: every hero's wounds, the realm's total, and the chests they open.
CREATE OR REPLACE FUNCTION public.dawn_titan(p_action text, p_payload jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $f$
DECLARE c public.characters; tw public.titan_wounds; today date:=(now() AT TIME ZONE 'Europe/Athens')::date; wk date:=date_trunc('week',(now() AT TIME ZONE 'Europe/Athens')::date)::date; tier int; realm bigint; heads int; pet int; hrt int; fe int; item jsonb; result jsonb:='{}'; board jsonb;
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first.'; END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Create a character first.'; END IF;
INSERT INTO public.titan_wounds(week,character_id) VALUES(wk,c.id) ON CONFLICT DO NOTHING;
SELECT * INTO tw FROM public.titan_wounds WHERE week=wk AND character_id=c.id FOR UPDATE;
SELECT coalesce(sum(wounds),0),count(*) FILTER (WHERE wounds>0) INTO realm,heads FROM public.titan_wounds WHERE week=wk;
IF p_action='titanclaim' THEN
 IF coalesce(p_payload->>'tier','') !~ '^[0-4]$' THEN RAISE EXCEPTION 'Unknown chest.'; END IF; tier:=(p_payload->>'tier')::int;
 IF tw.claimed @> to_jsonb(tier) THEN RAISE EXCEPTION 'That chest is already yours.'; END IF;
 IF tier<4 AND tw.wounds<(ARRAY[300,1000,2000,3500])[tier+1] OR tier=4 AND (tw.wounds<300 OR realm<1500*greatest(1,heads)) THEN RAISE EXCEPTION 'The Titan has not bled enough yet.'; END IF;
 pet:=(ARRAY[3,6,10,15,10])[tier+1]; hrt:=(ARRAY[0,4,8,12,5])[tier+1]; fe:=(ARRAY[3,6,10,15,5])[tier+1];
 IF tier=3 THEN IF jsonb_array_length(c.inventory)>=10 THEN RAISE EXCEPTION 'Make room in your backpack first.'; END IF; item:=public.dawn_loot(c.level,3); c.inventory:=c.inventory||jsonb_build_array(item); END IF;
 c.bloodstones:=c.bloodstones+pet; c.hearts:=c.hearts+hrt; c.iron:=c.iron+fe; tw.claimed:=tw.claimed||to_jsonb(tier);
 UPDATE public.characters SET bloodstones=c.bloodstones,hearts=c.hearts,iron=c.iron,inventory=c.inventory WHERE id=c.id; UPDATE public.titan_wounds SET claimed=tw.claimed WHERE week=wk AND character_id=c.id;
 INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,'titanclaim',0,pet);
 result:=jsonb_build_object('oath',jsonb_build_object('gold',0,'xp',0,'petals',pet,'hearts',hrt,'iron',fe,'loot',item));
ELSIF p_action<>'titanstate' THEN RAISE EXCEPTION 'Unknown action.'; END IF;
SELECT coalesce(jsonb_agg(to_jsonb(q)),'[]') INTO board FROM (SELECT ch.name,ch.class,ch.gender,ch.level,t.wounds,(ch.id=c.id) AS mine FROM public.titan_wounds t JOIN public.characters ch ON ch.id=t.character_id WHERE t.week=wk AND t.wounds>0 ORDER BY t.wounds DESC,ch.name LIMIT 10) q;
RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'result',result,'titan',jsonb_build_object('index',((wk-date '2026-01-05')/7)%4,'ends',((wk+7)::timestamp AT TIME ZONE 'Europe/Athens'),'left',CASE WHEN tw.day=today THEN greatest(0,3-tw.assaults) ELSE 3 END,'wounds',tw.wounds,'best',tw.best,'claimed',tw.claimed,'realm',realm,'goal',1500*greatest(1,heads),'board',board));
END $f$;
REVOKE ALL ON FUNCTION public.dawn_titan(text,jsonb), public.dawn_fight(text,jsonb) FROM PUBLIC, anon; GRANT EXECUTE ON FUNCTION public.dawn_titan(text,jsonb), public.dawn_fight(text,jsonb) TO authenticated, service_role;
