-- JokeZap modules v2. Apply after 202612070001_queue.sql. No AXO/MyDocs24 objects are changed.
begin;
create table if not exists public.joke_site_settings (
 id boolean primary key default true check(id),
 schema_version int not null default 2,
 review_min_votes int not null default 10 check(review_min_votes between 1 and 10000),
 review_below numeric not null default 2.5 check(review_below between 1 and 5),
 review_age_hours int not null default 48 check(review_age_hours between 0 and 8760),
 delivery_paused boolean not null default true,
 auto_digest boolean not null default false
);
insert into public.joke_site_settings(id) values(true) on conflict do nothing;
create table if not exists public.joke_categories(
 locale text not null default 'en',slug text not null,name text not null check(length(name) between 1 and 80),description text not null default '' check(length(description)<=500),mark text not null default '',primary key(locale,slug)
);
insert into public.joke_categories(locale,slug,name,description,mark) values
 ('en','dad-jokes','Dad jokes','So corny they’re brilliant.','D'),('en','work','Work','A little office relief.','W'),
 ('en','technology','Technology','For humans and their devices.','T'),('en','animals','Animals','The funny side of the wild.','A'),
 ('en','food','Food','A tasty little punchline.','F'),('en','everyday-life','Everyday life','The small things get us.','E') on conflict do nothing;
create table if not exists public.joke_profiles (
 id uuid primary key,
 handle text not null unique check(handle ~ '^[a-z0-9][a-z0-9-]{2,39}$'),
 display_name text not null check(length(btrim(display_name)) between 1 and 60),
 avatar text not null default '🙂' check(avatar in ('🙂','😎','🦊','🐼','🐸','🦉','🐱','🐶')),
 created_at timestamptz not null default now()
);
alter table public.joke_entries add column if not exists author_id uuid references public.joke_profiles(id) on delete set null;
alter table public.joke_entries add column if not exists revision int not null default 1;
alter table public.joke_entries add column if not exists share_count bigint not null default 0;
alter table public.joke_entries add column if not exists popularity_score numeric generated always as ((rating_sum::numeric + 35) / (vote_count + 10)) stored;
create index if not exists joke_entries_popularity_idx on public.joke_entries(popularity_score desc,published_at desc,id) where status='published';
create table if not exists public.joke_votes (
 entry_id uuid not null references public.joke_entries(id) on delete cascade,
 revision int not null,
 voter_key text not null check(length(voter_key)=64),
 score int not null check(score between 1 and 5),
 created_at timestamptz not null default now(),
 primary key(entry_id,revision,voter_key)
);
create table if not exists public.joke_rate_limits (
 key text primary key,
 window_start timestamptz not null,
 count int not null
);
create table if not exists public.joke_shares (
 entry_id uuid not null references public.joke_entries(id) on delete cascade,
 visitor_key text not null,
 day date not null default current_date,
 primary key(entry_id,visitor_key,day)
);
create table if not exists public.joke_revisions (
 id bigint generated always as identity primary key,
 entry_id uuid not null references public.joke_entries(id) on delete cascade,
 revision int not null,
 setup text not null,
 punchline text not null,
 rating_sum bigint not null,
 vote_count bigint not null,
 edited_at timestamptz not null default now(),
 unique(entry_id,revision)
);
create table if not exists public.joke_submissions (
 id uuid primary key default gen_random_uuid(),
 author_id uuid not null references public.joke_profiles(id) on delete cascade,
 setup text not null check(length(btrim(setup)) between 8 and 2000),
 punchline text not null default '' check(length(punchline)<=4000),
 category text not null,
 keywords text[] not null default '{}',
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 entry_id uuid references public.joke_entries(id) on delete set null,
 created_at timestamptz not null default now(),
 reviewed_at timestamptz,
 fingerprint text generated always as (md5(lower(btrim(setup)) || '|' || lower(btrim(punchline)))) stored,
 unique(fingerprint)
);
create index if not exists joke_submissions_pending_idx on public.joke_submissions(created_at) where status='pending';
create table if not exists public.joke_preferences (
 profile_id uuid primary key references public.joke_profiles(id) on delete cascade,
 categories text[] not null default '{}'
);
create table if not exists public.joke_collections (
 id uuid primary key default gen_random_uuid(),
 slug text not null check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 locale text not null default 'en',
 title text not null check(length(title) between 2 and 100),
 description text not null default '' check(length(description)<=1500),
 status text not null default 'draft' check(status in ('draft','published')),
 created_at timestamptz not null default now(),
 unique(locale,slug)
);
create table if not exists public.joke_collection_items (
 collection_id uuid not null references public.joke_collections(id) on delete cascade,
 entry_id uuid not null references public.joke_entries(id) on delete cascade,
 primary key(collection_id,entry_id)
);
create table if not exists public.joke_pageviews (
 id uuid primary key,
 visitor_key text not null,
 session_key text not null,
 path text not null check(length(path)<=200),
 source text not null default 'direct' check(length(source)<=100),
 medium text not null default '' check(length(medium)<=100),
 campaign text not null default '' check(length(campaign)<=100),
 content text not null default '' check(length(content)<=100),
 term text not null default '' check(length(term)<=100),
 created_at timestamptz not null default now()
);
create index if not exists joke_pageviews_date_idx on public.joke_pageviews(created_at desc);
create table if not exists public.joke_subscribers (
 id uuid primary key default gen_random_uuid(),
 email text not null unique check(length(email)<=254 and email=lower(btrim(email))),
 status text not null default 'pending' check(status in ('pending','active','unsubscribed')),
 frequency text not null default 'weekly' check(frequency in ('daily','weekly')),
 categories text[] not null default '{}',
 token_version int not null default 1,
 created_at timestamptz not null default now(),
 confirmed_at timestamptz,
 last_requested_at timestamptz not null default now()
);
create table if not exists public.joke_campaigns (
 id uuid primary key default gen_random_uuid(),
 subject text not null check(length(subject) between 1 and 150),
 entry_ids uuid[] not null check(cardinality(entry_ids) between 1 and 20),
 status text not null default 'draft' check(status in ('draft','scheduled','sending','complete','cancelled')),
 scheduled_at timestamptz not null default now(),
 digest_day date unique,
 created_at timestamptz not null default now()
);
create table if not exists public.joke_deliveries (
 id uuid primary key default gen_random_uuid(),
 campaign_id uuid not null references public.joke_campaigns(id) on delete cascade,
 subscriber_id uuid not null references public.joke_subscribers(id) on delete cascade,
 status text not null default 'pending' check(status in ('pending','sending','sent','delivered','failed','bounced','complained','skipped')),
 attempts int not null default 0,
 locked_until timestamptz,
 claim_token uuid,
 provider_id text unique,
 payload jsonb,
 error text,
 created_at timestamptz not null default now(),
 sent_at timestamptz,
 unique(campaign_id,subscriber_id)
);

-- All mutations go through authorized server code. Public data is deliberately small.
do $$ declare t text; begin
 foreach t in array array['joke_categories','joke_site_settings','joke_profiles','joke_votes','joke_rate_limits','joke_shares','joke_revisions','joke_submissions','joke_preferences','joke_collections','joke_collection_items','joke_pageviews','joke_subscribers','joke_campaigns','joke_deliveries'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from anon, authenticated',t);
  execute format('grant all on public.%I to service_role',t);
 end loop;
end $$;
grant usage,select on sequence public.joke_revisions_id_seq to service_role;
grant select on public.joke_categories,public.joke_profiles,public.joke_collections,public.joke_collection_items to anon,authenticated;
drop policy if exists joke_categories_public on public.joke_categories;
create policy joke_categories_public on public.joke_categories for select to anon,authenticated using(true);
drop policy if exists joke_profiles_public on public.joke_profiles;
create policy joke_profiles_public on public.joke_profiles for select to anon,authenticated using(true);
drop policy if exists joke_collections_public on public.joke_collections;
create policy joke_collections_public on public.joke_collections for select to anon,authenticated using(status='published');
drop policy if exists joke_collection_items_public on public.joke_collection_items;
create policy joke_collection_items_public on public.joke_collection_items for select to anon,authenticated using(
 exists(select 1 from public.joke_collections c where c.id=collection_id and c.status='published') and
 exists(select 1 from public.joke_entries e where e.id=entry_id and e.status='published' and e.published_at<=now())
);

create or replace function public.joke_check_rate(p_key text,p_limit int,p_seconds int)
returns boolean language plpgsql security invoker set search_path=public as $$
declare n int; begin
 if p_limit<1 or p_seconds<1 or length(p_key)>200 then return false; end if;
 insert into joke_rate_limits(key,window_start,count) values(p_key,now(),1)
 on conflict(key) do update set
 count=case when joke_rate_limits.window_start<=now()-make_interval(secs=>p_seconds) then 1 else joke_rate_limits.count+1 end,
 window_start=case when joke_rate_limits.window_start<=now()-make_interval(secs=>p_seconds) then now() else joke_rate_limits.window_start end
 returning count into n;
 return n<=p_limit;
end $$;
create or replace function public.joke_cast_vote(p_entry uuid,p_voter text,p_score int,p_revision int)
returns jsonb language plpgsql security invoker set search_path=public as $$
declare e joke_entries; n bigint; total bigint; previous_score int; begin
 if p_score<1 or p_score>5 or length(p_voter)<>64 then raise exception 'Invalid vote'; end if;
 select * into e from joke_entries where id=p_entry and status='published' and published_at<=now() for update;
 if not found or e.revision<>p_revision then raise exception 'Joke unavailable or revised'; end if;
 select score into previous_score from joke_votes where entry_id=p_entry and revision=e.revision and voter_key=p_voter;
 insert into joke_votes(entry_id,revision,voter_key,score) values(p_entry,e.revision,p_voter,p_score)
 on conflict(entry_id,revision,voter_key) do update set score=excluded.score;
 n:=e.vote_count+case when previous_score is null then 1 else 0 end;
 total:=e.rating_sum-coalesce(previous_score,0)+p_score;
 update joke_entries set vote_count=n,rating_sum=total where id=p_entry returning * into e;
 return jsonb_build_object('rating',e.rating,'vote_count',e.vote_count,'score',p_score,'revision',e.revision);
end $$;
create or replace function public.joke_record_share(p_entry uuid,p_visitor text)
returns void language plpgsql security invoker set search_path=public as $$
begin
 if length(p_visitor)<>64 then raise exception 'Invalid visitor'; end if;
 perform 1 from joke_entries where id=p_entry and status='published' and published_at<=now() for update;
 if not found then return; end if;
 insert into joke_shares(entry_id,visitor_key) values(p_entry,p_visitor) on conflict do nothing;
 if found then update joke_entries set share_count=share_count+1 where id=p_entry; end if;
end $$;
create or replace function public.joke_edit_entry(p_id uuid,p_setup text,p_punchline text,p_category text,p_keywords text[],p_status text)
returns void language plpgsql security invoker set search_path=public as $$
declare e joke_entries; changed boolean; begin
 if p_status not in ('queued','published','archived','deleted') then raise exception 'Invalid status'; end if;
 perform pg_advisory_xact_lock(740712);
 select * into e from joke_entries where id=p_id for update;
 if not found then raise exception 'Missing joke'; end if;
 changed := e.setup is distinct from p_setup or e.punchline is distinct from p_punchline;
 if changed then
  insert into joke_revisions(entry_id,revision,setup,punchline,rating_sum,vote_count)
  values(e.id,e.revision,e.setup,e.punchline,e.rating_sum,e.vote_count) on conflict do nothing;
 end if;
 update joke_entries set setup=p_setup,punchline=p_punchline,category=p_category,keywords=p_keywords,status=p_status,
 revision=case when changed then e.revision+1 else e.revision end,
 rating_sum=case when changed then 0 else e.rating_sum end,
 vote_count=case when changed then 0 else e.vote_count end,
 published_at=case when p_status='published' and changed then now() when p_status='published' then coalesce(e.published_at,now()) else e.published_at end
 where id=p_id;
end $$;
create or replace function public.joke_submit(p_author uuid,p_setup text,p_punchline text,p_category text,p_keywords text[])
returns uuid language plpgsql security invoker set search_path=public as $$
declare n int; result uuid; begin
 perform 1 from joke_profiles where id=p_author for update;if not found then raise exception 'Missing profile';end if;
 select count(*) into n from joke_submissions where author_id=p_author and created_at>now()-interval '1 day';
 if n>=3 then raise exception 'Submission limit';end if;
 insert into joke_submissions(author_id,setup,punchline,category,keywords) values(p_author,p_setup,p_punchline,p_category,p_keywords) returning id into result;
 return result;
end $$;
create or replace function public.joke_review_submission(p_id uuid,p_accept boolean)
returns uuid language plpgsql security invoker set search_path=public as $$
declare s joke_submissions; e uuid; begin
 select * into s from joke_submissions where id=p_id for update;
 if not found then raise exception 'Missing submission'; end if;
 if s.status<>'pending' then return s.entry_id; end if;
 if p_accept then
  insert into joke_entries(slug,setup,punchline,category,keywords,author_id)
  values('reader-'||s.id::text,s.setup,s.punchline,s.category,s.keywords,s.author_id) returning id into e;
 end if;
 update joke_submissions set status=case when p_accept then 'approved' else 'rejected' end,reviewed_at=now(),entry_id=e where id=p_id;
 return e;
end $$;
create or replace function public.joke_replace_collection(p_id uuid,p_entries uuid[])
returns void language plpgsql security invoker set search_path=public as $$
begin
 perform 1 from joke_collections where id=p_id for update;
 if not found or cardinality(p_entries)>1000 then raise exception 'Invalid collection'; end if;
 delete from joke_collection_items where collection_id=p_id;
 insert into joke_collection_items(collection_id,entry_id) select p_id,e.id from joke_entries e where e.id=any(p_entries) on conflict do nothing;
end $$;
create or replace function public.joke_dashboard(p_days int default 30)
returns jsonb language sql security invoker set search_path=public as $$
 select jsonb_build_object(
 'pageviews',(select count(*) from joke_pageviews where created_at>=now()-make_interval(days=>least(greatest(p_days,1),90))),
 'visitors',(select count(distinct visitor_key) from joke_pageviews where created_at>=now()-make_interval(days=>least(greatest(p_days,1),90))),
 'sessions',(select count(distinct session_key) from joke_pageviews where created_at>=now()-make_interval(days=>least(greatest(p_days,1),90))),
 'published',(select count(*) from joke_entries where status='published'),
 'queued',(select count(*) from joke_entries where status='queued'),
 'subscribers',(select count(*) from joke_subscribers where status='active'),
 'campaigns',(select count(*) from joke_campaigns),
 'deliveries',(select jsonb_object_agg(status,n) from (select status,count(*) n from joke_deliveries group by status) x),
 'sources',(select coalesce(jsonb_agg(x),'[]'::jsonb) from (select source,medium,count(*) visits from joke_pageviews where created_at>=now()-make_interval(days=>least(greatest(p_days,1),90)) group by source,medium order by count(*) desc limit 20) x),
 'campaign_sources',(select coalesce(jsonb_agg(x),'[]'::jsonb) from (select campaign,count(*) visits from joke_pageviews where campaign<>'' and created_at>=now()-make_interval(days=>least(greatest(p_days,1),90)) group by campaign order by count(*) desc limit 20) x),
 'pages',(select coalesce(jsonb_agg(x),'[]'::jsonb) from (select path,count(*) visits from joke_pageviews where created_at>=now()-make_interval(days=>least(greatest(p_days,1),90)) group by path order by count(*) desc limit 20) x)
 );
$$;
create or replace function public.joke_prepare_deliveries()
returns int language plpgsql security invoker set search_path=public as $$
declare n int; ids uuid[]; begin
 perform pg_advisory_xact_lock(740713);
 if (select delivery_paused from joke_site_settings where id) then return 0; end if;
 if (select auto_digest from joke_site_settings where id) then
  select array_agg(id) into ids from (select id from joke_entries where status='published' and published_at<=now() and published_at>now()-interval '7 days' order by published_at desc limit 5) x;
  if cardinality(ids)>0 then
   insert into joke_campaigns(subject,entry_ids,status,digest_day)
   values('Your daily laugh from JokeZap',ids,'scheduled',current_date) on conflict(digest_day) do nothing;
  end if;
 end if;
 insert into joke_deliveries(campaign_id,subscriber_id)
 select c.id,s.id from joke_campaigns c cross join joke_subscribers s
 where c.status='scheduled' and c.scheduled_at<=now() and s.status='active'
 and (c.digest_day is null or s.frequency='daily' or extract(isodow from c.digest_day)=1)
 on conflict(campaign_id,subscriber_id) do nothing;
 get diagnostics n=row_count;
 update joke_campaigns set status='sending' where status='scheduled' and scheduled_at<=now();
 return n;
end $$;
create or replace function public.joke_claim_deliveries(p_limit int default 20)
returns setof joke_deliveries language plpgsql security invoker set search_path=public as $$
begin
 if (select delivery_paused from joke_site_settings where id) then return; end if;
 return query with chosen as (
  select d.id from joke_deliveries d join joke_subscribers s on s.id=d.subscriber_id join joke_campaigns c on c.id=d.campaign_id
  where s.status='active' and c.status='sending' and c.scheduled_at<=now() and d.attempts<5 and (d.attempts=0 or d.created_at>now()-interval '23 hours')
  and (d.status in ('pending','failed') or (d.status='sending' and d.locked_until<now()))
  and (d.locked_until is null or d.locked_until<now())
  order by d.created_at limit least(greatest(p_limit,1),50) for update of d skip locked
 ) update joke_deliveries d set status='sending',attempts=d.attempts+1,locked_until=now()+interval '10 minutes',claim_token=gen_random_uuid()
 where d.id in(select id from chosen) returning d.*;
end $$;
create or replace function public.joke_cleanup()
returns void language plpgsql security invoker set search_path=public as $$
begin
 delete from joke_pageviews where created_at<now()-interval '90 days';
 delete from joke_rate_limits where window_start<now()-interval '2 days';
 delete from joke_shares where day<current_date-2;
 delete from joke_webhook_events where created_at<now()-interval '30 days';
 delete from joke_subscribers where status='pending' and created_at<now()-interval '30 days';
end $$;

create table if not exists public.joke_webhook_events(id text primary key, provider_id text not null, event_type text not null, applied boolean not null default false, created_at timestamptz not null default now());
alter table public.joke_webhook_events enable row level security;
revoke all on public.joke_webhook_events from anon,authenticated;
grant all on public.joke_webhook_events to service_role;
create or replace function public.joke_request_subscription(p_email text,p_frequency text,p_categories text[])
returns jsonb language plpgsql security invoker set search_path=public as $$
declare s joke_subscribers; begin
 if p_email<>lower(btrim(p_email)) or length(p_email)>254 or p_frequency not in ('daily','weekly') then raise exception 'Invalid subscription'; end if;
 insert into joke_subscribers(email,last_requested_at) values(p_email,'epoch') on conflict(email) do nothing;
 select * into s from joke_subscribers where email=p_email for update;
 if s.status='active' or s.last_requested_at>now()-interval '60 seconds' then return jsonb_build_object('send',false); end if;
 update joke_subscribers set status='pending',frequency=p_frequency,categories=p_categories,last_requested_at=now(),
 token_version=case when s.status='unsubscribed' then s.token_version+1 else s.token_version end where id=s.id returning * into s;
 return to_jsonb(s)||jsonb_build_object('send',true);
end $$;
create or replace function public.joke_subscription_action(p_id uuid,p_version int,p_action text,p_frequency text default 'weekly',p_categories text[] default '{}')
returns boolean language plpgsql security invoker set search_path=public as $$
declare s joke_subscribers; begin
 select * into s from joke_subscribers where id=p_id for update;
 if not found then return false; end if;
 if p_action='unsubscribe' and s.status='unsubscribed' then return true; end if;
 if s.token_version<>p_version then return false; end if;
 if p_action='confirm' and s.status='pending' then update joke_subscribers set status='active',confirmed_at=now() where id=p_id;return true;
 elsif p_action='confirm' and s.status='active' then return true;
 elsif p_action='unsubscribe' then update joke_subscribers set status='unsubscribed',token_version=token_version+1 where id=p_id;update joke_deliveries set status='skipped' where subscriber_id=p_id and status in ('pending','failed');return true;
 elsif p_action='manage' and s.status='active' and p_frequency in ('daily','weekly') then update joke_subscribers set frequency=p_frequency,categories=p_categories where id=p_id;return true;
 end if;
 return false;
end $$;
create or replace function public.joke_delivery_event(p_event text,p_provider text,p_type text)
returns void language plpgsql security invoker set search_path=public as $$
declare d joke_deliveries; e joke_webhook_events; begin
 insert into joke_webhook_events(id,provider_id,event_type) values(p_event,p_provider,p_type) on conflict do nothing;
 select * into e from joke_webhook_events where id=p_event for update;if e.applied then return;end if;
 select * into d from joke_deliveries where provider_id=e.provider_id for update;if not found then return;end if;
 p_type:=e.event_type;
 if p_type='email.delivered' and d.status not in ('bounced','complained') then update joke_deliveries set status='delivered' where id=d.id;
 elsif p_type in ('email.bounced','email.complained') then
  update joke_deliveries set status=case when p_type='email.complained' or d.status='complained' then 'complained' else 'bounced' end where id=d.id;
  update joke_subscribers set status='unsubscribed',token_version=token_version+1 where id=d.subscriber_id and status<>'unsubscribed';
 end if;
 update joke_webhook_events set applied=true where id=p_event;
end $$;
create or replace function public.joke_finish_campaigns()
returns void language sql security invoker set search_path=public as $$
 update joke_campaigns c set status='complete' where c.status='sending' and not exists(select 1 from joke_deliveries d where d.campaign_id=c.id and (d.status in ('pending','sending') or (d.status='failed' and d.attempts<5 and d.created_at>now()-interval '23 hours')));
$$;
-- New functions are exclusively server-callable, including the maintenance functions.
do $$ declare r record; begin
 for r in select p.oid::regprocedure sig from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='public' and p.proname in ('joke_submit','joke_check_rate','joke_cast_vote','joke_record_share','joke_edit_entry','joke_review_submission','joke_replace_collection','joke_dashboard','joke_prepare_deliveries','joke_claim_deliveries','joke_cleanup','joke_request_subscription','joke_subscription_action','joke_delivery_event','joke_finish_campaigns') loop
  execute format('revoke all on function %s from public,anon,authenticated',r.sig);
  execute format('grant execute on function %s to service_role',r.sig);
 end loop;
end $$;
commit;

-- Optional Supabase scheduler installation. Unsupported local test environments skip this block.
begin;
create table if not exists public.joke_scheduler_config(id boolean primary key default true check(id),url text not null,token text not null);
alter table public.joke_scheduler_config enable row level security;
revoke all on public.joke_scheduler_config from anon,authenticated;
grant all on public.joke_scheduler_config to service_role;
create or replace function public.joke_scheduler_health()
returns jsonb language sql security invoker set search_path=public as $$
 select jsonb_build_object('cron',exists(select 1 from pg_extension where extname='pg_cron'),'http',exists(select 1 from pg_extension where extname='pg_net'),'configured',exists(select 1 from joke_scheduler_config));
$$;
revoke all on function public.joke_scheduler_health() from public,anon,authenticated;
grant execute on function public.joke_scheduler_health() to service_role;
do $scheduler$
begin
 if exists(select 1 from pg_available_extensions where name='pg_cron') then
  execute 'create extension if not exists pg_cron with schema pg_catalog';
  execute $q$select cron.schedule('jokezap-publish','* * * * *','select public.joke_publish_due();')$q$;
  execute $q$select cron.schedule('jokezap-cleanup','15 3 * * *','select public.joke_cleanup();')$q$;
  if exists(select 1 from pg_available_extensions where name='pg_net') then
   execute 'create extension if not exists pg_net with schema extensions';
   execute $q$select cron.schedule('jokezap-delivery','*/5 * * * *',
    'select net.http_post(url:=c.url,headers:=jsonb_build_object(''Authorization'',''Bearer ''||c.token,''Content-Type'',''application/json''),body:=''{}''::jsonb) from public.joke_scheduler_config c where c.id;')$q$;
  end if;
 end if;
exception when insufficient_privilege or feature_not_supported then raise notice 'Enable pg_cron/pg_net in Supabase to activate automatic jobs.';
end $scheduler$;
notify pgrst,'reload schema';
commit;
