DROP POLICY pet_companions_owner_read ON public.pet_companions;
CREATE POLICY pet_companions_owner_read ON public.pet_companions FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.characters c WHERE c.id=character_id AND (c.user_id=(select auth.uid()) OR c.owner_id=(select auth.uid()))));