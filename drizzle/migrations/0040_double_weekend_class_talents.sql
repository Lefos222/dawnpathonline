DO $mig$
DECLARE d text; a text; b text; pairs text[][] := ARRAY[
 ['rxp:=floor(rxp*1.15); rgold:=floor(rgold*1.15);','rxp:=rxp*2; rgold:=rgold*2;'],
 ['IF c.class IN (''Bloodwarrior'',''Necromancer'') THEN dmg:=floor(dmg*1.08); END IF;','IF c.class IN (''Bloodwarrior'',''Necromancer'') THEN dmg:=floor(dmg*1.08); END IF; IF c.class=''Bloodwarrior'' AND php*2<maxhp THEN dmg:=floor(dmg*1.15); END IF;'],
 ['IF random()<least(0.75,crit+(CASE WHEN ability=''Shadow Execution'' THEN 0.2 ELSE 0 END)) THEN','IF (c.class=''Shadow Assassin'' AND r=1) OR random()<least(0.75,crit+(CASE WHEN ability=''Shadow Execution'' THEN 0.2 ELSE 0 END)) THEN'],
 ['IF random()<least(0.4,dodge) THEN edmg:=0; END IF;','IF c.class=''Necromancer'' AND r=1 THEN edmg:=greatest(1,floor(edmg*0.5)); END IF; IF c.class=''Plague Bringer'' AND poisoned>0 THEN edmg:=greatest(1,floor(edmg*0.92)); END IF; IF random()<least(0.4,dodge) THEN edmg:=0; END IF;']
]; i int;
BEGIN
 SELECT pg_get_functiondef('public.dawn_combat()'::regprocedure) INTO d;
 FOR i IN 1..array_length(pairs,1) LOOP
  a:=pairs[i][1]; b:=pairs[i][2];
  IF position(a IN d)=0 THEN RAISE EXCEPTION 'dawn_combat: fragment % not found', i; END IF;
  d:=replace(d,a,b);
 END LOOP;
 EXECUTE d;
 SELECT pg_get_functiondef(p.oid) INTO d FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname='dawn_arena';
 a:='IN (0,6) THEN 1.15 ELSE 1 END';
 IF position(a IN d)=0 THEN RAISE EXCEPTION 'dawn_arena: weekend fragment not found'; END IF;
 d:=replace(d,a,'IN (0,6) THEN 2 ELSE 1 END');
 EXECUTE d;
END $mig$;