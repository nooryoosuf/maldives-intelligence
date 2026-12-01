export type SourceType =
  | "rss"
  | "news_website"
  | "government"
  | "official_social"
  | "x"
  | "reddit"
  | "facebook"
  | "youtube";

export type SourceDisplayKind = "News" | "X" | "Reddit" | "Facebook" | "Official" | "YouTube";

export type VerificationStatus =
  | "unverified"
  | "reported"
  | "corroborated"
  | "officially_confirmed";

export type StoryScope = "national" | "international";

export type StoryCategory =
  | "Politics"
  | "Incidents"
  | "Economy"
  | "Tourism"
  | "Environment"
  | "Aviation & Transport"
  | "Police & Safety"
  | "Health"
  | "Education"
  | "Fisheries"
  | "Infrastructure"
  | "International Relations"
  | "Regional Security"
  | "General News";

export type ContentKind = "incident" | "announcement" | "news" | "discussion";

export type IncidentType =
  | "accident"
  | "fire"
  | "marine_incident"
  | "missing_person"
  | "weather_emergency"
  | "public_safety_alert"
  | "transport_disruption"
  | "protest"
  | "environmental_incident";

export type NotificationPriority = "CRITICAL" | "IMPORTANT" | "GENERAL";

export type DataOrigin = "live" | "demo";

export interface Source {
  id: string;
  name: string;
  url: string;
  feed_url: string | null;
  source_type: SourceType;
  display_kind: SourceDisplayKind;
  scope: StoryScope;
  is_official: boolean;
  is_independent_publisher: boolean;
  language: "en" | "dv" | "mixed";
  enabled: boolean;
  fetch_interval_minutes: number;
  last_fetched_at: string | null;
  last_success_at: string | null;
  health_status: "healthy" | "degraded" | "error" | "idle";
  last_error: string | null;
  stories_contributed: number;
  credibility_tier: 1 | 2 | 3; // 1 = Official/Gov, 2 = Established Publisher, 3 = Social/Community
  created_at: string;
}

export interface MaldivesLocation {
  id: string;
  name: string;
  dhivehi_name?: string;
  atoll_code: string;
  atoll_name: string;
  island_type: "capital" | "city" | "inhabited" | "resort" | "airport" | "atoll" | "region";
  latitude: number;
  longitude: number;
  aliases: string[];
}

export interface CollectedPost {
  id: string;
  source_id: string;
  external_id: string;
  url: string;
  raw_title: string;
  raw_content: string;
  author: string | null;
  language: "en" | "dv";
  published_at: string;
  discovered_at: string;
  processing_status: "pending" | "processed" | "failed" | "duplicate";
  origin: DataOrigin;
}

export interface Article {
  id: string;
  collected_post_id: string | null;
  source_id: string;
  source_name: string;
  source_kind: SourceDisplayKind;
  is_official_source: boolean;
  url: string;
  original_title: string;
  original_content: string;
  translated_content: string | null;
  ai_headline: string;
  ai_summary: string;
  headline_dv?: string | null;
  summary_dv?: string | null;
  image_url?: string | null;
  main_subject: string;
  language: "en" | "dv";
  scope: StoryScope;
  category: StoryCategory;
  content_kind: ContentKind;
  incident_type: IncidentType | null;
  verification_status: VerificationStatus;
  priority: NotificationPriority;
  maldives_relevance_score: number; // 0..100
  location_id: string | null;
  location_name: string | null;
  atoll_name: string | null;
  latitude: number | null;
  longitude: number | null;
  organizations: string[];
  people: string[];
  topic_ids: string[];
  story_id: string;
  published_at: string;
  discovered_at: string;
  is_bookmarked?: boolean;
  is_dismissed: boolean;
  origin: DataOrigin;
}

export interface StoryTimelineEntry {
  timestamp: string;
  label: string;
  source_name: string;
  source_kind: SourceDisplayKind;
  url: string;
  verification_delta?: VerificationStatus;
}

export interface Story {
  id: string;
  slug: string;
  headline: string;
  summary: string;
  headline_dv?: string | null;
  summary_dv?: string | null;
  image_url?: string | null;
  main_subject: string;
  scope: StoryScope;
  category: StoryCategory;
  content_kind: ContentKind;
  verification_status: VerificationStatus;
  priority: NotificationPriority;
  is_breaking: boolean;
  is_developing: boolean;
  source_count: number;
  independent_source_count: number;
  has_official_confirmation: boolean;
  location_id: string | null;
  location_name: string | null;
  atoll_name: string | null;
  latitude: number | null;
  longitude: number | null;
  organizations: string[];
  people: string[];
  topic_ids: string[];
  keywords_matched: string[];
  first_reported_at: string;
  last_updated_at: string;
  timeline: StoryTimelineEntry[];
  article_ids: string[];
  telegram_notified_priority: NotificationPriority | null;
  telegram_notified_at: string | null;
  is_dismissed: boolean;
  origin: DataOrigin;
}

export interface Incident {
  id: string;
  story_id: string;
  incident_type: IncidentType;
  title: string;
  summary: string;
  severity: "critical" | "high" | "moderate" | "low";
  status: "active" | "monitoring" | "resolved";
  verification_status: VerificationStatus;
  verification_note: string;
  location_id: string | null;
  location_name: string;
  atoll_name: string | null;
  latitude: number;
  longitude: number;
  reported_at: string;
  updated_at: string;
  official_agency: string | null;
  source_links: Array<{
    source_name: string;
    source_kind: SourceDisplayKind;
    url: string;
    reported_at: string;
    is_official: boolean;
  }>;
  timeline: StoryTimelineEntry[];
  origin: DataOrigin;
}

export interface TopicKeyword {
  id: string;
  topic_id: string;
  term: string;
  language: "en" | "dv";
  aliases: string[];
}

export interface MonitoringTopic {
  id: string;
  name: string;
  slug: string;
  scope: StoryScope;
  description: string;
  enabled: boolean;
  priority_boost: boolean;
  keywords: TopicKeyword[];
  matched_story_count: number;
  created_at: string;
}

export interface ResearchNote {
  id: string;
  saved_story_id: string;
  story_id: string;
  content: string;
  author_label: string;
  created_at: string;
  updated_at: string;
}

export interface SavedStory {
  id: string;
  story_id: string;
  collection_name: string;
  tags: string[];
  saved_at: string;
  notes: ResearchNote[];
}

export interface BriefingItem {
  story_id: string;
  headline: string;
  summary: string;
  category: StoryCategory;
  location_name: string | null;
  verification_status: VerificationStatus;
  published_at: string;
  sources: Array<{ name: string; url: string }>;
}

export interface Briefing {
  id: string;
  briefing_type: "morning" | "evening" | "weekly";
  title: string;
  period_label: string;
  executive_summary: string;
  generated_by: "openai" | "structured_engine";
  sections: {
    top_national: BriefingItem[];
    international_developments: BriefingItem[];
    breaking_incidents: BriefingItem[];
    developing_stories: BriefingItem[];
    official_announcements: BriefingItem[];
    trending_discussions: BriefingItem[];
    worth_following: BriefingItem[];
  };
  delivered_to_telegram: boolean;
  created_at: string;
  origin: DataOrigin;
}

export interface TelegramSubscriber {
  id: string;
  chat_id: string;
  username: string | null;
  first_name: string | null;
  is_active: boolean;
  min_priority: NotificationPriority;
  subscribed_categories: StoryCategory[];
  created_at: string;
  last_interaction_at: string;
}

export interface NotificationPreferences {
  enabled: boolean;
  min_priority: NotificationPriority;
  critical_immediate: boolean;
  important_immediate: boolean;
  general_in_briefings: boolean;
  suppress_duplicate_developing: boolean;
  categories: StoryCategory[];
  quiet_hours_mvt: { enabled: boolean; start: string; end: string };
}

export interface ProcessingLog {
  id: string;
  stage: "collector" | "ai_engine" | "clustering" | "telegram" | "briefing" | "system";
  level: "info" | "warn" | "error";
  source_name: string | null;
  message: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}

export interface SystemConnectionStatus {
  supabase: {
    connected: boolean;
    mode: "supabase_postgres" | "local_persistent_store";
    url_configured: boolean;
    auth_configured: boolean;
    service_role_configured: boolean;
    detail: string;
  };
  openai: {
    connected: boolean;
    mode: "openai_api" | "heuristic_nlp_fallback";
    model: string;
    detail: string;
  };
  telegram: {
    connected: boolean;
    token_configured: boolean;
    default_chat_configured: boolean;
    bot_username: string | null;
    subscriber_count: number;
    detail: string;
  };
  rss_collector: {
    connected: boolean;
    enabled_sources: number;
    healthy_sources: number;
    last_collection_at: string | null;
    detail: string;
  };
  social_apis: {
    reddit_public_json: boolean;
    x_api_configured: boolean;
    detail: string;
  };
  cloudflare_worker: {
    configured: boolean;
    cron_secret_configured: boolean;
    schedules: string[];
    detail: string;
  };
}
