-- Pin the function search_path to prevent schema-shadowing attacks.
ALTER FUNCTION public.is_admin() SET search_path = '';
