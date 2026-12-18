DO $do$
DECLARE d text; n text;
BEGIN
 d:=pg_get_functiondef('public.dawn_wheel(text,jsonb)'::regprocedure);
 IF position($s$'stone','blood','gold'$s$ in d)=0 OR position($s$WHEN 5 THEN 25 WHEN 6$s$ in d)=0 THEN RAISE EXCEPTION 'dawn_wheel prize table not found'; END IF;
 n:=replace(d,$s$'stone','blood','gold'$s$,$s$'stone','gold','gold'$s$);
 n:=replace(n,$s$WHEN 5 THEN 25 WHEN 6$s$,$s$WHEN 5 THEN floor(80*public.dawn_gold_scale(c.level))::int WHEN 6$s$);
 EXECUTE n;
END $do$;