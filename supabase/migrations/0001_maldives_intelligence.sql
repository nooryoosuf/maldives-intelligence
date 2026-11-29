-- ============================================================================
-- MALDIVES INTELLIGENCE — RELATIONAL DATABASE ARCHITECTURE (PostgreSQL / Supabase)
-- Tables: sources, collected_posts, articles, stories, story_sources, incidents,
--         locations, topics, keywords, saved_stories, research_notes, briefings,
--         telegram_subscribers, notification_preferences, processing_logs
-- ============================================================================

create extension if not exists "pgcrypto";
create extension if not exists "pg_trgm";

-- Updated_at helper trigger
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. LOCATIONS (Maldives Islands, Atolls, Cities & Regional Nodes)
create table if not exists public.locations (
  id text primary key,
  name text not null,
  dhivehi_name text,
  atoll_code text not null,
  atoll_name text not null,
  island_type text not null check (island_type in ('capital', 'city', 'inhabited', 'resort', 'airport', 'atoll', 'region')),
  latitude double precision not null,
  longitude double precision not null,
  aliases text[] not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists idx_locations_atoll on public.locations(atoll_code);
create index if not exists idx_locations_name_trgm on public.locations using gin (name gin_trgm_ops);

-- 2. SOURCES
create table if not exists public.sources (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  url text not null,
  feed_url text,
  source_type text not null check (source_type in ('rss', 'news_website', 'government', 'official_social', 'x', 'reddit', 'facebook', 'youtube')),
  display_kind text not null check (display_kind in ('News', 'X', 'Reddit', 'Facebook', 'Official', 'YouTube')),
  scope text not null default 'national' check (scope in ('national', 'international')),
  is_official boolean not null default false,
  is_independent_publisher boolean not null default true,
  language text not null default 'en' check (language in ('en', 'dv', 'mixed')),
  enabled boolean not null default true,
  fetch_interval_minutes integer not null default 15,
  last_fetched_at timestamptz,
  last_success_at timestamptz,
  health_status text not null default 'idle' check (health_status in ('healthy', 'degraded', 'error', 'idle')),
  last_error text,
  stories_contributed integer not null default 0,
  credibility_tier smallint not null default 2 check (credibility_tier in (1, 2, 3)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_sources_enabled on public.sources(enabled, fetch_interval_minutes);

-- 3. COLLECTED POSTS (Raw ingested items from RSS, Reddit, X, Web)
create table if not exists public.collected_posts (
  id text primary key default gen_random_uuid()::text,
  source_id text not null references public.sources(id) on delete cascade,
  external_id text not null,
  url text not null,
  raw_title text not null,
  raw_content text not null default '',
  author text,
  language text not null default 'en' check (language in ('en', 'dv')),
  published_at timestamptz not null default now(),
  discovered_at timestamptz not null default now(),
  processing_status text not null default 'pending' check (processing_status in ('pending', 'processed', 'failed', 'duplicate')),
  origin text not null default 'live' check (origin in ('live', 'demo')),
  unique(source_id, external_id),
  unique(url)
);

create index if not exists idx_collected_posts_status on public.collected_posts(processing_status, discovered_at desc);

-- 4. STORIES (Grouped / Developing Story Clusters)
create table if not exists public.stories (
  id text primary key default gen_random_uuid()::text,
  slug text not null unique,
  headline text not null,
  summary text not null,
  main_subject text not null default '',
  scope text not null default 'national' check (scope in ('national', 'international')),
  category text not null default 'General News',
  content_kind text not null default 'news' check (content_kind in ('incident', 'announcement', 'news', 'discussion')),
  verification_status text not null default 'reported' check (verification_status in ('unverified', 'reported', 'corroborated', 'officially_confirmed')),
  priority text not null default 'GENERAL' check (priority in ('CRITICAL', 'IMPORTANT', 'GENERAL')),
  is_breaking boolean not null default false,
  is_developing boolean not null default false,
  source_count integer not null default 1,
  independent_source_count integer not null default 1,
  has_official_confirmation boolean not null default false,
  location_id text references public.locations(id) on delete set null,
  location_name text,
  atoll_name text,
  latitude double precision,
  longitude double precision,
  organizations text[] not null default '{}',
  people text[] not null default '{}',
  topic_ids text[] not null default '{}',
  keywords_matched text[] not null default '{}',
  first_reported_at timestamptz not null default now(),
  last_updated_at timestamptz not null default now(),
  timeline jsonb not null default '[]'::jsonb,
  telegram_notified_priority text check (telegram_notified_priority in ('CRITICAL', 'IMPORTANT', 'GENERAL')),
  telegram_notified_at timestamptz,
  is_dismissed boolean not null default false,
  origin text not null default 'live' check (origin in ('live', 'demo')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_stories_updated on public.stories(last_updated_at desc);
create index if not exists idx_stories_scope_cat on public.stories(scope, category);
create index if not exists idx_stories_developing on public.stories(is_developing, is_breaking);
create index if not exists idx_stories_verification on public.stories(verification_status);
create index if not exists idx_stories_headline_trgm on public.stories using gin (headline gin_trgm_ops);

-- 5. ARTICLES (AI-processed individual source items linked to Stories)
create table if not exists public.articles (
  id text primary key default gen_random_uuid()::text,
  collected_post_id text references public.collected_posts(id) on delete set null,
  source_id text not null references public.sources(id) on delete cascade,
  source_name text not null,
  source_kind text not null,
  is_official_source boolean not null default false,
  url text not null unique,
  original_title text not null,
  original_content text not null default '',
  translated_content text,
  ai_headline text not null,
  ai_summary text not null,
  main_subject text not null default '',
  language text not null default 'en' check (language in ('en', 'dv')),
  scope text not null default 'national' check (scope in ('national', 'international')),
  category text not null default 'General News',
  content_kind text not null default 'news' check (content_kind in ('incident', 'announcement', 'news', 'discussion')),
  incident_type text,
  verification_status text not null default 'reported' check (verification_status in ('unverified', 'reported', 'corroborated', 'officially_confirmed')),
  priority text not null default 'GENERAL' check (priority in ('CRITICAL', 'IMPORTANT', 'GENERAL')),
  maldives_relevance_score smallint not null default 80,
  location_id text references public.locations(id) on delete set null,
  location_name text,
  atoll_name text,
  latitude double precision,
  longitude double precision,
  organizations text[] not null default '{}',
  people text[] not null default '{}',
  topic_ids text[] not null default '{}',
  story_id text not null references public.stories(id) on delete cascade,
  published_at timestamptz not null default now(),
  discovered_at timestamptz not null default now(),
  is_dismissed boolean not null default false,
  origin text not null default 'live' check (origin in ('live', 'demo'))
);

create index if not exists idx_articles_story on public.articles(story_id);
create index if not exists idx_articles_published on public.articles(published_at desc);
create index if not exists idx_articles_category on public.articles(category, scope);

-- 6. STORY SOURCES (Relational Join Table between Stories, Sources & Articles)
create table if not exists public.story_sources (
  id text primary key default gen_random_uuid()::text,
  story_id text not null references public.stories(id) on delete cascade,
  source_id text not null references public.sources(id) on delete cascade,
  article_id text not null references public.articles(id) on delete cascade,
  original_url text not null,
  is_independent boolean not null default true,
  is_official boolean not null default false,
  reported_at timestamptz not null default now(),
  unique(story_id, article_id)
);

create index if not exists idx_story_sources_story on public.story_sources(story_id);

-- 7. INCIDENTS
create table if not exists public.incidents (
  id text primary key default gen_random_uuid()::text,
  story_id text not null references public.stories(id) on delete cascade,
  incident_type text not null check (incident_type in (
    'accident', 'fire', 'marine_incident', 'missing_person',
    'weather_emergency', 'public_safety_alert', 'transport_disruption',
    'protest', 'environmental_incident'
  )),
  title text not null,
  summary text not null,
  severity text not null default 'moderate' check (severity in ('critical', 'high', 'moderate', 'low')),
  status text not null default 'active' check (status in ('active', 'monitoring', 'resolved')),
  verification_status text not null default 'unverified' check (verification_status in ('unverified', 'reported', 'corroborated', 'officially_confirmed')),
  verification_note text not null default '',
  location_id text references public.locations(id) on delete set null,
  location_name text not null,
  atoll_name text,
  latitude double precision not null,
  longitude double precision not null,
  reported_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  official_agency text,
  source_links jsonb not null default '[]'::jsonb,
  timeline jsonb not null default '[]'::jsonb,
  origin text not null default 'live' check (origin in ('live', 'demo'))
);

create index if not exists idx_incidents_type_status on public.incidents(incident_type, status, reported_at desc);

-- 8. TOPICS
create table if not exists public.topics (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  slug text not null unique,
  scope text not null default 'national' check (scope in ('national', 'international')),
  description text not null default '',
  enabled boolean not null default true,
  priority_boost boolean not null default false,
  matched_story_count integer not null default 0,
  created_at timestamptz not null default now()
);

-- 9. KEYWORDS (English & Dhivehi Thaana + Alternate Spellings)
create table if not exists public.keywords (
  id text primary key default gen_random_uuid()::text,
  topic_id text not null references public.topics(id) on delete cascade,
  term text not null,
  language text not null default 'en' check (language in ('en', 'dv')),
  aliases text[] not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists idx_keywords_topic on public.keywords(topic_id);

-- 10. SAVED STORIES
create table if not exists public.saved_stories (
  id text primary key default gen_random_uuid()::text,
  user_id uuid references auth.users(id) on delete cascade,
  story_id text not null references public.stories(id) on delete cascade,
  collection_name text not null default 'General Desk',
  tags text[] not null default '{}',
  saved_at timestamptz not null default now(),
  unique(story_id)
);

-- 11. RESEARCH NOTES
create table if not exists public.research_notes (
  id text primary key default gen_random_uuid()::text,
  user_id uuid references auth.users(id) on delete cascade,
  saved_story_id text not null references public.saved_stories(id) on delete cascade,
  story_id text not null references public.stories(id) on delete cascade,
  content text not null,
  author_label text not null default 'Newsroom Desk',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 12. BRIEFINGS
create table if not exists public.briefings (
  id text primary key default gen_random_uuid()::text,
  briefing_type text not null check (briefing_type in ('morning', 'evening', 'weekly')),
  title text not null,
  period_label text not null,
  executive_summary text not null,
  generated_by text not null default 'structured_engine',
  sections jsonb not null default '{}'::jsonb,
  delivered_to_telegram boolean not null default false,
  origin text not null default 'live' check (origin in ('live', 'demo')),
  created_at timestamptz not null default now()
);

create index if not exists idx_briefings_created on public.briefings(created_at desc);

-- 13. TELEGRAM SUBSCRIBERS
create table if not exists public.telegram_subscribers (
  id text primary key default gen_random_uuid()::text,
  chat_id text not null unique,
  username text,
  first_name text,
  is_active boolean not null default true,
  min_priority text not null default 'IMPORTANT' check (min_priority in ('CRITICAL', 'IMPORTANT', 'GENERAL')),
  subscribed_categories text[] not null default '{}',
  created_at timestamptz not null default now(),
  last_interaction_at timestamptz not null default now()
);

-- 14. NOTIFICATION PREFERENCES
create table if not exists public.notification_preferences (
  id text primary key default 'default',
  user_id uuid references auth.users(id) on delete cascade,
  enabled boolean not null default true,
  min_priority text not null default 'IMPORTANT' check (min_priority in ('CRITICAL', 'IMPORTANT', 'GENERAL')),
  critical_immediate boolean not null default true,
  important_immediate boolean not null default true,
  general_in_briefings boolean not null default true,
  suppress_duplicate_developing boolean not null default true,
  categories text[] not null default '{}',
  quiet_hours_mvt jsonb not null default '{"enabled": false, "start": "00:30", "end": "06:00"}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 15. PROCESSING LOGS
create table if not exists public.processing_logs (
  id text primary key default gen_random_uuid()::text,
  stage text not null check (stage in ('collector', 'ai_engine', 'clustering', 'telegram', 'briefing', 'system')),
  level text not null default 'info' check (level in ('info', 'warn', 'error')),
  source_name text,
  message text not null,
  metadata jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_processing_logs_created on public.processing_logs(created_at desc);

-- Triggers
drop trigger if exists trg_sources_updated on public.sources;
create trigger trg_sources_updated before update on public.sources for each row execute function public.set_updated_at();

drop trigger if exists trg_stories_updated on public.stories;
create trigger trg_stories_updated before update on public.stories for each row execute function public.set_updated_at();

drop trigger if exists trg_notes_updated on public.research_notes;
create trigger trg_notes_updated before update on public.research_notes for each row execute function public.set_updated_at();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- Private Newsroom Model: Authenticated journalists have full read/write access;
-- Background collector & Telegram webhook operate via service_role.
-- ============================================================================

alter table public.locations enable row level security;
alter table public.sources enable row level security;
alter table public.collected_posts enable row level security;
alter table public.stories enable row level security;
alter table public.articles enable row level security;
alter table public.story_sources enable row level security;
alter table public.incidents enable row level security;
alter table public.topics enable row level security;
alter table public.keywords enable row level security;
alter table public.saved_stories enable row level security;
alter table public.research_notes enable row level security;
alter table public.briefings enable row level security;
alter table public.telegram_subscribers enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.processing_logs enable row level security;

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'locations', 'sources', 'collected_posts', 'stories', 'articles',
    'story_sources', 'incidents', 'topics', 'keywords', 'saved_stories',
    'research_notes', 'briefings', 'telegram_subscribers',
    'notification_preferences', 'processing_logs'
  ]
  loop
    execute format('drop policy if exists "Authenticated newsroom access on %I" on public.%I;', tbl, tbl);
    execute format(
      'create policy "Authenticated newsroom access on %I" on public.%I for all to authenticated using (true) with check (true);',
      tbl, tbl
    );
  end loop;
end $$;
