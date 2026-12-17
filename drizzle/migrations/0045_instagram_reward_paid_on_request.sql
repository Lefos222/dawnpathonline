DO $mig$
DECLARE def text; old text; new text;
BEGIN
  SELECT pg_get_functiondef(oid) INTO def FROM pg_proc WHERE proname = 'dawn_instagram';
  old := $a$    EXCEPTION WHEN unique_violation THEN
      RAISE EXCEPTION 'That Instagram name has already been used for this reward.';
    END;
$a$;
  new := old || $b$    SELECT * INTO hero FROM public.characters WHERE owner_id = me ORDER BY (user_id IS NOT NULL) DESC, id LIMIT 1 FOR UPDATE;
    INSERT INTO public.gift_redemptions (account_id, character_id, code, gold, petals, hearts)
    VALUES (me, hero.id, 'DAWNPATHINSTAGRAM', reward, 0, 0)
    ON CONFLICT (account_id, code) DO NOTHING;
    IF FOUND THEN
      UPDATE public.characters SET gold = gold + reward WHERE id = hero.id;
      INSERT INTO public.transactions (character_id, action, gold_delta, stone_delta) VALUES (hero.id, 'instagram', reward, 0);
      paid := reward;
    END IF;
    UPDATE public.instagram_claims SET status = 'approved', decided_at = now() WHERE account_id = me;
$b$;
  IF position(old in def) = 0 THEN RAISE EXCEPTION 'dawn_instagram request anchor not found'; END IF;
  EXECUTE replace(def, old, new);
END $mig$;