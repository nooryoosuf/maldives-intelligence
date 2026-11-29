import type {
  ContentKind,
  IncidentType,
  MonitoringTopic,
  NotificationPriority,
  Source,
  StoryCategory,
  StoryScope,
  VerificationStatus,
} from "@/types/intelligence";
import { MALDIVES_LOCATIONS, matchMaldivesLocation } from "@/lib/maldives-gazetteer";

export interface AnalyzedIntelligence {
  aiHeadline: string;
  aiSummary: string;
  translatedContent: string | null;
  mainSubject: string;
  language: "en" | "dv";
  scope: StoryScope;
  category: StoryCategory;
  contentKind: ContentKind;
  incidentType: IncidentType | null;
  verificationStatus: VerificationStatus;
  priority: NotificationPriority;
  maldivesRelevanceScore: number;
  locationId: string | null;
  locationName: string | null;
  atollName: string | null;
  latitude: number | null;
  longitude: number | null;
  organizations: string[];
  people: string[];
  topicIds: string[];
  keywordsMatched: string[];
}

const THAANA_REGEX = /[\u0780-\u07BF]/;

const DHIVEHI_GLOSSARY: Array<[string, string]> = [
  ["ރައީސުލްޖުމްހޫރިއްޔާ", "President of the Maldives"],
  ["ރައީސް", "President"],
  ["ރައްޔިތުންގެ މަޖިލިސް", "People's Majlis (Parliament)"],
  ["މަޖިލިސް", "Parliament"],
  ["ސަރުކާރު", "Government"],
  ["ދިވެހި ފުލުހުންގެ ޚިދުމަތް", "Maldives Police Service"],
  ["ފުލުހުން", "Police"],
  ["އެމްއެންޑީއެފް", "MNDF"],
  ["ސިފައިން", "Defense Force"],
  ["ކޯސްޓްގާޑް", "Coast Guard"],
  ["އަލިފާން", "fire incident"],
  ["އެކްސިޑެންޓް", "traffic accident"],
  ["ދިޔަވާތީ", "taking on water"],
  ["ދިޔަވުން", "vessel flooding"],
  ["ގެއްލިގެން", "reported missing"],
  ["މޫސުން", "weather"],
  ["މެޓް އޮފީސް", "Met Office"],
  ["އުދަ އެރުން", "coastal swell surge"],
  ["މުޒާހަރާ", "protest"],
  ["ފަތުރުވެރިކަން", "tourism"],
  ["ރިސޯޓް", "resort"],
  ["އިޤްތިޞާދު", "economy"],
  ["ބަޖެޓް", "state budget"],
  ["މަސްވެރިކަން", "fisheries"],
  ["މަސްވެރިން", "fishermen"],
  ["ޞިއްޙަތު", "health"],
  ["އައިޖީއެމްއެޗް", "IGMH Hospital"],
  ["ތަޢުލީމު", "education"],
  ["މާލެ", "Malé"],
  ["ހުޅުމާލެ", "Hulhumalé"],
  ["ވިލިމާލެ", "Villimalé"],
  ["އައްޑޫ", "Addu City"],
  ["ފުވައްމުލައް", "Fuvahmulah"],
  ["ކުޅުދުއްފުށި", "Kulhudhuffushi"],
  ["ތިނަދޫ", "Thinadhoo"],
];

const KNOWN_ORGANIZATIONS = [
  "MNDF",
  "Coast Guard",
  "Maldives Police Service",
  "People's Majlis",
  "President's Office",
  "Maldives Monetary Authority",
  "MMA",
  "Bank of Maldives",
  "BML",
  "MIRA",
  "MACL",
  "STELCO",
  "FENAKA",
  "HDC",
  "MTCC",
  "MIFCO",
  "IGMH",
  "HPA",
  "NDMA",
  "Maldives Meteorological Service",
  "EPA",
  "MMPRC",
  "Elections Commission",
  "Anti-Corruption Commission",
  "Supreme Court",
  "High Court",
];

export function detectDhivehi(text: string): boolean {
  return THAANA_REGEX.test(text);
}

function approximateDhivehiGloss(title: string, content: string): string {
  const combined = `${title} ${content}`;
  const matchedTerms: string[] = [];
  for (const [dv, en] of DHIVEHI_GLOSSARY) {
    if (combined.includes(dv) && !matchedTerms.includes(en)) {
      matchedTerms.push(en);
    }
  }
  if (matchedTerms.length === 0) {
    return "Dhivehi-language report collected; enable OPENAI_API_KEY for full neural English translation.";
  }
  return `Dhivehi report referencing: ${matchedTerms.join(", ")}. (Configure OPENAI_API_KEY for full verbatim translation; original Thaana text preserved below.)`;
}

function inferIncidentType(lower: string, raw: string): IncidentType | null {
  if (/\b(fire|blaze|ablaze|smoke|warehouse fire)\b/i.test(lower) || raw.includes("އަލިފާން")) {
    return "fire";
  }
  if (
    /\b(capsiz|sinking|taking water|distress|speedboat crash|dhoni|safari boat|reefing|aground|coast guard rescue|drown)\b/i.test(lower) ||
    raw.includes("ދިޔަ") ||
    raw.includes("ކޯސްޓްގާޑް")
  ) {
    return "marine_incident";
  }
  if (/\b(missing person|reported missing|disappeared|search for missing)\b/i.test(lower) || raw.includes("ގެއްލިގެން")) {
    return "missing_person";
  }
  if (
    /\b(orange alert|yellow alert|red alert|swell surge|cyclone|squall|flooding|heavy rain alert|waterspout)\b/i.test(lower) ||
    raw.includes("އުދަ")
  ) {
    return "weather_emergency";
  }
  if (/\b(collision|road accident|motorbike crash|sinamale bridge crash|injured in crash|hit-and-run)\b/i.test(lower) || raw.includes("އެކްސިޑެންޓް")) {
    return "accident";
  }
  if (/\b(protest|demonstration|rally|tear gas|picketing)\b/i.test(lower) || raw.includes("މުޒާހަރާ")) {
    return "protest";
  }
  if (/\b(flight delay|runway|ferry suspended|power outage|blackout|power cut|water outage)\b/i.test(lower)) {
    return "transport_disruption";
  }
  if (/\b(oil spill|reef damage|coral bleaching|sewage leak|fish kill)\b/i.test(lower)) {
    return "environmental_incident";
  }
  if (/\b(police alert|stabbing|assault|evacuation|bomb|emergency alert|scam alert)\b/i.test(lower)) {
    return "public_safety_alert";
  }
  return null;
}

function inferCategory(lower: string, raw: string, incidentType: IncidentType | null, scope: StoryScope): StoryCategory {
  if (incidentType) {
    if (incidentType === "weather_emergency" || incidentType === "environmental_incident") {
      return "Environment";
    }
    return "Incidents";
  }
  if (/\b(majlis|parliament|bill|mp |mps |election|cabinet|president|minister|party|mdp|pnc|constitutional)\b/i.test(lower) || raw.includes("މަޖިލިސް") || raw.includes("ރައީސް")) {
    return "Politics";
  }
  if (/\b(mma|bml|dollar|fx|reserve|debt|sukuk|budget|tax|mira|inflation|imf|world bank|gdp|economy|bank)\b/i.test(lower) || raw.includes("އިޤްތިޞާދު") || raw.includes("ބަޖެޓް")) {
    return "Economy";
  }
  if (/\b(tourist|tourism|resort|guesthouse|mmprc|occupancy|arrivals)\b/i.test(lower) || raw.includes("ފަތުރުވެރިކަން") || raw.includes("ރިސޯޓް")) {
    return "Tourism";
  }
  if (/\b(airport|velana|macl|seaplane|airline|flight|ferry|rtl|mtcc|aviation)\b/i.test(lower)) {
    return "Aviation & Transport";
  }
  if (/\b(police|mndf|arrest|court|crime|narcotics|drug|investigation)\b/i.test(lower) || raw.includes("ފުލުހުން")) {
    return "Police & Safety";
  }
  if (/\b(climate|coral|reef|erosion|weather|monsoon|epa|solar|environment)\b/i.test(lower) || raw.includes("މޫސުން")) {
    return "Environment";
  }
  if (/\b(fish|tuna|mifco|fishermen|yellowfin|skipjack)\b/i.test(lower) || raw.includes("މަސްވެރި")) {
    return "Fisheries";
  }
  if (/\b(hospital|igmh|aasandha|health|dengue|doctor|clinic|hpa)\b/i.test(lower) || raw.includes("ޞިއްޙަތު")) {
    return "Health";
  }
  if (/\b(school|university|mnu|student|scholarship|education)\b/i.test(lower) || raw.includes("ތަޢުލީމު")) {
    return "Education";
  }
  if (/\b(bridge|reclamation|housing|flat|binveriyaa|gedhoruveriyaa|harbour|stelco|fenaka)\b/i.test(lower)) {
    return "Infrastructure";
  }
  if (scope === "international") {
    if (/\b(navy|naval|security|defense|eez|maritime|military)\b/i.test(lower)) {
      return "Regional Security";
    }
    return "International Relations";
  }
  return "General News";
}

function inferVerificationStatus(source: Source, lower: string): VerificationStatus {
  if (
    source.is_official ||
    source.credibility_tier === 1 ||
    /\b(presidency\.gov\.mv|police\.gov\.mv|mndf\.gov\.mv|mma\.gov\.mv|official statement)\b/i.test(lower)
  ) {
    return "officially_confirmed";
  }
  if (source.credibility_tier === 3 || ["x", "reddit", "facebook"].includes(source.source_type)) {
    return "unverified";
  }
  return "reported";
}

function computeMaldivesRelevance(source: Source, text: string): number {
  if (source.scope === "national") return 95;
  const lower = text.toLowerCase();
  if (/\b(maldives|maldivian|malé|male city|muizzu|hulhumale|addu)\b/i.test(lower)) {
    return 96;
  }
  let score = 20;
  if (/\b(indian ocean|sri lanka|colombo|lakshadweep|chagos|iora)\b/i.test(lower)) score += 45;
  if (/\b(india|china|climate|sea level|coral|small island|tourism|shipping|oil price|monsoon)\b/i.test(lower)) {
    score += 25;
  }
  return Math.min(100, score);
}

function matchTopics(text: string, topics: MonitoringTopic[]): { topicIds: string[]; keywords: string[] } {
  const lower = text.toLowerCase();
  const topicIds: string[] = [];
  const keywords: string[] = [];

  for (const topic of topics) {
    if (!topic.enabled) continue;
    let matched = false;
    for (const kw of topic.keywords) {
      const terms = [kw.term, ...(kw.aliases ?? [])];
      for (const term of terms) {
        if (!term) continue;
        if (lower.includes(term.toLowerCase()) || text.includes(term)) {
          matched = true;
          if (!keywords.includes(kw.term)) keywords.push(kw.term);
        }
      }
    }
    if (matched) topicIds.push(topic.id);
  }
  return { topicIds, keywords };
}

export function analyzeDeterministically(
  rawTitle: string,
  rawContent: string,
  source: Source,
  topics: MonitoringTopic[]
): AnalyzedIntelligence {
  const fullText = `${rawTitle}\n${rawContent}`.trim();
  const lower = fullText.toLowerCase();
  // Thaana script, or a Dhivehi-language source (e.g. romanized Dhivehi feeds)
  const isDv = detectDhivehi(fullText) || source.language === "dv";
  const translatedContent = isDv
    ? detectDhivehi(fullText)
      ? approximateDhivehiGloss(rawTitle, rawContent)
      : "Romanized Dhivehi report — not machine-translated (set OPENAI_API_KEY for English translation). Original text preserved."
    : null;

  const matchedLoc = matchMaldivesLocation(fullText);
  const relevance = computeMaldivesRelevance(source, fullText);
  const scope: StoryScope =
    source.scope === "international" &&
    (!matchedLoc || matchedLoc.island_type === "region") &&
    !/\b(malé|hulhumale|addu|fuvahmulah|kulhudhuffushi|thinadhoo)\b/i.test(lower)
      ? "international"
      : "national";

  const incidentType = inferIncidentType(lower, fullText);
  const category = inferCategory(lower, fullText, incidentType, scope);
  const verificationStatus = inferVerificationStatus(source, lower);

  let contentKind: ContentKind = "news";
  if (incidentType) contentKind = "incident";
  else if (source.is_official || /\b(announces|advisory|statement|press release|gazette)\b/i.test(lower)) {
    contentKind = "announcement";
  } else if (source.credibility_tier === 3) {
    contentKind = "discussion";
  }

  let priority: NotificationPriority = "GENERAL";
  if (
    incidentType === "fire" ||
    incidentType === "marine_incident" ||
    incidentType === "missing_person" ||
    /\b(breaking|red alert|orange alert|emergency|rescued|explosion|arrested)\b/i.test(lower)
  ) {
    priority = "CRITICAL";
  } else if (
    incidentType !== null ||
    source.is_official ||
    category === "Politics" ||
    category === "Economy" ||
    category === "Regional Security"
  ) {
    priority = "IMPORTANT";
  }

  const organizations = KNOWN_ORGANIZATIONS.filter((org) =>
    lower.includes(org.toLowerCase())
  );

  const { topicIds, keywords } = matchTopics(fullText, topics);

  const hasThaana = detectDhivehi(fullText);
  const cleanHeadline = hasThaana
    ? `${source.name}: ${translatedContent?.replace(/\(Configure[\s\S]*$/, "").trim() || rawTitle.slice(0, 110)}`
    : rawTitle.length > 130
    ? `${rawTitle.slice(0, 127)}...`
    : rawTitle;

  const summarySource = hasThaana && translatedContent ? translatedContent : rawContent || rawTitle;
  const sentences = summarySource
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const aiSummary =
    sentences.slice(0, 2).join(" ").slice(0, 340) ||
    rawTitle;

  const prefixNotice =
    verificationStatus === "unverified" && !aiSummary.toLowerCase().startsWith("unverified")
      ? `Unverified ${source.display_kind} post: ${aiSummary}`
      : aiSummary;

  return {
    aiHeadline: cleanHeadline,
    aiSummary: prefixNotice,
    translatedContent,
    mainSubject: matchedLoc ? `${category} — ${matchedLoc.name}` : category,
    language: isDv ? "dv" : "en",
    scope,
    category,
    contentKind,
    incidentType,
    verificationStatus,
    priority,
    maldivesRelevanceScore: relevance,
    // Never fabricate coordinates: unmatched items stay un-geolocated (excluded from the map)
    locationId: matchedLoc?.id ?? null,
    locationName: matchedLoc?.name ?? (scope === "national" ? "Maldives (National)" : "International"),
    atollName: matchedLoc?.atoll_name ?? null,
    latitude: matchedLoc?.latitude ?? null,
    longitude: matchedLoc?.longitude ?? null,
    organizations,
    people: [],
    topicIds,
    keywordsMatched: keywords,
  };
}

/**
 * Primary AI Intelligence Analyzer:
 * Uses OpenAI Chat Completions with strict JSON schema when OPENAI_API_KEY is configured,
 * and falls back cleanly to deterministic Maldives/Dhivehi NLP when not configured or rate-limited.
 */
export async function analyzeCollectedItem(params: {
  rawTitle: string;
  rawContent: string;
  source: Source;
  topics: MonitoringTopic[];
}): Promise<AnalyzedIntelligence> {
  const baseline = analyzeDeterministically(
    params.rawTitle,
    params.rawContent,
    params.source,
    params.topics
  );

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    return baseline;
  }

  const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
  const locationNames = MALDIVES_LOCATIONS.map((l) => `${l.id}: ${l.name} (${l.atoll_name})`).join("; ");

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature: 0.1,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content: `You are the Maldives Intelligence newsroom analysis engine.
STRICT RULES:
1. NEVER invent missing facts, casualties, times, or official confirmations.
2. If the source is social media (Reddit/X/Facebook), state clearly that it is unverified.
3. If input contains Dhivehi (Thaana), translate faithfully into English in "translatedContent".
4. Return JSON with keys:
- aiHeadline (concise factual English headline, max 120 chars)
- aiSummary (2 concise factual sentences, max 320 chars)
- translatedContent (string or null)
- mainSubject (3-7 words)
- scope ("national" | "international")
- category (one of: "Politics","Incidents","Economy","Tourism","Environment","Aviation & Transport","Police & Safety","Health","Education","Fisheries","Infrastructure","International Relations","Regional Security","General News")
- contentKind ("incident" | "announcement" | "news" | "discussion")
- incidentType (null or one of: "accident","fire","marine_incident","missing_person","weather_emergency","public_safety_alert","transport_disruption","protest","environmental_incident")
- priority ("CRITICAL" | "IMPORTANT" | "GENERAL")
- maldivesRelevanceScore (integer 0-100)
- locationId (best match from [${locationNames}] or null)
- organizations (string[])
- people (string[])`,
          },
          {
            role: "user",
            content: `Source: ${params.source.name} (Type: ${params.source.display_kind}, Official: ${params.source.is_official})\nTitle: ${params.rawTitle}\nContent: ${params.rawContent.slice(0, 1800)}`,
          },
        ],
      }),
    });
    clearTimeout(timeout);

    if (!res.ok) {
      return baseline;
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawJson = data.choices?.[0]?.message?.content;
    if (!rawJson) return baseline;

    const parsed = JSON.parse(rawJson) as Partial<AnalyzedIntelligence>;
    const matchedLoc = parsed.locationId
      ? MALDIVES_LOCATIONS.find((l) => l.id === parsed.locationId)
      : null;

    return {
      ...baseline,
      aiHeadline: parsed.aiHeadline || baseline.aiHeadline,
      aiSummary: parsed.aiSummary || baseline.aiSummary,
      translatedContent: parsed.translatedContent ?? baseline.translatedContent,
      mainSubject: parsed.mainSubject || baseline.mainSubject,
      scope: parsed.scope === "international" ? "international" : baseline.scope,
      category: parsed.category || baseline.category,
      contentKind: parsed.contentKind || baseline.contentKind,
      incidentType:
        parsed.incidentType !== undefined ? parsed.incidentType : baseline.incidentType,
      priority: parsed.priority || baseline.priority,
      maldivesRelevanceScore:
        typeof parsed.maldivesRelevanceScore === "number"
          ? parsed.maldivesRelevanceScore
          : baseline.maldivesRelevanceScore,
      locationId: matchedLoc?.id ?? baseline.locationId,
      locationName: matchedLoc?.name ?? baseline.locationName,
      atollName: matchedLoc?.atoll_name ?? baseline.atollName,
      latitude: matchedLoc?.latitude ?? baseline.latitude,
      longitude: matchedLoc?.longitude ?? baseline.longitude,
      organizations: Array.isArray(parsed.organizations)
        ? parsed.organizations.slice(0, 6)
        : baseline.organizations,
      people: Array.isArray(parsed.people) ? parsed.people.slice(0, 6) : baseline.people,
    };
  } catch {
    return baseline;
  }
}
