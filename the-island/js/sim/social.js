// Feelings, memory, conversation, love, birth, injury, death and what is left to the living.
import { clamp, hash2 } from './rng.js';
import * as D from './data.js';
import { age, full, makePerson, inheritFrom, pickDrives, compat } from './people.js';

const LIM = { aff: [-100, 100], trust: [-100, 100], resp: [-100, 100], attr: [0, 100], jeal: [0, 100], res: [0, 100], fear: [0, 100], loy: [0, 100], debt: [-60, 60] };

const LINES = {
  chat: ['The wind has turned.', 'Did you sleep?', 'My hands are ruined.', 'I dreamt of bread.', 'You get used to the noise of it.', 'Is that smoke?', 'I saw turtles this morning.', 'We should have a proper table.'],
  joke: ['...and that was the captain\'s hat!', 'You laugh like a gull.', 'So the crab says to me...', 'I have eaten worse at my mother\'s.'],
  deep: ['I still hear the hull breaking.', 'Do you think anyone is looking?', 'I was nobody, before this.', 'Promise me you\'ll stay.', 'I am glad it was you beside me.'],
  argue: ['You never lift a thing!', 'That was mine.', 'Say that again.', 'You call that a fair share?', 'I am done listening to you.', 'Everyone is thinking it!'],
  flirt: ['You have sand in your hair.', 'Walk with me a while?', 'I kept you the ripe one.', 'I look for you, mornings.'],
  rejected: ['I don\'t feel that way.', 'Please, don\'t.', 'Not you. Not ever.'],
  reconcile: ['I was wrong. I\'m sorry.', 'Can we put this down?', 'Life\'s too short out here.'],
  beg: ['We have nothing left.', 'Could you spare a little?'], give: ['Take it. Eat.', 'Here. Don\'t mention it.'], refuse: ['I can\'t. I have my own.', 'Ask someone else.'],
  repay: ['I pay what I owe.', 'That makes us even.'], play: ['You\'re it!', 'Race you!', 'I\'m the captain!'], care: ['Come here, you.', 'Have you eaten?', 'Let me help you with that.'],
  campaign: ['We could do better than this.', 'Will you stand with me?', 'Who decided all this?'], threat: ['Careful, now.', 'I know where you sleep.'], spouse: ['There you are.', 'Sit with me.', 'Long day?'],
};

export const Social = {
  rel(a, b) { return a.rel[b.id] ||= { aff: 0, trust: 0, resp: 0, attr: 0, jeal: 0, res: 0, fear: 0, loy: 0, debt: 0, n: 0, t: this.day }; },
  feel(a, b, d) { if (a === b) return null; const r = this.rel(a, b); for (const k in d) { const L = LIM[k]; let v = d[k]; if (v > 0 && (k === 'aff' || k === 'trust' || k === 'resp') && r[k] > 0) v *= 1 - r[k] / 130; r[k] = clamp(r[k] + v, L[0], L[1]); } r.t = this.day; return r; },
  bond(a, b, d) { this.feel(a, b, d); this.feel(b, a, d); },
  remember(p, k, o, v, s) { p.mem.push({ t: this.t, k, o: o ? o.id : null, v, s }); if (p.mem.length > 26) { let w = 0, ws = 1e9; for (let i = 0; i < p.mem.length - 3; i++) { const m = p.mem[i], q = Math.abs(m.v) * 12 - (this.t - m.t) / D.DAY * .1; if (q < ws) { ws = q; w = i; } } p.mem.splice(w, 1); } },
  kin(a, b) { // 3 immediate, 2 close, 1 cousin, 0 none
    if (a.spouse === b.id) return 3; const K = this._kin ||= new Map(), k = a.id * 1e5 + b.id; let v = K.get(k); if (v === undefined) { if (K.size > 3e5) K.clear(); K.set(k, v = this.blood(a, b)); } return v; // blood never changes, so it is worked out once
  },
  blood(a, b) {
    const pa = [a.mother, a.father].filter(Boolean), pb = [b.mother, b.father].filter(Boolean);
    if (pa.includes(b.id) || pb.includes(a.id)) return 3; if (pa.some(i => pb.includes(i)) || a.sib?.includes(b.id)) return 3;
    const gp = ps => ps.flatMap(i => { const q = this.get(i); return q ? [q.mother, q.father].filter(Boolean) : []; }), ga = gp(pa), gb = gp(pb);
    const sib = (x, y) => { const X = this.get(x), Y = this.get(y); return X && Y && x !== y && (X.sib?.includes(y) || [X.mother, X.father].some(i => i && (i === Y.mother || i === Y.father))); };
    if (ga.includes(b.id) || gb.includes(a.id) || pa.some(i => sib(i, b.id)) || pb.some(i => sib(i, a.id))) return 2;
    return ga.some(i => gb.includes(i)) || pa.some(x => pb.some(y => sib(x, y))) ? 1 : 0;
  },
  canLove(a, b) { const x = age(this, a), y = age(this, b); return x >= 18 && y >= 18 && Math.abs(x - y) < Math.min(x, y) * .32 + 2 && !this.kin(a, b) && a.orient !== undefined && (a.orient === 'both' || a.orient === b.sex) && (b.orient === 'both' || b.orient === a.sex); },

  // people near each other fall into talk, on their own
  encounters() {
    const h = this.tod, grid = new Map(), key = (x, y) => (x >> 2) * 64 + (y >> 2), L = this.living;
    for (const p of L) { if (p.dead || p.act === 'sleep' || p.act === 'walk' && this.coarse || p.inside) continue; const k = key(p.x, p.y); let c = grid.get(k); if (!c) grid.set(k, c = []); c.push(p); }
    for (const p of L) {
      if (p.dead || p.act === 'sleep' || p.act === 'walk' || p.inside || p.talk || this.t - p.lastChat < 90 || age(this, p) < 4) continue;
      if (!this.rng.chance(.05 + p.tr.social * .12 + (p.needs.social < 40 ? .1 : 0))) continue;
      let best = null, bs = -1e9; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) for (const q of grid.get(key(p.x + i * 4, p.y + j * 4)) || []) { if (q === p || q.talk || q.sett !== p.sett && !this.rng.chance(.5)) continue; const d = Math.hypot(q.x - p.x, q.y - p.y); if (d > 2.6 || age(this, q) < 4) continue; const r = p.rel[q.id], s = (r ? Math.abs(r.aff) * .02 : .3) - d * .2 + this.rng.next() * 1.3; if (s > bs) { bs = s; best = q; } }
      if (best) this.interact(p, best, null, true);
    }
  },

  interact(a, b, kind = null, light = false) {
    const rng = this.rng, S = this.S(a), c = compat(a, b), r = this.rel(a, b), q = this.rel(b, a), ya = age(this, a), yb = age(this, b), T1 = a.tr, T2 = b.tr;
    a.lastChat = b.lastChat = this.t; r.n++; q.n++; a.needs.social = Math.min(100, a.needs.social + 16); b.needs.social = Math.min(100, b.needs.social + 12);
    const strain = Math.max(0, 50 - Math.min(a.needs.hunger, a.needs.energy)) / 50 + S.tension * .5 + (a.ill ? .2 : 0);
    if (!kind) {
      const o = { chat: 2.2, joke: T1.social * .7 + c * .5, deep: r.aff > 25 ? .7 + T1.kind * .5 : 0, gossip: .6 - T1.kind * .2 + (r.trust > 10 ? .4 : 0), argue: Math.max(0, .10 + T1.hot * .55 + strain * .55 - c * .6 - r.aff * .012 + r.res * .016), flirt: this.canLove(a, b) && !(a.spouse && T1.loyal > .35) ? T1.romantic * (.5 + r.attr * .02) * (r.res > 40 ? 0 : 1) : 0, teach: ya > 16 && yb > 8 ? .15 : 0, belief: .35 + Math.abs(a.bel.faith) * .2, help: T1.kind * .35 + (yb > 65 || yb < 12 || b.inj ? .5 : 0), threat: T1.hot > .6 && T1.kind < .4 && r.res > 30 ? .5 : 0, reconcile: r.res > 20 ? T1.kind * .6 : 0 };
      if (ya < 15 || yb < 15) { o.flirt = 0; o.argue *= .5; o.play = ya < 14 && yb < 14 ? 2 : 0; o.threat = 0; }
      let sum = 0; for (const k in o) { o[k] = Math.max(0, o[k]); sum += o[k]; } let x = rng.next() * sum; for (const k in o) { x -= o[k]; if (x <= 0) { kind = k; break; } } kind ||= 'chat';
    }
    const line = k => LINES[k] ? rng.pick(LINES[k]) : null, stop = m => { a.talk = { w: b.id, until: this.t + m, k: kind }; b.talk = { w: a.id, until: this.t + m, k: kind }; const d = b.x > a.x ? 1 : -1; a.dir = a.face = d; b.dir = b.face = -d; };
    const good = rng.next() < .62 + c * .35 - strain * .15;
    switch (kind) {
      case 'chat': { const v = good ? 2.4 : -1; this.feel(a, b, { aff: v + c * 1.6, trust: .7 }); this.feel(b, a, { aff: v + c * 1.6, trust: .7 }); if (rng.chance(.35)) this.say(a, line('chat'), null, 3, b); else this.say(a, null, 'dots'); break; }
      case 'joke': this.bond(a, b, { aff: good ? 4.5 : -1.5 }); this.say(a, line('joke'), null, 6, b); if (good) this.say(b, null, 'laugh'); break;
      case 'deep': this.bond(a, b, { aff: 5, trust: 6, loy: 3 }); if (!light) stop(40); this.say(a, line('deep'), 'warm', 14, b); break;
      case 'play': this.bond(a, b, { aff: 4 + c * 3, trust: 2, loy: 1 }); this.say(a, line('play'), null, 7, b); break;
      case 'care': this.bond(a, b, { aff: 4, trust: 3, loy: 3 }); b.needs.comfort = Math.min(100, b.needs.comfort + 12); b.needs.safety = Math.min(100, b.needs.safety + 8); if (b.inj) b.inj.sev -= 2; stop(40); this.say(a, line('care'), 'warm', 12, b); break;
      case 'spouse': { const ok = rng.next() < .78 + c * .25 - strain * .3; if (ok) { this.bond(a, b, { aff: 4, trust: 3, loy: 2, attr: 2 }); stop(45); this.say(a, line('spouse'), 'heart', 12, b); } else { this.bond(a, b, { aff: -6, res: 5 }); this.say(a, line('argue'), 'anger', 22, b); stop(30); } break; }
      case 'help': this.feel(b, a, { aff: 5, trust: 6, resp: 3 }); this.feel(a, b, { aff: 2 }); a.rep += .3; this.say(b, 'Thank you.', 'warm', 8, a); if (rng.chance(.12)) this.remember(b, 'helped', a, 3, `${a.name} helped me when nobody asked them to.`); break;
      case 'teach': { const k = D.SKILLS.reduce((m, k) => a.sk[k] - b.sk[k] > a.sk[m] - b.sk[m] ? k : m, 'forage'); if (a.sk[k] - b.sk[k] > .15) { b.sk[k] += .02 + a.sk.teach * .02; this.feel(b, a, { resp: 5, aff: 2 }); } this.say(a, 'Like this. Watch.', null, 5, b); break; }
      case 'gossip': {
        let x = null, m = 20; for (const id in a.rel) { const w = Math.abs(a.rel[id].aff - a.rel[id].res * .6) * rng.range(.4, 1); if (w > m && +id !== b.id) { const t = this.get(+id); if (t && !t.dead) { m = w; x = t; } } }
        if (!x) { this.bond(a, b, { aff: 1 }); break; } const op = a.rel[x.id], v = clamp((op.aff - op.res * .6) * .07, -6, 6) * (q.trust > 0 ? 1 : .3), rb = b.rel[x.id];
        if (rb && rb.aff * v < 0 && Math.abs(rb.aff) > 40) { this.bond(a, b, { aff: -4, trust: -4 }); this.say(b, `Don't speak of ${x.name} like that.`, 'anger', 14, a); } else { this.feel(b, x, { aff: v, resp: v * .5 }); this.bond(a, b, { aff: 2.5, trust: 2 }); x.rep += v * .04; this.say(a, v < 0 ? rng.pick([`I don't trust ${x.name}.`, `Watch ${x.name}. That's all I'll say.`, `${x.name} takes more than they bring.`]) : rng.pick([`${x.name} is a good sort.`, `We'd be lost without ${x.name}.`]), 'whisper', 9, b); } break; }
      case 'belief': { const ax = D.AXES.reduce((m, k) => Math.abs(a.bel[k]) > Math.abs(a.bel[m]) ? k : m, 'faith'), d = a.bel[ax] - b.bel[ax], sg = Math.sign(a.bel[ax]); const L = { faith: [['The island hears us.', 'That was a sign.'], ['There is no sign. There is only weather.', 'Show me proof.']], share: [['What one has, all should have.'], ['I worked for it. It is mine.']], order: [['We need rules, and someone to keep them.'], ['Nobody made them king.']], home: [['This is home now.', 'I don\'t look at the horizon any more.'], ['There will be a ship. There must be.', 'I won\'t be buried here.']] }[ax][sg > 0 ? 0 : 1]; this.say(a, rng.pick(L), null, 8, b);
        if (Math.abs(d) < .9 || q.aff > 30) { b.bel[ax] = clamp(b.bel[ax] + d * .07 * (1.1 - T2.stubborn) * (q.aff > 0 ? 1.4 : .5), -1, 1); this.bond(a, b, { aff: 2.5 }); } else { this.bond(a, b, { aff: -5, res: 2 }); this.say(b, rng.pick(['Nonsense.', 'You\'re wrong.', 'Speak for yourself.']), 'anger', 9, a); } break; }
      case 'argue': {
        const hot = (T1.hot + T2.hot) / 2; this.bond(a, b, { aff: -9 - hot * 6, trust: -5, res: 8 + hot * 7 }); stop(35); S.stats.quarrels++; this.say(a, this.foodOf(S) < S.pop && rng.chance(.5) ? rng.pick(['You took a double share!', 'There are children going hungry!']) : line('argue'), 'anger', 26, b); this.say(b, line('argue'), 'anger');
        if (ya > 15 && yb > 15 && rng.chance(Math.max(0, hot - .5) * .4 * (this.kin(a, b) > 1 ? .3 : 1) * (r.res + q.res > 70 ? 1.6 : .7))) this.brawl(a, b); else if (rng.chance(.25)) { this.remember(a, 'argued', b, -2, `${b.name} and I had words.`); this.remember(b, 'argued', a, -2, `${a.name} and I had words.`); } break; }
      case 'threat': this.feel(b, a, { fear: 14, aff: -10, res: 8 }); b.needs.safety -= 15; this.say(a, line('threat'), 'anger', 20, b); this.remember(b, 'threatened', a, -4, `${a.name} threatened me.`); break;
      case 'reconcile': {
        const yes = rng.next() < .3 + T2.kind * .5 - T2.stubborn * .25 + q.aff * .003 + 0.15; stop(40); this.say(a, line('reconcile'), 'dove', 18, b);
        if (yes) { const big = r.res + q.res > 90; r.res *= .3; q.res *= .3; this.bond(a, b, { aff: 10, trust: 5 }); this.say(b, rng.pick(['Let\'s forget it.', 'I missed you too.', 'Done, then.']), 'dove', 8); this.remember(a, 'peace', b, 3, `${b.name} and I made our peace.`); this.remember(b, 'peace', a, 3, `${a.name} came to me and apologised.`); if (big) this.log('peace', `${full(a)} and ${full(b)} end a long quarrel.`, [a.id, b.id], a.x, a.y, 2, S.id); }
        else { this.feel(a, b, { aff: -4, res: 5 }); this.say(b, 'No. Not yet.', 'anger', 10); } break; }
      case 'flirt': case 'court': {
        if (!this.canLove(a, b)) { this.bond(a, b, { aff: 2 }); break; }
        const chem = .5 + c * .5 + (hash2(a.id * 7, b.id * 7) + hash2(b.id * 7, a.id * 7) - 1) * .4 - (b.spouse && b.spouse !== a.id ? .35 + T2.loyal * .4 : 0) + (q.aff > 20 ? .15 : 0) - q.res * .01 + clamp(a.rep, -20, 20) * .006;
        this.feel(a, b, { attr: 4 + T1.romantic * 6 });
        if (rng.next() < chem) {
          this.feel(b, a, { attr: 5 + T2.romantic * 7, aff: 4, trust: 2 }); this.feel(a, b, { aff: 5, trust: 2 }); if (kind === 'court') stop(45); this.say(a, line('flirt'), 'heart', 16, b); if (q.attr > 30) this.say(b, null, 'heart');
          if (!a.love && r.attr > 30) a.love = b.id; if (!b.love && q.attr > 30) b.love = a.id;
          if (r.attr > 52 && q.attr > 52 && r.aff > 22 && q.aff > 22 && a.love === b.id && b.love === a.id) this.romance(a, b);
        } else { this.feel(b, a, { aff: -2, attr: -5 }); this.say(b, line('rejected'), 'broken', 18, a); this.feel(a, b, { res: 2 + T1.hot * 6, attr: -6 }); a.rej = (a.rej || 0) + 1; if (r.attr > 35) { this.remember(a, 'rejected', b, -4, `${b.name} turned me away.`); if (r.attr < 50 || rng.chance(.3)) { r.attr *= .4; if (a.love === b.id) a.love = null; } } } break; }
      case 'beg': {
        const h = b.home && this.b(b.home), will = T2.kind * .6 + q.aff * .006 - T2.greedy * .3 + .15 + (this.kin(a, b) ? .5 : 0); this.say(a, line('beg'), null, 10, b);
        if (h && h.food >= 4 && rng.next() < will) { h.food -= 3; a.needs.hunger = Math.min(100, a.needs.hunger + 55); const loan = rng.chance(T2.greedy); this.feel(a, b, { aff: 11, trust: 9, resp: 5, debt: loan ? -3 : -1 }); this.feel(b, a, { debt: loan ? 3 : 1 }); this.remember(a, 'fed', b, 5, `${b.name} fed me when the stores were empty.`); this.say(b, line('give'), 'warm', 14, a); b.rep += 1.5; this.deed(b, 'fed the hungry'); }
        else { this.feel(a, b, { aff: -7, res: 11 }); this.remember(a, 'refused', b, -4, `${b.name} had food, and would not share it.`); this.say(b, line('refuse'), 'anger', 14, a); } break; }
      case 'repay': { const d = Math.min(-r.debt, a.wealth); if (d > 0) { a.wealth -= d; b.wealth += d; r.debt += d; q.debt -= d; this.feel(b, a, { trust: 9, resp: 6, aff: 4 }); this.say(a, line('repay'), 'coin', 9, b); } break; }
      case 'campaign': { const v = (T1.ambitious + a.sk.lead) * 4 + c * 5; this.feel(b, a, { resp: v, loy: v * .4 }); const L = S.leader && this.get(S.leader); if (L && L !== b) { b.sup = clamp(b.sup - Math.max(0, v) * .5 * (b.rel[L.id]?.loy > 40 ? .2 : 1), 0, 100); this.feel(L, a, { res: 2 }); } this.say(a, line('campaign'), 'whisper', 15, b); break; }
    }
    if (r.aff > 45 && !r.fr) { r.fr = 1; if (q.aff > 35 && !this.kin(a, b)) { this.remember(a, 'friend', b, 3, `${b.name} became a true friend.`); } }
    if (r.aff < -60 && !r.foe && ya > 14) { r.foe = 1; this.remember(a, 'enemy', b, -5, `I cannot stand ${b.name} any longer.`); if (q.aff < -45) this.log('feud', `Bad blood between ${full(a)} and ${full(b)} hardens into hatred.`, [a.id, b.id], a.x, a.y, 2, S.id); }
  },

  brawl(a, b) {
    const rng = this.rng, S = this.S(a), pa = a.tr.brave + a.look.build * .15 + rng.next(), pb = b.tr.brave + b.look.build * .15 + rng.next(), [w, l] = pa > pb ? [a, b] : [b, a]; S.stats.fights++;
    this.say(a, null, 'fight', 60, b); this.puff('dust', (a.x + b.x) / 2, a.y); this.feel(l, w, { aff: -15, fear: 15, res: 20 }); this.feel(w, l, { aff: -8, resp: -5 }); w.rep -= 2; l.rep -= 1;
    this.remember(l, 'beaten', w, -7, `${w.name} beat me in front of everyone.`); this.hurt(l, rng.pick(['a broken nose', 'cracked ribs', 'a split brow', 'a broken arm']), rng.range(10, 42), `killed in a fight with ${full(w)}`, w);
    this.log('fight', `${full(a)} and ${full(b)} come to blows. ${l.name} gets the worst of it.`, [a.id, b.id], a.x, a.y, 3, S.id); if (!l.dead && rng.chance(S.laws.exile ? .6 : .3)) this.accuse(S, w, 'violence', l);
  },

  romance(a, b) {
    const S = this.S(a), others = [[a, a.spouse], [b, b.spouse]].filter(x => x[1]);
    if (others.length) { // an affair
      if (this.rel(a, b).affair) { if (this.rng.chance(.25)) for (const [x, sid] of others) { const sp = this.get(sid), o = x === a ? b : a; if (!sp || sp.dead) continue; this.feel(sp, x, { aff: -45, trust: -70, res: 45 }); this.feel(sp, o, { aff: -60, res: 60, jeal: 50 }); this.remember(sp, 'betrayed', x, -9, `${x.name} betrayed me with ${o.name}.`); this.log('affair', `${full(sp)} learns that ${x.name} has been meeting ${full(o)} in secret.`, [sp.id, x.id, o.id], x.x, x.y, 4, S.id); this.say(sp, 'How long?', 'broken', 70, x); x.rep -= 6; this.rel(a, b).affair = 0; if (this.rng.chance(.55)) this.divorce(sp, x); } } else { this.rel(a, b).affair = 1; this.rel(b, a).affair = 1; } return;
    }
    if (a.engaged) return; a.engaged = b.id; b.engaged = a.id; this.say(a, 'Marry me.', 'heart', 55, b); this.say(b, 'Yes. Yes.', 'heart');
    this.log('engaged', `${full(a)} and ${full(b)} are to be married.`, [a.id, b.id], a.x, a.y, 2, S.id); this.remember(a, 'engaged', b, 7, `${b.name} said yes.`); this.remember(b, 'engaged', a, 7, `${a.name} asked me to marry them.`);
    for (const p of this.members(S)) if (p !== a && p !== b && (p.love === a.id || p.love === b.id)) { const x = p.love === a.id ? a : b, o = x === a ? b : a; this.feel(p, o, { jeal: 45, res: 25, aff: -22 }); this.feel(p, x, { res: 12 }); this.remember(p, 'lost love', x, -7, `${x.name} chose ${o.name} over me.`); this.say(p, null, 'broken', 20, x); p.love = null; }
    this.agenda(S, { type: 'wedding', label: `At the wedding of ${a.name} and ${b.name}`, data: [a.id, b.id], len: 130 });
  },
  marry(a, b) {
    if (a.dead || b.dead || a.spouse || b.spouse) return; const S = this.S(a); a.spouse = b.id; b.spouse = a.id; a.engaged = b.engaged = null; a.love = b.id; b.love = a.id;
    const [x, y] = this.families[a.fam]?.rep >= (this.families[b.fam]?.rep || 0) ? [a, b] : [b, a]; if (this.rng.chance(.8)) { y.fam = x.fam; }
    this.bond(a, b, { aff: 20, trust: 20, loy: 40 }); this.remember(a, 'wed', b, 9, `The day I married ${b.name}.`); this.remember(b, 'wed', a, 9, `The day I married ${a.name}.`);
    const ins = (p, o) => { for (const id of [p.mother, p.father, ...p.kids]) { const k = id && this.get(id); if (k && !k.dead) this.bond(k, o, { aff: 12, loy: 10 }); } }; ins(a, b); ins(b, a);
    const ha = a.home && this.b(a.home), hb = b.home && this.b(b.home), h = [ha, hb].filter(Boolean).sort((p, q) => this.roomIn(q) - this.roomIn(p))[0]; if (h) { for (const p of [a, b]) this.moveIn(p, h); for (const p of [a, b]) for (const k of p.kids) { const c = this.get(k); if (c && !c.dead && age(this, c) < 16) this.moveIn(c, h); } } S.newlyweds = true;
    this.s.flags.weddings = (this.s.flags.weddings || 0) + 1; this.log('wedding', `${full(a)} and ${full(b)} marry${S.has.temple ? ' in the temple' : S.has.hall ? ' in the hall' : this.s.flags.weddings === 1 ? ', the first wedding on the island' : ''}.`, [a.id, b.id], a.x, a.y, 3, S.id);
  },
  divorce(a, b) { if (a.spouse !== b.id) return; a.spouse = b.spouse = null; a.exes.push(b.id); b.exes.push(a.id); if (a.love === b.id) a.love = null; if (b.love === a.id) b.love = null; this.bond(a, b, { aff: -15, attr: -60, loy: -60, res: 15 }); const out = this.rng.chance(.5) ? a : b; this.moveOut(out); this.log('divorce', `${full(a)} and ${full(b)} part.`, [a.id, b.id], a.x, a.y, 3, a.sett); for (const k of a.kids) if (b.kids.includes(k)) { const c = this.get(k); if (c && !c.dead) this.remember(c, 'parted', out, -5, 'My parents stopped living under one roof.'); } },

  // --- once a day, for everybody -------------------------------------------------
  dailyPeople() {
    const rng = this.rng, room = clamp(1.16 - this.living.length / this.capacity(), 0, 1), q4 = this._fast ? 4 : 1; // whole-day stepping settles feelings every fourth day, by four days at once
    for (const p of this.living.slice()) {
      if (p.dead) continue; const a = age(this, p), n = p.needs, S = this.S(p), h = p.home && this.b(p.home);
      const cf = h ? [22, 42, 62, 76, 86, 92, 98][D.BUILD[h.type].q] || 45 : 22, sf = clamp(55 + (S.has.tower ? 10 : 0) + (S.has.wall ? 15 : 0) + (this.foodOf(S) > S.pop * 4 ? 12 : -8) - S.tension * 25, 5, 100), st = clamp(45 + p.rep * .6 + Math.min(25, p.wealth * .4) + (S.leader === p.id ? 25 : 0), 0, 100);
      n.comfort += (cf - n.comfort) * .2; n.safety += (sf - n.safety) * .15; n.status += (st - n.status) * .1; n.purpose += ((p.job !== 'none' ? 58 : 38) + p.tr.diligent * 12 - n.purpose) * .08; for (const k in n) n[k] = clamp(n[k], 0, 100);
      p.rep = clamp(p.rep * .992, -60, 100); if (p.stuckFood > 3) n.comfort = Math.max(0, n.comfort - 10);
      // old feelings settle
      if (q4 === 1 || (p.id + this.day) % 4 === 0) for (const id in p.rel) { const r = p.rel[id]; if (q4 > 1) { r.res *= (.985 - p.tr.kind * .01) ** 3; r.resp *= .982; r.fear *= .913; r.jeal *= .913; } r.res *= .985 - (p.tr.kind * .01); r.resp *= .994; r.fear *= .97; r.jeal *= .97; const idle = this.day - r.t; if (idle > 20 && !r.fr && !r.foe && Math.abs(r.aff) < 14 && r.debt === 0 && r.attr < 20 && r.loy < 10) delete p.rel[id]; else if (idle > 8) { r.aff *= q4 > 1 ? .98 : .995; r.attr *= q4 > 1 ? .941 : .985; } }
      if (p.hp < 100 && !p.ill && n.hunger > 30) p.hp = Math.min(100, p.hp + 3.5); if (p.inj) { p.inj.sev -= 1.6; if (p.inj.sev <= 0) { if (/leg|knee|foot/.test(p.inj.k) && rng.chance(.3)) p.limp = 1; p.inj = null; } }
      // clothes wear out and are replaced from the common cloth
      const era = S.era; if (p.outfit < era && S.stock.cloth >= 1 && rng.chance(.12)) { S.stock.cloth -= 1; p.outfit = Math.min(3, p.outfit + 1); }
      // coming of age
      if (!p.grown && a >= 18) { p.grown = 1; if (p.gen > 0 || p.mother) { pickDrives(this, p); if (this.day > 2) { this.log('grown', `${full(p)} comes of age.`, [p.id], p.x, p.y, 1, S.id); this.remember(p, 'grown', null, 3, 'They started treating me as grown.'); } } }
      // love
      if (a >= 18 && !p.spouse && !p.engaged && !p.love && rng.chance(.3)) { let best = null, bs = 20; for (const id in p.rel) { const r = p.rel[id], q = this.get(+id); if (!q || q.dead || q.spouse || q.sett !== p.sett || !this.canLove(p, q)) continue; const s = r.attr + r.aff * .4 + compat(p, q) * 14 + hash2(p.id * 7, +id * 7) * 14; if (s > bs) { bs = s; best = q; } } if (best) { p.love = best.id; this.feel(p, best, { attr: 12 }); } }
      if (p.love) { const q = this.get(p.love); if (!q || q.dead || (q.spouse && q.spouse !== p.id && !(p.tr.honest < .3))) p.love = p.spouse || null; else if (q.love && q.love !== p.id && rng.chance(.2)) { const o = this.get(q.love); if (o && !o.dead) this.feel(p, o, { jeal: 8, res: 4 * (1 + p.tr.hot) }); } }
      if (p.spouse && p.sex !== undefined) { const r = this.rel(p, this.get(p.spouse)); if (r.aff < -25 && r.res > 35 && rng.chance(.08)) { this.divorce(p, this.get(p.spouse)); continue; } }
      // children
      const mate = p.sex === 'f' && a >= 18 && a < 44 && p.spouse ? this.get(p.spouse) : null;
      if (mate && mate.sex === 'm' && !p.preg && !mate.dead) { const young = p.kids.reduce((m, k) => Math.min(m, age(this, this.get(k))), 99), few = p.kids.filter(k => !this.get(k).dead).length; if (young > 1.4 && rng.chance((a < 34 ? .055 : .022) * (few > 4 ? .15 : few > 2 ? .6 : 1) * (this.foodOf(S) > S.pop * 2 ? 1 : .35) * (h ? 1 : .4) * room)) { p.preg = { f: mate.id, due: this.day + 27 }; this.remember(p, 'expecting', mate, 5, 'I am going to have a child.'); this.say(p, null, 'heart', 14, mate); } }
      if (p.preg && this.day >= p.preg.due) this.birth(p);
      // the odds of dying
      const hz = (.0025 + .24 * Math.exp((a - 80) / 7)) * (p.hp < 50 ? 2.5 : 1) * (S.has.infirmary ? .8 : 1) * (S.has.fountain ? .9 : 1) / D.YEAR; if (!p.dead && a > 45 && rng.chance(hz)) this.die(p, a > 62 ? 'of old age' : 'of a failing heart'); else if (!p.dead && a <= 45 && rng.chance(.002 / D.YEAR)) this.die(p, rng.pick(['after a fall', 'by drowning', 'of a sudden fever']));
      // debts unpaid turn sour
      if (q4 === 1 || (p.id + this.day) % 4 === 0) for (const id in p.rel) { const r = p.rel[id]; if (r.debt > 2.5 && rng.chance(.02 * q4)) { const q = this.get(+id); if (q && !q.dead) { this.feel(p, q, { res: 12, trust: -12, aff: -6 }); if (!r.dun) { r.dun = 1; this.remember(p, 'debt', q, -4, `${q.name} owes me and says nothing of it.`); } } } }
    }
  },

  birth(m) {
    const rng = this.rng, S = this.S(m), f = this.get(m.preg.f), h = this.goHome(m) || m; m.preg = null; if (!f) return;
    const c = makePerson(this, { fam: m.fam, born: this.t / D.DAY, mother: m.id, father: f.id, sett: m.sett, gen: Math.max(m.gen, f.gen) + 1, x: h.x, y: h.y }); inheritFrom(this, c, m, f); this.addPerson(c); m.kids.push(c.id); f.kids.push(c.id); c.hp = 90; c.babe = m.id; if (m.home) this.moveIn(c, this.b(m.home));
    for (const q of [m, f]) if (!q.dead) { this.bond(c, q, { aff: 55, trust: 60, loy: 60 }); this.remember(q, 'child', c, 9, `${c.name} was born.`); } this.bond(m, f, { aff: 8, loy: 8 });
    for (const k of m.kids) { const s = this.get(k); if (s !== c && !s.dead) this.bond(c, s, { aff: 25, loy: 35 }); } this.s.births++;
    this.log('birth', this.s.births === 1 ? `${c.name} ${c.fam} is born: the first child of the island. Mother: ${m.name}.` : `${c.name} is born to ${m.name} and ${full(f)}.`, [c.id, m.id, f.id], m.x, m.y, this.s.births === 1 ? 5 : 2, S.id); this.say(m, null, 'heart', 30);
    if (rng.chance(S.has.infirmary ? .004 : .013)) this.die(m, 'in childbirth');
  },

  hurt(p, k, sev, deathBy, by = null) { p.hp -= sev * .9; p.inj = { k, sev: Math.max(sev, p.inj?.sev || 0), since: this.day }; p.needs.safety = Math.max(0, p.needs.safety - 20); this.say(p, null, 'hurt', 25); if (p.hp <= 0) this.die(p, deathBy, by); },
  sicken(p, k, sev, from = null) { if (p.ill || p.dead || p.immune?.[k] > this.day) return; p.ill = { k, sev, t: this.day }; if (!this.coarse) this.say(p, null, 'sick', 12); if (from && p.rel[from.id] && this.rng.chance(.2)) this.feel(p, from, { res: 5 }); },
  cure(p) { (p.immune ||= {})[p.ill.k] = this.day + 90; if (p.ill.sev0 > 60) this.remember(p, 'recovered', null, 3, `I came through ${p.ill.k}.`); p.ill = null; },

  die(p, how, by = null) {
    if (p.dead) return; const S = this.S(p), rng = this.rng; for (const s of this.setts) s._m = null; p.dead = true; delete p.px; delete p.py; p.died = this.t / D.DAY; p.cause = how; p.hp = 0; this._died = true; this.s.deaths++; if (p.boat) this.s.flags.boatLost = (this.s.flags.boatLost || 0) + 1; if (/fever|cough|flux|sick|pox/.test(how)) this.s.flags.sickDead = (this.s.flags.sickDead || 0) + 1; p.talk = null; S.stats.deaths++; p.plan = null; p.act = 'dead'; p.ageAt = Math.floor(age(this, p));
    this.puff('soul', p.x, p.y); const a = p.ageAt, sp = p.spouse && this.get(p.spouse);
    this.log('death', `${full(p)} dies ${how}, aged ${a < 1 ? 'less than one' : a}.`, [p.id, by?.id], p.x, p.y, S.leader === p.id || this.s.deaths === 1 ? 5 : 3, S.id);
    const kids = p.kids.map(i => this.get(i)).filter(q => !q.dead), par = [p.mother, p.father].map(i => i && this.get(i)).filter(q => q && !q.dead);
    for (const q of this.living) { if (q.dead || q === p) continue; const r = q.rel[p.id]; if (!r) { continue; } const near = this.kin(q, p); if (near === 3 || r.aff > 45) { this.remember(q, 'loss', p, -8, `${p.name} died ${how}.`); q.needs.purpose = Math.max(0, q.needs.purpose - 15); q.needs.comfort = Math.max(0, q.needs.comfort - 15); if (near === 3) this.say(q, null, 'tear', 20); q.grief = this.day + (near === 3 ? 12 : 5); if (by && by !== q) { this.feel(q, by, { aff: -80, res: 90, trust: -60 }); this.remember(q, 'killer', by, -10, `${by.name} killed ${p.name}.`); } } if (q.love === p.id) q.love = null; if (q.engaged === p.id) q.engaged = null; }
    if (sp) { sp.spouse = null; sp.exes.push(p.id); sp.widow = 1; }
    // inheritance: goods, house, name, and the feelings of the dead
    const first = S.laws.firstborn && kids.filter(k => age(this, k) >= 14).sort((x, y) => x.born - y.born)[0], heirs = first ? [first] : S.laws.equalshare && kids.length ? kids : sp && !sp.dead ? [sp, ...kids.filter(k => age(this, k) >= 14)] : kids.length ? kids : par.length ? par : this.living.filter(q => !q.dead && q !== p && p.rel[q.id]?.aff > 40).sort((x, y) => p.rel[y.id].aff - p.rel[x.id].aff).slice(0, 1);
    const will = { wealth: Math.round(p.wealth), items: p.items.map(i => i.n), to: heirs.map(h => h.id) };
    if (heirs.length) { for (const h of heirs) h.wealth += p.wealth / heirs.length; p.items.forEach((it, i) => { const h = heirs[i % heirs.length]; if (h.items.length < 8) h.items.push({ n: it.n, from: p.id, age: it.age + 1 }); }); if (p.items.length || p.wealth > 8) for (const h of heirs.slice(0, 3)) this.remember(h, 'inherited', p, 4, `${p.name} left me ${p.items.length ? p.items[0].n : 'what they had saved'}.`); const H = p.home && this.b(p.home); if (H && H.owner === p.id) H.owner = heirs[0].id; }
    p.will = will; for (const k of kids) { k.rep += p.rep * .3; for (const id in p.rel) { const o = this.get(+id), r = p.rel[id]; if (!o || o.dead || o === k) continue; if (r.aff > 45 || r.aff < -40 || r.res > 50) { this.feel(k, o, { aff: r.aff * .35, res: r.res * .4, trust: r.trust * .2 }); if (r.res > 55 && age(this, k) > 8) this.remember(k, 'grudge', o, -5, `${p.name} never forgave ${o.name}. Neither will I.`); } if (r.debt && k === kids[0]) { this.feel(k, o, { debt: r.debt }); const ro = o.rel[p.id]; if (ro) this.feel(o, k, { debt: ro.debt }); } } for (const o of this.living) { const r = o.rel[p.id]; if (r && !o.dead && Math.abs(r.aff) > 45 && o !== k) this.feel(o, k, { aff: r.aff * .25 }); } }
    this.moveOut(p); const F = this.families[p.fam]; if (F) { F.rep = clamp(F.rep * .8 + p.rep * .2, -50, 80); if (!this.living.some(q => !q.dead && q.fam === p.fam)) this.log('line', `With ${p.name}, the ${p.fam} name ends on the island.`, [p.id], p.x, p.y, 2, S.id); }
    for (const k of kids) if (age(this, k) < 16 && !this.living.some(q => !q.dead && (q.id === k.mother || q.id === k.father))) this.adopt(k);
    // trim what the dead no longer need, keep who mattered
    const top = Object.entries(p.rel).sort((x, y) => Math.abs(y[1].aff) + y[1].attr - Math.abs(x[1].aff) - x[1].attr).slice(0, 8); p.rel = Object.fromEntries(top); p.carry = null; p.path = null; p.inside = null; p.ill = null;
    for (const q of this.living) if (!q.dead && q.rel[p.id] && !this.kin(q, p) && Math.abs(q.rel[p.id].aff) < 50) delete q.rel[p.id];
    if (S.leader === p.id) { S.leader = null; S.noLeader = this.day; this.endReign(S, 'died'); if (D.GOV[S.gov || 'circle'].term === 0 && !S.outcast && S.pop > 12 && !this.arcOn('succession', S)) { S.line = (S.line || 1) + 1; this.startArc('succession', S, { old: p.id, heir: this.heirOf(p, S)?.id ?? null, n: S.line }); } for (const q of this.members(S)) q.sup = 50; this.log('leader', `${S.name} is without a leader.`, [p.id], S.x, S.y, 3, S.id); }
    for (const f of this.factions) if (f.leader === p.id) f.leader = null;
    (S.toBury ||= []).push(p.id); this.s.flags.cem = 1; if (by) { this.accuse(S, by, 'murder', p); this.startFeud(p, by, `${by.name} ${by.fam} killed ${p.name} ${p.fam}`, 45); }
  },
  adopt(k) { const S = this.S(k), c = this.members(S).filter(q => q !== k && age(this, q) > 20 && age(this, q) < 65).sort((a, b) => (this.kin(b, k) * 40 + b.tr.kind * 30 + (k.rel[b.id]?.aff || 0) * .3) - (this.kin(a, k) * 40 + a.tr.kind * 30 + (k.rel[a.id]?.aff || 0) * .3))[0]; if (!c) return; k.guardian = c.id; this.bond(k, c, { aff: 30, trust: 30, loy: 35 }); if (c.home) this.moveIn(k, this.b(c.home)); c.rep += 4; this.remember(k, 'taken in', c, 8, `${c.name} took me in.`); this.log('adopt', `${full(c)} takes in ${k.name}, left without parents.`, [c.id, k.id], k.x, k.y, 2, S.id); },

  steal(p, s) {
    const S = this.S(p), b = this.b(s.b), rng = this.rng; if (!b) return; const own = (b.residents || []).map(i => this.get(i)).filter(q => q && !q.dead), v = own.sort((x, y) => y.wealth - x.wealth)[0]; let what = '';
    if (b.food >= 2 && p.needs.hunger < 60) { const n = Math.min(b.food, 4); b.food -= n; p.needs.hunger = Math.min(100, p.needs.hunger + 50); what = 'food'; } else if (v && v.wealth > 3) { const n = Math.min(v.wealth * .4, 14); v.wealth -= n; p.wealth += n; what = 'goods'; if (v.items.length && rng.chance(.3)) { const it = v.items.pop(); p.items.push(it); what = it.n; } } else return;
    S.stats.thefts++; const seen = this._fast ? rng.chance(.3) : this.living.find(q => !q.dead && q !== p && q.act !== 'sleep' && q.sett === p.sett && Math.hypot(q.x - p.x, q.y - p.y) < 6); const caught = seen ? rng.chance(.65) : rng.chance(.18);
    if (caught && v) { this.say(p, 'I can explain.', 'anger', 30, v); this.feel(v, p, { aff: -35, trust: -50, res: 40 }); this.remember(v, 'robbed', p, -7, `${p.name} stole ${what} from my house.`); p.rep -= 6; this.log('theft', `${full(p)} is caught stealing ${what} from ${full(v)}.`, [p.id, v.id], p.x, p.y, 3, S.id); this.accuse(S, p, 'theft', v); }
    else if (v) { v.needs.safety -= 15; const sus = Object.keys(v.rel).map(i => this.get(+i)).filter(q => q && !q.dead && q !== p && v.rel[q.id].aff < -15)[0]; if (sus && rng.chance(.5)) { this.feel(v, sus, { res: 15, trust: -12 }); this.remember(v, 'suspects', sus, -4, `Something was taken. I am sure it was ${sus.name}.`); } }
  },
  marketDeal(p) { const S = this.S(p), o = this.around(p, 5, 3)[0]; this.credit(p, p.job === 'trader' ? .8 + p.sk.trade : .1); p.sk.trade = Math.min(1, p.sk.trade + .01); if (!o) return; const h = p.home && this.b(p.home); if (h && h.food < 8 && p.wealth >= 2 && o.home && this.b(o.home).food > 10) { this.b(o.home).food -= 5; h.food += 5; p.wealth -= 2; o.wealth += 2; } this.bond(p, o, { trust: 2.5, aff: 1.5 }); this.say(p, this.rng.pick(['Two for that.', 'Fair enough.', 'You drive a hard bargain.']), 'coin', 5, o); S.trades = (S.trades || 0) + 1; },
};
