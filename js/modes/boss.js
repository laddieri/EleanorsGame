// ============================================================
//  THE GRUMPY BLOB KING: the boss at the end of each world!
//  He stole 3 baby axolotls. Dodge him while he hops around, and
//  when he gets dizzy, bop him on the head. 3 bops and you win!
//
//  The boss fight is really a meadow level with one small room, so
//  everybody's powers work just like they do in the meadow.
//  walk.js calls the functions in here at the right moments.
// ============================================================
'use strict';

const BlobKing = (() => {
    const GY = MODES.walk.GY;
    const GRAV = 0.6, AIR = 46;          // his hops: gravity and how long he's in the air
    const HALF = 62;                     // half as wide as he is
    const EDGE = 215;                    // he never lands closer to the walls than this, so nobody gets stuck
                                         // in a corner and the little platforms never cover his head
    let L, K, d, world;

    // What he does before getting dizzy, for each world and each bop you've landed:
    // hop = jump at you, wave = jump that makes shockwaves,
    // spit = throw a little blob, slam = jump way up high and squash down
    const PLANS = {
        1: [['hop', 'hop'], ['hop', 'hop', 'hop'], ['hop', 'wave', 'wave']],
        2: [['spit', 'hop', 'wave'], ['spit', 'wave', 'wave'], ['slam', 'spit', 'wave']],
        3: [['wave', 'spit', 'wave'], ['slam', 'spit', 'wave', 'wave'], ['slam', 'spit', 'slam', 'wave']]
    };
    const HELLO = { 1: 'HA HA! These babies are MINE now!', 2: 'You AGAIN?! HMPH!', 3: 'Go away! This is MY party!' };
    const OUCH = ['OW! My crown!', 'HEY! No fair!', 'Oof...'];
    // What he says after you win: [when, words]
    const BYE = {
        1: [[20, 'OW ow ow! FINE. Take them!'], [130, "I'll be back! HMPH!"]],
        2: [[20, 'Not AGAIN!'], [120, 'Why do YOU have so many friends?'], [230, "...sniff... I'm NOT crying!"]],
        3: [[20, 'WAAAAAH!'], [120, 'I only took them because...'], [220, '...I wanted somebody to play with.'], [340, 'You want to be MY friend?!'], [450, 'BEST DAY EVER!']]
    };
    const LEAVES = { 1: 220, 2: 330 };           // when he hops away (in world 3 he stays!)
    const DONE = { 1: 310, 2: 420, 3: 560 };     // when the level ends
    const FRIENDS_AT = 340;

    // ---------- building the room ----------
    function build(level) {
        d = level.d; world = level.world;
        L = {
            boss: true, solids: [{ x: -300, y: GY, w: W + 600, h: 300, kind: 'ground' }], plats: [], movers: [], winds: [], fires: [], enemies: [], flowers: [],
            stars: [], tacos: [], babies: [], friends: [], decor: [], fireballs: [], end: W, flag: null, house: null,
            waves: [], lobs: [], check: { x: 0, on: false }
        };
        const star = (x, y, o) => L.stars.push(Object.assign({ x, y, got: false }, o));
        L.plats.push({ x: 20, y: GY - 88, w: 115, h: 18 }, { x: W - 135, y: GY - 88, w: 115, h: 18 });
        for (const x0 of [38, W - 118]) for (let i = 0; i < 3; i++) star(x0 + i * 40, GY - 120);
        for (let i = 0; i < 6; i++) star(330 + i * 60, GY - 40);
        // six stars fall out of him with every bop ("off" = not here yet)
        for (let k = 0; k < 18; k++) star(0, 0, { off: true, drop: Math.floor(k / 6), home: 110 + (k % 6) * 148 });
        L.tacos.push({ x: 78, y: GY - 150, got: false }, { x: W - 78, y: GY - 150, got: false, off: true });
        for (let k = 0; k < 3; k++) L.babies.push({ x: W / 2 - 46 + k * 46, y: 158, got: false, off: true });
        [[40, 'tree'], [250, 'bush'], [390, 'flowers'], [600, 'mushroom'], [720, 'pine'], [905, 'tree']].forEach(([x, kind], i) =>
            L.decor.push({ x, kind, s: 1, hue: i / 6 }));
        K = L.king = {
            x: 700, y: -160, vx: 0, vy: 0, bops: 0, state: 'enter', tm: 0, plan: [], move: '', face: -1, sq: 0,
            say: '', sayT: 0, target: 0, wave: false, shown: true, friend: false, sad: false
        };
        return L;
    }

    // Start again after losing all your hearts: he remembers how many bops you landed!
    function resume(bops) {
        K.bops = bops;
        K.y = GY;
        for (const s of L.stars) if (s.off && s.drop < bops) { s.off = false; s.x = s.home; s.y = GY - 22; }
        if (bops >= 1) L.tacos[1].off = false;
        makePlan();
        K.state = 'rest'; K.tm = 100;
    }

    // ---------- the king's brain ----------
    function say(words) { K.say = words; K.sayT = 105; }
    function makePlan() { K.plan = PLANS[world][K.bops].slice(); }

    function nearest(PL) {
        const on = PL.filter(p => !p.ko && p.state !== 'dead');
        const list = on.length ? on : PL;
        return list.reduce((a, b) => (Math.abs(b.x - K.x) < Math.abs(a.x - K.x) ? b : a));
    }

    function nextMove() {
        if (!K.plan.length) {
            K.state = 'dizzy'; K.tm = Math.round(330 - d * 100);
            Sound.play('slurp');
            return;
        }
        K.move = K.plan.shift();
        K.state = K.move === 'spit' ? 'spit' : 'warn';
        K.tm = K.move === 'spit' ? 50 : Math.round(48 - d * 14);
        Sound.play('charge');
    }

    function thud(waves) {
        K.y = GY; K.vy = 0; K.sq = 1;
        Sound.play('pound');
        FX.shake(waves ? 9 : 5);
        FX.dust(K.x - 40, GY, 6); FX.dust(K.x + 40, GY, 6);
        if (waves) for (const dir of [-1, 1]) L.waves.push({ x: K.x + dir * 50, dir, v: 3.6 + d * 1.8 });
        K.state = 'rest'; K.tm = Math.round(34 - d * 10);
    }

    function update(t, PL) {
        if (K.sayT > 0) K.sayT--;
        K.sq *= 0.88;
        const foe = nearest(PL), fx = foe.x + foe.w / 2;
        if (!['air', 'fall', 'dizzy', 'ouch', 'end'].includes(K.state)) K.face = fx < K.x ? -1 : 1;

        switch (K.state) {
            case 'enter':
                K.tm++;
                if (K.y < GY) { K.vy += GRAV; K.y = Math.min(GY, K.y + K.vy); if (K.y === GY) { K.sq = 1; Sound.play('pound'); FX.shake(9); FX.dust(K.x, GY, 12); say(HELLO[world]); } }
                if (K.tm > 170) { makePlan(); nextMove(); }
                break;
            case 'rest':
                if (--K.tm <= 0) nextMove();
                break;
            case 'warn':          // he squishes down... get ready!
                K.sq = lerp(K.sq, 0.9, 0.25);
                if (--K.tm > 0) break;
                Sound.play('boing');
                K.sq = -0.6;
                if (K.move === 'slam') { K.state = 'up'; K.vy = -20; }
                else {
                    K.target = clamp(K.x + clamp(fx - K.x, -340, 340), EDGE, W - EDGE);
                    K.vx = (K.target - K.x) / AIR; K.vy = -GRAV * AIR / 2;
                    K.state = 'air';
                }
                break;
            case 'air':
                K.x += K.vx; K.vy += GRAV; K.y += K.vy;
                if (K.vy > 0 && K.y >= GY) thud(K.move === 'wave');
                break;
            case 'up':
                K.y += K.vy;
                if (K.y < -240) { K.state = 'hover'; K.tm = Math.round(120 - d * 25); K.target = fx; }
                break;
            case 'hover':         // his shadow follows you, then stops: run!
                if (K.tm > 46) K.x = clamp(K.x + clamp(fx - K.x, -5, 5), EDGE, W - EDGE);
                if (--K.tm <= 0) { K.state = 'fall'; K.vy = 17; K.y = -120; }
                break;
            case 'fall':
                K.y += K.vy;
                if (K.y >= GY) thud(true);
                break;
            case 'spit':
                K.sq = Math.sin(K.tm * 0.5) * 0.25;
                if (K.tm === 22 && L.enemies.filter(e => e.alive).length + L.lobs.length < 2) {
                    Sound.play('pop');
                    const to = clamp(fx + (Math.random() - 0.5) * 160, 60, W - 60);
                    L.lobs.push({ x: K.x, y: GY - 70, vx: (to - K.x) / 60, vy: -14 });
                }
                if (--K.tm <= 0) { K.state = 'rest'; K.tm = 45; }
                break;
            case 'dizzy':
                if (--K.tm <= 0) { makePlan(); K.state = 'rest'; K.tm = 20; say("Ha! You can't bop me!"); }
                break;
            case 'ouch':
                K.sq = Math.sin(K.tm * 0.4) * 0.3;
                if (--K.tm <= 0) { makePlan(); K.state = 'rest'; K.tm = 30; }
                break;
            case 'end':
                ending(PL);
                break;
        }

        // shockwaves run along the ground: jump over them!
        for (const w of L.waves) w.x += w.dir * w.v;
        L.waves = L.waves.filter(w => w.x > -40 && w.x < W + 40);
        // little blobs he threw land and start walking around
        for (const b of L.lobs) {
            b.x += b.vx; b.vy += 0.45; b.y += b.vy;
            if (b.vy > 0 && b.y >= GY) {
                b.landed = true;
                FX.dust(b.x, GY, 6);
                L.enemies.push({ kind: 'blob', x: b.x - 17, y: GY - 30, w: 34, h: 30, vx: b.vx < 0 ? -1 : 1, minX: 10, maxX: W - 10, alive: true, dead: 0, t: 0 });
            }
        }
        L.lobs = L.lobs.filter(b => !b.landed);
        // stars that fell out of him bounce along the ground
        for (const s of L.stars) {
            if (s.off || s.got || s.vy == null) continue;
            s.vy += 0.4; s.x += s.vx; s.y += s.vy;
            if (s.y > GY - 22) { s.y = GY - 22; s.vy *= -0.55; s.vx *= 0.7; if (Math.abs(s.vy) < 1) s.vy = null; }
            if (s.x < 24 || s.x > W - 24) { s.x = clamp(s.x, 24, W - 24); s.vx *= -1; }
        }
    }

    // ---------- bopping! ----------
    function bop(P) {
        K.bops++;
        K.state = 'ouch'; K.tm = 95;
        K.sq = 1;
        Sound.play('stomp'); Sound.play('crash');
        FX.shake(10);
        FX.burst(K.x, GY - 60, { count: 26, colors: ['#A77BEA', '#FFD400', '#FFFFFF'], speed: 6, life: 36, shape: 'star', size: 7 });
        Game.addScore(1000, K.x, GY - 150, '#FFD400');
        for (const s of L.stars) {
            if (s.drop !== K.bops - 1) continue;
            s.off = false; s.x = K.x; s.y = GY - 80;
            s.vx = (Math.random() - 0.5) * 11; s.vy = -7 - Math.random() * 5;
        }
        if (K.bops === 1) L.tacos[1].off = false;
        // one baby gets out of the cage
        const b = L.babies[K.bops - 1];
        b.got = true;
        P.followers.push(b);
        Game.collectBaby(b.x, b.y);
        if (K.bops < 3) {
            say(OUCH[K.bops - 1]);
            Checkpoint.reach(L, W / 2, 230, K.bops);
            return;
        }
        // that's 3! Everything stops being scary.
        K.state = 'end'; K.tm = 0; K.sad = true;
        for (const e of L.enemies) if (e.alive) { e.alive = false; e.dead = 30; }
        L.waves = []; L.lobs = [];
        Sound.stopMusic();
        Sound.play('win');
        FX.confetti(W / 2, 200, 90);
    }

    function ending(PL) {
        K.tm++;
        const line = BYE[world].find(l => l[0] === K.tm);
        if (line) say(line[1]);
        // leftover stars fly to you
        const p = nearest(PL), px0 = p.x + p.w / 2, py = p.y + p.h / 2;
        if (K.tm > 60) for (const s of L.stars) if (!s.got && !s.off) { s.vy = null; s.x += (px0 - s.x) * 0.08; s.y += (py - s.y) * 0.08; }

        if (world === 3) {
            if (K.tm < FRIENDS_AT && K.tm % 9 === 0) FX.burst(K.x + (K.tm % 2 ? 22 : -22), K.y - 66, { count: 2, color: '#7FD4FF', speed: 2.5, angle: -Math.PI / 2, spread: 2, life: 26, shape: 'circle', size: 5 });
            if (K.tm === FRIENDS_AT) { K.friend = true; K.sad = false; Sound.play('baby'); Sound.music('house'); }
            if (K.tm > FRIENDS_AT) {
                K.y = GY - Math.abs(Math.sin((K.tm - FRIENDS_AT) * 0.09)) * 40;
                if (K.tm % 40 === 0) FX.confetti(K.x, 220, 30);
            }
        } else if (K.tm > LEAVES[world]) {
            // boing, boing, away he goes
            K.face = 1; K.x += 7;
            K.y = GY - Math.abs(Math.sin((K.tm - LEAVES[world]) * 0.12)) * 90;
        }
        if (K.tm === DONE[world]) Game.levelDone();
    }

    // Is this player touching the king (or something he made)? hurt = walk.js's hurt function
    function touch(P, hurt) {
        const feet = P.y + P.h, cx = P.x + P.w / 2;
        if (K.state === 'end') {
            if (K.friend && P.vy > 0 && Math.abs(cx - K.x) < HALF + 6 && feet > K.y - 88 && feet < K.y - 40) { P.vy = -14; P.onGround = false; P.cut = false; P.pounding = false; Sound.play('boing'); }
            return;
        }
        // shockwaves roll right past Harry's big feet
        if (Game.char.ability !== 'tough') for (const w of L.waves) if (Math.abs(cx - w.x) < P.w / 2 + 6 && feet > GY - 20) hurt(w.x);

        const dizzy = K.state === 'dizzy';
        const tall = dizzy ? 66 : 84;
        const box = { x: K.x - HALF, y: K.y - tall, w: HALF * 2, h: tall };
        if (K.state === 'hover' || K.state === 'up' || !overlap(P, box)) return;
        const fromAbove = (P.vy > 0 && feet - box.y < 22 + P.vy) || P.pounding;
        if (dizzy && (fromAbove || P.dashT > 0)) {
            bop(P);
            bounceOff(P, -13);
        } else if (dizzy || K.state === 'ouch') {
            return;                               // he's too dizzy to hurt anyone
        } else if (fromAbove && K.state !== 'fall') {
            // too bouncy! wait until he's dizzy
            bounceOff(P, -12);
            K.sq = 0.5;
            Sound.play('boing');
            FX.text(K.x, K.y - 130, 'Too bouncy! Wait till he\'s dizzy!', '#FFFFFF', 20);
        } else if (K.state === 'air' || K.state === 'fall') {
            hurt(K.x);                            // squashed!
        } else {
            // he's just standing there: bump into him and you get pushed back
            P.vx = (cx < K.x ? -1 : 1) * 7; P.launch = 10; P.dashT = 0;
            K.sq = 0.4;
            Sound.play('land');
        }
    }

    function bounceOff(P, vy) {
        P.vy = vy; P.vx = (P.x + P.w / 2 < K.x ? -1 : 1) * 6;
        P.pounding = false; P.dashT = 0; P.launch = 16;
        P.airJumps = 0; P.dashUsed = false; P.cut = false; P.onGround = false;
    }

    // ---------- drawing ----------
    // The king with his feet at (x, y). o: { t, face, sq, mood: 'grumpy' | 'dizzy' | 'sad' | 'happy', s }
    function drawKing(g, x, y, o) {
        const t = o.t, mood = o.mood || 'grumpy', sq = clamp(o.sq || 0, -1, 1), f = o.face || 1;
        const wob = Math.sin(t * 0.08) * 0.025 + sq * 0.22;
        g.save();
        g.translate(x, y);
        g.scale((o.s || 1) * (1 + wob), (o.s || 1) * (1 - wob));
        if (mood === 'dizzy') g.rotate(Math.sin(t * 0.07) * 0.07);
        // royal cape and body
        g.fillStyle = '#C62845';
        g.beginPath(); g.moveTo(-f * 30, -78); g.quadraticCurveTo(-f * 92, -40, -f * 84, 0); g.lineTo(0, 0); g.fill();
        g.fillStyle = '#5A32A0'; g.beginPath(); g.ellipse(0, -40, 66, 46, 0, 0, TAU); g.fill();
        g.fillRect(-60, -24, 120, 24);
        g.fillStyle = '#8E5BD6'; g.beginPath(); g.ellipse(0, -44, 61, 42, 0, 0, TAU); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.ellipse(-24, -70, 16, 8, -0.4, 0, TAU); g.fill();
        // fluffy collar
        g.fillStyle = '#FFFFFF';
        for (let i = -5; i <= 5; i++) { g.beginPath(); g.arc(i * 11.5, -8 + Math.abs(i) * -1.2, 8, 0, TAU); g.fill(); }
        // eyes
        const ex = f * 8;
        for (const s of [-1, 1]) {
            const cx = ex + s * 19;
            g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(cx, -50, 13, 0, TAU); g.fill();
            g.strokeStyle = '#2A1050'; g.lineWidth = 3;
            if (mood === 'dizzy') {
                g.beginPath();
                for (let a = 0; a < 11; a += 0.4) { const r = a; g.lineTo(cx + Math.cos(a + t * 0.12) * r, -50 + Math.sin(a + t * 0.12) * r); }
                g.stroke();
            } else if (mood === 'happy') {
                g.fillStyle = '#8E5BD6'; g.fillRect(cx - 14, -64, 28, 28);
                g.beginPath(); g.arc(cx, -46, 9, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
            } else {
                g.fillStyle = '#2A1050'; g.beginPath(); g.arc(cx + f * 4, mood === 'sad' ? -46 : -48, 6, 0, TAU); g.fill();
                g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(cx + f * 4 - 2, -50, 2, 0, TAU); g.fill();
            }
            // eyebrows
            if (mood === 'grumpy' || mood === 'sad') {
                const k = mood === 'grumpy' ? 1 : -1;
                g.lineWidth = 6; g.beginPath(); g.moveTo(cx + s * 13, -66 - k * 4); g.lineTo(cx - s * 11, -66 + k * 5); g.stroke();
            }
        }
        // mouth and cheeks
        g.strokeStyle = '#2A1050'; g.lineWidth = 4; g.lineCap = 'round';
        g.beginPath();
        if (mood === 'happy') { g.fillStyle = '#2A1050'; g.arc(ex, -34, 13, 0, Math.PI); g.fill(); g.fillStyle = '#FF7FB6'; g.beginPath(); g.arc(ex, -25, 5, 0, TAU); g.fill(); }
        else if (mood === 'dizzy') { g.ellipse(ex, -27, 7, 6, 0, 0, TAU); g.stroke(); }
        else { g.arc(ex, -18, 12, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); }
        g.lineCap = 'butt';
        g.fillStyle = 'rgba(255,130,180,0.5)';
        g.beginPath(); g.arc(ex - 36, -34, 7, 0, TAU); g.arc(ex + 36, -34, 7, 0, TAU); g.fill();
        // crown
        g.translate(mood === 'grumpy' ? 0 : 12, -82); g.rotate(mood === 'grumpy' ? 0 : 0.25);
        g.fillStyle = '#FFD400';
        g.beginPath(); g.moveTo(-28, 4); g.lineTo(-32, -26); g.lineTo(-15, -11); g.lineTo(0, -34); g.lineTo(15, -11); g.lineTo(32, -26); g.lineTo(28, 4); g.fill();
        px(g, '#E0A000', -28, -1, 56, 5);
        for (const [cx, c] of [[-16, '#FF4F8B'], [0, '#3D8BFF'], [16, '#3DDC84']]) { g.fillStyle = c; g.beginPath(); g.arc(cx, -7, 4, 0, TAU); g.fill(); }
        g.restore();
        if (mood === 'dizzy') for (let i = 0; i < 4; i++) {
            const a = t * 0.07 + i * TAU / 4;
            drawStarShape(g, x + Math.cos(a) * 62, y - 112 + Math.sin(a) * 13, 9, t * 0.05, '#FFE45C');
        }
    }

    // Things behind the players: cage, shadow, the king
    function draw(g, t, camY) {
        // the cage hanging from the clouds (the babies inside are drawn by walk.js)
        const y = -camY;
        px(g, '#8A8FA8', W / 2 - 2, y - 200, 4, 290);
        g.fillStyle = 'rgba(42,34,70,0.35)'; g.fillRect(W / 2 - 78, y + 96, 156, 76);

        // his shadow shows where he'll land
        if (K.y < GY) {
            const high = clamp((GY - K.y) / 400, 0, 1);
            const warn = K.state === 'hover' || K.state === 'fall';
            g.fillStyle = warn ? 'rgba(200,30,60,0.4)' : `rgba(30,15,50,${0.35 - high * 0.15})`;
            g.beginPath(); g.ellipse(K.x, GY + 4 - camY, warn ? 70 : 66 - high * 26, 11, 0, 0, TAU); g.fill();
        }
        for (const b of L.lobs) {
            g.fillStyle = '#6B3FB8'; g.beginPath(); g.arc(b.x, b.y - 14 - camY, 15, 0, TAU); g.fill();
            g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(b.x - 5, b.y - 17 - camY, 4, 0, TAU); g.arc(b.x + 6, b.y - 17 - camY, 4, 0, TAU); g.fill();
        }
        const mood = K.friend ? 'happy' : K.sad ? 'sad' : K.state === 'dizzy' || K.state === 'ouch' ? 'dizzy' : 'grumpy';
        const flat = K.state === 'dizzy' ? 0.55 : 0;
        if (K.x < W + 150) drawKing(g, K.x, K.y - camY, { t, face: K.face, sq: K.sq + flat, mood });
        for (const w of L.waves) {
            const x = w.x, yy = GY - camY;
            g.fillStyle = '#FFE14D';
            g.beginPath(); g.moveTo(x - w.dir * 26, yy); g.quadraticCurveTo(x - w.dir * 4, yy - 8, x + w.dir * 4, yy - 27); g.quadraticCurveTo(x + w.dir * 16, yy - 10, x + w.dir * 14, yy); g.fill();
            g.fillStyle = '#FF9A2E';
            g.beginPath(); g.moveTo(x - w.dir * 12, yy); g.quadraticCurveTo(x, yy - 5, x + w.dir * 4, yy - 16); g.lineTo(x + w.dir * 9, yy); g.fill();
        }
    }

    // Things in front: cage bars, speech, hearts
    function drawFront(g, t, camY) {
        const y = -camY;
        g.fillStyle = '#B9BED0';
        for (let i = 0; i <= 6; i++) g.fillRect(W / 2 - 80 + i * 26, y + 94, 4, 80);
        g.fillStyle = '#8A8FA8'; rrect(g, W / 2 - 86, y + 86, 172, 11, 5); g.fill(); rrect(g, W / 2 - 86, y + 170, 172, 11, 5); g.fill();

        if (K.state === 'dizzy') {
            const by = K.y - 150 - camY + Math.sin(t * 0.15) * 7;
            outlinedText(g, 'BOP HIM!', K.x, by - 14, 28, '#FFD400', '#7A2A00');
            g.fillStyle = '#FFD400'; g.beginPath(); g.moveTo(K.x - 13, by + 6); g.lineTo(K.x + 13, by + 6); g.lineTo(K.x, by + 22); g.fill();
        } else if (K.sayT > 0 && K.x < W + 60) drawSpeech(g, clamp(K.x, 170, W - 170), K.y - 124 - camY, K.say, Math.min(1, K.sayT / 15), '#8E5BD6');

        if (K.state === 'end') return;
        outlinedText(g, 'GRUMPY BLOB KING', W / 2 - 38, 58, 17, '#FFFFFF', '#5A32A0');
        for (let i = 0; i < 3; i++) drawHeart(g, W / 2 + 70 + i * 26, 50, 18, i < 3 - K.bops ? '#A05BFF' : '#3a2a4a', '#2A1050');
    }

    return { build, resume, update, touch, draw, drawFront, drawKing, progress: () => K.bops / 3, king: () => K };
})();

// The boss fight borrows everything else from the meadow levels
MODES.boss = Object.assign({}, MODES.walk, {
    music: 'boss', icon: '👑',
    tip: 'Jump away when he hops! When he\'s DIZZY, bop him on the head. 3 bops to win!',
    progress: () => BlobKing.progress()
});
