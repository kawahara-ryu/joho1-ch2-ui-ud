/**
 * 真・クソUI病棟 ＆ 宇宙UDクリニック — 共通テスト実戦演習＆全マシマシ (suite_exam.js)
 */
(function () {
    if (typeof LegoSuite === 'undefined') return;
    const sfx = (typeof LegoSoundEngine !== 'undefined') ? new LegoSoundEngine() : { playClick() {}, playSuccess() {}, playHarisen() {} };
    let bonusScore = 0;

    const suite = LegoSuite.create({
        appId: 'ch2-ui-ud',
        appTitle: '真・クソUI病棟 ＆ 宇宙UDクリニック',
        unitTitle: 'UI/UX・アフォーダンス・UD＆アクセシビリティ',
        shortUnit: 'UI/UX＆UD',
        chapter: 2,
        charName: '虚無ドクター猫',
        mascotSrc: './doctor_avatar.jpg',
        mascotQuote: 'UIは「接点」、UXは「体験全体」！バリアフリーは障壁除去、UDは最初から全員向けニャ！',
        passcode: '休日にゴロゴロしたい猫は全員だニャ',
        sound: sfx,
        getScore: () => bonusScore,
        addScore: (pts) => { bonusScore += pts; },
        jobLadder: [
            { minScore: 0, title: '時給1,100円 研修医猫' },
            { minScore: 800, title: 'クソUI摘出外科医' },
            { minScore: 1800, title: 'UD7原則 主任医師' },
            { minScore: 3000, title: '名誉コタツ宇宙院長' }
        ],
        epithets: ['ダークパターンを秒で解体する名医', 'UD7原則の完全体ドクター', 'アフォーダンスを見抜く眼科猫'],
        cramFormulas: [
            { head: '① UI（接点） vs UX（体験全体）', body: 'UI＝画面・ボタン・操作部など人と機器の接点 ／ UX＝使う前〜使用中〜使った後の満足感・体験全体！' },
            { head: '② アフォーダンス・シグニファイア・ダークパターン', body: '物の形が行動を誘う＝アフォーダンス ／ 操作手がかりの明示＝シグニファイア ／ 誤操作誘発＝ダークパターン！' },
            { head: '③ バリアフリー vs ユニバーサルデザイン(UD)', body: 'バリアフリー＝特定の障壁(段差等)を取り除く ／ UD＝年齢・障害・言語を問わず最初から誰でも使いやすい設計！' },
            { head: '④ ユーザビリティ ＆ アクセシビリティ', body: 'ユーザビリティ＝使いやすさ・効率 ／ アクセシビリティ＝障害の有無や環境を問わず情報へ到達できる度合い！' }
        ],
        diagnoseMistake: (q, txt) => {
            if (txt.includes('UI') || txt.includes('UX')) {
                return { id: 'uiux_mix', name: 'UI⇔UXごっちゃ症候群', tip: 'UI＝画面やボタンなどの「接点」、UX＝サービスを通じて得られる「体験全体」！' };
            }
            if (txt.includes('バリアフリー') || txt.includes('ユニバーサル')) {
                return { id: 'bf_ud_mix', name: 'バリアフリー⇔UD混同症候群', tip: 'すでにある障壁を除去＝バリアフリー、最初から全員が使える設計＝ユニバーサルデザイン(UD)！' };
            }
            return { id: 'ud_core', name: 'UD用語うっかり症候群', tip: 'アクセシビリティ（到達しやすさ）とダークパターン（悪質な誤操作誘導）を整理しよう！' };
        },
        problemSets: [
            {
                shortName: '類題1（基本）：UI/UX・アフォーダンス＆ダークパターン診断',
                badge: 'クソUI vs 優良UI比較モック・用語表（全7空欄）',
                rescueSteps: [
                    { head: 'STEP 1：UI vs UX', body: 'ボタン・画面など人と機械の接点＝<b>UI</b>、サービスを通じて得る満足・感動など体験全体＝<b>UX</b>！' },
                    { head: 'STEP 2：ダークパターン', body: '解約ボタンを極小・灰色にして誤タップで課金させるなど、利用者をだます悪質UI＝<b>ダークパターン</b>！' },
                    { head: 'STEP 3：ユーザビリティ', body: '迷わずミスなく効率よく操作できる「使いやすさ」＝<b>ユーザビリティ</b>！' }
                ],
                passageHtml: `
                    <p class="ls-passage-text">
                        アプリや機器の画面・ボタン・音声入力など、人間とコンピュータがやり取りする接点のことを <span class="ls-blank-chip" id="ls-chip-0">ア</span> といい、その製品やサービスを使う前・使っている最中・使った後まで含めて利用者が得る体験全体を <span class="ls-blank-chip" id="ls-chip-1">イ</span> という。
                    </p>

                    <div class="ls-figure-box">
                        <div class="ls-figure-title">🏥 図1：クソUI（［オ］）vs 優良UI の画面比較カルテ</div>
                        <div class="ls-img-figure">
                            <img src="./hero_clinic.jpg" alt="真・クソUI病棟" class="ls-img-thumb">
                            <div class="ls-fig-grid2" style="margin-top:0;">
                                <div class="ls-browser-mock">
                                    <div class="ls-browser-bar">❌ 悪質UI（［オ］）</div>
                                    <div class="ls-browser-body" style="font-size:0.72rem; text-align:left;">
                                        本当に退会をキャンセルしませんか？<br>
                                        <span style="display:inline-block; background:#22C55E; color:#052E16; padding:2px 6px; border-radius:4px; margin-top:4px;">はい（有料プラン継続!）</span>
                                        <span style="font-size:0.62rem; color:#64748B; margin-left:6px;">いいえ</span>
                                    </div>
                                </div>
                                <div class="ls-browser-mock" style="border-color:rgba(52,211,153,0.7);">
                                    <div class="ls-browser-bar">✅ 優良UI（高い［ウ］）</div>
                                    <div class="ls-browser-body" style="background:rgba(52,211,153,0.12); color:#ECFDF5; font-size:0.72rem; text-align:left;">
                                        有料プランを解約しますか？<br>
                                        <span style="display:inline-block; background:#EF4444; color:#FFF; padding:2px 6px; border-radius:4px; margin-top:4px;">解約する</span>
                                        <span style="display:inline-block; background:#334155; color:#FFF; padding:2px 6px; border-radius:4px; margin-left:4px;">戻る</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="ls-figure-box">
                        <div class="ls-figure-title">📋 表1：UI/UX設計の重要キーワード整理表</div>
                        <table class="ls-table">
                            <thead><tr><th>用語</th><th>意味・具体例</th></tr></thead>
                            <tbody>
                                <tr><td class="hl-blank">［ウ］</td><td>目的を迷わず効率的・快適に達成できる「使いやすさ」の度合い</td></tr>
                                <tr><td class="hl-blank">［エ］</td><td>取っ手は「引く」、平らな板は「押す」など環境や形が行動を促す性質</td></tr>
                                <tr><td class="hl-blank">［オ］</td><td>図1左のように誤操作や心理的不安を煽って意図しない課金・同意へ誘導するUI</td></tr>
                            </tbody>
                        </table>
                    </div>

                    <p class="ls-passage-text">
                        <strong>表1</strong>のとおり、機器の使いやすさを <span class="ls-blank-chip" id="ls-chip-2">ウ</span> 、物の形が自然と使い方を想起させる性質を <span class="ls-blank-chip" id="ls-chip-3">エ</span> （また「押す」などの視覚的な手がかりをシグニファイア）という。<strong>図1左</strong>のように二重否定や極小ボタンで誤タップを誘う悪質なUI設計は <span class="ls-blank-chip" id="ls-chip-4">オ</span> と呼ばれる。また、ボタンを立体的に見せたり色分けして直感的に操作できるようにする工夫は <span class="ls-blank-chip" id="ls-chip-5">カ</span> を高め、画面試作とユーザー評価を繰り返す開発手法を <span class="ls-blank-chip" id="ls-chip-6">キ</span> という。
                    </p>
                `,
                blanks: [
                    { label: 'ア', title: '空欄［ア］：人間とコンピュータがやり取りする画面・ボタン等の接点', opts: ['UI（ユーザインタフェース）', 'UX（ユーザエクスペリエンス）', 'AI（人工知能システム）', 'IP（インターネット規約）'], ans: 0, hint: 'User Interface（利用者の接点）の略称2文字！', exp: '画面・メニュー・ボタンなど人と機械の接点を <strong>UI（ユーザインタフェース）</strong> といいます。' },
                    { label: 'イ', title: '空欄［イ］：製品やサービスを通じて利用者が得る体験全体', opts: ['UX（ユーザエクスペリエンス）', 'UI（ユーザインタフェース）', 'OS（基本ソフトウェア）', 'UD（ユニバーサル設計）'], ans: 0, hint: 'User Experience（利用者の体験・満足感）の略称2文字！', exp: '利用前から利用後までの体験全体を <strong>UX（ユーザエクスペリエンス）</strong> といいます。' },
                    { label: 'ウ', title: '空欄［ウ］：迷わず効率的・快適に操作できる使いやすさ（表1）', opts: ['ユーザビリティ', 'アクセシビリティ', 'トレーサビリティ', 'セキュリティ性'], ans: 0, hint: 'Usability（使いやすさ・有効性・効率・満足度）！', exp: '目的を迷わず効率よく達成できる使いやすさを<strong>ユーザビリティ</strong>といいます。' },
                    { label: 'エ', title: '空欄［エ］：物の形状や性質が人の行動を自然と促すこと（表1）', opts: ['アフォーダンス', 'フィードバック', 'アルゴリズム法', 'エコーチェンバー'], ans: 0, hint: 'ドアの取っ手＝「引く」、カップの持ち手＝「握る」のように形が行動を誘う性質！', exp: '環境や物の形状が人に特定の行動を促す関係性を<strong>アフォーダンス</strong>といいます。' },
                    { label: 'オ', title: '空欄［オ］：図1左のように誤操作や心理を悪用して課金・同意させるUI', opts: ['ダークパターン', 'レスポンシブ型', 'ユニバーサル型', 'デザイン4原則'], ans: 0, hint: '利用者をだます「暗い（悪質な）パターン」！', exp: '利用者に不利な選択へ誘導する悪質なUI設計を<strong>ダークパターン</strong>といいます。' },
                    { label: 'カ', title: '空欄［カ］：直感的な操作手がかりを設けることで高まるもの', opts: ['直感的な理解と操作の正確さ', 'ファイル容量と消費電力', '誤タップの発生件数と課金額', '文字コードのバイト数上限'], ans: 0, hint: 'ボタンが見分けやすくなれば、迷いや操作ミスが減るよね！', exp: '適切なUI設計により<strong>直感的な理解と操作の正確さ</strong>（ユーザビリティ）が向上します。' },
                    { label: 'キ', title: '空欄［キ］：試作品（プロトタイプ）を作り利用者評価で改善する手法', opts: ['人間中心設計（プロトタイピング）', 'ウォーターフォール一発完成法', 'ランレングス圧縮アルゴリズム', 'モンテカルロ乱数試行手法'], ans: 0, hint: '使う人（人間）を中心に据えて試作→テスト→改善を繰り返す設計プロセス！', exp: '利用者視点で試作と評価を繰り返す手法を<strong>人間中心設計（プロトタイピング）</strong>といいます。' }
                ]
            },
            {
                shortName: '類題2（応用）：バリアフリー vs ユニバーサルデザイン＆アクセシビリティ',
                badge: 'BF vs UD比較表・CAPTCHA画像＆UDチェック図（全6空欄）',
                rescueSteps: [
                    { head: 'STEP 1：バリアフリー vs UD', body: '既存の障壁(段差など)を後から除く＝<b>バリアフリー</b> ／ 最初から年齢・障害を問わず全員向け＝<b>ユニバーサルデザイン(UD)</b>！' },
                    { head: 'STEP 2：アクセシビリティ', body: '障害の有無や端末環境に関わらず、誰でも情報やサービスへ到達・利用できる度合い！' },
                    { head: 'STEP 3：具体的なUD・配慮例', body: 'シャンプーのギザギザ(触覚)、動画の字幕、Webのalt属性・文字拡大・音声読上げ！' }
                ],
                passageHtml: `
                    <p class="ls-passage-text">
                        高齢者や障害のある人が生活するうえで妨げとなる物理的・制度的な障壁（バリア）を取り除く考え方を <strong>表1</strong> のとおり <span class="ls-blank-chip" id="ls-chip-0">ア</span> という。これに対し、年齢・性別・障害の有無・言語などにかかわらず、最初からできるだけ多くの人が公平に利用できるよう設計する考え方を <span class="ls-blank-chip" id="ls-chip-1">イ</span> という。
                    </p>

                    <div class="ls-figure-box">
                        <div class="ls-figure-title">♿ 表1：バリアフリー vs ユニバーサルデザイン（UD）比較表 ＆ 図1：Webアクセシビリティ実例</div>
                        <table class="ls-table" style="margin-bottom:6px;">
                            <thead><tr><th>考え方</th><th>対象とアプローチ</th><th>具体例</th></tr></thead>
                            <tbody>
                                <tr><td class="hl-blank">［ア］</td><td>特定の困難を持つ人のために既存の障壁を除去</td><td>階段へのスロープ後付け・点字ブロック設置</td></tr>
                                <tr><td class="hl-blank">［イ］</td><td>最初からすべての人が使いやすいよう設計（7原則）</td><td>シャンプー容器の刻み・自動ドア・多機能トイレ</td></tr>
                            </tbody>
                        </table>
                        <div class="ls-img-figure">
                            <img src="./captcha_cats.png" alt="画像認証CAPTCHAの例" class="ls-img-thumb">
                            <div class="ls-img-caption">
                                <strong>図1：Webの認証・情報到達性（［ウ］）</strong><br>
                                画像だけを見て選ぶ認証（CAPTCHA）は、目の不自由な人には操作困難な場合がある。<strong>音声認証の併設</strong>や画像の <code>［エ］</code> 属性・動画の<strong>字幕</strong>付与により、誰でも情報へ到達できる［ウ］を高める！
                            </div>
                        </div>
                    </div>

                    <p class="ls-passage-text">
                        Webサイトやアプリにおいて、障害の有無・年齢・利用環境にかかわらず誰もが情報へアクセスし利用できる度合いを <span class="ls-blank-chip" id="ls-chip-2">ウ</span> という。<strong>図1</strong>のように視覚障害者が音声読み上げソフトで画像内容を理解できるようHTMLに付けるのは <span class="ls-blank-chip" id="ls-chip-3">エ</span> 属性であり、聴覚障害者や音を出せない電車内の利用者にも有効な動画の配慮は <span class="ls-blank-chip" id="ls-chip-4">オ</span> の表示である。なお、<span class="ls-blank-ref" data-ref="1">イ</span> の7原則の1つ「うっかりミスを許容する」の具体例として最も適切なのは <span class="ls-blank-chip" id="ls-chip-5">カ</span> である。
                    </p>
                `,
                blanks: [
                    { label: 'ア', title: '空欄［ア］：既存の物理的・社会的な障壁を取り除く考え方（表1）', opts: ['バリアフリー', 'ユニバーサルデザイン', 'ダークパターン', 'パーソナライズ'], ans: 0, hint: '「障壁（Barrier）」を「無くす（Free）」考え方！', exp: '高齢者や障害者の障壁を取り除く考え方を<strong>バリアフリー</strong>といいます。' },
                    { label: 'イ', title: '空欄［イ］：最初からすべての人が使いやすいよう設計する考え方（表1）', opts: ['ユニバーサルデザイン', 'バリアフリー改修', 'クローズドデザイン', 'アフォーダンス設計'], ans: 0, hint: '普遍的（Universal＝すべての人向け）な設計！7原則が有名！', exp: '年齢・障害・言語を問わず最初から誰でも使える設計を<strong>ユニバーサルデザイン（UD）</strong>といいます。' },
                    { label: 'ウ', title: '空欄［ウ］：障害の有無や環境を問わず情報へ到達・利用できる度合い', opts: ['アクセシビリティ', 'トレーサビリティ', 'ポータビリティ性', 'スケーラビリティ'], ans: 0, hint: '情報へ「アクセスできる（Access + ability）」度合い！', exp: '誰もが支障なく情報へアクセス・利用できる度合いを<strong>アクセシビリティ</strong>といいます。' },
                    { label: 'エ', title: '空欄［エ］：音声読み上げのために画像タグへ記述する属性（図1）', opts: ['alt', 'href', 'font', 'bold'], ans: 0, hint: '画像の代替テキスト（Alternative）を指定するHTML属性！', exp: '<strong>alt</strong> 属性に画像の説明を書くことでスクリーンリーダーが読み上げられます。' },
                    { label: 'オ', title: '空欄［オ］：聴覚障害者や音声OFF環境でも動画内容が伝わる配慮', opts: ['字幕（キャプション）', '極小フォント化', '激しい点滅演出', '自動再生の強制'], ans: 0, hint: '話し言葉や効果音をテキストで画面下に表示する機能！', exp: '<strong>字幕（キャプション）</strong>を付けることで聴覚障害者にも音を出せない人にも伝わります。' },
                    { label: 'カ', title: '空欄［カ］：UD7原則「うっかりミスを許容する」の具体例', opts: ['削除前の確認画面や「元に戻す」機能', '一度押したら二度と戻せない送信ボタン', 'ボタンの説明文字をすべて消した画面', '時間制限を3秒だけにした入力フォーム'], ans: 0, hint: '間違えて押してしまってもすぐやり直せる安全な仕組み！', exp: '<strong>削除前の確認ダイアログや「元に戻す（Undo）」機能</strong>はUDのミス許容原則の代表例です！' }
                ]
            }
        ],
        redPenCases: [
            {
                id: 'ui-rp1', tab: '答案1：バリアフリーとUD', student: '🐱 虚無ドクター猫の答案',
                intro: 'バリアフリーとユニバーサルデザインの定義が逆になっているニャ！<strong>間違い箇所をタップ</strong>せよ！',
                segments: [
                    { text: '誰もが使いやすい社会を作るにはバリアフリーとUDの考え方が大切ニャ。', isWrong: false },
                    { text: '障害のある人だけを対象に専用の道具を作ることをユニバーサルデザイン（UD）と呼ぶニャ！', isWrong: true },
                    { text: 'シャンプーの側面のギザギザは目をつぶっていても見分けられるUDの代表例ニャ。', isWrong: false }
                ],
                tsukkomiPrompt: '🖍️ UDの本当の意味をビシッと教えよう！',
                tsukkomiOpts: ['UDは障害の有無や年齢を問わず「最初からすべての人」向けだよ！', 'UDは英語が読める人だけを対象にした専用デザインだよ！', 'UDは既存の階段に後からスロープを足すことだけを指すよ！'],
                tsukkomiAns: 0,
                diag: { id: 'bf_ud_mix', name: 'バリアフリー⇔UD混同症候群', tip: '最初からすべての人が公平に使える設計＝ユニバーサルデザイン（UD）！' },
                exp: 'UDは特定の人専用ではなく、<strong>障害の有無・年齢・言語を問わず最初からすべての人が使いやすい設計</strong>です！'
            },
            {
                id: 'ui-rp2', tab: '答案2：UIとUXの違い', student: '🐱 見習い看護猫の答案',
                intro: 'UIとUXの役割を混同しているニャ！<strong>間違い箇所をタップ</strong>せよ！',
                segments: [
                    { text: 'スマホアプリのボタン配置や文字の大きさなど人と機器の接点がUIニャ。', isWrong: false },
                    { text: '一方、UXとはアプリの画面に表示されるアイコンの色や形だけを指す言葉ニャ！', isWrong: true },
                    { text: '使いやすいUIを整えることで、結果的により良いUXを生み出せるニャ。', isWrong: false }
                ],
                tsukkomiPrompt: '🖍️ UXの正しい範囲を教えよう！',
                tsukkomiOpts: ['UXはサービスを使う前〜使用中〜利用後の「体験全体」だよ！', 'UXはコンピュータ内部のCPU処理速度だけを指す言葉だよ！', 'UXは利用者をだまして課金させる悪質ボタンのことだよ！'],
                tsukkomiAns: 0,
                diag: { id: 'uiux_mix', name: 'UI⇔UXごっちゃ症候群', tip: 'UI＝接点（画面・ボタン）、UX＝サービスを通じて得られる体験全体！' },
                exp: '<strong>UX（ユーザエクスペリエンス）</strong>は見た目だけでなく、利用を通じて得られる体験全体を指します！'
            },
            {
                id: 'ui-rp3', tab: '答案3：ダークパターン', student: '🐱 課金誘導猫の答案',
                intro: 'ダークパターンを良い設計と勘違いしているニャ！<strong>間違い箇所をタップ</strong>せよ！',
                segments: [
                    { text: '解約ボタンを極端に小さく灰色にして隠し、有料継続ボタンだけを巨大に光らせる手法があるニャ。', isWrong: false },
                    { text: 'このように誤タップで契約を増やす工夫は、優れたユニバーサルデザインとして推奨されるニャ！', isWrong: true },
                    { text: '良いUIでは利用者が意図どおりに安全に操作できるよう明確な選択肢を示すニャ。', isWrong: false }
                ],
                tsukkomiPrompt: '🖍️ 悪質UIの名前を突きつけろ！',
                tsukkomiOpts: ['利用者をだます悪質な「ダークパターン」で絶対にNGだよ！', 'それは「アフォーダンス」の最も理想的な成功例だよ！', 'それは「カラーUD」の7原則の1番目に書かれているよ！'],
                tsukkomiAns: 0,
                diag: { id: 'ud_core', name: 'ダークパターン容認症候群', tip: '利用者の誤操作や不安を煽って不利な選択へ誘導する手法は悪質な「ダークパターン」！' },
                exp: '誤タップで課金・同意させる悪質設計は<strong>ダークパターン</strong>と呼ばれ、法規制や是正の対象です！'
            }
        ],
        generateSpeedQ: () => {
            const pool = [
                { tag: 'UI/UX', text: '画面・ボタンなど人間とコンピュータの「接点」を表す2文字は？', o: ['UI', 'UX', 'UD', 'OS'], a: 0 },
                { tag: 'UI/UX', text: 'サービスを通じて利用者が得る「体験全体」を表す2文字は？', o: ['UX', 'UI', 'IP', 'AI'], a: 0 },
                { tag: '悪質UI', text: '解約ボタンを隠すなど誤操作で課金へ誘導する悪質UI設計は？', o: ['ダークパターン', 'アフォーダンス', 'ユニバーサル設計', 'プロトタイピング'], a: 0 },
                { tag: 'UD', text: '年齢・障害・言語を問わず最初からすべての人が使いやすい設計は？', o: ['ユニバーサルデザイン', 'バリアフリー改修', 'ステルスマーケ', 'デジタルデバイド'], a: 0 },
                { tag: '配慮', text: '障害の有無や環境を問わず情報へ到達・利用できる度合いは？', o: ['アクセシビリティ', 'フレームレート', 'ビットレート', '圧縮率'], a: 0 },
                { tag: '認知心理', text: '取っ手は引く・平らな板は押すなど物の形が行動を促す性質は？', o: ['アフォーダンス', 'フィードバック', 'エコーチェンバー', 'フィルターバブル'], a: 0 }
            ];
            const p = pool[Math.floor(Math.random() * pool.length)];
            const ansTxt = p.o[p.a];
            const sh = [...p.o].sort(() => Math.random() - 0.5);
            return { tag: p.tag, text: p.text, opts: sh, ans: sh.indexOf(ansTxt) };
        },
        projectorQuestions: [
            { badge: 'LIVE Q1 // UIとUX', q: 'ボタンの配置や画面の見た目など「人と機械の接点」を指すのは？', choices: ['① UI', '② UX', '③ OS', '④ IP'], ans: 0, exp: 'UI＝接点、UX＝サービスを通じた体験全体！' },
            { badge: 'LIVE Q2 // 悪質UI', q: '解約ボタンを極小・灰色にして誤タップで課金継続させる手口は？', choices: ['① アフォーダンス', '② ダークパターン', '③ シグニファイア', '④ バリアフリー'], ans: 1, exp: '利用者をだます悪質なUI設計＝ダークパターン！' },
            { badge: 'LIVE Q3 // UDの例', q: 'シャンプー容器の側面のギザギザ（触覚識別）は何の代表例？', choices: ['① ユニバーサルデザイン', '② ダークパターン', '③ フィルターバブル', '④ ステマ広告'], ans: 0, exp: '視覚障害者だけでなく目を閉じて洗髪する全員に便利な「ユニバーサルデザイン」！' },
            { badge: 'LIVE Q4 // アクセシビリティ', q: '障害の有無を問わず誰もがWeb情報へ到達・利用できる度合いは？', choices: ['① アクセシビリティ', '② ポート番号', '③ サンプリング', '④ リテラシー'], ans: 0, exp: 'Webアクセシビリティ（alt属性・字幕・キーボード操作対応等）！' },
            { badge: 'LIVE Q5 // ミス許容', q: 'UD7原則の「うっかりミスを許容する」の代表例はどれ？', choices: ['① 削除前の確認画面', '② 確認なし即データ消去', '③ 文字を極小化', '④ 色だけで警告'], ans: 0, exp: '確認ダイアログや「元に戻す(Undo)」でうっかりミスから救済！' }
        ]
    });

    window.appExamSuite = suite;
    window.addEventListener('DOMContentLoaded', () => {
        document.getElementById('btn-suite-mock')?.addEventListener('click', () => suite.openMock());
        document.getElementById('btn-suite-hub')?.addEventListener('click', () => suite.openHub());
    });
})();
