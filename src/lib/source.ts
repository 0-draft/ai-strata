// What kind of page a source is, read from its host. It tells a reader how
// much weight the quote carries: a company describing its own launch is not
// the same as a CVE record or an outside researcher's write-up. Unknown hosts
// fall back to "company", which is what most sources are.

import type { Lang } from "./i18n.ts";

export type SourceKind = "company" | "standard" | "advisory" | "research" | "press" | "survey";

const HOSTS: Record<Exclude<SourceKind, "company">, string[]> = {
  standard: [
    "datatracker.ietf.org",
    "ietf.org",
    "rfc-editor.org",
    "openid.net",
    "fidoalliance.org",
    "w3.org",
    "genai.owasp.org",
    "owasp.github.io",
    "owasp.org",
    "modelcontextprotocol.io",
    "blog.modelcontextprotocol.io",
    "linuxfoundation.org",
    "aaif.io",
    "a2a-protocol.org",
    "nist.gov",
    "ncsc.gov.uk",
    "cisa.gov",
    "atlas.mitre.org",
  ],
  advisory: ["cveawg.mitre.org", "cve.org", "nvd.nist.gov", "msrc.microsoft.com"],
  research: [
    "arxiv.org",
    "wiz.io",
    "invariantlabs.ai",
    "unit42.paloaltonetworks.com",
    "tracebit.com",
    "snyk.io",
    "research.checkpoint.com",
    "promptarmor.com",
    "ox.security",
    "oligo.security",
    "noma.security",
    "legitsecurity.com",
    "jfrog.com",
    "generalanalysis.com",
    "cymulate.com",
    "embracethered.com",
    "adnanthekhan.com",
    "simonwillison.net",
    "kai-greshake.de",
    "tenable.com",
    "labs.zenity.io",
    "aim.security",
    "trailofbits.com",
    "blog.trailofbits.com",
    "hiddenlayer.com",
    "protectai.com",
    "salt.security",
    "lasso.security",
    "pillar.security",
    "koi.ai",
    "socket.dev",
    "stepsecurity.io",
    "epoch.ai",
    "nber.org",
  ],
  press: [
    "techcrunch.com",
    "thurrott.com",
    "theregister.com",
    "securityaffairs.com",
    "engadget.com",
    "theverge.com",
    "reuters.com",
    "axios.com",
    "cnbc.com",
    "bloomberg.com",
    "ft.com",
    "wsj.com",
    "nytimes.com",
    "arstechnica.com",
    "bleepingcomputer.com",
    "wired.com",
    "theinformation.com",
  ],
  survey: [
    "pewresearch.org",
    "stackoverflow.blog",
    "survey.stackoverflow.co",
    "mckinsey.com",
    "hai.stanford.edu",
    "reutersinstitute.politics.ox.ac.uk",
    "menlovc.com",
    "soumu.go.jp",
    "stlouisfed.org",
    "gallup.com",
  ],
};

const BY_HOST = new Map<string, SourceKind>();
for (const [kind, hosts] of Object.entries(HOSTS)) for (const h of hosts) BY_HOST.set(h, kind as SourceKind);

export function host(url: string): string {
  return new URL(url).hostname.replace(/^www\./, "");
}

export const SOURCE_KINDS: readonly SourceKind[] = ["company", "standard", "advisory", "research", "press", "survey"];

export function sourceKind(url: string): SourceKind {
  const h = host(url);
  // CISA alerts and advisories are vulnerability records, not guidance.
  if (h === "cisa.gov" && /\/(news-events\/(alerts|cybersecurity-advisories|ics-advisories)|known-exploited-vulnerabilities)/.test(url)) return "advisory";
  if (BY_HOST.has(h)) return BY_HOST.get(h)!;
  // github.com/advisories and GHSA pages are advisories; other GitHub pages are the company's own.
  if (h === "github.com" && /\/(advisories|security\/advisories)\//.test(url)) return "advisory";
  // The protocol projects' own repositories are the project, not a company.
  if (h === "github.com" && /^https?:\/\/github\.com\/(a2aproject|modelcontextprotocol)\//.test(url)) return "standard";
  // Longest matching parent wins, so services.nvd.nist.gov is an advisory, not nist.gov.
  let best: [string, SourceKind] | undefined;
  for (const [k, v] of BY_HOST) if (h.endsWith(`.${k}`) && (!best || k.length > best[0].length)) best = [k, v];
  return best?.[1] ?? "company";
}

export const SOURCE_KIND_LABEL: Record<SourceKind, Record<Lang, string>> = {
  company: { en: "The company's own page", ja: "当事者の企業のページ" },
  standard: { en: "Standards body or project", ja: "標準化団体・プロジェクト" },
  advisory: { en: "Vulnerability record", ja: "脆弱性の記録" },
  research: { en: "Outside research", ja: "第三者の調査" },
  press: { en: "Press report", ja: "報道" },
  survey: { en: "Survey publisher", ja: "調査の発行元" },
};
