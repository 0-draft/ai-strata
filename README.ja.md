# AI strata

AI のプロダクト、その使われ方、セキュリティ上の出来事、そしてエージェントの認証・認可がどう変わってきたかを、日付付きで記録するリポジトリ。どの項目にも出典と、出典から写した引用が付いている。毎週、新しい項目が足される。

**サイト: <https://0-draft.github.io/ai-strata/ja/>** ([English](https://0-draft.github.io/ai-strata/))。README: [English](README.md)

## サイトで見られるもの

- **柱状図**: すべての項目を四半期とトラックごとに並べたもの。新しいものが上で、その四半期に起きたことが多いほど層が厚くなる。項目を押すと要約と引用が出る。
- **クライアント対応表**: どの AI クライアントが、リモート MCP サーバー、OAuth、DCR、CIMD などにいつから対応したか。日付のスライダーを動かすと、対応が広がっていく様子が見える。
- **数字**: 公表された数字の推移（ChatGPT の週間ユーザー数、開発者調査の結果、MCP SDK のダウンロード数など）。各点から元のページに飛べる。
- **週ごと**: その週に記録したものを 1 ページにまとめたもの。

## トラック

| トラック   | 入れるもの                                                                 |
| ---------- | -------------------------------------------------------------------------- |
| agent-auth | MCP の認可、A2A、エージェントに関する IETF と OpenID の仕様、各社の ID 製品 |
| products   | アシスタントやエージェントにできることを変えたモデルと製品のリリース       |
| usage      | 公開された調査と利用レポート                                               |
| security   | AI 製品とエージェントまわりのインシデント、CVE、研究、対策                 |

## 更新の流れ

```text
月曜     collect.ts      data/sources.yaml のフィードから候補を集める
         Claude          候補をイベント、対応表のセル、数値の点に仕分ける
         apply.ts        引用がページにないものを捨てる
                         -> draft のプルリクエスト。PR checks と Claude のレビューが走る
                         -> 人が出典を読んでマージ
日曜     verify.ts       すべての引用を確認し直す。消えていたら issue を立てる
push     deploy-pages    サイトをビルドして GitHub Pages に出す
```

npm のパッケージと固定した actions は Dependabot が更新する。毎週・四半期ごとに人がやることは [docs/upkeep.md](docs/upkeep.md) にまとめてある（英語）。

週次のジョブには `CLAUDE_CODE_OAUTH_TOKEN` シークレット（`claude setup-token` で作る）と、リポジトリ設定の "Allow GitHub Actions to create and approve pull requests" が必要。

## ローカルで動かす

```bash
npm ci
npm run validate          # data/ のスキーマ確認
npm run build             # validate のあと dist/ に静的ビルド
npm run preview           # dist/ を /ai-strata/ で配信
node scripts/verify.ts    # すべての出典を取りにいって引用を確認
```

## 項目を足す

`data/events/<track>.yaml` の末尾に追記する。

```yaml
- date: 2025-06-18
  track: agent-auth
  kind: spec
  subject: mcp-spec
  title_en: MCP spec 2025-06-18 makes MCP servers OAuth resource servers
  title_ja: MCP 仕様 2025-06-18 で MCP サーバーが OAuth のリソースサーバーになる
  summary_en: One or two sentences on what changed.
  summary_ja: 同じ内容を日本語で。
  source: https://modelcontextprotocol.io/specification/2025-06-18/changelog
  evidence: "5 to 20 words copied exactly from the source page"
  tags: [oauth, rfc9728]
```

トラックごとに使える `kind` は `npm run validate` が教えてくれる。プルリクエストでは、追加した引用に対して `verify.ts --diff` が走る。

## 構成

```text
data/events/       トラックごとに 1 つの YAML
data/series.yaml   /numbers/ の数値系列
data/matrix.yaml   /matrix/ のクライアント対応表
data/notes.yaml    柱状図の欄外の注記（四半期ごとに最大 1 つ）
data/sources.yaml  週次の収集で読むフィード
scripts/           validate、verify、collect、週次の下書き処理
src/               Astro のサイト
```

## ライセンス

[MIT](LICENSE)
