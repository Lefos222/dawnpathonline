DO $$
DECLARE def text; a text := 'secs:=floor(90*power(nxt::float8,2.1::float8)*'; b text := 'cost:=greatest(1,ceil(remaining/300.0)::int);';
BEGIN
  def := pg_get_functiondef('public.dawn_castle'::regproc);
  IF position(a in def) = 0 OR position(b in def) = 0 THEN RAISE EXCEPTION 'dawn_castle build rules not found'; END IF;
  def := replace(def, a, 'secs:=floor(3600*power(nxt::float8,1.5::float8)*');
  def := replace(def, b, 'cost:=greatest(2,ceil(remaining/1800.0)::int);');
  EXECUTE def;
END $$;