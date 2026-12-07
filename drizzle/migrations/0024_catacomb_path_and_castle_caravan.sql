ALTER TABLE public.characters ADD COLUMN IF NOT EXISTS catacomb_stage int NOT NULL DEFAULT 0 CHECK (catacomb_stage >= 0);

CREATE OR REPLACE FUNCTION public.dawn_catacomb(p_payload jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $fn$
DECLARE c public.characters; s int; e int;
names text[]:=ARRAY['Inquisition Scout','Crypt Wraith','Vampire Raider','Plague Ghoul','Grave Knight','Abyssal Demon','Stone Gargoyle','Mourning Banshee','Bone Bishop','Blackwood Werewolf','Thorn Witch','Crimson Executioner','Mire Horror','Vampire Revenant','Widow Queen','Frostbound Soldier','Bone Serpent','Elder Demon','Crimson Gargoyle','Veiled Countess','Plague Surgeon','Wolfbound Knight','Thorn Revenant','Ashlord','Grave Hound','Hollow Nun','Cursed Scarecrow','Drowned Sailor','Carrion Harpy','Night Hag','Rotting Ogre','Iron Maiden','Lich Scholar','Blood Baron','Bat Swarm','Dawnbreaker Seraph'];
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to enter the world.'; END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Create a character first.'; END IF;
s:=c.catacomb_stage;
IF (p_payload->>'slot') IS NULL OR (p_payload->>'slot')::numeric<>s THEN RAISE EXCEPTION 'That enemy is not next on your path.'; END IF;
IF c.activity IS NOT NULL THEN RAISE EXCEPTION 'Finish your current activity first.'; END IF;
IF c.blood_energy<10 THEN RAISE EXCEPTION 'Not enough Blood Energy.'; END IF;
e:=1+2*s;
c.blood_energy:=c.blood_energy-10;
c.activity:=jsonb_build_object('type','mission','id',2,'monster',s%36,'stage',s,'name',names[s%36+1]||CASE WHEN s>=36 THEN ' · Depth '||(s/36+1) ELSE '' END,'started',now(),'ends',now()+least(300,60+s*10)*interval '1 second','xp',floor(20*power(e::float8,1.4::float8))::int,'gold',floor((40+60*e)*(CASE WHEN c.race='Human' THEN 1.03 ELSE 1 END))::int);
UPDATE public.characters SET blood_energy=c.blood_energy,activity=c.activity WHERE id=c.id;
INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,'hunt',0,0);
RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'result','{}'::jsonb);
END $fn$;

REVOKE ALL ON FUNCTION public.dawn_catacomb(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.dawn_catacomb(jsonb) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.dawn_battle() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $fn$
DECLARE response jsonb;c public.characters;item jsonb;monster integer;stage integer;tier integer;idx integer;roll numeric; BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to fight.'; END IF;
SELECT coalesce((activity->>'monster')::integer,(activity->>'look')::integer,(activity->>'id')::integer-1),(activity->>'stage')::integer INTO monster,stage FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
response:=public.dawn_combat();
IF stage IS NOT NULL AND (response->'result'->>'victory')::boolean THEN UPDATE public.characters SET catacomb_stage=greatest(catacomb_stage,stage+1) WHERE user_id=auth.uid(); END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF (response->'result'->>'victory')::boolean AND (stage IS NOT NULL OR random()<0.30) AND jsonb_array_length(c.inventory)<10 THEN
roll:=random();tier:=CASE WHEN c.level>=25 AND roll<0.03 THEN 3 WHEN c.level>=12 AND roll<0.12 THEN 2 WHEN c.level>=5 AND roll<0.35 THEN 1 ELSE 0 END;
SELECT catalog_id,definition INTO idx,item FROM public.gear_catalog WHERE (definition->>'requiredLevel')::integer<=c.level AND (definition->>'tier')::integer=tier ORDER BY random() LIMIT 1; IF item IS NULL THEN RAISE EXCEPTION 'No eligible class equipment'; END IF;
item:=item||jsonb_build_object('id',gen_random_uuid(),'rarity',(ARRAY['Common','Uncommon','Rare','Epic'])[tier+1],'level',c.level,'bonus',c.level+1+tier*2,'equipped',false,'sell',c.level*15);
c.inventory:=c.inventory||jsonb_build_array(item);UPDATE public.characters SET inventory=c.inventory WHERE id=c.id;response:=jsonb_set(response,'{result,loot}',item);END IF;
response:=jsonb_set(response,'{result,monster}',to_jsonb(coalesce(monster,0)));
IF stage IS NOT NULL THEN response:=jsonb_set(response,'{result,stage}',to_jsonb(stage)); END IF;
RETURN jsonb_set(response,'{character}',to_jsonb(c));END $fn$;

DO $patch$ DECLARE f text; a text; b text; BEGIN
 f:=pg_get_functiondef('public.dawn_combat()'::regprocedure);
 IF position($s$c.activity ? 'stage'$s$ in f)=0 THEN
  a:=$a$enemymax:=floor((80+c.level*20)*(1+coalesce((c.activity->>'monster')::numeric,0)*0.12));$a$;
  IF position(a in f)=0 THEN RAISE EXCEPTION 'Catacomb patch: enemy health line not found.'; END IF;
  b:=$b$enemymax:=CASE WHEN c.activity ? 'stage' THEN floor(8.19*(12+4*(c.activity->>'stage')::numeric)*(2.6+0.8*(c.activity->>'stage')::numeric)) ELSE floor((80+c.level*20)*(1+coalesce((c.activity->>'monster')::numeric,0)*0.12)) END;$b$;
  f:=replace(f,a,b);
  a:=$a$(9+c.level*2)*(1+coalesce((c.activity->>'monster')::numeric,0)*0.08)$a$;
  IF position(a in f)=0 THEN RAISE EXCEPTION 'Catacomb patch: enemy damage line not found.'; END IF;
  b:=$b$(CASE WHEN c.activity ? 'stage' THEN 0.625*(13+6*(c.activity->>'stage')::numeric)*(2+2*(c.activity->>'stage')::numeric) ELSE (9+c.level*2)*(1+coalesce((c.activity->>'monster')::numeric,0)*0.08) END)$b$;
  f:=replace(f,a,b);
  EXECUTE f;
 END IF;
 f:=pg_get_functiondef('public.dawn_expand(text,jsonb)'::regprocedure);
 IF position('dawn_catacomb' in f)=0 THEN
  a:=$a$IF p_action='gamble' THEN RETURN public.dawn_guess(p_payload);END IF;$a$;
  IF position(a in f)=0 THEN RAISE EXCEPTION 'Catacomb patch: action router not found.'; END IF;
  f:=replace(f,a,a||$b$ IF p_action='hunt' THEN RETURN public.dawn_catacomb(p_payload);END IF;$b$);
  EXECUTE f;
 END IF;
 f:=pg_get_functiondef('public.dawn_castle(text,jsonb)'::regprocedure);
 IF position('castletribute' in f)=0 THEN
  a:=$a$ELSE RAISE EXCEPTION 'Unknown castle action.';$a$;
  IF position(a in f)=0 THEN RAISE EXCEPTION 'Caravan patch: castle action list not found.'; END IF;
  b:=$b$ELSIF p_action='castletribute' THEN
 lvl:=COALESCE((p_payload->>'loads')::numeric::int,1);
 IF lvl<1 OR lvl>50 THEN RAISE EXCEPTION 'Send between 1 and 50 loads.'; END IF;
 IF k.wood<100*lvl OR k.stone<100*lvl THEN RAISE EXCEPTION 'Not enough Wood and Stone.'; END IF;
 k.wood:=k.wood-100*lvl; k.stone:=k.stone-100*lvl;
 gain:=40*c.level*lvl; acc:=8*c.level*lvl;
 c.gold:=c.gold+gain; c.xp:=c.xp+acc;
 WHILE c.xp>=floor(40*power(c.level,1.4)) LOOP c.xp:=c.xp-floor(40*power(c.level,1.4)); c.level:=c.level+1; c.attribute_points:=c.attribute_points+5; IF c.level%5=0 THEN c.bloodstones:=c.bloodstones+2; END IF; END LOOP;
 result:=jsonb_build_object('gain',jsonb_build_object('kind','gold','amount',gain),'caravanXp',acc);
$b$;
  f:=replace(f,a,b||a);
  EXECUTE f;
 END IF;
END $patch$;