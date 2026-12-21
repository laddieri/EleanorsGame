// ============================================================
//  CHECKPOINTS: a halfway flag in every level! If you run out
//  of hearts after touching it, "Try Again" starts you from the
//  flag, with all the stars and babies you had when you got there.
//
//  Each level has data.check = { on: false, ... } saying where the
//  flag is, and a resume() that puts the players next to it.
// ============================================================
'use strict';

const Checkpoint = {
    saved: null,
    LISTS: ['stars', 'tacos', 'babies', 'rings'],   // things you can pick up

    clear() { this.saved = null; },

    // Somebody passed the flag! Remember everything collected so far.
    // (x, y) = where to throw the confetti. extra = anything else to remember.
    reach(data, x, y, extra) {
        data.check.on = true;
        const got = {};
        for (const k of this.LISTS) if (data[k]) got[k] = data[k].map(o => !!o.got);
        this.saved = {
            id: Game.level.id, got, extra,
            stars: Game.stars, babies: Game.babies, score: Game.score, levelScore: Game.levelScore
        };
        Sound.play('gate');
        FX.confetti(x, y, 40);
        FX.text(x, y - 40, 'CHECKPOINT!', '#7FFFA0', 32);
    },

    // The level was just built again: take away what was already collected.
    restore(data) {
        const s = this.saved;
        for (const k in s.got) s.got[k].forEach((g, i) => { if (g && data[k][i]) data[k][i].got = true; });
        data.check.on = true;
        Game.stars = s.stars; Game.babies = s.babies;
        Game.score = s.score; Game.levelScore = s.levelScore;
    },

    // A little flag standing at (x, y). It turns green when you've passed it.
    drawFlag(g, x, y, on, s = 1) {
        const wave = Math.sin(Game.t * 0.12) * 3;
        g.save();
        g.translate(x, y); g.scale(s, s);
        g.fillStyle = '#6B4A2A'; g.fillRect(-10, -8, 20, 8);
        g.fillStyle = '#FFFFFF'; g.fillRect(-2, -92, 5, 86);
        g.fillStyle = '#FFD400'; g.beginPath(); g.arc(0, -94, 6, 0, TAU); g.fill();
        g.fillStyle = on ? '#3DDC84' : '#B9B4CC';
        g.beginPath(); g.moveTo(3, -88); g.lineTo(46, -84 + wave); g.lineTo(46, -58 + wave); g.lineTo(3, -56); g.closePath(); g.fill();
        drawStarShape(g, 24, -72 + wave * 0.5, 8, 0, on ? '#FFFFFF' : '#8E88A8');
        g.restore();
    },

    // Two flags with a banner between them, for levels you race down
    drawGate(g, x, y, half, on) {
        this.drawFlag(g, x - half, y, on);
        this.drawFlag(g, x + half, y, on);
        g.fillStyle = on ? 'rgba(61,220,132,0.55)' : 'rgba(255,255,255,0.6)';
        for (let i = 0; i < 12; i++) if (i % 2 === 0) g.fillRect(x - half + i * half / 6, y - 3, half / 6, 6);
    }
};
