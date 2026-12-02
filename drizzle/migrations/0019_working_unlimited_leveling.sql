DO $patch$ DECLARE f text; old text; BEGIN

-- 1. Level curve matches the client: floor(40 x level^1.4) XP per level, no cap.
f:=pg_get_functiondef('public.dawn_combat()'::regprocedure);
old:='100*power(c.level,1.35)';
IF position(old IN f)=0 THEN RAISE EXCEPTION 'Combat level curve anchor missing'; END IF;
f:=replace(f,old,'40*power(c.level,1.4)');EXECUTE f;

f:=pg_get_functiondef('public.dawn_game(text,jsonb)'::regprocedure);
IF position(old IN f)=0 THEN RAISE EXCEPTION 'Game level curve anchor missing'; END IF;
f:=replace(f,old,'40*power(c.level,1.4)');EXECUTE f;

-- 2. Mission rewards match the contract cards.
f:=pg_get_functiondef('public.dawn_core(text,jsonb)'::regprocedure);
old:='WHEN 1 THEN 6 WHEN 2 THEN 12 ELSE 18';
IF position(old IN f)=0 THEN RAISE EXCEPTION 'Mission XP anchor missing'; END IF;
f:=replace(f,old,'WHEN 1 THEN 12 WHEN 2 THEN 20 ELSE 32');
old:='gm:=CASE p WHEN 1 THEN 5 WHEN 2 THEN 9 ELSE 14 END;';
IF position(old IN f)=0 THEN RAISE EXCEPTION 'Mission Gold multiplier anchor missing'; END IF;
f:=replace(f,old,'gm:=CASE p WHEN 1 THEN 6 WHEN 2 THEN 11 ELSE 17 END;');
old:='''gold'',100+floor(c.level*gm*5*';
IF position(old IN f)=0 THEN RAISE EXCEPTION 'Mission Gold base anchor missing'; END IF;
f:=replace(f,old,'''gold'',20+floor(c.level*gm*5*');
EXECUTE f;

-- 3. Equipment is class-free: any class buys and equips any catalog item.
f:=pg_get_functiondef('public.dawn_loadout(text,jsonb)'::regprocedure);
old:='IF item ? ''class'' AND item->>''class''<>c.class THEN RAISE EXCEPTION ''This equipment belongs to another class.''; END IF;';
IF position(old IN f)=0 THEN RAISE EXCEPTION 'Equip class gate missing'; END IF;
f:=replace(f,old,'');
old:='IF item->>''class''<>c.class THEN RAISE EXCEPTION ''This equipment belongs to another class.''; END IF;';
IF position(old IN f)=0 THEN RAISE EXCEPTION 'Gear purchase class gate missing'; END IF;
f:=replace(f,old,'');
EXECUTE f;

-- 4. Victory drops can be any class's equipment.
f:=pg_get_functiondef('public.dawn_battle()'::regprocedure);
old:='WHERE definition->>''class''=c.class AND (definition->>''requiredLevel'')::integer<=c.level';
IF position(old IN f)=0 THEN RAISE EXCEPTION 'Gear drop class filter missing'; END IF;
f:=replace(f,old,'WHERE (definition->>''requiredLevel'')::integer<=c.level');EXECUTE f;

END $patch$;

-- 5. Characters that already earned enough XP level up now.
DO $catchup$ DECLARE c public.characters; BEGIN
FOR c IN SELECT * FROM public.characters WHERE xp>=floor(40*power(level,1.4)) FOR UPDATE LOOP
 WHILE c.xp>=floor(40*power(c.level,1.4)) LOOP
  c.xp:=c.xp-floor(40*power(c.level,1.4)); c.level:=c.level+1; c.attribute_points:=c.attribute_points+5;
  IF c.level%5=0 THEN c.bloodstones:=c.bloodstones+2; END IF;
 END LOOP;
 UPDATE public.characters SET xp=c.xp,level=c.level,attribute_points=c.attribute_points,bloodstones=c.bloodstones WHERE id=c.id;
END LOOP;
END $catchup$;