ALTER TABLE public.characters ADD COLUMN shop_epoch bigint NOT NULL DEFAULT -1;
CREATE OR REPLACE FUNCTION public.dawn_shop_available(p_catalog integer,p_epoch bigint) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=public AS $$ SELECT p_catalog BETWEEN 0 AND 159 AND mod(p_catalog%10+p_epoch,2)=0 $$;
REVOKE ALL ON FUNCTION public.dawn_shop_available(integer,bigint) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.dawn_shop_available(integer,bigint) TO authenticated;
DO $patch$ DECLARE f text; old text; BEGIN
f:=pg_get_functiondef('public.dawn_loadout(text,jsonb)'::regprocedure);
old:='IF c.shop_date IS DISTINCT FROM (now() AT TIME ZONE ''UTC'')::date THEN c.shop_date:=(now() AT TIME ZONE ''UTC'')::date;c.shop_sold:=''[]''; END IF;';
IF strpos(f,old)=0 THEN RAISE EXCEPTION 'Shop reset branch not found'; END IF;
f:=replace(f,old,$new$IF p_payload ? 'epoch' AND (p_payload->>'epoch')::bigint<>floor(extract(epoch FROM now())/1800)::bigint THEN RAISE EXCEPTION 'The shop has refreshed. Select from the new stock.'; END IF;
IF NOT public.dawn_shop_available(idx,floor(extract(epoch FROM now())/1800)::bigint) THEN RAISE EXCEPTION 'This equipment is not in the current shop rotation.'; END IF;
IF c.shop_epoch<>floor(extract(epoch FROM now())/1800)::bigint THEN c.shop_epoch:=floor(extract(epoch FROM now())/1800)::bigint;c.shop_sold:='[]'; END IF;$new$);
f:=replace(f,'This item restocks tomorrow.','This item restocks at the next thirty-minute rotation.');
f:=replace(f,'SET shop_date=c.shop_date,shop_sold=c.shop_sold','SET shop_epoch=c.shop_epoch,shop_date=c.shop_date,shop_sold=c.shop_sold');EXECUTE f;
END $patch$;