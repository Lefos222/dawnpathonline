-- Blood refills: the two free refills of the day stay exactly as they are. Once they
-- are spent, a hero no longer has to wait for Blood to regenerate or for the next Greek
-- midnight: one Red Petal restores 20 Blood, as often as the hero can pay, up to 100.
-- Keep the numbers identical to refillEnergy/refillPrice in src/lib/game-rules.ts.
DO $patch$ DECLARE f text; before_text text; after_text text;
BEGIN
 before_text:=$old$IF c.refill_count>=2 THEN RAISE EXCEPTION 'Only two refills are allowed each day.'; END IF;
 IF c.blood_energy>50 THEN RAISE EXCEPTION 'Use Blood until 50 or less before a refill.'; END IF;
 c.blood_energy:=c.blood_energy+50; c.refill_count:=c.refill_count+1;$old$;
 after_text:=$new$IF c.refill_count<2 THEN
  IF c.blood_energy>50 THEN RAISE EXCEPTION 'Use Blood until 50 or less before a free refill.'; END IF;
  c.blood_energy:=least(100,c.blood_energy+50); c.refill_count:=c.refill_count+1;
 ELSE
  IF c.blood_energy>=100 THEN RAISE EXCEPTION 'Blood Energy is already full.'; END IF;
  IF c.bloodstones<1 THEN RAISE EXCEPTION 'A refill now costs 1 Red Petal.'; END IF;
  c.bloodstones:=c.bloodstones-1; c.blood_energy:=least(100,c.blood_energy+20);
 END IF;$new$;
 f:=pg_get_functiondef('public.dawn_game(text,jsonb)'::regprocedure);
 IF position(before_text in f)=0 THEN RAISE EXCEPTION 'Refill branch missing'; END IF;
 EXECUTE replace(f,before_text,after_text);
END $patch$;
