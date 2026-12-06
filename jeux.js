/* =====================================================================
   LES MINI-JEUX DU DÉFI DE L'AVENT
   Chaque jeu : JEUX.nom(zone, o) → renvoie une fonction stop()
   o = { niveau, son, fx, D, chansons, hud(gauche, droite), fin(points 0-100, détail) }
   ===================================================================== */
(function(){
"use strict";
const J = {};
const rnd = (a,b) => a + Math.random()*(b-a);
const pick = a => a[Math.floor(Math.random()*a.length)];
const melange = a => { a = a.slice(); for (let i=a.length-1;i>0;i--){ const k = Math.floor(Math.random()*(i+1)); [a[i],a[k]] = [a[k],a[i]]; } return a; };
const borne = (v,a,b) => Math.max(a, Math.min(b, v));
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };

function canvasDans(zone){
  const c = el('canvas','jeu-canvas'); zone.appendChild(c);
  const x = c.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio||1);
  const o = { c, x, W:0, H:0 };
  o.taille = () => { o.W = zone.clientWidth; o.H = zone.clientHeight; c.width = o.W*dpr; c.height = o.H*dpr; c.style.width = o.W+'px'; c.style.height = o.H+'px'; x.setTransform(dpr,0,0,dpr,0,0); };
  o.taille();
  o.pos = e => { const r = c.getBoundingClientRect(), p = e.touches ? e.touches[0] : e; return {x:p.clientX - r.left, y:p.clientY - r.top, px:p.clientX, py:p.clientY}; };
  return o;
}
function boucle(fn){
  let on = true, last = performance.now();
  const f = t => { if (!on) return; const dt = Math.min(0.05, (t-last)/1000); last = t; fn(dt, t); requestAnimationFrame(f); };
  requestAnimationFrame(f);
  return () => { on = false; };
}
function chrono(o, fn){ const d = performance.now(); const id = setInterval(() => fn((performance.now()-d)/1000), 200); return { s: () => (performance.now()-d)/1000, stop: () => clearInterval(id) }; }
function etoile(x, cx, cy, r, col){
  x.beginPath(); for (let i=0;i<10;i++){ const a = -Math.PI/2 + i*Math.PI/5, rr = i%2 ? r*.45 : r; x.lineTo(cx + rr*Math.cos(a), cy + rr*Math.sin(a)); }
  x.closePath(); x.fillStyle = col; x.fill();
}

/* ---------- 1. ATTRAPE-FLOCONS ---------- */
J.flocons = (zone, o) => {
  const cv = canvasDans(zone), x = cv.x, duree = 40, cible = o.niveau > 1 ? 80 : 60;
  let t = 0, score = 0, px = cv.W/2, objs = [], spawn = 0, fini = false, bulles = [];
  const bouge = e => { px = cv.pos(e).x; };
  cv.c.addEventListener('pointerdown', bouge); cv.c.addEventListener('pointermove', bouge);
  cv.c.addEventListener('touchmove', e => { bouge(e); e.preventDefault(); }, {passive:false});
  const stop = boucle(dt => {
    const W = cv.W, H = cv.H; x.clearRect(0,0,W,H);
    if (!fini){
      t += dt; spawn -= dt;
      if (spawn <= 0){
        spawn = Math.max(.16, (o.niveau > 1 ? .3 : .4) - t*.004);
        const r = Math.random(), type = r < (o.niveau > 1 ? .26 : .17) ? 'charbon' : r > .93 ? 'etoile' : 'flocon';
        objs.push({type, x:rnd(22, W-22), y:-20, v:rnd(120,180)*(1 + t/50)*(o.niveau > 1 ? 1.25 : 1), a:rnd(0,6), s:rnd(10,15)});
      }
    }
    const by = H - 70, bw = Math.min(120, W*.28);
    for (const ob of objs){
      if (!fini) ob.y += ob.v*dt; ob.a += dt*2;
      if (!ob.pris && !fini && ob.y > by-10 && ob.y < by+26 && Math.abs(ob.x - px) < bw/2 + 8){
        ob.pris = true; const g = ob.type === 'flocon' ? 1 : ob.type === 'etoile' ? 5 : -3;
        score = Math.max(0, score + g); bulles.push({x:ob.x, y:by-14, txt:(g>0?'+':'')+g, col:g>0?'#ffe39a':'#ff7b7b', v:1});
        if (g > 0){ o.son.ping(ob.type === 'etoile' ? 93 : 84 + Math.floor(Math.random()*5), .14); if (ob.type === 'etoile'){ const r = cv.c.getBoundingClientRect(); o.fx.etincelles(r.left+ob.x, r.top+by, 20); } }
        else o.son.refus();
      }
      if (ob.pris) continue;
      x.save(); x.translate(ob.x, ob.y); x.rotate(ob.a);
      if (ob.type === 'flocon'){ x.strokeStyle = '#fff'; x.lineWidth = 2.4; x.lineCap = 'round'; for (let i=0;i<6;i++){ x.rotate(Math.PI/3); x.beginPath(); x.moveTo(0,0); x.lineTo(0,ob.s); x.moveTo(0,ob.s*.55); x.lineTo(ob.s*.28, ob.s*.8); x.moveTo(0,ob.s*.55); x.lineTo(-ob.s*.28, ob.s*.8); x.stroke(); } }
      else if (ob.type === 'charbon'){ x.fillStyle = '#26262e'; x.beginPath(); x.moveTo(-13,-6); x.lineTo(-4,-14); x.lineTo(10,-10); x.lineTo(14,4); x.lineTo(4,13); x.lineTo(-11,9); x.closePath(); x.fill(); x.fillStyle = '#555'; x.fillRect(-4,-6,6,4); }
      else { x.shadowColor = '#ffd24d'; x.shadowBlur = 16; etoile(x, 0, 0, 16, '#ffd24d'); x.shadowBlur = 0; }
      x.restore();
    }
    objs = objs.filter(ob => !ob.pris && ob.y < H+30);
    // hotte
    x.save(); x.translate(px, by);
    x.fillStyle = '#7a4a2a'; x.beginPath(); x.moveTo(-bw/2, 0); x.lineTo(bw/2, 0); x.lineTo(bw/2-12, 46); x.lineTo(-bw/2+12, 46); x.closePath(); x.fill();
    x.strokeStyle = '#5a3320'; x.lineWidth = 2; for (let i=1;i<4;i++){ x.beginPath(); x.moveTo(-bw/2+4, i*11); x.lineTo(bw/2-4, i*11); x.stroke(); }
    x.fillStyle = '#d62839'; x.fillRect(-bw/2-4, -8, bw+8, 12); x.fillStyle = '#fff'; x.fillRect(-bw/2-4, -10, bw+8, 4);
    x.restore();
    for (const b of bulles){ b.y -= 40*dt; b.v -= dt*1.2; x.globalAlpha = Math.max(0,b.v); x.fillStyle = b.col; x.font = '800 22px Nunito, sans-serif'; x.textAlign = 'center'; x.fillText(b.txt, b.x, b.y); x.globalAlpha = 1; }
    bulles = bulles.filter(b => b.v > 0);
    if (!fini){
      o.hud('⏱ ' + Math.max(0, Math.ceil(duree - t)) + ' s', '❄ ' + score);
      if (t >= duree){ fini = true; o.fin(borne(Math.round(score/cible*100), 0, 100), score + ' points de flocons'); }
    }
  });
  return () => { fini = true; stop(); };
};

/* ---------- 2. MEMORY ---------- */
J.memory = (zone, o) => {
  const icones = ['🎄','🎁','⛄','🦌','🔔','🕯️','🍪','🧦','⭐','🦉','🎅','❄️'];
  const n = o.niveau > 1 ? 10 : 8, cols = 4, rangs = (n*2)/cols;
  const cartes = o.photos ? melange(o.photos.slice(0, n).flatMap((p, k) => [k, k])) : melange(melange(icones).slice(0, n).flatMap(i => [i, i]));
  const g = el('div','mem-grille'); zone.appendChild(g);
  const taille = () => { const w = (zone.clientWidth - 40)/cols, h = (zone.clientHeight - 30)/rangs; const s = Math.min(w, h, 110); g.style.setProperty('--s', s+'px'); };
  taille();
  let ouvertes = [], trouvees = 0, erreurs = 0, bloque = false, fini = false;
  const ch = chrono(o, s => { if (!fini) o.hud('⏱ ' + Math.floor(s) + ' s', '❌ ' + erreurs); });
  o.hud('⏱ 0 s', '❌ 0');
  cartes.forEach(ic => {
    const c = el('button','mem-carte' + (o.photos ? ' photo' : ''), o.photos ? `<span class="dos">✦</span><span class="face" style="background-image:url('${o.photos[ic].src}')"></span>` : `<span class="dos">✦</span><span class="face">${ic}</span>`); c.dataset.ic = ic; g.appendChild(c);
    c.onclick = () => {
      if (bloque || fini || c.classList.contains('vue') || c.classList.contains('ok')) return;
      c.classList.add('vue'); o.son.ping(79, .1); ouvertes.push(c);
      if (ouvertes.length === 2){
        const [a, b] = ouvertes; ouvertes = [];
        if (a.dataset.ic === b.dataset.ic){
          a.classList.add('ok'); b.classList.add('ok'); trouvees++; o.son.carillon(79);
          const r = b.getBoundingClientRect(); o.fx.etincelles(r.left+r.width/2, r.top+r.height/2, 16);
          if (trouvees === n){ fini = true; ch.stop(); const s = ch.s(), base = o.niveau > 1 ? 50 : 35;
            setTimeout(() => o.fin(borne(Math.round(100 - erreurs*(o.niveau>1?3:4) - Math.max(0, s-base)*1.2), 10, 100), `Toutes les paires en ${Math.round(s)} s, ${erreurs} erreur${erreurs>1?'s':''}`), 500); }
        } else { erreurs++; bloque = true; setTimeout(() => { a.classList.remove('vue'); b.classList.remove('vue'); bloque = false; }, 750); }
      }
    };
  });
  return () => { fini = true; ch.stop(); };
};

/* ---------- 3. QUIZ ---------- */
const QUESTIONS = {
  1: [
    ["Le 6 décembre, quel saint fête-t-on ?", ["Saint Nicolas","Saint Martin","Saint Valentin","Saint Patrick"], 0],
    ["Combien de desserts compte la tradition provençale de Noël ?", ["7","10","13","24"], 2],
    ["Dans quel pays a été composé le chant « Douce nuit » ?", ["Allemagne","Autriche","Suisse","Angleterre"], 1],
    ["Dans quel pays se trouve le village officiel du Père Noël, à Rovaniemi ?", ["Norvège","Suède","Islande","Finlande"], 3],
    ["Qui accompagne saint Nicolas pour gronder les enfants pas sages ?", ["Le Père Fouettard","Le Croque-mitaine","Le Marchand de sable","Le Grinch"], 0],
    ["Sous quelle plante est-il de tradition de s'embrasser ?", ["Le houx","Le gui","Le lierre","Le sapin"], 1],
    ["Dans le poème « La Nuit avant Noël » (1823), combien de rennes tirent le traîneau ?", ["4","6","8","12"], 2],
    ["En France, qu'est-ce que les enfants déposaient traditionnellement au pied de la cheminée ?", ["Une chaussette","Leurs souliers","Un bol de lait","Une bougie"], 1],
    ["De quelle couleur sont les baies du houx ?", ["Blanches","Noires","Rouges","Bleues"], 2],
    ["Que veut dire le mot latin « natalis », à l'origine du mot Noël ?", ["Lumière","Naissance","Hiver","Fête"], 1]
  ],
  2: [
    ["Quel compositeur a écrit le ballet « Casse-Noisette » ?", ["Mozart","Tchaïkovski","Beethoven","Vivaldi"], 1],
    ["Les santons de Noël sont une tradition de quelle région ?", ["La Bretagne","L'Alsace","La Provence","La Corse"], 2],
    ["Quel jour fête-t-on l'Épiphanie (la galette des rois) ?", ["Le 25 décembre","Le 31 décembre","Le 1er janvier","Le 6 janvier"], 3],
    ["Comment s'appelle le lendemain de Noël au Royaume-Uni ?", ["Boxing Day","Holy Day","Gift Day","Snow Day"], 0],
    ["Dans quel pays est-il devenu une tradition de manger du poulet frit à Noël ?", ["Le Japon","Le Brésil","L'Australie","Le Canada"], 0],
    ["Dans quelle ville d'Alsace trouve-t-on l'une des plus anciennes mentions d'un sapin de Noël, en 1521 ?", ["Colmar","Strasbourg","Sélestat","Mulhouse"], 2],
    ["Combien de cases compte un calendrier de l'Avent classique ?", ["12","24","25","31"], 1],
    ["Dans l'hémisphère sud, en Australie, Noël tombe en quelle saison ?", ["Le printemps","L'été","L'automne","L'hiver"], 1],
    ["Quel fruit sec mélangé à du sucre et des amandes donne le calisson ?", ["Le melon confit","La figue","La datte","Le pruneau"], 0],
    ["Quel oiseau au plastron rouge est un symbole des cartes de Noël anglaises ?", ["La mésange","Le rouge-gorge","Le pinson","Le moineau"], 1]
  ]
};
J.quiz = (zone, o) => {
  const qs = o.questions ? melange(o.questions).slice(0, 10) : melange(QUESTIONS[o.niveau > 1 ? 2 : 1]).slice(0, 8), T = 15;
  let i = 0, pts = 0, bonnes = 0, fini = false, tm = null;
  const box = el('div','quiz'); zone.appendChild(box);
  const suivante = () => {
    if (i >= qs.length){ fini = true; return o.fin(borne(Math.round(pts), 0, 100), `${bonnes} bonne${bonnes>1?'s':''} réponse${bonnes>1?'s':''} sur ${qs.length}`); }
    const [q, rep, ok] = qs[i]; const ordre = melange(rep.map((r,k)=>k));
    box.innerHTML = `<div class="quiz-num">Question ${i+1} / ${qs.length}</div><div class="quiz-barre"><i></i></div><h3>${q}</h3><div class="quiz-rep"></div>`;
    const barre = box.querySelector('.quiz-barre i'), zr = box.querySelector('.quiz-rep');
    const d = performance.now(); let repondu = false;
    const btns = ordre.map(k => { const b = el('button','quiz-btn', rep[k]); b.onclick = () => choisir(k, b); zr.appendChild(b); return [k, b]; });
    const choisir = (k, b) => {
      if (repondu || fini) return; repondu = true; clearInterval(tm);
      const reste = Math.max(0, T - (performance.now()-d)/1000);
      btns.forEach(([kk, bb]) => { if (kk === ok) bb.classList.add('bon'); });
      if (k === ok){ bonnes++; pts += 10 + 2.5*reste/T; o.son.carillon(79); const r = b.getBoundingClientRect(); o.fx.etincelles(r.left+r.width/2, r.top+r.height/2, 20); }
      else { if (b) b.classList.add('faux'); o.son.refus(); }
      o.hud('✅ ' + bonnes, '⭐ ' + Math.round(pts));
      i++; setTimeout(suivante, 1400);
    };
    tm = setInterval(() => { const e = (performance.now()-d)/1000; barre.style.width = Math.max(0, 100 - e/T*100) + '%'; if (e >= T) choisir(-1, null); }, 100);
  };
  o.hud('✅ 0', '⭐ 0'); suivante();
  return () => { fini = true; clearInterval(tm); };
};

/* ---------- 4. ATTRAPE LES LUTINS ---------- */
J.lutins = (zone, o) => {
  const duree = 30, cible = o.niveau > 1 ? 30 : 24;
  const g = el('div','lut-grille'); zone.appendChild(g);
  const s = Math.min((zone.clientWidth-40)/3, (zone.clientHeight-40)/3, 130); g.style.setProperty('--s', s+'px');
  const trous = []; for (let i=0;i<9;i++){ const t = el('button','lut-trou','<span class="lut-perso"></span>'); g.appendChild(t); trous.push(t); }
  let score = 0, fini = false, debut = performance.now(), tm;
  const sortir = () => {
    if (fini) return;
    const e = (performance.now()-debut)/1000;
    const libres = trous.filter(t => !t.classList.contains('sorti')); if (libres.length){
      const t = pick(libres), r = Math.random(), type = r < .16 ? 'ours' : r > .91 ? 'or' : 'lutin';
      t.dataset.type = type; t.querySelector('.lut-perso').textContent = type === 'ours' ? '🐻' : type === 'or' ? '🌟' : '🧝';
      t.classList.add('sorti'); const vie = (o.niveau > 1 ? 780 : 1050) - e*12;
      clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('sorti'), Math.max(450, vie));
    }
    tm = setTimeout(sortir, Math.max(260, (o.niveau > 1 ? 520 : 650) - e*9));
  };
  trous.forEach(t => t.onpointerdown = e => {
    e.preventDefault(); if (fini || !t.classList.contains('sorti')) return;
    t.classList.remove('sorti'); clearTimeout(t._t);
    const g2 = t.dataset.type === 'ours' ? -2 : t.dataset.type === 'or' ? 3 : 1; score = Math.max(0, score + g2);
    if (g2 > 0){ o.son.ping(t.dataset.type === 'or' ? 93 : 86, .16); const r = t.getBoundingClientRect(); o.fx.etincelles(r.left+r.width/2, r.top+r.height/3, g2 > 1 ? 26 : 10); } else o.son.refus();
    t.classList.add('tape'); setTimeout(() => t.classList.remove('tape'), 250);
  });
  const ch = chrono(o, s2 => { if (fini) return; o.hud('⏱ ' + Math.max(0, Math.ceil(duree - s2)) + ' s', '🧝 ' + score);
    if (s2 >= duree){ fini = true; ch.stop(); clearTimeout(tm); o.fin(borne(Math.round(score/cible*100), 0, 100), score + ' lutins attrapés'); } });
  o.hud('⏱ ' + duree + ' s', '🧝 0'); sortir();
  return () => { fini = true; ch.stop(); clearTimeout(tm); };
};

/* ---------- 5. LA PILE DE CADEAUX ---------- */
J.cadeaux = (zone, o) => {
  const cv = canvasDans(zone), x = cv.x, W = cv.W, H = cv.H;
  const coul = ['#d62839','#2a6fdb','#1e9e6a','#8e44ad','#f0b632','#e85d9c'];
  const h = Math.max(24, Math.min(34, H/18)), largeur0 = Math.min(W*.6, 260);
  let pile = [{x:(W-largeur0)/2, w:largeur0, c:'#7a4a2a'}], cam = 0, camCible = 0, chutes = [];
  let bloc = null, fini = false, couches = 0;
  const vitesse = () => (o.niveau > 1 ? 210 : 150) + couches*(o.niveau > 1 ? 11 : 8);
  const nouveau = () => { const p = pile[pile.length-1]; bloc = {x: Math.random() < .5 ? -p.w : W, w:p.w, dir:1, c:coul[couches % coul.length]}; bloc.dir = bloc.x < 0 ? 1 : -1; };
  nouveau();
  const yDe = i => H - 60 - i*h + cam;
  const lacher = e => {
    if (e) e.preventDefault(); if (fini || !bloc) return;
    const p = pile[pile.length-1], a = Math.max(bloc.x, p.x), b = Math.min(bloc.x + bloc.w, p.x + p.w);
    if (b - a <= 2){ chutes.push({...bloc, y:yDe(pile.length), v:0}); bloc = null; fini = true; o.son.refus();
      setTimeout(() => o.fin(borne(couches*(o.niveau > 1 ? 6 : 7), 0, 100), couches + ' cadeau' + (couches>1?'x':'') + ' empilé' + (couches>1?'s':'')), 900); return; }
    let nx = a, nw = b - a;
    if (Math.abs(bloc.x - p.x) < 5){ nx = p.x; nw = p.w; o.son.carillon(84); const r = cv.c.getBoundingClientRect(); o.fx.etincelles(r.left + nx + nw/2, r.top + yDe(pile.length), 24); }
    else { o.son.pop(); if (bloc.x < p.x) chutes.push({x:bloc.x, w:p.x-bloc.x, c:bloc.c, y:yDe(pile.length), v:0}); if (bloc.x + bloc.w > p.x + p.w) chutes.push({x:p.x+p.w, w:bloc.x+bloc.w-(p.x+p.w), c:bloc.c, y:yDe(pile.length), v:0}); }
    pile.push({x:nx, w:nw, c:bloc.c}); couches++;
    if (couches >= 16 && o.niveau === 1 || couches >= 17){ bloc = null; fini = true; setTimeout(() => o.fin(100, couches + ' cadeaux empilés, record !'), 700); }
    else { if (yDe(pile.length) < H*.42) camCible += h; nouveau(); }
    o.hud('🎁 ' + couches, '');
  };
  cv.c.addEventListener('pointerdown', lacher);
  const dessin = (b, y) => {
    x.fillStyle = b.c; x.fillRect(b.x, y - h, b.w, h - 2);
    x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(b.x, y - h, b.w, 5);
    if (b.c !== '#7a4a2a' && b.w > 14){ x.fillStyle = '#ffe39a'; x.fillRect(b.x + b.w/2 - 4, y - h, 8, h - 2); }
  };
  const stop = boucle(dt => {
    x.clearRect(0,0,W,H); cam += (camCible - cam)*Math.min(1, dt*6);
    x.fillStyle = 'rgba(255,255,255,.9)'; x.fillRect(0, H - 60 + cam, W, 60);
    pile.forEach((b,i) => dessin(b, yDe(i)));
    if (bloc && !fini){ bloc.x += bloc.dir*vitesse()*dt; if (bloc.x + bloc.w > W + 10){ bloc.dir = -1; } if (bloc.x < -10){ bloc.dir = 1; } dessin(bloc, yDe(pile.length)); }
    for (const c of chutes){ c.v += 900*dt; c.y += c.v*dt; dessin(c, c.y); }
    chutes = chutes.filter(c => c.y < H + 100);
  });
  o.hud('🎁 0', 'Touche pour lâcher');
  return () => { fini = true; stop(); };
};

/* ---------- 6. LA GUIRLANDE MAGIQUE (Simon) ---------- */
J.simon = (zone, o) => {
  const cols = [['#ff4d5e',72],['#ffd24d',76],['#4dc3ff',79],['#7dff8a',84]];
  const g = el('div','simon'); zone.appendChild(g);
  const s = Math.min((zone.clientWidth-50)/2, (zone.clientHeight-90)/2, 150); g.style.setProperty('--s', s+'px');
  const info = el('div','simon-info','Regarde bien…'); zone.appendChild(info);
  const bulbes = cols.map(([c,m], i) => { const b = el('button','ampoule'); b.style.setProperty('--c', c); g.appendChild(b); return b; });
  let seq = [], pos = 0, ecoute = false, fini = false, tms = [];
  const vit = () => Math.max(260, (o.niveau > 1 ? 480 : 640) - seq.length*12);
  const allume = (i, d) => { const b = bulbes[i]; b.classList.add('on'); o.son.ping(cols[i][1], .25); tms.push(setTimeout(() => b.classList.remove('on'), d*.7)); };
  const tour = () => {
    if (fini) return; seq.push(Math.floor(Math.random()*4)); pos = 0; ecoute = false; info.textContent = 'Regarde bien… (' + seq.length + ')';
    o.hud('💡 ' + (seq.length-1), '');
    seq.forEach((k, j) => tms.push(setTimeout(() => allume(k, vit()), 700 + j*vit())));
    tms.push(setTimeout(() => { ecoute = true; info.textContent = 'À toi !'; }, 700 + seq.length*vit()));
  };
  bulbes.forEach((b, i) => b.onpointerdown = e => {
    e.preventDefault(); if (!ecoute || fini) return; allume(i, 300);
    if (i !== seq[pos]){ fini = true; ecoute = false; o.son.refus(); b.classList.add('rate'); const n = seq.length - 1;
      info.textContent = 'Raté ! La bonne ampoule clignote.'; bulbes[seq[pos]].classList.add('indice');
      tms.push(setTimeout(() => o.fin(borne(n*9, 0, 100), 'Séquence de ' + n + ' ampoule' + (n>1?'s':'') + ' réussie'), 1300)); return; }
    pos++;
    if (pos === seq.length){ ecoute = false; info.textContent = 'Bravo !'; const r = g.getBoundingClientRect(); o.fx.etincelles(r.left+r.width/2, r.top+r.height/2, 14);
      if (seq.length >= 12){ fini = true; tms.push(setTimeout(() => o.fin(100, 'Séquence de 12 ampoules, parfait !'), 700)); }
      else tms.push(setTimeout(tour, 700)); }
  });
  tour();
  return () => { fini = true; tms.forEach(clearTimeout); };
};

/* ---------- 7. LE PUZZLE GLISSANT ---------- */
function imagePuzzle(D, niveau){
  const emb = (svg, x, y, w, h) => svg.replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${h}" `);
  const scene = niveau > 1
    ? `${emb(D.maisonChampignon,20,95,120,144)}${emb(D.hibou,170,150,80,95)}${emb(D.sapinDecore,215,60,80,112)}${emb(D.herisson,120,215,70,70)}`
    : `${emb(D.sapinDecore,10,60,110,154)}${emb(D.chalet,110,110,130,142)}${emb(D.renne,215,200,80,80)}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><defs><linearGradient id="c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1d4f"/><stop offset="1" stop-color="#2a4f9a"/></linearGradient></defs>
    <rect width="300" height="300" fill="url(#c)"/><circle cx="245" cy="45" r="22" fill="#fbf1c7"/><circle cx="60" cy="30" r="2" fill="#fff"/><circle cx="150" cy="50" r="1.6" fill="#fff"/><circle cx="110" cy="20" r="1.6" fill="#fff"/><circle cx="190" cy="25" r="2" fill="#fff"/>
    <path d="M0 240Q150 200 300 240V300H0Z" fill="#f4f8ff"/>${scene}</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
J.taquin = (zone, o) => {
  const N = 3, img = o.image || imagePuzzle(o.D, o.niveau);
  const box = el('div','taquin'); zone.appendChild(box);
  const s = Math.min(zone.clientWidth - 30, zone.clientHeight - 110, 420); box.style.setProperty('--t', s+'px');
  const apercu = el('div','taquin-modele', `<img src="${img}" alt="Modèle"><span>Modèle</span>`); zone.appendChild(apercu);
  let etat = [...Array(N*N).keys()], vide = N*N - 1, coups = 0, fini = false;
  const voisins = i => [i-N, i+N, (i%N) ? i-1 : -1, (i%N < N-1) ? i+1 : -1].filter(k => k >= 0 && k < N*N);
  let prec = -1; for (let k=0; k < (o.niveau > 1 ? 120 : 45); k++){ const v = voisins(vide).filter(z => z !== prec); const c = pick(v); [etat[vide], etat[c]] = [etat[c], etat[vide]]; prec = vide; vide = c; }
  if (etat.every((v,i) => v === i)){ const c = voisins(vide)[0]; [etat[vide], etat[c]] = [etat[c], etat[vide]]; vide = c; }
  const pieces = [];
  for (let p=0; p<N*N-1; p++){ const d = el('button','piece', `<b>${p+1}</b>`); d.style.backgroundImage = `url("${img}")`; d.style.backgroundSize = `${N*100}% ${N*100}%`;
    d.style.backgroundPosition = `${(p%N)/(N-1)*100}% ${Math.floor(p/N)/(N-1)*100}%`; d.onclick = () => bouger(p); box.appendChild(d); pieces[p] = d; }
  const placer = () => etat.forEach((p, i) => { if (p < N*N-1){ pieces[p].style.left = (i%N)/N*100 + '%'; pieces[p].style.top = Math.floor(i/N)/N*100 + '%'; } });
  const ch = chrono(o, sec => { if (!fini) o.hud('⏱ ' + Math.floor(sec) + ' s', '👆 ' + coups); });
  const bouger = p => {
    if (fini) return; const i = etat.indexOf(p); if (!voisins(i).includes(vide)) { o.son.ping(60, .08); return; }
    [etat[i], etat[vide]] = [etat[vide], etat[i]]; vide = i; coups++; o.son.ping(76 + (coups%3)*3, .1); placer();
    if (etat.every((v,k) => v === k)){ fini = true; ch.stop(); box.classList.add('gagne'); const sec = ch.s(), base = o.niveau > 1 ? 70 : 45;
      const r = box.getBoundingClientRect(); o.fx.confettis(r.left+r.width/2, r.top+r.height/2, 80); o.son.carillon(76);
      setTimeout(() => o.fin(borne(Math.round(100 - Math.max(0, sec-base)*0.8), 15, 100), `Image reconstituée en ${Math.round(sec)} s (${coups} coups)`), 900); }
  };
  o.hud('⏱ 0 s', '👆 0'); placer();
  return () => { fini = true; ch.stop(); };
};

/* ---------- 8. LA COURSE DU TRAÎNEAU ---------- */
J.traineau = (zone, o) => {
  const cv = canvasDans(zone), x = cv.x, W = cv.W, H = cv.H, sol = H*.74, duree = 45;
  let t = 0, y = 0, vy = 0, obst = [], etoiles = 0, objs = [], prochain = 1.2, fini = false, decal = 0;
  const v0 = o.niveau > 1 ? 330 : 260;
  const saut = e => { if (e) e.preventDefault(); if (fini) return; if (y >= -1){ vy = -Math.sqrt(2*2400*Math.min(150, H*.26)); o.son.ping(84, .1); } };
  cv.c.addEventListener('pointerdown', saut);
  const sx = W*.18, sw = 74, sh = 34;
  const stop = boucle(dt => {
    x.clearRect(0,0,W,H);
    const v = v0 + t*6; if (!fini){ t += dt; decal += v*dt; }
    // collines
    x.fillStyle = '#1b3a7a'; x.beginPath(); x.moveTo(0, sol); for (let i=0;i<=W;i+=20) x.lineTo(i, sol - 50 - 30*Math.sin((i + decal*.3)/90)); x.lineTo(W, sol); x.fill();
    x.fillStyle = '#f4f8ff'; x.fillRect(0, sol, W, H - sol);
    if (!fini){
      vy += 2400*dt; y += vy*dt; if (y > 0){ y = 0; vy = 0; }
      prochain -= dt; if (prochain <= 0){ const hh = rnd(30, Math.min(62, H*.11)); obst.push({x:W+20, w:hh*.75, h:hh}); if (Math.random() < .6) objs.push({x:W+20 + rnd(60,140), y:sol - rnd(70, 150)}); prochain = rnd(.75, 1.5) * 300/v; }
      obst.forEach(b => b.x -= v*dt); objs.forEach(s => s.x -= v*dt);
    }
    for (const b of obst){ x.fillStyle = '#1f6640'; x.beginPath(); x.moveTo(b.x, sol - b.h); x.lineTo(b.x + b.w/2, sol); x.lineTo(b.x - b.w/2, sol); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(b.x, sol - b.h); x.lineTo(b.x + b.w*.14, sol - b.h*.75); x.lineTo(b.x - b.w*.14, sol - b.h*.75); x.fill(); }
    for (const s of objs){ if (s.pris) continue; etoile(x, s.x, s.y, 13, '#ffd24d');
      if (!fini && Math.abs(s.x - (sx + sw/2)) < 36 && Math.abs(s.y - (sol + y - sh/2)) < 40){ s.pris = true; etoiles++; o.son.ping(91, .14); const r = cv.c.getBoundingClientRect(); o.fx.etincelles(r.left + s.x, r.top + s.y, 14); } }
    obst = obst.filter(b => b.x > -60); objs = objs.filter(s => s.x > -30 && !s.pris);
    // traîneau
    const ty = sol + y;
    if (o.sprite){ const iw = 128, ih = iw*o.sprite.naturalHeight/o.sprite.naturalWidth; x.drawImage(o.sprite, sx - 26, ty - ih + 4, iw, ih); } else {
    x.fillStyle = '#c0392b'; x.beginPath(); x.moveTo(sx, ty - 8); x.lineTo(sx + sw - 10, ty - 8); x.quadraticCurveTo(sx + sw, ty - 8, sx + sw, ty - sh); x.lineTo(sx + 14, ty - sh); x.quadraticCurveTo(sx, ty - sh, sx, ty - 8); x.fill();
    x.strokeStyle = '#f4c95d'; x.lineWidth = 3.5; x.beginPath(); x.moveTo(sx - 4, ty - 1); x.lineTo(sx + sw, ty - 1); x.quadraticCurveTo(sx + sw + 12, ty - 1, sx + sw + 10, ty - 12); x.stroke();
    x.fillStyle = '#2a6fdb'; x.fillRect(sx + 10, ty - sh - 16, 18, 16); x.fillStyle = '#1e9e6a'; x.fillRect(sx + 30, ty - sh - 22, 20, 22); x.fillStyle = '#ffe39a'; x.fillRect(sx + 17, ty - sh - 16, 4, 16); x.fillRect(sx + 38, ty - sh - 22, 4, 22); }
    if (!fini){
      for (const b of obst){ if (b.x - b.w*.32 < sx + sw - 8 && b.x + b.w*.32 > sx + 8 && ty > sol - b.h*.78){ fini = true; o.son.boum(); const r = cv.c.getBoundingClientRect(); o.fx.etincelles(r.left + sx + sw, r.top + ty - 20, 30);
        setTimeout(() => o.fin(borne(Math.round(t/duree*80) + etoiles*2, 0, 100), `Tenu ${Math.round(t)} s, ${etoiles} étoile${etoiles>1?'s':''}`), 900); break; } }
      if (!fini && t >= duree){ fini = true; o.son.carillon(79); o.fin(borne(80 + etoiles*2, 0, 100), `Arrivé au bout ! ${etoiles} étoile${etoiles>1?'s':''}`); }
      o.hud('⏱ ' + Math.max(0, Math.ceil(duree - t)) + ' s', '⭐ ' + etoiles);
    }
  });
  return () => { fini = true; stop(); };
};

/* ---------- 9. LES MOTS MÉLANGÉS ---------- */
J.mots = (zone, o) => {
  const listes = { 1:['SAPIN','NEIGE','LUTIN','RENNE','ETOILE','BOUGIE','CADEAU','HIBOU'], 2:['GUIRLANDE','TRAINEAU','CHEMINEE','REVEILLON','CHOCOLAT','BOULE DE NEIGE'.replace(/ /g,''),'CHAUSSETTE','CLEMENTINE'] };
  const mots = melange(listes[o.niveau > 1 ? 2 : 1]).slice(0, 5);
  const box = el('div','mots'); zone.appendChild(box);
  let i = 0, pts = 0, trouves = 0, fini = false, tmI;
  const suivant = () => {
    if (i >= mots.length){ fini = true; return o.fin(borne(Math.round(pts), 0, 100), `${trouves} mot${trouves>1?'s':''} trouvé${trouves>1?'s':''} sur ${mots.length}`); }
    const mot = mots[i]; let lettres; do { lettres = melange(mot.split('')); } while (lettres.join('') === mot);
    box.innerHTML = `<div class="quiz-num">Mot ${i+1} / ${mots.length}</div><div class="mots-cases"></div><div class="mots-lettres"></div><div class="mots-indice"></div><button class="mots-passer">Passer ce mot</button>`;
    const cases = box.querySelector('.mots-cases'), zl = box.querySelector('.mots-lettres'), ind = box.querySelector('.mots-indice');
    const s = Math.min(46, (zone.clientWidth - 30)/mot.length - 6); box.style.setProperty('--l', s+'px');
    const slots = mot.split('').map(() => { const c = el('button','mots-case'); cases.appendChild(c); return c; });
    const tuiles = lettres.map(l => { const b = el('button','mots-tuile', l); zl.appendChild(b); return b; });
    const rempli = []; const d = performance.now();
    clearTimeout(tmI); tmI = setTimeout(() => { ind.textContent = 'Indice : ça commence par « ' + mot[0] + ' »'; }, 15000);
    tuiles.forEach(b => b.onclick = () => { if (b.disabled) return; const k = rempli.length; if (k >= mot.length) return; rempli.push(b); b.disabled = true; slots[k].textContent = b.textContent; o.son.ping(79 + k, .08); verif(); });
    slots.forEach((sl, k) => sl.onclick = () => { if (k >= rempli.length) return; const b = rempli.splice(k, 1)[0]; b.disabled = false; slots.forEach((s2, j) => s2.textContent = rempli[j] ? rempli[j].textContent : ''); });
    const verif = () => {
      if (rempli.length < mot.length) return;
      if (rempli.map(b => b.textContent).join('') === mot){
        const sec = (performance.now() - d)/1000; pts += Math.max(8, 20 - sec*(o.niveau > 1 ? .45 : .6)); trouves++; cases.classList.add('bon'); o.son.carillon(79);
        const r = cases.getBoundingClientRect(); o.fx.etincelles(r.left+r.width/2, r.top+r.height/2, 24); o.hud('✅ ' + trouves, '⭐ ' + Math.round(pts));
        i++; setTimeout(suivant, 900);
      } else { cases.classList.add('faux'); o.son.refus(); setTimeout(() => { cases.classList.remove('faux'); rempli.splice(0).forEach(b => b.disabled = false); slots.forEach(s2 => s2.textContent = ''); }, 500); }
    };
    box.querySelector('.mots-passer').onclick = () => { cases.innerHTML = mot.split('').map(l => `<span class="mots-case montre">${l}</span>`).join(''); o.son.refus(); i++; setTimeout(suivant, 1200); };
  };
  o.hud('✅ 0', '⭐ 0'); suivant();
  return () => { fini = true; clearTimeout(tmI); };
};

/* ---------- 10. CHERCHE L'INTRUS ---------- */
J.intrus = (zone, o) => {
  const paires = [['🎄','🌲'],['⛄','☃️'],['🎁','📦'],['⭐','🌟'],['🔔','🛎️'],['🍪','🥠'],['🧦','🧤'],['❄️','💧'],['🎅','🤶'],['🦌','🐐'],['🕯️','🔦'],['🍫','🧇'],['🦉','🐦'],['🌙','🍌']];
  const duree = o.niveau > 1 ? 45 : 55, rounds = 10;
  const box = el('div','intrus'); zone.appendChild(box);
  let r = 0, trouves = 0, erreurs = 0, fini = false, penal = 0;
  const ch = chrono(o, s => { if (fini) return; const reste = duree - s - penal; o.hud('⏱ ' + Math.max(0, Math.ceil(reste)) + ' s', '🔎 ' + trouves + ' / ' + rounds);
    if (reste <= 0) finir(); });
  const finir = () => { if (fini) return; fini = true; ch.stop(); o.fin(borne(trouves*10 - erreurs*2, 0, 100), `${trouves} intrus trouvé${trouves>1?'s':''} sur ${rounds}`); };
  const grille = () => {
    if (r >= rounds) return finir();
    const n = o.niveau > 1 ? [5,5,6,6,6,7,7,7,8,8][r] : [4,4,4,5,5,5,6,6,6,6][r];
    const [a, b] = melange(pick(paires)); const cible = Math.floor(Math.random()*n*n);
    box.innerHTML = ''; const s = Math.min((zone.clientWidth - 24)/n, (zone.clientHeight - 30)/n); box.style.setProperty('--n', n); box.style.setProperty('--s', s+'px');
    for (let k=0;k<n*n;k++){ const c = el('button','intrus-c', k === cible ? b : a); c.onclick = () => {
      if (fini) return;
      if (k === cible){ trouves++; r++; o.son.ping(84 + (r%5)*2, .18); const rr = c.getBoundingClientRect(); o.fx.etincelles(rr.left+rr.width/2, rr.top+rr.height/2, 18); grille(); }
      else { erreurs++; penal += 2; o.son.refus(); c.classList.add('faux'); setTimeout(() => c.classList.remove('faux'), 400); } };
      box.appendChild(c); }
  };
  o.hud('⏱ ' + duree + ' s', '🔎 0 / ' + rounds); grille();
  return () => { fini = true; ch.stop(); };
};

/* ---------- 11. LE RYTHME DE NOËL ---------- */
J.rythme = (zone, o) => {
  const cv = canvasDans(zone), x = cv.x, W = cv.W, H = cv.H;
  const chanson = o.chansons[o.niveau > 1 ? 3 : 0], tempo = o.niveau > 1 ? 120 : 104, spb = 60/tempo, T = o.niveau > 1 ? 1.35 : 1.7, tol = o.niveau > 1 ? .17 : .22;
  let ev = chanson.m.filter(e => e.n !== null); if (o.niveau === 1) ev = ev.filter(e => Math.abs(e.t - Math.round(e.t)) < .01);
  ev = ev.slice(0, o.niveau > 1 ? 56 : 44);
  const hauteurs = [...new Set(ev.map(e => e.n))].sort((a,b) => a-b);
  const voie = n => { const k = hauteurs.indexOf(n) / Math.max(1, hauteurs.length - 1); return k < .34 ? 0 : k < .67 ? 1 : 2; };
  const notes = ev.map(e => ({n:e.n, t:2.2 + e.t*spb, v:voie(e.n), etat:0}));
  const ligne = H*.8, lw = W/3, cols = ['#ff4d5e','#ffd24d','#4dc3ff'];
  let t0 = performance.now(), gain = 0, fini = false, retours = [], combo = 0;
  const tap = e => {
    e.preventDefault(); if (fini) return;
    const v = Math.min(2, Math.floor(cv.pos(e).x / lw)), now = (performance.now()-t0)/1000;
    let best = null, bd = 9; for (const n of notes){ if (n.etat || n.v !== v) continue; const d = Math.abs(n.t - now); if (d < bd){ bd = d; best = n; } }
    if (best && bd <= tol){ best.etat = 1; const p = bd < tol*.45 ? 1 : .6; gain += p; combo++;
      o.son.ping(best.n, .3); retours.push({x:v*lw + lw/2, y:ligne - 30, txt: p === 1 ? 'Parfait !' : 'Bien', a:1, c: p === 1 ? '#ffe39a' : '#fff'});
      if (p === 1 && combo % 8 === 0){ const r = cv.c.getBoundingClientRect(); o.fx.etincelles(r.left + v*lw + lw/2, r.top + ligne, 20); } }
    else { combo = 0; retours.push({x:v*lw + lw/2, y:ligne - 30, txt:'Raté', a:1, c:'#ff7b7b'}); }
  };
  cv.c.addEventListener('pointerdown', tap);
  const stop = boucle(dt => {
    const now = (performance.now()-t0)/1000; x.clearRect(0,0,W,H);
    for (let v=0; v<3; v++){ x.fillStyle = v%2 ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.09)'; x.fillRect(v*lw, 0, lw, H); }
    x.fillStyle = 'rgba(255,255,255,.75)'; x.fillRect(0, ligne - 2, W, 4);
    for (let v=0; v<3; v++){ x.beginPath(); x.arc(v*lw + lw/2, ligne, Math.min(34, lw*.3), 0, 6.283); x.strokeStyle = cols[v]; x.lineWidth = 4; x.stroke(); }
    for (const n of notes){
      if (n.etat === 0 && now - n.t > tol){ n.etat = 2; combo = 0; }
      const y = ligne - (n.t - now)/T*ligne; if (y < -30 || y > H + 30 || n.etat === 1) continue;
      x.globalAlpha = n.etat === 2 ? .3 : 1; x.beginPath(); x.arc(n.v*lw + lw/2, y, Math.min(24, lw*.22), 0, 6.283); x.fillStyle = cols[n.v]; x.shadowColor = cols[n.v]; x.shadowBlur = n.etat ? 0 : 14; x.fill(); x.shadowBlur = 0;
      x.fillStyle = '#fff'; x.font = '800 18px Nunito, sans-serif'; x.textAlign = 'center'; x.fillText('♪', n.v*lw + lw/2, y + 6); x.globalAlpha = 1;
    }
    for (const r of retours){ r.y -= 50*dt; r.a -= dt*1.5; x.globalAlpha = Math.max(0, r.a); x.fillStyle = r.c; x.font = '800 20px Nunito, sans-serif'; x.textAlign = 'center'; x.fillText(r.txt, r.x, r.y); x.globalAlpha = 1; }
    retours = retours.filter(r => r.a > 0);
    if (now < 2){ x.fillStyle = '#fff'; x.font = '800 22px Nunito, sans-serif'; x.textAlign = 'center'; x.fillText('Touche la colonne quand la note arrive sur le cercle', W/2, H*.35, W - 30); }
    if (!fini){
      const pct = Math.round(gain / notes.length * 100); o.hud('🎵 ' + notes.filter(n => n.etat).length + ' / ' + notes.length, '⭐ ' + pct);
      if (now > notes[notes.length-1].t + 1){ fini = true; o.fin(borne(pct, 0, 100), `${notes.filter(n => n.etat === 1).length} notes jouées sur ${notes.length}`); }
    }
  });
  return () => { fini = true; stop(); };
};

/* ---------- 12. LE LABYRINTHE DU RENNE ---------- */
J.labyrinthe = (zone, o) => {
  const cv = canvasDans(zone), x = cv.x;
  const C = o.niveau > 1 ? 10 : 7, R = o.niveau > 1 ? 13 : 9;
  const padH = 170; const cell = Math.floor(Math.min((cv.W - 20)/C, (cv.H - padH)/R)); const ox = (cv.W - cell*C)/2, oy = 10;
  // murs : bit 1 haut, 2 droite, 4 bas, 8 gauche
  const m = Array(C*R).fill(15), vu = Array(C*R).fill(false), pile = [0]; vu[0] = true;
  while (pile.length){ const c = pile[pile.length-1], cx = c%C, cy = Math.floor(c/C);
    const v = [[0,-1,1,4],[1,0,2,8],[0,1,4,1],[-1,0,8,2]].map(([dx,dy,a,b]) => [cx+dx, cy+dy, a, b]).filter(([nx,ny]) => nx>=0 && ny>=0 && nx<C && ny<R && !vu[ny*C+nx]);
    if (!v.length){ pile.pop(); continue; } const [nx,ny,a,b] = pick(v), n = ny*C+nx; m[c] &= ~a; m[n] &= ~b; vu[n] = true; pile.push(n); }
  let px = 0, py = 0, ax = 0, ay = 0, fini = false, trace = [[0,0]];
  const ch = chrono(o, s => { if (!fini) o.hud('⏱ ' + Math.floor(s) + ' s', ''); });
  const ouvert = (c, bit) => !(m[c] & bit);
  const aller = (dx, dy) => {
    if (fini) return; const bit = dx === 1 ? 2 : dx === -1 ? 8 : dy === 1 ? 4 : 1; let c = py*C + px, pas = 0;
    while (ouvert(c, bit)){ px += dx; py += dy; c = py*C + px; pas++; trace.push([px,py]);
      const sorties = [1,2,4,8].filter(b => ouvert(c, b)).length; if (sorties !== 2 || !ouvert(c, bit) || (px === C-1 && py === R-1)) break; }
    if (pas){ o.son.ping(76 + Math.min(8, pas), .08); } else o.son.ping(60, .06);
    if (px === C-1 && py === R-1){ fini = true; ch.stop(); const s = ch.s(), base = o.niveau > 1 ? 45 : 25; o.son.carillon(79);
      const r = cv.c.getBoundingClientRect(); o.fx.confettis(r.left + ox + cell*(C-.5), r.top + oy + cell*(R-.5), 70);
      setTimeout(() => o.fin(borne(Math.round(100 - Math.max(0, s - base)*1.5), 15, 100), `Sorti du labyrinthe en ${Math.round(s)} s`), 800); }
  };
  let d0 = null;
  cv.c.addEventListener('pointerdown', e => { d0 = cv.pos(e); });
  cv.c.addEventListener('pointerup', e => { if (!d0) return; const p = cv.pos(e), dx = p.x - d0.x, dy = p.y - d0.y; d0 = null; if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return; if (Math.abs(dx) > Math.abs(dy)) aller(Math.sign(dx), 0); else aller(0, Math.sign(dy)); });
  cv.c.addEventListener('touchmove', e => e.preventDefault(), {passive:false});
  const pad = el('div','pad', '<button data-d="0,-1">▲</button><div><button data-d="-1,0">◀</button><button data-d="1,0">▶</button></div><button data-d="0,1">▼</button>');
  zone.appendChild(pad); pad.querySelectorAll('button').forEach(b => b.onpointerdown = e => { e.preventDefault(); const [dx,dy] = b.dataset.d.split(',').map(Number); aller(dx, dy); });
  const clavier = e => { const k = {ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key]; if (k){ e.preventDefault(); aller(...k); } };
  addEventListener('keydown', clavier);
  const stop = boucle(dt => {
    ax += (px - ax)*Math.min(1, dt*14); ay += (py - ay)*Math.min(1, dt*14);
    x.clearRect(0,0,cv.W,cv.H);
    x.fillStyle = 'rgba(244,248,255,.95)'; x.fillRect(ox - 4, oy - 4, cell*C + 8, cell*R + 8);
    x.fillStyle = 'rgba(255,210,77,.3)'; for (const [tx,ty] of trace) x.fillRect(ox + tx*cell + cell*.3, oy + ty*cell + cell*.3, cell*.4, cell*.4);
    x.strokeStyle = '#1b3a7a'; x.lineWidth = 3; x.lineCap = 'round'; x.beginPath();
    for (let c=0;c<C*R;c++){ const X = ox + (c%C)*cell, Y = oy + Math.floor(c/C)*cell;
      if (m[c]&1){ x.moveTo(X,Y); x.lineTo(X+cell,Y); } if (m[c]&2){ x.moveTo(X+cell,Y); x.lineTo(X+cell,Y+cell); } if (m[c]&4){ x.moveTo(X,Y+cell); x.lineTo(X+cell,Y+cell); } if (m[c]&8){ x.moveTo(X,Y); x.lineTo(X,Y+cell); } }
    x.stroke();
    x.font = `${cell*.78}px serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('🏠', ox + (C-.5)*cell, oy + (R-.5)*cell + 2); x.fillText('🦌', ox + (ax+.5)*cell, oy + (ay+.5)*cell + 2);
  });
  o.hud('⏱ 0 s', '');
  return () => { fini = true; ch.stop(); stop(); removeEventListener('keydown', clavier); };
};


/* =====================================================================
   LES JEUX DE LOLA ET CHARLOTTE (photos de famille, réservées aux joueurs connectés)
   o.famille = { photos:[{n, qui:'L'|'C'|'LC'|'?', src}], paysage, traineau, quiz, ages }
   ===================================================================== */
const charger = src => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
const photosDe = (o, f) => ((o.famille && o.famille.photos) || []).filter(f);
function carre(src, cb){
  charger(src).then(im => { const s = Math.min(im.naturalWidth, im.naturalHeight), c = document.createElement('canvas'); c.width = c.height = 600;
    c.getContext('2d').drawImage(im, (im.naturalWidth - s)/2, Math.max(0, (im.naturalHeight - s)/2 - s*.08), s, s, 0, 0, 600, 600); cb(c.toDataURL('image/jpeg', .85)); }).catch(() => cb(null));
}

/* ---------- Le puzzle de famille ---------- */
J.puzzlefamille = (zone, o) => {
  const ph = photosDe(o, p => p.qui === 'LC'), choix = ph.find(p => p.n === (o.niveau > 1 ? 8 : 3)) || ph[0];
  if (!choix) return J.taquin(zone, o);
  let stop = null, annule = false;
  zone.innerHTML = '<div class="fam-attente">📸 Préparation de la photo…</div>';
  carre(choix.src, img => { if (annule) return; zone.innerHTML = ''; stop = J.taquin(zone, Object.assign({}, o, {image: img})); });
  return () => { annule = true; if (stop) stop(); };
};

/* ---------- Le memory des souvenirs ---------- */
J.memoryfamille = (zone, o) => {
  const ph = melange(photosDe(o, () => true)), n = o.niveau > 1 ? 10 : 8;
  if (ph.length < n) return J.memory(zone, o);
  return J.memory(zone, Object.assign({}, o, {photos: ph.slice(0, n)}));
};

/* ---------- Lola ou Charlotte ? ---------- */
J.lolaoucharlotte = (zone, o) => {
  const L = photosDe(o, p => p.qui === 'L'), C = photosDe(o, p => p.qui === 'C');
  if (L.length < 3 || C.length < 3) return J.quiz(zone, o);
  const N = 10, T = o.niveau > 1 ? 3.2 : 4.2;
  const tours = melange(melange(L).slice(0, 5).concat(melange(C).slice(0, 5))).slice(0, N);
  const box = el('div', 'lc'); zone.appendChild(box);
  let i = 0, pts = 0, bonnes = 0, fini = false, tm = null;
  const suivant = () => {
    if (fini) return;
    if (i >= tours.length){ fini = true; return o.fin(borne(Math.round(pts), 0, 100), `${bonnes} bonne${bonnes>1?'s':''} réponse${bonnes>1?'s':''} sur ${tours.length}`); }
    const p = tours[i], fx = rnd(30, 70), fy = rnd(25, 55), z = o.niveau > 1 ? rnd(3.2, 4.2) : rnd(2.4, 3.2);
    box.innerHTML = `<div class="quiz-num">Photo ${i+1} / ${tours.length}</div><div class="quiz-barre"><i></i></div>
      <div class="lc-photo"><img src="${p.src}" alt="" style="transform-origin:${fx}% ${fy}%;transform:scale(${z});filter:blur(${o.niveau > 1 ? 16 : 12}px)"></div>
      <div class="lc-btns"><button class="lc-btn" data-q="L">Lola</button><button class="lc-btn" data-q="C">Charlotte</button></div>`;
    const img = box.querySelector('img'), barre = box.querySelector('.quiz-barre i');
    requestAnimationFrame(() => requestAnimationFrame(() => { img.style.transition = `transform ${T}s ease-out, filter ${T*.8}s ease-out`; img.style.transform = 'scale(1)'; img.style.filter = 'blur(0)'; }));
    const d = performance.now(); let rep = false;
    const repondre = (q, b) => {
      if (rep || fini) return; rep = true; clearInterval(tm);
      const e = (performance.now() - d)/1000, reste = Math.max(0, T - e)/T;
      img.style.transition = 'none'; img.style.transform = 'scale(1)'; img.style.filter = 'none';
      box.querySelectorAll('.lc-btn').forEach(x => { if (x.dataset.q === p.qui) x.classList.add('bon'); });
      if (q === p.qui){ bonnes++; pts += 4 + 6*reste; o.son.carillon(79); const r = b.getBoundingClientRect(); o.fx.etincelles(r.left + r.width/2, r.top + r.height/2, 18); }
      else { if (b) b.classList.add('faux'); o.son.refus(); }
      o.hud('✅ ' + bonnes, '⭐ ' + Math.round(pts)); i++; setTimeout(suivant, 1300);
    };
    box.querySelectorAll('.lc-btn').forEach(b => b.onclick = () => repondre(b.dataset.q, b));
    tm = setInterval(() => { const e = (performance.now() - d)/1000; barre.style.width = Math.max(0, 100 - e/(T*2)*100) + '%'; if (e >= T*2) repondre('', null); }, 100);
  };
  o.hud('✅ 0', '⭐ 0'); suivant();
  return () => { fini = true; clearInterval(tm); };
};

/* ---------- Quel âge avait-elle ? ---------- */
J.quelage = (zone, o) => {
  const ages = (o.famille && o.famille.ages) || {};
  const ph = melange(photosDe(o, p => (p.qui === 'L' || p.qui === 'C') && ages[p.n] !== undefined)).slice(0, 8);
  if (ph.length < 5) return J.lolaoucharlotte(zone, Object.assign({}, o, {niveau: 2}));
  const box = el('div', 'lc'); zone.appendChild(box);
  let i = 0, pts = 0, exacts = 0, fini = false; const par = 100/ph.length;
  const suivant = () => {
    if (fini) return;
    if (i >= ph.length){ fini = true; return o.fin(borne(Math.round(pts), 0, 100), `${exacts} âge${exacts>1?'s':''} pile sur ${ph.length}`); }
    const p = ph[i], age = Number(ages[p.n]), nom = p.qui === 'L' ? 'Lola' : 'Charlotte';
    box.innerHTML = `<div class="quiz-num">Photo ${i+1} / ${ph.length}</div><h3 class="lc-q">Quel âge avait ${nom} ?</h3>
      <div class="lc-photo"><img src="${p.src}" alt=""></div><div class="lc-ages">${[1,2,3,4,5,6,7,8,9,10].map(a => `<button class="lc-age" data-a="${a}">${a}</button>`).join('')}</div>`;
    box.querySelectorAll('.lc-age').forEach(b => b.onclick = () => {
      if (fini || box.dataset.rep === String(i)) return; box.dataset.rep = String(i);
      const a = Number(b.dataset.a), ec = Math.abs(a - age), g = ec === 0 ? 1 : ec === 1 ? .55 : ec === 2 ? .2 : 0;
      pts += par*g; if (ec === 0){ exacts++; o.son.carillon(79); const r = b.getBoundingClientRect(); o.fx.etincelles(r.left + r.width/2, r.top + r.height/2, 18); } else if (g) o.son.ping(76, .12); else o.son.refus();
      box.querySelectorAll('.lc-age').forEach(x => { if (Number(x.dataset.a) === age) x.classList.add('bon'); });
      if (ec) b.classList.add(g ? 'presque' : 'faux');
      o.hud('🎯 ' + exacts, '⭐ ' + Math.round(pts)); i++; setTimeout(suivant, 1500);
    });
  };
  o.hud('🎯 0', '⭐ 0'); suivant();
  return () => { fini = true; };
};

/* ---------- Le quiz des filles ---------- */
J.quizfilles = (zone, o) => {
  const q = (o.famille && o.famille.quiz) || [];
  if (q.length < 5) return J.quiz(zone, Object.assign({}, o, {niveau: 2}));
  return J.quiz(zone, Object.assign({}, o, {questions: q}));
};

/* ---------- Les 7 différences ---------- */
const DIFFS = [ // x0, y0, x1, y1 (fractions de la photo du coin du feu), effet
  [.487,.084,.629,.238,'hue',115], [.768,.395,.83,.515,'flip'], [.832,.485,.94,.525,'hue',190], [.40,.80,.525,.98,'hue',160],
  [.85,.82,1,1,'hue',250], [.005,.59,.1,.78,'hue',140], [.93,0,1,.33,'flip']
];
J.differences = (zone, o) => {
  const src = o.famille && o.famille.paysage;
  if (!src) return J.intrus(zone, o);
  const duree = 120; let fini = false, trouve = new Set(), penal = 0, stopCh = null;
  const box = el('div', 'diff'); zone.appendChild(box);
  box.innerHTML = '<div class="fam-attente">🔍 Préparation des images…</div>';
  charger(src).then(im => {
    if (fini) return;
    const iw = im.naturalWidth, ih = im.naturalHeight, mod = document.createElement('canvas'); mod.width = iw; mod.height = ih;
    const g = mod.getContext('2d'); g.drawImage(im, 0, 0);
    DIFFS.forEach(([x0, y0, x1, y1, t, a]) => {
      const w = (x1-x0)*iw, h = (y1-y0)*ih, tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h; const tg = tmp.getContext('2d');
      if (t === 'hue'){ tg.filter = `hue-rotate(${a}deg) saturate(1.15)`; tg.drawImage(im, x0*iw, y0*ih, w, h, 0, 0, w, h); }
      else { tg.translate(w, 0); tg.scale(-1, 1); tg.drawImage(im, x0*iw, y0*ih, w, h, 0, 0, w, h); }
      tg.filter = 'none'; tg.globalCompositeOperation = 'destination-in';
      const rg = tg.createRadialGradient(w/2, h/2, Math.min(w,h)*.3, w/2, h/2, Math.max(w,h)*.55); rg.addColorStop(0, '#000'); rg.addColorStop(.75, 'rgba(0,0,0,.9)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
      tg.setTransform(1,0,0,1,0,0); tg.fillStyle = rg; tg.fillRect(0, 0, w, h);
      g.drawImage(tmp, x0*iw, y0*ih);
    });
    const Wz = zone.clientWidth - 12, Hz = zone.clientHeight - 12, cote = Wz/Hz > 2.2 * (iw/ih) / 1.6;
    let w, h; if (cote){ w = Math.min((Wz - 10)/2, Hz*iw/ih); h = w*ih/iw; } else { h = Math.min((Hz - 10)/2, Wz*ih/iw); w = h*iw/ih; }
    box.innerHTML = ''; box.classList.toggle('cote', cote);
    const vues = [im.src, mod.toDataURL('image/jpeg', .9)].map(s => { const v = el('div', 'diff-vue'); v.style.width = w + 'px'; v.style.height = h + 'px'; v.innerHTML = `<img src="${s}" alt="">`; box.appendChild(v); return v; });
    const marquer = k => vues.forEach(v => { const [x0, y0, x1, y1] = DIFFS[k], m = el('i', 'diff-rond'); Object.assign(m.style, {left: x0*100 + '%', top: y0*100 + '%', width: (x1-x0)*100 + '%', height: (y1-y0)*100 + '%'}); v.appendChild(m); });
    const ch = chrono(o, s => { if (fini) return; const r = Math.max(0, duree - s - penal); o.hud('⏱ ' + Math.ceil(r) + ' s', '🔍 ' + trouve.size + ' / 7'); if (r <= 0) terminer(); });
    stopCh = () => ch.stop();
    const terminer = () => { if (fini) return; fini = true; ch.stop(); const r = Math.max(0, duree - ch.s() - penal);
      DIFFS.forEach((d, k) => { if (!trouve.has(k)) marquer(k); });
      const pts = trouve.size*11 + (trouve.size === 7 ? Math.round(23*r/duree) : 0);
      setTimeout(() => o.fin(borne(pts, 0, 100), `${trouve.size} différence${trouve.size>1?'s':''} sur 7` + (trouve.size === 7 ? ` en ${Math.round(ch.s() + penal)} s` : '')), 1200); };
    vues.forEach(v => v.addEventListener('pointerdown', e => {
      if (fini) return; const r = v.getBoundingClientRect(), fx = (e.clientX - r.left)/r.width, fy = (e.clientY - r.top)/r.height, mx = .025, my = .045;
      const k = DIFFS.findIndex(([x0, y0, x1, y1], kk) => !trouve.has(kk) && fx > x0 - mx && fx < x1 + mx && fy > y0 - my && fy < y1 + my);
      if (k >= 0){ trouve.add(k); marquer(k); o.son.carillon(79); o.fx.etincelles(e.clientX, e.clientY, 18); if (trouve.size === 7) terminer(); }
      else if (!DIFFS.some(([x0, y0, x1, y1]) => fx > x0 - mx && fx < x1 + mx && fy > y0 - my && fy < y1 + my)){ penal += 3; o.son.refus(); const m = el('i', 'diff-rate'); m.style.left = fx*100 + '%'; m.style.top = fy*100 + '%'; v.appendChild(m); setTimeout(() => m.remove(), 700); }
    }));
    o.hud('⏱ ' + duree + ' s', '🔍 0 / 7');
  }).catch(() => { if (!fini) { box.remove(); J.intrus(zone, o); } });
  return () => { fini = true; if (stopCh) stopCh(); };
};

/* ---------- La course du traîneau de Lola et Charlotte ---------- */
J.traineaufilles = (zone, o) => {
  const s = o.famille && o.famille.traineau;
  if (!s) return J.traineau(zone, o);
  let stop = null, annule = false;
  charger(s).then(im => { if (!annule) stop = J.traineau(zone, Object.assign({}, o, {sprite: im})); }).catch(() => { if (!annule) stop = J.traineau(zone, o); });
  return () => { annule = true; if (stop) stop(); };
};

/* ---------- Cherche et trouve (sur la photo du coin du feu) ---------- */
const OBJETS = [
  ['🎅','le bonnet du Père Noël',.487,.084,.629,.238], ['👓','les lunettes du Père Noël',.538,.235,.6,.285], ['🧤','le gant blanc du Père Noël',.556,.436,.618,.504],
  ['📖','le grand livre du Père Noël',.54,.45,.77,.53], ['☕','le chocolat chaud',.768,.395,.83,.515], ['📕','le petit livre rouge',.832,.485,.94,.525],
  ['👢','les bottes du Père Noël',.583,.76,.736,.9], ['🔥','le feu de cheminée',.229,.467,.313,.688], ['🏺','le vase lumineux',.005,.59,.1,.78],
  ['🎁','le cadeau de Lola',.174,.78,.333,1], ['🌸','le cadeau de Charlotte',.40,.80,.525,.98], ['🎀','les barrettes roses de Charlotte',.355,.565,.455,.625],
  ['💁‍♀️','le chignon de Lola',.177,.445,.229,.5], ['📚',"l'étagère de livres",.93,0,1,.33], ['🛋️','le fauteuil en cuir',.358,.338,.444,.577]
];
J.cherchetrouve = (zone, o) => {
  const src = o.famille && o.famille.paysage;
  if (!src) return J.intrus(zone, o);
  const liste = melange(OBJETS).slice(0, 10), duree = 90;
  let i = 0, pts = 0, fini = false, penal = 0, debutObj = 0, stopCh = null;
  const box = el('div', 'ct'); zone.appendChild(box);
  box.innerHTML = '<div class="fam-attente">🔎 Préparation de la photo…</div>';
  charger(src).then(im => {
    if (fini) return;
    const r = im.naturalWidth/im.naturalHeight, Wz = zone.clientWidth, Hz = zone.clientHeight - 84;
    let h = Math.min(Hz, Wz/r), w = h*r; if (Wz < 700){ h = Math.min(Hz, 470); w = h*r; }
    box.innerHTML = `<div class="ct-cible"><span class="ct-num"></span><b></b></div><div class="ct-defile"><div class="ct-vue" style="width:${w}px;height:${h}px"><img src="${src}" alt=""></div></div>`;
    const def = box.querySelector('.ct-defile'), vue = box.querySelector('.ct-vue'), cible = box.querySelector('.ct-cible b'), num = box.querySelector('.ct-num');
    def.scrollLeft = (w - def.clientWidth)/2;
    const ch = chrono(o, s => { if (fini) return; const reste = Math.max(0, duree - s - penal); o.hud('⏱ ' + Math.ceil(reste) + ' s', '🔎 ' + i + ' / ' + liste.length); if (reste <= 0) terminer(); });
    stopCh = () => ch.stop();
    const montrer = () => { const [e, n] = liste[i]; cible.textContent = e + ' Trouve ' + n; num.textContent = (i+1) + ' / ' + liste.length; cible.parentElement.classList.remove('pop'); void cible.offsetWidth; cible.parentElement.classList.add('pop'); debutObj = ch.s(); };
    const terminer = () => { if (fini) return; fini = true; ch.stop();
      setTimeout(() => o.fin(borne(Math.round(pts), 0, 100), `${i} objet${i>1?'s':''} trouvé${i>1?'s':''} sur ${liste.length}`), 900); };
    vue.addEventListener('click', e => {
      if (fini) return; const b = vue.getBoundingClientRect(), fx = (e.clientX - b.left)/b.width, fy = (e.clientY - b.top)/b.height, [, , x0, y0, x1, y1] = liste[i], mx = .02, my = .035;
      if (fx > x0 - mx && fx < x1 + mx && fy > y0 - my && fy < y1 + my){
        const t = ch.s() - debutObj; pts += 7 + 3*Math.max(0, 1 - t/10); o.son.carillon(79); o.fx.etincelles(e.clientX, e.clientY, 18);
        const m = el('i', 'diff-rond'); Object.assign(m.style, {left: x0*100 + '%', top: y0*100 + '%', width: (x1-x0)*100 + '%', height: (y1-y0)*100 + '%'}); vue.appendChild(m);
        i++; if (i >= liste.length) terminer(); else montrer();
      } else { penal += 3; o.son.refus(); const m = el('i', 'diff-rate'); m.style.left = fx*100 + '%'; m.style.top = fy*100 + '%'; vue.appendChild(m); setTimeout(() => m.remove(), 700); }
    });
    o.hud('⏱ ' + duree + ' s', '🔎 0 / ' + liste.length); montrer();
  }).catch(() => { if (!fini){ box.remove(); J.intrus(zone, o); } });
  return () => { fini = true; if (stopCh) stopCh(); };
};

J.infos = {
  flocons:   {nom:'Attrape-flocons',        ico:'❄️', regle:"Glisse le doigt pour déplacer la hotte. Attrape les flocons (+1) et les étoiles (+5), évite le charbon (−3). 40 secondes !"},
  memory:    {nom:'Memory de Noël',         ico:'🃏', regle:"Retourne les cartes deux par deux et retrouve toutes les paires, le plus vite possible et avec le moins d'erreurs."},
  quiz:      {nom:'Quiz de Noël',           ico:'❓', regle:"8 questions sur Noël, 15 secondes chacune. Plus tu réponds vite, plus tu gagnes de points."},
  lutins:    {nom:'Attrape les lutins',     ico:'🧝', regle:"Touche les lutins qui sortent des fenêtres. Le lutin doré 🌟 vaut 3 points. Attention : ne touche pas l'ours 🐻 ! 30 secondes."},
  cadeaux:   {nom:'La pile de cadeaux',     ico:'🎁', regle:"Touche l'écran pour lâcher le cadeau. Ce qui dépasse tombe : empile le plus haut possible !"},
  simon:     {nom:'La guirlande magique',   ico:'💡', regle:"Regarde les ampoules s'allumer, puis répète la séquence. Elle s'allonge à chaque tour."},
  taquin:    {nom:'Le puzzle glissant',     ico:'🧩', regle:"Touche une pièce à côté de la case vide pour la faire glisser, et reconstitue l'image le plus vite possible."},
  traineau:  {nom:'La course du traîneau',  ico:'🛷', regle:"Touche l'écran pour sauter par-dessus les sapins et ramasse les étoiles. Tiens 45 secondes !"},
  mots:      {nom:'Les mots mélangés',      ico:'🔤', regle:"Remets les lettres dans l'ordre pour retrouver 5 mots de Noël. Plus tu es rapide, plus ça rapporte."},
  intrus:    {nom:"Cherche l'intrus",       ico:'🔎', regle:"Dans chaque grille, un dessin est différent des autres : trouve-le ! 10 grilles, chaque erreur coûte 2 secondes."},
  rythme:    {nom:'Le rythme de Noël',      ico:'🎵', regle:"Touche la bonne colonne au moment où la note arrive sur le cercle : c'est toi qui joues la musique !"},
  labyrinthe:{nom:'Le labyrinthe du renne', ico:'🦌', regle:"Fais glisser ton doigt (ou utilise les flèches) pour guider le renne jusqu'à la maison."},
  puzzlefamille:  {nom:'Le puzzle de famille',      ico:'🧩', regle:"Une photo de Lola et Charlotte petites est mélangée ! Touche une pièce à côté de la case vide pour la faire glisser et reconstitue la photo."},
  memoryfamille:  {nom:'Le memory des souvenirs',   ico:'📸', regle:"Retourne les cartes deux par deux et retrouve toutes les paires de photos de Lola et Charlotte, le plus vite possible."},
  lolaoucharlotte:{nom:'Lola ou Charlotte ?',       ico:'👧', regle:"Une photo d'enfance floue et très zoomée apparaît petit à petit. C'est Lola ou Charlotte ? Plus tu réponds vite, plus tu gagnes de points. 10 photos."},
  quelage:        {nom:'Quel âge avait-elle ?',     ico:'🎂', regle:"Une photo de Lola ou de Charlotte petite : devine l'âge qu'elle avait. L'âge exact rapporte le plus, à un an près ça rapporte encore un peu."},
  quizfilles:     {nom:'Le quiz des filles',        ico:'💬', regle:"Des questions sur Lola et Charlotte : souvenirs, bêtises, petites habitudes… 15 secondes par question, plus tu es rapide, plus ça rapporte."},
  differences:    {nom:'Les 7 différences',         ico:'🔍', regle:"Deux photos du coin du feu presque pareilles : touche les 7 différences. 2 minutes ! Chaque touche au mauvais endroit coûte 3 secondes."},
  cherchetrouve:  {nom:'Cherche et trouve',         ico:'🔎', regle:"Sur la grande photo du coin du feu, trouve les 10 objets demandés le plus vite possible. Fais glisser la photo pour la parcourir. 90 secondes, chaque erreur coûte 3 secondes."},
  traineaufilles: {nom:'Le traîneau des filles',    ico:'🛷', regle:"Lola et Charlotte partent en traîneau ! Touche l'écran pour sauter par-dessus les sapins et ramasse les étoiles. Tiens 45 secondes !"}
};
window.JEUX = J;
})();
