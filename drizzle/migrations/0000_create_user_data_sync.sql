CREATE TABLE public.user_data (
  user_id uuid NOT NULL DEFAULT auth.uid(),
  key text NOT NULL,
  value jsonb NOT NULL,
  updated_at bigint NOT NULL,
  PRIMARY KEY (user_id, key)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_data TO authenticated;
GRANT ALL ON public.user_data TO service_role;

ALTER TABLE public.user_data ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own data" ON public.user_data
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users insert own data" ON public.user_data
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own data" ON public.user_data
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own data" ON public.user_data
  FOR DELETE TO authenticated USING (auth.uid() = user_id);