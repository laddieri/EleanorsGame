// ============================================================
//  THE WORLD MAP: one long path through all three worlds!
//  Walk along it to choose a level. Places you haven't reached
//  yet are hiding under sleepy clouds. When you beat a level the
//  path grows, the cloud goes POP and you walk to the new place.
//
//  Want to change how a place looks? Every level has a little
//  picture in PLACES below, drawn standing on (0, 0), about
//  120 wide and 130 tall. w is the world (0, 1 or 2), t is time.
// ============================================================
'use strict';

const WorldMap = (() => {
    const HOUSE = LEVELS.length;          // the stop after the last level is the Axolotl House
    const X0 = 290, STEP = 118, WORLD = 1400;
    const WIDTH = X0 + WORLD * 2 + STEP * 10 + 170;
    const HORIZON = 185;

    // Colors for World 1 (day), World 2 (sunset) and World 3 (night). They melt into each other.
    const LOOK = {
        skyTop: ['#5EB8FF', '#6A52C8', '#0B1038'],
        skyLow: ['#D3F0FF', '#FFB58F', '#4A3F96'],
        far:    ['#A9DDB4', '#C58BB4', '#2A3370'],
        near:   ['#86D080', '#B87C94', '#243A64'],
        grass:  ['#7FD66C', '#DDB765', '#2C5F62'],
        lower:  ['#5CBF5A', '#C98F50', '#1F464F'],
        path:   ['#FFEBB8', '#FFE3B5', '#B9AEEB'],
        edge:   ['#D2A866', '#B9774A', '#5B4F9C'],
        cloud:  ['#FFFFFF', '#FFE0E8', '#A9ACE0']
    };
    const PLANTS = [
        { leaf: '#3FAE4A', leaf2: '#2F8F3A', trunk: '#7A4A22' },
        { leaf: '#E08A3C', leaf2: '#C96A34', trunk: '#6B3A26' },
        { leaf: '#2E7F78', leaf2: '#236058', trunk: '#3A2C50' }
    ];

    // ---------------------------------------------------------
    //  WHERE EVERYTHING IS
    // ---------------------------------------------------------
    const stops = LEVELS.map(lv => {
        const wx = X0 + (lv.world - 1) * WORLD;
        if (lv.bonus) return { x: wx - 78, y: 142, lv };
        const k = lv.index - LEVELS.findIndex(l => l.world === lv.world);
        const boss = lv.mode === 'boss';
        return { x: wx + k * STEP + (boss ? 14 : 0), y: boss ? 408 : (k % 2 ? 296 : 406) + Math.round((hash(lv.index + 3) - 0.5) * 16), lv };
    });
    stops[HOUSE] = { x: 100, y: 410 };
    const firstOf = (world) => LEVELS.findIndex(l => l.world === world && !l.bonus);

    // The main road: the house first, then every level in order
    const road = [stops[HOUSE], ...stops.slice(0, MAIN_LEVELS)];
    const roadIndex = (id) => (id === HOUSE ? 0 : id + 1);

    // A smooth curve through the stops. k goes from 0 (stop i) to 1 (stop i + 1).
    function curve(i, k) {
        const at = (n) => road[clamp(n, 0, road.length - 1)];
        const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
        const f = (p, q, r, s) => 0.5 * (2 * q + (r - p) * k + (2 * p - 5 * q + 4 * r - s) * k * k + (3 * q - p - 3 * r + s) * k * k * k);
        return { x: f(a.x, b.x, c.x, d.x), y: f(a.y, b.y, c.y, d.y) };
    }
    // The rainbow from the first level of a world up to its 3D level in the sky
    function rainbow(bonus, k) {
        const b = stops[bonus], a = stops[firstOf(b.lv.world)], j = 1 - k;
        return { x: j * j * a.x + 2 * j * k * (b.x - 4) + k * k * b.x, y: j * j * a.y + 2 * j * k * 330 + k * k * b.y };
    }
    const isBonus = (id) => id !== HOUSE && LEVELS[id].bonus;
    // A spot part of the way between two stops that are next to each other
    function between(a, b, k) {
        if (isBonus(b)) return rainbow(b, k);
        if (isBonus(a)) return rainbow(a, 1 - k);
        const i = roadIndex(a), j = roadIndex(b);
        return i < j ? curve(i, k) : curve(j, 1 - k);
    }

    const open = (id) => id === HOUSE || levelOpen(LEVELS[id]);
    function neighbours(id) {
        if (id === HOUSE) return [0];
        if (isBonus(id)) return [firstOf(LEVELS[id].world)];
        const out = [id === 0 ? HOUSE : id - 1];
        if (id + 1 < MAIN_LEVELS) out.push(id + 1);
        const sky = LEVELS.findIndex(l => l.bonus && l.world === LEVELS[id].world);
        if (id === firstOf(LEVELS[id].world) && sky >= 0) out.push(sky);
        return out;
    }
    // All the stops to walk through to get from a to b
    function findWay(a, b) {
        const from = { [a]: a }, todo = [a];
        while (todo.length) {
            const id = todo.shift();
            if (id === b) break;
            for (const n of neighbours(id)) if (!(n in from) && open(n)) { from[n] = id; todo.push(n); }
        }
        if (!(b in from)) return [];
        const way = [];
        for (let id = b; id !== a; id = from[id]) way.unshift(id);
        return way;
    }

    // ---------------------------------------------------------
    //  WALKING AROUND
    // ---------------------------------------------------------
    let t = 0, cam = 0, camTo = null, here = null, way = [], step = 0, facing = 1;
    let drag = null, pos = { x: 0, y: 0 }, trail = [], picked = 0, news = null, shake = 0, veil = [], looking = -1, holdT = 0;

    // from = the stop you came from (or null: wherever you were last time)
    function start(from) {
        const S = Save.data;
        if (from != null) here = from;
        if (here == null || !open(here)) here = S.unlocked - 1;
        way = []; step = 0; camTo = null; news = null; shake = 0; facing = 1;
        // anything opened since we last looked at the map?
        const seen = S.mapSeen || S.unlocked;
        veil = LEVELS.map(lv => (levelOpen(lv) ? 0 : 1));
        if (seen < S.unlocked && here === seen - 1) {
            news = { id: seen, t: 0 };
            veil[news.id] = 1;
            LEVELS.forEach((l, i) => { if (l.bonus && firstOf(l.world) === news.id) veil[i] = 1; });
        }
        if (S.mapSeen !== S.unlocked) { S.mapSeen = S.unlocked; Save.write(); }
        pos = { x: stops[here].x, y: stops[here].y };
        trail = []; drag = null;
        cam = camGoal();
        looking = -1;
        pick(here);
    }

    const camGoal = () => clamp(pos.x - W / 2, 0, WIDTH - W);
    const worldAt = (x) => clamp(Math.floor((x - X0 + 130) / WORLD), 0, 2);

    // Show a stop on the card at the bottom
    function pick(id) { picked = id; UI.showStop(id === HOUSE ? null : LEVELS[id], open(id)); }

    function goTo(id) {
        camTo = null;
        if (!open(id)) { pick(id); shake = 20; Sound.play('land'); return; }
        finishNews();
        // already on the way somewhere? turn around, or carry on from the next stop
        let on = way[0];
        if (on != null) {
            const back = findWay(here, id);
            if (back[0] !== on) { const h = here; here = on; on = h; step = 1 - step; way = [on, ...findWay(on, id)]; }
            else way = back;
        } else way = findWay(here, id);
        pick(id);
    }

    // Go into the level (or the house) we're standing at
    function enter() {
        if (!open(picked)) { shake = 20; Sound.play('land'); return; }
        finishNews();
        Sound.play('gate');
        here = picked; way = [];
        if (picked === HOUSE) Game.enterHouse(); else Game.startLevel(picked);
    }

    function finishNews() {
        if (!news) return;
        if (veil[news.id] > 0) pop(news.id);
        news = null;
    }
    function pop(id) {
        veil[id] = 0;
        LEVELS.forEach((l, i) => { if (l.bonus && firstOf(l.world) === id) veil[i] = 0; });
        const s = stops[id];
        Sound.play('baby');
        FX.burst(s.x, s.y - 70, { count: 26, color: LOOK.cloud[LEVELS[id].world - 1], speed: 5, life: 34, shape: 'circle', size: 13, gravity: 0 });
        FX.confetti(s.x, s.y - 70, 40);
    }

    // Which stop is that way? The road goes left to right; up and down follow what you see.
    function look(dx, dy) {
        const from = way.length ? way[way.length - 1] : here, list = neighbours(from), a = stops[from];
        if (isBonus(from)) return list[0];
        if (dx) return list.find(n => !isBonus(n) && (stops[n].x - a.x) * dx > 0);
        if (dy < 0) { const sky = list.find(isBonus); if (sky != null) return sky; }
        return list.filter(n => !isBonus(n) && (stops[n].y - a.y) * dy > 40).sort((p, q) => q - p)[0];
    }

    function update() {
        t++;
        const IP = Input.pressed, I = Input.held;
        if (Game.stateT > 8) {
            if (IP.confirm) { enter(); return; }
            if (IP.back) { Sound.play('click'); UI.showChars(); return; }
            const dx = (IP.right ? 1 : 0) - (IP.left ? 1 : 0), dy = dx ? 0 : (IP.down ? 1 : 0) - (IP.up ? 1 : 0);
            const side = (I.right ? 1 : 0) - (I.left ? 1 : 0);
            holdT = side ? holdT + 1 : 0;
            const hold = holdT > 20 && !way.length && !news ? side : 0;   // keep holding to keep walking
            if (dx || dy) {
                const n = look(dx, dy);
                if (!way.length && picked !== here && n !== picked) { pick(here); Sound.play('move'); }   // back from peeking at a locked place
                else if (n != null && way.length < 4) goTo(n);
            } else if (hold && picked === here) { const n = look(hold, 0); if (n != null && open(n)) goTo(n); }
        }
        // the path grows to a new place
        if (news) {
            news.t++;
            if (news.t === 30) Sound.play('ring');
            if (news.t === 85) pop(news.id);
            if (news.t === 115) { const id = news.id; news = null; goTo(id); }
        }
        // walk! (faster when it's far)
        if (way.length) {
            const n = way[0], a = stops[here], b = stops[n];
            step += 4.6 * Math.max(1, way.length / 1.7) / dist(a.x, a.y, b.x, b.y);
            if (step >= 1) { here = n; way.shift(); step = 0; Sound.play('move'); }
            const p = way.length ? between(here, way[0], step) : stops[here];
            if (Math.abs(p.x - pos.x) > 0.3) facing = p.x > pos.x ? 1 : -1;
            pos = { x: p.x, y: p.y };
            trail.unshift(pos); if (trail.length > 40) trail.pop();
        }
        if (shake > 0) shake--;
        const w = worldAt(cam + W / 2);
        if (w !== looking) { looking = w; UI.showWorldName(w); }
        cam += ((camTo != null ? camTo : news ? clamp((pos.x + stops[news.id].x) / 2 - W / 2, 0, WIDTH - W) : camGoal()) - cam) * 0.09;
    }

    // Player 2 follows a few steps behind
    let pal2 = null;
    function friendSpot() {
        const goal = way.length && trail.length > 9 ? trail[9] : { x: pos.x - facing * 30, y: pos.y - 4 };
        if (!pal2 || dist(pal2.x, pal2.y, goal.x, goal.y) > 260) pal2 = { x: goal.x, y: goal.y };
        pal2.x += (goal.x - pal2.x) * 0.2; pal2.y += (goal.y - pal2.y) * 0.2;
        return pal2;
    }

    // ---------------------------------------------------------
    //  MOUSE AND TOUCH: tap a place, or drag to look around
    // ---------------------------------------------------------
    function stopAt(x, y) {
        let best = null, bd = 62;
        stops.forEach((s, id) => {
            // the picture above a stop counts too
            const d = Math.min(dist(x + cam, y, s.x, s.y), isBonus(id) ? 99 : dist(x + cam, y, s.x, s.y - 62));
            if (d < bd) { bd = d; best = id; }
        });
        return best;
    }
    const down = (x, y) => { drag = { x, y, cam, moved: false }; };
    function move(x) {
        if (!drag) return;
        if (Math.abs(x - drag.x) > 14) drag.moved = true;
        if (drag.moved) cam = camTo = clamp(drag.cam + drag.x - x, 0, WIDTH - W);
    }
    function up() {
        if (!drag) return;
        const d = drag; drag = null;
        if (d.moved) return;
        const id = stopAt(d.x, d.y);
        if (id == null) return;
        if (id === picked && id === here && !way.length) enter(); else goTo(id);
    }
    const cancel = () => { drag = null; };
    function showWorld(w) { camTo = clamp(w === 0 ? 0 : X0 + w * WORLD - 170, 0, WIDTH - W); }

    // ---------------------------------------------------------
    //  LITTLE PICTURES: one for every place
    // ---------------------------------------------------------
    const D = THEMES.decor;
    const dot = (g, x, y, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
    const oval = (g, x, y, rx, ry, color) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); };
    const shape = (g, color, ...p) => { g.fillStyle = color; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
    const plant = (g, kind, x, y, s, hue, w, t) => D[kind](g, x, y, s, hue, PLANTS[w], t);
    const small = (g, x, y, s, fn) => { g.save(); g.translate(x, y); g.scale(s, s); fn(); g.restore(); };
    function tree(g, x, y, s, w) {
        g.fillStyle = PLANTS[w].trunk; g.fillRect(x - 4 * s, y - 22 * s, 8 * s, 22 * s);
        dot(g, x - 13 * s, y - 32 * s, 16 * s, PLANTS[w].leaf2); dot(g, x + 13 * s, y - 32 * s, 16 * s, PLANTS[w].leaf2);
        dot(g, x, y - 44 * s, 20 * s, PLANTS[w].leaf);
    }
    function hill(g, x, r, h, color) { g.fillStyle = color; g.beginPath(); g.ellipse(x, 0, r, h, 0, Math.PI, 0); g.fill(); }
    function bow(g, x, y, r, width = 5) {
        g.lineWidth = width;
        ['#FF5A6E', '#FFB03D', '#FFE14D', '#5FD35A', '#4AA8FF', '#A06BFF'].forEach((c, i) => { g.strokeStyle = c; g.beginPath(); g.arc(x, y, r - i * width, Math.PI, 0); g.stroke(); });
    }
    function balloon(g, x, y, s, a, b) {
        dot(g, x, y, 24 * s, a);
        g.fillStyle = b; g.beginPath(); g.ellipse(x, y, 9 * s, 24 * s, 0, 0, TAU); g.fill();
        shape(g, a, x - 17 * s, y + 16 * s, x + 17 * s, y + 16 * s, x + 7 * s, y + 32 * s, x - 7 * s, y + 32 * s);
        g.fillStyle = '#8A5426'; g.fillRect(x - 8 * s, y + 38 * s, 16 * s, 11 * s);
        g.fillStyle = '#5A3A1A'; g.fillRect(x - 7 * s, y + 31 * s, 1.5, 8 * s); g.fillRect(x + 6 * s, y + 31 * s, 1.5, 8 * s);
    }
    function bee(g, x, y, s, t) {
        const f = Math.sin(t * 0.7) * 4;
        g.globalAlpha = 0.75; oval(g, x - 3 * s, y - 13 * s, 6 * s, (9 + f) * s, '#FFFFFF'); oval(g, x + 6 * s, y - 12 * s, 5 * s, (8 + f) * s, '#FFFFFF'); g.globalAlpha = 1;
        oval(g, x, y, 16 * s, 11 * s, '#FFD21F');
        g.fillStyle = '#3A2A1A'; g.fillRect(x - 7 * s, y - 9 * s, 4 * s, 18 * s); g.fillRect(x + 1 * s, y - 10 * s, 4 * s, 20 * s);
        dot(g, x + 11 * s, y - 2 * s, 2 * s, '#1A1A1A');
    }

    // Places that come back in every world, a bit different each time
    const KINDS = {
        ski(g, w, t) {
            const snow = ['#FFFFFF', '#FFE6EC', '#C9D3FF'][w], rock = ['#8FA6C8', '#9A6E9E', '#3E4A86'][w], dark = ['#7189B0', '#7E5688', '#2F396E'][w];
            shape(g, rock, -64, 0, -26, -92, 6, -20, 34, -78, 68, 0);
            shape(g, dark, -26, -92, 6, -20, 10, 0, -18, 0);
            shape(g, snow, -26, -92, -46, -46, -34, -52, -26, -42, -16, -54, -6, -46);
            shape(g, snow, 34, -78, 19, -44, 28, -50, 36, -40, 50, -44);
            // a ski run, with somebody zooming down it
            g.strokeStyle = snow; g.lineWidth = 9; g.lineCap = 'round';
            g.beginPath(); g.moveTo(-26, -50); g.quadraticCurveTo(10, -34, -12, -20); g.quadraticCurveTo(-26, -8, 14, -3); g.stroke(); g.lineCap = 'butt';
            const k = (t % 150) / 150;
            dot(g, lerp(-24, 12, k) + Math.sin(k * 7) * 8, lerp(-50, -5, k), 4, '#FF4FA3');
            for (const [x, s] of [[-50, 0.8], [52, 1]]) for (let i = 0; i < 3; i++) shape(g, i % 2 ? '#2F8F5A' : '#257548', x - (13 - i * 3) * s, -i * 10 * s, x + (13 - i * 3) * s, -i * 10 * s, x, (-18 - i * 10) * s);
        },
        bike(g, w, t) {
            const walls = [['#FF9A8B', '#FFD27A', '#8BC9FF'], ['#C06AA8', '#E88A6A', '#7A5AB8'], ['#33286E', '#4A2F86', '#252060']][w];
            [[-58, 58, 32], [-24, 88, 30], [8, 68, 28]].forEach(([x, h, wd], i) => {
                g.fillStyle = walls[i]; g.fillRect(x, -h, wd, h);
                for (let r = 0; r < Math.floor(h / 16); r++) for (let c = 0; c < 2; c++) {
                    g.fillStyle = w === 0 ? '#EAF7FF' : hash(i * 9 + r * 3 + c) > 0.35 ? ['', '#FFE9A0', ['#39FF88', '#FF3DF0', '#3DE0FF'][i]][w] : 'rgba(0,0,0,0.25)';
                    g.fillRect(x + 6 + c * 12, -h + 7 + r * 15, 7, 8);
                }
            });
            // the ramp, and a bike flying off it
            shape(g, '#C87A35', 0, 0, 62, 0, 62, -36); shape(g, '#A85F22', 0, 0, 62, -36, 62, -30, 8, 0);
            const k = (t % 130) / 130, x = lerp(4, 84, k), y = k < 0.72 ? -k / 0.72 * 36 : -36 - Math.sin((k - 0.72) / 0.28 * Math.PI / 2) * 22;
            small(g, x - 6, y - 6, 0.8, () => {
                g.strokeStyle = '#2B1D4F'; g.lineWidth = 2.5; g.beginPath(); g.arc(-8, 0, 6, 0, TAU); g.moveTo(16, 0); g.arc(10, 0, 6, 0, TAU); g.stroke();
                g.strokeStyle = '#FF4FA3'; g.lineWidth = 3; g.beginPath(); g.moveTo(-8, 0); g.lineTo(-2, -9); g.lineTo(8, -9); g.lineTo(10, 0); g.moveTo(8, -9); g.lineTo(6, -15); g.stroke();
            });
        },
        swim(g, w, t) {
            const water = ['#3EC1F3', '#FF9FB0', '#2A5BD0'][w];
            oval(g, 0, -26, 66, 30, ['#FFF3D6', '#FFE0C2', '#6A62A8'][w]);
            oval(g, 0, -28, 57, 24, water);
            g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 2;
            for (let i = 0; i < 3; i++) { const x = -30 + i * 28 + Math.sin(t * 0.03 + i) * 4; g.beginPath(); g.arc(x, -22 - (i % 2) * 12, 8, 0.2, Math.PI - 0.2); g.stroke(); }
            // a rubber ring drifting about, a slide and a parasol
            const rx = -14 + Math.sin(t * 0.015) * 18;
            g.lineWidth = 7; g.strokeStyle = '#FF4F8B'; g.beginPath(); g.ellipse(rx, -30, 12, 7, 0, 0, TAU); g.stroke();
            g.lineWidth = 7; g.setLineDash([7, 9]); g.strokeStyle = '#FFFFFF'; g.beginPath(); g.ellipse(rx, -30, 12, 7, 0, 0, TAU); g.stroke(); g.setLineDash([]);
            g.fillStyle = '#B9C2D8'; g.fillRect(48, -92, 5, 62);
            g.strokeStyle = '#FFD400'; g.lineWidth = 10; g.beginPath(); g.moveTo(50, -90); g.quadraticCurveTo(22, -84, 24, -38); g.stroke();
            small(g, -48, -30, 0.55, () => D.parasol(g, 0, 0, 1, 0.9));
        },
        bounce(g, w, t) {
            // a stripy tent with a trampoline in front
            const a = ['#FF7BC0', '#FF8A3D', '#7A4BFF'][w], b = ['#FFFFFF', '#FFF0D8', '#39E0FF'][w];
            for (let i = 0; i < 6; i++) { shape(g, i % 2 ? b : a, 0, -98, -54 + i * 18, -58, -36 + i * 18, -58); g.fillStyle = i % 2 ? b : a; g.fillRect(-54 + i * 18, -58, 18.5, 50); }
            shape(g, '#FFD400', 0, -116, 18, -109, 0, -102); g.fillStyle = '#5A4A8A'; g.fillRect(-1.5, -116, 3, 20);
            g.fillStyle = 'rgba(40,20,80,0.75)'; rrect(g, -32, -48, 64, 48, 20); g.fill();
            const h = Math.abs(Math.sin(t * 0.05)), sq = h < 0.15 ? 4 : 0;
            g.fillStyle = '#555C70'; g.fillRect(-30, -12, 4, 14); g.fillRect(26, -12, 4, 14);
            oval(g, 0, -12 + sq * 0.5, 38, 7, '#3D8BFF'); oval(g, 0, -13 + sq, 30, 4.5, '#26283A');
            drawAxolotl(g, 0, -12 - h * 38, t, 1, 0.75, '#FFC6E4');
        },
        space(g, w, t) {
            // a rocket on its launch pad, steaming a little
            const c = ['#FF4F5E', '#FF9A3D', '#B36BFF'][w];
            for (let i = 0; i < 4; i++) { const k = ((t + i * 25) % 100) / 100; g.globalAlpha = 0.6 * (1 - k); dot(g, (i % 2 ? 1 : -1) * (16 + k * 34), -8 - k * 8, 8 + k * 10, '#FFFFFF'); }
            g.globalAlpha = 1;
            g.fillStyle = '#7A8099'; rrect(g, -44, -10, 88, 12, 5); g.fill();
            g.fillStyle = '#C23B4A'; g.fillRect(30, -96, 6, 88); for (let i = 0; i < 4; i++) g.fillRect(14, -84 + i * 20, 18, 3);
            const y = -14 + Math.sin(t * 0.3) * 0.7;
            shape(g, c, -16, y - 26, -32, y, -14, y - 5); shape(g, c, 16, y - 26, 32, y, 14, y - 5);
            g.fillStyle = '#F4F6FF'; g.beginPath(); g.moveTo(-17, y); g.quadraticCurveTo(-24, y - 60, 0, y - 104); g.quadraticCurveTo(24, y - 60, 17, y); g.fill();
            g.fillStyle = c; g.beginPath(); g.moveTo(-14, y - 74); g.quadraticCurveTo(-7, y - 92, 0, y - 104); g.quadraticCurveTo(7, y - 92, 14, y - 74); g.fill();
            dot(g, 0, y - 52, 11, '#5A6A9A'); dot(g, 0, y - 52, 8, '#8FE3FF'); dot(g, -3, y - 55, 2.5, '#FFFFFF');
        },
        boss(g, w, t, beaten) {
            const wall = ['#9A7BD8', '#8A5AA8', '#4A3A90'][w], shade = ['#7E5FC0', '#6E4590', '#372A72'][w], roof = beaten ? '#FF7BC0' : '#5A2A8A';
            g.fillStyle = shade; g.fillRect(-46, -92, 92, 92);
            for (const x of [-72, 44]) {
                g.fillStyle = wall; g.fillRect(x, -108, 28, 108);
                shape(g, roof, x - 6, -108, x + 14, -146, x + 34, -108);
                g.fillStyle = '#FFE28A'; rrect(g, x + 9, -88, 10, 16, 5); g.fill();
                const wave = Math.sin(t * 0.08 + x) * 3; shape(g, beaten ? '#FFFFFF' : '#FFD400', x + 14, -164, x + 32, -158 + wave, x + 14, -152); g.fillStyle = '#3A2A5A'; g.fillRect(x + 13, -164, 2, 20);
            }
            g.fillStyle = wall; g.fillRect(-46, -84, 92, 14); for (let i = 0; i < 5; i++) g.fillRect(-46 + i * 20, -96, 12, 14);
            g.fillStyle = '#2A1748'; rrect(g, -34, -64, 68, 80, 30); g.fill();
            // the king himself in the doorway: cheerful again once you've won in World 3
            BlobKing.drawKing(g, 0, 0, { t, face: -1, s: 0.5, mood: !beaten ? 'grumpy' : w === 2 ? 'happy' : 'sad' });
        },
        sky(g, w, t) {
            small(g, -36, -14, 1.25, () => drawCloud(g, 0, 0, 1, LOOK.cloud[w], false));
        }
    };

    // Every meadow has its very own picture
    const PLACES = {
        'w1-walk'(g, w, t) { tree(g, -40, -14, 1.2, w); D.tulips(g, 34, -4, 0.9, 0.1); D.tulips(g, -14, 0, 0.8, 0.6); drawAxolotl(g, 26, -24, t, -1, 1.1); },
        'w1-walk2'(g, w, t) { [[-42, 0.8], [-6, 1.05], [36, 0.85]].forEach(([x, s]) => D.sunflower(g, x, 0, s, 0, 0, t)); bee(g, 14 + Math.sin(t * 0.03) * 30, -104 + Math.sin(t * 0.07) * 8, 0.9, t); },
        'w1-walk3'(g, w, t) { hill(g, 0, 62, 62, '#F0A848'); hill(g, 12, 40, 36, '#F7C46A'); D.cactus(g, -38, -8, 0.7); D.chili(g, 42, -4, 0.8); drawTaco(g, 4, -80, t, 1.5); },
        'w1-walk4'(g, w, t) {
            bow(g, 0, -8, 58, 6);
            g.fillStyle = '#4AB8F0'; g.beginPath(); g.moveTo(-14, -30); g.quadraticCurveTo(24, -20, -8, -10); g.quadraticCurveTo(-30, -4, -22, 4); g.lineTo(24, 4); g.quadraticCurveTo(14, -4, 30, -12); g.quadraticCurveTo(44, -24, 6, -30); g.fill();
            g.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < 3; i++) g.fillRect(-4 + i * 7, -24 + ((t * 0.2 + i * 9) % 24), 8, 2);
            tree(g, -52, 0, 0.8, w); tree(g, 54, 0, 0.8, w);
        },
        'w1-walk5'(g, w, t) {
            shape(g, '#FFFFFF', -40, -26, 46, -26, 60, 2, -56, 2);
            g.fillStyle = '#FF5A6E'; for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) if ((i + r) % 2) shape(g, '#FF8A9A', -40 + i * 17 - r * 8, -26 + r * 14, -23 + i * 17 - r * 8 + r * 2, -26 + r * 14, -30 + i * 20 - r * 8, -12 + r * 14, -48 + i * 20 - r * 8, -12 + r * 14);
            D.parasol(g, -22, -20, 0.95, 0.9); D.basket(g, 22, -12, 0.8);
        },
        'w2-walk'(g, w, t) { hill(g, -26, 44, 40, '#C98C5A'); hill(g, 28, 46, 54, '#D9A468'); tree(g, -46, 0, 0.8, w); balloon(g, 8, -98 + Math.sin(t * 0.03) * 6, 1, '#FF4F8B', '#FFD400'); },
        'w2-walk2'(g, w, t) {
            for (const [x, s, c] of [[-38, 1.2, '#F0A020'], [38, 1.25, '#E07A28'], [0, 1.7, '#FFC23D']]) { g.fillStyle = PLANTS[1].trunk; g.fillRect(x - 4 * s, -24 * s, 8 * s, 24 * s); dot(g, x - 11 * s, -34 * s, 15 * s, c); dot(g, x + 11 * s, -34 * s, 15 * s, c); dot(g, x, -46 * s, 17 * s, c); }
            for (let i = 0; i < 4; i++) { const k = ((t * 0.7 + i * 50) % 200) / 200; oval(g, -44 + i * 28 + Math.sin(k * 9 + i) * 9, -70 + k * 70, 5, 3, '#FFE07A'); }
        },
        'w2-walk3'(g, w, t) {
            oval(g, 0, -22, 64, 27, '#C97A9A'); oval(g, 0, -24, 58, 23, '#FF9FC4');
            for (const [x, y, r] of [[-26, -30, 15], [16, -36, 13], [22, -16, 17]]) { oval(g, x, y, r, r * 0.45, '#5FAF6A'); }
            for (const x of [-26, 22]) { const y = x < 0 ? -34 : -21; for (let i = -1; i <= 1; i++) { g.fillStyle = i ? '#FF6FA8' : '#FFD1E6'; g.beginPath(); g.ellipse(x + i * 6, y - 6, 5, 10, i * 0.5, 0, TAU); g.fill(); } }
            D.reeds(g, -52, -8, 0.9, 0.4, PLANTS[1], t); D.reeds(g, 50, -24, 0.9, 0.8, PLANTS[1], t);
        },
        'w2-walk4'(g, w, t) { D.lampPost(g, -44, 0, 1, 0.9, 0, t); D.lampPost(g, 24, -6, 1, 0.2, 0, t + 40); D.lampPost(g, -12, 4, 1, 0.3, 0, t + 80); },
        'w2-walk5'(g, w, t) {
            D.windmill(g, -34, 0, 1.3, 0.1, 0, t); D.windmill(g, 36, 0, 1.2, 0.5, 0, t); D.windmill(g, 2, -8, 1.6, 0.8, 0, t);
            g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 3;
            for (let i = 0; i < 2; i++) { const x = ((t * 0.8 + i * 70) % 140) - 80; g.beginPath(); g.moveTo(x, -50 - i * 40); g.lineTo(x + 26, -50 - i * 40); g.arc(x + 26, -57 - i * 40, 7, Math.PI / 2, -Math.PI, true); g.stroke(); }
        },
        'w3-walk'(g, w, t) {
            tree(g, -36, -6, 1.5, w); tree(g, 36, -6, 1.6, w); tree(g, 0, 0, 1.15, w);
            for (let i = 0; i < 9; i++) { const x = Math.sin(t * 0.011 + i * 2.1) * 56, y = -46 + Math.cos(t * 0.013 + i * 3.3) * 42; g.globalAlpha = 0.5 + 0.5 * Math.sin(t * 0.06 + i * 2); dot(g, x, y, 7, 'rgba(255,240,120,0.3)'); dot(g, x, y, 2.8, '#FFF59A'); } g.globalAlpha = 1;
        },
        'w3-walk2'(g, w, t) {
            oval(g, 0, -20, 62, 25, '#1E3F78'); oval(g, 0, -20, 20, 9, '#FFF3C0'); oval(g, 0, -11, 14, 2, '#FFF3C0');
            D.reeds(g, -46, -6, 1, 0.2, PLANTS[2], t); D.reeds(g, 48, -10, 1.1, 0.7, PLANTS[2], t);
            dot(g, 0, -92, 19, '#FFF3C0'); dot(g, 9, -97, 17, '#38387C');
        },
        'w3-walk3'(g, w, t) {
            small(g, -8, 0, 0.42, () => D.bigTree(g, 0, 0, 1.3, 0.1, PLANTS[2]));
            small(g, 34, -46 + Math.sin(t * 0.04) * 3, 1, () => {
                oval(g, 0, 0, 16, 20, '#B58A5A'); oval(g, 0, 5, 10, 13, '#E8CFA0'); shape(g, '#B58A5A', -15, -10, -11, -26, -3, -17); shape(g, '#B58A5A', 15, -10, 11, -26, 3, -17);
                for (const s of [-1, 1]) { dot(g, s * 6, -7, 7, '#FFFFFF'); if (t % 170 > 8) dot(g, s * 6, -7, 3.5, '#2A1A3A'); else { g.fillStyle = '#B58A5A'; g.fillRect(s * 6 - 7, -14, 14, 9); } }
                shape(g, '#FFB03D', -3, -2, 3, -2, 0, 5);
            });
            g.fillStyle = PLANTS[2].trunk; g.fillRect(6, -28, 50, 6);
        },
        'w3-walk4'(g, w, t) { D.glowshroom(g, -34, 0, 1.7, 0.2, 0, t); D.glowshroom(g, 34, -2, 1.5, 0.9, 0, t); D.glowshroom(g, 2, -8, 2.6, 0.7, 0, t); },
        'w3-walk5'(g, w, t) {
            D.crystal(g, -38, 0, 1.2, 0.1); D.crystal(g, 40, 0, 1.3, 0.8); D.crystal(g, 2, -10, 1.5, 0.5);
            for (let i = 0; i < 4; i++) drawStarShape(g, -36 + i * 24, -78 - i * 12 + Math.sin(t * 0.05 + i) * 4, 8 + (i === 3 ? 4 : 0), t * 0.02 + i, '#FFE45C');
        }
    };

    function drawPlace(g, id) {
        const s = stops[id];
        g.save();
        if (id === HOUSE) { g.translate(s.x, s.y - 24); drawHome(g); g.restore(); return; }
        const lv = s.lv, w = lv.world - 1;
        g.translate(s.x, lv.bonus ? s.y : s.y - 26);
        const v = veil[id];
        const fn = PLACES[lv.id] || KINDS[lv.mode] || KINDS.space;
        if (!lv.bonus) oval(g, 0, 0, lv.mode === 'boss' ? 78 : 60, 9, 'rgba(20,20,60,0.16)');
        if (v < 1 || lv.mode === 'boss') fn(g, w, t, !!Save.data.best[lv.id]);
        // hidden under a sleepy cloud until you get there (but you can see the castle towers poking out!)
        if (v > 0 && !lv.bonus) {
            const c = LOOK.cloud[w], bob = Math.sin(t * 0.025 + id) * 3, dim = lv.mode === 'boss' ? 1.35 : 1.1;
            small(g, -30 * dim, -64 + bob, dim, () => {
                drawCloud(g, -26, 26, 0.95, c, false); drawCloud(g, 32, 28, 0.95, c, false); drawCloud(g, 0, 6, 1.05, c, false);
                g.strokeStyle = 'rgba(80,70,110,0.65)'; g.lineWidth = 2.5; g.lineCap = 'round';
                for (const x of [18, 38]) { g.beginPath(); g.arc(x, 14, 5, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); }
                g.beginPath(); g.arc(28, 24, 3, 0, TAU); g.stroke(); g.lineCap = 'butt';
            });
            if (id % 2 === 0) { const k = ((t + id * 37) % 160) / 160; g.globalAlpha = Math.sin(k * Math.PI); outlinedText(g, 'z', 34 + k * 14, -78 - k * 26, 13 + k * 8, '#FFFFFF', '#7A6AB8'); g.globalAlpha = 1; }
        }
        g.restore();
    }

    function drawHome(g) {
        g.scale(0.72, 0.72);
        oval(g, 0, 2, 92, 11, 'rgba(20,60,40,0.16)');
        g.fillStyle = '#FFD1E6'; g.fillRect(-70, -100, 140, 100);
        g.fillStyle = '#FFB3D3'; for (let i = 0; i < 4; i++) g.fillRect(-70, -88 + i * 22, 140, 3);
        shape(g, '#E0457B', -86, -96, 0, -166, 86, -96);
        g.fillStyle = '#7A4A22'; rrect(g, -18, -58, 36, 58, 16); g.fill(); dot(g, 10, -28, 3, '#FFD400');
        for (const x of [-58, 30]) { g.fillStyle = '#9EE0FF'; g.fillRect(x, -74, 28, 26); g.fillStyle = '#FFFFFF'; g.fillRect(x + 13, -74, 2, 26); g.fillRect(x, -62, 28, 2); }
        drawHeart(g, 0, -140, 22, '#FF4F8B', '#8B1040');
        drawAxolotl(g, 50, 6, t, -1, 1.1);
    }

    // ---------------------------------------------------------
    //  THE LAND
    // ---------------------------------------------------------
    const MIX = [X0 + WORLD - 110, X0 + WORLD * 2 - 110];     // where the worlds melt together
    const grads = {};
    function blend(g, name) {
        if (!grads[name]) {
            const c = LOOK[name], gr = g.createLinearGradient(0, 0, WIDTH, 0);
            gr.addColorStop(0, c[0]);
            MIX.forEach((x, i) => { gr.addColorStop((x - 170) / WIDTH, c[i]); gr.addColorStop((x + 170) / WIDTH, c[i + 1]); });
            gr.addColorStop(1, c[2]);
            grads[name] = gr;
        }
        return grads[name];
    }
    // Paint the sky once on a small canvas: the low color fades in on top of the high one
    let skyC = null;
    function sky(g) {
        if (!skyC) {
            const K = 8;
            const make = () => { const c = document.createElement('canvas'); c.width = Math.ceil(WIDTH / K); c.height = 60; return c; };
            skyC = make();
            const low = make(), a = skyC.getContext('2d'), b = low.getContext('2d');
            for (const [c, name] of [[a, 'skyTop'], [b, 'skyLow']]) { c.save(); c.scale(1 / K, 1); c.fillStyle = blend(c, name); c.fillRect(0, 0, WIDTH, 60); c.restore(); delete grads[name]; }
            b.globalCompositeOperation = 'destination-in';
            const f = b.createLinearGradient(0, 0, 0, 60); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, '#000');
            b.fillStyle = f; b.fillRect(0, 0, low.width, 60);
            a.drawImage(low, 0, 0);
        }
        g.drawImage(skyC, 0, 0, WIDTH, HORIZON + 30);
    }

    const seen = (x, r) => x > cam - r && x < cam + W + r;

    // Trees, flowers and bushes to fill the gaps (never on the path or on top of a picture)
    const trims = [];
    for (let i = 0; i < 420; i++) {
        const x = hash(i * 3 + 1) * WIDTH, y = HORIZON + 45 + hash(i * 3 + 2) * (H - HORIZON - 60);
        if (stops.some(s => Math.abs(x - s.x) < 74 && y > s.y - 40 && y < s.y + 50)) continue;
        let near = false;
        for (let k = 0; k < road.length - 1 && !near; k++) if (Math.abs(road[k].x - x) < 260) for (let j = 0; j <= 10; j++) { const p = curve(k, j / 10); if (Math.abs(p.x - x) < 34 && y > p.y - 18 && y < p.y + 34) { near = true; break; } }
        if (near || trims.some(o => Math.abs(o.x - x) < 26 && Math.abs(o.y - y) < 14)) continue;
        trims.push({ x, y, w: worldAt(x), k: hash(i * 3 + 3), n: i });
    }
    trims.sort((a, b) => a.y - b.y);

    function drawTrim(g, o) {
        if (o.k < 0.3) tree(g, o.x, o.y, 0.55 + (o.y / H) * 0.35, o.w);
        else if (o.k < 0.5) { dot(g, o.x - 8, o.y - 5, 8, PLANTS[o.w].leaf2); dot(g, o.x + 8, o.y - 5, 8, PLANTS[o.w].leaf2); dot(g, o.x, o.y - 9, 10, PLANTS[o.w].leaf); }
        else if (o.k < 0.85) {
            const c = [['#FF7BC0', '#FFFFFF', '#FFE14D'], ['#FF6F61', '#FFF0C0', '#B05CC0'], ['#8CF0FF', '#E3A6FF', '#FFF59A']][o.w][o.n % 3];
            for (const a of [-8, 1, 9]) { const y = o.y - Math.abs(a) * 0.4; dot(g, o.x + a, y - 5, 3.2, c); dot(g, o.x + a, y - 5, 1.2, '#FFB03D'); }
        } else { oval(g, o.x, o.y - 5, 11, 8, 'rgba(120,115,150,0.8)'); oval(g, o.x - 3, o.y - 8, 5, 3, 'rgba(255,255,255,0.35)'); }
    }

    function drawLand(g) {
        sky(g);
        // the sun, the sunset, and the moon with its stars
        if (seen(720, 160)) { g.globalAlpha = 0.35; dot(g, 720, 84, 60 + Math.sin(t * 0.03) * 4, '#FFF3A0'); g.globalAlpha = 1; dot(g, 720, 84, 42, '#FFE14D'); }
        const sx = X0 + WORLD + 560;
        if (seen(sx, 240)) { g.globalAlpha = 0.3; dot(g, sx, HORIZON - 14, 125, '#FFE0A0'); g.globalAlpha = 1; dot(g, sx, HORIZON - 14, 88, '#FFD27A'); }
        const nx = MIX[1] + 60;
        if (cam + W > nx) for (let i = 0; i < 90; i++) {
            const x = nx + hash(i + 11) * (WIDTH - nx);
            if (seen(x, 5)) { g.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t * 0.02 + i)); dot(g, x, 6 + hash(i + 200) * 165, 0.8 + hash(i + 400) * 1.5, '#FFFFFF'); }
        }
        g.globalAlpha = 1;
        const mx = X0 + WORLD * 2 + 760;
        if (seen(mx, 90)) { dot(g, mx, 84, 40, '#FFF6D0'); for (const [a, b, r] of [[-14, -8, 8], [10, 12, 10], [14, -16, 5]]) dot(g, mx + a, 84 + b, r, '#EBDDA8'); }
        // drifting clouds
        for (let i = 0; i < 12; i++) {
            const x = ((i * 390 + t * (0.12 + hash(i) * 0.1)) % (WIDTH + 200)) - 120, w = worldAt(x + 30);
            if (seen(x, 120)) { g.globalAlpha = 0.75; drawCloud(g, x, 74 + hash(i + 50) * 60, 0.55 + hash(i + 70) * 0.35, LOOK.cloud[w], i % 3 === 0); g.globalAlpha = 1; }
        }
        // hills
        const wave = (name, y, a, f, seed) => {
            g.fillStyle = blend(g, name); g.beginPath(); g.moveTo(cam - 10, H);
            for (let x = cam - 10; x <= cam + W + 20; x += 15) g.lineTo(x, y + Math.sin(x * f + seed) * a + Math.sin(x * f * 2.3 + seed * 2) * a * 0.45);
            g.lineTo(cam + W + 20, H); g.fill();
        };
        wave('far', HORIZON - 14, 22, 0.008, 1);
        wave('near', HORIZON + 8, 14, 0.011, 4);
        wave('grass', HORIZON + 34, 7, 0.009, 2);
        g.globalAlpha = 0.55; wave('lower', 372, 14, 0.008, 5); wave('lower', 462, 10, 0.012, 3); g.globalAlpha = 1;
    }

    // ---------------------------------------------------------
    //  THE PATH
    // ---------------------------------------------------------
    function line(g, fn, from, to, width, style, dash) {
        g.strokeStyle = style; g.lineWidth = width; g.lineCap = dash ? 'butt' : 'round'; g.lineJoin = 'round';
        if (dash) g.setLineDash(dash);
        g.beginPath();
        for (let i = 0; i <= 16; i++) { const p = fn(lerp(from, to, i / 16)); g.lineTo(p.x, p.y); }
        g.stroke();
        g.setLineDash([]); g.lineCap = 'butt';
    }

    function drawPath(g) {
        const parts = [];
        for (let i = 0; i < road.length - 1; i++) {
            if (road[i].x > cam + W + 80 || road[i + 1].x < cam - 80) continue;
            // how much of this bit of path can be seen yet?
            let k = i < Save.data.unlocked ? 1 : 0;
            if (news && i === news.id) k = clamp((news.t - 30) / 50, 0, 1);
            parts.push([(q) => curve(i, q), k]);
        }
        for (const [fn] of parts) line(g, fn, 0, 1, 9, 'rgba(255,255,255,0.35)', [10, 12]);
        for (const [fn, k] of parts) if (k) line(g, fn, 0, k, 30, blend(g, 'edge'));
        for (const [fn, k] of parts) if (k) line(g, fn, 0, k, 22, blend(g, 'path'));
        // rainbows up to the 3D levels
        LEVELS.forEach((lv, id) => {
            if (!lv.bonus || !seen(stops[id].x, 200)) return;
            g.globalAlpha = veil[id] > 0 || !open(id) ? 0.22 : 0.95;
            ['#FF5A6E', '#FFB03D', '#FFE14D', '#5FD35A', '#4AA8FF', '#A06BFF'].forEach((c, i) => {
                line(g, (q) => { const p = rainbow(id, q); return { x: p.x + (i - 2.5) * 5, y: p.y + (i - 2.5) * 2 }; }, 0, 1, 5.5, c);
            });
            g.globalAlpha = 1;
        });
        // the way into the next world
        for (const w of [2, 3]) {
            const x = X0 + (w - 1) * WORLD - 112, y = 452;
            if (!seen(x, 120)) continue;
            g.fillStyle = '#7A4A22'; g.fillRect(x - 3, y - 44, 7, 44);
            g.fillStyle = '#C98A4B'; rrect(g, x - 56, y - 76, 112, 38, 8); g.fill(); g.lineWidth = 3; g.strokeStyle = '#7A4A22'; g.stroke();
            outlinedText(g, `World ${w} ➜`, x, y - 57, 18, '#FFFFFF', '#6B3A18');
        }
    }

    function drawStop(g, id) {
        const s = stops[id], home = id === HOUSE, ok = open(id) && !(veil[id] > 0);
        const best = !home && Save.data.best[s.lv.id], on = id === picked;
        const next = !home && ok && !best && id === Save.data.unlocked - 1;
        const x = s.x + (on && shake > 0 ? Math.sin(shake * 1.3) * 5 : 0), y = s.y;
        if (next || on) { g.globalAlpha = 0.45 + 0.25 * Math.sin(t * 0.1); dot(g, x, y, 29 + Math.sin(t * 0.1) * 3, next ? '#FFF08A' : '#FFFFFF'); g.globalAlpha = 1; }
        dot(g, x, y + 3, 23, 'rgba(20,10,60,0.35)');
        dot(g, x, y, 23, on ? '#FFFFFF' : best && best.rating === 3 ? '#FFD400' : '#FFF6E8');
        dot(g, x, y, 18.5, !ok ? '#A39DB8' : home ? '#FF8FC4' : s.lv.mode === 'boss' ? '#8E5BD6' : best ? '#3DB8F0' : '#FF4FA3');
        if (home || !ok || s.lv.mode === 'boss') {
            g.font = `18px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#FFFFFF';
            g.fillText(!ok ? '🔒' : home ? '🏠' : '👑', x, y + 1); g.textBaseline = 'alphabetic';
        } else outlinedText(g, s.lv.bonus ? '3D' : s.lv.label.split('-')[1], x, y + 1, s.lv.bonus ? 16 : 20, '#FFFFFF', 'rgba(40,20,90,0.55)');
        if (!home && ok) for (let i = 0; i < 3; i++) {
            const sx = x + (i - 1) * 16, sy = y + (i === 1 ? 32 : 28);
            starPath(g, sx, sy, 9); g.fillStyle = '#6B3A00'; g.fill();
            starPath(g, sx, sy, 6.8); g.fillStyle = best && i < best.rating ? '#FFD400' : 'rgba(255,255,255,0.45)'; g.fill();
        }
    }

    function drawWalker(g, c, x, y, i, busy) {
        const hop = busy ? Math.abs(Math.sin(t * 0.25 + i)) * 5 : 0;
        oval(g, x, y - 12, 14, 4, 'rgba(20,10,50,0.25)');
        drawChar(g, c, x, y - 12 - hop, { t: t + i * 40, run: busy, facing, scale: 50 / Math.max(c.h, c.w * 0.85) });
        if (Game.twoP) outlinedText(g, 'P' + (i + 1), x, y - 74 - hop, 13, '#FFFFFF', Coop.COLORS[i]);
    }

    function draw(g) {
        g.save();
        g.translate(-cam, 0);
        drawLand(g);
        drawPath(g);
        // pictures and plants from back to front, then the stops, then you
        const order = stops.map((s, id) => id).filter(id => seen(stops[id].x, 150)).sort((a, b) => stops[a].y - stops[b].y);
        let k = 0;
        for (const id of order) {
            for (; k < trims.length && trims[k].y < stops[id].y - 26; k++) if (seen(trims[k].x, 40)) drawTrim(g, trims[k]);
            drawPlace(g, id);
        }
        for (; k < trims.length; k++) if (seen(trims[k].x, 40)) drawTrim(g, trims[k]);
        for (const id of order) drawStop(g, id);
        const busy = way.length > 0;
        if (Game.twoP && Game.picks[1]) { const f = friendSpot(); drawWalker(g, Game.picks[1], f.x, f.y, 1, busy); }
        drawWalker(g, Game.picks[0], pos.x + (Game.twoP && !busy ? 6 : 0), pos.y, 0, busy);
        g.restore();
        FX.draw(g, cam, 0);
    }

    return {
        HOUSE, start, update, draw, down, move, up, cancel, enter, stopAt, showWorld,
        debug: () => ({ stops, here, way, picked, news, veil, cam, pos, open })
    };
})();
