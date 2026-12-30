-- Store sender_name on inbox_messages so actual sender name displays for all roles
ALTER TABLE public.inbox_messages
  ADD COLUMN IF NOT EXISTS sender_name text;

UPDATE public.inbox_messages m
SET sender_name = COALESCE(NULLIF(trim(u.name), ''), u.email)
FROM public.users u
WHERE m.sender_id = u.id
  AND (m.sender_name IS NULL OR trim(m.sender_name) = '');
