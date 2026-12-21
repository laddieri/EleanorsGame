// ============================================================
//  POWERS: everybody's special power works in every kind of level!
//
//  TEXT says what each power does on skis, on a bike, in the pool,
//  on trampolines, in space... (it's shown on the card before a level).
//  The helpers below are shared by all the level types. The powers
//  themselves live in each level's file: search for  c.ability
// ============================================================
'use strict';

const Powers = {
    TEXT: {
        ski: {
            doublejump: 'Press jump again in the air to jump twice!',
            speedy: 'Hold ↓ to zoom faster than anyone!',
            glide: 'Hold jump in the air to float over the trees.',
            pound: 'Press ↓ in the air to SMASH trees and rocks!',
            magnet: 'Stars zoom right to her nose!',
            tough: 'Crashes right through rocks and snowmen!',
            flutter: 'Tap jump in the air to buzz higher (3 times)!',
            floaty: 'Every jump floats extra far!',
            megahop: 'Hold ↓ to charge, then jump SUPER far!',
            strong: 'Giant hops! Press ↓ in the air to SMASH.',
            bubble: 'Her bubble pops instead of her crashing!',
            dash: 'Press jump in the air to ZOOM through anything!'
        },
        bike: {
            doublejump: 'Press jump again in the air to jump twice!',
            speedy: 'Hold → to pedal faster than anyone!',
            glide: 'Hold jump while falling to float down.',
            pound: 'Press ↓ in the air to SLAM hurdles flat!',
            magnet: 'Stars zoom right to her nose!',
            tough: 'Rides right through the hurdles!',
            flutter: 'Tap jump in the air to buzz up (3 times)!',
            floaty: 'Floats down slowly. Hold ↓ to drop faster.',
            megahop: 'Hold ↓ to charge, then jump SUPER high!',
            strong: 'Hops the highest! Press ↓ in the air to SLAM.',
            bubble: 'Her bubble saves her from splashes and crashes!',
            dash: 'Press jump in the air to ZOOM forward!'
        },
        swim: {
            doublejump: 'Press jump while diving for a DOLPHIN LEAP!',
            speedy: 'Hold ↓ to kick faster than anyone!',
            glide: 'Hold jump to glide underwater for longer.',
            pound: 'Press jump while diving for a GIANT SPLASH!',
            magnet: 'Stars and rings zoom right to her nose!',
            tough: 'Noodles and tubes just bounce off him!',
            flutter: 'Press jump while diving to buzz over the water (3 times)!',
            floaty: 'Dives twice as long, then dives right in again!',
            megahop: 'Hold ↓ to charge, then jump right over everyone!',
            strong: 'Press jump while diving to leap and CANNONBALL!',
            bubble: 'Her bubble pops instead of her getting bumped!',
            dash: 'Press jump while diving to go TORPEDO fast!'
        },
        bounce: {
            doublejump: 'TAP jump in the air to jump again!',
            speedy: 'Zips through the air faster than anyone!',
            glide: 'Hold jump while falling to float down.',
            pound: 'Press ↓ in the air to SLAM into a mega bounce!',
            magnet: 'Stars zoom right to her nose!',
            tough: 'Other kids just boing right off him!',
            flutter: 'TAP jump in the air to buzz up (3 times)!',
            floaty: 'Floats through the air, super slow and high!',
            megahop: 'Hold ↓ as you fall for a MEGA bounce!',
            strong: 'Bounces the highest! Press ↓ in the air to SLAM.',
            bubble: 'Bubbles save her from the floor and from bumps!',
            dash: 'TAP jump in the air to ZOOM forward!'
        },
        space: {
            doublejump: 'Tap jump twice for a sparkly STAR HOP!',
            speedy: 'The fastest jetpack in the galaxy!',
            glide: 'Let go of jump and she floats down gently.',
            pound: 'Tap jump twice to BLAST the rocks around him!',
            magnet: 'Stars zoom right to her nose!',
            tough: 'Smaller asteroids just crumble on him!',
            flutter: 'Let go of jump and she hovers in place!',
            floaty: 'Hardly sinks at all. Space feels like the sea!',
            megahop: 'Hold ↓ to charge, then jump to ROCKET up!',
            strong: 'Super strong jetpack! Tap jump twice to BLAST rocks.',
            bubble: 'Her bubble pops instead of her getting hurt!',
            dash: 'Tap jump twice to ZOOM through asteroids!'
        },
        sky: {
            speedy: 'The fastest runner in the family!',
            pound: 'Press ↓ in the air to SMASH hedges and blobs!',
            tough: 'Crashes right through hedges and blobs!',
            floaty: 'Floats down gently after every jump.',
            strong: 'Jumps the highest! Press ↓ in the air to SMASH.'
        },
        boss: {
            tough: "Too heavy for the king's shockwaves to knock over!",
            bubble: 'Her bubble pops instead of her getting hurt!'
        }
    },

    // What does this character's power do in this kind of level?
    desc(c, mode) { return (this.TEXT[mode] || {})[c.ability] || c.powerDesc; },

    // ---------- Reading the jump button in different ways ----------
    // Did they just do a quick tap? (holding it doesn't count)
    tapped(P) {
        if (Input.held.jump) { P.holdT = (P.holdT || 0) + 1; return false; }
        const quick = P.holdT > 0 && P.holdT <= 10;
        P.holdT = 0;
        return quick;
    },
    // Did they just tap twice in a row?
    tappedTwice(P) {
        if (P.twiceT > 0) P.twiceT--;
        if (!Input.pressed.jump) return false;
        if (P.twiceT > 0) { P.twiceT = 0; return true; }
        P.twiceT = 15;
        return false;
    },

    // Charging up a mega hop. on = is the player holding the button right now?
    charge(P, on, max = 50) {
        if (on) {
            P.charge = Math.min(max, (P.charge || 0) + 1);
            if (P.charge % 12 === 1 && P.charge < max) Sound.play('charge');
        } else P.charge = Math.max(0, (P.charge || 0) - 2);
    },

    // ---------- Resting: some powers need a moment before the next go ----------
    rest(P, ticks) { P.restT = P.restMax = ticks; },
    tick(P) {
        if (P.restT > 0) P.restT--;
        if (P.shieldT > 0 && --P.shieldT === 0) Sound.play('ring');   // Gramma B's bubble grew back
    },

    // ---------- Gramma B's Love Bubble ----------
    // Call this just before something would hurt. true = the bubble popped instead!
    shield(P, x, y) {
        if (Game.char.ability !== 'bubble' || P.shieldT > 0) return false;
        P.shieldT = 600;                       // 10 seconds until the next one
        Sound.play('pop');
        FX.text(x, y - 50, 'Love Bubble!', '#FFB6E1', 24);
        FX.burst(x, y, { count: 22, colors: ['#BFE9FF', '#FFFFFF', '#FFB6E1'], speed: 4, life: 28, shape: 'circle', size: 6, gravity: 0 });
        return true;
    },

    // ---------- Pictures ----------
    // Effects around a player with their middle at screen position (x, y), r big
    draw(g, P, x, y, r) {
        const c = Game.char;
        if (c.ability === 'bubble' && !(P.shieldT > 0)) {
            const w = Math.sin(Game.t * 0.08) * 1.5;
            g.fillStyle = 'rgba(255,200,235,0.16)'; g.strokeStyle = 'rgba(255,225,245,0.8)'; g.lineWidth = 2;
            g.beginPath(); g.ellipse(x, y, r + w, r - w, 0, 0, TAU); g.fill(); g.stroke();
            g.fillStyle = 'rgba(255,255,255,0.7)';
            g.beginPath(); g.ellipse(x - r * 0.45, y - r * 0.55, 6, 3.5, -0.6, 0, TAU); g.fill();
        }
        if (P.charge > 10) {
            g.fillStyle = `rgba(140,255,140,${0.15 + P.charge / 50 * 0.3})`;
            g.beginPath(); g.arc(x, y, r * (0.7 + P.charge / 50 * 0.5), 0, TAU); g.fill();
        }
        if (P.restT > 0) {
            // a little ring that fills up until the power is ready again
            g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 4;
            g.beginPath(); g.arc(x, y + r + 10, 7, 0, TAU); g.stroke();
            g.strokeStyle = '#7FFFA0';
            g.beginPath(); g.arc(x, y + r + 10, 7, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - P.restT / P.restMax)); g.stroke();
        }
    },
    // Mom's umbrella, with its handle at (x, y)
    umbrella(g, x, y) {
        g.fillStyle = '#FF7BC0';
        g.beginPath(); g.arc(x, y - 26, 26, Math.PI, 0); g.fill();
        g.strokeStyle = '#8B008B'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(x, y - 26); g.lineTo(x, y); g.stroke();
    },
    // A big shockwave at world position (x, y)
    boom(x, y, colors = ['#FFFFFF', '#FFE14D']) {
        Sound.play('pound');
        FX.shake(8);
        FX.burst(x, y, { count: 34, colors, speed: 9, life: 28, shape: 'circle', size: 7, gravity: 0, drag: 0.93 });
    },
    // Air Eleanor, Bee and Aunt Jenni leave behind when they do their trick
    puff(x, y) { FX.sparkle(x, y, { doublejump: '#FF8FD0', flutter: '#DFF4FF', dash: '#E3B6FF' }[Game.char.ability]); }
};
