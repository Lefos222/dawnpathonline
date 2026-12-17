DO $mig$
DECLARE def text; old text:=$a$IF c.board_month IS DISTINCT FROM mkey THEN c.board_month:=mkey; c.board_claims:=0; END IF;$a$;
BEGIN
 SELECT pg_get_functiondef(p.oid) INTO def FROM pg_proc p WHERE p.proname='dawn_board' AND p.pronamespace='public'::regnamespace;
 IF position(old in def)=0 THEN RAISE EXCEPTION 'dawn_board: month reset not found'; END IF;
 def:=replace(def,old,old||$a$
IF c.board_date IS NOT NULL AND c.board_date<d-1 THEN c.board_claims:=0; END IF;$a$);
 EXECUTE def;
END $mig$;