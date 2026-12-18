// le monde 3d = la carte avec le robot, le soleil, les murs et la zone objectif.
//Babylon.js


import { CARTE } from './sim.js';
const B = BABYLON; //Babylon.js


export class Monde {
  constructor(canvas) { // initialisation du monde 3D Babylon.js
    this.engine = new B.Engine(canvas, true); // le moteur Babylon.js

    const s  = this.scene = new B.Scene(this.engine); // la scène 3D Babylon.js
    s.clearColor = new B.Color4(0.72, 0.87, 0.97, 1); // couleur de fond 

    this.camera = new B.ArcRotateCamera('cam', -Math.PI / 2, 1.2, 38, B.Vector3.Zero(),s ); // angle de vue (incliné )Babylon.js
    Object.assign(this.camera, { lowerBetaLimit: 0.01, upperBetaLimit: 1.35,panningSensibility: 0 });// on peut regarder du dessus ou de face, jamais sous la carte
    this.camera.attachControl(canvas, true); // permet de bouger la caméra avec la souris

    this.ambiance = new B.HemisphericLight('ambiance', new B.Vector3(0, 1, 0), s);// lumière ambiante
    this.lumiere = new B.PointLight('soleil', new B.Vector3(0, 3, 0), s); // la lumière qui vient du soleil 
    this.lumiere.diffuse = new B.Color3(1, 0.85, 0.4); // couleur de la lumière 
    this.lumiere.range = 45; // portée de la lumière 

    this.ombres = new B.ShadowGenerator(1024, this.lumiere);//générateur d'ombres du soleil

    const sol = B.MeshBuilder.CreateGround('sol', { width: CARTE.w * 8, height: CARTE.h * 8 }, s); //le sol
    sol.material = this.matiere('#f8d3c0'); //couleur du sol 
    sol.receiveShadows = true; // le sol recoit les ombres 

    this.dyn = [];// les objets dynamiques (robot, soleil, murs, objectif)
  }

  matiere(couleur, alpha = 1) { // crée un matériau 
    const m = new B.StandardMaterial('mat', this.scene);
    m.diffuseColor = B.Color3.FromHexString(couleur);
    m.alpha = alpha;
    return m;
  }


  charger(niv) { //remplir le monde avec un niveau (robot, soleil, murs, objectif)
    const s = this.scene;
    this.dyn.forEach(n => n.dispose(false, true)); // supprimer les objets dynamiques précédents
    this.dyn = [];// réinitialiser la liste des objets dynamiques
    this.ombres.getShadowMap().renderList.length = 0; // vider la liste des objets qui projettent des ombres
    const ajoute = n => { this.dyn.push(n); return n; };

    const image = this.fond.material;
    if (image.diffuseTexture) image.diffuseTexture.dispose();
    image.diffuseTexture = new B.Texture('img/' + (niv.image || 'circuit.png'), s);

    // robot : une voiture de rallye (l'avant est vers +z)
    const robot = this.robot = ajoute(new B.TransformNode('robot', s));
    const piece = (mesh, couleur, x, y, z) => {
      mesh.material = this.matiere(couleur); mesh.parent = robot; mesh.position.set(x, y, z);
      this.ombres.addShadowCaster(mesh); return mesh;
    };
    const boite = (l, h, p, couleur, x, y, z) =>
      piece(B.MeshBuilder.CreateBox('b', { width: l, height: h, depth: p }, s), couleur, x, y, z);
    boite(1.2, 0.4, 2, '#ea0909', 0, 0, 0);           // carrosserie
    boite(1, 0.32, 0.9, '#471b21', 0, 0.36, -0.15);   // vitres
    boite(1.04, 0.1, 0.75, '#ffffff', 0, 0.57, -0.2); // toit
    boite(0.3, 0.02, 0.7, '#ffffff', 0, 0.21, 0.65);  // bande du capot
    boite(1.3, 0.08, 0.3, '#ffffff', 0, 0.45, -0.95); // aileron
    for (const x of [-0.45, 0.45]) {
      boite(0.08, 0.25, 0.08, '#ea0909', x, 0.3, -0.95);
      boite(0.25, 0.14, 0.05, '#fff3b0', x * 0.85, 0.05, 1.01); // phares
    }
    for (const x of [-0.65, 0.65]) for (const z of [-0.65, 0.65]) {
      const roue = piece(B.MeshBuilder.CreateCylinder('roue', { diameter: 0.7, height: 0.3 }, s), '#2b2b2b', x, -0.2, z);
      roue.rotation.z = Math.PI / 2;
    }
    robot.position.y = 0.55;

    // soleil
    this.soleil = null; // par defaut il n'y a pas de soleil 
    if (niv.soleil) { // si le soleil est présent dans le niveau
      this.soleil = ajoute(B.MeshBuilder.CreateSphere('soleil', { diameter: 1.8 }, s)); // le soleil est une sphère 
      this.soleil.material = this.matiere('#fe9202', 1); // couleur du soleil (jaune)
      this.soleil.position.y = 3;
      this.soleil.material.emissiveColor = B.Color3.FromHexString('#fe9202');
    }
    this.lumiere.setEnabled(!!niv.soleil);
    this.ambiance.intensity = niv.soleil ? 0.8 : 0.95;
    this.lumiere.intensity = 0.4;

    // murs
    for (const m of niv.murs || []) {
      const b = ajoute(B.MeshBuilder.CreateBox('mur', { width: m.l, depth: m.h, height: 1.6 }, s));
      b.material = this.matiere('#471b21');
      b.position.set(m.x, 0.8, m.z);
      this.ombres.addShadowCaster(b);
    }

    // objectif 
    const o = niv.objectif;

    this.cible = null; // zone d'arrivée qui suit le soleil
    const rayon = o.forme === 'cercle' ? o.r : o.rayon; // pas de zone pour "dos_au_soleil"
    if (rayon) {
      const d = ajoute(B.MeshBuilder.CreateCylinder('objectif', { diameter: rayon * 2, height: 0.05 }, s));
      d.material = this.matiere(o.position === 'out' ? '#dc773d' : '#0fbfa2', 0.9);
      d.position.set(o.x || 0, 0.04, o.z || 0);
      if (o.type === 'soleil') this.cible = d;
    }
  }

  maj(e) { // mise à jour en direct des positions des objets mobiles( robot et soleil )
    this.robot.position.x = e.x; // position horizontale du robot
    this.robot.position.z = e.z; // position verticale du robot
    this.robot.rotation.y = e.theta; // cap du robot
    if (this.soleil && e.soleil) { // si le soleil est présent dans le niveau
      this.soleil.position.x = e.soleil.x; // position horizontale du soleil
      this.soleil.position.z = e.soleil.z; // position verticale du soleil
      this.lumiere.position.set(e.soleil.x, 3, e.soleil.z); // position de la lumière (qui vient du soleil)
      if (this.cible) this.cible.position.set(e.soleil.x, 0.04, e.soleil.z);
    }
  }
}