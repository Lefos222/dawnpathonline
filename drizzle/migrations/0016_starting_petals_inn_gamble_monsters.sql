ALTER TABLE public.characters ALTER COLUMN bloodstones SET DEFAULT 300;
CREATE TABLE public.gold_guesses(character_id uuid NOT NULL REFERENCES public.characters(id) ON DELETE CASCADE,request_id uuid NOT NULL,stake integer NOT NULL,guess integer NOT NULL,won boolean NOT NULL,delta integer NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(character_id,request_id));
GRANT SELECT ON public.gold_guesses TO authenticated;
GRANT ALL ON public.gold_guesses TO service_role;
ALTER TABLE public.gold_guesses ENABLE ROW LEVEL SECURITY;
CREATE POLICY gold_guesses_owner ON public.gold_guesses FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.characters c WHERE c.id=character_id AND c.user_id=auth.uid()));
CREATE OR REPLACE FUNCTION public.dawn_guess(p_payload jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.characters; bet public.gold_guesses; stake integer; guess integer; request uuid; won boolean; delta integer; BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to play.'; END IF;
SELECT * INTO c FROM public.characters WHERE user_id=auth.uid() FOR UPDATE;
IF NOT FOUND THEN RAISE EXCEPTION 'Create a character first.'; END IF;
stake:=(p_payload->>'stake')::integer;guess:=(p_payload->>'guess')::integer;request:=(p_payload->>'request')::uuid;
IF request IS NULL OR stake IS NULL OR stake NOT BETWEEN 10 AND 1000 OR guess IS NULL OR guess NOT BETWEEN 1 AND 3 THEN RAISE EXCEPTION 'Choose a cup and stake 10 to 1000 Gold.'; END IF;
SELECT * INTO bet FROM public.gold_guesses WHERE character_id=c.id AND request_id=request;
IF FOUND THEN IF bet.stake<>stake OR bet.guess<>guess THEN RAISE EXCEPTION 'This bet has already been resolved.'; END IF;won:=bet.won;delta:=bet.delta;
ELSE
IF EXISTS(SELECT 1 FROM public.gold_guesses WHERE character_id=c.id AND created_at>now()-interval '2 seconds') THEN RAISE EXCEPTION 'Wait a moment before the next guess.'; END IF;
IF c.gold<stake THEN RAISE EXCEPTION 'Not enough Gold.'; END IF;
won:=random()<0.30;delta:=CASE WHEN won THEN stake ELSE -stake END;
c.gold:=c.gold+delta;UPDATE public.characters SET gold=c.gold WHERE id=c.id;
INSERT INTO public.gold_guesses(character_id,request_id,stake,guess,won,delta) VALUES(c.id,request,stake,guess,won,delta);
INSERT INTO public.transactions(character_id,action,gold_delta,stone_delta) VALUES(c.id,'gamble',delta,0);
END IF;
RETURN jsonb_build_object('character',to_jsonb(c),'serverTime',now(),'result',jsonb_build_object('title',CASE WHEN won THEN 'The coin is yours' ELSE 'The empty cup' END,'gold',delta,'xp',0,'gamble',true,'victory',won));END $$;
REVOKE ALL ON FUNCTION public.dawn_guess(jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.dawn_guess(jsonb) TO authenticated;
DO $patch$ DECLARE f text; BEGIN
f:=pg_get_functiondef('public.dawn_core(text,jsonb)'::regprocedure);
f:=replace(f,'INSERT INTO public.characters(user_id,name,race,class,gender) VALUES(auth.uid(),p_payload->>''name'',p_payload->>''race'',p_payload->>''class'',p_payload->>''gender'')','INSERT INTO public.characters(user_id,name,race,class,gender,bloodstones) VALUES(auth.uid(),p_payload->>''name'',p_payload->>''race'',p_payload->>''class'',p_payload->>''gender'',300)');EXECUTE f;
f:=pg_get_functiondef('public.dawn_expand(text,jsonb)'::regprocedure);
f:=replace(f,'IF p_action IN (''potionbuy'',''potionuse'') THEN','IF p_action=''gamble'' THEN RETURN public.dawn_guess(p_payload);END IF; IF p_action IN (''potionbuy'',''potionuse'') THEN');
f:=replace(f,'idx NOT BETWEEN 0 AND 17','idx NOT BETWEEN 0 AND 23');
f:=replace(f,'''Bone Serpent'',''Elder Demon'']','''Bone Serpent'',''Elder Demon'',''Crimson Gargoyle'',''Veiled Countess'',''Plague Surgeon'',''Wolfbound Knight'',''Thorn Revenant'',''Ashlord'']');
f:=replace(f,'''gold'',floor(c.level*(20+idx*4)','''gold'',100+floor(c.level*(20+idx*4)');EXECUTE f;
END $patch$;