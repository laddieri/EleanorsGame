// ============================================================
//  HATS: buy them in the shop at the Axolotl House and anyone in
//  the family can wear them — in every level!
//
//  Each hat is drawn with its bottom middle at (0, 0) and made
//  about 20 wide. It gets stretched to fit each character's head.
// ============================================================
'use strict';

const HATS = [
    { id: 'party', name: 'Party Hat', price: 30, draw(g) {
        g.fillStyle = '#FF4FA3'; g.beginPath(); g.moveTo(-8, 0); g.lineTo(0, -18); g.lineTo(8, 0); g.fill();
        px(g, '#FFD400', -5, -5, 3, 3); px(g, '#7FD4FF', 1, -4, 3, 3); px(g, '#FFFFFF', -2, -11, 3, 3);
        px(g, '#FFD400', -2, -21, 4, 4);
    } },
    { id: 'bow', name: 'Big Bow', price: 30, draw(g) {
        g.fillStyle = '#FF5FAE';
        g.beginPath(); g.moveTo(0, -5); g.lineTo(-11, -12); g.lineTo(-11, 2); g.moveTo(0, -5); g.lineTo(11, -12); g.lineTo(11, 2); g.fill();
        px(g, '#C2185B', -3, -8, 6, 6);
    } },
    { id: 'flower', name: 'Flower Crown', price: 40, draw(g) {
        px(g, '#3FAE4A', -11, -3, 22, 3);
        ['#FF5FAE', '#FFD400', '#B36BFF', '#FF9A2E'].forEach((c, i) => {
            g.fillStyle = c; g.beginPath(); g.arc(-9 + i * 6, -4, 3.6, 0, TAU); g.fill();
            px(g, '#FFFFFF', -10 + i * 6, -5, 2, 2);
        });
    } },
    { id: 'taco', name: 'Taco Hat', price: 60, draw(g) {
        g.save(); g.translate(-12, -18); g.scale(0.85, 0.75);
        px(g, '#2ECC40', 3, 2, 22, 6); px(g, '#E02020', 8, 1, 4, 5); px(g, '#8B4513', 5, 7, 18, 6); px(g, '#FF9500', 14, 1, 6, 4);
        px(g, '#F5C518', 0, 8, 28, 15); px(g, '#C8960A', 0, 21, 28, 2);
        g.restore();
    } },
    { id: 'pirate', name: 'Pirate Hat', price: 60, draw(g) {
        g.fillStyle = '#2A2238';
        g.beginPath(); g.moveTo(-15, 1); g.quadraticCurveTo(-12, -14, 0, -15); g.quadraticCurveTo(12, -14, 15, 1); g.quadraticCurveTo(0, -5, -15, 1); g.fill();
        g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(0, -9, 3.5, 0, TAU); g.fill();
        px(g, '#2A2238', -2, -10, 1.5, 1.5); px(g, '#2A2238', 0.8, -10, 1.5, 1.5);
    } },
    { id: 'propeller', name: 'Propeller Cap', price: 80, draw(g, t) {
        ['#FF4F4F', '#FFD400', '#3D8BFF'].forEach((c, i) => {
            g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 10, Math.PI + i * Math.PI / 3, Math.PI + (i + 1) * Math.PI / 3); g.fill();
        });
        px(g, '#555555', -1, -14, 2, 5);
        const w = 11 * Math.abs(Math.cos(t * 0.15)) + 2;
        px(g, '#3DDC84', -w, -16, w * 2, 3);
    } },
    { id: 'tophat', name: 'Fancy Top Hat', price: 80, draw(g) {
        px(g, '#22203A', -13, -3, 26, 3); px(g, '#22203A', -8, -18, 16, 16); px(g, '#E0457B', -8, -7, 16, 4);
    } },
    { id: 'wizard', name: 'Wizard Hat', price: 80, draw(g) {
        g.fillStyle = '#4B3BB8';
        g.beginPath(); g.ellipse(0, -1, 14, 3.5, 0, 0, TAU); g.fill();
        g.beginPath(); g.moveTo(-9, -1); g.lineTo(3, -25); g.lineTo(9, -1); g.fill();
        drawStarShape(g, 0, -8, 4, 0, '#FFD400'); drawStarShape(g, 3, -16, 2.5, 0, '#FFFFFF');
    } },
    { id: 'unicorn', name: 'Unicorn Horn', price: 100, draw(g) {
        px(g, '#FFFFFF', -9, -6, 5, 7); px(g, '#FFB6D9', -8, -4, 3, 5); px(g, '#FFFFFF', 4, -6, 5, 7); px(g, '#FFB6D9', 5, -4, 3, 5);
        g.fillStyle = '#FFD400'; g.beginPath(); g.moveTo(-3.5, 0); g.lineTo(0, -21); g.lineTo(3.5, 0); g.fill();
        px(g, '#FF5FAE', -3, -5, 6, 2); px(g, '#7FD4FF', -2, -10, 4, 2); px(g, '#B36BFF', -1.5, -14, 3, 2);
    } },
    { id: 'crown', name: 'Royal Crown', price: 120, draw(g) {
        g.fillStyle = '#FFD400';
        g.beginPath(); g.moveTo(-10, 0); g.lineTo(-11, -13); g.lineTo(-5, -7); g.lineTo(0, -16); g.lineTo(5, -7); g.lineTo(11, -13); g.lineTo(10, 0); g.fill();
        px(g, '#B86B00', -10, -2, 20, 2);
        px(g, '#E53935', -1.5, -7, 3, 3); px(g, '#3D8BFF', -7, -5, 3, 3); px(g, '#3DDC84', 4, -5, 3, 3);
    } }
];

// Where the top of each head is: [middle x, y, how wide] in drawing pixels
const HEADS = {
    eleanor: [16, 0, 19], william: [14, 0, 17], mom: [17, -1, 20], dad: [18, -1, 19],
    mila: [34, 5, 14], harry: [24, 3, 24], bee: [12, 3, 12], rickyfish: [23, 3, 20],
    greenfroggy: [30, 7, 26], gramparob: [19, 1, 20], grammab: [17, 0, 20], auntjenni: [16, 0, 19]
};

function drawHat(g, hatId, charId, t) {
    const hat = HATS.find(h => h.id === hatId), head = HEADS[charId];
    if (!hat || !head) return;
    g.save();
    g.translate(head[0], head[1]);
    g.scale(head[2] / 20, head[2] / 20);
    hat.draw(g, t);
    g.restore();
}
