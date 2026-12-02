DO $patch$
DECLARE f text;
BEGIN
  -- 1. Balanced leveling curve: fast early (40 XP for lvl 1->2), progressively harder as you level up (40 * level^1.55)
  f := pg_get_functiondef('public.dawn_combat()'::regprocedure);
  f := replace(f, 'floor(100*power(c.level,1.35))', 'floor(40*power(c.level,1.55))');
  EXECUTE f;

  f := pg_get_functiondef('public.dawn_game(text,jsonb)'::regprocedure);
  f := replace(f, 'floor(100*power(c.level,1.35))', 'floor(40*power(c.level,1.55))');
  f := replace(f, 'IF idx=4 THEN c.xp:=c.xp+c.level*8; END IF;', 'IF idx=4 THEN c.xp:=c.xp+c.level*20; END IF;');
  f := replace(f, 'WHEN idx=4 THEN c.level*8 ELSE 0', 'WHEN idx=4 THEN c.level*20 ELSE 0');
  f := replace(f, 'ELSIF p_action=''mount'' THEN', 'ELSIF p_action=''mount'' THEN IF c.level<12 THEN RAISE EXCEPTION ''The Stable unlocks at Level 12.''; END IF;');
  EXECUTE f;

  -- 2. Balanced mission XP & Gold + Night Watch / Toilet Guard Gold
  f := pg_get_functiondef('public.dawn_core(text,jsonb)'::regprocedure);
  f := replace(f, 'mult:=CASE p WHEN 1 THEN 8 WHEN 2 THEN 15 ELSE 24 END; gm:=CASE p WHEN 1 THEN 5 WHEN 2 THEN 9 ELSE 14 END;', 'mult:=CASE p WHEN 1 THEN 14 WHEN 2 THEN 24 ELSE 36 END; gm:=CASE p WHEN 1 THEN 7 WHEN 2 THEN 13 ELSE 20 END;');
  f := replace(f, '100+floor(c.level*gm*5*(CASE WHEN c.race=''Human'' THEN 1.03 ELSE 1 END))', '50+floor(c.level*gm*5*(CASE WHEN c.race=''Human'' THEN 1.03 ELSE 1 END))');
  f := replace(f, 'goldreward:=100+floor(c.level*gm*5);', 'goldreward:=50+floor(c.level*gm*5);');
  f := replace(f, 'c.level*35*p', 'c.level*45*p');
  EXECUTE f;

  -- 3. Balanced dungeon hunt Gold & XP + Level 6 shop gate & Level 12 dungeon gate
  f := pg_get_functiondef('public.dawn_expand(text,jsonb)'::regprocedure);
  f := replace(f, 'c.level*(6+idx/2)', 'c.level*(15+floor(idx*1.5)::int)');
  f := replace(f, 'c.level*(20+idx*4)', 'c.level*(35+idx*7)');
  f := replace(f, 'IF p_action=''magicbuy'' THEN', 'IF p_action=''magicbuy'' THEN IF c.level<6 THEN RAISE EXCEPTION ''The Alchemist unlocks at Level 6.''; END IF;');
  f := replace(f, 'IF c.level < 1+(idx/3)*3 THEN', 'IF c.level<12 THEN RAISE EXCEPTION ''Abyssal Catacombs unlocks at Level 12.''; END IF; IF c.level < 1+(idx/3)*3 THEN');
  EXECUTE f;

  -- 4. Level 6 gate for Armory & Alchemist gear/potion purchases
  f := pg_get_functiondef('public.dawn_loadout(text,jsonb)'::regprocedure);
  f := replace(f, 'IF p_action=''gearbuy'' THEN', 'IF p_action=''gearbuy'' THEN IF c.level<6 THEN RAISE EXCEPTION ''Shops open at Level 6.''; END IF;');
  EXECUTE f;

  f := pg_get_functiondef('public.dawn_potion(text,jsonb)'::regprocedure);
  f := replace(f, 'IF p_action=''potionbuy'' THEN', 'IF p_action=''potionbuy'' THEN IF c.level<6 THEN RAISE EXCEPTION ''Shops open at Level 6.''; END IF;');
  EXECUTE f;

  -- 5. Level 12 gate & balanced Gold/XP rewards for Blood Arena
  f := pg_get_functiondef('public.dawn_arena(uuid,uuid,boolean)'::regprocedure);
  f := replace(f, 'IF EXISTS(SELECT 1 FROM public.arena_duels WHERE challenger_id=c.id', 'IF c.level<12 THEN RAISE EXCEPTION ''Blood Arena unlocks at Level 12.''; END IF; IF EXISTS(SELECT 1 FROM public.arena_duels WHERE challenger_id=c.id');
  f := replace(f, 'reward:=CASE WHEN victory THEN c.level*25 ELSE 0 END;c.honor:=greatest(0,c.honor+delta);c.gold:=c.gold+reward;', 'reward:=CASE WHEN victory THEN c.level*40 ELSE 0 END;c.honor:=greatest(0,c.honor+delta);c.gold:=c.gold+reward;IF victory THEN c.xp:=c.xp+c.level*10;WHILE c.xp>=floor(40*power(c.level,1.55)) LOOP c.xp:=c.xp-floor(40*power(c.level,1.55));c.level:=c.level+1;c.attribute_points:=c.attribute_points+5;IF c.level%5=0 THEN c.bloodstones:=c.bloodstones+2;END IF;END LOOP;END IF;');
  f := replace(f, '''xp'',0,''honor'',delta', '''xp'',CASE WHEN victory THEN c.level*10 ELSE 0 END,''honor'',delta');
  f := replace(f, 'SET gold=c.gold,honor=c.honor,arena_ready_at=c.arena_ready_at,bloodstones=c.bloodstones', 'SET gold=c.gold,xp=c.xp,level=c.level,attribute_points=c.attribute_points,honor=c.honor,arena_ready_at=c.arena_ready_at,bloodstones=c.bloodstones');
  EXECUTE f;

  -- 6. Level 12 gate for Coven & Mail actions
  f := pg_get_functiondef('public.dawn_social(text,jsonb)'::regprocedure);
  f := replace(f, 'IF p_action IN (''guildcreate'',''guildjoin'',''guildleave'',''guildupgrade'',''mailsend'',''mailread'',''maildelete'') THEN', 'IF p_action IN (''guildcreate'',''guildjoin'',''guildleave'',''guildupgrade'',''mailsend'',''mailread'',''maildelete'') THEN IF c.level<12 THEN RAISE EXCEPTION ''Reach Level 12 to unlock this area.''; END IF;');
  EXECUTE f;
END $patch$;
