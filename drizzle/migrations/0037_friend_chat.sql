CREATE TABLE public.friend_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL REFERENCES public.characters(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES public.characters(id) ON DELETE CASCADE,
  body text NOT NULL,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX friend_messages_sender_idx ON public.friend_messages (sender_id, created_at DESC);
CREATE INDEX friend_messages_recipient_idx ON public.friend_messages (recipient_id, created_at DESC);
GRANT SELECT ON public.friend_messages TO authenticated;
GRANT ALL ON public.friend_messages TO service_role;
ALTER TABLE public.friend_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY friend_messages_own ON public.friend_messages FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.characters ch WHERE ch.user_id = (SELECT auth.uid()) AND ch.id IN (friend_messages.sender_id, friend_messages.recipient_id)));

DO $mig$
DECLARE def text; before text;
BEGIN
  def := pg_get_functiondef('public.dawn_social(text,jsonb)'::regprocedure);

  before := def;
  def := replace(def, $a$ELSIF p_action='mailsend' THEN$a$, $b$ELSIF p_action='friendchat' THEN
 target:=(p_payload->>'id')::uuid;
 IF NOT EXISTS(SELECT 1 FROM public.friendships WHERE status='accepted' AND ((requester_id=c.id AND recipient_id=target) OR (requester_id=target AND recipient_id=c.id))) THEN RAISE EXCEPTION 'You can only chat with friends.'; END IF;
 IF char_length(trim(coalesce(p_payload->>'body',''))) NOT BETWEEN 1 AND 300 THEN RAISE EXCEPTION 'Messages must contain 1 to 300 characters.'; END IF;
 IF EXISTS(SELECT 1 FROM public.friend_messages WHERE sender_id=c.id AND created_at>now()-interval '1 second') THEN RAISE EXCEPTION 'Slow down a moment.'; END IF;
 INSERT INTO public.friend_messages(sender_id,recipient_id,body) VALUES(c.id,target,trim(p_payload->>'body'));
 UPDATE public.friend_messages SET read_at=now() WHERE sender_id=target AND recipient_id=c.id AND read_at IS NULL;
ELSIF p_action='friendseen' THEN
 UPDATE public.friend_messages SET read_at=now() WHERE sender_id=(p_payload->>'id')::uuid AND recipient_id=c.id AND read_at IS NULL;
ELSIF p_action='mailsend' THEN$b$);
  IF def = before THEN RAISE EXCEPTION 'chat branch anchor not found'; END IF;

  before := def;
  def := replace(def, $a$ch.name,ch.class,ch.gender,ch.level FROM public.friendships fr$a$, $b$ch.name,ch.class,ch.gender,ch.level,ch.id AS character_id,fr.created_at,(SELECT count(*) FROM public.friend_messages fm WHERE fm.sender_id=ch.id AND fm.recipient_id=c.id AND fm.read_at IS NULL)::integer AS unread FROM public.friendships fr$b$);
  IF def = before THEN RAISE EXCEPTION 'friends anchor not found'; END IF;

  before := def;
  def := replace(def, $a$ 'rankings',coalesce($a$, $b$ 'chats',coalesce((SELECT jsonb_agg(to_jsonb(x) ORDER BY x.created_at) FROM(SELECT m.id,m.body,m.created_at,m.sender_id=c.id AS mine,CASE WHEN m.sender_id=c.id THEN m.recipient_id ELSE m.sender_id END AS friend FROM public.friend_messages m WHERE c.id IN(m.sender_id,m.recipient_id) ORDER BY m.created_at DESC LIMIT 300)x),'[]'::jsonb),
 'rankings',coalesce($b$);
  IF def = before THEN RAISE EXCEPTION 'rankings anchor not found'; END IF;

  before := def;
  def := replace(def, $a$DELETE FROM public.friendships WHERE id=(p_payload->>'id')::uuid AND recipient_id=c.id AND status='pending';
ELSIF p_action='friendremove'$a$, $b$DELETE FROM public.friendships WHERE id=(p_payload->>'id')::uuid AND recipient_id=c.id AND status='pending';
 IF NOT FOUND THEN RAISE EXCEPTION 'That request is gone.'; END IF;
ELSIF p_action='friendremove'$b$);
  IF def = before THEN RAISE EXCEPTION 'decline anchor not found'; END IF;

  EXECUTE def;
END $mig$;