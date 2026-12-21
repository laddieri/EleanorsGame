// ============================================================
//  THE AXOLOTL HOUSE: every baby you rescue moves in here!
//  Walk around, say hi to the babies, and spend the stars you
//  collected in the levels on toys for them and hats for you.
//
//  Want to add a toy? Add it to the TOYS list below: where it
//  stands (x), what it costs, how to draw it, and "seats" — the
//  spots where babies can sit and play.
// ============================================================
'use strict';

const BABY_NAMES = ('Pip Boba Mochi Bubbles Noodle Peanut Sprinkle Waffle Pickles Biscuit Marshmallow Dot Jellybean Taco Muffin Pebble Coco ' +
    'Squish Button Pudding Ziggy Peaches Nugget Tofu Gummy Wiggles Olive Cupcake Pancake Bean Dumpling Skittle Poppy Blueberry Fizz Sunny ' +
    'Pretzel Toast Popcorn Kiwi Snickers Doodle Churro Pixel Mango Cookie Tater Lemon Ripple Boop Cricket Maple Pasta Scoot Jiggles Clover ' +
    'Raisin Echo Nacho Fern Puddle Turnip Cloud Honey Ravioli Zoom Berry Gizmo Meatball Twinkle Radish Comet Bagel Moss Tickle Donut Pepper ' +
    'Splash Acorn Yoyo Truffle Sushi Banjo Cherry Fudge Rocket Lulu Crumpet Tango Beep Plum Oreo Wobble Sprout Jam Kazoo Snoot Dumbo Star ' +
    'Prince Duchess Jester Sparkle Wiggly Hopper Confetti Giggles Hero').split(' ');
const BABY_COLORS = ['#FFC6E4', '#FFB6D9', '#D9C6FF', '#BFF0D8', '#FFD9B8', '#BFE3FF', '#FFF0A8'];
const BABY_LINES = ['Boop!', 'You found me!', 'I love it here!', 'Is it snack time?', 'Watch me wiggle!', 'Play with me!', 'Best. House. Ever.', 'Wheee!', 'I made a friend!', 'You\'re my hero!'];

// Which level's babies get which names. (Boss levels go last so that adding them didn't rename anyone.)
const NAME_ORDER = [...LEVELS.filter(l => l.mode !== 'boss'), ...LEVELS.filter(l => l.mode === 'boss')];
const KING_LINES = ['BEST DAY EVER!', 'Bounce on my head!', 'Friends are the best treasure!', 'I am still a LITTLE grumpy.', 'Has anyone seen my slippers?', 'Royal cuddle time!'];

const House = (() => {
    const FY = 460;        // the floor
    const ROOM = 2400;     // how wide the house is
    const SHOP_X = 330;    // Mama's shop stand
    let PL = [], P, babies = [], cam = 0, t = 0, ball = null, fresh = new Set(), talker = null, king = null;

    // ---------------------------------------------------------
    //  WHAT'S SAVED: stars to spend, babies found, toys and hats
    // ---------------------------------------------------------
    if (!Save.data.house) {
        // Played before the house was built? You get stars for the ratings you
        // already earned, and babies from every ★★★ level move right in.
        const h = Save.data.house = { stars: 0, babies: {}, toys: [], hats: [], wear: {} };
        for (const id in Save.data.best) {
            const r = Save.data.best[id].rating;
            h.stars += r * 15;
            if (r === 3) h.babies[id] = 7;
        }
        Save.write();
    }
    const D = Save.data.house;

    // Babies are saved per level as bits: baby 1 = 1, baby 2 = 2, baby 3 = 4 (so 7 = all three)
    const has = (id, k) => !!((D.babies[id] || 0) & (1 << k));
    const babyCount = () => LEVELS.reduce((n, l) => n + [0, 1, 2].filter(k => has(l.id, k)).length, 0);

    // Beat a level: its babies move in and its stars go in your star jar.
    // Returns how many babies are new.
    function levelDone(level, stars, list) {
        let added = 0;
        list.forEach((b, k) => { if (b.got && !has(level.id, k)) { D.babies[level.id] = (D.babies[level.id] || 0) | (1 << k); added++; } });
        D.stars += stars;
        return added;
    }

    // ---------------------------------------------------------
    //  TOYS. draw(g, t) has the floor at y = 0. seat(k, t) says where baby
    //  number k is. front(g, t) is drawn on top of the babies.
    // ---------------------------------------------------------
    const TOYS = [
        { id: 'ball', name: 'Beach Ball', emoji: '🏐', price: 20, desc: 'Kick it around!', x: 520, seats: 0, draw() {} },
        { id: 'lights', name: 'Party Lights', emoji: '💡', price: 30, desc: 'Twinkle twinkle!', x: 1200, wall: true, seats: 0, draw() {} },
        { id: 'tacos', name: 'Taco Table', emoji: '🌮', price: 40, desc: 'Snack time!', x: 700, seats: 4,
            seat: (k, tt) => ({ x: [-78, -52, 52, 78][k], y: -Math.abs(Math.sin(tt * 0.12 + k)) * 5, f: k < 2 ? 1 : -1 }),
            draw(g, tt) {
                px(g, '#8E5A2A', -34, -30, 6, 30); px(g, '#8E5A2A', 28, -30, 6, 30);
                px(g, '#FFFFFF', -42, -36, 84, 8); px(g, '#FF8FB8', -42, -30, 84, 5);
                for (const x of [-24, 0, 24]) drawTaco(g, x, -46, tt + x, 0.7);
            } },
        { id: 'tramp', name: 'Trampoline', emoji: '🤸', price: 60, desc: 'You can bounce too!', x: 930, seats: 2,
            seat: (k, tt) => ({ x: k ? 32 : -32, y: -30 - Math.abs(Math.sin(tt * 0.07 + k * 1.4)) * 80, f: k ? -1 : 1 }),
            draw(g) {
                for (const x of [-62, 0, 58]) px(g, '#6A6F85', x, -26, 5, 26);
                g.fillStyle = '#FF4F8B'; rrect(g, -72, -32, 144, 9, 4); g.fill();
                px(g, '#2B2D45', -58, -31, 116, 4);
            } },
        { id: 'bunk', name: 'Bunk Beds', emoji: '🛏️', price: 70, desc: 'For sleepy babies', x: 1130, seats: 4, sleep: true,
            seat: (k) => ({ x: k % 2 ? 30 : -24, y: k < 2 ? -23 : -93, f: -1 }),
            draw(g) {
                px(g, '#A86B38', -66, -140, 8, 140); px(g, '#A86B38', 58, -140, 8, 140);
                for (const y of [-14, -84]) { px(g, '#A86B38', -62, y, 124, 8); px(g, '#FFFFFF', -58, y - 9, 116, 10); px(g, '#FFE9F4', -56, y - 14, 24, 8); }
            },
            front(g) { for (const [y, c] of [[-14, '#7FB8FF'], [-84, '#FF9AD0']]) { px(g, c, -20, y - 13, 76, 13); px(g, 'rgba(255,255,255,0.5)', -20, y - 13, 76, 3); } } },
        { id: 'pit', name: 'Ball Pit', emoji: '🔴', price: 80, desc: 'Dive on in!', x: 1340, seats: 5,
            seat: (k, tt) => ({ x: -56 + k * 28, y: -16 - Math.max(0, Math.sin(tt * 0.06 + k * 1.9)) * 24, f: k % 2 ? 1 : -1 }),
            draw(g) { px(g, '#2A5FC4', -86, -44, 172, 44); },
            front(g) {
                const cs = ['#FF4F4F', '#FFD400', '#3DDC84', '#B36BFF', '#FF9A2E', '#7FD4FF'];
                for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) { g.fillStyle = cs[(i * 5 + r * 2) % 6]; g.beginPath(); g.arc(-77 + i * 14, -28 + r * 8, 8, 0, TAU); g.fill(); }
                g.fillStyle = '#3D8BFF'; rrect(g, -90, -22, 180, 22, 8); g.fill();
                for (let i = 0; i < 5; i++) drawStarShape(g, -64 + i * 32, -11, 6, 0, '#FFFFFF');
            } },
        { id: 'slide', name: 'Slide', emoji: '🛝', price: 100, desc: 'Wheeee!', x: 1570, seats: 3,
            seat(k, tt) {
                const c = (tt * 0.005 + k / 3) % 1;
                if (c < 0.35) return { x: -66, y: -c / 0.35 * 112, f: 1 };                  // up the ladder
                if (c < 0.45) return { x: lerp(-66, -30, (c - 0.35) / 0.1), y: -112, f: 1 };  // along the top
                if (c < 0.65) { const s = (c - 0.45) / 0.2; return { x: lerp(-30, 90, s), y: -112 + 106 * s, f: 1, rot: 0.6 }; }   // wheee!
                return { x: lerp(90, -66, (c - 0.65) / 0.35), y: 0, f: -1 };                // back around
            },
            draw(g) {
                px(g, '#FFB300', -80, -112, 6, 112); px(g, '#FFB300', -58, -112, 6, 112);
                for (let y = -98; y < 0; y += 16) px(g, '#FFD75E', -80, y, 28, 5);
                px(g, '#FF7043', -80, -112, 56, 6); px(g, '#FFB300', -30, -112, 6, 112);
                g.strokeStyle = '#3DDC84'; g.lineWidth = 11; g.lineCap = 'round';
                g.beginPath(); g.moveTo(-26, -106); g.lineTo(84, -8); g.lineTo(106, -5); g.stroke(); g.lineCap = 'butt';
            } },
        { id: 'swing', name: 'Swing Set', emoji: '🌳', price: 110, desc: 'Higher! Higher!', x: 1800, seats: 2,
            seat(k, tt) { const a = Math.sin(tt * 0.045 + k * 1.6) * 0.6; return { x: (k ? 36 : -36) + Math.sin(a) * 96, y: -128 + Math.cos(a) * 96, f: 1, rot: -a }; },
            draw(g, tt) {
                g.strokeStyle = '#E0457B'; g.lineWidth = 7;
                g.beginPath(); g.moveTo(-96, 0); g.lineTo(-76, -132); g.lineTo(76, -132); g.lineTo(96, 0); g.stroke();
                for (let k = 0; k < 2; k++) {
                    const s = this.seat(k, tt), x0 = k ? 36 : -36;
                    g.strokeStyle = '#8A8FA8'; g.lineWidth = 2;
                    g.beginPath(); g.moveTo(x0 - 11, -130); g.lineTo(s.x - 11, s.y); g.moveTo(x0 + 11, -130); g.lineTo(s.x + 11, s.y); g.stroke();
                    px(g, '#8E5A2A', s.x - 16, s.y - 1, 32, 5);
                }
            } },
        { id: 'tub', name: 'Bubble Bath', emoji: '🛁', price: 120, desc: 'Splish splash!', x: 2010, seats: 3,
            seat: (k, tt) => ({ x: -38 + k * 38, y: -24 + Math.sin(tt * 0.06 + k) * 3, f: k === 2 ? -1 : 1 }),
            draw(g) { px(g, '#BDEBFF', -66, -46, 132, 26); },
            front(g, tt) {
                g.fillStyle = '#FFFFFF'; rrect(g, -76, -34, 152, 28, 12); g.fill();
                px(g, '#C8D4E6', -60, -10, 120, 4); px(g, '#FFD400', -58, -7, 9, 7); px(g, '#FFD400', 49, -7, 9, 7);
                g.fillStyle = 'rgba(255,255,255,0.9)';
                for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(-60 + i * 15, -36, 7 + (i % 3) * 2, 0, TAU); g.fill(); }
                g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 2;
                for (let i = 0; i < 5; i++) { const k = (tt * 0.006 + i / 5) % 1; g.beginPath(); g.arc(-50 + i * 25 + Math.sin(tt * 0.05 + i) * 6, -44 - k * 80, 3 + i % 3 * 2, 0, TAU); g.stroke(); }
            } },
        { id: 'disco', name: 'Disco Ball', emoji: '🪩', price: 150, desc: 'Dance party time!', x: 1470, wall: true, seats: 0, draw() {} },
        { id: 'rocket', name: 'Rocket Ride', emoji: '🚀', price: 200, desc: '3, 2, 1, blast off!', x: 2230, seats: 2,
            lift: (tt) => { const c = (tt % 420) / 420; return c < 0.4 ? 0 : Math.sin((c - 0.4) / 0.6 * Math.PI) * 90; },
            seat(k, tt) { return { x: 2, y: -26 - k * 40 - this.lift(tt), f: 1 }; },
            draw(g, tt) {
                const y = -this.lift(tt);
                px(g, '#8A8FA8', -50, -8, 100, 8); px(g, '#FFD400', -50, -8, 100, 3);
                if (y < -2) { g.fillStyle = '#FF8A3D'; g.beginPath(); g.moveTo(-15, y - 10); g.lineTo(0, y + 14 + Math.sin(tt) * 6); g.lineTo(15, y - 10); g.fill(); }
                g.fillStyle = '#E53935';
                g.beginPath(); g.moveTo(-24, y - 40); g.lineTo(-46, y - 6); g.lineTo(-20, y - 12); g.moveTo(24, y - 40); g.lineTo(46, y - 6); g.lineTo(20, y - 12); g.fill();
                g.beginPath(); g.moveTo(-28, y - 106); g.quadraticCurveTo(0, y - 168, 28, y - 106); g.fill();
                g.fillStyle = '#F1F4FA'; rrect(g, -28, y - 110, 56, 102, 8); g.fill();
                g.fillStyle = '#7FD4FF'; for (const wy of [-38, -78]) { g.beginPath(); g.arc(0, y + wy, 19, 0, TAU); g.fill(); }
            } },
        { id: 'train', name: 'Choo-Choo Train', emoji: '🚂', price: 250, desc: 'It drives all around the house!', x: 1200, train: true, seats: 4, draw() {} }
    ];
    const owns = (id) => D.toys.includes(id);
    const toyById = (id) => TOYS.find(o => o.id === id);

    // The train chugs back and forth along the back wall
    const TRAIN_PATH = ROOM - 700;
    function trainAt(tt) {
        const c = (tt * 1.5) % (TRAIN_PATH * 2);
        return c < TRAIN_PATH ? { x: 480 + c, f: 1 } : { x: 480 + TRAIN_PATH * 2 - c, f: -1 };
    }
    function seatPos(b) {
        const o = b.toy;
        if (o.train) { const tr = trainAt(t); return { x: tr.x - tr.f * (56 + b.seat * 46), y: FY - 40, f: tr.f }; }
        const s = o.seat(b.seat, t);
        return { x: o.x + s.x, y: FY + s.y, f: s.f, rot: s.rot };
    }

    // ---------------------------------------------------------
    //  SHOPPING
    // ---------------------------------------------------------
    // Returns the message to show.
    function pay(price, what) {
        if (D.stars < price) { Sound.play('land'); return `You need ${price - D.stars} more ⭐ for the ${what}. Play a level to get more!`; }
        D.stars -= price;
        Sound.play('taco');
        return null;
    }
    function buyToy(id) {
        const o = toyById(id);
        if (owns(id)) return `You already have this one: ${o.name}. Go play!`;
        const no = pay(o.price, o.name);
        if (no) return no;
        D.toys.push(id); fresh.add(id);
        if (id === 'ball') ball = newBall();
        Save.write();
        return `Hooray! New in your house: ${o.name}!`;
    }
    function pickHat(id, ch) {
        const hat = HATS.find(h => h.id === id);
        if (D.wear[ch.id] === id) { delete D.wear[ch.id]; Save.write(); return `${ch.name} took off the ${hat.name}.`; }
        if (!D.hats.includes(id)) {
            const no = pay(hat.price, hat.name);
            if (no) return no;
            D.hats.push(id);
        }
        D.wear[ch.id] = id;
        Save.write();
        return `${ch.name} looks AMAZING in the ${hat.name}!`;
    }

    // ---------------------------------------------------------
    //  GOING INSIDE
    // ---------------------------------------------------------
    const newBall = () => ({ x: toyById('ball').x, y: FY - 20, vx: 0, vy: 0, rot: 0 });

    function init() {
        t = 0; cam = 0; talker = null;
        PL = Game.players.map((pl, i) => ({ x: 150 - i * 60, y: FY, vx: 0, vy: 0, ground: true, facing: 1, sy: 1 }));
        P = PL[0];
        ball = owns('ball') ? newBall() : null;
        // once you've made friends with him, the Blob King lives here too!
        king = Save.data.best['w3-boss'] ? { x: 560, y: FY + 4, dir: 1, sq: 0, timer: 100, walk: false, line: KING_LINES[0], sayT: 0, cool: 60 } : null;
        babies = [];
        LEVELS.forEach((lv) => {
            for (let k = 0; k < 3; k++) {
                if (!has(lv.id, k)) continue;
                const n = NAME_ORDER.indexOf(lv) * 3 + k;
                babies.push({
                    name: BABY_NAMES[n % BABY_NAMES.length], from: lv.name, color: BABY_COLORS[Math.floor(hash(n) * BABY_COLORS.length)],
                    x: 440 + Math.random() * (ROOM - 520), y: FY, dir: Math.random() < 0.5 ? 1 : -1, lane: Math.random() * 62, ph: n * 17,
                    walk: false, timer: Math.random() * 120, toy: null, seat: 0, on: false, hop: 0, cool: 0, line: ''
                });
            }
        });
    }

    // What should this baby do next? Play with a toy, go for a walk, or have a rest.
    function decide(b) {
        const free = [];
        for (const id of D.toys) {
            const o = toyById(id);
            for (let k = 0; k < o.seats; k++) if (!babies.some(q => q.toy === o && q.seat === k)) free.push([o, k]);
        }
        if (free.length && Math.random() < 0.5) {
            [b.toy, b.seat] = free[Math.floor(Math.random() * free.length)];
            b.on = false;
            return;
        }
        b.walk = Math.random() < 0.6;
        b.dir = Math.random() < 0.5 ? 1 : -1;
        b.timer = 60 + Math.random() * 160;
    }

    function sayHi(b) {
        b.hop = 26; b.cool = 200;
        b.line = Math.random() < 0.4 ? `I'm from ${b.from}!` : BABY_LINES[Math.floor(Math.random() * BABY_LINES.length)];
        talker = b;
        Sound.play('pop');
        FX.burst(b.x, b.y - 30, { count: 4, colors: ['#FF4F8B', '#FFB6D9'], speed: 2, angle: -Math.PI / 2, spread: 1.5, life: 30, shape: 'star', size: 5, gravity: -0.02 });
    }

    function updateBaby(b) {
        if (b.hop > 0) b.hop--;
        if (b.cool > 0) b.cool--;
        if (b.toy && b.on) {
            const s = seatPos(b);
            b.x = s.x; b.y = s.y; b.dir = s.f; b.rot = s.rot || 0;
            if (--b.timer <= 0) { b.toy = null; b.on = false; b.rot = 0; b.y = FY; b.x = clamp(b.x, 440, ROOM - 60); b.walk = true; b.timer = 90; }
            return;
        }
        b.y = FY - (b.hop > 0 ? Math.sin(b.hop / 26 * Math.PI) * 26 : 0);
        if (b.toy) {
            // trot over to the toy, then hop on
            const s = seatPos(b), dx = s.x - b.x;
            b.dir = dx > 0 ? 1 : -1; b.walk = true;
            if (Math.abs(dx) < 8) { b.on = true; b.timer = 400 + Math.random() * 700; }
            else b.x += b.dir * 2.2;
            return;
        }
        if (b.walk) {
            b.x += b.dir * 0.9;
            if (b.x < 440) { b.x = 440; b.dir = 1; }
            if (b.x > ROOM - 60) { b.x = ROOM - 60; b.dir = -1; }
        } else if (owns('disco') && b.hop <= 0 && Math.random() < 0.02) b.hop = 26;    // dance!
        if (--b.timer <= 0) decide(b);
    }

    function kingTalk() {
        king.line = KING_LINES[Math.floor(Math.random() * KING_LINES.length)];
        king.sayT = 130; king.cool = 420; king.sq = 0.5;
    }

    function updateKing() {
        king.sq *= 0.9;
        if (king.sayT > 0) king.sayT--;
        if (king.cool > 0) king.cool--;
        if (king.walk) {
            king.x += king.dir * 0.7;
            if (king.x < 520) king.dir = 1;
            if (king.x > ROOM - 120) king.dir = -1;
        }
        if (--king.timer <= 0) { king.walk = !king.walk; king.timer = 120 + Math.random() * 240; if (Math.random() < 0.4) king.dir *= -1; }
    }

    function updatePlayer(i) {
        const I = Input.held, IP = Input.pressed, c = Game.char;
        const dir = (I.right ? 1 : 0) - (I.left ? 1 : 0);
        if (dir) P.facing = dir;
        P.vx = dir ? clamp(P.vx + dir * 0.8, -c.speed, c.speed) : P.vx * 0.7;
        P.x = clamp(P.x + P.vx, 40, ROOM - 40);
        if (IP.jump && P.ground) { P.vy = -c.jump; P.ground = false; P.sy = 1.25; Sound.play('jump'); }
        if (!P.ground) {
            P.vy += c.gravity || 0.62;
            P.y += P.vy;
            // the Blob King's head is very bouncy
            if (king && P.vy > 0 && Math.abs(P.x - king.x) < 60 && P.y > king.y - 88 && P.y - P.vy <= king.y - 80) {
                P.y = king.y - 88; P.vy = I.jump ? -14 : -11; P.sy = 1.3; king.sq = 1;
                Sound.play('boing');
                if (king.sayT <= 0) kingTalk();
            }
            const tr = toyById('tramp');
            const onTramp = owns('tramp') && Math.abs(P.x - tr.x) < 74 && P.vy > 0 && P.y >= FY - 30;
            if (onTramp) {
                P.y = FY - 30;
                P.vy = I.jump ? -15 : -11;      // hold jump to go higher
                P.sy = 1.3;
                Sound.play('boing');
            } else if (P.y >= FY) { P.y = FY; P.vy = 0; P.ground = true; P.sy = 0.8; Sound.play('land'); }
        }
        P.sy = lerp(P.sy, 1, 0.2);

        if (ball && Math.abs(P.x - ball.x) < 36 && P.y > ball.y - 26) {
            const way = P.x < ball.x ? 1 : -1;
            ball.vx = way * (4 + Math.abs(P.vx)); ball.vy = -7;
            ball.x = P.x + way * 37;
            Sound.play('boing');
        }
        for (const b of babies) if (b.cool <= 0 && Math.abs(b.x - P.x) < 34 && Math.abs(b.y - P.y) < 60) { sayHi(b); break; }
        if (king && king.cool <= 0 && Math.abs(P.x - king.x) < 90) kingTalk();
        for (const id of fresh) if (Math.abs(toyById(id).x - P.x) < 110) { fresh.delete(id); FX.confetti(toyById(id).x, FY - 120, 50); Sound.play('win'); }

        if (IP.down && Math.abs(P.x - SHOP_X) < 90) UI.showShop('toys', Game.players[i].char);
    }

    function update() {
        t++;
        // while the shop is open the babies keep playing, but you stay put
        if (!UI.active()) Coop.each(PL, (p, i) => { P = p; if (!UI.active()) updatePlayer(i); });
        P = PL[0];
        babies.forEach(updateBaby);
        if (king) updateKing();
        if (ball) {
            ball.vy += 0.4; ball.x += ball.vx; ball.y += ball.vy; ball.vx *= 0.99; ball.rot += ball.vx * 0.05;
            if (ball.y > FY - 20) { ball.y = FY - 20; ball.vy = ball.vy > 2 ? -ball.vy * 0.7 : 0; ball.vx *= 0.97; }
            if (ball.x < 40 || ball.x > ROOM - 40) { ball.x = clamp(ball.x, 40, ROOM - 40); ball.vx *= -0.9; }
        }
        // the camera follows the players
        const lo = Math.min(...PL.map(p => p.x)), hi = Math.max(...PL.map(p => p.x));
        cam += (clamp((lo + hi) / 2 - W / 2, 0, ROOM - W) - cam) * 0.1;
        if (PL.length > 1) for (const p of PL) p.x = clamp(p.x, cam + 30, cam + W - 30);
    }

    // Tap or click a baby to say hi
    function tap(x, y) {
        let best = null, bd = 46;
        for (const b of babies) { const d = dist(x + cam, y, b.x, b.y + (b.on ? 0 : b.lane) - 12); if (d < bd) { bd = d; best = b; } }
        if (best) sayHi(best);
        else if (king && dist(x + cam, y, king.x, king.y - 45) < 65) { kingTalk(); Sound.play('boing'); }
        else if (dist(x + cam, y, SHOP_X, FY - 60) < 90) UI.showShop('toys', Game.players[0].char);
    }

    // ---------------------------------------------------------
    //  DRAWING
    // ---------------------------------------------------------
    function drawRoom(g) {
        g.fillStyle = '#FFE3F1'; g.fillRect(0, 0, W, FY);
        g.fillStyle = '#FFD3E8';
        for (let x = -(cam % 80); x < W; x += 80) g.fillRect(x, 0, 40, FY);
        px(g, '#FFFFFF', 0, FY - 22, W, 14); px(g, '#F2B8D4', 0, FY - 8, W, 8);
        px(g, '#D99A62', 0, FY, W, H - FY); px(g, '#C98850', 0, FY, W, 4);
        g.fillStyle = '#C08048';
        for (let r = 0; r < 3; r++) {
            g.fillRect(0, FY + 24 + r * 24, W, 2);
            for (let x = -((cam + r * 55) % 160); x < W; x += 160) g.fillRect(x, FY + r * 24, 2, 24);
        }
        // windows
        for (const wx of [600, 1000, 1700, 2110]) {
            const x = wx - cam;
            if (x < -90 || x > W + 90) continue;
            px(g, '#FFFFFF', x - 64, 126, 128, 128); px(g, '#8FD6FF', x - 56, 134, 112, 112);
            g.save(); g.beginPath(); g.rect(x - 56, 134, 112, 112); g.clip();
            drawCloud(g, x - 40 + Math.sin(t * 0.004 + wx) * 24, 172, 0.8);
            g.fillStyle = '#6CC36A'; g.beginPath(); g.arc(x, 316, 100, 0, TAU); g.fill();
            g.restore();
            px(g, '#FFFFFF', x - 3, 134, 6, 112); px(g, '#FFFFFF', x - 56, 187, 112, 6);
        }
        // front door
        const dx = 110 - cam;
        g.fillStyle = '#7A4A22'; rrect(g, dx - 44, FY - 150, 88, 150, 34); g.fill();
        g.fillStyle = '#9A6232'; rrect(g, dx - 35, FY - 140, 70, 140, 28); g.fill();
        g.fillStyle = '#FFD400'; g.beginPath(); g.arc(dx + 22, FY - 68, 5, 0, TAU); g.fill();
        drawHeart(g, dx, FY - 112, 20, '#FF4F8B', '#8B1040');
        // welcome sign
        g.fillStyle = '#FFFFFF'; rrect(g, 330 - cam - 130, 120, 260, 74, 14); g.fill();
        g.lineWidth = 5; g.strokeStyle = '#FF4FA3'; g.stroke();
        outlinedText(g, 'The Axolotl House', 330 - cam, 146, 24, '#FF4FA3', '#FFE3F1');
        outlinedText(g, `${babyCount()} of ${LEVELS.length * 3} babies are home!`, 330 - cam, 174, 15, '#5A4A8A', '#FFFFFF');
    }

    function drawWallToys(g) {
        if (owns('lights')) {
            const cs = ['#FF4F4F', '#FFD400', '#3DDC84', '#3D8BFF', '#B36BFF'];
            g.strokeStyle = '#5A4A6A'; g.lineWidth = 2;
            for (let i = Math.floor(cam / 200); i * 200 < cam + W; i++) {
                const x = i * 200 - cam;
                g.beginPath(); g.moveTo(x, 84); g.quadraticCurveTo(x + 100, 126, x + 200, 84); g.stroke();
                for (let k = 0; k < 5; k++) {
                    const f = (k + 0.5) / 5, y = 84 + 84 * f * (1 - f);
                    g.globalAlpha = 0.65 + 0.35 * Math.sin(t * 0.04 + k * 2 + i);
                    g.fillStyle = cs[k]; g.beginPath(); g.arc(x + f * 200, y + 7, 7, 0, TAU); g.fill();
                }
                g.globalAlpha = 1;
            }
        }
        if (owns('disco')) {
            const x = toyById('disco').x - cam, y = 140;
            // slow, soft spots of light drifting around the room (no flashing)
            const cs = ['255,79,163', '255,212,0', '61,220,132', '61,139,255', '179,107,255'];
            for (let i = 0; i < 10; i++) {
                g.fillStyle = `rgba(${cs[i % 5]},0.2)`;
                g.beginPath(); g.ellipse(x + Math.sin(t * 0.008 + i * 1.3) * 420, 280 + Math.cos(t * 0.006 + i * 2) * 140, 34, 24, 0, 0, TAU); g.fill();
            }
            px(g, '#8A8FA8', x - 1, 0, 3, y - 28);
            g.fillStyle = '#C9D3EA'; g.beginPath(); g.arc(x, y, 30, 0, TAU); g.fill();
            for (let r = -2; r <= 2; r++) for (let k = -2; k <= 2; k++) {
                if (r * r + k * k > 5) continue;
                g.fillStyle = `hsl(${(k * 50 + r * 80 + t * 0.5 + 720) % 360},75%,82%)`; g.fillRect(x + k * 11 - 4, y + r * 11 - 4, 8, 8);
            }
        }
    }

    function drawTrain(g) {
        px(g, '#8E7A6A', 440 - cam, FY - 6, ROOM - 500, 4);
        const tr = trainAt(t), y = FY - 6;
        for (let k = 0; k < 4; k++) {
            const x = tr.x - tr.f * (56 + k * 46) - cam;
            px(g, ['#3D8BFF', '#3DDC84', '#B36BFF', '#FF9A2E'][k], x - 20, y - 26, 40, 20);
            g.fillStyle = '#333'; g.beginPath(); g.arc(x - 11, y - 5, 6, 0, TAU); g.arc(x + 11, y - 5, 6, 0, TAU); g.fill();
        }
        g.save(); g.translate(tr.x - cam, y); g.scale(tr.f, 1);
        px(g, '#E53935', -26, -36, 52, 28); px(g, '#C62828', -26, -56, 24, 24); px(g, '#BFE9FF', -21, -51, 13, 12); px(g, '#333', 10, -52, 10, 17);
        g.fillStyle = '#FFD400'; g.beginPath(); g.moveTo(26, -8); g.lineTo(38, -4); g.lineTo(26, -20); g.fill();
        g.fillStyle = '#333'; g.beginPath(); g.arc(-14, -6, 8, 0, TAU); g.arc(12, -6, 8, 0, TAU); g.fill();
        g.restore();
        if (t % 24 === 0 && !UI.active()) FX.burst(tr.x + tr.f * 15, y - 58, { count: 2, color: 'rgba(255,255,255,0.9)', speed: 0.8, angle: -Math.PI / 2, spread: 1, life: 40, shape: 'circle', size: 7, gravity: -0.02 });
    }

    function drawShopStand(g) {
        const x = SHOP_X - cam;
        px(g, '#A86B38', x - 74, FY - 150, 7, 150); px(g, '#A86B38', x + 67, FY - 150, 7, 150);
        drawAxolotl(g, x, FY - 48, t, 1, 1.5);
        px(g, '#C98850', x - 78, FY - 50, 156, 50); px(g, '#E8B27A', x - 84, FY - 56, 168, 10);
        outlinedText(g, "MAMA'S SHOP", x, FY - 24, 17, '#FFFFFF', '#7A4A22');
        for (let i = 0; i < 6; i++) {
            g.fillStyle = i % 2 ? '#FFFFFF' : '#FF5FA8';
            g.fillRect(x - 84 + i * 28, FY - 176, 28, 26);
            g.beginPath(); g.arc(x - 70 + i * 28, FY - 150, 14, 0, Math.PI); g.fill();
        }
        if (PL.some(p => Math.abs(p.x - SHOP_X) < 90) && !UI.active()) drawSpeech(g, x, FY - 184, Input.isTouchDevice() ? 'Press ▼ or tap me to shop!' : 'Press ↓ to shop!', 1, '#FF4FA3');
        else if (!babies.length) drawSpeech(g, x, FY - 184, 'Rescue babies in the levels and they\'ll move in!', 1, '#FF4FA3');
    }

    function drawBabyAt(g, b) {
        const x = b.x - cam;
        if (x < -40 || x > W + 40) return;
        const y = b.y + (b.on ? 0 : b.lane);
        const step = b.walk && !b.on ? Math.abs(Math.sin((t + b.ph) * 0.2)) * 3 : 0;
        const asleep = b.on && b.toy.sleep;
        g.save(); g.translate(x, y - step); if (b.rot) g.rotate(b.rot);
        // (drawAxolotl looks left, so flip it to face the way we're going; sleepy babies keep their eyes shut)
        drawAxolotl(g, 0, 0, asleep ? 0 : t + b.ph, -b.dir, 0.8, b.color);
        g.restore();
        if (asleep) outlinedText(g, 'z', x + 14 + Math.sin(t * 0.04 + b.ph) * 4, y - 28 - (t + b.ph) % 60 * 0.25, 14, '#FFFFFF', '#6A5A9A');
    }

    function draw(g) {
        drawRoom(g);
        drawWallToys(g);
        if (owns('train')) drawTrain(g);
        drawShopStand(g);
        const here = (o, fn) => { g.save(); g.translate(o.x - cam, FY); fn(); g.restore(); };
        for (const o of TOYS) {
            if (o.x < cam - 200 || o.x > cam + W + 200) continue;
            if (owns(o.id)) here(o, () => o.draw(g, t));
            else if (!o.wall && !o.train) here(o, () => {     // an empty spot, waiting for a toy
                px(g, '#A86B38', -3, -26, 6, 26);
                g.fillStyle = '#FFFFFF'; rrect(g, -44, -58, 88, 36, 8); g.fill();
                g.font = `700 17px ${FONT}`; g.textAlign = 'center'; g.fillStyle = '#7A6A9A'; g.fillText(`${o.emoji} ⭐${o.price}`, 0, -34);
            });
        }
        for (const b of babies) if (b.on) drawBabyAt(g, b);
        for (const o of TOYS) if (o.front && owns(o.id)) here(o, () => o.front(g, t));

        if (king) {
            const hop = king.walk ? Math.abs(Math.sin(t * 0.1)) * 8 : 0;
            BlobKing.drawKing(g, king.x - cam, king.y - hop, { t, face: king.dir, sq: king.sq, mood: 'happy' });
            if (king.sayT > 0) drawSpeech(g, clamp(king.x - cam, 150, W - 150), king.y - 126, king.line, Math.min(1, king.sayT / 15), '#8E5BD6');
        }

        // everyone on the floor, the ones at the back first
        const floor = babies.filter(b => !b.on).sort((a, b) => a.lane - b.lane);
        for (const b of floor) if (b.lane < 13) drawBabyAt(g, b);
        for (let i = PL.length - 1; i >= 0; i--) {
            const p = PL[i], ch = Game.players[i].char;
            Coop.label(g, p.x - cam, p.y + 12 - ch.h - 24, i);
            drawChar(g, ch, p.x - cam, p.y + 12, { t: Game.t, facing: p.facing, run: p.ground && Math.abs(p.vx) > 0.5, air: !p.ground, sy: p.sy, sx: 2 - p.sy });
        }
        for (const b of floor) if (b.lane >= 13) drawBabyAt(g, b);
        if (ball) {
            g.save(); g.translate(ball.x - cam, ball.y + 14); g.rotate(ball.rot);
            ['#FF4F4F', '#FFFFFF', '#3D8BFF', '#FFFFFF', '#FFD400', '#FFFFFF'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 20, i * TAU / 6, (i + 1) * TAU / 6); g.fill(); });
            g.restore();
        }
        if (talker && talker.cool > 60) drawSpeech(g, clamp(talker.x - cam, 130, W - 130), talker.y + (talker.on ? 0 : talker.lane) - 34, `${talker.name}: ${talker.line}`, Math.min(1, (talker.cool - 60) / 15));
        FX.draw(g, cam, 0);
        FX.drawTexts(g, cam, 0);

        // point the way to new toys
        for (const id of fresh) {
            const x = toyById(id).x - cam, bob = Math.sin(t * 0.12) * 6;
            if (x > W - 40) outlinedText(g, 'NEW! ▶', W - 70, 300 + bob, 28, '#FFD400', '#7A2A00');
            else if (x < 40) outlinedText(g, '◀ NEW!', 70, 300 + bob, 28, '#FFD400', '#7A2A00');
            else outlinedText(g, 'NEW!', x, FY - 180 + bob, 28, '#FFD400', '#7A2A00');
        }

        // star jar
        g.fillStyle = 'rgba(25,12,60,0.55)'; rrect(g, 12, 12, 170, 46, 16); g.fill();
        starPath(g, 38, 35, 14); g.fillStyle = '#FFD400'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#8A4B00'; g.stroke();
        outlinedText(g, D.stars.toLocaleString(), 62, 36, 24, '#FFFFFF', '#2A1060', 'left');
    }

    return {
        TOYS, data: D, owns, babyCount, levelDone, buyToy, pickHat, init, update, draw, tap,
        hatOf: (ch) => D.wear[ch.id],
        debug: () => ({ PL, babies, cam })
    };
})();
