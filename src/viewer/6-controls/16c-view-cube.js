
  /* ---------- кубик видов (вместо компаса) ----------
     Кубик слева внизу (на телефоне — справа) поворачивается вместе с камерой: видно, откуда мы смотрим.
     Стороны — кнопки с data-view (Фасад, Сзади, Запад, Восток, Сверху): нажатие — подлёт к виду с этой
     стороны, их подключает 17-buttons-loop.js. Кольцо под кубиком — стороны света, красная «С» — север.
     Поворот: matrix3d = S·R·S, где R — поворот камеры (мир → камера), S отражает ось y (на странице она вниз). */
  var cubeIn = $("cube-in"),
    cubeM = new THREE.Matrix4(),
    cubeKey = "";
  function updateCube() {
    cubeM.extractRotation(camera.matrixWorldInverse);
    var e = cubeM.elements,
      s = [];
    for (var i = 0; i < 16; i++) {
      var flip = (i >> 2 === 1) !== ((i & 3) === 1); // столбец или строка y, но не оба
      s.push((flip ? -e[i] : e[i]).toFixed(4));
    }
    var k = s.join(",");
    if (k !== cubeKey) {
      cubeKey = k;
      cubeIn.style.transform = "matrix3d(" + k + ")";
    }
  }
