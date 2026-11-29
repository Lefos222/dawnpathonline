ALTER POLICY gear_catalog_read ON public.gear_catalog USING (catalog_id BETWEEN 0 AND 187);
CREATE OR REPLACE FUNCTION public.dawn_shop_available(p_catalog integer,p_epoch bigint) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=public AS $$ SELECT p_catalog BETWEEN 0 AND 187 AND mod(p_catalog%10+p_epoch,2)=0 $$;
REVOKE ALL ON FUNCTION public.dawn_shop_available(integer,bigint) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.dawn_shop_available(integer,bigint) TO authenticated;