DO $mig$
DECLARE def text; old text; new text;
BEGIN
  SELECT pg_get_functiondef(oid) INTO def FROM pg_proc WHERE proname = 'dawn_foe';
  old := $a$  ELSE
   foe:=floor((c.level*26+130)*(ARRAY[0.85,1.0,1.2,1.45,1.9])[rnk+1])::int;$a$;
  new := $b$  ELSIF kd=2 THEN
   rnk:=2; foe:=floor((c.level*26+130)*1.3)::int;
   atk:=floor(mine*(0.9+random()*0.2))::int; def:=floor(foe*(0.9+random()*0.2))::int; won:=atk>def; dropc:=0.15;
   IF won THEN lg:=floor(72*public.dawn_gold_scale(c.level))::int; lw:=least(20,greatest(0,cap-k.wood)); END IF;
  ELSIF kd=3 THEN
   rnk:=4; foe:=floor((c.level*26+130)*2.4)::int;
   atk:=floor(mine*(0.9+random()*0.2))::int; def:=floor(foe*(0.9+random()*0.2))::int; won:=atk>def; dropc:=0.8;
   IF won THEN lg:=floor(216*public.dawn_gold_scale(c.level))::int; lw:=least(20,greatest(0,cap-k.wood)); ls:=least(20,greatest(0,cap-k.stone)); pet:=1; END IF;
$b$ || old;
  IF position(old in def) = 0 THEN RAISE EXCEPTION 'dawn_foe anchor not found'; END IF;
  EXECUTE replace(def, old, new);
END $mig$;