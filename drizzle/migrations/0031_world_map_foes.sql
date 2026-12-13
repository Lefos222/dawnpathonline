ALTER TABLE public.castles ADD COLUMN IF NOT EXISTS foe_day date;
ALTER TABLE public.castles ADD COLUMN IF NOT EXISTS foe_fights integer NOT NULL DEFAULT 0;
ALTER TABLE public.castles ADD COLUMN IF NOT EXISTS foe_slain jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.castles ADD COLUMN IF NOT EXISTS foe_last jsonb;

CREATE OR REPLACE FUNCTION public.dawn_foe(p_action text, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE c public.characters; k public.castles; today date; nx numeric; ny numeric; fx int; fy int; req text; fkey text;
  h int; rnk int; mine int; foe int; atk int; def int; won boolean; lg int:=0; lw int:=0; ls int:=0; cap int;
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
  rnk:=CASE WHEN h<=4 THEN 0 WHEN h<=7 THEN 1 WHEN h=8 THEN 2 ELSE 3 END;
  foe:=floor((c.level*26+130)*(ARRAY[0.85,1.0,1.2,1.45])[rnk+1])::int;
  atk:=floor(mine*(0.9+random()*0.2))::int;
  def:=floor(foe*(0.9+random()*0.2))::int;
  won:=atk>def;
  k.foe_fights:=k.foe_fights+1;
  IF won THEN
   k.foe_slain:=k.foe_slain||to_jsonb(fkey);
   cap:=300+400*COALESCE((k.buildings->>'store')::int,0);
   lg:=floor(18*public.dawn_gold_scale(c.level)*(ARRAY[1,1.6,2.5,4])[rnk+1])::int;
   lw:=least(4+rnk*4,greatest(0,cap-k.wood));
   ls:=least(4+rnk*4,greatest(0,cap-k.stone));
   k.wood:=k.wood+lw; k.stone:=k.stone+ls; c.gold:=c.gold+lg;
   IF random()<(ARRAY[0.08,0.14,0.22,0.35])[rnk+1] AND jsonb_array_length(c.inventory)<10 THEN
    roll:=random();
    tier:=CASE WHEN c.level>=25 AND roll<0.03 THEN 3 WHEN c.level>=12 AND roll<0.12 THEN 2 WHEN c.level>=5 AND roll<0.35 THEN 1 ELSE 0 END;
    SELECT catalog_id,definition INTO idx,item FROM public.gear_catalog WHERE (definition->>'requiredLevel')::integer<=c.level AND (definition->>'tier')::integer=tier ORDER BY random() LIMIT 1;
    IF item IS NOT NULL THEN
     item:=item||jsonb_build_object('id',gen_random_uuid(),'rarity',(ARRAY['Common','Uncommon','Rare','Epic'])[tier+1],'level',c.level,'bonus',c.level+1+tier*2,'equipped',false,'sell',c.level*15);
     c.inventory:=c.inventory||jsonb_build_array(item);
    END IF;
   END IF;
   UPDATE public.characters SET gold=c.gold,inventory=c.inventory WHERE id=c.id;
   INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,'foefight',lg,0);
  END IF;
  outcome:=jsonb_build_object('won',won,'attack',atk,'defence',def,'gold',lg,'wood',lw,'stone',ls,'rank',rnk,'x',fx,'y',fy,'loot',item);
  k.foe_last:=jsonb_build_object('request',req,'outcome',outcome);
 END IF;
ELSIF p_action<>'foestate' THEN RAISE EXCEPTION 'Unknown hunt action.';
END IF;
UPDATE public.castles SET foe_day=k.foe_day,foe_fights=k.foe_fights,foe_slain=k.foe_slain,foe_last=k.foe_last,wood=k.wood,stone=k.stone WHERE character_id=c.id;
RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'castle',to_jsonb(k),
 'result',CASE WHEN outcome IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('foe',outcome) END,
 'foes',jsonb_build_object('left',greatest(0,20-k.foe_fights),'power',mine,'slain',k.foe_slain));
END $function$;
REVOKE ALL ON FUNCTION public.dawn_foe(text,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.dawn_foe(text,jsonb) TO authenticated;