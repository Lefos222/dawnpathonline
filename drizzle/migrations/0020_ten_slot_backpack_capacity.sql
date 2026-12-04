DO $migration$
DECLARE f record; updated text;
BEGIN
  FOR f IN SELECT p.oid, p.proname, pg_get_functiondef(p.oid) AS definition FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public' AND p.proname IN ('dawn_battle','dawn_expand','dawn_game','dawn_loadout') LOOP
    updated := replace(replace(f.definition, 'jsonb_array_length(c.inventory)>=15', 'jsonb_array_length(c.inventory)>=10'), 'jsonb_array_length(c.inventory)<15', 'jsonb_array_length(c.inventory)<10');
    IF updated IS DISTINCT FROM f.definition THEN EXECUTE updated; END IF;
  END LOOP;
END
$migration$;