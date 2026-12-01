-- Balance pass: fast early levels that slow down as the hero grows, a steadier Gold
-- and XP pace, shops that open at level 6, and equipment any class can wear.
DO $patch$ DECLARE f text; old text; BEGIN

-- 1. Level curve: 40 x level^1.4 XP per level (was 100 x level^1.35). Early levels
--    take a handful of fights; each later level needs noticeably more.
f:=pg_get_functiondef('public.dawn_combat()'::regprocedure);
old:='100*power(c.level,1.35)';
IF position(old IN f)=0 THEN RAISE EXCEPTION 'Combat level curve anchor missing'; END IF;
f:=replace(f,old,'40*power(c.level,1.4)');EXECUTE f;

f:=pg_get_functiondef('public.dawn_loadout(text,jsonb)'::regprocedure);
IF position(old IN f)=0 THEN RAISE EXCEPTION 'Loadout level curve anchor missing'; END IF;
f:=replace(f,old,'40*power(c.level,1.4)');EXECUTE f;

-- 2. Mission rewards: stronger XP so early levels move quickly, and a flatter Gold
--    base so the early purse is not inflated by a fixed bonus.
f:=pg_get_functiondef('public.dawn_core(text,jsonb)'::regprocedure);
old:='WHEN 1 THEN 6 WHEN 2 THEN 12 ELSE 18';
IF position(old IN f)=0 THEN RAISE EXCEPTION 'Mission XP anchor missing'; END IF;
f:=replace(f,old,'WHEN 1 THEN 12 WHEN 2 THEN 20 ELSE 32');
old:='gm:=CASE p WHEN 1 THEN 5 WHEN 2 THEN 9 ELSE 14 END;';
IF position(old IN f)=0 THEN RAISE EXCEPTION 'Mission Gold multiplier anchor missing'; END IF;
f:=replace(f,old,'gm:=CASE p WHEN 1 THEN 6 WHEN 2 THEN 11 ELSE 17 END;');
old:='''gold'',100+floor(c.level*gm*5(';
IF position(old IN f)=0 THEN RAISE EXCEPTION 'Mission Gold base anchor missing'; END IF;
f:=replace(f,old,'''gold'',20+floor(c.level*gm*5(');
EXECUTE f;

-- 3. Shops stay closed until level 6, and no purchase needs a class match any more.
f:=pg_get_functiondef('public.dawn_loadout(text,jsonb)'::regprocedure);
old:='IF (item->>''requiredLevel'')::integer>c.level THEN RAISE EXCEPTION ''Reach level % to purchase this equipment.'',item->>''requiredLevel''; END IF;';
IF position(old IN f)=0 THEN RAISE EXCEPTION 'Shop purchase anchor missing'; END IF;
f:=replace(f,old,'IF c.level<6 THEN RAISE EXCEPTION ''The shops open at level 6.''; END IF; '||old);
old:='IF item->>''class''<>c.class THEN RAISE EXCEPTION ''This equipment belongs to another class.''; END IF;';
IF position(old IN f)=0 THEN RAISE EXCEPTION 'Gear purchase class gate missing'; END IF;
f:=replace(f,old,'');
old:='IF item ? ''class'' AND item->>''class''<>c.class THEN RAISE EXCEPTION ''This equipment belongs to another class.''; END IF; ';
IF position(old IN f)=0 THEN RAISE EXCEPTION 'Equip class gate missing'; END IF;
f:=replace(f,old,'');
EXECUTE f;

-- 4. Victory drops can be any class's equipment, so every class can wear what it wins.
f:=pg_get_functiondef('public.dawn_battle()'::regprocedure);
old:='WHERE definition->>''class''=c.class AND (definition->>''requiredLevel'')::integer<=c.level';
IF position(old IN f)=0 THEN RAISE EXCEPTION 'Gear drop class filter missing'; END IF;
f:=replace(f,old,'WHERE (definition->>''requiredLevel'')::integer<=c.level');EXECUTE f;

-- 5. The remaining shop and the dungeon keep the same level gates on the server.
f:=pg_get_functiondef('public.dawn_expand(text,jsonb)'::regprocedure);
old:='IF p_action IN (''potionbuy'',''potionuse'') THEN';
IF position(old IN f)=0 THEN RAISE EXCEPTION 'Potion dispatch anchor missing'; END IF;
f:=replace(f,old,'IF p_action=''potionbuy'' AND coalesce((SELECT level FROM public.characters WHERE user_id=auth.uid()),1)<6 THEN RAISE EXCEPTION ''The shops open at level 6.''; END IF; '||old);
old:='IF c.level < 1+(idx/3)*3 THEN RAISE EXCEPTION ''Your level is too low for this enemy.''; END IF;';
IF position(old IN f)=0 THEN RAISE EXCEPTION 'Hunt level gate anchor missing'; END IF;
f:=replace(f,old,'IF c.level<12 THEN RAISE EXCEPTION ''The Abyssal Catacombs open at level 12.''; END IF; '||old);
EXECUTE f;

END $patch$;
