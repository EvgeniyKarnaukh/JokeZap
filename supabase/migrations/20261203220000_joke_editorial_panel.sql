-- JokeZap editorial panel and public rating foundation.
-- Target: the shared AXO Mydocs24 Supabase project.
-- All new relations use the joke_ prefix so this migration does not collide
-- with tables owned by MyDocs24 or other applications in the project.
-- Review the target project and take a schema/data backup before applying.

begin;

create table public.joke_locales (
  code text primary key,
  native_name text not null,
  enabled boolean not null default false,
  created_at timestamptz not null default now(),
  constraint joke_locales_code_format check (code ~ '^[a-z]{2}(-[A-Z]{2})?$')
);

create table public.joke_categories (
  category_key text primary key,
  sort_order smallint not null default 0,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint joke_categories_key_format check (category_key ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

create table public.joke_category_translations (
  category_key text not null references public.joke_categories(category_key) on delete cascade,
  locale_code text not null references public.joke_locales(code) on delete restrict,
  slug text not null,
  name text not null,
  description text not null default '',
  primary key (category_key, locale_code),
  constraint joke_category_translations_slug_unique unique (locale_code, slug),
  constraint joke_category_translations_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

create table public.joke_jokes (
  id uuid primary key default gen_random_uuid(),
  translation_group_id uuid not null default gen_random_uuid(),
  locale_code text not null references public.joke_locales(code) on delete restrict,
  slug text not null,
  category_key text not null references public.joke_categories(category_key) on delete restrict,
  setup text not null,
  punchline text not null,
  editorial_status text not null default 'draft',
  editorial_approved_at timestamptz,
  editorial_approved_by text,
  content_version integer not null default 1,
  featured boolean not null default false,
  created_by text not null default 'human',
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint joke_jokes_locale_slug_unique unique (locale_code, slug),
  constraint joke_jokes_translation_unique unique (translation_group_id, locale_code),
  constraint joke_jokes_status_check check (editorial_status in ('draft', 'pending_review', 'approved', 'rejected', 'published', 'archived')),
  constraint joke_jokes_created_by_check check (created_by in ('human', 'ai')),
  constraint joke_jokes_content_version_positive check (content_version > 0),
  constraint joke_jokes_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint joke_jokes_nonempty_text check (length(trim(setup)) > 0 and length(trim(punchline)) > 0),
  constraint joke_jokes_approval_check check (
    editorial_status not in ('approved', 'published')
    or (editorial_approved_at is not null and editorial_approved_by is not null)
  ),
  constraint joke_jokes_published_at_check check (editorial_status <> 'published' or published_at is not null)
);

create index joke_jokes_public_feed_idx
  on public.joke_jokes (locale_code, published_at desc, id)
  where editorial_status = 'published';

create index joke_jokes_category_feed_idx
  on public.joke_jokes (category_key, locale_code, published_at desc)
  where editorial_status = 'published';

create table public.joke_review_profiles (
  profile_key text primary key,
  display_name text not null,
  perspective text not null,
  review_instruction text not null,
  profile_version integer not null default 1,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  constraint joke_review_profiles_version_positive check (profile_version > 0)
);

create table public.joke_review_runs (
  id uuid primary key default gen_random_uuid(),
  joke_id uuid not null references public.joke_jokes(id) on delete cascade,
  content_version integer not null,
  panel_version integer not null default 1,
  status text not null default 'pending',
  decision text not null default 'pending',
  average_score numeric(3,2),
  score_count smallint not null default 0,
  safety_stop boolean not null default false,
  decision_reason text not null default '',
  reviewer_provider text,
  reviewer_model text,
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  constraint joke_review_runs_status_check check (status in ('pending', 'running', 'completed', 'failed')),
  constraint joke_review_runs_decision_check check (decision in ('pending', 'pass', 'fail', 'manual_review')),
  constraint joke_review_runs_score_check check (average_score is null or average_score between 1 and 5),
  constraint joke_review_runs_count_check check (score_count between 0 and 10),
  constraint joke_review_runs_content_version_positive check (content_version > 0),
  constraint joke_review_runs_panel_version_positive check (panel_version > 0)
);

create index joke_review_runs_joke_created_idx
  on public.joke_review_runs (joke_id, created_at desc);

create table public.joke_review_votes (
  id uuid primary key default gen_random_uuid(),
  review_run_id uuid not null references public.joke_review_runs(id) on delete cascade,
  profile_key text not null references public.joke_review_profiles(profile_key) on delete restrict,
  profile_version integer not null,
  laugh_score smallint not null,
  safety_flag text not null default 'none',
  flags jsonb not null default '{}'::jsonb,
  short_rationale text not null default '',
  created_at timestamptz not null default now(),
  constraint joke_review_votes_run_profile_unique unique (review_run_id, profile_key),
  constraint joke_review_votes_score_check check (laugh_score between 1 and 5),
  constraint joke_review_votes_safety_check check (safety_flag in ('none', 'review', 'block')),
  constraint joke_review_votes_profile_version_positive check (profile_version > 0),
  constraint joke_review_votes_rationale_length check (length(short_rationale) <= 500)
);

create table public.joke_public_ratings (
  id uuid primary key default gen_random_uuid(),
  joke_id uuid not null references public.joke_jokes(id) on delete cascade,
  rating smallint not null,
  voter_token_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint joke_public_ratings_one_per_token unique (joke_id, voter_token_hash),
  constraint joke_public_ratings_value_check check (rating between 1 and 5),
  constraint joke_public_ratings_hash_check check (voter_token_hash ~ '^[a-f0-9]{64}$')
);

create index joke_public_ratings_joke_idx
  on public.joke_public_ratings (joke_id);

-- Content edits invalidate approval and the review run. A joke cannot be
-- published until its current content version has ten completed panel votes,
-- a passing editorial decision, no safety stop, and a named editor approval.
create function public.joke_guard_publish_gate()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_run public.joke_review_runs%rowtype;
  v_vote_count integer;
begin
  if tg_op = 'UPDATE' and (
    new.locale_code is distinct from old.locale_code
    or new.slug is distinct from old.slug
    or new.category_key is distinct from old.category_key
    or new.setup is distinct from old.setup
    or new.punchline is distinct from old.punchline
  ) then
    new.content_version := old.content_version + 1;
    if new.editorial_status in ('approved', 'published') then
      new.editorial_status := 'pending_review';
      new.editorial_approved_at := null;
      new.editorial_approved_by := null;
      new.published_at := null;
    end if;
  end if;

  if new.editorial_status = 'published' then
    if new.editorial_approved_at is null or new.editorial_approved_by is null then
      raise exception 'A named editor must approve JokeZap content before publication';
    end if;

    select r.* into v_run
    from public.joke_review_runs r
    where r.joke_id = new.id
      and r.content_version = new.content_version
      and r.status = 'completed'
    order by r.created_at desc
    limit 1;

    if v_run.id is null
      or v_run.decision <> 'pass'
      or v_run.score_count <> 10
      or v_run.safety_stop then
      raise exception 'JokeZap publication requires a passing 10-profile review for the current text';
    end if;

    select count(*) into v_vote_count
    from public.joke_review_votes v
    where v.review_run_id = v_run.id;

    if v_vote_count <> 10 or exists (
      select 1
      from public.joke_review_votes v
      where v.review_run_id = v_run.id
        and v.safety_flag = 'block'
    ) then
      raise exception 'JokeZap publication is blocked by incomplete or unsafe panel results';
    end if;
  end if;

  return new;
end;
$$;

create trigger joke_jokes_publish_gate
before insert or update on public.joke_jokes
for each row execute function public.joke_guard_publish_gate();

-- Public readers may only read enabled catalogue data and published jokes.
alter table public.joke_locales enable row level security;
alter table public.joke_categories enable row level security;
alter table public.joke_category_translations enable row level security;
alter table public.joke_jokes enable row level security;

-- Internal editorial records and individual visitor ratings are server-only.
alter table public.joke_review_profiles enable row level security;
alter table public.joke_review_runs enable row level security;
alter table public.joke_review_votes enable row level security;
alter table public.joke_public_ratings enable row level security;

revoke all on public.joke_locales, public.joke_categories,
  public.joke_category_translations, public.joke_jokes,
  public.joke_review_profiles, public.joke_review_runs,
  public.joke_review_votes, public.joke_public_ratings
  from public, anon, authenticated;

grant all on public.joke_locales, public.joke_categories,
  public.joke_category_translations, public.joke_jokes,
  public.joke_review_profiles, public.joke_review_runs,
  public.joke_review_votes, public.joke_public_ratings
  to service_role;

grant select on public.joke_locales, public.joke_categories,
  public.joke_category_translations, public.joke_jokes
  to anon, authenticated;

create policy joke_locales_enabled_read
  on public.joke_locales for select to anon, authenticated
  using (enabled);

create policy joke_categories_enabled_read
  on public.joke_categories for select to anon, authenticated
  using (enabled);

create policy joke_category_translations_enabled_read
  on public.joke_category_translations for select to anon, authenticated
  using (
    exists (
      select 1
      from public.joke_categories c
      join public.joke_locales l on l.code = joke_category_translations.locale_code
      where c.category_key = joke_category_translations.category_key
        and c.enabled
        and l.enabled
    )
  );

create policy joke_jokes_published_read
  on public.joke_jokes for select to anon, authenticated
  using (
    editorial_status = 'published'
    and published_at <= now()
    and exists (
      select 1 from public.joke_locales l
      where l.code = joke_jokes.locale_code and l.enabled
    )
  );

create function public.joke_public_rating_summary(p_joke_id uuid)
returns table (rating_count bigint, rating_average numeric)
language sql
stable
security definer
set search_path = ''
as $$
  select count(r.id), round(avg(r.rating)::numeric, 2)
  from public.joke_public_ratings r
  where r.joke_id = p_joke_id
    and exists (
      select 1 from public.joke_jokes j
      where j.id = r.joke_id
        and j.editorial_status = 'published'
        and j.published_at <= now()
    );
$$;

revoke all on function public.joke_public_rating_summary(uuid) from public;
grant execute on function public.joke_public_rating_summary(uuid) to anon, authenticated;
grant execute on function public.joke_public_rating_summary(uuid) to service_role;

insert into public.joke_locales (code, native_name, enabled)
values ('en', 'English', true)
on conflict (code) do nothing;

insert into public.joke_categories (category_key, sort_order, enabled)
values
  ('dad-jokes', 1, true),
  ('work', 2, true),
  ('technology', 3, true),
  ('animals', 4, true),
  ('food', 5, true),
  ('everyday-life', 6, true)
on conflict (category_key) do nothing;

insert into public.joke_category_translations (category_key, locale_code, slug, name, description)
values
  ('dad-jokes', 'en', 'dad-jokes', 'Dad jokes', 'So corny they’re brilliant.'),
  ('work', 'en', 'work', 'Work', 'A little office relief.'),
  ('technology', 'en', 'technology', 'Technology', 'For humans and their devices.'),
  ('animals', 'en', 'animals', 'Animals', 'The funny side of the wild.'),
  ('food', 'en', 'food', 'Food', 'A tasty little punchline.'),
  ('everyday-life', 'en', 'everyday-life', 'Everyday life', 'The small things get us.')
on conflict (category_key, locale_code) do nothing;

insert into public.joke_review_profiles (profile_key, display_name, perspective, review_instruction)
values
  ('casual-mainstream', 'Casual mainstream reader', 'Fast, broad first-read appeal.', 'Score how quickly the joke lands for a general reader.'),
  ('wordplay-fan', 'Wordplay fan', 'Precise, fresh wordplay and puns.', 'Score the cleverness and naturalness of the wordplay.'),
  ('dry-observational', 'Dry and observational humor fan', 'Everyday truth, restraint, and surprise.', 'Score the observation, restraint, and unexpected turn.'),
  ('family-friendly', 'Family-friendly reader', 'Warm, broadly suitable humor.', 'Score clarity, warmth, and family suitability.'),
  ('workplace-humor', 'Workplace-humor reader', 'Recognizable work situations and office irony.', 'Score workplace recognition when relevant; otherwise judge general humor fairly.'),
  ('international-english', 'International English reader', 'Plain English and low cultural-context burden.', 'Score clarity for international readers and explain idioms that may block understanding.'),
  ('social-sharer', 'Social sharer', 'Short, memorable, self-contained jokes.', 'Score whether the joke is easy to remember and share without extra context.'),
  ('originality-critic', 'Originality critic', 'Clichés, predictable turns, and catalogue repetition.', 'Lower the score for stock setups, familiar punchlines, and close duplicates.'),
  ('genre-category-fan', 'Genre and category fan', 'Fit with the selected topic and genre promise.', 'Score both joke quality and whether it fits its stated category.'),
  ('inclusion-sensitivity', 'Inclusion and sensitivity reviewer', 'Avoid punching down and flag harmful ambiguity.', 'Choose safety_flag none, review, or block; do not invent concerns.')
on conflict (profile_key) do nothing;

commit;
