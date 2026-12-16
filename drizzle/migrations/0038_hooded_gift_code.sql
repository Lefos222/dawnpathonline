-- The Hooded One honours gift codes once per hero: DAWNPATHGIFT pays 5,000 Gold, 5 Red Petals and 20 Hearts.
CREATE TABLE IF NOT EXISTS public.gift_redemptions(character_id uuid NOT NULL REFERENCES public.characters(id) ON DELETE CASCADE,code text NOT NULL,gold integer NOT NULL,petals integer NOT NULL,hearts integer NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(character_id,code));
GRANT SELECT ON public.gift_redemptions TO authenticated;
GRANT ALL ON public.gift_redemptions TO service_role;
ALTER TABLE public.gift_redemptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY gift_redemptions_owner ON public.gift_redemptions FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.characters c WHERE c.id=character_id AND c.user_id=auth.uid()));

CREATE OR REPLACE FUNCTION public.dawn_redeem(p_payload jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.characters; gift text; gift_gold int; gift_petals int; gift_hearts int; BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to redeem.'; END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Create a character first.'; END IF;
gift:=upper(btrim(coalesce(p_payload->>'code','')));
IF gift='DAWNPATHGIFT' THEN gift_gold:=5000;gift_petals:=5;gift_hearts:=20;
ELSE RAISE EXCEPTION 'The Hooded One does not know that code.'; END IF;
IF EXISTS(SELECT 1 FROM public.gift_redemptions WHERE character_id=c.id AND code=gift) THEN RAISE EXCEPTION 'This code has already been claimed by this hero.'; END IF;
INSERT INTO public.gift_redemptions(character_id,code,gold,petals,hearts) VALUES(c.id,gift,gift_gold,gift_petals,gift_hearts);
UPDATE public.characters SET gold=gold+gift_gold,bloodstones=bloodstones+gift_petals,hearts=hearts+gift_hearts WHERE id=c.id;
c.gold:=c.gold+gift_gold;c.bloodstones:=c.bloodstones+gift_petals;c.hearts:=c.hearts+gift_hearts;
INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,'redeem',gift_gold,gift_petals);
RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'result',jsonb_build_object('title','The Hooded One pays his gift','gold',gift_gold,'xp',0,'gift',jsonb_build_object('gold',gift_gold,'petals',gift_petals,'hearts',gift_hearts)));
END $$;
REVOKE ALL ON FUNCTION public.dawn_redeem(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.dawn_redeem(jsonb) TO authenticated;
