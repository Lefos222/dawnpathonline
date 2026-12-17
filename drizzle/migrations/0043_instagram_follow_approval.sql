CREATE TYPE public.app_role AS ENUM ('admin','moderator','user');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read their own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

INSERT INTO public.user_roles (user_id, role) VALUES ('bc8f4869-b11e-4ab0-951f-db0d6996d7cd', 'admin');

CREATE TABLE public.instagram_claims (
  account_id uuid PRIMARY KEY,
  handle text NOT NULL CHECK (handle ~ '^[a-z0-9._]{1,30}$'),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz
);
CREATE UNIQUE INDEX instagram_claims_handle_key ON public.instagram_claims (handle) WHERE status <> 'rejected';
CREATE INDEX instagram_claims_status_idx ON public.instagram_claims (status, created_at);
GRANT SELECT ON public.instagram_claims TO authenticated;
GRANT ALL ON public.instagram_claims TO service_role;
ALTER TABLE public.instagram_claims ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Players read their own Instagram request" ON public.instagram_claims FOR SELECT TO authenticated USING (account_id = auth.uid());
CREATE POLICY "Owners read every Instagram request" ON public.instagram_claims FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE OR REPLACE FUNCTION public.dawn_instagram(p_action text, p_payload jsonb DEFAULT '{}'::jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  me uuid := auth.uid();
  is_admin boolean;
  cl public.instagram_claims;
  h text;
  target uuid;
  hero public.characters;
  paid integer := 0;
  reward CONSTANT integer := 5000;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Sign in first.'; END IF;
  is_admin := public.has_role(me, 'admin'::public.app_role);

  IF p_action = 'request' THEN
    h := lower(btrim(coalesce(p_payload->>'handle', '')));
    h := regexp_replace(h, '^(https?://)?(www\.)?instagram\.com/', '');
    h := regexp_replace(h, '^@', '');
    h := regexp_replace(h, '[/?].*$', '');
    IF h !~ '^[a-z0-9._]{1,30}$' THEN RAISE EXCEPTION 'Write your Instagram name, for example night_wanderer.'; END IF;
    IF NOT EXISTS (SELECT 1 FROM public.characters WHERE owner_id = me) THEN RAISE EXCEPTION 'Create a character first.'; END IF;
    IF EXISTS (SELECT 1 FROM public.gift_redemptions WHERE account_id = me AND code = 'DAWNPATHINSTAGRAM') THEN
      RAISE EXCEPTION 'This account has already been paid the Instagram reward.';
    END IF;
    SELECT * INTO cl FROM public.instagram_claims WHERE account_id = me FOR UPDATE;
    IF FOUND AND cl.status = 'approved' THEN RAISE EXCEPTION 'This account has already been paid the Instagram reward.'; END IF;
    IF FOUND AND cl.status = 'pending' THEN RAISE EXCEPTION 'Your request is already waiting to be checked.'; END IF;
    BEGIN
      INSERT INTO public.instagram_claims (account_id, handle) VALUES (me, h)
      ON CONFLICT (account_id) DO UPDATE SET handle = excluded.handle, status = 'pending', created_at = now(), decided_at = NULL
        WHERE public.instagram_claims.status = 'rejected';
    EXCEPTION WHEN unique_violation THEN
      RAISE EXCEPTION 'That Instagram name has already been used for this reward.';
    END;

  ELSIF p_action IN ('approve', 'reject') THEN
    IF NOT is_admin THEN RAISE EXCEPTION 'Only the game owner can do that.'; END IF;
    target := (p_payload->>'account')::uuid;
    SELECT * INTO cl FROM public.instagram_claims WHERE account_id = target FOR UPDATE;
    IF NOT FOUND OR cl.status <> 'pending' THEN RAISE EXCEPTION 'That request is no longer waiting.'; END IF;
    IF p_action = 'approve' THEN
      SELECT * INTO hero FROM public.characters WHERE owner_id = target ORDER BY (user_id IS NOT NULL) DESC, id LIMIT 1 FOR UPDATE;
      IF NOT FOUND THEN RAISE EXCEPTION 'That player has no hero to pay.'; END IF;
      INSERT INTO public.gift_redemptions (account_id, character_id, code, gold, petals, hearts)
      VALUES (target, hero.id, 'DAWNPATHINSTAGRAM', reward, 0, 0)
      ON CONFLICT (account_id, code) DO NOTHING;
      IF FOUND THEN
        UPDATE public.characters SET gold = gold + reward WHERE id = hero.id;
        INSERT INTO public.transactions (character_id, action, gold_delta, stone_delta) VALUES (hero.id, 'instagram', reward, 0);
        paid := reward;
      END IF;
      UPDATE public.instagram_claims SET status = 'approved', decided_at = now() WHERE account_id = target;
    ELSE
      UPDATE public.instagram_claims SET status = 'rejected', decided_at = now() WHERE account_id = target;
    END IF;

  ELSIF p_action <> 'state' THEN
    RAISE EXCEPTION 'Unknown action.';
  END IF;

  RETURN jsonb_build_object(
    'claim', (SELECT jsonb_build_object('handle', i.handle, 'status', i.status) FROM public.instagram_claims i WHERE i.account_id = me),
    'claimed', EXISTS (SELECT 1 FROM public.gift_redemptions g WHERE g.account_id = me AND g.code = 'DAWNPATHINSTAGRAM'),
    'admin', is_admin,
    'paid', paid,
    'requests', CASE WHEN is_admin THEN (
      SELECT coalesce(jsonb_agg(jsonb_build_object('account', q.account_id, 'handle', q.handle, 'hero', q.hero, 'asked', q.created_at) ORDER BY q.created_at), '[]'::jsonb)
      FROM (
        SELECT i.account_id, i.handle, i.created_at,
          (SELECT ch.name FROM public.characters ch WHERE ch.owner_id = i.account_id ORDER BY (ch.user_id IS NOT NULL) DESC, ch.id LIMIT 1) AS hero
        FROM public.instagram_claims i WHERE i.status = 'pending' ORDER BY i.created_at LIMIT 50
      ) q
    ) ELSE '[]'::jsonb END
  );
END;
$$;
REVOKE EXECUTE ON FUNCTION public.dawn_instagram(text, jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.dawn_instagram(text, jsonb) TO authenticated, service_role;