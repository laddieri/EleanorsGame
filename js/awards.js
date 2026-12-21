// ============================================================
//  SILLY AWARDS: after a 2-player level, everybody wins a prize!
//
//  Each award looks at one thing we counted while you played:
//    count   what to look at (see newTally in coop.js)
//    from    you need at least this many to win it
//    normal  a normal amount: go way over it and you'll probably win
//    text    what it says ({n} becomes the number)
//  Want to invent an award? Add a line to the list!
// ============================================================
'use strict';

const AWARDS = [
    { id: 'vacuum',   emoji: '🌟', name: 'Star Vacuum',       count: 'stars',   from: 8,  normal: 30, text: 'Slurped up {n} stars!' },
    { id: 'taco',     emoji: '🌮', name: 'Taco Monster',      count: 'tacos',   from: 1,  normal: 1.5, text: 'Tacos eaten: {n}. Nom nom!' },
    { id: 'whisper',  emoji: '💗', name: 'Axolotl Whisperer', count: 'babies',  from: 1,  normal: 2,  text: 'Baby axolotls found: {n}!' },
    { id: 'boing',    emoji: '🦘', name: 'Boing Champion',    count: 'bops',    from: 2,  normal: 4,  text: 'Bounced on a head {n} times!' },
    { id: 'tramp',    emoji: '🎩', name: 'Human Trampoline',  count: 'bopped',  from: 2,  normal: 4,  text: 'Got bounced on {n} times. Ouch!' },
    { id: 'hero',     emoji: '🦸', name: 'Bubble Popper',     count: 'rescues', from: 1,  normal: 2,  text: 'Bubble rescues: {n}. My hero!' },
    { id: 'taxi',     emoji: '🫧', name: 'Bubble Passenger',  count: 'bubbles', from: 1,  normal: 2.5, text: 'Bubble rides: {n}. Tickets, please!' },
    { id: 'bonk',     emoji: '🤕', name: 'Bonk Collector',    count: 'ouches',  from: 2,  normal: 3,  text: 'Got bonked {n} times and kept going!' },
    { id: 'beans',    emoji: '🫘', name: 'Jumping Bean',      count: 'jumps',   from: 20, normal: 60, text: 'Pressed jump {n} times!' },
    { id: 'cucumber', emoji: '🥒', name: 'Cool Cucumber',     count: 'rests',   from: 12, normal: 22, text: 'Chilled out for {n} seconds.' },
    { id: 'sausage',  emoji: '🌭', name: 'Speedy Sausage',    count: 'ahead',   from: 15, normal: 40, text: 'Zoomed in front for {n} seconds!' }
];
// Nothing special happened? Then you win one of these!
const VIBES = [
    { id: 'noodle', emoji: '🍜', name: 'Golden Noodle',    text: 'For extremely good wiggling.' },
    { id: 'feet',   emoji: '🧦', name: 'Fanciest Feet',    text: 'Those feet! So fancy!' },
    { id: 'hair',   emoji: '💇', name: 'Best Hair',        text: 'Not one hair out of place.' },
    { id: 'snack',  emoji: '🥨', name: 'Snack Captain',    text: 'You have earned a snack.' },
    { id: 'potato', emoji: '🥔', name: 'Heroic Potato',    text: 'Brave. Round. Unstoppable.' },
    { id: 'duck',   emoji: '🦆', name: 'Honorary Duck',    text: 'Quack! You know what you did.' }
];

const Awards = {
    last: [],      // what was won last time, so the same prize doesn't keep coming back

    // Give both players a prize. Returns [{ emoji, name, text }, { emoji, name, text }].
    give(tallies) {
        const again = (id) => (this.last.includes(id) ? 0.35 : 1);
        const ideas = [];
        for (const a of AWARDS) tallies.forEach((mine, i) => {
            const n = Math.floor(mine[a.count]), other = Math.floor(tallies[1 - i][a.count]);
            // you only win if you did it more than your partner
            if (n >= a.from && n > other) ideas.push({ i, a, n, how: n / a.normal * (0.8 + Math.random() * 0.4) * again(a.id) });
        });
        ideas.sort((x, y) => y.how - x.how);
        const won = [];
        for (const w of ideas) if (!won[w.i]) won[w.i] = Object.assign({}, w.a, { text: w.a.text.replace('{n}', w.n) });
        for (const i of [0, 1]) if (!won[i]) {
            const left = VIBES.filter(v => won[1 - i] !== v && !this.last.includes(v.id));
            won[i] = left[Math.floor(Math.random() * left.length)];
        }
        this.last = won.map(w => w.id);
        return won;
    }
};
