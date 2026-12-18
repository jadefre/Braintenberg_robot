// le réseau de neurones = les neurones, les conexions , les poids , les fonctions d'activation et les biais.

//fonctions d'activation disponibles
export const ACT = {
  lineaire: { f: x=>x, info: {"Entrée":"R", "Formule":"f(x) = x", "Sortie":"R" } },
  relu:     { f: x => Math.max(0, x), info: {"Entrée":"R", "Formule":"f(x) = max(0 ; x)", "Sortie":"[0 ; +∞[" } },
  sigmoide: { f: x => 1 / (1 + Math.exp(-x)), info: {"Entrée":"R", "Formule":"f(x) = 1 / (1 + e^(−x))", "Sortie":"]0 ; 1[" } },
};

// calculer les sorties du réseau de neurones à partir des paramètres et des entrées
export function calculer(par, cg, cd) {
  const f = ACT[par.act].f;
  return [f(cg * par.w.gg + cd * par.w.dg + par.b.g), f(cg * par.w.gd + cd * par.w.dd + par.b.d)];
}

// dessiner le réseau de neurones 
export function dessiner(ctx, par, m) {
  const { width: W, height: H } = ctx.canvas;
  ctx.clearRect(0, 0, W, H);
  const pos={"xi": 70, "xo": W - 70, "yd": H * 0.3, "yg": H * 0.7};
  const { xi, xo, yd, yg } = pos; // new

  //neurones
  const noeud = (x, y, v, nom) => {
    ctx.beginPath(); 
    ctx.arc(x, y, 26, 0, 7);
    ctx.fillStyle = '#ffffff'; 
    ctx.fill();
    ctx.lineWidth = 2; 
    ctx.strokeStyle = '#fe9202'; 
    ctx.stroke();
    ctx.font = '800 14px Nunito, sans-serif'; 
    ctx.textAlign = 'center';
    ctx.fillStyle = '#471b21'; 
    ctx.fillText(v.toFixed(2), x, y + 5);
    ctx.fillText(nom, x, y + 44);
  };
  noeud(xi, yg, m.cg, 'capteur gauche');
  noeud(xi, yd, m.cd, 'capteur droit');
  noeud(xo, yg, m.vg, 'moteur gauche'); 
  noeud(xo, yd, m.vd, 'moteur droit');
    
  //arcs
  // new : supp  for (const (id,depart,arrivée )of {
  // new : supp    "gg":((pos.xi, pos.yg),(pos.xo, pos.yg)),
  // new : supp    "gd":((pos.xi, pos.yg),(pos.xo, pos.yd)),
  // new : supp    "dd":((pos.xi, pos.yd),(pos.xo, pos.yd)),
  // new : supp    "dg":((pos.xi, pos.yd),(pos.xo, pos.yg))
  // new : supp  })
  for (const [k, depart, arrivee] of [ // new
    ["gg", [xi, yg], [xo, yg]], // new
    ["gd", [xi, yg], [xo, yd]], // new
    ["dd", [xi, yd], [xo, yd]], // new
    ["dg", [xi, yd], [xo, yg]]  // new
  ]) { // new
    const w = par.w[k];
    ctx.beginPath(); 
    // new : supp    ctx.moveTo(depart); 
    // new : supp    ctx.lineTo(arrivée);
    ctx.moveTo(depart[0], depart[1]); // new
    ctx.lineTo(arrivee[0], arrivee[1]); // new
    ctx.lineWidth = 1 + Math.abs(w) * 5; // plus le poids est grand, plus la ligne est épaisse
    // new : supp    ctx.strokeStyle = Math.abs(w)  (w > 0 ? '#4cff82' : '#ff7a6b');
    ctx.strokeStyle = w > 0 ? '#0fbfa2' : w < 0 ? '#ea0909' : '#eedbe1';
    ctx.stroke();

    // new : supp    const lx = xi + (xo - xi) * 0.3, 
    // new : supp    ly = yd + (yd - yg) * 0.3;
    const lx = depart[0] + (arrivee[0] - depart[0]) * 0.3, // new
    ly = depart[1] + (arrivee[1] - depart[1]) * 0.3; // new
    ctx.fillStyle = '#471b21'; 
    ctx.textAlign = 'center';
    ctx.fillText(w.toFixed(1), lx, ly - 8);
  }

  //biais
  // new : supp  if (p.biaisActif) {
  if (par.biaisActif) { // new
    ctx.fillStyle = '#7b5ea7'; 
    // new : supp    ctx.fillText('biais ' + p.b.g.toFixed(2), xo, yg - 36);
    // new : supp    ctx.fillText('biais ' + p.b.d.toFixed(2), xo, yd - 36);
    ctx.fillText('biais ' + par.b.g.toFixed(2), xo, yg - 36); // new
    ctx.fillText('biais ' + par.b.d.toFixed(2), xo, yd - 36); // new
  }
}