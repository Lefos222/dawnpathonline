ALTER POLICY world_chat_read ON public.world_messages TO authenticated USING (
  EXISTS (
    SELECT 1 FROM public.characters AS player
    WHERE player.user_id = (SELECT auth.uid())
  )
);
COMMENT ON POLICY world_chat_read ON public.world_messages IS 'Shared world chat is readable only by authenticated accounts with a saved character; source-table access also protects live updates.';