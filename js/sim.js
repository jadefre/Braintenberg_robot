//Le jeu 
 
export const CARTE = { w: 32, h: 28 };   // en unités du monde, pas en pixels
 
//voire ce qu ej egarde
const VMAX = 6, K_VIRAGE = 2.2, RAYON_ROBOT = 0.9, ANGLE_CAPTEUR = 0.6, PORTEE = 20;
export function positionSoleil(niv, t) {
  const s = niv.soleil;
  if (!s) return null;
  // new : supp  return { x: s.x, y: s.y };
  const m = s.mouvement;
  if (m && m.type === 'cercle')
    return { x: m.cx + m.r * Math.cos(m.vitesse * t), z: m.cz + m.r * Math.sin(m.vitesse * t) };
  return { x: s.x, z: s.z };
}
 
export function etatInitial(niv) {
  const r = niv.robot;
  // new : supp  return { x: r.x, z: r.z, theta: (r.cap || 0) ,
  return { x: r.x, z: r.z, theta: (r.cap || 0), t: 0, // new
           statut: 'en_cours', soleil: positionSoleil(niv, 0) };
}
 
 
function valeurCapteur(e, angle) {
  const dx = e.soleil.x - e.x, 
  dz = e.soleil.z - e.z;
  const d = Math.hypot(dx, dz);
  let delta = Math.atan2(dx, dz) - angle; 
  delta = Math.atan2(Math.sin(delta), Math.cos(delta));
  const c = Math.max(0, Math.cos(delta / 1.5));   // champ de vision : ±135°
  return c / (1 + d / PORTEE);               // entre 0 et 1
}
 
// [capteur gauche, capteur droit]
export function lire(e) {
  if (!e.soleil) return [0, 0];
  return [valeurCapteur(e, e.theta - ANGLE_CAPTEUR), valeurCapteur(e, e.theta + ANGLE_CAPTEUR)];
}
 
function toucheMur(e, m) {
  const px = Math.max(m.x - m.l / 2, Math.min(e.x, m.x + m.l / 2));
  const pz = Math.max(m.z - m.h / 2, Math.min(e.z, m.z + m.h / 2));
  return Math.hypot(e.x - px, e.z - pz) < RAYON_ROBOT;
}
 
function verifier(e, niv) {
  if (Math.abs(e.x) > CARTE.w / 2 || Math.abs(e.z) > CARTE.h / 2)
     { e.statut = 'perdu'; 
      e.raison = 'Le robot est sorti de la carte.';
       return; 
 
     }
  if ((niv.murs || []).some(m => toucheMur(e, m))) {
     e.statut = 'perdu';
      e.raison = 'Le robot a touché un mur.'; 
      return;
     }
  const o = niv.objectif;
  let ok = false;
  // new : supp  if (o.type === 'cercle') ok = Math.hypot(e.x - o.x, e.z - o.z) <= o.rayon;
  const pres = (c, r) => Math.hypot(e.x - c.x, e.z - c.z) <= r;
  if (o.forme === 'cercle') ok = pres(o, o.r);
  if (o.type === 'point') ok = pres(o, o.rayon);
  if (o.type === 'soleil') ok = pres(e.soleil, o.rayon);
  if (o.type === 'dos_au_soleil') {
    // écart entre le cap du robot et la direction opposée au soleil
    const d = Math.atan2(e.x - e.soleil.x, e.z - e.soleil.z) - e.theta;
    ok = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) <= o.tolerance * Math.PI / 180;
  }
  
  if (ok) {
     e.statut = 'gagne';
      return; 
    }
  if (e.t >= (niv.duree_max || 40)) {
     e.statut = 'perdu';
      e.raison = "Le temps est écoulé"; 
    }
}
 
// calc(capteurGauche, capteurDroit) → [moteurGauche, moteurDroit], valeurs entre 0 et 1
export function pas(e, niv, calc, dt) {
  if (e.statut !== 'en_cours') return;
  const [cg, cd] = lire(e);
  const [vg, vd] = calc(cg, cd);
  e.theta += (vg - vd) * K_VIRAGE * dt;      // moteur gauche plus rapide → virage à droite
  const v = (vg + vd) / 2 * VMAX;
  e.x += Math.sin(e.theta) * v * dt;
  e.z += Math.cos(e.theta) * v * dt;
  e.t += dt;
  e.soleil = positionSoleil(niv, e.t);
  verifier(e, niv);
}
 