/* ТЦ OMAD — 3D-просмотрщик. Геометрия строится из window.OMAD_MODEL (папка src/data/). three.js r147. */
(function () {
  "use strict";
  var M = window.OMAD_MODEL,
    LV = M.levels;
  var OX = 18.6,
    OZ = 15.5; // центр здания -> начало координат сцены
  var W = M.width,
    D = M.depth;

  /* ---------------- renderer / scene ---------------- */
  var stage = document.getElementById("stage");
  var renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.82;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  stage.appendChild(renderer.domElement);

  var scene = new THREE.Scene();
  scene.background = skyTexture();
  scene.fog = new THREE.Fog(0xdfe6ea, 140, 320);
  var pmrem = new THREE.PMREMGenerator(renderer);
  // окружение для отражений: небо и земля (комнатное окружение давало белые «коробки» в стёклах)
  scene.environment = pmrem.fromScene(
    (function () {
      var es = new THREE.Scene(),
        g = new THREE.SphereGeometry(50, 32, 16),
        c = [],
        p = g.attributes.position;
      for (var i = 0; i < p.count; i++) {
        var y = p.getY(i) / 50,
          col =
            y > 0
              ? new THREE.Color(0x9cc0e0).lerp(new THREE.Color(0x3d6fa8), Math.pow(y, 0.6))
              : new THREE.Color(0x6b6155).lerp(new THREE.Color(0x3a332b), Math.min(1, -y * 3));
        if (y > -0.02 && y < 0.08) col = new THREE.Color(0xe8eef2);
        c.push(col.r * 1.6, col.g * 1.6, col.b * 1.6);
      }
      g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
      es.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
      var sunM = new THREE.Mesh(
        new THREE.SphereGeometry(3, 12, 8),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(12, 11, 9) })
      );
      sunM.position.set(-25, 38, 30);
      es.add(sunM);
      return es;
    })(),
    0.02
  ).texture;

  var camera = new THREE.PerspectiveCamera(38, 1, 0.05, 900);
  var controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.minDistance = 0.1;
  controls.maxDistance = 220;
  controls.screenSpacePanning = true;

  var hemi = new THREE.HemisphereLight(0xdfe9f5, 0x9c8f78, 0.35);
  scene.add(hemi);
  var sun = new THREE.DirectionalLight(0xfff0d8, 1.55);
  sun.position.set(-28, 46, 38);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  var sc = sun.shadow.camera;
  sc.left = -45;
  sc.right = 45;
  sc.top = 45;
  sc.bottom = -45;
  sc.near = 5;
  sc.far = 140;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);
  scene.add(sun.target);
