DO $mig$
DECLARE src text; old text := $o$IF false THEN RAISE EXCEPTION 'Reach level % to purchase this equipment.',item->>'requiredLevel'; END IF;$o$;
neu text := $n$IF coalesce((item->>'tier')::integer,0)>=2 AND c.level<30 THEN RAISE EXCEPTION 'Rare and Epic equipment reaches the shops at level 30.'; END IF;$n$;
BEGIN
  src := pg_get_functiondef('public.dawn_loadout(text,jsonb)'::regprocedure);
  IF position(old IN src) = 0 THEN RAISE EXCEPTION 'dawn_loadout purchase gate not found'; END IF;
  EXECUTE replace(src, old, neu);
END
$mig$;