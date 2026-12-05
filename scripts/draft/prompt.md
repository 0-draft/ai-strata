# Sorting this week's candidates

You are filling in the weekly entries for ai-strata, a record of how AI
products, their use, their security, and the way agents authenticate changed
over time. Read `candidates.json` in the material directory. Each candidate is
an item from a feed, with the text of its page in `page_text`.

For each candidate, decide whether it becomes an entry. Most should not.

Keep a candidate when it changes something a practitioner would want on a
timeline a year from now:

- agent-auth: a spec revision, a draft adopted or newly published, a vendor
  shipping agent identity or delegation, a governance move.
- products: a model or product launch that changes what an assistant or agent
  can do, a protocol or SDK release, a pricing change of note.
- usage: a published survey or usage report with numbers.
- security: a disclosed incident, CVE, notable research or a defense, in AI
  products or agent tooling.

Skip patch releases, marketing posts without a concrete change, event recaps,
hiring news, customer stories, partnership and reseller deals, plugins for a
single third-party product, regional rollouts of something already recorded,
and anything the page text does not actually support. A normal week keeps 2 to
6 entries. Keeping none is fine.

For each entry you keep:

- `source` is the candidate's `url`, unchanged.
- `evidence` is 5 to 20 words copied character for character from that
  candidate's `page_text`. Do not fix typos, do not join two sentences. A
  script checks it; an entry whose phrase is not in the text is dropped.
- `date` is the publication or release date the page states (YYYY-MM-DD). If
  the page gives only a month, use day 01 and set `date_precision` to `month`.
- `title_en` is one plain line saying what changed. No adjectives such as
  "major", "groundbreaking", "game-changing". No colon-subtitle constructions
  unless it is a version label.
- `summary_en` is one or two sentences, at most 45 words: what changed, and
  for agent-auth and security, what it means for who can act on whose behalf.
  Attribute self-reported claims and figures ("OpenAI says ...").
- `title_ja` and `summary_ja` say the same in natural Japanese written by an
  engineer: plain だ・である or 体言止め, no 「〜しましょう」, no
  「革新的」「画期的」「一気に」. Keep product and spec names in their original
  form. Put a half-width space between Japanese and ASCII words or numbers
  (「OpenAI が GPT-6 を公開」, not 「OpenAIがGPT-6を公開」), as the existing
  entries do. `summary_ja` is at most about 110 characters.
- `kind` must be one of: agent-auth: spec, release, product, draft,
  governance, report; products: model, agent, platform, protocol, pricing;
  usage: report, milestone; security: incident, cve, research, defense,
  standard.
- `subject` is a short slug for the thing (mcp-spec, a2a, openai, anthropic,
  ietf, okta ...). Reuse slugs that already exist in `data/events/`.
- `tags`: 1 to 5 lowercase slugs.

For every candidate you skip, give its url and a reason of a few words.

Return only the structured output.
