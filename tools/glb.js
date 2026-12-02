new Promise((res, rej) => {
  const V = window.OMAD_VIEW;
  const root = new THREE.Group();
  root.name = "OMAD_Yassaviy57A";
  const names = {
    site: "Участок",
    b: "Подвал (условно)",
    f1: "Этаж 1",
    f2: "Этаж 2",
    roof: "Кровля и свод",
    signs: "Банкомат и киоски (временные)",
    trees: "Деревья",
    plot: "Граница участка (по спутнику)"
  };
  // window.GLB_MODE = 'proj' — выгрузить проект (оригинал + изменения), иначе оригинал
  const proj = window.GLB_MODE === "proj",
    skip = proj ? "r" : "n";
  if (V.setMode) V.setMode(proj ? "proj" : "orig", false); // родные материалы, без подсветки «Что меняется»
  Object.keys(V.groups).forEach((k) => {
    const g = V.groups[k].clone(true);
    g.name = names[k];
    g.visible = true;
    const drop = [];
    g.traverse((o) => {
      if (o.userData && (o.userData.pmode === skip || o.userData.cap)) drop.push(o); // cap — изнанка разреза
    });
    drop.forEach((o) => o.parent.remove(o));
    g.traverse((o) => {
      o.visible = true;
      if (o.userData.unit) {
        const u = o.userData.unit;
        o.name = "Помещение " + u.num + " — " + u.name;
        o.userData = {
          floor: u.floor,
          num: u.num,
          name: u.name,
          area_cadastre_m2: u.area,
          dims: u.dims,
          status: u.status
        };
      } else if (o.userData) o.userData = {};
    });
    root.add(g);
  });
  root.userData = {
    units: "meters",
    axes: "x=восток, y=вверх, z=юг; начало — центр здания",
    source: "OMAD_MODEL " + window.OMAD_MODEL.version,
    variant: proj ? "проект" : "оригинал"
  };
  new THREE.GLTFExporter().parse(
    root,
    (buf) => {
      let b = "";
      const a = new Uint8Array(buf);
      for (let i = 0; i < a.length; i += 0x8000) b += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000));
      res(btoa(b));
    },
    rej,
    { binary: true }
  );
});
