DO $mig$
DECLARE def text; old text;
BEGIN
  SELECT pg_get_functiondef(oid) INTO def FROM pg_proc WHERE proname = 'dawn_catacomb';
  old := $a$IF s>=100 THEN RAISE EXCEPTION 'You have conquered all one hundred stages of the Catacombs.'; END IF;$a$;
  IF position(old in def) = 0 THEN RAISE EXCEPTION 'dawn_catacomb anchor not found'; END IF;
  EXECUTE replace(def, old, $b$IF s>=100000 THEN RAISE EXCEPTION 'The Catacombs go no deeper.'; END IF;$b$);

  SELECT pg_get_functiondef(oid) INTO def FROM pg_proc WHERE proname = 'dawn_castle';
  old := $a$IF nxt>20 THEN RAISE EXCEPTION 'This building is complete.'; END IF;$a$;
  IF position(old in def) = 0 THEN RAISE EXCEPTION 'dawn_castle anchor not found'; END IF;
  EXECUTE replace(def, old, $b$IF nxt>100 THEN RAISE EXCEPTION 'This building is complete.'; END IF;$b$);
END $mig$;