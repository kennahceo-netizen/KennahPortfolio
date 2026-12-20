-- Run once in Supabase SQL Editor for an existing portfolio database.
-- Adds the content types used by the Write-ups and Gallery sections.
alter table public.content drop constraint if exists content_type_check;
alter table public.content
  add constraint content_type_check
  check (type in (
    'profile', 'education', 'project', 'certification', 'experience',
    'skill', 'activity', 'writeup', 'gallery', 'gallery-category'
  ));

-- The article body stores formatted rich-text HTML. This index helps article/category lookups.
create index if not exists idx_content_writeups_gallery
  on public.content(type, status, published_at desc, created_at desc);
