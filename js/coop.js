// ============================================================
//  CO-OP: two players on one screen, like the old couch games!
//  Each level keeps a list of players. These helpers run code
//  once for each player, and handle the rescue bubbles:
//  if you run out of hearts (or get left behind off-screen)
//  you float in a bubble back to your partner and pop out.
//
//  Team moves:
//  - HIGH FIVE next to your partner: for a few seconds the stars
//    fly to both of you (and in the meadows you run faster too)
//  - HEAD BOUNCE: land on your partner's head and go sky high
//    (that code is in walk.js and bounce.js)
//  - RESCUE: steer your bubble, and touch your partner to pop it
// ============================================================
'use strict';

const Coop = {
    COLORS: ['#FF4FA3', '#3D8BFF'],

    // Run fn(player, i) for each player, with Game.char and Input
    // switched to that player while it runs.
    each(list, fn) {
        for (let i = 0; i < list.length; i++) { Game.use(i); fn(list[i], i); }
        Game.use(-1);
    },

    // ---------- counting things for the silly awards ----------
    newTally: () => ({ stars: 0, tacos: 0, babies: 0, bops: 0, bopped: 0, rescues: 0, bubbles: 0, ouches: 0, jumps: 0, rests: 0, ahead: 0 }),
    count(i, what, n = 1) { const pl = Game.players[i]; if (pl && pl.tally) pl.tally[what] += n; },

    // ---------- high fives ----------
    FIVE_TIME: 420,        // how long the high five power lasts (60 = 1 second)
    fives: 0, wait: 0, apart: true, near: false,
    start() { this.wait = 0; this.apart = false; this.near = false; },

    // What the "get ready" card says about team moves
    tip(mode) {
        if (mode === 'walk' || mode === 'boss') return '🙌 Press ↓ side by side to high five · 🦘 Bounce on heads!';
        if (mode === 'bounce') return '🙌 Touch in the air to high five · 🦘 Bounce on heads!';
        return '🙌 Touch to high five: stars fly to you both! · 🫧 Pop bubbles!';
    },

    // Is the player we're updating right now still sparkling from a high five?
    buddy() { const pl = Game.players[Game.cur]; return Game.coop && !!pl && pl.buddyT > 0; },

    // Every level calls this once per tick, after moving the players.
    //   at(p)      where to draw sparkles for player p
    //   gap(a, b)  how far apart they are: less than 1 means close enough
    //   can(p)     is this player able to high five right now?
    //   press      true = press down to do it, false = touching is enough
    //   done(p)    anything extra to do to each player
    team(list, { at, gap, can, press, done }) {
        if (!Game.coop || Game.state !== 'play') return;
        let asked = false;
        list.forEach((p, i) => {
            const pl = Game.players[i];
            Game.use(i);
            const I = Input.held, IP = Input.pressed;
            if (IP.jump) this.count(i, 'jumps');
            if (!p.ko && !I.left && !I.right && !I.down && !I.jump) this.count(i, 'rests', 1 / 60);
            if (IP.down) asked = true;
            if (pl.buddyT > 0) {
                pl.buddyT--;
                if (!p.ko && Game.t % 7 === i * 3) { const q = at(p); FX.burst(q.x, q.y, { count: 1, colors: ['#FFE14D', '#FF9AD0', '#8FE3FF'], speed: 1.2, life: 26, shape: 'star', size: 7, gravity: 0 }); }
            }
        });
        Game.use(-1);
        if (!Game.level || Game.level.mode !== 'boss') {
            const d = Game.mode.progress(0) - Game.mode.progress(1);
            if (Math.abs(d) > 0.002) this.count(d > 0 ? 0 : 1, 'ahead', 1 / 60);
        }

        if (this.wait > 0) this.wait--;
        const [a, b] = list;
        this.near = false;
        if (!can(a) || !can(b)) return;
        const d = gap(a, b);
        if (d > 1.7) this.apart = true;
        if (d >= 1 || this.wait > 0) return;
        this.near = true;
        if (press ? !asked : !this.apart) return;
        // clap!
        this.fives++; this.wait = this.FIVE_TIME + 120; this.apart = false; this.near = false;
        const p = at(a), q = at(b), x = (p.x + q.x) / 2, y = (p.y + q.y) / 2;
        Game.players.forEach(pl => { pl.buddyT = this.FIVE_TIME; });
        Sound.play('stomp'); Sound.play('flip');
        FX.text(x, y - 105, '🙌 HIGH FIVE!', '#FFE14D', 32);
        FX.burst(x, y - 20, { count: 30, colors: ['#FFE14D', '#FF9AD0', '#8FE3FF', '#FFFFFF'], speed: 7, life: 34, shape: 'star', size: 9, gravity: 0.05 });
        Game.addScore(200);
        if (done) { done(a); done(b); }
    },

    // Player i just bounced on their partner's head at (x, y)
    headBounce(i, x, y, big) {
        this.count(i, 'bops'); this.count(1 - i, 'bopped');
        Sound.play('boing');
        FX.text(x, y - 40, big ? 'BOIIING!' : 'Boing!', '#FFFFFF', big ? 28 : 20);
        FX.burst(x, y, { count: big ? 16 : 7, colors: ['#FFE14D', '#FFFFFF', this.COLORS[i]], speed: 4, life: 24, shape: 'star', size: 7 });
    },

    // Put a player into a rescue bubble at world position (x, y)
    bubble(p, x, y, msg) {
        p.ko = { x, y, t: 0 };
        this.count(Game.cur, 'bubbles');
        Sound.play('pop');
        if (msg) FX.text(x, y - 50, msg, '#BFE9FF', 22);
    },

    // Float a bubble toward the partner at (tx, ty). The player inside can steer it!
    // Returns true once the partner touches it.
    floatTo(p, tx, ty) {
        const b = p.ko, I = Input.held;
        b.t++;
        const sx = (I.right ? 1 : 0) - (I.left ? 1 : 0), sy = (I.down ? 1 : 0) - (I.up || I.jump ? 1 : 0);
        b.x += sx * 5; b.y += sy * 5;
        const d = dist(b.x, b.y, tx, ty);
        // it drifts back by itself too: slowly at first, faster if it takes a long time or gets far away
        const sp = Math.min(d, 1 + b.t * 0.05, b.t > 200 || d > 480 ? 9 : 4);
        if (d > 0.01) { b.x += (tx - b.x) / d * sp; b.y += (ty - b.y) / d * sp; }
        return b.t > 30 && dist(b.x, b.y, tx, ty) < 44;
    },

    // Pop! The player is back in the game (with some hearts if they had none).
    pop(p, i) {
        const b = p.ko;
        p.ko = null;
        this.popped(i, b.x, b.y);
    },
    popped(i, x, y) {
        Game.revive(i);
        this.count(1 - i, 'rescues');
        this.apart = false;    // you pop out right next to each other: that's not a high five
        const mate = Game.players[1 - i];
        Sound.play('pop');
        FX.burst(x, y, { count: 20, colors: ['#BFE9FF', '#FFFFFF', '#FFB6E1'], speed: 4, life: 26, shape: 'circle', size: 6 });
        FX.text(x, y - 40, mate && !mate.out ? `Saved by ${mate.char.name}!` : 'Back in!', '#FFFFFF', 22);
    },

    // The bubble with a little character inside, centered at screen (x, y)
    drawBubble(g, ch, x, y, i) {
        const wob = Math.sin(Game.t * 0.12) * 2;
        const r = 34;
        drawChar(g, ch, x, y + 20, { t: Game.t, scale: 40 / Math.max(ch.w, ch.h), air: true, facing: 1 });
        g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 3;
        g.fillStyle = 'rgba(190,230,255,0.32)';
        g.beginPath(); g.ellipse(x, y, r + wob, r - wob, 0, 0, TAU); g.fill(); g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.7)';
        g.beginPath(); g.ellipse(x - 13, y - 15, 7, 4, -0.6, 0, TAU); g.fill();
        // little arrows: you can steer!
        const push = 4 + Math.sin(Game.t * 0.15) * 4;
        g.fillStyle = this.COLORS[i];
        for (const k of [-1, 1]) { g.beginPath(); g.moveTo(x + k * (r + 6 + push), y - 8); g.lineTo(x + k * (r + 16 + push), y); g.lineTo(x + k * (r + 6 + push), y + 8); g.fill(); }
        this.label(g, x, y - r - 6, i);
    },

    // Show how to high five, until you've done it once in this level
    hint(g, x, y) {
        if (Game.coop && this.near && !this.fives && Game.state === 'play') drawSpeech(g, x, y, 'S or ↓ to HIGH FIVE!', 1, '#FFB800');
    },

    // A little "P1" / "P2" marker above a player (only in 2-player games)
    label(g, x, y, i) {
        if (!Game.coop) return;
        const c = this.COLORS[i];
        g.fillStyle = c;
        g.beginPath(); g.moveTo(x - 6, y - 8); g.lineTo(x + 6, y - 8); g.lineTo(x, y); g.fill();
        const T = Game.players[i] ? Game.players[i].buddyT : 0;
        if (T > 0) {
            // high five power: a star, with a ring that runs out
            g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 3;
            g.beginPath(); g.arc(x + 24, y - 18, 10, 0, TAU); g.stroke();
            g.strokeStyle = '#FFE14D';
            g.beginPath(); g.arc(x + 24, y - 18, 10, -Math.PI / 2, -Math.PI / 2 + TAU * T / this.FIVE_TIME); g.stroke();
            drawStarShape(g, x + 24, y - 18, 7, Game.t * 0.05, '#FFE14D');
        }
        outlinedText(g, 'P' + (i + 1), x, y - 18, 15, '#FFFFFF', c);
    }
};
