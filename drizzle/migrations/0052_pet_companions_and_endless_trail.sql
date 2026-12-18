ALTER TABLE public.characters
  ADD COLUMN active_pet text,
  ADD COLUMN pet_stage integer NOT NULL DEFAULT 0 CHECK (pet_stage >= 0),
  ADD CONSTRAINT characters_active_pet_check CHECK (active_pet IS NULL OR active_pet IN ('ashwing','grave-hound','stone-gargoyle','bone-serpent'));

CREATE TABLE public.pet_companions (
  character_id uuid NOT NULL REFERENCES public.characters(id) ON DELETE CASCADE,
  pet_key text NOT NULL CHECK (pet_key IN ('ashwing','grave-hound','stone-gargoyle','bone-serpent')),
  level integer NOT NULL DEFAULT 1 CHECK (level BETWEEN 1 AND 50),
  adopted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (character_id, pet_key)
);
GRANT SELECT ON public.pet_companions TO authenticated;
GRANT ALL ON public.pet_companions TO service_role;
ALTER TABLE public.pet_companions ENABLE ROW LEVEL SECURITY;
CREATE POLICY pet_companions_owner_read ON public.pet_companions FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.characters c WHERE c.id=character_id AND (c.user_id=auth.uid() OR c.owner_id=auth.uid())));

CREATE OR REPLACE FUNCTION public.dawn_pets(p_action text, p_payload jsonb DEFAULT '{}'::jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $fn$
DECLARE
  c public.characters;
  p public.pet_companions;
  key text;
  unlock integer;
  cost integer;
  stage integer;
  seconds integer;
  gold integer;
  xp integer;
  gold_mult numeric;
  xp_mult numeric;
  names text[]:=ARRAY['Whispering Crypt','Bone Orchard','Drowned Causeway','Hollow Chapel','Blood Moor','The Black Nave'];
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to visit the companions.'; END IF;
  SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Create a character first.'; END IF;

  IF p_action='petadopt' THEN
    key:=p_payload->>'pet';
    unlock:=CASE key WHEN 'ashwing' THEN 0 WHEN 'grave-hound' THEN 2 WHEN 'stone-gargoyle' THEN 5 WHEN 'bone-serpent' THEN 9 ELSE -1 END;
    IF unlock<0 THEN RAISE EXCEPTION 'Unknown companion.'; END IF;
    IF c.pet_stage<unlock THEN RAISE EXCEPTION 'This companion is still hidden on the Pet Trail.'; END IF;
    INSERT INTO public.pet_companions(character_id,pet_key) VALUES(c.id,key) ON CONFLICT DO NOTHING;
    IF c.active_pet IS NULL THEN
      UPDATE public.characters SET active_pet=key WHERE id=c.id RETURNING * INTO c;
    END IF;
  ELSIF p_action='petselect' THEN
    key:=p_payload->>'pet';
    IF NOT EXISTS(SELECT 1 FROM public.pet_companions WHERE character_id=c.id AND pet_key=key) THEN
      RAISE EXCEPTION 'Discover this companion first.';
    END IF;
    UPDATE public.characters SET active_pet=key WHERE id=c.id RETURNING * INTO c;
  ELSIF p_action='petfeed' THEN
    key:=p_payload->>'pet';
    SELECT * INTO p FROM public.pet_companions WHERE character_id=c.id AND pet_key=key FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Discover this companion first.'; END IF;
    IF p.level>=50 THEN RAISE EXCEPTION 'This companion has reached its highest bond.'; END IF;
    cost:=floor(public.dawn_gold_scale(c.level)*(20+p.level*8));
    IF c.gold<cost THEN RAISE EXCEPTION 'Not enough Gold to feed this companion.'; END IF;
    UPDATE public.pet_companions SET level=level+1 WHERE character_id=c.id AND pet_key=key;
    UPDATE public.characters SET gold=gold-cost WHERE id=c.id RETURNING * INTO c;
    INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,'pet_feed',-cost,0);
  ELSIF p_action='petadventure' THEN
    IF c.active_pet IS NULL THEN RAISE EXCEPTION 'Choose a companion first.'; END IF;
    SELECT * INTO p FROM public.pet_companions WHERE character_id=c.id AND pet_key=c.active_pet;
    IF NOT FOUND THEN RAISE EXCEPTION 'Choose a discovered companion.'; END IF;
    IF c.activity IS NOT NULL THEN RAISE EXCEPTION 'Finish your current activity first.'; END IF;
    IF c.blood_energy<5 THEN RAISE EXCEPTION 'Not enough Blood Energy.'; END IF;
    stage:=c.pet_stage;
    seconds:=least(240,60+stage*5);
    IF c.active_pet='stone-gargoyle' THEN seconds:=greatest(45,floor(seconds*(1-least(0.60,p.level*0.03)))); END IF;
    gold_mult:=CASE c.active_pet WHEN 'ashwing' THEN 1+p.level*0.04 WHEN 'bone-serpent' THEN 1+p.level*0.025 ELSE 1 END;
    xp_mult:=CASE c.active_pet WHEN 'grave-hound' THEN 1+p.level*0.04 WHEN 'bone-serpent' THEN 1+p.level*0.025 ELSE 1 END;
    gold:=floor(public.dawn_gold_scale(c.level)*(25+stage*4)*gold_mult);
    xp:=floor(c.level*(12+stage*2)*xp_mult);
    c.blood_energy:=c.blood_energy-5;
    c.activity:=jsonb_build_object(
      'type','mission','id',2,'monster',stage%36,'stage',stage,'petStage',stage,'pet',c.active_pet,
      'name',initcap(replace(c.active_pet,'-',' '))||' · '||names[stage%6+1],
      'look',stage%4,'started',now(),'ends',now()+seconds*interval '1 second','xp',xp,'gold',gold
    );
    UPDATE public.characters SET blood_energy=c.blood_energy,activity=c.activity WHERE id=c.id RETURNING * INTO c;
    INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,'pet_adventure_start',0,0);
  ELSIF p_action<>'petstate' THEN
    RAISE EXCEPTION 'Unknown companion action.';
  END IF;

  RETURN jsonb_build_object(
    'character',to_jsonb(c),'serverTime',now(),
    'pets',coalesce((SELECT jsonb_agg(jsonb_build_object('key',pet_key,'level',level,'adoptedAt',adopted_at) ORDER BY pet_key) FROM public.pet_companions WHERE character_id=c.id),'[]'::jsonb)
  );
END $fn$;
REVOKE ALL ON FUNCTION public.dawn_pets(text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.dawn_pets(text,jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.dawn_battle()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $fn$
DECLARE response jsonb;c public.characters;item jsonb;monster integer;stage integer;petstage integer;tier integer;idx integer;roll numeric;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to fight.'; END IF;
  SELECT coalesce((activity->>'monster')::integer,(activity->>'look')::integer,(activity->>'id')::integer-1),(activity->>'stage')::integer,(activity->>'petStage')::integer
    INTO monster,stage,petstage FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
  response:=public.dawn_combat();
  IF stage IS NOT NULL AND petstage IS NULL AND (response->'result'->>'victory')::boolean THEN
    UPDATE public.characters SET bloodstones=bloodstones+(CASE WHEN catacomb_stage<=stage AND (stage+1)%10=0 THEN 5 ELSE 0 END),catacomb_stage=greatest(catacomb_stage,stage+1) WHERE user_id=auth.uid();
  END IF;
  IF petstage IS NOT NULL AND (response->'result'->>'victory')::boolean THEN
    UPDATE public.characters SET pet_stage=greatest(pet_stage,petstage+1) WHERE user_id=auth.uid();
    response:=jsonb_set(response,'{result,pet}',jsonb_build_object('stage',petstage+1));
  END IF;
  SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
  IF (response->'result'->>'victory')::boolean AND (stage IS NOT NULL OR random()<0.30) AND jsonb_array_length(c.inventory)<10 THEN
    roll:=random();tier:=CASE WHEN c.level>=25 AND roll<0.03 THEN 3 WHEN c.level>=12 AND roll<0.12 THEN 2 WHEN c.level>=5 AND roll<0.35 THEN 1 ELSE 0 END;
    SELECT catalog_id,definition INTO idx,item FROM public.gear_catalog WHERE (definition->>'requiredLevel')::integer<=c.level AND (definition->>'tier')::integer=tier ORDER BY random() LIMIT 1;
    IF item IS NULL THEN RAISE EXCEPTION 'No eligible class equipment'; END IF;
    item:=item||jsonb_build_object('id',gen_random_uuid(),'rarity',(ARRAY['Common','Uncommon','Rare','Epic'])[tier+1],'level',c.level,'bonus',c.level+1+tier*2,'equipped',false,'sell',c.level*15);
    c.inventory:=c.inventory||jsonb_build_array(item);
    UPDATE public.characters SET inventory=c.inventory WHERE id=c.id;
    response:=jsonb_set(response,'{result,loot}',item);
  END IF;
  response:=jsonb_set(response,'{result,monster}',to_jsonb(coalesce(monster,0)));
  IF stage IS NOT NULL THEN response:=jsonb_set(response,'{result,stage}',to_jsonb(stage)); END IF;
  RETURN jsonb_set(response,'{character}',to_jsonb(c));
END $fn$;
REVOKE ALL ON FUNCTION public.dawn_battle() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.dawn_battle() TO authenticated;