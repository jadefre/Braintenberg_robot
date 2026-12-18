import { ACT, calculer, dessiner } from './reseau.js';
import { Monde } from './monde.js';
import { etatInitial, pas, lire } from './sim.js';

const $ = id => document.getElementById(id);
const valeur = id => parseFloat($(id).value);
const SLIDERS = ['w-gg', 'w-gd', 'w-dg', 'w-dd', 'b-g', 'b-d'];

let niveaux = [], niv = null, etat = null, enCours = false, page = 0;              // 0 = intro, puis les indices
const monde = new Monde($('canvas_word'));
const ctxReseau = $('canvas_network').getContext('2d');

// progression (localStorage peut être indisponible)
let faits = new Set();
try { faits = new Set(JSON.parse(localStorage.getItem('niveaux_faits') || '[]')); } catch (e) {}
const sauver = () => { try { localStorage.setItem('niveaux_faits', JSON.stringify([...faits])); } catch (e) {} };

// affiche la valeur à côté de chaque curseur
SLIDERS.forEach(id => $(id).addEventListener('input', () => { $(id).nextElementSibling.textContent = $(id).value; }));

// ---------- niveaux ----------
async function chargerNiveaux() {
  const index = await (await fetch('json/index.json')).json();
  niveaux = await Promise.all(index.niveaux.map(async f => (await fetch('json/niveaux/' + f)).json()));
  afficherCarte();
}

function afficherCarte() {
  const ul = $('levels_list'); ul.innerHTML = '';
  niveaux.forEach((n, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'carte-niveau' + (faits.has(n.id) ? ' fait' : '');
    b.innerHTML = `<span class="num">${n.id}</span><span class="nom">${n.titre}</span>${faits.has(n.id) ? '<span class="coche" aria-label="réussi">✓</span>' : ''}`;
    b.addEventListener('click', () => ouvrir(i));
    li.appendChild(b); ul.appendChild(li);
  });
  $('map_screen').hidden = false; $('game_screen').hidden = true;
}

function ouvrir(i) {
  niv = niveaux[i]; niv.index = i;
  $('map_screen').hidden = true; $('game_screen').hidden = false;
  $('current_level').textContent = `Niveau ${niv.id} : ${niv.titre}`;
  const c = niv.controles || {};
  $('groupe-biais').hidden = !c.biais; $('groupe-activation').hidden = !c.activation; $('groupe-cachee').hidden = !c.cachee;
  SLIDERS.forEach(id => { $(id).value = 0; $(id).dispatchEvent(new Event('input')); });
  $('activation-type').value = 'lineaire'; majInfoActivation();
  monde.engine.resize(); monde.charger(niv);
  recommencer(); afficherIntro();
}

function recommencer() {
  enCours = false; etat = etatInitial(niv); monde.maj(etat);
  $('btn_start').disabled = false; $('btn_break').disabled = true; $('btn_break').textContent = 'Pause';
}

// ---------- narration ----------
let frappe;
function narration(titre, texte) {            // le texte s'écrit lettre par lettre
  clearInterval(frappe);
  $('narration-titre').textContent = titre;
  let n = 0; $('narration-texte').textContent = '';
  frappe = setInterval(() => {
    $('narration-texte').textContent = texte.slice(0, ++n);
    if (n >= texte.length) clearInterval(frappe);
  }, 25);
}
function montrer(i) {
  const ind = niv.indices || [];
  page = Math.max(0, Math.min(i, ind.length));
  narration(page ? `Indice ${page} sur ${ind.length}` : niv.titre, page ? ind[page - 1] : niv.intro);
  $('btn_prec').disabled = page === 0;
  $('btn_suiv').disabled = page === ind.length;
}
function afficherIntro() { montrer(0); }

// ---------- réglages ----------
function params() {
  const c = niv.controles || {};
  return { w: { gg: valeur('w-gg'), gd: valeur('w-gd'), dg: valeur('w-dg'), dd: valeur('w-dd') },
  // new : supp           b: c.biais ? [valeur('b-g'), valeur('b-d')] : [0, 0], biaisActif: !!c.biais,
   b: c.biais ? { g: valeur('b-g'), d: valeur('b-d') } : { g: 0, d: 0 }, biaisActif: !!c.biais, // new
  act: c.activation ? $('activation-type').value : 'lineaire' };
}

function majInfoActivation() {
  let p = $('activation-info');
  if (!p) { p = document.createElement('p'); p.id = 'activation-info'; $('groupe-activation').appendChild(p); }
  // new : supp  p.textContent = ACT[$('activation-type').value].info;
  p.textContent = Object.entries(ACT[$('activation-type').value].info).map(([k, v]) => k + ' : ' + v).join(' | '); // new
} // new : vérifie que cette accolade est bien présente
// ---------- boutons ----------
$('btn_start').addEventListener('click', () => {
  if (etat.statut !== 'en_cours') recommencer();
  enCours = true;
  $('btn_start').disabled = true; $('btn_break').disabled = false;
});
$('btn_break').addEventListener('click', () => {
  enCours = !enCours; $('btn_break').textContent = enCours ? 'Pause' : 'Reprendre';
});
$('btn_reset').addEventListener('click', () => { recommencer(); });
$('btn_all_levels').addEventListener('click', () => { enCours = false; afficherCarte(); });
$('btn_indice').addEventListener('click', () => montrer(page + 1));
$('btn_suiv').addEventListener('click', () => montrer(page + 1));
$('btn_prec').addEventListener('click', () => montrer(page - 1));

// ---------- fin de niveau ----------
function fin() {
  enCours = false; $('btn_start').disabled = false; $('btn_break').disabled = true;
  const gagne = etat.statut === 'gagne';
  $('fin-titre').textContent = gagne ? 'Bravo, objectif atteint !' : 'Raté…';
  $('fin-texte').textContent = gagne ? 'Ton réseau de neurones a bien dirigé le robot.' : etat.raison + ' Change les réglages du réseau et réessaie.';
  $('fin-suivant').hidden = !(gagne && niveaux[niv.index + 1]);
  if (gagne) { faits.add(niv.id); sauver(); }
  $('dialogue-fin').showModal();
}
$('fin-rejouer').addEventListener('click', () => { $('dialogue-fin').close(); recommencer(); });
$('fin-suivant').addEventListener('click', () => { $('dialogue-fin').close(); ouvrir(niv.index + 1); });
$('fin-menu').addEventListener('click', () => { $('dialogue-fin').close(); afficherCarte(); });

// ---------- boucle ----------
let avant = performance.now();
monde.engine.runRenderLoop(() => {
  const now = performance.now(), dt = Math.min(0.05, (now - avant) / 1000); avant = now;
  if (niv && etat) {
    const p = params();
    if (enCours && etat.statut === 'en_cours') {
      pas(etat, niv, (a, b) => calculer(p, a, b), dt);
      if (etat.statut !== 'en_cours') fin();
    }
    const [cg, cd] = lire(etat), [vg, vd] = calculer(p, cg, cd);
    $('val-cg').textContent = cg.toFixed(2); $('val-cd').textContent = cd.toFixed(2);
    $('val-mg').textContent = vg.toFixed(2); $('val-md').textContent = vd.toFixed(2);
    dessiner(ctxReseau, p, { cg, cd, vg, vd });
    monde.maj(etat);
  }
  monde.scene.render();
});
// le canvas suit la taille de sa moitié (fenêtre ou texte du bas qui change)
new ResizeObserver(() => monde.engine.resize()).observe($('canvas_word'));

chargerNiveaux().catch(() => {
  $('levels_list').innerHTML = '<li>Impossible de charger les niveaux. Lance le jeu depuis un serveur local (voir le README).</li>';
});