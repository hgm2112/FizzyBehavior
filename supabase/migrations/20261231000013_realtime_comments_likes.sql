-- Enable realtime broadcasts for comments/likes so squad feed can live update.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'pop_comments'
  ) then
    alter publication supabase_realtime add table public.pop_comments;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'pop_likes'
  ) then
    alter publication supabase_realtime add table public.pop_likes;
  end if;
end $$;
