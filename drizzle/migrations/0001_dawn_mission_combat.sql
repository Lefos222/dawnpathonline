CREATE FUNCTION public.dawn_battle() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.characters; php int; maxhp int; ehp int; enemymax int; r int:=0; dmg int; edmg int; ability text; log jsonb:='[]'; victory bool; rxp int; rgold int; oldstones int; crit numeric; dodge numeric; primary_stat int; poison int:=0; poisoned int:=0; poison_total int:=0; cap int; enemykind text; resist numeric; equipped_bonus int:=0;
BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to fight.'; END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF NOT FOUND OR c.activity->>'type' IS DISTINCT FROM 'mission' THEN RAISE EXCEPTION 'This mission has already been completed.'; END IF;
IF (c.activity->>'ends')::timestamptz>now() THEN RAISE EXCEPTION 'Your mission is still underway.'; END IF;
maxhp:=(c.attributes->>'vit')::int*5*(c.level+1);
IF c.class='Bloodwarrior' THEN maxhp:=floor(maxhp*1.05); END IF;
php:=maxhp; enemymax:=80+c.level*20; ehp:=enemymax; cap:=floor(enemymax*0.10);
primary_stat:=greatest((c.attributes->>'str')::int,(c.attributes->>'agi')::int,(c.attributes->>'mag')::int);
crit:=least(0.50,((c.attributes->>'lck')::numeric*5/(c.level*2))/100);
dodge:=least(0.35,(c.attributes->>'agi')::numeric/(c.level*12)/100);
IF c.race='Elf' THEN dodge:=dodge*1.03; END IF;
IF c.class='Shadow Assassin' THEN crit:=crit+0.05; dodge:=dodge+0.05; END IF;
WHILE php>0 AND ehp>0 AND r<100 LOOP
 r:=r+1; ability:='Attack';
 IF poisoned>0 AND poison_total<cap THEN
  poison:=least(floor(enemymax*0.05),cap-poison_total); poison_total:=poison_total+poison; ehp:=greatest(0,ehp-poison); poisoned:=poisoned-1;
  log:=log||jsonb_build_array(jsonb_build_object('actor','player','ability','Poison','damage',poison,'round',r,'playerHp',php,'enemyHp',ehp));
 END IF;
 IF ehp<=0 THEN EXIT; END IF;
 dmg:=greatest(1,floor((10+c.level*2)*(1+primary_stat/10.0)*0.9*(1+greatest(0,r-4)*0.15)));
 IF c.class IN ('Bloodwarrior','Necromancer') THEN dmg:=floor(dmg*1.08); END IF;
 IF c.class='Plague Bringer' AND poisoned>0 THEN dmg:=floor(dmg*1.08); END IF;
 IF r%3=0 THEN
  ability:=CASE c.class WHEN 'Bloodwarrior' THEN 'Blood Cleave' WHEN 'Necromancer' THEN 'Soul Drain' WHEN 'Plague Bringer' THEN 'Pestilence' ELSE 'Shadow Execution' END;
  dmg:=floor(dmg*(CASE c.class WHEN 'Bloodwarrior' THEN 1.5 WHEN 'Necromancer' THEN 1.2 WHEN 'Shadow Assassin' THEN 1.75 ELSE 1 END));
  IF c.class='Plague Bringer' THEN poisoned:=3; END IF;
  IF c.class='Necromancer' THEN php:=least(maxhp,php+floor(dmg*0.08)); END IF;
  IF c.class='Bloodwarrior' AND random()<0.2 THEN php:=least(maxhp,php+floor(maxhp*0.05)); END IF;
 END IF;
 IF random()<least(0.75,crit+(CASE WHEN ability='Shadow Execution' THEN 0.2 ELSE 0 END)) THEN
  dmg:=floor(dmg*(CASE WHEN c.race='Vampire' THEN 2.06 ELSE 2 END)); ability:=ability||' · Critical';
 END IF;
 ehp:=greatest(0,ehp-dmg); log:=log||jsonb_build_array(jsonb_build_object('actor','player','ability',ability,'damage',dmg,'round',r,'playerHp',php,'enemyHp',ehp));
 IF ehp>0 THEN
  resist:=least(0.5,(c.attributes->>'str')::numeric/(c.level*200));
  IF (c.activity->>'id')::int=2 THEN resist:=least(0.5,(c.attributes->>'mag')::numeric/(c.level*200)+(CASE WHEN c.race='Spirit' THEN 0.03 ELSE 0 END)); END IF;
  edmg:=greatest(1,floor((9+c.level*2)*(0.8+random()*0.4)*(1-resist)*(1+greatest(0,r-4)*0.15)));
  IF random()<least(0.4,dodge) THEN edmg:=0; END IF;
  php:=greatest(0,php-edmg); log:=log||jsonb_build_array(jsonb_build_object('actor','enemy','ability',(CASE WHEN edmg=0 THEN 'Dodged' ELSE 'Attack' END),'damage',edmg,'round',r,'playerHp',php,'enemyHp',ehp));
 END IF;
END LOOP;
victory:=php>0 AND ehp=0;
rxp:=CASE WHEN victory THEN (c.activity->>'xp')::int ELSE floor((c.activity->>'xp')::int*0.25) END;
rgold:=CASE WHEN victory THEN (c.activity->>'gold')::int ELSE 0 END;
oldstones:=c.bloodstones; c.gold:=c.gold+rgold; c.xp:=c.xp+rxp;
WHILE c.level<150 AND c.xp>=floor(100*power(c.level,1.35)) LOOP
 c.xp:=c.xp-floor(100*power(c.level,1.35)); c.level:=c.level+1; c.attribute_points:=c.attribute_points+5;
 IF c.level%5=0 THEN c.bloodstones:=c.bloodstones+2; END IF;
END LOOP;
c.activity:=null; c.completed_missions:=c.completed_missions+1;
UPDATE public.characters SET gold=c.gold,xp=c.xp,level=c.level,attribute_points=c.attribute_points,bloodstones=c.bloodstones,activity=null,completed_missions=c.completed_missions WHERE id=c.id;
INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,'mission_result',rgold,c.bloodstones-oldstones);
RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'result',jsonb_build_object('victory',victory,'title',(CASE WHEN victory THEN 'Victory' ELSE 'Defeat' END),'gold',rgold,'xp',rxp,'log',log,'maxHp',maxhp,'enemyMaxHp',enemymax));
END; $$;
REVOKE ALL ON FUNCTION public.dawn_battle() FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.dawn_battle() TO authenticated;