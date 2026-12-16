CREATE TABLE public.gift_codes (
  code text PRIMARY KEY CHECK (code = upper(btrim(code)) AND char_length(code) BETWEEN 4 AND 32),
  gold integer NOT NULL DEFAULT 0 CHECK (gold >= 0),
  petals integer NOT NULL DEFAULT 0 CHECK (petals >= 0),
  hearts integer NOT NULL DEFAULT 0 CHECK (hearts >= 0),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.gift_codes TO service_role;
ALTER TABLE public.gift_codes ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.gift_redemptions (
  account_id uuid NOT NULL,
  character_id uuid NOT NULL REFERENCES public.characters(id) ON DELETE CASCADE,
  code text NOT NULL REFERENCES public.gift_codes(code),
  gold integer NOT NULL CHECK (gold >= 0),
  petals integer NOT NULL CHECK (petals >= 0),
  hearts integer NOT NULL CHECK (hearts >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, code)
);
CREATE INDEX gift_redemptions_character_id_idx ON public.gift_redemptions(character_id);
GRANT SELECT ON public.gift_redemptions TO authenticated;
GRANT ALL ON public.gift_redemptions TO service_role;
ALTER TABLE public.gift_redemptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY gift_redemptions_owner ON public.gift_redemptions FOR SELECT TO authenticated USING (account_id = auth.uid());

INSERT INTO public.gift_codes (code, gold, petals, hearts)
VALUES ('DAWNPATHGIFT', 5000, 5, 10);

CREATE FUNCTION public.dawn_redeem(p_payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  c public.characters;
  gift public.gift_codes;
  claimed public.gift_redemptions;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sign in to redeem.';
  END IF;

  SELECT * INTO c FROM public.characters WHERE user_id = auth.uid() FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Create a character first.';
  END IF;

  SELECT * INTO gift
  FROM public.gift_codes
  WHERE code = upper(btrim(coalesce(p_payload->>'code', ''))) AND active;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'The Hooded One does not know that code.';
  END IF;

  INSERT INTO public.gift_redemptions (account_id, character_id, code, gold, petals, hearts)
  VALUES (c.owner_id, c.id, gift.code, gift.gold, gift.petals, gift.hearts)
  ON CONFLICT (account_id, code) DO NOTHING
  RETURNING * INTO claimed;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'This code has already been claimed by this account.';
  END IF;

  UPDATE public.characters
  SET gold = gold + gift.gold,
      bloodstones = bloodstones + gift.petals,
      hearts = hearts + gift.hearts
  WHERE id = c.id;
  c.gold := c.gold + gift.gold;
  c.bloodstones := c.bloodstones + gift.petals;
  c.hearts := c.hearts + gift.hearts;

  INSERT INTO public.transactions (character_id, action, gold_delta, stone_delta)
  VALUES (c.id, 'redeem', gift.gold, gift.petals);

  RETURN jsonb_build_object(
    'character', to_jsonb(c),
    'serverTime', now(),
    'result', jsonb_build_object(
      'title', 'The Hooded One pays his gift',
      'gold', gift.gold,
      'xp', 0,
      'gift', jsonb_build_object('code', gift.code, 'gold', gift.gold, 'petals', gift.petals, 'hearts', gift.hearts)
    )
  );
END;
$$;
REVOKE ALL ON FUNCTION public.dawn_redeem(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.dawn_redeem(jsonb) TO authenticated;