ALTER TABLE public.gift_redemptions DROP CONSTRAINT gift_redemptions_character_id_fkey;
ALTER TABLE public.gift_redemptions DROP CONSTRAINT gift_redemptions_pkey;
ALTER TABLE public.gift_redemptions ADD CONSTRAINT gift_redemptions_pkey PRIMARY KEY (character_id, code);
CREATE INDEX gift_redemptions_account_code_idx ON public.gift_redemptions (account_id, code);

DO $mig$
DECLARE def text; old text; new text;
BEGIN
  SELECT pg_get_functiondef(oid) INTO def FROM pg_proc WHERE proname = 'dawn_redeem';
  old := $a$  ON CONFLICT (account_id, code) DO NOTHING
  RETURNING * INTO claimed;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'This code has already been claimed by this account.';
  END IF;$a$;
  new := $b$  ON CONFLICT (character_id, code) DO NOTHING
  RETURNING * INTO claimed;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'This hero has already claimed this code.';
  END IF;
  IF (SELECT count(*) FROM public.gift_redemptions g WHERE g.account_id = c.owner_id AND g.code = gift.code) > 3 THEN
    RAISE EXCEPTION 'This account has already claimed this code for three heroes.';
  END IF;$b$;
  IF position(old in def) = 0 THEN RAISE EXCEPTION 'dawn_redeem anchor not found'; END IF;
  EXECUTE replace(def, old, new);
END $mig$;

CREATE OR REPLACE FUNCTION public.dawn_instagram(p_action text, p_payload jsonb DEFAULT '{}'::jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  me uuid := auth.uid();
  cl public.instagram_claims;
  h text;
  hero public.characters;
  paid integer := 0;
  reward CONSTANT integer := 5000;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Sign in first.'; END IF;
  SELECT * INTO hero FROM public.characters WHERE user_id = me FOR UPDATE;

  IF p_action = 'request' THEN
    IF hero.id IS NULL THEN RAISE EXCEPTION 'Create a character first.'; END IF;
    IF EXISTS (SELECT 1 FROM public.gift_redemptions WHERE character_id = hero.id AND code = 'DAWNPATHINSTAGRAM') THEN
      RAISE EXCEPTION 'This hero has already been paid the Instagram reward.';
    END IF;
    IF (SELECT count(*) FROM public.gift_redemptions WHERE account_id = me AND code = 'DAWNPATHINSTAGRAM') >= 3 THEN
      RAISE EXCEPTION 'This account has already claimed the Instagram reward for three heroes.';
    END IF;
    SELECT * INTO cl FROM public.instagram_claims WHERE account_id = me FOR UPDATE;
    IF NOT FOUND OR cl.status <> 'approved' THEN
      h := lower(btrim(coalesce(p_payload->>'handle', '')));
      h := regexp_replace(h, '^(https?://)?(www\.)?instagram\.com/', '');
      h := regexp_replace(h, '^@', '');
      h := regexp_replace(h, '[/?].*$', '');
      IF h !~ '^[a-z0-9._]{1,30}$' THEN RAISE EXCEPTION 'Write your Instagram name, for example night_wanderer.'; END IF;
      BEGIN
        INSERT INTO public.instagram_claims (account_id, handle, status, decided_at) VALUES (me, h, 'approved', now())
        ON CONFLICT (account_id) DO UPDATE SET handle = excluded.handle, status = 'approved', decided_at = now();
      EXCEPTION WHEN unique_violation THEN
        RAISE EXCEPTION 'That Instagram name has already been used by another account.';
      END;
    END IF;
    INSERT INTO public.gift_redemptions (account_id, character_id, code, gold, petals, hearts)
    VALUES (me, hero.id, 'DAWNPATHINSTAGRAM', reward, 0, 0);
    UPDATE public.characters SET gold = gold + reward WHERE id = hero.id;
    INSERT INTO public.transactions (character_id, action, gold_delta, stone_delta) VALUES (hero.id, 'instagram', reward, 0);
    paid := reward;
  ELSIF p_action <> 'state' THEN
    RAISE EXCEPTION 'Unknown action.';
  END IF;

  RETURN jsonb_build_object(
    'claim', (SELECT jsonb_build_object('handle', i.handle, 'status', i.status) FROM public.instagram_claims i WHERE i.account_id = me),
    'claimed', hero.id IS NOT NULL AND EXISTS (SELECT 1 FROM public.gift_redemptions g WHERE g.character_id = hero.id AND g.code = 'DAWNPATHINSTAGRAM'),
    'admin', false,
    'paid', paid,
    'requests', '[]'::jsonb
  );
END;
$$;