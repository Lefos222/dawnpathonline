CREATE INDEX gift_redemptions_code_idx ON public.gift_redemptions(code);
ALTER POLICY gift_redemptions_owner ON public.gift_redemptions USING (account_id = (select auth.uid()));