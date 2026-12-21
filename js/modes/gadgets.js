// ============================================================
//  MEADOW GADGETS: the special things you can ride, bounce on
//  and slide down in the meadow levels. Giant bees! Rainbows!
//
//  Every gadget has a "kind", a spot (x, y = its top) and a width w.
//    update(m, w) moves it one step     (w = the world, see walk.js)
//    draw(g, x, y, m, w) draws it at screen position (x, y)
//  Set m.off = true and players fall straight through it.
//  Which level uses which gadget is decided in themes.js.
// ============================================================
'use strict';

const GADGETS = (() => {
    const GY = 450; // top of the ground (same as in walk.js)

    // Who is standing on this gadget right now?
    const riders = (m, w) => w.PL.filter(p => p.onMover === m && !p.ko && p.state === 'play');
    const eyes = (g, x, y, gap = 12, r = 2.5) => {
        g.fillStyle = '#333';
        g.beginPath(); g.arc(x - gap / 2, y, r, 0, TAU); g.arc(x + gap / 2, y, r, 0, TAU); g.fill();
    };
    const smile = (g, x, y, r = 4) => {
        g.strokeStyle = '#333'; g.lineWidth = 2;
        g.beginPath(); g.arc(x, y, r, 0.1 * Math.PI, 0.9 * Math.PI); g.stroke();
    };
    const glow = (g, x, y, r, color) => {
        const gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr;
        g.fillRect(x - r, y - r, r * 2, r * 2);
    };

    return {
        // ---- Bumblebee Field: hop on and the bee flies you across ----
        // It waits at x0, flies to x1, and comes back when nobody is riding.
        bee: {
            update(m, w) {
                const on = riders(m, w).length > 0;
                const step = 3.4 / (m.x1 - m.x0);
                if (on) {
                    if (m.wait !== 40) Sound.play('charge');
                    m.wait = 40;
                    m.k = Math.min(1, m.k + step);
                } else if (m.wait > 0) m.wait--;
                else m.k = Math.max(0, m.k - step);
                m.face = on || m.k === 0 ? 1 : m.wait > 0 ? m.face : -1;
                m.x = lerp(m.x0, m.x1, m.k);
                m.y = m.y0 - Math.sin(m.k * Math.PI) * 70 + Math.sin(w.t * 0.06) * 2;
            },
            draw(g, x, y, m, w) {
                const flap = Math.sin(w.t * 0.9) * 0.35;
                const cx = x + m.w / 2;
                g.save();
                g.translate(cx, y + 24);
                g.scale(m.face || 1, 1);
                g.fillStyle = 'rgba(235,250,255,0.85)';
                for (const s of [-1, 1]) {
                    g.save(); g.translate(-6 + s * 14, -16); g.rotate(s * (0.5 + flap));
                    g.beginPath(); g.ellipse(0, -20, 11, 24, 0, 0, TAU); g.fill(); g.restore();
                }
                g.fillStyle = '#3A2A12';
                g.beginPath(); g.moveTo(-54, 0); g.lineTo(-68, 4); g.lineTo(-52, 9); g.fill();
                g.fillStyle = '#FFD21F';
                g.beginPath(); g.ellipse(0, 2, 56, 26, 0, 0, TAU); g.fill();
                g.save(); g.clip();
                g.fillStyle = '#3A2A12';
                g.fillRect(-38, -30, 13, 60); g.fillRect(-12, -30, 13, 60);
                g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(-60, -24, 120, 8);
                g.restore();
                g.strokeStyle = '#3A2A12'; g.lineWidth = 3;
                g.beginPath(); g.moveTo(36, -18); g.quadraticCurveTo(42, -34, 52, -34); g.moveTo(44, -13); g.quadraticCurveTo(54, -26, 62, -24); g.stroke();
                eyes(g, 36, 0, 15, 3.5); smile(g, 36, 5, 5);
                g.fillStyle = 'rgba(255,110,140,0.6)'; g.beginPath(); g.arc(24, 7, 4, 0, TAU); g.arc(49, 7, 4, 0, TAU); g.fill();
                g.restore();
                if (m.k === 0 && w.PL.some(p => Math.abs(p.x - m.x) < 300)) {
                    outlinedText(g, 'Hop on!', cx, y - 44 + Math.sin(w.t * 0.1) * 4, 20, '#FFFFFF', '#7A4A00');
                }
            }
        },

        // ---- Taco Hill: a taco boat floating on the salsa river ----
        tacoBoat: {
            update(m, w) {
                m.x = m.x0 + Math.sin(w.t * m.speed + m.phase) * m.amp;
                m.y = m.y0 + Math.sin(w.t * 0.05 + m.phase) * 3;
            },
            draw(g, x, y, m) {
                const cx = x + m.w / 2;
                g.fillStyle = '#C8960A';
                g.beginPath(); g.ellipse(cx, y + 6, m.w / 2, 46, 0, 0, Math.PI); g.fill();
                for (let i = 0; i < 7; i++) {
                    g.fillStyle = ['#2ECC40', '#E02020', '#8B4513'][i % 3];
                    g.beginPath(); g.arc(x + 12 + i * (m.w - 24) / 6, y + 8, 9, 0, TAU); g.fill();
                }
                g.fillStyle = '#F5C518';
                g.beginPath(); g.ellipse(cx, y + 12, m.w / 2, 44, 0, 0, Math.PI); g.fill();
                eyes(g, cx, y + 28, 22, 3); smile(g, cx, y + 32, 6);
            }
        },

        // ---- Rainbow Creek: run up one side, slide down the other ----
        rainbow: {
            // the walking surface is curved, so its top depends on where you are
            topAt: (m, x) => (x < m.x || x > m.x + m.w) ? null
                : m.y0 - Math.sin((x - m.x) / m.w * Math.PI) * m.hgt,
            slopeAt: (m, x) => -Math.cos((x - m.x) / m.w * Math.PI) * Math.PI * m.hgt / m.w,
            update() {},
            draw(g, x, y, m, w) {
                const cols = ['#FF5A6E', '#FF9A3D', '#FFE14D', '#4FD36B', '#4AA8FF', '#A06BFF'];
                g.lineCap = 'butt';
                cols.forEach((c, i) => {
                    g.strokeStyle = c; g.lineWidth = 8;
                    g.beginPath();
                    for (let k = 0; k <= 30; k++) {
                        const px = x + m.w * k / 30, py = y - Math.sin(k / 30 * Math.PI) * m.hgt + 4 + i * 7;
                        if (k) g.lineTo(px, py); else g.moveTo(px, py);
                    }
                    g.stroke();
                });
                // a twinkle running along the top
                const k = (w.t * 0.006 + m.x * 0.01) % 1;
                drawStarShape(g, x + m.w * k, y - Math.sin(k * Math.PI) * m.hgt + 4, 5, w.t * 0.05, '#FFFFFF');
            }
        },

        // ---- Picnic Park: wobbly jelly that bounces you up high ----
        jelly: {
            bounce: 12.8,
            update(m) { m.squish = (m.squish || 0) * 0.86; },
            draw(g, x, y, m, w) {
                const s = m.squish || 0, h = 46 - s * 22, wob = Math.sin(w.t * 0.12 + m.x) * 2;
                const cx = x + m.w / 2, top = y + s * 22;
                g.fillStyle = '#FFFFFF'; g.beginPath(); g.ellipse(cx, y + 48, m.w / 2 + 12, 8, 0, 0, TAU); g.fill();
                g.fillStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.ellipse(cx, y + 50, m.w / 2 + 2, 4, 0, 0, TAU); g.fill();
                g.fillStyle = m.color; g.globalAlpha = 0.88;
                g.beginPath();
                g.moveTo(x - s * 8, top + h);
                g.quadraticCurveTo(x + 4 + wob, top, x + 16 + wob, top);
                g.lineTo(x + m.w - 16 + wob, top);
                g.quadraticCurveTo(x + m.w - 4 + wob, top, x + m.w + s * 8, top + h);
                g.fill();
                g.globalAlpha = 1;
                g.fillStyle = 'rgba(255,255,255,0.55)'; rrect(g, x + 16 + wob, top + 5, m.w - 46, 6, 3); g.fill();
                eyes(g, cx + wob, top + 20, 22, 3); smile(g, cx + wob, top + 23, 5);
            }
        },

        // ---- Picnic Park: a giant sandwich to stand on ----
        sandwich: {
            update() {},
            draw(g, x, y, m) {
                g.fillStyle = '#E3A857'; rrect(g, x, y, m.w, 16, 8); g.fill();
                g.fillStyle = '#F7D9A0'; g.fillRect(x + 5, y + 11, m.w - 10, 6);
                g.fillStyle = '#4CC85A';
                for (let i = 0; i < m.w - 14; i += 14) { g.beginPath(); g.arc(x + 14 + i, y + 18, 8, 0, Math.PI); g.fill(); }
                g.fillStyle = '#FFD21F'; g.fillRect(x + 2, y + 16, m.w - 4, 5);
                g.fillStyle = '#E8505B'; g.fillRect(x + 4, y + 24, m.w - 8, 5);
                g.fillStyle = '#F7D9A0'; g.fillRect(x + 5, y + 29, m.w - 10, 5);
                g.fillStyle = '#D0924A'; rrect(g, x + 1, y + 33, m.w - 2, 10, 5); g.fill();
            }
        },

        // ---- Sunset Hills: hot-air balloons that rise and sink ----
        balloon: {
            update(m, w) { m.y = m.y0 + Math.sin(w.t * 0.026 + m.phase) * m.amp; },
            draw(g, x, y, m) {
                const cx = x + m.w / 2, by = y - 128;
                g.strokeStyle = '#8A5A3A'; g.lineWidth = 2;
                g.beginPath(); g.moveTo(x + 4, y); g.lineTo(cx - 40, by + 24); g.moveTo(x + m.w - 4, y); g.lineTo(cx + 40, by + 24); g.stroke();
                g.globalAlpha = 0.92;
                g.save();
                g.beginPath(); g.moveTo(cx - 20, by + 52); g.bezierCurveTo(cx - 84, by, cx - 60, by - 66, cx, by - 66);
                g.bezierCurveTo(cx + 60, by - 66, cx + 84, by, cx + 20, by + 52); g.closePath();
                g.fillStyle = m.color; g.fill(); g.clip();
                g.fillStyle = '#FFF3D0';
                g.beginPath(); g.ellipse(cx, by, 14, 70, 0, 0, TAU); g.fill();
                g.fillRect(cx - 80, by - 14, 160, 9);
                g.restore();
                g.globalAlpha = 1;
                g.fillStyle = '#B5763C'; rrect(g, x + 4, y + 3, m.w - 8, 30, 8); g.fill();
                g.fillStyle = '#8A5426'; for (let i = 0; i < 3; i++) g.fillRect(x + 8, y + 12 + i * 7, m.w - 16, 2);
                g.fillStyle = '#E0A868'; rrect(g, x, y, m.w, 8, 4); g.fill();
            }
        },

        // ---- Golden Grove: big leaves that wobble, then drop! ----
        leaf: {
            update(m, w) {
                if (m.tm > 0) {                       // somebody stepped on it
                    m.tm++;
                    if (m.tm > 50) { m.vy = Math.min(5, (m.vy || 0) + 0.12); m.y += m.vy; }
                    if (m.y > m.y0 + 130) m.off = true;
                    if (m.tm > 210) { m.tm = 0; m.vy = 0; m.y = m.y0; m.off = false; m.warp = true; m.born = 20; }
                } else if (riders(m, w).length) { m.tm = 1; Sound.play('land'); }
                if (m.born > 0) m.born--;
            },
            draw(g, x, y, m, w) {
                if (m.off) return;
                const shake = m.tm > 0 && m.tm < 50 ? Math.sin(m.tm * 0.9) * 2.5 : 0;
                const s = 1 - (m.born || 0) / 20, cx = x + m.w / 2 + shake;
                g.save();
                g.translate(cx, y + 6); g.rotate(m.tm > 50 ? Math.sin(m.tm * 0.12) * 0.12 : 0); g.scale(s, s);
                const r = m.w / 2 + 8;
                g.fillStyle = m.color;
                g.beginPath(); g.moveTo(-r, -2);
                g.quadraticCurveTo(-r * 0.5, -9, 0, -6); g.quadraticCurveTo(r * 0.6, -9, r, -10);
                g.quadraticCurveTo(r * 0.7, 12, r * 0.25, 13); g.quadraticCurveTo(0, 26, -r * 0.3, 14);
                g.quadraticCurveTo(-r * 0.7, 14, -r, -2); g.fill();
                g.strokeStyle = 'rgba(120,50,10,0.6)'; g.lineWidth = 2.5;
                g.beginPath(); g.moveTo(-r - 10, 4); g.quadraticCurveTo(0, 3, r - 6, -6);
                for (const k of [-0.5, 0, 0.45]) { g.moveTo(r * k, 2); g.lineTo(r * k + 12, 12); }
                g.stroke();
                g.restore();
            }
        },

        // ---- Pinky Pond: lily pads that sink slowly under your feet ----
        lily: {
            update(m, w) {
                const on = riders(m, w).length > 0;
                m.y = on ? Math.min(m.y0 + 58, m.y + 0.8) : Math.max(m.y0, m.y - 0.9);
                if (on && w.t % 24 === 0) FX.burst(m.x + m.w / 2, m.y + 14, { count: 3, color: 'rgba(255,255,255,0.8)', speed: 1.5, life: 24, shape: 'circle', size: 5, gravity: -0.03 });
            },
            draw(g, x, y, m) {
                const cx = x + m.w / 2;
                g.fillStyle = '#2F8F5A'; g.beginPath(); g.ellipse(cx, y + 10, m.w / 2 + 6, 13, 0, 0, TAU); g.fill();
                g.fillStyle = '#5CCB7A'; g.beginPath(); g.ellipse(cx, y + 6, m.w / 2 + 6, 11, 0, 0, TAU); g.fill();
                g.strokeStyle = '#3FA864'; g.lineWidth = 2;
                g.beginPath(); for (const k of [-34, -14, 14, 34]) { g.moveTo(cx, y + 7); g.lineTo(cx + k, y + 7 + (Math.abs(k) < 20 ? 7 : 3)); } g.stroke();
                if (m.bloom) {
                    for (let i = 0; i < 5; i++) {
                        g.fillStyle = i % 2 ? '#FF8FC8' : '#FFB8DE';
                        g.beginPath(); g.ellipse(x + 10 + (i - 2) * 5, y - 2, 4, 10, (i - 2) * 0.4, 0, TAU); g.fill();
                    }
                }
            }
        },

        // ---- Lantern Lane: pink lanterns and gold lanterns take turns ----
        lantern: {
            CYCLE: 260, OFF: 80,
            update(m, w) {
                const k = (w.t + (m.team ? this.CYCLE / 2 : 0)) % this.CYCLE;
                const left = this.CYCLE - this.OFF - k;           // ticks until it goes dark
                m.off = left <= 0;
                m.lit = clamp(left / 50, 0.25, 1);                // fades out as a warning
            },
            draw(g, x, y, m, w) {
                const cx = x + m.w / 2, col = m.team ? '#FFC23D' : '#FF6FA8';
                const sway = Math.sin(w.t * 0.04 + m.x) * 2;
                g.strokeStyle = 'rgba(60,30,60,0.6)'; g.lineWidth = 2;
                g.beginPath(); g.moveTo(cx + sway, y); g.lineTo(cx, y - 700); g.stroke();
                if (m.off) {                                       // just a faint outline
                    g.globalAlpha = 0.4; g.strokeStyle = col; g.lineWidth = 2;
                    rrect(g, x, y, m.w, 40, 16); g.stroke(); g.globalAlpha = 1;
                    return;
                }
                g.globalAlpha = m.lit; glow(g, cx, y + 20, m.w * 0.9, m.team ? 'rgba(255,200,80,0.55)' : 'rgba(255,120,180,0.55)');
                g.globalAlpha = 0.35 + m.lit * 0.65;
                g.fillStyle = col; rrect(g, x, y, m.w, 40, 16); g.fill();
                g.fillStyle = 'rgba(255,255,255,0.35)';
                for (let i = 1; i < 5; i++) g.fillRect(x + i * m.w / 5 - 1, y + 5, 2, 30);
                g.fillStyle = '#7A2A4A'; rrect(g, x + 8, y - 1, m.w - 16, 7, 3); g.fill(); rrect(g, x + 14, y + 35, m.w - 28, 7, 3); g.fill();
                eyes(g, cx, y + 18, 20, 3); smile(g, cx, y + 21, 5);
                g.globalAlpha = 1;
            }
        },

        // ---- Firefly Forest: a mushroom that lights up when you land ----
        glowcap: {
            update(m, w) {
                if (!m.on && riders(m, w).length) { m.on = true; Sound.play('ring'); FX.sparkle(m.x + m.w / 2, m.y, '#C8FF8A'); }
                m.lit = approach(m.lit || 0, m.on ? 1 : 0.3, 0.04);
            },
            light: (m) => ({ x: m.x + m.w / 2, y: m.y + 10, r: 60 + 130 * (m.lit || 0) }),
            draw(g, x, y, m) {
                const cx = x + m.w / 2;
                g.fillStyle = '#E9DDC8'; rrect(g, cx - 11, y + 12, 22, H, 8); g.fill();
                g.fillStyle = m.on ? '#5FE0B0' : '#3B8F86';
                g.beginPath(); g.ellipse(cx, y + 20, m.w / 2, 20, 0, Math.PI, 0); g.fill();
                g.fillStyle = m.on ? '#E8FFC8' : '#7FC8B8';
                g.beginPath(); g.arc(cx - 28, y + 13, 5, 0, TAU); g.arc(cx + 2, y + 8, 6, 0, TAU); g.arc(cx + 30, y + 13, 5, 0, TAU); g.fill();
            }
        },

        // ---- Firefly Forest: walk past and the fireflies wake up ----
        lamp: {
            update(m, w) {
                m.off = true;                                      // just for looking at
                if (!m.on && w.PL.some(p => !p.ko && Math.abs(p.x + p.w / 2 - m.x - m.w / 2) < 70)) {
                    m.on = true; Sound.play('gate'); FX.sparkle(m.x + m.w / 2, m.y + 20, '#E8FF8A');
                }
                m.lit = approach(m.lit || 0, m.on ? 1 : 0, 0.03);
            },
            light: (m) => ({ x: m.x + m.w / 2, y: m.y + 30, r: 40 + 250 * (m.lit || 0) }),
            draw(g, x, y, m, w) {
                const cx = x + m.w / 2;
                g.fillStyle = '#4A3020'; g.fillRect(cx - 4, y + 44, 8, GY - m.y - 44);
                if (m.on) glow(g, cx, y + 24, 60, 'rgba(230,255,130,0.6)');
                g.fillStyle = 'rgba(200,235,255,0.35)'; rrect(g, x, y, m.w, 48, 10); g.fill();
                g.strokeStyle = '#B8D8E8'; g.lineWidth = 2; g.stroke();
                g.fillStyle = '#8A6A3A'; rrect(g, x + 3, y - 7, m.w - 6, 9, 3); g.fill();
                for (let i = 0; i < 5; i++) {
                    const fx = cx + Math.sin(w.t * 0.04 * (m.on ? 1 : 0.2) + i * 2.3) * 11, fy = y + 26 + Math.cos(w.t * 0.05 * (m.on ? 1 : 0.2) + i * 1.7) * 14;
                    g.fillStyle = m.on ? '#F0FF9A' : '#7A8A5A'; g.beginPath(); g.arc(fx, fy, m.on ? 3.5 : 2.5, 0, TAU); g.fill();
                }
            }
        },

        // ---- Moonbeam Marsh: little moon islands ----
        moonrock: {
            update(m, w) { m.y = m.y0 + Math.sin(w.t * 0.03 + m.phase) * 5; },
            draw(g, x, y, m) {
                glow(g, x + m.w / 2, y + 14, m.w * 0.75, 'rgba(255,250,200,0.35)');
                g.fillStyle = '#B9B6D8'; g.beginPath(); g.ellipse(x + m.w / 2, y + 6, m.w / 2, 30, 0, 0, Math.PI); g.fill();
                g.fillStyle = '#EDEBFF'; rrect(g, x, y, m.w, 14, 7); g.fill();
                g.fillStyle = '#9A97C0'; g.beginPath(); g.ellipse(x + m.w * 0.3, y + 20, 8, 4, 0, 0, TAU); g.ellipse(x + m.w * 0.62, y + 24, 6, 3, 0, 0, TAU); g.fill();
            }
        },

        // ---- Owl Hollow: a line of sleepy owls gliding across ----
        // They appear at x0, glide right for "span", then fade and start again.
        owl: {
            update(m, w) {
                const d = (w.t * 2 + m.slot) % m.loop;
                m.warp = d < 2;
                m.x = m.x0 + d;
                m.y = m.y0 + Math.sin(d * 0.012) * 22;
                m.lit = clamp(Math.min(d / 40, (m.span - d) / 40), 0, 1);
                m.off = m.lit < 0.3;
            },
            draw(g, x, y, m, w) {
                if (m.lit <= 0) return;
                const cx = x + m.w / 2, flap = Math.sin(w.t * 0.08 + m.slot) * 6;
                g.globalAlpha = m.lit;
                g.fillStyle = '#6E5644';
                g.beginPath(); g.moveTo(cx, y + 4); g.quadraticCurveTo(x - 6, y - 4 + flap, x - 16, y + 18 + flap); g.quadraticCurveTo(x + 14, y + 26, cx, y + 26);
                g.quadraticCurveTo(x + m.w - 14, y + 26, x + m.w + 16, y + 18 + flap); g.quadraticCurveTo(x + m.w + 6, y - 4 + flap, cx, y + 4); g.fill();
                g.fillStyle = '#A88A6C'; rrect(g, x + 6, y, m.w - 12, 9, 5); g.fill();
                g.fillStyle = '#8C7058'; g.beginPath(); g.ellipse(cx, y + 20, 24, 21, 0, 0, TAU); g.fill();
                g.fillStyle = '#D9C2A0'; g.beginPath(); g.ellipse(cx, y + 29, 14, 11, 0, 0, TAU); g.fill();
                g.fillStyle = '#FFF6C8'; g.beginPath(); g.arc(cx - 9, y + 15, 8, 0, TAU); g.arc(cx + 9, y + 15, 8, 0, TAU); g.fill();
                eyes(g, cx, y + 16, 18, 3.5);
                g.fillStyle = '#FFA53D'; g.beginPath(); g.moveTo(cx - 4, y + 19); g.lineTo(cx + 4, y + 19); g.lineTo(cx, y + 26); g.fill();
                g.globalAlpha = 1;
            }
        },

        // ---- Glowworm Gully: one friendly worm = one piece of bridge ----
        // All the pieces share m.bridge = { tm, buttons }.
        worm: {
            update(m, w) {
                const b = m.bridge;
                if (m.i === 0) {
                    // the first worm keeps an eye on the buttons for everybody
                    const press = b.buttons.findIndex(bx => w.PL.some(p => !p.ko && p.state === 'play' && p.onGround && Math.abs(p.x + p.w / 2 - bx) < 64 && p.y + p.h > GY - 6));
                    const busy = w.PL.some(p => p.onMover && p.onMover.bridge === b && p.state === 'play' && !p.ko);
                    b.pressed = press;
                    if (press >= 0) {
                        if (b.tm <= 0) { Sound.play('box'); b.grow = 0; b.from = press; }
                        b.tm = 420;
                    } else if (b.tm > 0 && !busy) b.tm--;
                    if (b.tm > 0 && b.grow < b.n) { b.grow += 0.14; }
                }
                const order = b.from === 1 ? b.n - 1 - m.i : m.i;
                const was = m.off;
                m.off = !(b.tm > 0 && b.grow > order);
                if (was && !m.off && m.i % 2 === 0) Sound.play('pop');
                m.lit = approach(m.lit || 0, m.off ? 0 : b.tm < 90 ? 0.45 : 1, 0.08);
                m.y = m.y0;
            },
            light: (m) => ({ x: m.x + m.w / 2, y: m.y + 10, r: 90 * (m.lit || 0) }),
            draw(g, x, y, m, w) {
                // the first and last worm draw the glowing button on their side
                const k = m.i === 0 ? 0 : m.i === m.bridge.n - 1 ? 1 : -1;
                if (k >= 0) {
                    const sx = x + m.bridge.buttons[k] - m.x, down = m.bridge.pressed === k ? 8 : 0;
                    glow(g, sx, y - 12, 46, 'rgba(150,255,190,0.55)');
                    g.fillStyle = '#E9FBE8'; g.fillRect(sx - 9, y - 14 + down, 18, 16 - down);
                    g.fillStyle = m.bridge.tm > 0 ? '#C8FF6A' : '#42D696';
                    g.beginPath(); g.ellipse(sx, y - 12 + down, 28, 14, 0, Math.PI, 0); g.fill();
                    g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(sx - 11, y - 17 + down, 3, 0, TAU); g.arc(sx + 8, y - 19 + down, 4, 0, TAU); g.fill();
                }
                if (m.lit <= 0) return;
                const bob = Math.sin(w.t * 0.1 + m.i) * 1.5;
                g.globalAlpha = m.lit;
                glow(g, x + m.w / 2, y + 12, 50, 'rgba(180,255,120,0.4)');
                g.fillStyle = m.i % 2 ? '#B8F06A' : '#9AE05A';
                rrect(g, x - 3, y + bob * 0.3, m.w + 6, 24, 12); g.fill();
                g.fillStyle = 'rgba(255,255,255,0.4)'; rrect(g, x + 6, y + 3, m.w - 12, 5, 3); g.fill();
                if (m.i === m.bridge.n - 1) { eyes(g, x + m.w - 18, y + 11, 13, 3); smile(g, x + m.w - 18, y + 14, 4); }
                g.globalAlpha = 1;
            }
        },

        // ---- Starlight Path: step on a star and the next one appears ----
        // m.path = the whole list of stars, m.i = which one this is.
        starstep: {
            update(m, w) {
                const path = m.path;
                if (m.i === 0) {
                    // nobody here for a while? fold the path up again
                    const near = path.some(s => riders(s, w).length) || w.PL.some(p => !p.ko && p.x > m.x - 40 && p.x < path[path.length - 1].x + 120);
                    path.idle = near ? 0 : (path.idle || 0) + 1;
                    if (path.idle > 240) path.forEach((s, k) => { if (k) s.off = true; });
                }
                const next = path[m.i + 1];
                if (next && next.off && riders(m, w).length) {
                    next.off = false; next.lit = 0;
                    Sound.play('star');
                    FX.sparkle(next.x + next.w / 2, next.y + 10, '#FFE45C');
                }
                m.lit = approach(m.lit || 0, m.off ? 0 : 1, 0.08);
            },
            draw(g, x, y, m, w) {
                const cx = x + m.w / 2;
                if (m.lit <= 0) return;
                g.globalAlpha = m.lit;
                glow(g, cx, y + 14, 80, 'rgba(255,235,130,0.5)');
                g.save(); g.translate(cx, y + 17); g.scale(1.5, 0.62);
                drawStarShape(g, 0, 0, 36, -Math.PI / 2 + Math.sin(w.t * 0.03 + m.i) * 0.08, '#FFC93D');
                g.restore();
                g.fillStyle = '#FFE98A'; rrect(g, x, y, m.w, 13, 6); g.fill();
                g.fillStyle = '#FFFBE0'; rrect(g, x + 6, y + 2, m.w - 12, 4, 2); g.fill();
                eyes(g, cx, y + 18, 14, 2.5); smile(g, cx, y + 20, 4);
                g.globalAlpha = 1;
            }
        }
    };
})();
