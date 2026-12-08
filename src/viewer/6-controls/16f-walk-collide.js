
  /* ---------------- ходьба внутри: стены, стёкла и пол под ногами ----------------
     Ходьба «щупает» модель лучами: вниз — где пол (так идём по ступеням и пандусам), вперёд на уровне колен
     и груди — нет ли стены или стекла (тогда скользим вдоль неё или стоим). Лучей много в каждом кадре,
     поэтому треугольники модели один раз раскладываются по клеткам 1,5 × 1,5 м (вид сверху), и луч
     проверяет только свои клетки. Не мешают: двери (через них проходим), деревья, граница участка,
     подсветка помещений, срезанное «Разрезом» и всё, что сейчас скрыто (другие этажи, слои). */
  var COL = null,
    COL_CELL = 1.5,
    COL_GROUPS = ["b", "f1", "f2", "roof", "site", "signs"],
    WALK_EYE = 1.65, // глаза над полом, м
    WALK_STEP = 0.45, // выше этого — уже не ступень, а стена
    WALK_DROP = 1.25, // ниже этого не спрыгиваем: край площадки, проём
    WALK_RAD = 0.3, // «толщина» человека: ближе к стене не подходим
    colP = new THREE.Vector3();
  function colMeshes() {
    var list = [];
    COL_GROUPS.forEach(function (k) {
      groups[k].traverse(function (o) {
        if (o.isMesh && !o.userData.unit && !o.userData.cap && o.material !== MAT.bsmt) list.push(o);
      });
    });
    return list;
  }
  function colDoor(p) {
    // часть двери — сквозь неё проходим; порог (по нему идём) и перемычка остаются
    if (!p || /порог|перемычк/i.test(p.name)) return false;
    var e = p.el ? p.el.name : "";
    if (/^(дверь|полотно двери|стекло двери)/i.test(p.name)) return true;
    return /двер|вход в магазин/i.test(e) && !/витрин|шкаф|арка|кровля|лестниц|щек|грань|букв/i.test(e);
  }
  function colBuild(list) {
    var tri = [],
      own = [],
      cells = {},
      v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    list.forEach(function (m, mi) {
      m.updateMatrixWorld(true);
      var g = m.geometry,
        pos = g.attributes.position,
        idx = g.index,
        pid = g.attributes.pid,
        n = idx ? idx.count : pos.count,
        solo = m.userData.pid != null ? DET.parts[m.userData.pid] : null;
      for (var i = 0; i + 2 < n; i += 3) {
        if (colDoor(solo || (pid ? DET.parts[pid.getX(idx ? idx.getX(i) : i)] : null))) continue;
        for (var k = 0; k < 3; k++)
          v[k].fromBufferAttribute(pos, idx ? idx.getX(i + k) : i + k).applyMatrix4(m.matrixWorld);
        var t = own.length,
          x0 = Math.floor(Math.min(v[0].x, v[1].x, v[2].x) / COL_CELL),
          x1 = Math.floor(Math.max(v[0].x, v[1].x, v[2].x) / COL_CELL),
          z0 = Math.floor(Math.min(v[0].z, v[1].z, v[2].z) / COL_CELL),
          z1 = Math.floor(Math.max(v[0].z, v[1].z, v[2].z) / COL_CELL);
        tri.push(v[0].x, v[0].y, v[0].z, v[1].x, v[1].y, v[1].z, v[2].x, v[2].y, v[2].z);
        own.push(mi);
        for (var ix = x0; ix <= x1; ix++)
          for (var iz = z0; iz <= z1; iz++) (cells[ix + "," + iz] = cells[ix + "," + iz] || []).push(t);
      }
    });
    // проём двери: стекло или стена позади полотна в его пределах тоже не мешают (на 0,3 м шире — для плеч)
    var doors = new Map();
    DET.parts.forEach(function (p) {
      if (!p || !p.bb || p.bb.isEmpty() || !colDoor(p)) return;
      var k = p.el || p;
      if (!doors.has(k)) doors.set(k, new THREE.Box3());
      doors.get(k).union(p.bb);
    });
    COL = {
      list: list,
      tri: new Float32Array(tri),
      own: own,
      cells: cells,
      vis: [],
      seen: new Int32Array(own.length),
      q: 0,
      doors: Array.from(doors.values()).map(function (b) {
        return b.expandByVector(new THREE.Vector3(0.3, 0, 0.3));
      })
    };
  }
  function inDoor(p) {
    for (var i = 0; i < COL.doors.length; i++) if (COL.doors[i].containsPoint(p)) return true;
    return false;
  }
  function colReady() {
    // раскладка один раз (заново — только если в модели стало больше или меньше объектов); видимость — каждый раз
    var list = colMeshes();
    if (!COL || COL.list.length !== list.length) colBuild(list);
    COL.vis = COL.list.map(function (m) {
      for (var o = m; o; o = o.parent) if (!o.visible) return false;
      return true;
    });
  }
  function triHit(T, j, ox, oy, oz, dx, dy, dz, far) {
    // луч и треугольник (Мёллер — Трумбор), с обеих сторон; расстояние или -1
    var ax = T[j + 3] - T[j],
      ay = T[j + 4] - T[j + 1],
      az = T[j + 5] - T[j + 2],
      bx = T[j + 6] - T[j],
      by = T[j + 7] - T[j + 1],
      bz = T[j + 8] - T[j + 2],
      px = dy * bz - dz * by,
      py = dz * bx - dx * bz,
      pz = dx * by - dy * bx,
      det = ax * px + ay * py + az * pz;
    if (det > -1e-9 && det < 1e-9) return -1;
    var inv = 1 / det,
      sx = ox - T[j],
      sy = oy - T[j + 1],
      sz = oz - T[j + 2],
      u = (sx * px + sy * py + sz * pz) * inv;
    if (u < 0 || u > 1) return -1;
    var qx = sy * az - sz * ay,
      qy = sz * ax - sx * az,
      qz = sx * ay - sy * ax,
      w = (dx * qx + dy * qy + dz * qz) * inv;
    if (w < 0 || u + w > 1) return -1;
    var t = (bx * qx + by * qy + bz * qz) * inv;
    return t >= 0 && t <= far ? t : -1;
  }
  function colRay(ox, oy, oz, dx, dy, dz, far) {
    // ближайшая преграда на луче: { t — расстояние, nx, nz — куда смотрит поверхность } или null
    var C = COL,
      x0 = Math.floor(Math.min(ox, ox + dx * far) / COL_CELL),
      x1 = Math.floor(Math.max(ox, ox + dx * far) / COL_CELL),
      z0 = Math.floor(Math.min(oz, oz + dz * far) / COL_CELL),
      z1 = Math.floor(Math.max(oz, oz + dz * far) / COL_CELL),
      best = -1,
      bi = -1;
    C.q++;
    for (var ix = x0; ix <= x1; ix++)
      for (var iz = z0; iz <= z1; iz++) {
        var cell = C.cells[ix + "," + iz];
        if (!cell) continue;
        for (var n = 0; n < cell.length; n++) {
          var t = cell[n];
          if (C.seen[t] === C.q) continue;
          C.seen[t] = C.q;
          if (!C.vis[C.own[t]]) continue;
          var h = triHit(C.tri, t * 9, ox, oy, oz, dx, dy, dz, far);
          if (h < 0 || (best >= 0 && h >= best)) continue;
          colP.set(ox + dx * h, oy + dy * h, oz + dz * h);
          if (cut.on && cutAway(colP)) continue; // срезано
          if (!dy && inDoor(colP)) continue; // в проёме двери
          best = h;
          bi = t;
        }
      }
    if (bi < 0) return null;
    var T = C.tri,
      j = bi * 9,
      ax = T[j + 3] - T[j],
      ay = T[j + 4] - T[j + 1],
      az = T[j + 5] - T[j + 2],
      bx = T[j + 6] - T[j],
      by = T[j + 7] - T[j + 1],
      bz = T[j + 8] - T[j + 2];
    return { t: best, nx: ay * bz - az * by, nz: ax * by - ay * bx };
  }
  function floorUnder(x, y, z, far) {
    // высота первой поверхности под точкой (не глубже far) или null
    var h = colRay(x, y, z, 0, -1, 0, far);
    return h ? y - h.t : null;
  }
  function wallAhead(x, feet, z, m) {
    // стена на пути: лучи на уровне колен и груди, из середины и с боков «плеч»
    var len = Math.hypot(m.x, m.z);
    if (len < 1e-7) return null;
    var dx = m.x / len,
      dz = m.z / len,
      best = null;
    [0.55, 1.2].forEach(function (h) {
      [-0.8, 0, 0.8].forEach(function (s) {
        var hit = colRay(x - dz * s * WALK_RAD, feet + h, z + dx * s * WALK_RAD, dx, 0, dz, len + WALK_RAD);
        if (hit && hit.t > 0.04 && (!best || hit.t < best.t)) best = hit; // совсем вплотную — выпускаем
      });
    });
    return best;
  }
  function walkMove(m) {
    // m — шаг по горизонтали (меняется: вдоль стены или 0). Ответ: { moved, feet — высота пола после шага }
    colReady();
    var c = camera.position,
      feet = floorUnder(c.x, c.y, c.z, 6); // пол прямо под глазами
    if (feet === null) return { moved: true, feet: null }; // под ногами пусто (над небом) — просто идём
    var hit = wallAhead(c.x, feet, c.z, m);
    if (hit) {
      var nl = Math.hypot(hit.nx, hit.nz);
      if (nl < 1e-9) m.set(0, 0, 0);
      else {
        // скользим вдоль стены: убираем часть шага, которая идёт в стену
        var nx = hit.nx / nl,
          nz = hit.nz / nl,
          d = m.x * nx + m.z * nz;
        m.x -= nx * d;
        m.z -= nz * d;
        if (wallAhead(c.x, feet, c.z, m)) m.set(0, 0, 0);
      }
    }
    if (!m.x && !m.z) return { moved: false, feet: feet };
    var top = feet + WALK_STEP + 0.05,
      next = floorUnder(c.x + m.x, top, c.z + m.z, top - feet + WALK_DROP);
    if (next === null) return { moved: false, feet: feet }; // впереди обрыв или проём — стоим
    return { moved: true, feet: next };
  }
