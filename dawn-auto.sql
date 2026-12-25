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
 -- The same request asked twice gets the same battle back; a battle nobody has seen yet is shown before a new one starts.
 IF coalesce(length(p_payload->>'request'),99)>64 THEN RAISE EXCEPTION 'The battle could not begin. Try again.'; END IF;
 IF s IS NULL OR ((s->>'done')::bool AND s->>'request' IS DISTINCT FROM p_payload->>'request') THEN
  IF p_payload->>'kind'='story' THEN
   stp:=c.story_step; boss:=stp%6=5; e:=1+floor(stp*1.6)::int;
   foe:=public.dawn_beast(e,CASE WHEN boss THEN 1.5 ELSE 0.95 END,CASE WHEN boss THEN 1.25 ELSE 0.95 END,CASE WHEN boss THEN stp/6 ELSE stp END);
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
   foe:=public.dawn_beast(c.level,CASE WHEN kd=3 THEN 2.0 ELSE (ARRAY[0.8,1.0,1.2,1.4,1.7])[rnk+1] END,CASE WHEN kd=3 THEN 1.85 ELSE (ARRAY[0.85,1.05,1.35,1.65,1.85])[rnk+1] END,abs(fx*3+fy*5));
   s:=jsonb_build_object('kind','foe','x',fx,'y',fy,'site',kd,'rank',rnk,'boss',rnk=4);
  END IF;
  hh:=public.dawn_fighter(c,(foe->>'level')::int)||'{"draughts":1}'::jsonb;
  s:=s||jsonb_build_object('request',p_payload->>'request','r',0,'h',hh,'f',foe,'log','[]'::jsonb,'fury',CASE WHEN (s->>'boss')::bool THEN 0.32 ELSE 0.24 END,'intent',CASE WHEN random()<0.25 THEN 'heavy' ELSE 'attack' END);
 END IF;
ELSIF p_action='fightturn' THEN IF s IS NULL THEN RAISE EXCEPTION 'No battle is under way.'; END IF;
ELSIF p_action='fightclose' THEN IF (s->>'done')::bool THEN s:=NULL; END IF;
ELSE RAISE EXCEPTION 'Unknown battle action.';
END IF;
-- The whole battle is fought and settled at once; the player watches it back blow by blow.
IF s IS NOT NULL AND NOT coalesce((s->>'done')::bool,false) THEN
  s:=s||'{"log":[]}'; last_:=coalesce((s->>'last')::int,60);
  WHILE (s->'h'->>'hp')::numeric>0 AND (s->'f'->>'hp')::numeric>0 AND (s->>'r')::int<last_ LOOP s:=public.dawn_round(s,public.dawn_instinct(s)); END LOOP;
   win:=(s->'h'->>'hp')::numeric>0 AND (s->'f'->>'hp')::numeric<=0;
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
    INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,'story',g,c.bloodstones-old);
   END IF;
   s:=s||jsonb_build_object('done',true,'won',win,'spoils',spoils);
   SELECT * INTO c FROM public.characters WHERE id=c.id; SELECT * INTO k FROM public.castles WHERE character_id=c.id;
END IF;
UPDATE public.characters SET fight=s WHERE id=c.id; c.fight:=s;
hh:=public.dawn_fighter(c,c.level);
RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'castle',to_jsonb(k),'result','{}'::jsonb,'fight',s,'foes',jsonb_build_object('left',greatest(0,20-k.foe_fights),'power',(hh->>'atk')::numeric,'health',(hh->>'max')::numeric,'slain',k.foe_slain));
END $f$;
-- A hero left to instinct guards when it sees a heavy blow coming, drinks when badly hurt and uses its power when ready.
CREATE OR REPLACE FUNCTION public.dawn_instinct(s jsonb) RETURNS text LANGUAGE sql IMMUTABLE SET search_path TO 'public' AS $f$
 SELECT CASE WHEN coalesce(s->>'intent','')='heavy' THEN 'guard' WHEN coalesce((s->'h'->>'draughts')::int,0)>0 AND (s->'h'->>'hp')::numeric<(s->'h'->>'max')::numeric*0.4 THEN 'draught' WHEN (s->'h'->>'cd')::int<=1 THEN 'power' ELSE 'strike' END $f$;
ALTER POLICY "Players read their own Titan wounds" ON public.titan_wounds USING (EXISTS(SELECT 1 FROM public.characters ch WHERE ch.id=character_id AND ch.user_id=(select auth.uid())));
