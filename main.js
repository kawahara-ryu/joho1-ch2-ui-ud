/**
 * （2章体験型）真・クソUI病棟 ＆ 宇宙UDクリニック — 超進化全マシマシ本体ロジック (main.js)
 */
(function () {
    'use strict';

    const DATA = window.CLINIC_DATA;
    const STORAGE_KEY = 'ch2_kusoui_clinic_mashimashi_v2';

    const sound = new window.LegoSoundEngine({
        bgmTitleSrc: './bgm_title.mp3',
        bgmMainSrc: './bgm_main.mp3',
        titleVol: 0.28,
        mainVol: 0.25
    });

    function loadSave() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const p = JSON.parse(raw);
                return {
                    stars: p.stars || {},
                    bestExamSec: p.bestExamSec || null,
                    blitzBest: p.blitzBest || 0,
                    ngFound: Array.isArray(p.ngFound) ? p.ngFound : []
                };
            }
        } catch (e) {}
        return { stars: {}, bestExamSec: null, blitzBest: 0, ngFound: [] };
    }
    const save = loadSave();
    function persistSave() {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(save)); } catch (e) {}
        refreshTitleStats();
    }

    let activeScene = 'title';
    const completedStages = new Set();
    let liveRating = 48.0;
    let liveCombo = 0;
    let liveBpm = 72;
    const sessionStats = {
        mistakesByStage: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        usedSimCount: 0,
        didSurgery: 0,
        didMenuBench: false,
        menuSpeedup: null,
        maxBpm: 72,
        lastExamSec: 0
    };

    function shuffled(arr) {
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    }

    // 安全な日本語音声読み上げ（Web Speech API・消音時は自動で無音）
    function cancelVoice() {
        try {
            if (window.speechSynthesis && window.speechSynthesis.cancel) window.speechSynthesis.cancel();
        } catch (e) {}
    }
    function speakJa(text) {
        if (sound.isMuted) return;
        try {
            if (!window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') return;
            window.speechSynthesis.cancel();
            const u = new SpeechSynthesisUtterance(text);
            u.lang = 'ja-JP';
            u.rate = 1.15;
            window.speechSynthesis.speak(u);
        } catch (e) {}
    }

    // ==================== リアルタイム「イライラ心電図（ECG）」Canvas ====================
    let ecgPhase = 0;
    const ecgCanvas = document.getElementById('ecg-canvas');
    function drawEcgLoop() {
        if (ecgCanvas) {
            const ctx = ecgCanvas.getContext('2d');
            if (ctx) {
                const W = ecgCanvas.width;
                const H = ecgCanvas.height;
                ctx.fillStyle = '#040914';
                ctx.fillRect(0, 0, W, H);
                const isHigh = liveBpm >= 115;
                ctx.strokeStyle = isHigh ? '#FB7185' : '#5EEAD4';
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                const speed = (liveBpm / 60) * 0.22;
                for (let x = 0; x < W; x += 2) {
                    const t = ((x / W) * 2.2 + ecgPhase) % 1;
                    let dy = 0;
                    if (t > 0.35 && t < 0.42) dy = -2.5;
                    else if (t >= 0.42 && t < 0.47) dy = 3.5;
                    else if (t >= 0.47 && t < 0.53) dy = isHigh ? -10 : -8.5;
                    else if (t >= 0.53 && t < 0.58) dy = 5;
                    else if (t >= 0.65 && t < 0.74) dy = -2;
                    const y = H / 2 + dy;
                    if (x === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                }
                ctx.stroke();
                ecgPhase = (ecgPhase + speed * 0.08) % 1;
            }
        }
        requestAnimationFrame(drawEcgLoop);
    }
    requestAnimationFrame(drawEcgLoop);

    function adjustBpm(delta) {
        liveBpm = Math.max(66, Math.min(178, liveBpm + delta));
        if (liveBpm > sessionStats.maxBpm) sessionStats.maxBpm = liveBpm;
        const bEl = document.getElementById('live-bpm');
        if (bEl) {
            bEl.textContent = String(Math.round(liveBpm));
            if (bEl.parentElement) bEl.parentElement.classList.toggle('high', liveBpm >= 115);
        }
    }

    // ==================== 病棟実況ライブバー＆ハート ====================
    function spawnHeart(emoji = '💚') {
        const layer = document.getElementById('live-heart-layer');
        if (!layer) return;
        const span = document.createElement('span');
        span.className = 'float-heart';
        span.textContent = emoji;
        span.style.right = `${Math.floor(Math.random() * 28)}px`;
        layer.appendChild(span);
        setTimeout(() => span.remove(), 1150);
    }

    function pushLiveEvent(kind, customText) {
        const pool = DATA.liveComments[kind] || DATA.liveComments.idle;
        const msg = customText || pool[Math.floor(Math.random() * pool.length)];
        if (kind === 'good' || kind === 'combo' || kind === 'sim' || kind === 'surgery' || kind === 'clear') {
            liveCombo++;
            liveRating = Math.min(99.9, +(liveRating + (liveCombo >= 4 ? 3.8 : 2.1)).toFixed(1));
            adjustBpm(-10);
            spawnHeart(kind === 'surgery' ? '✨' : (liveCombo >= 5 ? '🔥' : '💚'));
        } else if (kind === 'wrong') {
            liveCombo = 0;
            liveRating = Math.max(12.0, +(liveRating - 2.2).toFixed(1));
            adjustBpm(+22);
        } else if (kind === 'disaster') {
            liveCombo = 0;
            adjustBpm(+36);
            spawnHeart('💓');
        }
        const rEl = document.getElementById('live-rating');
        const cEl = document.getElementById('live-combo');
        const mEl = document.getElementById('live-chat-msg');
        if (rEl) rEl.textContent = `${liveRating.toFixed(1)}%`;
        if (cEl) cEl.textContent = String(liveCombo);
        if (mEl) mEl.textContent = msg;
    }

    function refreshTitleStats() {
        const starCount = Object.keys(save.stars).filter((k) => save.stars[k]).length;
        const stEl = document.getElementById('stat-stars');
        const btEl = document.getElementById('stat-best-time');
        const blEl = document.getElementById('stat-blitz-best');
        const ngEl = document.getElementById('stat-ng-count');
        const hdrNg = document.getElementById('hdr-ng-cnt');
        if (stEl) stEl.textContent = `${starCount} / 5`;
        if (btEl) btEl.textContent = save.bestExamSec ? `${save.bestExamSec.toFixed(1)}秒` : '--';
        if (blEl) blEl.textContent = `${save.blitzBest} pts`;
        if (ngEl) ngEl.textContent = `${save.ngFound.length} / 4`;
        if (hdrNg) hdrNg.textContent = `${save.ngFound.length}/4`;
        for (let i = 1; i <= 5; i++) {
            const rm = document.getElementById(`rm-star-${i}`);
            if (rm) rm.textContent = save.stars[i] ? '★' : '';
        }
    }

    function unlockNgDisaster(ngId, showModal = true) {
        const ng = DATA.ngGallery[ngId];
        if (!ng) return;
        sound.playAlert();
        if (!save.ngFound.includes(ngId)) {
            save.ngFound.push(ngId);
            persistSave();
        }
        pushLiveEvent('disaster');
        if (!showModal) return;

        const modal = document.getElementById('modal-disaster');
        const badge = document.getElementById('dis-badge');
        const title = document.getElementById('dis-title');
        const pTitle = document.getElementById('dis-preview-title');
        const pBody = document.getElementById('dis-preview-body');
        const lesson = document.getElementById('dis-lesson');
        const unlock = document.getElementById('dis-ng-unlock');
        if (badge) badge.textContent = ng.badge;
        if (title) title.textContent = ng.title;
        if (pTitle) pTitle.textContent = ng.previewTitle;
        if (pBody) pBody.innerHTML = ng.previewHtml;
        if (lesson) lesson.textContent = ng.lesson;
        if (unlock) unlock.textContent = `🕵️ やらかし図鑑に記録！（現在 ${save.ngFound.length} / 4 制覇）`;
        if (modal) modal.classList.remove('hidden');
    }

    // ==================== 画面切替 ====================
    const screens = {
        title: document.getElementById('screen-title'),
        1: document.getElementById('screen-stage1'),
        2: document.getElementById('screen-stage2'),
        3: document.getElementById('screen-stage3'),
        4: document.getElementById('screen-stage4'),
        5: document.getElementById('screen-stage5'),
        blitz: document.getElementById('screen-blitz'),
        result: document.getElementById('screen-result')
    };
    const stageNav = document.getElementById('stage-nav');
    const secretHam = document.getElementById('btn-secret-hamburger');

    function showScreen(key) {
        stopBlitzTimer();
        stopExamTimer();
        stopTableReadAnim();
        stopBenchTimer();
        cancelVoice();
        if (secretHam) secretHam.classList.add('hidden');
        Object.values(screens).forEach((s) => { if (s) s.classList.remove('active'); });
        if (screens[key]) screens[key].classList.add('active');

        if (key === 'title') {
            activeScene = 'title';
            if (stageNav) stageNav.classList.add('hidden');
            sound.playBgm('title');
            refreshTitleStats();
        } else {
            activeScene = 'main';
            if (stageNav) stageNav.classList.remove('hidden');
            sound.playBgm('main');
        }

        document.querySelectorAll('.stage-pill').forEach((btn) => {
            const st = btn.dataset.stage;
            btn.classList.toggle('active', String(key) === st);
            btn.classList.toggle('done', completedStages.has(Number(st)));
        });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function goToStage(key) {
        showScreen(key);
        if (key === 1) initStage1(0);
        else if (key === 2) initStage2(0);
        else if (key === 3) initStage3(0);
        else if (key === 4) initStage4();
        else if (key === 5) initStage5(null);
        else if (key === 'blitz') initBlitz('all');
    }

    const btnAudio = document.getElementById('btn-audio');
    if (btnAudio) btnAudio.addEventListener('click', () => sound.toggleMute(btnAudio, activeScene));
    const btnHome = document.getElementById('btn-home');
    if (btnHome) btnHome.addEventListener('click', () => { sound.playClick(); showScreen('title'); });

    document.querySelectorAll('.stage-pill').forEach((btn) => {
        btn.addEventListener('click', () => {
            sound.playClick();
            goToStage(btn.dataset.stage === 'blitz' ? 'blitz' : Number(btn.dataset.stage));
        });
    });
    document.querySelectorAll('.rm-chip[data-jump]').forEach((btn) => {
        btn.addEventListener('click', () => { sound.playClick(); goToStage(Number(btn.dataset.jump)); });
    });

    const btnStartAll = document.getElementById('btn-start-all');
    if (btnStartAll) btnStartAll.addEventListener('click', () => { sound.playClick(); goToStage(1); });
    const btnJumpExam = document.getElementById('btn-jump-exam');
    if (btnJumpExam) btnJumpExam.addEventListener('click', () => { sound.playClick(); goToStage(5); });
    const btnStartBlitz = document.getElementById('btn-start-blitz');
    if (btnStartBlitz) btnStartBlitz.addEventListener('click', () => { sound.playClick(); goToStage('blitz'); });

    // ==================== STAGE 1: 伝説のクソUI病棟 6つの罠＋神UI整形手術 ====================
    let s1Idx = 0;
    let s1TrapCleared = false;
    let s1FakeClicks = 0;

    function initStage1(idx) {
        if (idx === 0) sessionStats.mistakesByStage[1] = 0;
        s1Idx = idx;
        s1TrapCleared = false;
        s1FakeClicks = 0;

        const trap = DATA.stage1Traps[idx];
        const titleEl = document.getElementById('s1-trap-title');
        const progEl = document.getElementById('s1-progress');
        const instEl = document.getElementById('s1-instruction');
        const arena = document.getElementById('s1-arena');
        const expBox = document.getElementById('s1-exp-box');
        const fb = document.getElementById('s1-feedback-text');

        if (titleEl) titleEl.textContent = trap.stepLabel;
        if (progEl) progEl.textContent = `罠 ${idx + 1} / ${DATA.stage1Traps.length}`;
        if (instEl) instEl.textContent = trap.instruction;
        if (expBox) expBox.classList.add('hidden');
        if (secretHam) secretHam.classList.toggle('hidden', trap.type !== 'hamburger_menu');
        if (!arena) return;
        arena.innerHTML = '';

        if (trap.type === 'visual_hierarchy') {
            if (fb) fb.textContent = '巨大な赤ボタンに吸い込まれそうニャ…本当に押したい「ナースコール」をよく探すニャ！';
            const b1 = document.createElement('button');
            b1.type = 'button';
            b1.className = 'kuso-huge-red';
            b1.id = 'btn-kuso-donate';
            b1.textContent = '💖 病院へ寄付する（¥10,000）';
            b1.addEventListener('click', () => {
                if (s1TrapCleared) return;
                sessionStats.mistakesByStage[1]++;
                unlockNgDisaster('donate_trap');
            });

            const b2 = document.createElement('button');
            b2.type = 'button';
            b2.className = 'kuso-huge-green';
            b2.textContent = '👑 VIP個室にアップグレード（月額¥98,000）';
            b2.addEventListener('click', () => {
                if (s1TrapCleared) return;
                sound.playHarisen();
                sessionStats.mistakesByStage[1]++;
                pushLiveEvent('wrong');
                if (fb) fb.textContent = 'それは課金ボタンニャ！右下にこっそり隠れた小さなグレーボタンを探すニャ！';
            });

            const b3 = document.createElement('button');
            b3.type = 'button';
            b3.className = 'kuso-tiny-grey';
            b3.id = 'btn-kuso-nurse';
            b3.textContent = 'ナースコール';
            b3.addEventListener('click', () => completeStage1Trap(trap));
            arena.append(b1, b2, b3);

        } else if (trap.type === 'captcha') {
            if (fb) fb.textContent = '伝説の主観的すぎるセキュリティニャ！「休日にゴロゴロしたい気分のネコ」って…何匹選ぶのが正解ニャ？';
            const card = document.createElement('div');
            card.className = 'captcha-card';
            card.innerHTML = `
                <div class="captcha-hdr">
                    <small>すべての画像を選択してください：</small>
                    <strong>休日にゴロゴロしたい気分のネコ</strong>
                </div>
                <div class="captcha-stage">
                    <img src="./captcha_cats.png" alt="9匹の脱力ネコCAPTCHA画像" class="captcha-img">
                    <div class="captcha-grid" id="captcha-grid"></div>
                </div>
                <div class="captcha-footer">
                    <span class="captcha-cnt" id="captcha-cnt">選択中：0 / 9匹</span>
                    <button type="button" class="captcha-verify-btn" id="btn-captcha-verify">確認</button>
                </div>
            `;
            arena.appendChild(card);

            const grid = card.querySelector('#captcha-grid');
            const cntEl = card.querySelector('#captcha-cnt');
            for (let i = 0; i < 9; i++) {
                const cell = document.createElement('button');
                cell.type = 'button';
                cell.className = 'captcha-cell';
                cell.dataset.catIdx = String(i);
                cell.setAttribute('aria-label', `ネコ画像 ${i + 1}`);
                cell.addEventListener('click', () => {
                    if (s1TrapCleared) return;
                    sound.playClick();
                    cell.classList.toggle('selected');
                    const n = grid.querySelectorAll('.selected').length;
                    if (cntEl) cntEl.textContent = `選択中：${n} / 9匹`;
                });
                grid.appendChild(cell);
            }

            const verifyBtn = card.querySelector('#btn-captcha-verify');
            if (verifyBtn) {
                verifyBtn.addEventListener('click', () => {
                    if (s1TrapCleared) return;
                    const n = grid.querySelectorAll('.selected').length;
                    if (n === 9) {
                        completeStage1Trap(trap);
                    } else {
                        sessionStats.mistakesByStage[1]++;
                        unlockNgDisaster('captcha_swamp');
                        if (fb) fb.textContent = `惜しい！現在 ${n}匹選択中ニャ…ヒント：ネコはみんな休日にゴロゴロしたいのでは？（9匹ぜんぶ選ぶニャ！）`;
                    }
                });
            }

        } else if (trap.type === 'dark_pattern') {
            if (fb) fb.textContent = '怪しい「液体化治験」に同意させようとしてるワン！一番下の極小リンクを見逃すなワン！';
            const box = document.createElement('div');
            box.className = 'dp-box';
            box.innerHTML = `
                <button type="button" class="dp-btn-main" id="dp-bad-1">✨ 今すぐ同意して液体化治験に参加する！</button>
                <button type="button" class="dp-btn-sub" id="dp-bad-2">📄 利用規約（420ページ）を読んでから同意する</button>
                <button type="button" class="dp-hidden-link" id="dp-good">同意しない</button>
            `;
            arena.appendChild(box);
            box.querySelector('#dp-bad-1').addEventListener('click', () => {
                sound.playHarisen(); sessionStats.mistakesByStage[1]++; pushLiveEvent('wrong');
                if (fb) fb.textContent = 'うわっ治験に同意してしまったニャ！下のうっすい「同意しない」を押すニャ！';
            });
            box.querySelector('#dp-bad-2').addEventListener('click', () => {
                sound.playHarisen(); sessionStats.mistakesByStage[1]++; pushLiveEvent('wrong');
                if (fb) fb.textContent = 'それも結局「同意する」ボタンニャ！下に隠れた極小リンクを探すニャ！';
            });
            box.querySelector('#dp-good').addEventListener('click', () => completeStage1Trap(trap));

        } else if (trap.type === 'double_negative') {
            if (fb) fb.textContent = '教科書p.47の二重否定バグだワン！まず赤い偽ダイアログを押して混乱を体験してもOK、下の処方ボタンで直して突破だワン！';
            const wrap = document.createElement('div');
            wrap.className = 'dneg-wrap';
            wrap.innerHTML = `
                <div class="dneg-bad-dialog">
                    <strong>⚠️ クソUI確認ダイアログ（やらかし体験OK）</strong>
                    <p style="margin:6px 0 0;font-weight:800;">「退院予約をキャンセルしますか？」</p>
                    <div class="dneg-bad-btns">
                        <button type="button" id="dneg-bad-ok">OK</button>
                        <button type="button" id="dneg-bad-cancel">キャンセル</button>
                    </div>
                </div>
                <div class="dneg-fix-choices" id="dneg-fix-choices">
                    <div style="font-weight:900;color:var(--teal);font-size:0.86rem;">🔧 正しいUI改善案を選んでこの罠を治療せよ：</div>
                </div>
            `;
            arena.appendChild(wrap);
            wrap.querySelector('#dneg-bad-cancel').addEventListener('click', () => unlockNgDisaster('double_negative'));
            wrap.querySelector('#dneg-bad-ok').addEventListener('click', () => unlockNgDisaster('double_negative'));

            const fixOpts = shuffled([
                { text: '「はい（予約を取り消す）」「いいえ（予約を続ける）」にする', ok: true },
                { text: '「キャンセルしないことをキャンセルする」へ丁寧に書き換える', ok: false },
                { text: 'ボタンの文字を両方とも記号だけにして、押してから結果を見せる', ok: false }
            ]);
            const list = wrap.querySelector('#dneg-fix-choices');
            fixOpts.forEach((opt) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'fix-opt-btn';
                btn.dataset.ok = opt.ok ? '1' : '0';
                btn.textContent = opt.text;
                btn.addEventListener('click', () => {
                    if (s1TrapCleared) return;
                    if (opt.ok) { btn.classList.add('correct'); completeStage1Trap(trap); }
                    else {
                        sound.playHarisen(); sessionStats.mistakesByStage[1]++; pushLiveEvent('wrong');
                        btn.classList.add('wrong');
                        if (fb) fb.textContent = '余計に意味不明になったワン！二重否定をやめて具体的な動詞を書くワン！';
                    }
                });
                list.appendChild(btn);
            });

        } else if (trap.type === 'hamburger_menu') {
            if (fb) fb.textContent = '真ん中の偽ボタンは無限確認ループの罠ニャ！画面右上のヘッダーにこっそり出た「☰」を押すニャ！';
            const fakeBtn = document.createElement('button');
            fakeBtn.type = 'button';
            fakeBtn.className = 'kuso-huge-red';
            fakeBtn.textContent = '🚪 退院手続きをする';
            const loopMsg = document.createElement('div');
            loopMsg.className = 'fake-loop-msg hidden';
            const drawer = document.createElement('div');
            drawer.className = 'secret-menu-drawer hidden';
            drawer.id = 'secret-drawer';
            drawer.innerHTML = `
                <p style="margin:0 0 8px;font-weight:900;">🍔 隠されていたメニューの中身を発見！</p>
                <button type="button" class="btn-primary-glow" id="btn-real-discharge">🎉 本当の退院手続きを実行する！</button>
            `;
            const loopTexts = [
                '本当に退院しますか？（1回目）',
                '本当に本当によろしいですね？（2回目）',
                'エラー：確認しすぎてタイムアウトしました！右上の「☰」を探してニャ！'
            ];
            fakeBtn.addEventListener('click', () => {
                if (s1TrapCleared) return;
                sound.playHarisen(); sessionStats.mistakesByStage[1]++; pushLiveEvent('wrong');
                loopMsg.textContent = loopTexts[Math.min(s1FakeClicks, loopTexts.length - 1)];
                loopMsg.classList.remove('hidden');
                s1FakeClicks++;
            });
            drawer.querySelector('#btn-real-discharge').addEventListener('click', () => completeStage1Trap(trap));
            arena.append(fakeBtn, loopMsg, drawer);

            if (secretHam) {
                secretHam.onclick = () => {
                    sound.playLightOn();
                    drawer.classList.remove('hidden');
                    if (fb) fb.textContent = '見つけたニャ！「本当の退院手続き」を押して次へ進むニャ！';
                };
            }

        } else if (trap.type === 'runaway_button') {
            if (fb) fb.textContent = '最後のボーナス罠ニャ！逃げる退院ボタンを3回タップして息切れさせるニャ！（心電図に注目！）';
            const box = document.createElement('div');
            box.className = 'runaway-arena';
            const status = document.createElement('div');
            status.className = 'runaway-status';
            status.id = 'runaway-status';
            status.textContent = '💨 退院ボタンがウズウズしています…押してみよう！';
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'btn-runaway';
            btn.id = 'btn-runaway';
            btn.textContent = '🏃 退院を確定する！';

            const coords = [
                { left: '34%', top: '48%' },
                { left: '56%', top: '26%' },
                { left: '10%', top: '62%' },
                { left: '30%', top: '48%' }
            ];
            let dodgeCount = 0;
            btn.style.left = coords[0].left;
            btn.style.top = coords[0].top;

            btn.addEventListener('click', () => {
                if (s1TrapCleared) return;
                if (dodgeCount < 3) {
                    dodgeCount++;
                    btn.style.left = coords[dodgeCount].left;
                    btn.style.top = coords[dodgeCount].top;
                    if (dodgeCount === 1) {
                        unlockNgDisaster('runaway_trap', false); // テンポ重視でモーダル遮断せず図鑑へ即登録＋心拍スパイク！
                        status.textContent = '🏃 ひょいっ！そう簡単には退院させないニャ！（逃げ 1/3・やらかし図鑑 #04 記録！）';
                        if (fb) fb.textContent = 'うわっボタンが逃げたニャ！心拍数バク上がり＆やらかし図鑑 #04 解放！あと2回追いかけるニャ！';
                    } else if (dodgeCount === 2) {
                        sound.playHarisen();
                        adjustBpm(+20);
                        status.textContent = '🏃 まだまだ〜！定時までは帰さないニャ！（逃げ 2/3）';
                    } else {
                        sound.playLightOn();
                        btn.classList.add('tired');
                        btn.textContent = '😮‍💨 はぁはぁ…もう押していいニャ…';
                        status.textContent = '💦 ボタンが息切れして静止しました！いまのうちに押そう！';
                    }
                } else {
                    completeStage1Trap(trap);
                }
            });
            box.append(status, btn);
            arena.appendChild(box);
        }
    }

    function completeStage1Trap(trap) {
        if (s1TrapCleared) return;
        s1TrapCleared = true;
        sound.playSuccess();
        pushLiveEvent(liveCombo >= 3 ? 'combo' : 'good');
        if (secretHam) secretHam.classList.add('hidden');

        const expBox = document.getElementById('s1-exp-box');
        const expTitle = document.getElementById('s1-exp-title');
        const expText = document.getElementById('s1-exp-text');
        const nextBtn = document.getElementById('btn-s1-next');
        const surgBtn = document.getElementById('btn-s1-surgery');
        const fb = document.getElementById('s1-feedback-text');

        if (expTitle) expTitle.textContent = `⭕ 突破！ ${trap.expTitle}`;
        if (expText) expText.textContent = trap.expText;
        if (expBox) expBox.classList.remove('hidden');
        if (fb) fb.textContent = 'ナイス突破ニャ！「🪄 神UIへ整形手術」を押すと理想のUIへビフォーアフター変身するニャ！';

        if (surgBtn) {
            surgBtn.disabled = false;
            surgBtn.textContent = '🪄 ワンタップで「神UI」へ整形手術する！';
            surgBtn.onclick = () => {
                sound.playArpeggio([523, 659, 784, 1046]);
                sessionStats.didSurgery++;
                pushLiveEvent('surgery');
                const arena = document.getElementById('s1-arena');
                if (arena && trap.goodUiHtml) arena.innerHTML = trap.goodUiHtml;
                surgBtn.disabled = true;
                surgBtn.textContent = '✨ 神UIへ整形手術済み！';
                if (fb) fb.textContent = 'おおお…見違えるほど使いやすくなったニャ！これぞ情報デザインだニャ！';
            };
        }

        if (nextBtn) {
            const isLast = s1Idx === DATA.stage1Traps.length - 1;
            nextBtn.textContent = isLast ? 'STAGE 2：新紙幣UD＆JIS記号へ ▶' : `次の罠（${s1Idx + 2}/${DATA.stage1Traps.length}）へ ▶`;
            nextBtn.onclick = () => {
                sound.playClick();
                if (isLast) {
                    completedStages.add(1);
                    if (sessionStats.mistakesByStage[1] === 0) { save.stars[1] = true; persistSave(); }
                    goToStage(2);
                } else {
                    initStage1(s1Idx + 1);
                }
            };
        }
    }

    // ==================== STAGE 2: 新紙幣UD ＆ JIS仕分け ＋ 宇宙人向けJIS標識ビルダー ====================
    let s2RoundIdx = 0;
    let s2SelectedId = null;
    let s2Placed = new Set();

    function updateS2Steps() {
        const st1 = document.getElementById('s2-step1');
        const st2 = document.getElementById('s2-step2');
        if (st1) st1.classList.toggle('active', !s2SelectedId);
        if (st2) st2.classList.toggle('active', Boolean(s2SelectedId));
        document.querySelectorAll('#s2-racks .rack-box').forEach((r) => {
            r.classList.toggle('ready-drop', Boolean(s2SelectedId));
        });
    }

    function initStage2(roundIdx) {
        if (roundIdx === 0) sessionStats.mistakesByStage[2] = 0;
        s2RoundIdx = roundIdx;
        s2SelectedId = null;
        s2Placed = new Set();

        const sortWrap = document.getElementById('s2-sort-wrap');
        const buildWrap = document.getElementById('s2-builder-wrap');
        const nextBtn = document.getElementById('btn-s2-next');
        if (nextBtn) nextBtn.classList.add('hidden');

        if (roundIdx === 2) {
            if (sortWrap) sortWrap.classList.add('hidden');
            if (buildWrap) buildWrap.classList.remove('hidden');
            initJisBuilder(0);
            return;
        }

        if (sortWrap) sortWrap.classList.remove('hidden');
        if (buildWrap) buildWrap.classList.add('hidden');

        const round = DATA.stage2Rounds[roundIdx];
        const titleEl = document.getElementById('s2-title');
        const progEl = document.getElementById('s2-progress');
        const fb = document.getElementById('s2-feedback-text');
        if (titleEl) titleEl.textContent = round.title;
        if (progEl) progEl.textContent = `0 / ${round.cards.length} 鑑定済み`;
        if (fb) fb.textContent = roundIdx === 0
            ? '2025共テ模試そのままの罠ピポ！紙幣の「偽造防止」と「ユニバーサルデザイン」を見分けるピポ！'
            : 'オランダのトイレ「H / D」で詰んだエイリアンを救うワン！JISの青丸・黄三角・赤丸斜線を仕分けるワン！';

        const racksEl = document.getElementById('s2-racks');
        if (racksEl) {
            racksEl.innerHTML = '';
            round.racks.forEach((rack) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'rack-box';
                btn.dataset.rack = rack.id;
                btn.innerHTML = `
                    <div class="rack-head"><span>${rack.icon}</span><span>${rack.name}</span></div>
                    <div class="rack-sub">${rack.sub}</div>
                    <div class="rack-placed" id="s2-placed-${rack.id}"></div>
                `;
                btn.addEventListener('click', () => handleStage2RackClick(rack.id, btn));
                racksEl.appendChild(btn);
            });
        }

        const trayEl = document.getElementById('s2-tray');
        if (trayEl) {
            trayEl.innerHTML = '';
            shuffled(round.cards).forEach((card) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'drag-card';
                btn.dataset.cardId = card.id;
                btn.innerHTML = `<span>${card.icon}</span><span>${card.label}</span>`;
                btn.addEventListener('click', () => {
                    if (s2Placed.has(card.id)) return;
                    sound.playClick();
                    s2SelectedId = (s2SelectedId === card.id) ? null : card.id;
                    document.querySelectorAll('#s2-tray .drag-card').forEach((el) => {
                        el.classList.toggle('selected', el.dataset.cardId === s2SelectedId);
                    });
                    updateS2Steps();
                });
                trayEl.appendChild(btn);
            });
        }
        updateS2Steps();
    }

    function handleStage2RackClick(rackId, rackEl) {
        const round = DATA.stage2Rounds[s2RoundIdx];
        const fb = document.getElementById('s2-feedback-text');
        if (!s2SelectedId) {
            if (fb) fb.textContent = '先に下の鑑定待ちカードをタップして選ぶピポ！';
            return;
        }
        const card = round.cards.find((c) => c.id === s2SelectedId);
        if (!card) return;

        if (card.target === rackId) {
            sound.playLightOn();
            s2Placed.add(card.id);
            const cBtn = document.querySelector(`#s2-tray .drag-card[data-card-id="${card.id}"]`);
            if (cBtn) { cBtn.classList.remove('selected'); cBtn.disabled = true; }
            const wrap = document.getElementById(`s2-placed-${rackId}`);
            if (wrap) {
                const chip = document.createElement('div');
                chip.className = 'placed-chip';
                chip.textContent = `✓ ${card.icon} ${card.label}`;
                wrap.appendChild(chip);
            }
            s2SelectedId = null;
            const progEl = document.getElementById('s2-progress');
            if (progEl) progEl.textContent = `${s2Placed.size} / ${round.cards.length} 鑑定済み`;
            updateS2Steps();
            pushLiveEvent(liveCombo >= 3 ? 'combo' : 'good');

            if (s2Placed.size === round.cards.length) {
                sound.playSuccess();
                const nextBtn = document.getElementById('btn-s2-next');
                if (s2RoundIdx === 0) {
                    if (fb) fb.textContent = 'ROUND 1 完璧ピポ！次は JISピクトグラム（青・黄・赤）の仕分けへ進むピポ！';
                    if (nextBtn) {
                        nextBtn.textContent = 'ROUND 2：JISピクトグラム仕分けへ ▶';
                        nextBtn.classList.remove('hidden');
                        nextBtn.onclick = () => { sound.playClick(); initStage2(1); };
                    }
                } else {
                    if (fb) fb.textContent = 'ROUND 2 制覇！最後は自分で標識を組み立てる「宇宙人向けJIS標識ビルダー」だピポ！';
                    if (nextBtn) {
                        nextBtn.textContent = 'ROUND 3：JIS標識ビルダーへ ▶';
                        nextBtn.classList.remove('hidden');
                        nextBtn.onclick = () => { sound.playClick(); initStage2(2); };
                    }
                }
            } else {
                if (fb) fb.textContent = `正解！「${card.label}」を正確に鑑定したピポ！（残り ${round.cards.length - s2Placed.size} 枚）`;
            }
        } else {
            sound.playHarisen();
            sessionStats.mistakesByStage[2]++;
            pushLiveEvent('wrong');
            rackEl.classList.remove('shake');
            void rackEl.offsetWidth;
            rackEl.classList.add('shake');
            if (fb) fb.textContent = card.wrongTip;
        }
    }

    // ROUND 3: 宇宙人向けJISピクトグラム標識ビルダー
    let jisIdx = 0;
    let jisFrame = null;
    let jisIcon = null;
    const ICON_MAP = { walk: '🚶‍♂️', bolt: '⚡', mask: '😷' };

    function renderJisPreview() {
        const box = document.getElementById('jis-sign-canvas');
        const ic = document.getElementById('jis-sign-icon');
        if (box) box.className = `jis-sign-frame ${jisFrame ? 'frame-' + jisFrame : 'frame-none'}`;
        if (ic) ic.textContent = jisIcon ? ICON_MAP[jisIcon] : '？';
    }

    function initJisBuilder(idx) {
        jisIdx = idx;
        jisFrame = null;
        jisIcon = null;
        const m = DATA.jisBuilderMissions[idx];
        const titleEl = document.getElementById('s2-title');
        const progEl = document.getElementById('s2-progress');
        const mEl = document.getElementById('jis-mission-text');
        const reactEl = document.getElementById('jis-alien-react');
        const fb = document.getElementById('s2-feedback-text');
        const nextBtn = document.getElementById('btn-s2-next');

        if (titleEl) titleEl.textContent = 'ROUND 3 / 3：宇宙人向けJISピクトグラム標識ビルダー（p.45）';
        if (progEl) progEl.textContent = `制作 ${idx + 1} / ${DATA.jisBuilderMissions.length}`;
        if (mEl) mEl.textContent = m.mission;
        if (reactEl) reactEl.textContent = '👽 エイリアン「枠（色・形）と絵を組み合わせて見せてピポ！」';
        if (fb) fb.textContent = '①枠の色と形 → ②中央アイコンを選んで「宇宙人に見せる」を押すピポ！';
        if (nextBtn) nextBtn.classList.add('hidden');

        document.querySelectorAll('#jis-frame-btns .jis-pick-btn').forEach((b) => {
            b.classList.remove('selected');
            b.onclick = () => {
                sound.playClick();
                jisFrame = b.dataset.frame;
                document.querySelectorAll('#jis-frame-btns .jis-pick-btn').forEach((x) => x.classList.toggle('selected', x === b));
                renderJisPreview();
            };
        });
        document.querySelectorAll('#jis-icon-btns .jis-pick-btn').forEach((b) => {
            b.classList.remove('selected');
            b.onclick = () => {
                sound.playClick();
                jisIcon = b.dataset.icon;
                document.querySelectorAll('#jis-icon-btns .jis-pick-btn').forEach((x) => x.classList.toggle('selected', x === b));
                renderJisPreview();
            };
        });

        const subBtn = document.getElementById('btn-jis-submit');
        if (subBtn) {
            subBtn.disabled = false;
            subBtn.onclick = () => {
                if (!jisFrame || !jisIcon) {
                    if (reactEl) reactEl.textContent = '👽 エイリアン「枠とアイコンの両方を選んで見せてピポ！」';
                    return;
                }
                if (jisFrame === m.needFrame && jisIcon === m.needIcon) {
                    sound.playSuccess();
                    subBtn.disabled = true;
                    pushLiveEvent('good');
                    if (reactEl) reactEl.textContent = m.successMsg;
                    if (fb) fb.textContent = '言語ゼロで宇宙人に完全伝達できたピポ！';
                    if (nextBtn) {
                        const isLast = jisIdx === DATA.jisBuilderMissions.length - 1;
                        nextBtn.textContent = isLast ? 'STAGE 3：色覚＆音声読上＆4項目実験へ ▶' : `次の標識制作（${jisIdx + 2}/3）へ ▶`;
                        nextBtn.classList.remove('hidden');
                        nextBtn.onclick = () => {
                            sound.playClick();
                            if (isLast) {
                                completedStages.add(2);
                                if (sessionStats.mistakesByStage[2] === 0) { save.stars[2] = true; persistSave(); }
                                goToStage(3);
                            } else {
                                initJisBuilder(jisIdx + 1);
                            }
                        };
                    }
                } else {
                    sound.playHarisen();
                    sessionStats.mistakesByStage[2]++;
                    pushLiveEvent('wrong');
                    if (reactEl) reactEl.textContent = jisFrame !== m.needFrame ? m.wrongFrameMsg : '😵 エイリアン「枠は合ってるけど中央の絵が違うピポ！」';
                }
            };
        }
        renderJisPreview();
    }

    // ==================== STAGE 3: 色覚・本物音声読み上げ・alt・20vs4項目タイム実験 ====================
    let s3Idx = 0;
    let s3Cured = false;
    let tableAnimId = null;
    let benchTimerId = null;

    function stopTableReadAnim() {
        if (tableAnimId) { clearInterval(tableAnimId); tableAnimId = null; }
        cancelVoice();
    }
    function stopBenchTimer() {
        if (benchTimerId) { clearInterval(benchTimerId); benchTimerId = null; }
    }

    function runTableReadSequence(cells, readoutEl, isFixed) {
        stopTableReadAnim();
        let i = 0;
        const spoken = [];
        tableAnimId = setInterval(() => {
            cells.forEach((el) => el.classList.remove('reading-now'));
            if (i >= cells.length) {
                stopTableReadAnim();
                if (readoutEl) {
                    readoutEl.textContent = isFixed
                        ? `✅ 読上完了：「${spoken.join(' → ')}」 ※果物と産地がピッタリ対応！`
                        : `🔊 読上結果：「${spoken.join(' → ')}」 ※どれがどこ産か意味不明！`;
                }
                return;
            }
            cells[i].classList.add('reading-now');
            const word = cells[i].textContent;
            spoken.push(word);
            speakJa(word);
            if (readoutEl) readoutEl.textContent = `🔊 読み上げ中(${i + 1}/${cells.length})：${spoken.join(' → ')}`;
            sound.playTone(460 + i * 45, 0.06, 'triangle', 0.12);
            i++;
        }, 420);
    }

    function initStage3(idx) {
        stopTableReadAnim();
        stopBenchTimer();
        if (idx === 0) sessionStats.mistakesByStage[3] = 0;
        s3Idx = idx;
        s3Cured = false;

        const c = DATA.stage3Cases[idx];
        const titleEl = document.getElementById('s3-title');
        const progEl = document.getElementById('s3-progress');
        const simStage = document.getElementById('s3-sim-stage');
        const fixPanel = document.getElementById('s3-fix-panel');
        const promptEl = document.getElementById('s3-prompt');
        const optsEl = document.getElementById('s3-options');
        const nextBtn = document.getElementById('btn-s3-next');
        const fb = document.getElementById('s3-feedback-text');
        const st1 = document.getElementById('s3-step1');
        const st2 = document.getElementById('s3-step2');

        if (titleEl) titleEl.textContent = c.title;
        if (progEl) progEl.textContent = `治療 ${idx + 1} / ${DATA.stage3Cases.length}`;
        if (promptEl) promptEl.textContent = `🩺 ${c.prompt}`;
        if (nextBtn) nextBtn.classList.add('hidden');
        if (st1) st1.classList.add('active');
        if (st2) st2.classList.remove('active');
        if (fixPanel) fixPanel.classList.toggle('hidden', c.id === 'menu_bench');
        if (fb) fb.textContent = c.id === 'menu_bench'
            ? '自分の指で「20項目メニュー」と「4項目メニュー」の探索時間を計ってみるワン！（教科書p.47実証！）'
            : 'まずシミュレーターボタンを押して、利用者の「見えにくさ・読みにくさ」を目と耳で体験してみるニャ！';

        if (simStage) {
            simStage.innerHTML = '';
            if (c.id === 'color_ud') {
                simStage.innerHTML = `
                    <div class="sim-ctrl-row">
                        <strong style="font-size:0.88rem;">📋 病院Web受付フォーム（※赤字は必須項目です）</strong>
                        <button type="button" id="btn-cvd-toggle" class="btn-sim-toggle">👁️ 色覚シミュレーター：OFF</button>
                    </div>
                    <div id="demo-form" class="demo-form">
                        <div class="demo-field"><label class="req-only-red" id="lbl-req-1">お名前</label><div class="demo-input-mock"></div></div>
                        <div class="demo-field"><label>ニックネーム</label><div class="demo-input-mock"></div></div>
                        <div class="demo-field"><label class="req-only-red" id="lbl-req-2">アレルギー有無</label><div class="demo-input-mock"></div></div>
                        <div class="demo-field"><label>好きな寿司ネタ</label><div class="demo-input-mock"></div></div>
                    </div>
                `;
                const tgl = simStage.querySelector('#btn-cvd-toggle');
                const form = simStage.querySelector('#demo-form');
                tgl.addEventListener('click', () => {
                    sound.playClick();
                    const on = form.classList.toggle('cvd-mode');
                    tgl.classList.toggle('active', on);
                    tgl.textContent = on ? '👁️ 色覚シミュレーター：ON（赤字が判別不能！）' : '👁️ 色覚シミュレーター：OFF';
                    if (on) {
                        sessionStats.usedSimCount++;
                        pushLiveEvent('sim');
                        if (st1) st1.classList.remove('active');
                        if (st2) st2.classList.add('active');
                        if (fb) fb.textContent = 'うわっ！赤字と黒字の区別が消えて「どれが必須項目かわからない」ニャ！下の処方で治すニャ！';
                    }
                });
            } else if (c.id === 'table_read') {
                simStage.innerHTML = `
                    <div class="sim-ctrl-row">
                        <strong style="font-size:0.88rem;">📊 教科書p.46 例題4：音声読み上げに弱い縦並び表（音声ONで日本語読み上げ！）</strong>
                        <button type="button" id="btn-read-play" class="btn-sim-toggle">🔊 音声読み上げ順を再生！</button>
                    </div>
                    <div id="demo-table-wrap">
                        <table class="demo-table" id="demo-table">
                            <tr><th>果物</th><td>リンゴ</td><td>みかん</td><td>ブドウ</td></tr>
                            <tr><th>代表的産地</th><td>青森県</td><td>和歌山県</td><td>山梨県</td></tr>
                        </table>
                    </div>
                    <div id="speech-readout" class="speech-readout">🔊 待機中：「再生」を押すと左上から横方向へ読み上げる様子を実演します</div>
                `;
                const playBtn = simStage.querySelector('#btn-read-play');
                const readout = simStage.querySelector('#speech-readout');
                playBtn.addEventListener('click', () => {
                    sound.playClick();
                    sessionStats.usedSimCount++;
                    pushLiveEvent('sim');
                    if (st1) st1.classList.remove('active');
                    if (st2) st2.classList.add('active');
                    const cells = Array.from(simStage.querySelectorAll('#demo-table th, #demo-table td'));
                    runTableReadSequence(cells, readout, s3Cured);
                });
            } else if (c.id === 'alt_text') {
                simStage.innerHTML = `
                    <div class="sim-ctrl-row">
                        <strong style="font-size:0.88rem;">🖼️ 診察案内ページの画像（画像OFF・読み上げモード）</strong>
                        <button type="button" id="btn-alt-test" class="btn-sim-toggle">🔊 現在の読み上げを確認</button>
                    </div>
                    <div id="alt-mock" class="alt-mock-box">🖼️ [画像表示なし] — 現在の alt属性：<code>alt=""（未設定）</code></div>
                `;
                const altBtn = simStage.querySelector('#btn-alt-test');
                const mock = simStage.querySelector('#alt-mock');
                altBtn.addEventListener('click', () => {
                    sound.playAlert();
                    sessionStats.usedSimCount++;
                    pushLiveEvent('sim');
                    if (st1) st1.classList.remove('active');
                    if (st2) st2.classList.add('active');
                    if (mock) mock.innerHTML = '🔊 読み上げ結果：「……（無音：alt属性が空のためスロープ入口の場所が一切伝わりません！）」';
                });
            } else if (c.id === 'menu_bench') {
                initMenuBenchmark(simStage, nextBtn, fb, st1, st2);
            }
        }

        if (optsEl && c.options.length) {
            optsEl.innerHTML = '';
            shuffled(c.options).forEach((opt) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'fix-opt-btn';
                btn.dataset.ok = opt.ok ? '1' : '0';
                btn.textContent = opt.text;
                btn.addEventListener('click', () => {
                    if (s3Cured) return;
                    if (opt.ok) {
                        s3Cured = true;
                        stopTableReadAnim();
                        sound.playSuccess();
                        btn.classList.add('correct');
                        optsEl.querySelectorAll('button').forEach((b) => { b.disabled = true; });
                        if (fb) fb.textContent = opt.feedback;
                        pushLiveEvent('good');

                        if (c.id === 'color_ud') {
                            ['lbl-req-1', 'lbl-req-2'].forEach((lid) => {
                                const l = document.getElementById(lid);
                                if (l && !l.querySelector('.req-badge-fixed')) {
                                    l.innerHTML += '<span class="req-badge-fixed">[必須]</span>';
                                }
                            });
                        } else if (c.id === 'table_read') {
                            const tw = document.getElementById('demo-table-wrap');
                            if (tw) {
                                tw.innerHTML = `
                                    <table class="demo-table" id="demo-table">
                                        <tr><th>果物</th><th>代表的産地</th></tr>
                                        <tr><td>リンゴ</td><td>青森県</td></tr>
                                        <tr><td>みかん</td><td>和歌山県</td></tr>
                                        <tr><td>ブドウ</td><td>山梨県</td></tr>
                                    </table>
                                `;
                            }
                            const ro = document.getElementById('speech-readout');
                            if (ro) ro.textContent = '✅ 治療完了！上の「🔊 音声読み上げ順を再生！」を押すと改善後の読み上げも聴き比べできます！';
                        } else {
                            const mk = document.getElementById('alt-mock');
                            if (mk) {
                                mk.classList.add('fixed');
                                mk.innerHTML = '✅ 治療後 🔊 読み上げ：「<strong>正面左側の車椅子用スロープ入口</strong>」 — 視覚障がい者にも場所が伝わる！';
                            }
                        }

                        if (nextBtn) {
                            nextBtn.textContent = `次の治療（${s3Idx + 2}/${DATA.stage3Cases.length}）へ ▶`;
                            nextBtn.classList.remove('hidden');
                            nextBtn.onclick = () => { sound.playClick(); initStage3(s3Idx + 1); };
                        }
                    } else {
                        sound.playHarisen();
                        sessionStats.mistakesByStage[3]++;
                        pushLiveEvent('wrong');
                        btn.classList.add('wrong');
                        if (fb) fb.textContent = opt.feedback;
                    }
                });
                optsEl.appendChild(btn);
            });
        }
    }

    // 治療 4 / 4：20項目 vs 4項目・自分の指で計る短期記憶タイム実験
    function initMenuBenchmark(container, nextBtn, fb, st1, st2) {
        let time20 = 0;
        let phaseStart = Date.now();

        function renderPhaseA() {
            stopBenchTimer();
            phaseStart = Date.now();
            container.innerHTML = `
                <div class="sim-ctrl-row">
                    <strong>①【20項目ゴチャゴチャ病院メニュー】「歯科予約」を探してタップせよ！</strong>
                    <span class="badge-timer" id="bench-clock">⏱️ 0.00秒</span>
                </div>
                <div class="bench-grid-20" id="bench-grid-20"></div>
            `;
            const clockEl = container.querySelector('#bench-clock');
            benchTimerId = setInterval(() => {
                if (clockEl) clockEl.textContent = `⏱️ ${((Date.now() - phaseStart) / 1000).toFixed(2)}秒`;
            }, 60);

            const grid = container.querySelector('#bench-grid-20');
            shuffled(DATA.menu20Items).forEach((item) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'bench-btn';
                b.dataset.target = item === '歯科予約' ? '1' : '0';
                b.textContent = item;
                b.addEventListener('click', () => {
                    if (item === '歯科予約') {
                        stopBenchTimer();
                        sound.playLightOn();
                        time20 = Math.max(0.15, (Date.now() - phaseStart) / 1000);
                        renderPhaseB();
                    } else {
                        sound.playHarisen();
                        adjustBpm(+10);
                        if (fb) fb.textContent = 'ちがうワン！20個もあると目移りするワン…「歯科予約」を探すワン！';
                    }
                });
                grid.appendChild(b);
            });
        }

        function renderPhaseB() {
            stopBenchTimer();
            phaseStart = Date.now();
            if (st1) st1.classList.remove('active');
            if (st2) st2.classList.add('active');
            if (fb) fb.textContent = `20項目の記録は ${time20.toFixed(2)}秒 だったワン！次は4項目に整理された神メニューで計測だワン！`;
            container.innerHTML = `
                <div class="sim-ctrl-row">
                    <strong>②【4項目・整理済み神メニュー】「歯科予約」があるボタンをタップせよ！</strong>
                    <span class="badge-timer" id="bench-clock-4">⏱️ 0.00秒</span>
                </div>
                <div class="bench-grid-4" id="bench-grid-4"></div>
            `;
            const clockEl = container.querySelector('#bench-clock-4');
            benchTimerId = setInterval(() => {
                if (clockEl) clockEl.textContent = `⏱️ ${((Date.now() - phaseStart) / 1000).toFixed(2)}秒`;
            }, 60);

            const grid = container.querySelector('#bench-grid-4');
            shuffled(DATA.menu4Items).forEach((item) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'bench-btn bench-btn-big';
                b.dataset.target = item.isTarget ? '1' : '0';
                b.textContent = item.label;
                b.addEventListener('click', () => {
                    if (item.isTarget) {
                        stopBenchTimer();
                        sound.playSuccess();
                        const time4 = Math.max(0.08, (Date.now() - phaseStart) / 1000);
                        const ratio = Math.max(1.1, +(time20 / time4).toFixed(1));
                        sessionStats.didMenuBench = true;
                        sessionStats.menuSpeedup = ratio;
                        pushLiveEvent('sim');
                        container.innerHTML = `
                            <div class="bench-result-banner" id="bench-result-banner">
                                📊 あなたの手で実証完了！<br>
                                20項目メニュー：<strong>${time20.toFixed(2)}秒</strong> → 4項目メニュー：<strong>${time4.toFixed(2)}秒</strong><br>
                                🎉 メニューを4項目以内に整理すると圧倒的に迷わず速く選べた！（教科書p.47：人間の短期記憶＝最大4項目前後）
                            </div>
                        `;
                        if (fb) fb.textContent = '自分の指で「4項目の法則」を証明できたワン！次は STAGE 4「6大概念診療所」へ！';
                        if (nextBtn) {
                            nextBtn.textContent = 'STAGE 4：6大デザイン概念診療所へ ▶';
                            nextBtn.classList.remove('hidden');
                            nextBtn.onclick = () => {
                                sound.playClick();
                                completedStages.add(3);
                                if (sessionStats.mistakesByStage[3] === 0) { save.stars[3] = true; persistSave(); }
                                goToStage(4);
                            };
                        }
                    } else {
                        sound.playHarisen();
                    }
                });
                grid.appendChild(b);
            });
        }

        renderPhaseA();
    }

    // ==================== STAGE 4: 6大情報デザイン概念 仕分け診療所 ====================
    let s4SelectedId = null;
    let s4Placed = new Set();

    function updateS4Steps() {
        const st1 = document.getElementById('s4-step1');
        const st2 = document.getElementById('s4-step2');
        if (st1) st1.classList.toggle('active', !s4SelectedId);
        if (st2) st2.classList.toggle('active', Boolean(s4SelectedId));
        document.querySelectorAll('#s4-slots .slot-box-6').forEach((s) => {
            s.classList.toggle('ready-drop', Boolean(s4SelectedId) && !s.classList.contains('filled'));
        });
    }

    function initStage4() {
        sessionStats.mistakesByStage[4] = 0;
        s4SelectedId = null;
        s4Placed = new Set();
        const progEl = document.getElementById('s4-progress');
        const nextBtn = document.getElementById('btn-s4-next');
        const fb = document.getElementById('s4-feedback-text');
        if (progEl) progEl.textContent = '0 / 6 診断済み';
        if (nextBtn) nextBtn.classList.add('hidden');
        if (fb) fb.textContent = 'テストで一番混ざりやすい6大用語を整理するワン！下の具体例カードを選んで上のスロットへ装着だワン！';

        const slotsEl = document.getElementById('s4-slots');
        if (slotsEl) {
            slotsEl.innerHTML = '';
            DATA.stage4Slots.forEach((sl) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'slot-box-6';
                btn.dataset.slot = sl.id;
                btn.innerHTML = `
                    <div class="rack-head">${sl.title}</div>
                    <div class="rack-sub">${sl.sub}</div>
                    <div class="rack-placed" id="s4-res-${sl.id}">ここに装着</div>
                `;
                btn.addEventListener('click', () => handleStage4SlotClick(sl.id, btn));
                slotsEl.appendChild(btn);
            });
        }

        const trayEl = document.getElementById('s4-tray');
        if (trayEl) {
            trayEl.innerHTML = '';
            shuffled(DATA.stage4Cards).forEach((card) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'drag-card';
                btn.dataset.cardId = card.id;
                btn.innerHTML = `<span>${card.icon}</span><span>${card.label}</span>`;
                btn.addEventListener('click', () => {
                    if (s4Placed.has(card.id)) return;
                    sound.playClick();
                    s4SelectedId = (s4SelectedId === card.id) ? null : card.id;
                    document.querySelectorAll('#s4-tray .drag-card').forEach((el) => {
                        el.classList.toggle('selected', el.dataset.cardId === s4SelectedId);
                    });
                    updateS4Steps();
                });
                trayEl.appendChild(btn);
            });
        }
        updateS4Steps();
    }

    function handleStage4SlotClick(slotId, slotEl) {
        const fb = document.getElementById('s4-feedback-text');
        if (slotEl.classList.contains('filled')) return;
        if (!s4SelectedId) {
            if (fb) fb.textContent = '先に下の具体例カードを1枚タップして選ぶワン！';
            return;
        }
        const card = DATA.stage4Cards.find((c) => c.id === s4SelectedId);
        if (!card) return;

        if (card.target === slotId) {
            sound.playLightOn();
            s4Placed.add(card.id);
            slotEl.classList.add('filled');
            const res = document.getElementById(`s4-res-${slotId}`);
            if (res) res.innerHTML = `<div class="placed-chip">✓ ${card.icon} ${card.label}</div>`;
            const cBtn = document.querySelector(`#s4-tray .drag-card[data-card-id="${card.id}"]`);
            if (cBtn) { cBtn.classList.remove('selected'); cBtn.disabled = true; }
            s4SelectedId = null;

            const progEl = document.getElementById('s4-progress');
            if (progEl) progEl.textContent = `${s4Placed.size} / ${DATA.stage4Cards.length} 診断済み`;
            updateS4Steps();
            pushLiveEvent(liveCombo >= 3 ? 'combo' : 'good');

            if (s4Placed.size === DATA.stage4Cards.length) {
                sound.playSuccess();
                completedStages.add(4);
                if (sessionStats.mistakesByStage[4] === 0) { save.stars[4] = true; persistSave(); }
                if (fb) fb.textContent = '6大概念コンプリートだワン！いよいよ FINAL「共通テスト実践8問」へ挑むワン！';
                const nextBtn = document.getElementById('btn-s4-next');
                if (nextBtn) {
                    nextBtn.classList.remove('hidden');
                    nextBtn.onclick = () => { sound.playClick(); goToStage(5); };
                }
            } else {
                if (fb) fb.textContent = `ナイス診断！「${card.label}」OK！（残り ${DATA.stage4Cards.length - s4Placed.size} 枚）`;
            }
        } else {
            sound.playHarisen();
            sessionStats.mistakesByStage[4]++;
            pushLiveEvent('wrong');
            slotEl.classList.remove('shake');
            void slotEl.offsetWidth;
            slotEl.classList.add('shake');
            if (fb) fb.textContent = card.wrongTip;
        }
    }

    // ==================== STAGE 5: 共通テスト実践 8問試験 ====================
    let examPool = [];
    let examIdx = 0;
    let examCorrect = 0;
    let examWrongList = [];
    let examIsRetry = false;
    let examStartMs = 0;
    let examTimerId = null;

    function stopExamTimer() {
        if (examTimerId) { clearInterval(examTimerId); examTimerId = null; }
    }
    function formatSec(sec) {
        return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
    }

    function initStage5(retrySubset) {
        stopExamTimer();
        examIsRetry = Boolean(retrySubset && retrySubset.length);
        examPool = examIsRetry ? retrySubset.slice() : DATA.examQuestions.slice();
        examIdx = 0;
        examCorrect = 0;
        examWrongList = [];
        examStartMs = Date.now();

        const timerEl = document.getElementById('exam-timer');
        if (timerEl) timerEl.textContent = '⏱️ 00:00';
        examTimerId = setInterval(() => {
            if (timerEl) timerEl.textContent = `⏱️ ${formatSec((Date.now() - examStartMs) / 1000)}`;
        }, 250);

        const modeLbl = document.getElementById('exam-mode-label');
        if (modeLbl) {
            modeLbl.textContent = examIsRetry
                ? `RETRY MODE // 間違えた問題だけ再特訓（全${examPool.length}問）`
                : `FINAL EXAM // 共通テスト実践（全${examPool.length}問）`;
        }
        renderExamQuestion();
    }

    function buildExamVisual(q) {
        const tp = (q && q.topic) || '';
        if (tp.includes('バリアフリー')) {
            return `<svg viewBox="0 0 540 94" role="img" aria-label="バリアフリーとユニバーサルデザイン比較図">
                <rect x="14" y="12" width="246" height="70" rx="8" fill="#1E293B" stroke="#38BDF8" stroke-width="1.6"/>
                <text x="137" y="36" font-size="11.5" font-weight="900" fill="#7DD3FC" text-anchor="middle">情報バリアフリー</text>
                <text x="137" y="57" font-size="10" fill="#E2E8F0" text-anchor="middle">既存の障壁（バリア）を後から除く</text>
                <rect x="280" y="12" width="246" height="70" rx="8" fill="#1E293B" stroke="#22C55E" stroke-width="1.6"/>
                <text x="403" y="36" font-size="11.5" font-weight="900" fill="#86EFAC" text-anchor="middle">ユニバーサルデザイン(UD)</text>
                <text x="403" y="57" font-size="10" fill="#E2E8F0" text-anchor="middle">最初から誰にでも使いやすく設計</text>
            </svg>`;
        }
        if (tp.includes('新紙幣')) {
            return `<svg viewBox="0 0 540 88" role="img" aria-label="2024年新紙幣の3工夫図">
                <rect x="12" y="12" width="164" height="64" rx="8" fill="#1E293B" stroke="#FACC15" stroke-width="1.5"/><text x="94" y="40" font-size="19" font-weight="900" fill="#FEF08A" text-anchor="middle">10000</text><text x="94" y="62" font-size="10" fill="#E2E8F0" text-anchor="middle">大きな額面数字</text>
                <rect x="188" y="12" width="164" height="64" rx="8" fill="#1E293B" stroke="#38BDF8" stroke-width="1.5"/><g fill="#38BDF8"><rect x="236" y="24" width="6" height="20" rx="2"/><rect x="248" y="24" width="6" height="20" rx="2"/><rect x="260" y="24" width="6" height="20" rx="2"/><rect x="272" y="24" width="6" height="20" rx="2"/><rect x="284" y="24" width="6" height="20" rx="2"/><rect x="296" y="24" width="6" height="20" rx="2"/></g><text x="270" y="62" font-size="10" fill="#E2E8F0" text-anchor="middle">触れる凸凹マーク</text>
                <rect x="364" y="12" width="164" height="64" rx="8" fill="#1E293B" stroke="#A855F7" stroke-width="1.5"/><circle cx="446" cy="34" r="12" fill="#7E22CE" stroke="#E879F9" stroke-width="2" stroke-dasharray="3 2"/><text x="446" y="38" font-size="9.5" font-weight="900" fill="#FFF" text-anchor="middle">UV</text><text x="446" y="62" font-size="10" fill="#E2E8F0" text-anchor="middle">UV発光パールインキ</text>
            </svg>`;
        }
        if (tp.includes('ピクトグラム')) {
            return `<svg viewBox="0 0 540 84" role="img" aria-label="JIS安全色4色分類図">
                <rect x="12" y="14" width="122" height="56" rx="8" fill="#7F1D1D" stroke="#EF4444" stroke-width="1.8"/><text x="73" y="38" font-size="12" font-weight="900" fill="#FECACA" text-anchor="middle">赤</text><text x="73" y="56" font-size="10" fill="#FFF" text-anchor="middle">禁止・防火・停止</text>
                <rect x="143" y="14" width="122" height="56" rx="8" fill="#713F12" stroke="#FACC15" stroke-width="1.8"/><text x="204" y="38" font-size="12" font-weight="900" fill="#FEF08A" text-anchor="middle">黄</text><text x="204" y="56" font-size="10" fill="#FFF" text-anchor="middle">注意・警戒</text>
                <rect x="274" y="14" width="122" height="56" rx="8" fill="#052E16" stroke="#22C55E" stroke-width="1.8"/><text x="335" y="38" font-size="12" font-weight="900" fill="#86EFAC" text-anchor="middle">緑</text><text x="335" y="56" font-size="10" fill="#FFF" text-anchor="middle">安全・避難・誘導</text>
                <rect x="405" y="14" width="123" height="56" rx="8" fill="#1E3A8A" stroke="#38BDF8" stroke-width="1.8"/><text x="466" y="38" font-size="12" font-weight="900" fill="#BAE6FD" text-anchor="middle">青</text><text x="466" y="56" font-size="10" fill="#FFF" text-anchor="middle">指示・義務</text>
            </svg>`;
        }
        if (tp.includes('カラーUD')) {
            return `<svg viewBox="0 0 540 90" role="img" aria-label="CUD配色とalt代替テキスト図">
                <rect x="14" y="12" width="246" height="66" rx="8" fill="#450A0A" stroke="#EF4444" stroke-width="1.6"/>
                <text x="137" y="36" font-size="11" font-weight="900" fill="#FCA5A5" text-anchor="middle">× 色だけ・alt属性なし</text>
                <text x="137" y="58" font-size="10" fill="#FECACA" text-anchor="middle">色覚差・読上ソフトで情報欠落</text>
                <rect x="280" y="12" width="246" height="66" rx="8" fill="#052E16" stroke="#22C55E" stroke-width="1.6"/>
                <text x="403" y="36" font-size="11" font-weight="900" fill="#86EFAC" text-anchor="middle">○ 青×橙＋形・記号＋alt</text>
                <text x="403" y="58" font-size="10" fill="#BBF7D0" text-anchor="middle">誰にでも等しく伝わる！</text>
            </svg>`;
        }
        if (tp.includes('音声読み上げ')) {
            return `<svg viewBox="0 0 540 96" role="img" aria-label="読み上げに配慮したHTML表構造比較図">
                <rect x="14" y="12" width="246" height="72" rx="8" fill="#450A0A" stroke="#EF4444" stroke-width="1.6"/>
                <text x="137" y="29" font-size="10.5" font-weight="900" fill="#FCA5A5" text-anchor="middle">× セル結合が複雑</text>
                <rect x="34" y="38" width="94" height="34" fill="#7F1D1D" stroke="#FCA5A5"/><text x="81" y="59" font-size="9.5" fill="#FFF" text-anchor="middle">結合セル</text>
                <rect x="128" y="38" width="112" height="17" fill="#7F1D1D" stroke="#FCA5A5"/><rect x="128" y="55" width="112" height="17" fill="#7F1D1D" stroke="#FCA5A5"/>
                <rect x="280" y="12" width="246" height="72" rx="8" fill="#052E16" stroke="#22C55E" stroke-width="1.6"/>
                <text x="403" y="29" font-size="10.5" font-weight="900" fill="#86EFAC" text-anchor="middle">○ 単純格子＋th見出し</text>
                <rect x="300" y="38" width="102" height="17" fill="#14532D" stroke="#86EFAC"/><text x="351" y="50" font-size="9" fill="#FEF08A" text-anchor="middle">&lt;th&gt;項目</text>
                <rect x="402" y="38" width="102" height="17" fill="#14532D" stroke="#86EFAC"/><text x="453" y="50" font-size="9" fill="#FEF08A" text-anchor="middle">&lt;th&gt;値</text>
                <rect x="300" y="55" width="102" height="17" fill="#0F172A" stroke="#86EFAC"/><rect x="402" y="55" width="102" height="17" fill="#0F172A" stroke="#86EFAC"/>
            </svg>`;
        }
        if (tp.includes('UI/UX')) {
            return `<svg viewBox="0 0 540 88" role="img" aria-label="UIとUXおよびメニュー数の記憶特性図">
                <rect x="14" y="14" width="246" height="60" rx="8" fill="#1E293B" stroke="#38BDF8" stroke-width="1.6"/>
                <text x="137" y="36" font-size="11.5" font-weight="900" fill="#7DD3FC" text-anchor="middle">UI（接点・操作画面）</text><text x="137" y="56" font-size="10" fill="#CBD5E1" text-anchor="middle">ボタン・メニュー・配置</text>
                <rect x="280" y="14" width="246" height="60" rx="8" fill="#1E293B" stroke="#F472B6" stroke-width="1.6"/>
                <text x="403" y="36" font-size="11.5" font-weight="900" fill="#F9A8D4" text-anchor="middle">UX（体験全体）</text><text x="403" y="56" font-size="10" fill="#CBD5E1" text-anchor="middle">迷わず快適だったか（満足度）</text>
            </svg>`;
        }
        if (tp.includes('二重否定')) {
            return `<svg viewBox="0 0 540 90" role="img" aria-label="二重否定UIの罠と分かりやすい表示比較図">
                <rect x="14" y="12" width="246" height="66" rx="8" fill="#450A0A" stroke="#EF4444" stroke-width="1.6"/>
                <text x="137" y="36" font-size="11" font-weight="900" fill="#FCA5A5" text-anchor="middle">× 二重否定の罠ボタン</text><text x="137" y="58" font-size="10.5" fill="#FECACA" text-anchor="middle">「削除を取り消さない」</text>
                <rect x="280" y="12" width="246" height="66" rx="8" fill="#052E16" stroke="#22C55E" stroke-width="1.6"/>
                <text x="403" y="36" font-size="11" font-weight="900" fill="#86EFAC" text-anchor="middle">○ 明確なシグニファイア</text><text x="403" y="58" font-size="10.5" fill="#BBF7D0" text-anchor="middle">「削除する」/「やめる」</text>
            </svg>`;
        }
        return `<svg viewBox="0 0 540 90" role="img" aria-label="ダークパターンとファインダビリティ比較図">
            <rect x="14" y="12" width="246" height="66" rx="8" fill="#450A0A" stroke="#EF4444" stroke-width="1.6"/>
            <text x="137" y="36" font-size="11" font-weight="900" fill="#FCA5A5" text-anchor="middle">× ダークパターン例</text><text x="137" y="58" font-size="10" fill="#FECACA" text-anchor="middle">解約ボタンを極小＆薄色で隠す</text>
            <rect x="280" y="12" width="246" height="66" rx="8" fill="#052E16" stroke="#22C55E" stroke-width="1.6"/>
            <text x="403" y="36" font-size="11" font-weight="900" fill="#86EFAC" text-anchor="middle">○ 高いファインダビリティ</text><text x="403" y="58" font-size="10" fill="#BBF7D0" text-anchor="middle">探している機能がすぐ見つかる</text>
        </svg>`;
    }

    function renderExamQuestion() {
        const q = examPool[examIdx];
        const qCounter = document.getElementById('exam-q-counter');
        const scoreBadge = document.getElementById('exam-score-badge');
        const topicEl = document.getElementById('exam-topic');
        const refEl = document.getElementById('exam-ref');
        const qText = document.getElementById('exam-question');
        const choicesEl = document.getElementById('exam-choices');
        const expBox = document.getElementById('exam-exp-box');

        if (qCounter) qCounter.textContent = `第 ${examIdx + 1} 問 / ${examPool.length}`;
        if (scoreBadge) scoreBadge.textContent = `正解: ${examCorrect}`;
        if (topicEl) topicEl.textContent = q.topic;
        if (refEl) refEl.textContent = q.ref;
        if (qText) qText.textContent = q.question;
        if (qText && qText.parentNode) {
            let visEl = document.getElementById('exam-q-visual');
            if (!visEl) {
                visEl = document.createElement('div');
                visEl.id = 'exam-q-visual';
                visEl.className = 'exam-q-visual';
                qText.insertAdjacentElement('afterend', visEl);
            }
            visEl.innerHTML = buildExamVisual(q);
        }
        if (expBox) expBox.classList.add('hidden');

        const indexed = shuffled(q.choices.map((text, origIdx) => ({
            text,
            reason: (q.wrongReasons && q.wrongReasons[origIdx]) || '',
            isCorrect: origIdx === q.answerIndex
        })));
        const labels = ['①', '②', '③', '④'];

        if (choicesEl) {
            choicesEl.innerHTML = '';
            indexed.forEach((ch, idx) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'exam-choice-btn';
                btn.dataset.correct = ch.isCorrect ? '1' : '0';
                btn.textContent = `${labels[idx]} ${ch.text}`;
                btn.addEventListener('click', () => handleExamAnswer(q, ch.isCorrect, btn, choicesEl, indexed, labels));
                choicesEl.appendChild(btn);
            });
        }
    }

    function handleExamAnswer(q, isCorrect, clickedBtn, choicesEl, indexed, labels) {
        choicesEl.querySelectorAll('button').forEach((b) => {
            b.disabled = true;
            if (b.dataset.correct === '1') b.classList.add('is-correct');
        });

        const expBox = document.getElementById('exam-exp-box');
        const expHead = document.getElementById('exam-exp-head');
        const expBody = document.getElementById('exam-exp-body');
        const elimList = document.getElementById('exam-elim-list');
        const nextBtn = document.getElementById('btn-exam-next');

        if (isCorrect) {
            sound.playSuccess();
            examCorrect++;
            pushLiveEvent(liveCombo >= 3 ? 'combo' : 'good');
            if (expHead) { expHead.textContent = '⭕ 正解！素晴らしい情報デザイン眼ニャ！'; expHead.style.color = '#15803D'; }
        } else {
            sound.playAlert();
            clickedBtn.classList.add('is-wrong');
            examWrongList.push(q);
            pushLiveEvent('wrong');
            if (expHead) { expHead.textContent = '❌ 惜しい！下の赤ペン消去法チェックで罠を確認ニャ！'; expHead.style.color = '#BE123C'; }
        }

        const scoreBadge = document.getElementById('exam-score-badge');
        if (scoreBadge) scoreBadge.textContent = `正解: ${examCorrect}`;
        if (expBody) expBody.textContent = q.explanation;

        if (elimList) {
            elimList.innerHTML = '';
            indexed.forEach((ch, idx) => {
                const row = document.createElement('div');
                row.className = `elim-row ${ch.isCorrect ? 'ok' : 'ng'}`;
                row.textContent = `${labels[idx]} ${ch.reason}`;
                elimList.appendChild(row);
            });
        }
        if (expBox) expBox.classList.remove('hidden');

        if (nextBtn) {
            const isLast = examIdx === examPool.length - 1;
            nextBtn.textContent = isLast ? '🏆 退院許可＆専門医免許へ ▶' : '次の問題へ ▶';
            nextBtn.onclick = () => {
                sound.playClick();
                if (isLast) {
                    stopExamTimer();
                    const elapsed = Math.max(1, (Date.now() - examStartMs) / 1000);
                    sessionStats.lastExamSec = elapsed;
                    completedStages.add(5);
                    if (!examIsRetry && examCorrect === examPool.length) {
                        save.stars[5] = true;
                        if (!save.bestExamSec || elapsed < save.bestExamSec) save.bestExamSec = +elapsed.toFixed(1);
                        persistSave();
                    }
                    showResultScreen();
                } else {
                    examIdx++;
                    renderExamQuestion();
                }
            };
        }
    }

    // ==================== 30秒早押し＋2大混同ペア特化タブ ====================
    let blitzTimerId = null;
    let blitzLeftMs = 30000;
    let blitzScore = 0;
    let blitzCombo = 0;
    let blitzMaxCombo = 0;
    let blitzHits = 0;
    let blitzQueue = [];
    let blitzActive = false;
    let blitzMode = 'all';

    function stopBlitzTimer() {
        if (blitzTimerId) { clearInterval(blitzTimerId); blitzTimerId = null; }
        blitzActive = false;
    }

    function initBlitz(mode) {
        stopBlitzTimer();
        blitzMode = mode || blitzMode || 'all';
        document.querySelectorAll('.blitz-tab').forEach((t) => {
            t.classList.toggle('active', t.dataset.bmode === blitzMode);
        });
        blitzLeftMs = 30000;
        blitzScore = 0;
        blitzCombo = 0;
        blitzMaxCombo = 0;
        blitzHits = 0;
        blitzQueue = shuffled(DATA.blitzPools[blitzMode] || DATA.blitzPools.all);
        blitzActive = true;

        const playArea = document.getElementById('blitz-play-area');
        const resArea = document.getElementById('blitz-result-area');
        if (playArea) playArea.classList.remove('hidden');
        if (resArea) resArea.classList.add('hidden');
        updateBlitzHud();
        renderBlitzQuestion();

        const startAt = Date.now();
        blitzTimerId = setInterval(() => {
            blitzLeftMs = Math.max(0, 30000 - (Date.now() - startAt));
            updateBlitzHud();
            if (blitzLeftMs <= 0) finishBlitz();
        }, 80);
    }

    document.querySelectorAll('.blitz-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
            sound.playClick();
            initBlitz(tab.dataset.bmode);
        });
    });

    function updateBlitzHud() {
        const scEl = document.getElementById('blitz-score');
        const cbEl = document.getElementById('blitz-combo');
        const tmEl = document.getElementById('blitz-time-text');
        const flEl = document.getElementById('blitz-time-fill');
        if (scEl) scEl.textContent = `${blitzScore} pts`;
        if (cbEl) cbEl.textContent = `${blitzCombo} COMBO`;
        if (tmEl) tmEl.textContent = `${(blitzLeftMs / 1000).toFixed(1)}s`;
        if (flEl) flEl.style.width = `${(blitzLeftMs / 30000) * 100}%`;
    }

    function renderBlitzQuestion() {
        if (!blitzActive) return;
        const pool = DATA.blitzPools[blitzMode] || DATA.blitzPools.all;
        if (blitzQueue.length === 0) blitzQueue = shuffled(pool);
        const item = blitzQueue.pop();
        const qEl = document.getElementById('blitz-q');
        const optsEl = document.getElementById('blitz-opts');
        const fbEl = document.getElementById('blitz-mini-fb');
        if (qEl) qEl.textContent = item.q;
        if (fbEl) fbEl.textContent = '';
        if (optsEl) {
            optsEl.innerHTML = '';
            item.opts.forEach((optText, idx) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'blitz-opt-btn';
                btn.dataset.ok = idx === item.ans ? '1' : '0';
                btn.textContent = optText;
                btn.addEventListener('click', () => {
                    if (!blitzActive) return;
                    if (idx === item.ans) {
                        sound.playLightOn();
                        blitzCombo++;
                        blitzHits++;
                        if (blitzCombo > blitzMaxCombo) blitzMaxCombo = blitzCombo;
                        const gain = 100 + Math.min(200, (blitzCombo - 1) * 25);
                        blitzScore += gain;
                        btn.classList.add('hit');
                        if (fbEl) fbEl.textContent = `⭕ +${gain} pts！(${blitzCombo}連続)`;
                        pushLiveEvent(blitzCombo >= 5 ? 'combo' : 'good');
                    } else {
                        sound.playHarisen();
                        blitzCombo = 0;
                        btn.classList.add('miss');
                        if (fbEl) fbEl.textContent = `❌ 正解は「${item.opts[item.ans]}」ニャ！`;
                        pushLiveEvent('wrong');
                    }
                    updateBlitzHud();
                    setTimeout(() => { if (blitzActive) renderBlitzQuestion(); }, 180);
                });
                optsEl.appendChild(btn);
            });
        }
    }

    function finishBlitz() {
        stopBlitzTimer();
        sound.playFanfare();
        let isNew = false;
        if (blitzScore > save.blitzBest) { save.blitzBest = blitzScore; isNew = true; persistSave(); }
        const playArea = document.getElementById('blitz-play-area');
        const resArea = document.getElementById('blitz-result-area');
        const titleEl = document.getElementById('blitz-res-title');
        const statsEl = document.getElementById('blitz-res-stats');
        if (playArea) playArea.classList.add('hidden');
        if (resArea) resArea.classList.remove('hidden');
        if (titleEl) titleEl.textContent = isNew ? '🎉 NEW RECORD！30秒早押し自己ベスト更新！' : '⏱️ 30秒タイムアップ！';
        if (statsEl) statsEl.textContent = `スコア：${blitzScore} pts ／ 正答数：${blitzHits}問 ／ 最大コンボ：${blitzMaxCombo}連続（自己ベスト：${save.blitzBest} pts）`;
    }

    const btnBlitzAgain = document.getElementById('btn-blitz-again');
    const btnBlitzToExam = document.getElementById('btn-blitz-to-exam');
    const btnBlitzHome = document.getElementById('btn-blitz-home');
    if (btnBlitzAgain) btnBlitzAgain.addEventListener('click', () => { sound.playClick(); initBlitz(blitzMode); });
    if (btnBlitzToExam) btnBlitzToExam.addEventListener('click', () => { sound.playClick(); goToStage(5); });
    if (btnBlitzHome) btnBlitzHome.addEventListener('click', () => { sound.playClick(); showScreen('title'); });

    // ==================== リザルト＆医師免許＆獲得スタンプ押印 ====================
    function pickEpithet(rate) {
        if (save.ngFound.length >= 4) {
            return {
                title: '【全クソUI生還者】反面教師マスター名医',
                quote: '「寄付もネコCAPTCHAも二重否定も逃げるボタンも全制覇したニャ…今すぐコタツで14時間ゴロゴロするニャ…」'
            };
        }
        if (rate === 1 && sessionStats.didSurgery >= 1) {
            return {
                title: '【神UI整形外科医】伝説のゴロゴロ院長',
                quote: '「クソUIを片っ端から神UIへ整形して満点退院ニャ！金の聴診器よりちゅ〜る食べたいニャ…」'
            };
        }
        if (rate === 1 && sessionStats.usedSimCount >= 2) {
            return {
                title: '【色覚＆読上ガチ勢】宇宙一のUD専門医',
                quote: '「色覚シミュも音声読み上げも完璧に処方したピポ！宇宙で14時間昼寝したいピポ…」'
            };
        }
        if (rate === 1) {
            return {
                title: '【ダークパターン破壊神】伝説のUD名医',
                quote: '「満点でクソUI病棟を完全制圧したニャ！このまま定時退勤するニャ…」'
            };
        }
        return {
            title: '【見習いUI研修医】病棟サバイバー',
            quote: '「もう少しで完全退院だワン！下の復習カルテと再特訓で全問正解を掴み取るワン！」'
        };
    }

    function showResultScreen() {
        showScreen('result');
        sound.playFanfare();
        pushLiveEvent('clear');

        const total = examPool.length;
        const rate = examCorrect / total;
        const ep = pickEpithet(rate);

        const rankEl = document.getElementById('result-rank-badge');
        const epEl = document.getElementById('id-epithet');
        const scLine = document.getElementById('id-score-line');
        const timeEl = document.getElementById('id-time-badge');
        const commentEl = document.getElementById('result-comment');
        const passEl = document.getElementById('passcode-text');
        const copyToast = document.getElementById('copy-toast');

        if (rankEl) rankEl.textContent = rate === 1 ? 'RANK S // 伝説のUD院長' : (rate >= 0.75 ? 'RANK A // 優秀情報デザイン医' : 'RANK B // UI病棟研修医');
        if (epEl) epEl.textContent = ep.title;
        if (scLine) scLine.textContent = `共通テスト実践：${examCorrect} / ${total} 問正解（最大心拍 ${Math.round(sessionStats.maxBpm)} BPM）`;
        if (timeEl) timeEl.textContent = `⏱️ ${sessionStats.lastExamSec.toFixed(1)}秒`;
        if (commentEl) commentEl.textContent = ep.quote;
        if (passEl) passEl.textContent = DATA.passcode;
        if (copyToast) copyToast.textContent = '';

        // 獲得スタンプ自動押印
        const stampsEl = document.getElementById('id-stamps');
        if (stampsEl) {
            stampsEl.innerHTML = '';
            const stamps = [];
            if (rate === 1) stamps.push({ text: '💮 満点UDマスター', gold: true });
            if (save.ngFound.length >= 4) stamps.push({ text: '💮 全クソUI生還(4/4)', gold: true });
            if (sessionStats.didSurgery >= 1) stamps.push({ text: `💮 神UI外科医(${sessionStats.didSurgery}回)`, gold: false });
            if (sessionStats.didMenuBench) stamps.push({ text: '💮 4項目法則実証済', gold: false });
            if (sessionStats.usedSimCount >= 2) stamps.push({ text: '💮 色覚・読上ガチ勢', gold: false });
            if (sessionStats.maxBpm >= 130) stamps.push({ text: `💮 心拍${Math.round(sessionStats.maxBpm)}BPM突破`, gold: false });
            if (stamps.length === 0) stamps.push({ text: '💮 病棟カルテ修了', gold: false });

            stamps.forEach((st) => {
                const sp = document.createElement('span');
                sp.className = `id-stamp ${st.gold ? 'gold' : ''}`;
                sp.textContent = st.text;
                stampsEl.appendChild(sp);
            });
        }

        const uiBar = document.getElementById('bar-ui');
        const udBar = document.getElementById('bar-ud');
        const slBar = document.getElementById('bar-sleep');
        if (uiBar) uiBar.style.width = `${Math.min(100, Math.round(rate * 85 + (completedStages.has(1) ? 15 : 0)))}%`;
        if (udBar) udBar.style.width = `${Math.min(100, Math.round(rate * 80 + Math.min(20, sessionStats.usedSimCount * 10)))}%`;
        if (slBar) slBar.style.width = `${Math.min(100, Math.round(rate * 100))}%`;

        const revSec = document.getElementById('review-section');
        const revList = document.getElementById('review-list');
        const retryWrongBtn = document.getElementById('btn-retry-wrong');

        if (examWrongList.length > 0) {
            if (revSec) revSec.classList.remove('hidden');
            if (retryWrongBtn) retryWrongBtn.classList.remove('hidden');
            if (revList) {
                revList.innerHTML = '';
                examWrongList.forEach((wq) => {
                    const div = document.createElement('div');
                    div.className = 'review-item';
                    div.innerHTML = `
                        <strong>【${wq.topic}（${wq.ref}）】${wq.question}</strong>
                        <div>✅ 正解：${wq.choices[wq.answerIndex]}</div>
                        <div style="color:#475569;margin-top:4px;">💡 ${wq.explanation}</div>
                    `;
                    revList.appendChild(div);
                });
            }
        } else {
            if (revSec) revSec.classList.add('hidden');
            if (retryWrongBtn) retryWrongBtn.classList.add('hidden');
        }
    }

    // モーダル制御
    function closeDisasterModal() {
        const m = document.getElementById('modal-disaster');
        if (m) m.classList.add('hidden');
    }
    const btnCloseDis = document.getElementById('btn-close-disaster');
    const btnCloseDisOk = document.getElementById('btn-close-disaster-ok');
    if (btnCloseDis) btnCloseDis.addEventListener('click', () => { sound.playClick(); closeDisasterModal(); });
    if (btnCloseDisOk) btnCloseDisOk.addEventListener('click', () => { sound.playClick(); closeDisasterModal(); });

    function openNgGallery() {
        sound.playClick();
        const modal = document.getElementById('modal-ng-gallery');
        const list = document.getElementById('ng-gallery-list');
        const banner = document.getElementById('ng-gallery-banner');
        if (banner) banner.classList.toggle('hidden', save.ngFound.length < 4);
        if (list) {
            list.innerHTML = '';
            Object.values(DATA.ngGallery).forEach((ng) => {
                const unlocked = save.ngFound.includes(ng.id);
                const div = document.createElement('div');
                div.className = `ng-item ${unlocked ? 'unlocked' : ''}`;
                if (unlocked) div.innerHTML = `<h4>✅ ${ng.badge}：${ng.title}</h4><p>${ng.lesson}</p>`;
                else div.innerHTML = `<h4>🔒 ${ng.badge}：？？？</h4><p>未回収 — LAB 1 のクソUIの罠をあえて体験すると解放！</p>`;
                list.appendChild(div);
            });
        }
        if (modal) modal.classList.remove('hidden');
    }

    const btnOpenNg = document.getElementById('btn-open-ng');
    const btnCloseNg = document.getElementById('btn-close-ng');
    if (btnOpenNg) btnOpenNg.addEventListener('click', openNgGallery);
    if (btnCloseNg) btnCloseNg.addEventListener('click', () => {
        sound.playClick();
        const m = document.getElementById('modal-ng-gallery');
        if (m) m.classList.add('hidden');
    });

    const btnCopy = document.getElementById('btn-copy-passcode');
    if (btnCopy) {
        btnCopy.addEventListener('click', () => {
            sound.playClick();
            const txt = DATA.passcode;
            const toast = document.getElementById('copy-toast');
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(txt).then(() => {
                    if (toast) toast.textContent = '✅ あいことばをコピーしました！そのまま Google Classroom に貼り付けてね。';
                }).catch(() => {
                    if (toast) toast.textContent = `手動でコピーしてください：${txt}`;
                });
            } else {
                if (toast) toast.textContent = `手動でコピーしてください：${txt}`;
            }
        });
    }

    const btnRetryWrong = document.getElementById('btn-retry-wrong');
    if (btnRetryWrong) {
        btnRetryWrong.addEventListener('click', () => {
            sound.playClick();
            const subset = examWrongList.slice();
            showScreen(5);
            initStage5(subset);
        });
    }
    const btnResultBlitz = document.getElementById('btn-result-blitz');
    if (btnResultBlitz) btnResultBlitz.addEventListener('click', () => { sound.playClick(); goToStage('blitz'); });
    const btnRetryExam = document.getElementById('btn-retry-exam');
    if (btnRetryExam) btnRetryExam.addEventListener('click', () => { sound.playClick(); goToStage(5); });
    const btnBackTitle = document.getElementById('btn-back-title');
    if (btnBackTitle) btnBackTitle.addEventListener('click', () => { sound.playClick(); showScreen('title'); });

    refreshTitleStats();
})();
