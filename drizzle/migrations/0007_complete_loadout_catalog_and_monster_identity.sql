DO $patch$ DECLARE f text; BEGIN
f:=pg_get_functiondef('public.dawn_loadout(text,jsonb)'::regprocedure);f:=replace(f,'idx NOT BETWEEN 0 AND 11','idx NOT BETWEEN 0 AND 12');
f:=replace(f,$old$'Whispering Grimoire'])[idx+1]$old$,$new$'Whispering Grimoire','Moonbound Talisman'])[idx+1]$new$);
f:=replace(f,$old$'amulet','relic'])[idx+1]$old$,$new$'amulet','relic','talisman'])[idx+1]$new$);
f:=replace(f,$old$'Amulet','Off-Hand / Relic'])[idx+1]$old$,$new$'Amulet','Off-Hand / Relic','Talisman'])[idx+1]$new$);
f:=replace(f,$old$'lck','lee','mag'])[idx+1]$old$,$new$'lck','lee','mag','res'])[idx+1]$new$);EXECUTE f;
f:=pg_get_functiondef('public.dawn_expand(text,jsonb)'::regprocedure);
f:=replace(f,$old$ARRAY['Grave Knight','Ravenous Ghoul','Widow of the Crypt','Plague Abomination','Hollow Wraith','Crimson Demon']$old$,$new$ARRAY['Inquisition Scout','Crypt Wraith','Vampire Raider','Plague Ghoul','Grave Knight','Abyssal Demon']$new$);EXECUTE f;
f:=pg_get_functiondef('public.dawn_battle()'::regprocedure);f:=replace(f,$old$SELECT (activity->>'monster')::int INTO monster$old$,$new$SELECT coalesce((activity->>'monster')::int,(activity->>'id')::int-1) INTO monster$new$);EXECUTE f;END $patch$;