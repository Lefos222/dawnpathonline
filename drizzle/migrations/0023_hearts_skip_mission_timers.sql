-- Hearts: a third currency. Every character holds 100 to start; missions are skipped with Hearts instead of Red Petals (missions only).
ALTER TABLE public.characters ADD COLUMN IF NOT EXISTS hearts int NOT NULL DEFAULT 100 CHECK (hearts >= 0);
--> statement-breakpoint
-- The skip branch lives in public.dawn_core (dawn_game is only a wrapper); it currently charges Red Petals.
DO $patch$ DECLARE f text; a text; b text; BEGIN
 f:=pg_get_functiondef('public.dawn_core(text,jsonb)'::regprocedure);
 IF position('Not enough Hearts.' in f)>0 THEN RETURN; END IF;
 a:=$a$IF c.bloodstones<cost THEN RAISE EXCEPTION 'Not enough Red Petals.'; END IF;$a$;
 IF position(a in f)=0 THEN RAISE EXCEPTION 'Hearts patch: mission skip cost check not found.'; END IF;
 b:=$b$IF c.hearts<cost THEN RAISE EXCEPTION 'Not enough Hearts.'; END IF;$b$;
 f:=replace(f,a,b);
 a:=$a$c.bloodstones:=c.bloodstones-cost; c.activity:=jsonb_set(c.activity,'{ends}',to_jsonb(now()));$a$;
 IF position(a in f)=0 THEN RAISE EXCEPTION 'Hearts patch: mission skip charge not found.'; END IF;
 b:=$b$UPDATE public.characters SET hearts=hearts-cost WHERE id=c.id; c.hearts:=c.hearts-cost; c.activity:=jsonb_set(c.activity,'{ends}',to_jsonb(now()));$b$;
 f:=replace(f,a,b);
 EXECUTE f;
END $patch$;
--> statement-breakpoint
-- Frequent drops: each won mission, dungeon hunt or arena duel has a 45% chance to drop 1-3 Hearts.
CREATE OR REPLACE FUNCTION public.dawn_heart_drop() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NEW.action IN ('mission_result','hunt','arena_duel') AND NEW.gold_delta>0 AND random()<0.45 THEN
  UPDATE public.characters SET hearts=hearts+1+floor(random()*3)::int WHERE id=NEW.character_id;
 END IF;
 RETURN NEW;
END; $$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.dawn_heart_drop() FROM PUBLIC,anon,authenticated;
--> statement-breakpoint
DROP TRIGGER IF EXISTS dawn_heart_drop ON public.transactions;
--> statement-breakpoint
CREATE TRIGGER dawn_heart_drop AFTER INSERT ON public.transactions FOR EACH ROW EXECUTE FUNCTION public.dawn_heart_drop();
