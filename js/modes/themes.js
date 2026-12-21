// ============================================================
//  MEADOW THEMES: what makes each meadow level special!
//
//  Every theme can have:
//    icon, tip     shown on the map and before the level starts
//    music         which song to play (see SONGS in audio.js)
//    pal           colors that are different from the world's usual ones
//    decor         which plants and things grow on the ground
//    water         color of the river at the bottom of the pits
//    gravity       1 = normal, 0.5 = floaty like the moon
//    chunks        this level's own special pieces. Each one gets x and
//                  returns where the next piece starts (just like in walk.js)
//    tick(w)       runs 60 times a second
//    back / front  draws extra scenery behind / in front of everything
//  "w" is the world: w.L = the level, w.PL = players, w.cam = camera, w.t = time.
//
//  Levels that aren't in this list use the classic meadow.
// ============================================================
'use strict';

const THEMES = (() => {
    const GY = 450; // top of the ground (same as in walk.js)
    const wrap = (v, n) => ((v % n) + n) % n;

    // ---------- Plants and things on the ground ----------
    const decor = {
        sunflower(g, x, y, s, hue, p, t) {
            g.strokeStyle = '#3DA83D'; g.lineWidth = 5 * s;
            const h = 80 * s, sway = Math.sin(t * 0.03 + x * 0.01) * 3;
            g.beginPath(); g.moveTo(x, y); g.lineTo(x + sway, y - h); g.stroke();
            g.fillStyle = '#4CC85A';
            g.beginPath(); g.ellipse(x + 11 * s, y - h * 0.4, 13 * s, 6 * s, -0.5, 0, TAU); g.ellipse(x - 11 * s, y - h * 0.55, 13 * s, 6 * s, 0.5, 0, TAU); g.fill();
            g.fillStyle = '#FFD21F';
            for (let i = 0; i < 10; i++) { const a = i * TAU / 10; g.beginPath(); g.ellipse(x + sway + Math.cos(a) * 18 * s, y - h + Math.sin(a) * 18 * s, 10 * s, 6 * s, a, 0, TAU); g.fill(); }
            g.fillStyle = '#7A4A22'; g.beginPath(); g.arc(x + sway, y - h, 13 * s, 0, TAU); g.fill();
        },
        hive(g, x, y, s, hue, p) {
            g.fillStyle = p.trunk; g.fillRect(x - 3, y - 30 * s, 6, 30 * s);
            for (let i = 0; i < 4; i++) {
                g.fillStyle = i % 2 ? '#E8A82A' : '#F7C548';
                rrect(g, x - (24 - i * 5) * s, y - (44 + i * 12) * s, (48 - i * 10) * s, 14 * s, 7 * s); g.fill();
            }
            g.fillStyle = '#5A3A12'; g.beginPath(); g.arc(x, y - 38 * s, 5 * s, 0, TAU); g.fill();
        },
        cactus(g, x, y, s) {
            g.strokeStyle = '#3FA35A'; g.lineCap = 'round';
            g.lineWidth = 20 * s; g.beginPath(); g.moveTo(x, y - 4); g.lineTo(x, y - 66 * s); g.stroke();
            g.lineWidth = 12 * s; g.beginPath();
            g.moveTo(x, y - 26 * s); g.lineTo(x - 22 * s, y - 26 * s); g.lineTo(x - 22 * s, y - 44 * s);
            g.moveTo(x, y - 36 * s); g.lineTo(x + 22 * s, y - 36 * s); g.lineTo(x + 22 * s, y - 56 * s); g.stroke();
            g.lineCap = 'butt';
            g.fillStyle = '#FF6FA8'; g.beginPath(); g.arc(x, y - 78 * s, 7 * s, 0, TAU); g.fill();
        },
        chili(g, x, y, s) {
            g.fillStyle = '#3DA83D'; g.beginPath(); g.arc(x - 8 * s, y - 16 * s, 16 * s, 0, TAU); g.arc(x + 10 * s, y - 18 * s, 18 * s, 0, TAU); g.fill();
            g.fillStyle = '#E8302E';
            for (const [a, b] of [[-14, -14], [2, -8], [16, -18], [4, -26]]) { g.beginPath(); g.ellipse(x + a * s, y + b * s, 3.5 * s, 9 * s, 0.3, 0, TAU); g.fill(); }
        },
        tulips(g, x, y, s, hue) {
            const cols = ['#FF5A6E', '#FF9A3D', '#FFE14D', '#4AA8FF', '#A06BFF'];
            for (let i = 0; i < 5; i++) {
                const fx = x + (i - 2) * 13;
                g.fillStyle = '#3DA83D'; g.fillRect(fx - 1.5, y - 20 * s, 3, 20 * s);
                g.fillStyle = cols[(i + Math.floor(hue * 5)) % 5];
                g.beginPath(); g.moveTo(fx - 6, y - 32 * s); g.lineTo(fx - 3, y - 26 * s); g.lineTo(fx, y - 33 * s); g.lineTo(fx + 3, y - 26 * s); g.lineTo(fx + 6, y - 32 * s);
                g.quadraticCurveTo(fx + 7, y - 17 * s, fx, y - 17 * s); g.quadraticCurveTo(fx - 7, y - 17 * s, fx - 6, y - 32 * s); g.fill();
            }
        },
        reeds(g, x, y, s, hue, p, t) {
            for (let i = 0; i < 4; i++) {
                const fx = x + (i - 1.5) * 9, h = (44 + ((i * 17 + Math.floor(hue * 20)) % 24)) * s, sway = Math.sin(t * 0.03 + i + x) * 3;
                g.strokeStyle = p.leaf; g.lineWidth = 3; g.beginPath(); g.moveTo(fx, y); g.lineTo(fx + sway, y - h); g.stroke();
                g.fillStyle = '#8A5426'; rrect(g, fx + sway - 4, y - h - 16, 8, 20, 4); g.fill();
            }
        },
        basket(g, x, y, s) {
            g.strokeStyle = '#8A5426'; g.lineWidth = 4 * s; g.beginPath(); g.arc(x, y - 26 * s, 20 * s, Math.PI, 0); g.stroke();
            g.fillStyle = '#D79A55'; rrect(g, x - 28 * s, y - 28 * s, 56 * s, 28 * s, 5); g.fill();
            g.fillStyle = '#B5763C'; for (let i = 0; i < 3; i++) g.fillRect(x - 26 * s, y - (22 - i * 8) * s, 52 * s, 2);
            g.fillStyle = '#FF5A6E'; g.fillRect(x - 30 * s, y - 32 * s, 60 * s, 7 * s);
            g.fillStyle = '#FFFFFF'; for (let i = 0; i < 4; i++) g.fillRect(x + (-26 + i * 15) * s, y - 32 * s, 7 * s, 7 * s);
        },
        parasol(g, x, y, s, hue) {
            const c = hue > 0.5 ? '#FF5A6E' : '#4AA8FF';
            g.fillStyle = '#FFFFFF'; g.fillRect(x - 2, y - 100 * s, 5, 100 * s);
            g.fillStyle = c; g.beginPath(); g.arc(x, y - 78 * s, 50 * s, Math.PI, 0); g.fill();
            g.fillStyle = '#FFFFFF'; g.beginPath(); g.ellipse(x, y - 78 * s, 17 * s, 50 * s, 0, Math.PI, 0); g.fill();
        },
        lampPost(g, x, y, s, hue, p, t) {
            g.fillStyle = '#4A2A4A'; g.fillRect(x - 3, y - 96, 6, 96); g.fillRect(x - 3, y - 96, 30, 5);
            const sway = Math.sin(t * 0.04 + x) * 2, c = hue > 0.5 ? '#FFC23D' : '#FF6FA8';
            g.fillStyle = hue > 0.5 ? 'rgba(255,194,61,0.25)' : 'rgba(255,111,168,0.25)'; g.beginPath(); g.arc(x + 23 + sway, y - 72, 28, 0, TAU); g.fill();
            g.fillStyle = c; g.beginPath(); g.ellipse(x + 23 + sway, y - 72, 14, 17, 0, 0, TAU); g.fill();
            g.fillStyle = '#7A2A4A'; g.fillRect(x + 16 + sway, y - 91, 14, 4); g.fillRect(x + 16 + sway, y - 57, 14, 4);
        },
        windmill(g, x, y, s, hue, p, t) {
            g.fillStyle = '#FFFFFF'; g.fillRect(x - 2, y - 56 * s, 4, 56 * s);
            g.save(); g.translate(x, y - 56 * s); g.rotate(t * 0.08 + hue * 6);
            ['#FF6FA8', '#FFD400', '#6FD8FF', '#B784FF'].forEach(c => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(20 * s, -20 * s, 0, -26 * s); g.closePath(); g.fill(); g.rotate(TAU / 4); });
            g.restore();
        },
        bigTree(g, x, y, s, hue, p) {
            g.fillStyle = p.trunk;
            g.beginPath(); g.moveTo(x - 34 * s, y); g.quadraticCurveTo(x - 18 * s, y - 50, x - 20 * s, y - 230); g.lineTo(x + 20 * s, y - 230); g.quadraticCurveTo(x + 18 * s, y - 50, x + 34 * s, y); g.fill();
            g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.ellipse(x, y - 130, 12 * s, 17 * s, 0, 0, TAU); g.fill();
            if (hue > 0.4) { g.fillStyle = '#FFE98A'; g.beginPath(); g.arc(x - 5, y - 132, 3.5, 0, TAU); g.arc(x + 5, y - 132, 3.5, 0, TAU); g.fill(); }
            g.fillStyle = p.leaf2;
            for (const [a, b, r] of [[-34, 230, 44], [34, 230, 44], [0, 262, 50]]) { g.beginPath(); g.arc(x + a * s, y - b, r * s, 0, TAU); g.fill(); }
        },
        glowshroom(g, x, y, s, hue, p, t) {
            const c = hue > 0.5 ? '#6FE8FF' : '#8CFF9A';
            for (const [a, k] of [[-12, 0.7], [8, 1.1]]) {
                g.globalAlpha = 0.18 + 0.06 * Math.sin(t * 0.04 + x); g.fillStyle = c; g.beginPath(); g.arc(x + a * s, y - 24 * k * s, 26 * k * s, 0, TAU); g.fill(); g.globalAlpha = 1;
                g.fillStyle = '#E8F5E8'; g.fillRect(x + a * s - 3, y - 22 * k * s, 6, 22 * k * s);
                g.fillStyle = c; g.beginPath(); g.ellipse(x + a * s, y - 20 * k * s, 16 * k * s, 14 * k * s, 0, Math.PI, 0); g.fill();
            }
        },
        crystal(g, x, y, s, hue) {
            const c = ['#FFD76A', '#9ACBFF', '#E3A6FF'][Math.floor(hue * 3)];
            for (const [a, h, k] of [[-11, 26, 0.55], [0, 46, 0.9], [12, 32, 0.7]]) {
                g.globalAlpha = k; g.fillStyle = c;
                g.beginPath(); g.moveTo(x + (a - 7) * s, y); g.lineTo(x + (a - 7) * s, y - h * 0.7 * s); g.lineTo(x + a * s, y - h * s); g.lineTo(x + (a + 7) * s, y - h * 0.7 * s); g.lineTo(x + (a + 7) * s, y); g.fill();
            }
            g.globalAlpha = 1;
        }
    };

    // ---------- The dark (for Firefly Forest): paint it black, then cut out holes of light ----------
    let darkC = null, spotC = null;
    function drawDark(g, w, amount) {
        const K = 0.5;                                     // half size is plenty for something this soft
        if (!darkC) {
            darkC = document.createElement('canvas'); darkC.width = W * K; darkC.height = H * K;
            spotC = document.createElement('canvas'); spotC.width = spotC.height = 128;
            const s = spotC.getContext('2d'), gr = s.createRadialGradient(64, 64, 0, 64, 64, 64);
            gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.45, 'rgba(0,0,0,0.8)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
            s.fillStyle = gr; s.fillRect(0, 0, 128, 128);
        }
        const d = darkC.getContext('2d'), { L, PL, cam } = w;
        d.globalCompositeOperation = 'source-over';
        d.clearRect(0, 0, W, H);
        d.fillStyle = `rgba(4,8,30,${amount})`; d.fillRect(0, 0, W, H);
        d.globalCompositeOperation = 'destination-out';
        const light = (x, y, r) => {
            x -= cam.x; y -= cam.y;
            if (x > -r && x < W + r) d.drawImage(spotC, (x - r) * K, (y - r) * K, r * 2 * K, r * 2 * K);
        };
        for (const p of PL) light(p.ko ? p.ko.x : p.x + p.w / 2, p.ko ? p.ko.y : p.y + p.h / 2, 210);
        for (const m of L.movers) { const a = GADGETS[m.kind] && GADGETS[m.kind].light; if (a) { const l = a(m); light(l.x, l.y, l.r); } }
        for (const s of L.stars) if (!s.got) light(s.x, s.y, 42);
        for (const k of L.tacos) if (!k.got) light(k.x, k.y, 60);
        for (const b of L.babies) if (!b.got) light(b.x, b.y, 90);
        for (const f of L.fires) light(f.x + 15, f.y + 10, 120);
        for (const f of L.fireballs) if (f.y < H + 30) light(f.x + 12, f.y + 12, 90);
        for (const f of L.friends) light(f.x, GY - 20, 70);
        for (const e of L.enemies) if (e.alive) light(e.x + 17, e.y + 14, 52);
        light(L.check.x, GY - 50, L.check.on ? 170 : 80);
        light(L.flag.x, GY - 180, 260); light(L.house.x + 75, GY - 70, 260);
        g.drawImage(darkC, 0, 0, W, H);
    }

    // Row of platforms made from gadgets: n of them, w wide with gaps between.
    // ys = how high above the ground each one is. Returns the x after the last gap.
    function row(T, x, kind, { n, w, gap, ys, stars = 2, opts }) {
        for (let i = 0; i < n; i++) {
            const px = x + gap + i * (w + gap), y = GY - ys[i % ys.length];
            T.gadget(kind, px, y, w, opts ? opts(i) : {});
            if (stars) T.starRow(px + w / 2 - (stars - 1) * 20, y - 34, stars, 40);
        }
        return x + gap + n * (w + gap);
    }

    const list = {
        // ======== WORLD 1 ========
        'w1-walk2': {   // Bumblebee Field
            icon: '🐝', tip: 'Hop on the giant bees — they fly you over the big gaps!', music: 'buzz',
            pal: { sky: ['#6EC6FF', '#FFF3C4'], hillFar: '#F2D56B', hillNear: '#C9CF4E', grass: '#8FCB3F', grassLight: '#C4EC62' },
            decor: ['sunflower', 'sunflower', 'sunflower', 'hive', 'flowers', 'bush'],
            chunks: [(x, T) => {
                const pit = T.rng.int(470, 540);
                T.ground(x, 220);
                const bee = T.gadget('bee', x + 176, GY - 42, 108, { x1: x + 220 + pit - 64, k: 0, wait: 0, face: 1 });
                T.starArc(bee.x + 120, bee.x1 + 40, GY - 82, 70, 7);
                return x + 220 + pit;
            }],
            front(g, w) {
                // little bees buzzing about
                for (let i = 0; i < 7; i++) {
                    const x = wrap(hash(i) * 1200 + w.t * (0.5 + hash(i + 4)) - w.cam.x * 0.8, W + 80) - 40, y = 150 + hash(i + 8) * 220 + Math.sin(w.t * 0.05 + i * 2) * 26;
                    g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.ellipse(x - 1, y - 6, 3, 5, Math.sin(w.t + i) * 0.4, 0, TAU); g.fill();
                    g.fillStyle = '#FFD21F'; g.beginPath(); g.ellipse(x, y, 7, 5, 0, 0, TAU); g.fill();
                    g.fillStyle = '#3A2A12'; g.fillRect(x - 3, y - 4, 2, 8); g.fillRect(x + 1, y - 4, 2, 8);
                }
            }
        },
        'w1-walk3': {   // Taco Hill
            icon: '🌮', tip: "It's raining tacos! Catch 10 little ones for an extra heart!", music: 'fiesta',
            pal: { sky: ['#FFB347', '#FFE9A8'], hillFar: '#F0B24A', hillNear: '#D98A3A', grass: '#9CC23C', grassLight: '#D3E86A', dirt: '#C98A3E', dirtDark: '#A66A28', brick: '#E9A94B', brickDark: '#B8742A' },
            decor: ['cactus', 'cactus', 'chili', 'chili', 'flowers'], water: '#D8402A',
            chunks: [
                (x, T) => {     // a big hill to climb
                    const step = 50, bh = 42, top = 260;
                    T.ground(x, 160 + step * 6 + top + 60);
                    let bx = x + 160;
                    for (let i = 1; i <= 3; i++) { T.block(bx, GY - i * bh, step, i * bh); bx += step; }
                    T.block(bx, GY - 3 * bh - 34, top, 3 * bh + 34);
                    T.starRow(bx + 50, GY - 3 * bh - 70, 5, 40);
                    bx += top;
                    for (let i = 3; i >= 1; i--) { T.block(bx, GY - i * bh, step, i * bh); bx += step; }
                    return bx + 60;
                },
                (x, T) => {     // cross the salsa river on a taco boat
                    T.ground(x, 150);
                    const pit = 420, w = 130, c = x + 150 + pit / 2 - w / 2;
                    T.gadget('tacoBoat', c, GY - 26, w, { amp: 118, speed: 0.018, phase: T.rng() * TAU });
                    T.starArc(x + 210, x + 150 + pit - 60, GY - 80, 40, 6);
                    return x + 150 + pit;
                }
            ],
            tick(w) {
                const { L, PL, cam } = w;
                const rain = w.rain || (w.rain = []);
                if (w.t % 32 === 0) rain.push({ x: cam.x + Math.random() * W, y: cam.y - 30, rot: Math.random() * TAU, rest: 0 });
                for (const k of rain) {
                    if (k.rest) { k.rest++; continue; }
                    k.y += 2.4; k.rot += 0.04;
                    const s = L.solids.find(b => k.x > b.x && k.x < b.x + b.w && k.y + 10 > b.y && k.y - 10 < b.y + 10);
                    if (s) { k.y = s.y - 10; k.rot = 0; k.rest = 1; }
                }
                Coop.each(PL, p => {
                    if (p.ko || p.state !== 'play') return;
                    for (const k of rain) {
                        if (k.got || !overlap(p, { x: k.x - 14, y: k.y - 14, w: 28, h: 26 })) continue;
                        k.got = true;
                        w.eaten = (w.eaten || 0) + 1;
                        if (w.eaten % 10 === 0) Game.collectTaco(k.x, k.y);
                        else { Game.addScore(50, k.x, k.y - 14, '#FFE14D'); Sound.play('pop'); }
                    }
                });
                w.rain = rain.filter(k => !k.got && k.y < H + 60 && k.rest < 170);
            },
            front(g, w) {
                for (const k of w.rain || []) {
                    g.save(); g.translate(k.x - w.cam.x, k.y - w.cam.y); g.rotate(k.rot);
                    g.globalAlpha = Math.min(1, (170 - k.rest) / 40);
                    g.fillStyle = '#2ECC40'; g.beginPath(); g.arc(-6, -4, 5, 0, TAU); g.arc(6, -4, 5, 0, TAU); g.fill();
                    g.fillStyle = '#E02020'; g.beginPath(); g.arc(0, -6, 5, 0, TAU); g.fill();
                    g.fillStyle = '#F5C518'; g.beginPath(); g.arc(0, 6, 13, Math.PI, 0); g.fill();
                    g.fillStyle = '#C8960A'; g.fillRect(-13, 5, 26, 3);
                    g.restore();
                }
                g.globalAlpha = 1;
                // how many until the next heart?
                const n = (w.eaten || 0) % 10;
                g.fillStyle = 'rgba(80,30,0,0.45)'; rrect(g, W / 2 - 78, H - 34, 156, 22, 11); g.fill();
                for (let i = 0; i < 10; i++) { g.fillStyle = i < n ? '#FFD400' : 'rgba(255,255,255,0.3)'; g.beginPath(); g.arc(W / 2 - 62 + i * 12, H - 20, 5, Math.PI, 0); g.fill(); }
                drawHeart(g, W / 2 + 64, H - 23, 13, '#FF4F8B');
            }
        },
        'w1-walk4': {   // Rainbow Creek
            icon: '🌈', tip: 'Run up the rainbows and WHOOSH down the other side!', music: 'creek',
            pal: { sky: ['#7FC8FF', '#E8F6FF'], hillFar: '#A9DDD0', hillNear: '#79CBA0', grass: '#4ECF7A', grassLight: '#96F0A8' },
            decor: ['tulips', 'tulips', 'reeds', 'bush', 'tree'], water: '#3FA9F5',
            chunks: [(x, T) => {
                const pit = T.rng.pick([340, 400, 460]), hgt = Math.round(pit * 0.3);
                T.ground(x, 190);
                T.gadget('rainbow', x + 140, GY, pit + 100, { hgt });
                T.starArc(x + 200, x + 180 + pit, GY - 52, hgt - 10, 8);
                return x + 190 + pit;
            }],
            back(g, w) {
                // one huge rainbow far away
                ['#FF5A6E', '#FF9A3D', '#FFE14D', '#4FD36B', '#4AA8FF', '#A06BFF'].forEach((c, i) => {
                    g.globalAlpha = 0.3; g.strokeStyle = c; g.lineWidth = 15;
                    g.beginPath(); g.arc(W / 2 - w.cam.x * 0.03 + 120, 470, 390 - i * 15, Math.PI, 0); g.stroke();
                });
                g.globalAlpha = 1;
            }
        },
        'w1-walk5': {   // Picnic Park
            icon: '🧺', tip: 'Boing! Bounce on the wobbly jelly and climb the giant sandwiches!', music: 'buzz',
            pal: { sky: ['#5EC8E8', '#FFE3EE'], hillFar: '#B5E08A', hillNear: '#8FD070', grass: '#6AD05A', grassLight: '#B2F08A', brick: '#F2B8C8', brickDark: '#D9839C' },
            decor: ['basket', 'basket', 'parasol', 'parasol', 'flowers', 'tree'],
            chunks: [
                (x, T) => {
                    T.ground(x, 160);
                    const cols = T.rng.pick([['#FF5A7A', '#8CE05A', '#FFB03D'], ['#A06BFF', '#FF8FC8', '#4AC8FF']]);
                    const x1 = row(T, x + 160, 'jelly', { n: 3, w: 100, gap: 66, ys: [8], stars: 0, opts: i => ({ color: cols[i] }) });
                    for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) T.star(x + 160 + 116 + i * 166, GY - 105 - k * 45);
                    return x1;
                },
                (x, T) => {
                    T.ground(x, 150);
                    return row(T, x + 150, 'sandwich', { n: 3, w: 150, gap: 62, ys: T.rng.pick([[55, 110, 60], [60, 40, 95]]), stars: 3 });
                }
            ],
            back(g, w) {
                // checkered picnic blankets on the hills
                for (let i = 0; i < 6; i++) {
                    const x = wrap(i * 260 - w.cam.x * 0.45, 1560) - 200, y = 412;
                    g.save(); g.transform(1, 0, -0.5, 0.4, x, y);
                    for (let a = 0; a < 6; a++) for (let b = 0; b < 4; b++) { g.fillStyle = (a + b) % 2 ? '#FFFFFF' : i % 2 ? '#FF7A8A' : '#6AB8FF'; g.fillRect(a * 15, b * 15, 15, 15); }
                    g.restore();
                }
            }
        },

        // ======== WORLD 2 ========
        'w2-walk': {   // Sunset Hills
            icon: '🎈', tip: 'Ride the hot-air balloons up and down across the hills!', music: 'sunset',
            chunks: [(x, T) => {
                T.ground(x, 160);
                const cols = ['#FF5A6E', '#4AA8FF', '#8C5BE0', '#FF9A3D'], c0 = T.rng.int(0, 3), ph = T.rng() * TAU;
                return row(T, x + 160, 'balloon', { n: 3, w: 104, gap: 58, ys: [80], stars: 2, opts: i => ({ amp: 42, phase: ph + i * 1.7, color: cols[(c0 + i) % 4] }) });
            }],
            back(g, w) {
                // balloons far away
                for (let i = 0; i < 5; i++) {
                    const x = wrap(i * 260 + hash(i) * 90 - w.cam.x * 0.15 + w.t * 0.1, 1300) - 100, y = 110 + hash(i + 5) * 130 + Math.sin(w.t * 0.01 + i) * 10, s = 14 + hash(i + 2) * 12;
                    g.globalAlpha = 0.75;
                    g.fillStyle = ['#FF8F6E', '#FFD27A', '#C88BFF', '#FF6FA8', '#8FD0FF'][i];
                    g.beginPath(); g.arc(x, y, s, Math.PI * 0.85, Math.PI * 0.15); g.lineTo(x + s * 0.25, y + s * 1.4); g.lineTo(x - s * 0.25, y + s * 1.4); g.fill();
                    g.fillStyle = '#7A4A32'; g.fillRect(x - s * 0.25, y + s * 1.7, s * 0.5, s * 0.4);
                }
                g.globalAlpha = 1;
            }
        },
        'w2-walk2': {   // Golden Grove
            icon: '🍂', tip: "The big leaves fall when you stand on them. Don't stop — keep hopping!", music: 'creek',
            pal: { sky: ['#F7A85A', '#FFE2B0'], hillFar: '#E0A05A', hillNear: '#C9773A', grass: '#D9A93A', grassLight: '#F5D86A', leaf: '#F28A2E', leaf2: '#C9522A', brick: '#B8744A', brickDark: '#8A4E2E' },
            decor: ['tree', 'tree', 'tree', 'bush', 'mushroom'],
            chunks: [(x, T) => {
                T.ground(x, 150);
                const cols = ['#F28A2E', '#E05A2E', '#F2C23A'];
                return row(T, x + 150, 'leaf', { n: T.rng.int(3, 5), w: 108, gap: 50, ys: T.rng.pick([[30, 70, 40], [50, 25, 65]]), stars: 1, opts: i => ({ color: cols[i % 3], tm: 0 }) });
            }],
            front(g, w) {
                for (let i = 0; i < 16; i++) {
                    const x = wrap(hash(i) * 1100 - w.cam.x * 0.9 + Math.sin(w.t * 0.02 + i) * 40 - w.t * 0.4, W + 60) - 30, y = wrap(hash(i + 20) * 600 + w.t * (0.7 + hash(i + 7) * 0.6), H + 40) - 20;
                    g.save(); g.translate(x, y); g.rotate(Math.sin(w.t * 0.03 + i * 2) * 1.2);
                    g.fillStyle = ['#F28A2E', '#E05A2E', '#F2C23A'][i % 3]; g.beginPath(); g.ellipse(0, 0, 8, 4, 0, 0, TAU); g.fill();
                    g.restore();
                }
            }
        },
        'w2-walk3': {   // Pinky Pond
            icon: '🪷', tip: 'Lily pads sink slowly when you stand on them. Hop to the next one!', music: 'creek',
            pal: { sky: ['#C98BE8', '#FFC4DC'], hillFar: '#E0A0CC', hillNear: '#B87AB8', grass: '#5FC98A', grassLight: '#A0F0B8' },
            decor: ['reeds', 'reeds', 'reeds', 'tulips', 'bush'], water: '#E07AB8',
            chunks: [(x, T) => {
                T.ground(x, 160);
                return row(T, x + 160, 'lily', { n: T.rng.int(3, 5), w: 98, gap: 60, ys: [14], stars: 1, opts: i => ({ bloom: i % 2 === 1 }) });
            }]
        },
        'w2-walk4': {   // Lantern Lane
            icon: '🏮', tip: 'Pink and gold lanterns take turns. Hop across before they fade!', music: 'lantern',
            pal: { sky: ['#2A1B5E', '#8A3F8A', '#E8788A'], hillFar: '#6A3F86', hillNear: '#4E2E6E', grass: '#4E9A6A', grassLight: '#7ACB8A', brick: '#A84A5A', brickDark: '#7A2E40', cloud: '#B88AC8' },
            decor: ['lampPost', 'lampPost', 'lampPost', 'bush', 'tree'],
            chunks: [(x, T) => {
                T.ground(x, 160);
                const team = T.rng.int(0, 1);
                return row(T, x + 160, 'lantern', { n: T.rng.int(3, 4), w: 116, gap: 48, ys: [45, 75], stars: 2, opts: i => ({ team: (i + team) % 2 }) });
            }],
            back(g, w) {
                // strings of tiny lights across the sky
                for (let r = 0; r < 2; r++) {
                    const off = -wrap(w.cam.x * (0.2 + r * 0.12), 240), y0 = 60 + r * 70;
                    for (let x = off; x < W + 240; x += 240) {
                        g.strokeStyle = 'rgba(255,220,200,0.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y0); g.quadraticCurveTo(x + 120, y0 + 70, x + 240, y0); g.stroke();
                        for (let k = 1; k < 7; k++) { const u = k / 7; g.fillStyle = ['#FFC23D', '#FF6FA8', '#8FE0FF'][k % 3]; g.beginPath(); g.arc(x + 240 * u, y0 + 140 * u * (1 - u) + 5, 4.5, 0, TAU); g.fill(); }
                    }
                }
            }
        },
        'w2-walk5': {   // Dusky Meadow
            icon: '🍃', tip: 'Jump into the swirly wind and it will lift you way up high!', music: 'sunset',
            pal: { sky: ['#3A3F8A', '#8A78C8', '#F0B8C8'], hillFar: '#8088C0', hillNear: '#5F6AA0', grass: '#58A890', grassLight: '#92DCC0' },
            decor: ['windmill', 'windmill', 'reeds', 'bush', 'flowers', 'pine'],
            chunks: [(x, T) => {
                const pit = T.rng.pick([320, 380]), wall = T.rng.pick([110, 160]);
                T.ground(x, 160);
                T.L.winds.push({ x: x + 165, w: pit - 5, top: GY - 250 });
                T.starArc(x + 200, x + 160 + pit - 20, GY - 170, 70, 6);
                T.ground(x + 160 + pit, 260);
                T.block(x + 160 + pit + 50, GY - wall, 90, wall);
                return x + 160 + pit + 260;
            }],
            front(g, w) {
                for (const z of w.L.winds) {
                    const x0 = z.x - w.cam.x;
                    if (x0 > W || x0 + z.w < 0) continue;
                    const gr = g.createLinearGradient(x0 - 10, 0, x0 + z.w + 10, 0);   // soft at the sides
                    gr.addColorStop(0, 'rgba(220,250,255,0)'); gr.addColorStop(0.2, 'rgba(220,250,255,0.14)'); gr.addColorStop(0.8, 'rgba(220,250,255,0.14)'); gr.addColorStop(1, 'rgba(220,250,255,0)');
                    g.fillStyle = gr;
                    g.fillRect(x0 - 10, z.top + 30 - w.cam.y, z.w + 20, H);
                    for (let i = 0; i < 16; i++) {
                        const k = wrap(hash(i + z.x) + w.t * (0.006 + hash(i) * 0.004), 1), y = lerp(H, z.top, k) - w.cam.y, x = x0 + 14 + hash(i * 3 + z.x) * (z.w - 28) + Math.sin(k * 9 + i) * 10;
                        g.globalAlpha = Math.sin(k * Math.PI) * 0.8;
                        if (i % 4 === 0) { g.fillStyle = '#9AF0B0'; g.beginPath(); g.ellipse(x, y, 8, 4, k * 12, 0, TAU); g.fill(); }
                        else { g.strokeStyle = '#FFFFFF'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y + 22); g.quadraticCurveTo(x + 6, y + 8, x, y - 4); g.stroke(); }
                    }
                    g.globalAlpha = 1;
                }
            }
        },

        // ======== WORLD 3 ========
        'w3-walk': {   // Firefly Forest
            icon: '✨', tip: "It's dark in here! Run past the jars to wake up the fireflies.", music: 'night',
            decor: ['pine', 'pine', 'bigTree', 'bush', 'mushroom'],
            chunks: [(x, T) => {
                T.ground(x, 220);
                T.gadget('lamp', x + 90, GY - 96, 38);
                return row(T, x + 220, 'glowcap', { n: 3, w: 108, gap: 56, ys: T.rng.pick([[20, 70, 35], [45, 15, 60]]), stars: 2 });
            }],
            front: (g, w) => drawDark(g, w, 0.8)
        },
        'w3-walk2': {   // Moonbeam Marsh
            icon: '🌙', tip: 'Moon jumps! You float super far here, so make BIG leaps.', music: 'moon',
            pal: { sky: ['#141040', '#4A4A9A'], hillFar: '#3A3F80', hillNear: '#2A2F66', grass: '#5A9AB8', grassLight: '#9ADCF0', dirt: '#4E4A70', dirtDark: '#3A3658', leaf: '#5A7AC0', leaf2: '#40589A' },
            decor: ['reeds', 'reeds', 'crystal', 'pine', 'bush'], water: '#5A6ACF', gravity: 0.55,
            chunks: [(x, T) => {
                T.ground(x, 160);
                const n = T.rng.int(1, 2);
                const x1 = row(T, x + 160, 'moonrock', { n, w: 116, gap: 165, ys: [30, 60], stars: 0, opts: i => ({ phase: i * 2 }) });
                for (let i = 0; i <= n; i++) T.starArc(x + 175 + i * 281, x + 310 + i * 281, GY - 95, 85, 4);
                return x1;
            }],
            back(g, w) {
                // a giant smiling moon
                const x = 748, y = 148;
                g.fillStyle = 'rgba(255,250,210,0.16)'; g.beginPath(); g.arc(x, y, 165, 0, TAU); g.fill();
                g.fillStyle = '#FFF6C8'; g.beginPath(); g.arc(x, y, 120, 0, TAU); g.fill();
                g.fillStyle = 'rgba(210,200,150,0.5)';
                for (const [a, b, r] of [[-60, -50, 16], [66, -38, 12], [58, 56, 20], [-44, 70, 11]]) { g.beginPath(); g.arc(x + a, y + b, r, 0, TAU); g.fill(); }
                g.strokeStyle = '#8A7A4A'; g.lineWidth = 4; g.lineCap = 'round';
                g.beginPath(); g.arc(x - 32, y - 2, 11, 0.1 * Math.PI, 0.9 * Math.PI); g.moveTo(x + 43, y + 2); g.arc(x + 32, y - 2, 11, 0.1 * Math.PI, 0.9 * Math.PI); g.moveTo(x + 17, y + 27); g.arc(x, y + 22, 18, 0.1 * Math.PI, 0.9 * Math.PI); g.stroke();
                g.lineCap = 'butt';
            }
        },
        'w3-walk3': {   // Owl Hollow
            icon: '🦉', tip: 'Hoo-hoo! Hop onto a gliding owl and ride it to the other side.', music: 'night',
            pal: { sky: ['#1A1230', '#4A2F5A'], hillFar: '#3E2C52', hillNear: '#2C2040', grass: '#6A8A4A', grassLight: '#9ABB62', leaf: '#4A6A3A', leaf2: '#33502E', trunk: '#4E3626', brick: '#7A5A48', brickDark: '#543C30' },
            decor: ['bigTree', 'bigTree', 'bigTree', 'mushroom', 'bush'],
            chunks: [(x, T) => {
                T.ground(x, 210);
                const pit = 560;
                for (let i = 0; i < 5; i++) T.gadget('owl', x + 140, GY - 58, 92, { slot: i * 170, loop: 850, span: pit + 76, off: true, lit: 0 });
                T.starArc(x + 260, x + 210 + pit - 60, GY - 105, -14, 7);
                return x + 210 + pit;
            }]
        },
        'w3-walk4': {   // Glowworm Gully
            icon: '🍄', tip: 'Step on a glowing mushroom and the glowworms make a bridge!', music: 'moon',
            pal: { sky: ['#04201F', '#125A52'], hillFar: '#0F4A48', hillNear: '#0A3536', grass: '#2FA87A', grassLight: '#6AF0AA', leaf: '#1F8A6A', leaf2: '#12604C', dirt: '#3A4048', dirtDark: '#282E36', cloud: '#3F8A80' },
            decor: ['glowshroom', 'glowshroom', 'glowshroom', 'crystal', 'bush'],
            chunks: [(x, T) => {
                const n = T.rng.int(6, 8), pit = n * 60;
                T.ground(x, 230);
                T.ground(x + 230 + pit, 150);
                const bridge = { n, tm: 0, grow: 0, from: 0, buttons: [x + 180, x + 230 + pit + 50] };
                for (let i = 0; i < n; i++) T.gadget('worm', x + 230 + i * 60, GY, 60, { i, bridge, off: true });
                T.starRow(x + 260, GY - 42, n, 60);
                return x + 380 + pit;
            }],
            front(g, w) {
                // glowworms dangling on silky threads
                for (let i = 0; i < 12; i++) {
                    const x = wrap(i * 97 + hash(i) * 50 - w.cam.x * 0.7, W + 100) - 50, y = 40 + hash(i + 3) * 110 + Math.sin(w.t * 0.02 + i) * 8;
                    g.strokeStyle = 'rgba(180,255,220,0.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, y); g.stroke();
                    g.fillStyle = 'rgba(150,255,170,0.25)'; g.beginPath(); g.arc(x, y, 11, 0, TAU); g.fill();
                    g.fillStyle = '#C8FFA0'; g.beginPath(); g.ellipse(x, y, 3.5, 6, 0, 0, TAU); g.fill();
                }
            }
        },
        'w3-walk5': {   // Starlight Path
            icon: '🌠', tip: 'Step on a star and the next one appears. Be brave and follow the path!', music: 'moon',
            pal: { sky: ['#05051F', '#2A1B5E', '#6A3F9A'], hillFar: '#3A2A6E', hillNear: '#281C52', grass: '#6A5AC8', grassLight: '#B09AFF', dirt: '#3E3266', dirtDark: '#2C234C', leaf: '#8A6AE0', leaf2: '#6248B0', brick: '#7A6AB8', brickDark: '#54468A' },
            decor: ['crystal', 'crystal', 'crystal', 'pine', 'bush'],
            chunks: [(x, T) => {
                T.ground(x, 170);
                const n = T.rng.int(4, 6);
                let up = T.rng.int(35, 60);
                const ys = [];
                for (let i = 0; i < n; i++) { ys.push(up); up = clamp(up + T.rng.int(-45, 50), 35, 150); }
                const x1 = row(T, x + 170, 'starstep', { n, w: 96, gap: 54, ys, stars: 1, opts: i => ({ i, off: i > 0 }) });
                const path = T.L.movers.slice(-n);          // every star knows the whole path
                path.forEach(m => { m.path = path; });
                return x1;
            }],
            back(g, w) {
                // the Milky Way, and a shooting star now and then
                g.save(); g.translate(W / 2, 170); g.rotate(-0.3);
                for (let i = 0; i < 7; i++) {
                    const x = (i - 3) * 170, gr = g.createRadialGradient(x, 0, 0, x, 0, 170);
                    gr.addColorStop(0, ['rgba(200,150,255,0.24)', 'rgba(130,170,255,0.22)'][i % 2]); gr.addColorStop(1, 'rgba(160,140,255,0)');
                    g.save(); g.scale(1, 0.5); g.fillStyle = gr; g.fillRect(x - 170, -170, 340, 340); g.restore();
                }
                g.fillStyle = '#FFFFFF';
                for (let i = 0; i < 130; i++) {
                    g.globalAlpha = 0.3 + hash(i + 7) * 0.5;
                    g.beginPath(); g.arc((hash(i) - 0.5) * 1200, (hash(i + 90) + hash(i + 180) - 1) * 80, 0.6 + hash(i + 30) * 1.3, 0, TAU); g.fill();
                }
                g.globalAlpha = 1;
                g.restore();
                const k = (w.t % 260) / 60;
                if (k < 1) {
                    const n = Math.floor(w.t / 260), x = 150 + hash(n) * 600 + k * 260, y = 40 + hash(n + 5) * 90 + k * 110;
                    g.globalAlpha = Math.sin(k * Math.PI); g.strokeStyle = '#FFF3B0'; g.lineWidth = 3;
                    g.beginPath(); g.moveTo(x - 60, y - 25); g.lineTo(x, y); g.stroke();
                    drawStarShape(g, x, y, 8, w.t * 0.1, '#FFFFFF'); g.globalAlpha = 1;
                }
            }
        }
    };

    return { list, decor };
})();

// What to show for a level: its own icon, tip and song, or the usual ones for that kind of level
function levelLook(lv) {
    const m = MODES[lv.mode];
    return Object.assign({ icon: m.icon, tip: m.tip, music: m.music }, THEMES.list[lv.id]);
}
