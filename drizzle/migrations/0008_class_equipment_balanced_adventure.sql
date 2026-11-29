CREATE TABLE public.gear_catalog(catalog_id integer PRIMARY KEY,definition jsonb NOT NULL);
GRANT SELECT ON public.gear_catalog TO authenticated; GRANT ALL ON public.gear_catalog TO service_role;
ALTER TABLE public.gear_catalog ENABLE ROW LEVEL SECURITY;
CREATE POLICY gear_catalog_read ON public.gear_catalog FOR SELECT TO authenticated USING(catalog_id BETWEEN 0 AND 159);
INSERT INTO public.gear_catalog SELECT i,jsonb_build_object('name',(ARRAY['Initiate','Adept','Elder','Sovereign'])[i/40+1]||' '||(ARRAY['Bloodforged','Soulbound','Pestilent','Nightfang'])[(i%40)/10+1]||' '||(ARRAY['Weapon','Helm','Armor','Gauntlets','Boots','Relic','Amulet','Signet','Talisman','Mantle'])[i%10+1],'art','class-'||((i%40)/10)||'-'||(i%10),'slot',(ARRAY['Main Hand','Head','Chest','Gloves','Boots','Off-Hand / Relic','Amulet','Ring','Talisman','Cloak'])[i%10+1],'stat',(ARRAY[(ARRAY['str','mag','wis','agi'])[(i%40)/10+1],'arm','vit','pre','spd',(ARRAY['str','mag','wis','agi'])[(i%40)/10+1],'lee','lck','res','res'])[i%10+1],'class',(ARRAY['Bloodwarrior','Necromancer','Plague Bringer','Shadow Assassin'])[(i%40)/10+1],'requiredLevel',(ARRAY[1,5,12,25])[i/40+1],'shop',CASE WHEN i%10>=5 OR i%10=0 AND (i%40)/10 IN (1,2) THEN 'The Alchemist' ELSE 'The Armory' END,'tier',i/40) FROM generate_series(0,159) i;
DO $patch$ DECLARE f text; startpos integer; endpos integer; BEGIN
f:=pg_get_functiondef('public.dawn_loadout(text,jsonb)'::regprocedure);
startpos:=strpos(f,'IF p_action=''gearbuy'' THEN');endpos:=strpos(f,'ELSIF p_action=''equip'' THEN');
IF startpos=0 OR endpos=0 THEN RAISE EXCEPTION 'Loadout branch not found'; END IF;
f:=left(f,startpos-1)||$branch$IF p_action='gearbuy' THEN
idx:=(p_payload->>'slot')::integer;
SELECT definition INTO item FROM public.gear_catalog WHERE catalog_id=idx;
IF item IS NULL THEN RAISE EXCEPTION 'Unknown equipment.'; END IF;
IF item->>'class'<>c.class THEN RAISE EXCEPTION 'This equipment belongs to another class.'; END IF;
IF (item->>'requiredLevel')::integer>c.level THEN RAISE EXCEPTION 'Reach level % to purchase this equipment.',item->>'requiredLevel'; END IF;
IF jsonb_array_length(c.inventory)>=15 THEN RAISE EXCEPTION 'Your backpack is full.'; END IF;
IF c.shop_date IS DISTINCT FROM (now() AT TIME ZONE 'UTC')::date THEN c.shop_date:=(now() AT TIME ZONE 'UTC')::date;c.shop_sold:='[]'; END IF;
IF c.shop_sold @> jsonb_build_array(idx) THEN RAISE EXCEPTION 'This item restocks tomorrow.'; END IF;
cost:=floor(greatest(c.level,(item->>'requiredLevel')::integer)*(90+(idx%10)*15)*(1+(item->>'tier')::numeric*0.75));
IF c.gold<cost THEN RAISE EXCEPTION 'Not enough Gold.'; END IF;
rarity:=(ARRAY['Common','Uncommon','Rare','Epic'])[(item->>'tier')::integer+1];
item:=item||jsonb_build_object('id',gen_random_uuid(),'rarity',rarity,'level',c.level,'bonus',c.level+1+(item->>'tier')::integer*2,'equipped',false,'sell',floor(cost*0.25));
c.inventory:=c.inventory||jsonb_build_array(item);c.gold:=c.gold-cost;c.shop_sold:=c.shop_sold||jsonb_build_array(idx);
$branch$||substring(f FROM endpos);
f:=replace(f,'IF (item->>''level'')::integer>c.level THEN','IF item ? ''class'' AND item->>''class''<>c.class THEN RAISE EXCEPTION ''This equipment belongs to another class.''; END IF; IF (item->>''level'')::integer>c.level THEN');
f:=replace(f,'SET inventory=c.inventory,equipment=c.equipment,attributes=c.attributes,gold=c.gold','SET shop_date=c.shop_date,shop_sold=c.shop_sold,inventory=c.inventory,equipment=c.equipment,attributes=c.attributes,gold=c.gold');EXECUTE f;
f:=pg_get_functiondef('public.dawn_game(text,jsonb)'::regprocedure);
f:=replace(f,'IF auth.uid() IS NULL THEN', 'IF p_action IN (''buy'',''magicbuy'',''refresh'') THEN RAISE EXCEPTION ''Visit the class equipment collection.''; END IF; IF auth.uid() IS NULL THEN');EXECUTE f;
f:=pg_get_functiondef('public.dawn_core(text,jsonb)'::regprocedure);
f:=replace(f,'WHEN 1 THEN 8 WHEN 2 THEN 15 ELSE 24','WHEN 1 THEN 6 WHEN 2 THEN 12 ELSE 18');
f:=replace(f,'Not enough Bloodstones.','Not enough Red Petals.');EXECUTE f;
f:=pg_get_functiondef('public.dawn_expand(text,jsonb)'::regprocedure);
f:=replace(f,'IF auth.uid() IS NULL THEN', 'IF p_action IN (''buy'',''magicbuy'',''refresh'') THEN RAISE EXCEPTION ''Visit the class equipment collection.''; END IF; IF auth.uid() IS NULL THEN');
f:=replace(f,'idx NOT BETWEEN 0 AND 5','idx NOT BETWEEN 0 AND 17');
f:=replace(f,'IF c.activity IS NOT NULL THEN','IF c.level < 1+(idx/3)*3 THEN RAISE EXCEPTION ''Your level is too low for this enemy.''; END IF; IF c.activity IS NOT NULL THEN');
f:=replace(f,'c.blood_energy<5+idx','c.blood_energy<5+idx/3');f:=replace(f,'c.blood_energy-5-idx','c.blood_energy-5-idx/3');
f:=replace(f,'(60+idx*30)','(300+idx*45)');f:=replace(f,'c.level*(12+idx*4)','c.level*(6+idx/2)');f:=replace(f,'c.level*(30+idx*12)','c.level*(20+idx*4)');
f:=replace(f,$old$ARRAY['Inquisition Scout','Crypt Wraith','Vampire Raider','Plague Ghoul','Grave Knight','Abyssal Demon']$old$,$new$ARRAY['Inquisition Scout','Crypt Wraith','Vampire Raider','Plague Ghoul','Grave Knight','Abyssal Demon','Stone Gargoyle','Mourning Banshee','Bone Bishop','Blackwood Werewolf','Thorn Witch','Crimson Executioner','Mire Horror','Vampire Revenant','Widow Queen','Frostbound Soldier','Bone Serpent','Elder Demon']$new$);EXECUTE f;
END $patch$;
CREATE OR REPLACE FUNCTION public.dawn_battle() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE response jsonb;c public.characters;item jsonb;monster integer;tier integer;classidx integer;idx integer;roll numeric; BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to fight.'; END IF;
SELECT coalesce((activity->>'monster')::integer,(activity->>'id')::integer-1) INTO monster FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
response:=public.dawn_combat();SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF (response->'result'->>'victory')::boolean AND random()<0.30 AND jsonb_array_length(c.inventory)<15 THEN
roll:=random();tier:=CASE WHEN c.level>=25 AND roll<0.03 THEN 3 WHEN c.level>=12 AND roll<0.12 THEN 2 WHEN c.level>=5 AND roll<0.35 THEN 1 ELSE 0 END;
classidx:=CASE c.class WHEN 'Bloodwarrior' THEN 0 WHEN 'Necromancer' THEN 1 WHEN 'Plague Bringer' THEN 2 ELSE 3 END;
idx:=tier*40+classidx*10+floor(random()*10)::integer;SELECT definition INTO item FROM public.gear_catalog WHERE catalog_id=idx;
item:=item||jsonb_build_object('id',gen_random_uuid(),'rarity',(ARRAY['Common','Uncommon','Rare','Epic'])[tier+1],'level',c.level,'bonus',c.level+1+tier*2,'equipped',false,'sell',c.level*15);
c.inventory:=c.inventory||jsonb_build_array(item);UPDATE public.characters SET inventory=c.inventory WHERE id=c.id;response:=jsonb_set(response,'{result,loot}',item);END IF;
response:=jsonb_set(response,'{result,monster}',to_jsonb(coalesce(monster,0)));RETURN jsonb_set(response,'{character}',to_jsonb(c));END $$;