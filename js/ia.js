/* Tribu — le dragon joue contre toi (v0.17.0). Tout est calculé sur le téléphone : aucun serveur, aucun réseau.
   Chaque jeu fournit jouer(e, niv, ia) qui renvoie le coup du dragon ({ data, o, dire }) ou null,
   et éventuellement demarrer(niv) qui prépare les options de la partie (le mot du pendu).
   Niveaux : facile (il fait des erreurs), moyen (il voit les coups évidents), difficile (il calcule plusieurs coups à l'avance). */
(function () {
  'use strict';
  const J = window.TribuJeux; if (!J || !J.ia) return;
  const hasard = a => a[Math.floor(Math.random() * a.length)];

  /* ================== Puissance 4 ================== */
  (function () {
    const W = 7, H = 6, ORD = [3, 2, 4, 1, 5, 0, 6];
    const coups = g => ORD.filter(c => !g[c]);
    const poser = (g, c, v) => { for (let r = H - 1; r >= 0; r--) if (!g[r * W + c]) { g[r * W + c] = v; return r; } return -1; };
    const retirer = (g, c) => { for (let r = 0; r < H; r++) if (g[r * W + c]) { g[r * W + c] = 0; return; } };
    function aligne(g, v) {
      for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if (g[r * W + c] === v)
        for (const [dc, dr] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
          let k = 1; for (; k < 4; k++) { const cc = c + dc * k, rr = r + dr * k; if (cc < 0 || cc >= W || rr < 0 || rr >= H || g[rr * W + cc] !== v) break; }
          if (k === 4) return true;
        }
      return false;
    }
    const gagneEn = (g, v) => { for (const c of coups(g)) { poser(g, c, v); const ok = aligne(g, v); retirer(g, c); if (ok) return c; } return -1; };
    function evalue(g) {   // 1 = dragon, 2 = adversaire
      let s = 0;
      for (let r = 0; r < H; r++) { const v = g[r * W + 3]; if (v === 1) s += 3; else if (v === 2) s -= 3; }
      const f = (a, b, c, d) => { const w = [a, b, c, d], o = w.filter(x => x === 1).length, h = w.filter(x => x === 2).length, v = 4 - o - h;
        if (o && h) return 0; if (o === 3 && v === 1) return 5; if (o === 2 && v === 2) return 2; if (h === 3 && v === 1) return -6; if (h === 2 && v === 2) return -2; return 0; };
      const at = (r, c) => g[r * W + c];
      for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
        if (c + 3 < W) s += f(at(r, c), at(r, c + 1), at(r, c + 2), at(r, c + 3));
        if (r + 3 < H) s += f(at(r, c), at(r + 1, c), at(r + 2, c), at(r + 3, c));
        if (r + 3 < H && c + 3 < W) s += f(at(r, c), at(r + 1, c + 1), at(r + 2, c + 2), at(r + 3, c + 3));
        if (r + 3 < H && c - 3 >= 0) s += f(at(r, c), at(r + 1, c - 1), at(r + 2, c - 2), at(r + 3, c - 3));
      }
      return s;
    }
    function minimax(g, d, a, b, max) {
      if (aligne(g, 1)) return 100000 + d; if (aligne(g, 2)) return -100000 - d;
      const cs = coups(g); if (!d || !cs.length) return evalue(g);
      let best = max ? -Infinity : Infinity;
      for (const c of cs) {
        poser(g, c, max ? 1 : 2); const v = minimax(g, d - 1, a, b, !max); retirer(g, c);
        if (max) { if (v > best) best = v; if (v > a) a = v; } else { if (v < best) best = v; if (v < b) b = v; }
        if (a >= b) break;
      }
      return best;
    }
    J.ia('p4', {
      jouer(e, niv, ia) {
        const g = e.g.map(v => (!v ? 0 : v === ia ? 1 : 2)), cs = coups(g);
        if (!cs.length) return null;
        let col;
        if (niv === 'facile') {
          const w = gagneEn(g, 1), k = gagneEn(g, 2);
          col = w >= 0 && Math.random() < 0.7 ? w : k >= 0 && Math.random() < 0.5 ? k : hasard(cs);
        } else if (niv === 'moyen') {
          const w = gagneEn(g, 1), k = gagneEn(g, 2);
          if (w >= 0) col = w; else if (k >= 0) col = k;
          else {
            const surs = cs.filter(c => { poser(g, c, 1); const danger = gagneEn(g, 2) >= 0; retirer(g, c); return !danger; });
            const l = surs.length ? surs : cs;
            col = Math.random() < 0.55 ? l[0] : hasard(l);
          }
        } else {
          let best = -Infinity; col = cs[0];
          for (const c of cs) { poser(g, c, 1); const v = minimax(g, 5, -Infinity, Infinity, false); retirer(g, c); if (v > best) { best = v; col = c; } }
        }
        return { data: { c: col }, o: { txt: 'a joué dans la colonne ' + (col + 1) } };
      }
    });
  })();

  /* ================== Morpion ================== */
  (function () {
    const L = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
    const gagnant = g => { for (const l of L) if (g[l[0]] && g[l[0]] === g[l[1]] && g[l[0]] === g[l[2]]) return g[l[0]]; return 0; };
    const libres = g => g.map((v, i) => (v ? -1 : i)).filter(i => i >= 0);
    const gagneEn = (g, v) => libres(g).find(i => { g[i] = v; const ok = gagnant(g) === v; g[i] = 0; return ok; });
    function mm(g, tour) {
      const w = gagnant(g); if (w) return w === 1 ? 10 : -10;
      const ls = libres(g); if (!ls.length) return 0;
      let best = tour === 1 ? -Infinity : Infinity;
      for (const i of ls) { g[i] = tour; const v = mm(g, 3 - tour) * 0.9; g[i] = 0; best = tour === 1 ? Math.max(best, v) : Math.min(best, v); }
      return best;
    }
    J.ia('morpion', {
      jouer(e, niv, ia) {
        const g = (e.vide ? Array(9).fill(null) : e.g).map(v => (!v ? 0 : v === ia ? 1 : 2)), ls = libres(g);
        if (!ls.length) return null;
        let i;
        const w = gagneEn(g, 1), k = gagneEn(g, 2);
        if (niv === 'facile') i = w !== undefined && Math.random() < 0.6 ? w : k !== undefined && Math.random() < 0.35 ? k : hasard(ls);
        else if (niv === 'moyen') {
          if (w !== undefined) i = w; else if (k !== undefined && Math.random() < 0.9) i = k;
          else i = !g[4] && Math.random() < 0.6 ? 4 : hasard(ls);
        } else {
          let best = -Infinity, choix = [];
          for (const x of ls) { g[x] = 1; const v = mm(g, 2); g[x] = 0; if (v > best) { best = v; choix = [x]; } else if (v === best) choix.push(x); }
          i = hasard(choix);
        }
        return { data: { i }, o: { txt: 'a joué au morpion' } };
      }
    });
  })();

  /* ================== Échecs ================== */
  (function () {
    const E = window.Echecs; if (!E || !E.pseudo) return;
    const V = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };
    const CENTRE = [0, 1, 2, 3, 3, 2, 1, 0];
    function evalue(s) {   // du point de vue du camp qui a le trait
      let sc = 0; const b = s.b;
      for (let i = 0; i < 64; i++) {
        const p = b[i]; if (!p) continue;
        const t = p[1], r = i >> 3, c = i & 7, sg = p[0] === 'w' ? 1 : -1;
        let v = V[t];
        if (t === 'P') v += (p[0] === 'w' ? 6 - r : r - 1) * (c > 1 && c < 6 ? 9 : 3);
        else if (t === 'N' || t === 'B') v += (CENTRE[r] + CENTRE[c]) * 5 - ((p[0] === 'w' ? r === 7 : r === 0) ? 10 : 0);
        else if (t === 'Q') v += (CENTRE[r] + CENTRE[c]) * 2 - ((p[0] === 'w' ? r === 7 : r === 0) ? 0 : 8);
        else if (t === 'K') v += (p[0] === 'w' ? r === 7 : r === 0) && (c < 3 || c > 5) ? 20 : 0;
        sc += sg * v;
      }
      return s.turn === 'w' ? sc : -sc;
    }
    const prio = (s, m) => (s.b[m.to] ? V[s.b[m.to][1]] * 10 - V[s.b[m.from][1]] : 0) + (m.promo ? 800 : 0);
    function ordonner(s, ms) { return ms.map(m => [prio(s, m), m]).sort((a, b) => b[0] - a[0]).map(x => x[1]); }
    const MAT = 100000;
    let noeuds = 0;
    function quies(s, a, b, q) {
      const st = evalue(s); if (st >= b) return st; if (st > a) a = st; if (!q) return a;
      const opp = s.turn === 'w' ? 'b' : 'w';
      for (const m of ordonner(s, E.pseudo(s, s.turn).filter(m => s.b[m.to] || m.promo))) {
        const n = E.apply(s, m); noeuds++;
        if (E.attacked(n.b, E.kingSq(n.b, s.turn), opp)) continue;
        const v = -quies(n, -b, -a, q - 1);
        if (v >= b) return v; if (v > a) a = v;
      }
      return a;
    }
    function nega(s, d, a, b, ply, q) {
      const opp = s.turn === 'w' ? 'b' : 'w';
      let best = -Infinity, n0 = 0;
      for (const m of ordonner(s, E.pseudo(s, s.turn))) {
        const n = E.apply(s, m); noeuds++;
        if (E.attacked(n.b, E.kingSq(n.b, s.turn), opp)) continue;
        n0++;
        const v = d <= 1 ? -quies(n, -b, -a, q) : -nega(n, d - 1, -b, -a, ply + 1, q);
        if (v > best) best = v; if (v > a) a = v; if (a >= b) break;
      }
      if (!n0) return E.attacked(s.b, E.kingSq(s.b, s.turn), opp) ? -MAT + ply : 0;
      return best;
    }
    J.ia('echecs', {
      jouer(e, niv) {
        const s = e.s, legaux = E.legal(s); if (!legaux.length) return null;
        const P = { facile: [1, 0, 160, 0.2], moyen: [2, 2, 25, 0], difficile: [3, 4, 6, 0] }[niv] || [2, 2, 25, 0];
        let choix;
        if (Math.random() < P[3]) choix = hasard(legaux);
        else {
          noeuds = 0;
          let best = -Infinity;
          for (const m of ordonner(s, legaux)) {
            const n = E.apply(s, m);
            const v = (P[0] <= 1 ? -quies(n, -Infinity, Infinity, P[1]) : -nega(n, P[0] - 1, -Infinity, Infinity, 1, P[1])) + Math.random() * P[2];
            if (v > best) { best = v; choix = m; }
          }
        }
        const apres = E.play(s, choix), san = apres.hist[apres.hist.length - 1];
        return { data: { f: choix.from, t: choix.to, q: choix.promo || '', san }, o: { txt: 'a joué ' + san } };
      }
    });
  })();

  /* ================== Bataille navale ================== */
  (function () {
    const N = 10, FLOTTE = [5, 4, 3, 3, 2], COLS = 'ABCDEFGHIJ';
    const nomCase = i => COLS[i % N] + (Math.floor(i / N) + 1);
    const voisins = i => { const r = Math.floor(i / N), c = i % N, o = []; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const y = r + a, z = c + b; if (y >= 0 && y < N && z >= 0 && z < N) o.push(y * N + z); } return o; };
    const autour = i => { const r = Math.floor(i / N), c = i % N, o = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const y = r + a, z = c + b; if (y >= 0 && y < N && z >= 0 && z < N) o.push(y * N + z); } return o; };
    function placer() {
      const occ = new Set(), ships = [];
      for (const len of FLOTTE) {
        for (let essai = 0; essai < 500; essai++) {
          const h = Math.random() < 0.5, r = Math.floor(Math.random() * (h ? N : N - len + 1)), c = Math.floor(Math.random() * (h ? N - len + 1 : N));
          const cells = Array.from({ length: len }, (_, k) => (h ? r * N + c + k : (r + k) * N + c));
          if (cells.some(x => autour(x).some(y => occ.has(y)))) continue;
          cells.forEach(x => occ.add(x)); ships.push(cells); break;
        }
      }
      return ships.length === FLOTTE.length ? ships : placer();
    }
    J.ia('bataille', {
      jouer(e, niv, ia) {
        const moi = e.d.w === ia ? 'w' : 'b', lui = moi === 'w' ? 'b' : 'w';
        if (!e.fl[moi]) return { data: { flotte: placer(), role: moi }, o: { uid: 'coup:' + e.p.uid + ':f' + moi, n: moi === 'w' ? -2 : -1, txt: 'a placé sa flotte' }, vite: true };
        if (e.trait !== ia) return null;
        // Le dragon ne connaît que ce que révèlent ses tirs : à l'eau, touché, coulé.
        const ships = e.fl[lui], tirs = e.tirs[lui];
        const coules = ships.filter(s => s.every(x => tirs.has(x)));
        const interdit = new Set(tirs); coules.forEach(s => s.forEach(x => autour(x).forEach(y => interdit.add(y))));
        const touches = [...tirs].filter(i => ships.some(s => s.indexOf(i) >= 0) && !coules.some(s => s.indexOf(i) >= 0));
        const libres = []; for (let i = 0; i < N * N; i++) if (!interdit.has(i)) libres.push(i);
        let i;
        const cible = () => {
          if (touches.length >= 2) {
            const hz = touches.every(x => Math.floor(x / N) === Math.floor(touches[0] / N));
            const ext = touches.flatMap(voisins).filter(x => !interdit.has(x) && (hz ? Math.floor(x / N) === Math.floor(touches[0] / N) : x % N === touches[0] % N));
            if (ext.length) return hasard(ext);
          }
          const v = touches.flatMap(voisins).filter(x => !interdit.has(x));
          return v.length ? hasard(v) : null;
        };
        if (niv === 'facile') i = touches.length && Math.random() < 0.35 ? cible() : null;
        else if (niv === 'moyen') { i = touches.length ? cible() : null; if (i == null) { const pair = libres.filter(x => (Math.floor(x / N) + x % N) % 2 === 0); i = hasard(pair.length ? pair : libres); } }
        else {
          // Carte de probabilité : on compte les emplacements possibles des bateaux restants.
          const restants = FLOTTE.slice(); coules.forEach(s => { const k = restants.indexOf(s.length); if (k >= 0) restants.splice(k, 1); });
          const poids = Array(N * N).fill(0), tset = new Set(touches);
          for (const len of restants) for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) for (const h of [true, false]) {
            if (h ? c + len > N : r + len > N) continue;
            const cells = Array.from({ length: len }, (_, k) => (h ? r * N + c + k : (r + k) * N + c));
            if (cells.some(x => interdit.has(x) && !tset.has(x))) continue;
            const nbT = cells.filter(x => tset.has(x)).length;
            if (touches.length && !nbT) continue;
            cells.forEach(x => { if (!interdit.has(x)) poids[x] += 1 + nbT * 20; });
          }
          let best = -1, choix = [];
          libres.forEach(x => { if (poids[x] > best) { best = poids[x]; choix = [x]; } else if (poids[x] === best) choix.push(x); });
          i = hasard(choix.length ? choix : libres);
        }
        if (i == null) i = hasard(libres.length ? libres : [...Array(N * N).keys()].filter(x => !tirs.has(x)));
        const ship = ships.find(s => s.indexOf(i) >= 0), t2 = new Set(tirs); t2.add(i);
        const res = !ship ? 'à l\'eau' : ship.every(x => t2.has(x)) ? 'coulé !' : 'touché !';
        const n = e.cs.filter(x => !x.flotte).length;
        return { data: { i }, o: { n, txt: 'a tiré en ' + nomCase(i) + ' : ' + res }, dire: 'tire en ' + nomCase(i) + ' : ' + res };
      }
    });
  })();

  /* ================== Yams ================== */
  (function () {
    const CATS = ['1', '2', '3', '4', '5', '6', 'brelan', 'carre', 'full', 'petite', 'grande', 'yams', 'chance'];
    const NOMS = { 1: 'As', 2: 'Deux', 3: 'Trois', 4: 'Quatre', 5: 'Cinq', 6: 'Six', brelan: 'Brelan', carre: 'Carré', full: 'Full', petite: 'Petite suite', grande: 'Grande suite', yams: 'Yams', chance: 'Chance' };
    const rnd = () => 1 + Math.floor(Math.random() * 6);
    function points(cat, d) {
      const c = [0, 0, 0, 0, 0, 0, 0]; d.forEach(x => { c[x]++; }); const s = d.reduce((a, b) => a + b, 0), mx = Math.max.apply(null, c);
      const has = seq => seq.every(v => c[v]);
      switch (cat) {
        case 'brelan': return mx >= 3 ? s : 0; case 'carre': return mx >= 4 ? s : 0; case 'full': return c.indexOf(3) >= 0 && c.indexOf(2) >= 0 ? 25 : 0;
        case 'petite': return has([1, 2, 3, 4]) || has([2, 3, 4, 5]) || has([3, 4, 5, 6]) ? 30 : 0; case 'grande': return has([1, 2, 3, 4, 5]) || has([2, 3, 4, 5, 6]) ? 40 : 0;
        case 'yams': return mx === 5 ? 50 : 0; case 'chance': return s; default: return c[+cat] * (+cat);
      }
    }
    // Valeur « stratégique » d'une case : favorise le bonus du haut, garde la chance et le Yams pour plus tard.
    const SACRIFICE = { 1: 1, yams: 3, 2: 4, grande: 6, carre: 7, 3: 8, petite: 9, full: 10, 4: 11, brelan: 12, 5: 13, 6: 14, chance: 20 };
    function valeur(cat, d, ouvertes) {
      const p = points(cat, d);
      if (/^[1-6]$/.test(cat)) { const k = +cat; return p + (p - 3 * k) * 0.6 + (p >= 3 * k ? 6 : 0); }
      if (cat === 'chance') return p - 14 + (ouvertes <= 3 ? 10 : 0);
      if (!p) return -SACRIFICE[cat];
      return p;
    }
    const ouvertesDe = f => CATS.filter(k => f[k] === undefined);
    const meilleure = (d, ouv) => { let b = -Infinity, k = ouv[0]; ouv.forEach(c => { const v = valeur(c, d, ouv.length); if (v > b) { b = v; k = c; } }); return [k, b]; };
    function garderSimple(d, ouv) {
      const c = [0, 0, 0, 0, 0, 0, 0]; d.forEach(x => { c[x]++; });
      const suites = [[1, 2, 3, 4, 5], [2, 3, 4, 5, 6], [1, 2, 3, 4], [2, 3, 4, 5], [3, 4, 5, 6]];
      if (ouv.indexOf('grande') >= 0 || ouv.indexOf('petite') >= 0)
        for (const s of suites) { const n = s.filter(v => c[v]).length; if (n >= 4 && n >= s.length - 1) { const pris = new Set(); return d.map(v => (s.indexOf(v) >= 0 && !pris.has(v) ? (pris.add(v), true) : false)); } }
      let best = 0, bv = 6; for (let v = 6; v >= 1; v--) { const sc = c[v] * 10 + v + (ouv.indexOf(String(v)) >= 0 ? 6 : 0); if (sc > best) { best = sc; bv = v; } }
      return d.map(v => v === bv);
    }
    function garderMC(d, ouv, restants) {
      let best = -Infinity, choix = null;
      for (let mask = 0; mask < 32; mask++) {
        const g = d.map((_, i) => !!(mask & (1 << i)));
        let tot = 0; const N = 400;
        for (let k = 0; k < N; k++) {
          let x = d.map((v, i) => (g[i] ? v : rnd()));
          if (restants > 1) { const g2 = garderSimple(x, ouv); x = x.map((v, i) => (g2[i] ? v : rnd())); }
          tot += meilleure(x, ouv)[1];
        }
        if (tot > best) { best = tot; choix = g; }
      }
      return choix;
    }
    J.ia('yams', {
      jouer(e, niv, ia) {
        if (e.trait !== ia) return null;
        const ouv = ouvertesDe(e.f[ia]); if (!ouv.length) return null;
        let d = [rnd(), rnd(), rnd(), rnd(), rnd()];
        for (let l = 2; l <= 3; l++) {
          if (meilleure(d, ouv)[1] >= 40 && niv !== 'facile') break;   // il s'arrête quand c'est déjà très bon
          let g;
          if (niv === 'facile') { if (Math.random() < 0.3) break; g = Math.random() < 0.6 ? garderSimple(d, ouv) : d.map(() => Math.random() < 0.4); }
          else if (niv === 'moyen') g = garderSimple(d, ouv);
          else g = garderMC(d, ouv, 4 - l);
          if (g.every(x => x)) break;
          d = d.map((v, i) => (g[i] ? v : rnd()));
        }
        let cat;
        if (niv === 'facile') { const tri = ouv.map(c => [valeur(c, d, ouv.length) + Math.random() * 15, c]).sort((a, b) => b[0] - a[0]); cat = tri[0][1]; }
        else cat = meilleure(d, ouv)[0];
        const pts = points(cat, d);
        return { data: { qui: ia, des: d, cat }, o: { txt: 'a marqué ' + pts + ' en ' + NOMS[cat] }, dire: 'a fait ' + d.join('-') + ' : ' + pts + ' en ' + NOMS[cat] };
      }
    });
  })();

  /* ================== Pendu : le dragon choisit le mot ================== */
  (function () {
    const MOTS = {
      facile: [['CHAT', 'Un animal'], ['LOUP', 'Un animal'], ['VACHE', 'Un animal de la ferme'], ['LAPIN', 'Un animal'], ['POMME', 'Un fruit'], ['FRAISE', 'Un fruit'], ['BANANE', 'Un fruit'], ['GATEAU', 'On le mange à un anniversaire'], ['PIZZA', 'Un plat'], ['SOLEIL', 'Dans le ciel'], ['NUAGE', 'Dans le ciel'], ['ETOILE', 'Dans le ciel'], ['BALLON', 'Un jouet'], ['VELO', 'On roule avec'], ['TRAIN', 'Un transport'], ['BATEAU', 'Un transport'], ['MAISON', 'On y habite'], ['ECOLE', 'On y apprend'], ['JARDIN', 'Dehors, à la maison'], ['PLAGE', 'En vacances'], ['NEIGE', 'En hiver'], ['ROBOT', 'Une machine'], ['PIRATE', 'Un personnage'], ['DRAGON', 'Un animal de légende'], ['CRAYON', 'Pour écrire'], ['LIVRE', 'Pour lire'], ['TABLE', 'Un meuble'], ['CHAISE', 'Un meuble'], ['LUNE', 'Dans le ciel'], ['FLEUR', 'Dans le jardin'], ['ARBRE', 'Dans la forêt'], ['POULE', 'Un animal de la ferme'], ['SINGE', 'Un animal'], ['TIGRE', 'Un animal'], ['ZEBRE', 'Un animal'], ['CITRON', 'Un fruit'], ['CAROTTE', 'Un légume'], ['TOMATE', 'Un légume'], ['BONBON', 'Une gourmandise'], ['CHOCOLAT', 'Une gourmandise']],
      moyen: [['GIRAFE', 'Un animal'], ['PINGOUIN', 'Un animal'], ['KANGOUROU', 'Un animal'], ['HERISSON', 'Un animal'], ['ECUREUIL', 'Un animal'], ['ANANAS', 'Un fruit'], ['CERISE', 'Un fruit'], ['ABRICOT', 'Un fruit'], ['COURGETTE', 'Un légume'], ['RADIS', 'Un légume'], ['CROISSANT', 'Au petit-déjeuner'], ['BAGUETTE', 'À la boulangerie'], ['PARAPLUIE', 'Quand il pleut'], ['TOBOGGAN', 'Au parc'], ['TRAMPOLINE', 'On saute dessus'], ['GUITARE', 'Un instrument'], ['TROMPETTE', 'Un instrument'], ['VOLCAN', 'Une montagne'], ['CASCADE', 'Dans la nature'], ['TEMPETE', 'La météo'], ['ARC-EN-CIEL', 'Après la pluie'], ['FUSEE', 'Un transport'], ['HELICOPTERE', 'Un transport'], ['SOUS-MARIN', 'Un transport'], ['CHATEAU', 'Un bâtiment'], ['PHARE', 'Au bord de la mer'], ['DINOSAURE', 'Un animal disparu'], ['SORCIERE', 'Un personnage'], ['CHEVALIER', 'Un personnage'], ['PRINCESSE', 'Un personnage'], ['ORDINATEUR', 'Une machine'], ['TELEPHONE', 'Un appareil'], ['FRIGO', 'Dans la cuisine'], ['CASSEROLE', 'Dans la cuisine'], ['VALISE', 'En voyage'], ['PASSEPORT', 'En voyage'], ['BOUSSOLE', 'Pour s\'orienter'], ['LANTERNE', 'Pour éclairer'], ['MOUSTIQUE', 'Un insecte'], ['PAPILLON', 'Un insecte']],
      difficile: [['HIPPOPOTAME', ''], ['RHINOCEROS', ''], ['ORNITHORYNQUE', ''], ['CAMELEON', ''], ['SCARABEE', ''], ['PAMPLEMOUSSE', ''], ['AUBERGINE', ''], ['ARTICHAUT', ''], ['ROMARIN', ''], ['XYLOPHONE', ''], ['ACCORDEON', ''], ['SAXOPHONE', ''], ['LABYRINTHE', ''], ['PYRAMIDE', ''], ['ARCHIPEL', ''], ['GEYSER', ''], ['ZEPHYR', ''], ['WAGON', ''], ['KIWI', ''], ['JUKEBOX', ''], ['QUIZ', ''], ['YAOURT', ''], ['JONGLEUR', ''], ['VENTRILOQUE', ''], ['ASTRONAUTE', ''], ['PARACHUTE', ''], ['KAYAK', ''], ['BIZARRE', ''], ['GYMNASTIQUE', ''], ['OXYGENE', ''], ['MYSTERE', ''], ['RYTHME', ''], ['SPHINX', ''], ['FJORD', ''], ['ZIGZAG', ''], ['CRYPTE', ''], ['JACUZZI', ''], ['ESCARGOT', ''], ['PSYCHOLOGUE', '']]
    };
    const cleVus = 'tribu.' + (window.TRIBU_ENV || 'local') + '.penduVus';
    J.ia('pendu', {
      maitre: true,   // le dragon choisit le mot, toi tu devines
      demarrer(niv) {
        let vus = []; try { vus = JSON.parse(localStorage.getItem(cleVus) || '[]'); } catch (e) {}
        const l = MOTS[niv] || MOTS.moyen, dispo = l.filter(m => vus.indexOf(m[0]) < 0);
        const [mot, indice] = hasard(dispo.length ? dispo : l);
        try { localStorage.setItem(cleVus, JSON.stringify(vus.concat(mot).slice(-60))); } catch (e) {}
        return { mot, indice };
      },
      jouer() { return null; }
    });
  })();

  // Une partie contre le dragon était en cours (ou l'appli s'ouvre pendant son tour) : il reprend la main.
  setTimeout(() => { if (window.TribuDefis && window.TribuDefis.relancerIA) window.TribuDefis.relancerIA(); }, 400);
})();
