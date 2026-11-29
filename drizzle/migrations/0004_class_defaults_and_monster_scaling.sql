ALTER TABLE public.characters ALTER COLUMN attributes SET DEFAULT '{"str":10,"agi":10,"mag":10,"vit":10,"lck":10,"wis":10,"pre":10,"spd":10,"arm":10,"res":10,"pen":10,"lee":10}'::jsonb;
ALTER TABLE public.characters ALTER COLUMN bought SET DEFAULT '{"str":0,"agi":0,"mag":0,"vit":0,"lck":0,"wis":0,"pre":0,"spd":0,"arm":0,"res":0,"pen":0,"lee":0}'::jsonb;
DO $patch$ DECLARE f text; BEGIN f:=pg_get_functiondef('public.dawn_combat()'::regprocedure);
f:=replace(f,'enemymax:=80+c.level*20;',$new$enemymax:=floor((80+c.level*20)*(1+coalesce((c.activity->>'monster')::numeric,0)*0.12));$new$);
f:=replace(f,'(9+c.level*2)*(0.8+random()*0.4)',$new$(9+c.level*2)*(1+coalesce((c.activity->>'monster')::numeric,0)*0.08)*(0.8+random()*0.4)$new$);
EXECUTE f; END $patch$;