  /* ---------------- textures ---------------- */
  function canvasTex(size, draw, repeatSRGB, h) {
    var c = document.createElement("canvas");
    c.width = size;
    c.height = h || size;
    var g = c.getContext("2d");
    draw(g, size, h || size);
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
    if (repeatSRGB !== false) t.encoding = THREE.sRGBEncoding;
    return t;
  }
  function noise(g, s, a, n, h) {
    for (var i = 0; i < n; i++) {
      var v = (Math.random() * 255) | 0;
      g.fillStyle = "rgba(" + v + "," + v + "," + v + "," + a + ")";
      g.fillRect(Math.random() * s, Math.random() * (h || s), 2, 2);
    }
  }
  // облицовка: штукатурка с крошкой и горизонтальными V-швами; текстура = 0,92 × 0,92 м (шаг швов по фото 19.11.2026)
  var COURSE = LV.course || 0.92,
    CB = LV.courseBase || 0.08;
  var texStone = canvasTex(512, function (g, s) {
    g.fillStyle = "#ece7dd";
    g.fillRect(0, 0, s, s);
    noise(g, s, 0.05, 14000);
    var r = Math.round(s * (1 - ((CB / COURSE) % 1)));
    g.fillStyle = "rgba(78,70,62,0.62)";
    g.fillRect(0, r - 5, s, 9);
    g.fillStyle = "rgba(255,255,255,0.35)";
    g.fillRect(0, r + 4, s, 2);
  });
  var texMarble = canvasTex(512, function (g, s) {
    g.fillStyle = "#cfcdc8";
    g.fillRect(0, 0, s, s);
    noise(g, s, 0.06, 9000);
    g.strokeStyle = "rgba(90,90,96,.18)";
    g.lineWidth = 2;
    for (var i = 0; i < 14; i++) {
      g.beginPath();
      var x = Math.random() * s;
      g.moveTo(x, 0);
      g.bezierCurveTo(x + 60, s * 0.3, x - 50, s * 0.6, x + 30, s);
      g.stroke();
    }
    g.strokeStyle = "rgba(60,60,60,.35)";
    g.lineWidth = 3;
    g.strokeRect(0, 0, s, s);
    g.beginPath();
    g.moveTo(0, s / 2);
    g.lineTo(s, s / 2);
    g.stroke();
  });
  var texPave = canvasTex(512, function (g, s) {
    var cols = ["#bdbab5", "#b1aea9", "#cbc8c2", "#b7b4ae", "#c4c1bb", "#d6d3cd"];
    g.fillStyle = "#bdbab5";
    g.fillRect(0, 0, s, s);
    for (var y = 0; y < s; y += 32)
      for (var x = -64; x < s; x += 64) {
        g.fillStyle = cols[(Math.random() * cols.length) | 0];
        g.fillRect(x + ((y / 32) % 2) * 32, y, 64, 32);
      }
    g.strokeStyle = "rgba(60,60,60,.12)";
    g.lineWidth = 1.5;
    for (var y2 = 0; y2 <= s; y2 += 32) {
      g.beginPath();
      g.moveTo(0, y2);
      g.lineTo(s, y2);
      g.stroke();
    }
    noise(g, s, 0.05, 6000);
  });
  var texPaveRed = canvasTex(256, function (g, s) {
    g.fillStyle = "#a98276";
    g.fillRect(0, 0, s, s);
    for (var y = 0; y < s; y += 16)
      for (var x = 0; x < s; x += 32) {
        g.fillStyle = "rgba(" + ((150 + Math.random() * 40) | 0) + "," + ((105 + Math.random() * 20) | 0) + ",95,.55)";
        g.fillRect(x + ((y / 16) % 2) * 16 + 1, y + 1, 30, 14);
      }
    noise(g, s, 0.07, 3000);
  });
  var texTile = canvasTex(256, function (g, s) {
    g.fillStyle = "#c9c7c2";
    g.fillRect(0, 0, s, s);
    noise(g, s, 0.05, 4000);
    g.strokeStyle = "rgba(80,80,80,.25)";
    g.lineWidth = 2;
    g.strokeRect(1, 1, s - 2, s - 2);
  });
  var texAsph = canvasTex(256, function (g, s) {
    g.fillStyle = "#56595c";
    g.fillRect(0, 0, s, s);
    noise(g, s, 0.12, 9000);
  });
  var texGrass = canvasTex(256, function (g, s) {
    g.fillStyle = "#8b8a5c";
    g.fillRect(0, 0, s, s);
    for (var i = 0; i < 6000; i++) {
      g.fillStyle = "rgba(" + ((100 + Math.random() * 60) | 0) + "," + ((105 + Math.random() * 40) | 0) + ",60,.5)";
      g.fillRect(Math.random() * s, Math.random() * s, 2, 3);
    }
  });
  var texFloor = canvasTex(512, function (g, s) {
    g.fillStyle = "#e4e0d8";
    g.fillRect(0, 0, s, s);
    noise(g, s, 0.04, 8000);
    g.strokeStyle = "rgba(110,100,90,.22)";
    g.lineWidth = 2;
    for (var i = 0; i <= 4; i++) {
      g.beginPath();
      g.moveTo((i * s) / 4, 0);
      g.lineTo((i * s) / 4, s);
      g.stroke();
      g.beginPath();
      g.moveTo(0, (i * s) / 4);
      g.lineTo(s, (i * s) / 4);
      g.stroke();
    }
  });
  var texHatch = canvasTex(128, function (g, s) {
    g.fillStyle = "#fff";
    g.fillRect(0, 0, s, s);
    g.strokeStyle = "rgba(0,0,0,.28)";
    g.lineWidth = 10;
    for (var i = -s; i < 2 * s; i += 32) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + s, s);
      g.stroke();
    }
  });
  var texGravel = canvasTex(256, function (g, s) {
    g.fillStyle = "#b9b3a8";
    g.fillRect(0, 0, s, s);
    for (var i = 0; i < 7000; i++) {
      var v = (120 + Math.random() * 110) | 0;
      g.fillStyle = "rgba(" + v + "," + (v - 4) + "," + (v - 10) + ",.8)";
      g.fillRect(Math.random() * s, Math.random() * s, 2 + Math.random() * 3, 2 + Math.random() * 2);
    }
  });
  var texHedge = canvasTex(256, function (g, s) {
    g.fillStyle = "#2d4a26";
    g.fillRect(0, 0, s, s);
    for (var i = 0; i < 9000; i++) {
      g.fillStyle = "rgba(" + ((40 + Math.random() * 50) | 0) + "," + ((80 + Math.random() * 70) | 0) + ",40,.6)";
      g.fillRect(Math.random() * s, Math.random() * s, 3, 3);
    }
  });
  // плитка «зигзаг» восточной террасы: серые и светлые полосы ёлочкой — фото 1226/1227
  var texZig = canvasTex(256, function (g, s) {
    g.fillStyle = "#c9c8c4";
    g.fillRect(0, 0, s, s);
    for (var y = -s; y < 2 * s; y += 64) {
      g.fillStyle = "#8f9092";
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(s / 2, y + 64);
      g.lineTo(s, y);
      g.lineTo(s, y + 32);
      g.lineTo(s / 2, y + 96);
      g.lineTo(0, y + 32);
      g.closePath();
      g.fill();
    }
    g.strokeStyle = "rgba(40,40,40,.18)";
    g.lineWidth = 1;
    for (var x = 0; x <= s; x += 32) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, s);
      g.stroke();
    }
    noise(g, s, 0.05, 4000);
  });
  function skyTexture() {
    var c = document.createElement("canvas");
    c.width = 4;
    c.height = 256;
    var g = c.getContext("2d");
    var gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, "#7fa7cc");
    gr.addColorStop(0.55, "#c7d9e6");
    gr.addColorStop(1, "#eef0ec");
    g.fillStyle = gr;
    g.fillRect(0, 0, 4, 256);
    var t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    return t;
  }
