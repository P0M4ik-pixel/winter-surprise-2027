/* ==========================================================================
   Top_NG_Site — шары
   Посадка и размеры: MiniMax. Цвета, отделка и гравировка: Sonnet.
   Плюс три бело-голубых цвета. Модуль не зависит от конкретной ёлки:
   ему передаются treeHeight и treeRadius(y).
   ========================================================================== */
(function (global) {
  'use strict';

  var FONT = '"Great Vibes","Segoe Script","Brush Script MT",cursive';
  var ENGRAVE = ['#f7f0df', '#e8c98a', '#d9e2ee'];
  var DARK_ENGRAVE = '#1c3350';

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function mkCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  function create(THREE, opts) {
    var phrases = opts.phrases;
    var colors = opts.colors;
    var types = opts.types;
    var count = opts.count;
    var quality = opts.quality === 'low' ? 'low' : 'high';
    var treeHeight = opts.treeHeight;
    var treeRadius = opts.treeRadius;
    var renderer = opts.renderer || null;
    var rng = mulberry32(777333);

    var TEX_W = quality === 'high' ? 512 : 256;
    var TEX_H = TEX_W / 2;
    var measureCtx = mkCanvas(8, 8).getContext('2d');
    var layoutCache = {};
    var bumpCache = {};
    var colorCache = {};
    var glitterTex = null;

    function anisotropy() {
      try {
        return renderer && renderer.capabilities
          ? Math.min(4, renderer.capabilities.getMaxAnisotropy())
          : 1;
      } catch (e) { return 1; }
    }

    function layoutPhrase(idx) {
      if (layoutCache[idx]) return layoutCache[idx];
      var text = phrases[idx];
      var words = text.split(' ');
      var cands = [[text]];
      for (var i = 1; i < words.length; i++) {
        cands.push([words.slice(0, i).join(' '), words.slice(i).join(' ')]);
      }
      var best = null;
      measureCtx.font = '100px ' + FONT;
      for (var c = 0; c < cands.length; c++) {
        var lines = cands[c];
        var widest = 0;
        for (var l = 0; l < lines.length; l++) {
          widest = Math.max(widest, measureCtx.measureText(lines[l]).width);
        }
        var maxFont = TEX_H * 0.35;
        var s = Math.min(maxFont, (TEX_W * 0.80) / widest * 100, maxFont / (lines.length * 1.15));
        if (!best || s > best.size + 0.5) best = { lines: lines, size: s };
      }
      layoutCache[idx] = best;
      return best;
    }

    function drawLines(g, layout, fn) {
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = Math.round(layout.size) + 'px ' + FONT;
      g.lineJoin = 'round';
      var lh = layout.size * 1.12;
      var y0 = TEX_H / 2 - (layout.lines.length - 1) * lh / 2 + layout.size * 0.04;
      for (var i = 0; i < layout.lines.length; i++) {
        fn(layout.lines[i], TEX_W / 2, y0 + i * lh);
      }
    }

    function getBump(idx) {
      if (bumpCache[idx]) return bumpCache[idx];
      var layout = layoutPhrase(idx);
      var c = mkCanvas(TEX_W, TEX_H);
      var g = c.getContext('2d');
      g.fillStyle = '#ffffff';
      g.fillRect(0, 0, TEX_W, TEX_H);
      g.shadowColor = '#000';
      g.shadowBlur = 5;
      g.fillStyle = '#000';
      g.strokeStyle = '#000';
      g.lineWidth = Math.max(2, layout.size * 0.03);
      drawLines(g, layout, function (ln, x, y) {
        g.strokeText(ln, x, y);
        g.fillText(ln, x, y);
        g.fillText(ln, x, y);
      });
      var t = new THREE.CanvasTexture(c);
      t.anisotropy = anisotropy();
      bumpCache[idx] = t;
      return t;
    }

    function getColorMap(idx, base, eng) {
      var key = idx + '|' + base + '|' + eng + '@' + TEX_W;
      if (colorCache[key]) return colorCache[key];
      var layout = layoutPhrase(idx);
      var c = mkCanvas(TEX_W, TEX_H);
      var g = c.getContext('2d');
      g.fillStyle = base;
      g.fillRect(0, 0, TEX_W, TEX_H);
      drawLines(g, layout, function (ln, x, y) {
        g.fillStyle = 'rgba(255,255,255,0.30)';
        g.fillText(ln, x + 1.6, y + 1.6);
        g.fillStyle = 'rgba(0,0,25,0.6)';
        g.fillText(ln, x - 1.4, y - 1.4);
        g.strokeStyle = eng;
        g.lineWidth = Math.max(1.4, layout.size * 0.02);
        g.strokeText(ln, x, y);
        g.fillStyle = eng;
        g.fillText(ln, x, y);
      });
      var t = new THREE.CanvasTexture(c);
      t.encoding = THREE.sRGBEncoding;
      t.anisotropy = anisotropy();
      colorCache[key] = t;
      return t;
    }

    /* Глиттер: мелкие блёстки на тёмном фоне — bump + emissive для шестого типа шаров. */
    function getGlitterTexture() {
      if (glitterTex) return glitterTex;
      var size = quality === 'high' ? 256 : 128;
      var w = size, h = Math.max(64, Math.round(size / 2));
      var c = mkCanvas(w, h);
      var g = c.getContext('2d');
      var rngG = mulberry32(90210);
      g.fillStyle = '#000000';
      g.fillRect(0, 0, w, h);
      var n = Math.round(w * 1.7);
      for (var i = 0; i < n; i++) {
        var x = rngG() * w, y = rngG() * h;
        var r = Math.max(0.8, h * 0.012 * (0.4 + rngG() * 1.6));
        var v = 140 + Math.floor(rngG() * 115);
        g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.95)';
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      }
      var t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(3, 2);
      t.anisotropy = anisotropy();
      glitterTex = t;
      return t;
    }

    var group = new THREE.Group();
    var meshes = [];
    var decorative = 0;
    var engraved = count;

    var shortList = phrases.map(function (p, i) { return i; }).sort(function (a, b) {
      return phrases[a].length - phrases[b].length || a - b;
    });

    var assign = [];
    var i;
    for (i = 0; i < Math.min(phrases.length, engraved); i++) { assign.push(i); }
    for (i = phrases.length; i < engraved; i++) {
      assign.push(shortList[(i - phrases.length) % shortList.length]);
    }

    var placed = [];
    var margin = 0.05;
    var yLow = 0.58;

    var specs = [];
    for (i = 0; i < count; i++) {
      var idx0 = assign[i];
      var phrase0 = idx0 >= 0 ? phrases[idx0] : null;
      var len0 = phrase0 ? phrase0.length : 12;
      var radius0 = phrase0
        ? (0.122 + Math.min(len0, 30) * 0.0030 + (rng() - 0.5) * 0.014)
        : (0.122 + rng() * 0.070);
      specs.push({ idx: idx0, phrase: phrase0, radius: radius0 });
    }
    specs.sort(function (a, b) { return b.radius - a.radius; });

    for (i = 0; i < count; i++) {
      var spec = specs[i];
      var idx = spec.idx;
      var phrase = spec.phrase;
      var radius = spec.radius;

      var yTop = treeHeight - 0.7;
      while (yTop > 1.1 && treeRadius(yTop) < radius + 0.22) { yTop -= 0.06; }

      var t = count > 1 ? i / (count - 1) : 0;
      var baseY = yLow + t * (yTop - yLow);
      var baseAng = i * 2.39996323 + (rng() - 0.5) * 0.4;
      var px = 0, py = baseY, pz = 0, ok = false;

      for (var attempt = 0; attempt < 160 && !ok; attempt++) {
        var y;
        if (attempt < 40) {
          var spread = 0.10 + attempt * 0.05;
          y = baseY + (rng() - 0.5) * spread * 1.5;
        } else {
          y = yLow + rng() * (yTop - yLow);
        }
        if (y < yLow || y > yTop) { continue; }
        var ang = baseAng + (rng() - 0.5) * (attempt < 40 ? 1.2 : Math.PI * 2);
        var rad = treeRadius(y);
        var rr = rad * (0.80 + rng() * 0.14);
        var cx = Math.cos(ang) * rr, cz = Math.sin(ang) * rr;
        if (rr < radius + 0.16) { continue; }

        var clash = false;
        for (var k = 0; k < placed.length; k++) {
          var q = placed[k];
          var dx = cx - q.x, dy = y - q.y, dz = cz - q.z;
          var need = radius + q.r + margin;
          if (dx * dx + dy * dy + dz * dz < need * need) { clash = true; break; }
        }
        if (clash) { continue; }
        px = cx; py = y; pz = cz; ok = true;
      }

      if (!ok) {
        radius *= 0.85;
        for (var attempt2 = 0; attempt2 < 400 && !ok; attempt2++) {
          var y2 = yLow + rng() * (yTop - yLow);
          var ang2 = rng() * Math.PI * 2;
          var rad2 = treeRadius(y2);
          var rr2 = rad2 * (0.80 + rng() * 0.14);
          if (rr2 < radius + 0.16) { continue; }
          var cx2 = Math.cos(ang2) * rr2, cz2 = Math.sin(ang2) * rr2;
          var clash2 = false;
          for (var k2 = 0; k2 < placed.length; k2++) {
            var q2 = placed[k2];
            var dx2 = cx2 - q2.x, dy2 = y2 - q2.y, dz2 = cz2 - q2.z;
            var need2 = radius + q2.r + margin;
            if (dx2 * dx2 + dy2 * dy2 + dz2 * dz2 < need2 * need2) { clash2 = true; break; }
          }
          if (clash2) { continue; }
          px = cx2; py = y2; pz = cz2; ok = true;
        }
      }

      placed.push({ x: px, y: py, z: pz, r: radius });

      var fin = phrase
        ? types[(i * 5 + Math.max(idx, 0) * 3) % types.length]
        : types[(i * 5) % types.length];
      var colorHex = colors[(i * 7 + Math.max(idx, 0) * 3) % colors.length];
      var color = new THREE.Color(colorHex);
      var lum = color.r * 0.299 + color.g * 0.587 + color.b * 0.114;
      var eng = lum > 0.55
        ? DARK_ENGRAVE
        : ENGRAVE[(i + Math.max(idx, 0)) % ENGRAVE.length];

      var mp = {
        color: 0xffffff,
        roughness: Math.max(0.12, Math.min(0.9, fin.rough * 0.9)),
        metalness: Math.min(0.8, fin.metal),
        envMapIntensity: 1.45
      };
      if (phrase) {
        mp.map = getColorMap(idx, colorHex, eng);
        mp.bumpMap = getBump(idx);
        mp.bumpScale = quality === 'high' ? 2.8 : 2.2;
      } else {
        mp.color = color;
      }
      if (fin.glitter) {
        mp.emissive = new THREE.Color(0xffffff);
        mp.emissiveMap = getGlitterTexture();
        mp.emissiveIntensity = quality === 'high' ? 0.24 : 0.20;
        if (!phrase) {
          mp.bumpMap = getGlitterTexture();
          mp.bumpScale = 0.55;
        }
      }

      var mat;
      if (quality === 'high' && fin.cc > 0) {
        mp.clearcoat = fin.cc;
        mp.clearcoatRoughness = 0.04;
        mat = new THREE.MeshPhysicalMaterial(mp);
      } else {
        mat = new THREE.MeshStandardMaterial(mp);
      }

      var mesh = new THREE.Mesh(ballGeo, mat);
      mesh.scale.setScalar(radius);
      mesh.position.set(px, py, pz);
      var faceAng = Math.atan2(pz, px);
      mesh.rotation.y = -faceAng + (rng() - 0.5) * 0.3;
      mesh.rotation.z = (rng() - 0.5) * 0.12;
      mesh.castShadow = quality === 'high';
      mesh.receiveShadow = quality === 'high';
      mesh.userData = {
        isBall: true,
        phrase: phrase,
        radius: radius,
        accent: eng
      };
      group.add(mesh);
      meshes.push(mesh);
    }

    if (placed.length) {
      var capMat = new THREE.MeshStandardMaterial({
        color: 0xd8b36a,
        metalness: 0.92,
        roughness: 0.24,
        envMapIntensity: 1.3
      });
      var capGeo = new THREE.CylinderGeometry(0.19, 0.24, 0.28, 12, 1);
      var ringGeo = new THREE.TorusGeometry(0.115, 0.028, 6, 14);
      var wireGeo = new THREE.CylinderGeometry(0.018, 0.018, 1, 5, 1);
      var caps = new THREE.InstancedMesh(capGeo, capMat, placed.length);
      var rings = new THREE.InstancedMesh(ringGeo, capMat, placed.length);
      var wires = new THREE.InstancedMesh(wireGeo, capMat, placed.length);
      var dummy = new THREE.Object3D();
      for (var pi = 0; pi < placed.length; pi++) {
        var pl = placed[pi];
        dummy.position.set(pl.x, pl.y + pl.r * 1.0, pl.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(pl.r);
        dummy.updateMatrix();
        caps.setMatrixAt(pi, dummy.matrix);
        dummy.position.set(pl.x, pl.y + pl.r * 1.23, pl.z);
        dummy.rotation.set(0, rng() * Math.PI * 2, 0);
        dummy.scale.setScalar(pl.r);
        dummy.updateMatrix();
        rings.setMatrixAt(pi, dummy.matrix);
        /* Тонкая подвеска-проволочка уходит от кольца вверх, в хвою. */
        dummy.position.set(pl.x, pl.y + pl.r * 1.45, pl.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(pl.r, pl.r * 0.42, pl.r);
        dummy.updateMatrix();
        wires.setMatrixAt(pi, dummy.matrix);
      }
      caps.instanceMatrix.needsUpdate = true;
      rings.instanceMatrix.needsUpdate = true;
      wires.instanceMatrix.needsUpdate = true;
      caps.frustumCulled = false;
      rings.frustumCulled = false;
      wires.frustumCulled = false;
      group.add(caps);
      group.add(rings);
      group.add(wires);
    }

    return { group: group, meshes: meshes };
  }

  /* Общая геометрия с UV-зумом: текстура гравировки занимает
     фронтальный участок сферы, а не растягивается на 360°. */
  var ballGeo = null;
  function getBallGeometry(THREE, quality) {
    if (ballGeo) return ballGeo;
    var seg = quality === 'low' ? [16, 12] : [32, 22];
    ballGeo = new THREE.SphereGeometry(1, seg[0], seg[1]);
    var uvA = ballGeo.attributes.uv;
    for (var i = 0; i < uvA.count; i++) {
      uvA.setXY(i, (uvA.getX(i) - 0.5) * 3 + 0.5, (uvA.getY(i) - 0.5) * 3 + 0.5);
    }
    uvA.needsUpdate = true;
    return ballGeo;
  }

  global.TopNgBalls = {
    create: function (THREE, opts) {
      ballGeo = null;
      getBallGeometry(THREE, opts.quality === 'low' ? 'low' : 'high');
      return create(THREE, opts);
    }
  };
})(window);
