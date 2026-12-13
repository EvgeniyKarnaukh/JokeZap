-- JokeZap reader filters. Safe to rerun. No AXO/MyDocs24 objects are changed.
-- Run after the existing JokeZap queue and modules migrations.
begin;
create or replace function public.joke_word_count(value text)
returns integer language sql immutable parallel safe set search_path=public as $$
 select case when btrim(value)='' then 0 else cardinality(regexp_split_to_array(btrim(value),E'\\s+')) end;
$$;
alter table public.joke_entries add column if not exists word_count integer
 generated always as (public.joke_word_count(setup || ' ' || punchline)) stored;
alter table public.joke_entries add column if not exists length_kind text
 generated always as (case when public.joke_word_count(setup || ' ' || punchline)<=20 then 'quick' when public.joke_word_count(setup || ' ' || punchline)<=60 then 'short' else 'story' end) stored;
alter table public.joke_entries add column if not exists tone text not null default 'general'
 check(tone in ('general','family','office','dark'));
create index if not exists joke_entries_reader_filter_idx on public.joke_entries(locale,length_kind,tone,published_at desc,id) where status='published';
-- Existing SELECT-only RLS remains active. All writes still require the server role.
revoke all on function public.joke_word_count(text) from public;
grant execute on function public.joke_word_count(text) to service_role;
update public.joke_site_settings set schema_version=greatest(schema_version,3) where id=true;

-- Remove only the reported 4/5 test vote, and only if it is the sole current vote.
-- Lock uses the same entry row as joke_cast_vote, so a concurrent real vote is safe.
do $$
declare e public.joke_entries; n bigint; total bigint;
begin
 select * into e from public.joke_entries where locale='en' and slug='marketplace-sofa-heartbreak' for update;
 if found then
  select count(*),coalesce(sum(score),0) into n,total from public.joke_votes where entry_id=e.id and revision=e.revision;
  if e.vote_count=1 and e.rating_sum=4 and n=1 and total=4 then
   delete from public.joke_votes where entry_id=e.id and revision=e.revision and score=4;
   update public.joke_entries set vote_count=0,rating_sum=0 where id=e.id;
   raise notice 'JokeZap: sole 4/5 test vote removed.';
  elsif e.vote_count=0 and n=0 then
   raise notice 'JokeZap: no current test vote to remove.';
  else
   raise notice 'JokeZap: votes left unchanged; the reported test vote cannot be identified safely.';
  end if;
 end if;
end $$;
notify pgrst,'reload schema';
commit;
