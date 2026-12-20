# OH！EDO！

江戸に流れ着いたよそ者が、町の騒動に巻き込まれながら、仕事・噂・人情・粋を通じて「町の顔役」になっていく町生活アドベンチャー。

## コア体験

**昨日の行動 → 翌日の噂 → NPCの態度変化 → 次の事件へ**

現在は、Day1の汲み取りからDay10の町内相談まで一続きで遊べます。

## 設計試作

[町を歩けば](docs/prototypes/edo-ties/walk.html) では、江戸の道を押して歩き、町人や通りすがりの飛脚に話しかけられます。源太の水汲みを手伝ったら、手間賃をもらうか、茶屋と源太を引き合わせるか選んでください。翌朝のお澄の頼みが変わります。町絵図から表通りの団子屋台に寄ると、三色団子を作れます。手間賃や縁を元手に自分の店を出す道もあります。

[八つの生き方と消えたお救い米](docs/prototypes/edo-ties/ikikata.md) を追加しました。右上の三本線から「身を立てる道」を開きます。商いの取り分を減らして帳簿を写すか、売り切って店を持つか。寺で聞いた証言をつなぎ、道場で覚えた足運びで証人を守ると、悪代官の後任にもなれます。すると今度は自分に菓子折りが届きます。

[縁から広がる共同事業](docs/prototypes/edo-ties/kyodo.md) では、商人と飛脚、道場と荷車の護衛、僧侶と役人の経験から、翌朝に町の人と新たな仕事を相談できます。稼ぎを伸ばすか、町を支えるかで看板と以降の仕事が変わります。設立した仕事は町の風景と縁の帳面に残ります。

[人生絵巻](docs/prototypes/edo-ties/jinsei.md) では、初仕事や屋台で知り合った人と花火の約束をします。十八歳で出会った相手と三十歳の夏をどう過ごすか。四十五歳の秋に出会う子をどう迎え、六十四歳の冬に町へ何を残すか。町歩きの三本線から開けます。最初の一巻を残したまま、別の相手ともう一つの人生も描けます。

[江戸で身を立てる九つの道](docs/prototypes/edo-ties/edo-rise.md) では、実在の人物や商家を手がかりに遊び方を整理しました。町歩きでは反物の切り売り、絵師を見つける版元、町を歩く測り手、試し畑から町の食を支える備え役を試せます。測った道に自分の見つけた絵師の絵を添え、道中図を刷ることもできます。

[江戸の一日](docs/prototypes/edo-ties/town.html) で「雨の三日間」を試せます。[設計案 0.3](docs/prototypes/edo-ties/OH-EDO-core-v03.md) は、生き方、町と季節、格・品位・位の違いを整理したものです。

[「縁の行方」設計帖 0.2](docs/prototypes/edo-ties/README.md) では、6〜13日目の仕事と人の縁を七組の見本で比較できます。公開版とは独立した試作で、本編の進行やセーブには影響しません。

## 実装済み

- Day1: 汲み取り仕事 + 4つの振る舞い
- Day2: 噂 / NPC反応 / 場所ごとの町の声
- Day2→3: 小火騒ぎ + Jev/Local Decision aftermath
- Day3: 火消し小屋、火消し頭、町内見回り
- Day4: NPC個別ミニエピソード + 春祭り準備
- Day5: 春祭り後の町の認知 / 五日間の歩み / 次章フック
- Day6: データ駆動の町イベント / 祭り後片づけ
- Day7: 井戸端の順番騒ぎ
- Day8: 商店通りの品不足
- Day9: 祭り明けの町内警戒
- Day10: 町内の大きな相談
- 評判タグによる会話 / イベントボーナス
- NPC関係値
- 噂履歴 / 寿命 / 評判タグ
- 成長ランク
- セーブ
- 横 / 縦レスポンシブ
- タッチD-pad + 話すボタン
- Jev失敗時 Local fallback
- Decisionログ
- CI / smoke check
- UI効果音 + 控えめなアンビエント音
- 音 ON/OFF 切り替え
- GitHub Pages workflow

## 操作

### PC
- 移動: 矢印 / WASD
- 話す・調べる: Space / E
- 会話送り: Space / Enter / 会話欄クリック

### スマホ / タッチ
- エリアタブで場所を移動
- NPC本人をタップ、または「話す」ボタン
- 会話 / 選択肢はタップ
- 画面上のデジタル方向パッドは表示しません

## 開発

```bash
npm install
npm run dev
npm run verify
```

`npm run verify` は test → typecheck → build → production smoke check を実行します。

## Jev

Jevは文章生成ではなく **State → Typed Decision** の判断層として利用します。

ブラウザは `VITE_JEV_PROXY_URL` のみを参照し、秘密鍵はサーバー環境の `JEV_API_KEY` に置きます。

未設定・通信失敗・不正レスポンス時は `LocalDecisionProvider` にフォールバックするため、Jevなしでもゲームは継続します。

Vercel互換サンプル: `api/jev-decision.js`

## 公開

GitHub Pages workflowを同梱しています。

想定公開URL:
https://b-w-hiroki.github.io/OH-EDO/

Pages上ではサーバーAPIがないため、別途Jev Proxyを設定しない場合はLocal Decisionで動作します。

## デザイン

- ライトなアニメ調
- 明るい配色
- 横/縦両対応
- 江戸らしさは富士山・城・刀だけでなく、長屋・井戸・火消し・桶・路地・仕事・噂など生活ディテールで表現

詳細:
- `docs/JEV_DECISION_ARCHITECTURE.md`
- `docs/RESPONSIVE_ART_GUIDE.md`
- `docs/HISTORICAL_NOTES.md`
- `docs/PROJECT_STATUS.md`


## Release QA

Release candidate QA is automated in `scripts/release-qa.mjs`.

- Chromium desktop 1600×900: Day1→Day10 through-play + all area world/dialog captures
- Chromium mobile 430×932: Day1→Day10 through-play + all area world/dialog captures
- WebKit iPhone-class 430×932: safe-area, horizontal overflow, touch target, and dialog interaction checks
- Save/progression flags, decision logs, and Jev/Local provider results are verified during the through-play
- The five scenic backgrounds use the mock-aligned spring Edo set, with per-area desktop/mobile staging tuned against viewport captures

The screenshot workflow uploads both the four baseline mock-comparison captures and release-QA captures.


## Five-day arc

The first playable arc now closes as one continuous loop:

Day1の初仕事 → Day2の噂 → 小火 → 火消し見回り → 春祭り → Day5の町の認知。

Day5では、NPCの呼び方・顔なじみ表示・町の小話・評判・成長ランクが、それまでの行動を受けて変化します。新しい独立システムではなく、既存の噂・関係値・評判・ランクを締めの演出へ接続しています。


## Release hardening

0.1.0-rc.3では、5日間アークの内容を変えずにリリース品質を上げています。

- versioned save + 旧セーブ自動移行
- Runtime Error Boundary
- PWA manifest / service worker
- iPhone standalone metadata
- 初回情景アセットのpreload
- focus-visible / touch操作改善
- 外部送信しないsessionStorageベースの進行メトリクス
- 旧セーブ移行をRelease QAで実ブラウザ検証

チェックリスト:
- `docs/RELEASE_CHECKLIST.md`
- `docs/PLAYTEST_CHECKLIST.md`


## Main branch after rc3

`release/0.1.0-rc3` keeps the five-day release candidate fixed.

`main` is the next-chapter line (`0.2.0-dev.2`) and now runs Day6〜Day10 through the generic town-event engine. New chapter work should extend that data-driven path rather than adding one-off screens directly into App.tsx.
