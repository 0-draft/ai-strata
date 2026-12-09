import type { Track } from "./data.ts";

export type Lang = "en" | "ja";

export const LANGS: Lang[] = ["en", "ja"];

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

/** Site path for a page in a language: href("ja", "matrix/") -> /ai-timeline/ja/matrix/ */
export function href(lang: Lang, path = ""): string {
  const p = path.replace(/^\//, "");
  return `${BASE}/${lang === "ja" ? "ja/" : ""}${p}`;
}

export const TRACK_LABEL: Record<Track, Record<Lang, string>> = {
  "agent-auth": { en: "Agent auth", ja: "エージェントの認証・認可" },
  products: { en: "Products", ja: "プロダクト" },
  usage: { en: "Usage", ja: "使われ方" },
  security: { en: "Security", ja: "セキュリティ" },
};

export const TRACK_BLURB: Record<Track, Record<Lang, string>> = {
  "agent-auth": {
    en: "How agents prove who they are and what they may do: MCP authorization, A2A, IETF and OpenID work, vendor identity products.",
    ja: "エージェントが誰で、何をしてよいかをどう示すか。MCP の認可、A2A、IETF と OpenID の仕様、各社の ID 製品。",
  },
  products: {
    en: "Model and product launches that changed what an assistant or agent can do.",
    ja: "アシスタントやエージェントにできることを変えたモデルと製品のリリース。",
  },
  usage: {
    en: "Who uses AI, for what, and how much, from published surveys and usage reports.",
    ja: "誰が何にどれだけ AI を使っているか。公開された調査と利用レポートから。",
  },
  security: {
    en: "Incidents, CVEs, research and defenses, read for the permission and trust mistakes behind them.",
    ja: "インシデント、CVE、研究、対策。背後にある権限と信頼の取り違えに注目して。",
  },
};

export const KIND_LABEL: Record<string, Record<Lang, string>> = {
  spec: { en: "Spec", ja: "仕様" },
  release: { en: "Release", ja: "リリース" },
  product: { en: "Product", ja: "製品" },
  draft: { en: "Draft", ja: "ドラフト" },
  governance: { en: "Governance", ja: "体制" },
  report: { en: "Report", ja: "レポート" },
  model: { en: "Model", ja: "モデル" },
  agent: { en: "Agent", ja: "エージェント" },
  platform: { en: "Platform", ja: "プラットフォーム" },
  protocol: { en: "Protocol", ja: "プロトコル" },
  pricing: { en: "Pricing", ja: "料金" },
  milestone: { en: "Milestone", ja: "節目" },
  incident: { en: "Incident", ja: "インシデント" },
  cve: { en: "CVE", ja: "CVE" },
  research: { en: "Research", ja: "研究" },
  defense: { en: "Defense", ja: "対策" },
  standard: { en: "Standard", ja: "標準" },
};

const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function fmtDate(date: string, lang: Lang, precision: "day" | "month" | "year" = "day"): string {
  const [y, m, d] = date.split("-").map(Number);
  if (precision === "year") return lang === "ja" ? `${y}年` : String(y);
  if (lang === "ja") return precision === "month" ? `${y}年${m}月` : `${y}年${m}月${d}日`;
  return precision === "month" ? `${MONTHS_EN[m - 1]} ${y}` : `${d} ${MONTHS_EN[m - 1]} ${y}`;
}

export function fmtWeek(week: string, lang: Lang): string {
  const [y, w] = week.split("-W");
  return lang === "ja" ? `${y}年 第${Number(w)}週` : `Week ${Number(w)}, ${y}`;
}

export function fmtQuarter(q: string, lang: Lang): string {
  const [y, n] = q.split("-Q");
  return lang === "ja" ? `${y} Q${n}` : `${y} Q${n}`;
}

export const UI = {
  en: {
    siteName: "AI timeline",
    tagline: "AI products, how people use them, and how agents get their keys, recorded week by week since 2022.",
    nav: { column: "Column", matrix: "Client support", numbers: "Numbers", weeks: "Weekly", topics: "Topics", about: "Method" },
    otherLang: "日本語",
    newestTop: "Newest at the top. A band gets thicker when more happened that quarter.",
    filter: "Show",
    events: (n: number) => `${n} ${n === 1 ? "entry" : "entries"}`,
    source: "Source",
    quoted: "Quoted from the source",
    unverified: "The quote for this entry has not been checked yet.",
    close: "Close",
    inWeek: "That week",
    asOf: "As of",
    matrixLead:
      "Which AI clients can talk to MCP servers, and how they sign in to them. Drag the date to watch support spread. A blank cell means no source was found, not that the feature is missing.",
    cellsFilled: "Supported features across all clients",
    numbersLead: "Figures as their publishers reported them. Each point links to the page it came from.",
    weeksLead: "Every week that has entries. Future weeks are added as they are recorded.",
    thisWeek: "Recorded this week",
    noEntries: "Nothing recorded this week yet.",
    prevWeek: "Earlier week",
    nextWeek: "Later week",
    updated: "Data last changed",
    topics: "Topics",
    topicsLead: "Every tag used on three or more entries. Each page lists its entries oldest first, across all four tracks.",
    related: "Related entries",
    aroundThen: "Around the same time, elsewhere",
    prevInTrack: "Earlier in this track",
    nextInTrack: "Later in this track",
    openEntry: "Entry page",
    lastEntry: "Latest entry",
    why: "Why it matters",
    feed: "Atom feed",
    download: "Data (JSON)",
  },
  ja: {
    siteName: "AI timeline",
    tagline: "AI のプロダクト、使われ方、そしてエージェントがどう鍵を持つようになったか。2022 年から週ごとに記録しています。",
    nav: { column: "柱状図", matrix: "クライアント対応表", numbers: "数字", weeks: "週ごと", topics: "トピック", about: "方法" },
    otherLang: "English",
    newestTop: "新しいものが上。その四半期に起きたことが多いほど層が厚くなります。",
    filter: "表示",
    events: (n: number) => `${n} 件`,
    source: "出典",
    quoted: "出典からの引用",
    unverified: "この項目の引用はまだ確認できていません。",
    close: "閉じる",
    inWeek: "その週",
    asOf: "時点",
    matrixLead:
      "どの AI クライアントが MCP サーバーにつながり、どうやってサインインするか。日付を動かすと対応が広がっていく様子が見えます。空欄は出典が見つかっていないという意味で、未対応とは限りません。",
    cellsFilled: "全クライアントで対応済みの機能の数",
    numbersLead: "発表元が公表した数字そのままです。各点から元のページに飛べます。",
    weeksLead: "記録がある週の一覧。これからの週も記録した分だけ増えていきます。",
    thisWeek: "この週の記録",
    noEntries: "この週の記録はまだありません。",
    prevWeek: "前の週",
    nextWeek: "次の週",
    updated: "データの最終更新",
    topics: "トピック",
    topicsLead: "3 件以上の項目に付いているタグの一覧。各ページには、そのタグの項目が四つの層をまたいで古い順に並びます。",
    related: "関連する項目",
    aroundThen: "同じころ、ほかの層では",
    prevInTrack: "この層の前の項目",
    nextInTrack: "この層の次の項目",
    openEntry: "項目のページ",
    lastEntry: "最新の記録",
    why: "背景と意味",
    feed: "Atom フィード",
    download: "データ (JSON)",
  },
} as const;
