CREATE OR REPLACE FUNCTION public.dawn_reserve_completion_fee() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN RETURN NEW;END $$;
COMMENT ON FUNCTION public.dawn_reserve_completion_fee() IS 'DEPRECATED: adventures no longer charge or reserve a completion fee.';
DO $patch$ DECLARE f text;gate text:='IF c.gold<100 THEN RAISE EXCEPTION ''Keep 100 Gold for adventure completion.''; END IF; ';charge text:='IF c.gold<100 THEN RAISE EXCEPTION ''Adventure completion costs 100 Gold.'';END IF;c.gold:=c.gold-100;';BEGIN
f:=pg_get_functiondef('public.dawn_core(text,jsonb)'::regprocedure);IF strpos(f,gate)=0 THEN RAISE EXCEPTION 'Expected mission Gold gate not found';END IF;EXECUTE replace(f,gate,'');
f:=pg_get_functiondef('public.dawn_expand(text,jsonb)'::regprocedure);EXECUTE replace(f,gate,'');
f:=pg_get_functiondef('public.dawn_combat()'::regprocedure);IF strpos(f,charge)=0 THEN RAISE EXCEPTION 'Expected completion charge not found';END IF;f:=replace(f,charge,'');f:=replace(f,'VALUES(c.id,''mission_result'',rgold-100,','VALUES(c.id,''mission_result'',rgold,');f:=replace(f,'''fee'',100,','''fee'',0,');EXECUTE f;
END $patch$;