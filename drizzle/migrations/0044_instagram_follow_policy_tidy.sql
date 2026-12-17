DROP POLICY "Players read their own Instagram request" ON public.instagram_claims;
DROP POLICY "Owners read every Instagram request" ON public.instagram_claims;
CREATE POLICY "Players read their own request, owners read all" ON public.instagram_claims FOR SELECT TO authenticated
  USING (account_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'admin'::public.app_role)));
DROP POLICY "Users read their own roles" ON public.user_roles;
CREATE POLICY "Users read their own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = (select auth.uid()));