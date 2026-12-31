/* ==========================================================================
   Top_NG_Site — ёлка
   Форма и ветки: GigaChat. Текстура игл: переработанная MiniMax-палитра
   (плотнее, мягкие края). Модуль не зависит от остальной сцены.
   ========================================================================== */
(function (global) {
  'use strict';

  var THREE = global.THREE;
  var TREE_H = 4.6;
  var quality = 'high';

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function createNeedleNormalMap() {
    var S = 256;
    var cvs = document.createElement('canvas');
    cvs.width = S; cvs.height = S;
    var ctx = cvs.getContext('2d');
    var img = ctx.createImageData(S, S);
    var rng = mulberry32(99117);
    var hgt = new Float32Array(S * S);

    for (var i = 0; i < 900; i++) {
      var cx = rng() * S, cy = rng() * S;
      var ang = rng() * Math.PI * 2;
      var len = 4 + rng() * 10;
      for (var t = 0; t <= len; t += 0.5) {
        var px = Math.round(cx + Math.cos(ang) * t);
        var py = Math.round(cy + Math.sin(ang) * t);
        for (var ox = -2; ox <= 2; ox++) {
          for (var oy = -2; oy <= 2; oy++) {
            var qx = px + ox, qy = py + oy;
            if (qx < 0 || qy < 0 || qx >= S || qy >= S) continue;
            var d = Math.sqrt(ox * ox + oy * oy) / 2.6;
            var h = Math.max(0, 1 - d) * 0.9;
            var idx = qy * S + qx;
            if (h > hgt[idx]) hgt[idx] = h;
          }
        }
      }
    }

    var data = img.data;
    for (var y = 0; y < S; y++) {
      for (var x = 0; x < S; x++) {
        var xl = hgt[y * S + ((x - 1 + S) % S)];
        var xr = hgt[y * S + ((x + 1) % S)];
        var yu = hgt[((y - 1 + S) % S) * S + x];
        var yd = hgt[((y + 1) % S) * S + x];
        var nx = (xl - xr) * 2.2;
        var ny = (yd - yu) * 2.2;
        var nz = 1;
        var l = Math.sqrt(nx * nx + ny * ny + nz * nz);
        var o = (y * S + x) * 4;
        data[o] = (nx / l * 0.5 + 0.5) * 255;
        data[o + 1] = (ny / l * 0.5 + 0.5) * 255;
        data[o + 2] = (nz / l * 0.5 + 0.5) * 255;
        data[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    var tex = new THREE.CanvasTexture(cvs);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createNeedleTexture() {
    var S = quality === 'high' ? 1024 : 512;
    var cvs = document.createElement('canvas');
    cvs.width = S; cvs.height = S;
    var c = cvs.getContext('2d');
    var rng = mulberry32(20250101);

    var baseX = S * 0.5, baseY = S, topY = S * 0.08;

    var stemGrad = c.createLinearGradient(0, baseY, 0, topY);
    stemGrad.addColorStop(0, '#4b3727');
    stemGrad.addColorStop(0.55, '#3d3a28');
    stemGrad.addColorStop(1, '#2c3d2a');
    c.strokeStyle = stemGrad;
    c.lineWidth = 5.5;
    c.beginPath();
    c.moveTo(baseX, baseY);
    c.quadraticCurveTo(baseX - 9, S * 0.55, baseX, topY);
    c.stroke();

    var greens = ['#0f2a1b', '#173a25', '#204a2e', '#2a5a37', '#346942', '#3e764a', '#1c4129'];
    var frost = 'rgba(210,232,244,';

    var rows = quality === 'high' ? 64 : 40;
    for (var i = 0; i < rows; i++) {
      var t = i / (rows - 1);
      var y = baseY - (baseY - topY) * t;
      var half = (1 - t * 0.88) * S * 0.47 + 5;
      var side = (i % 2 === 0) ? 1 : -1;

      for (var k = 0; k < 2; k++) {
        var dirSign = k === 0 ? side : -side;
        var reach = half * (0.62 + rng() * 0.46);
        var ex = baseX + dirSign * reach;
        var ey = y - reach * (0.26 + rng() * 0.34);

        c.strokeStyle = 'rgba(52,70,44,0.8)';
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(baseX, y);
        c.quadraticCurveTo((baseX + ex) * 0.5, y - reach * 0.04, ex, ey);
        c.stroke();

        var nCount = 20 + Math.floor(rng() * 12);
        for (var n = 0; n < nCount; n++) {
          var tt = 0.1 + (n / nCount) * 0.88;
          var px = baseX + (ex - baseX) * tt;
          var py = y + (ey - y) * tt;

          for (var sgn = -1; sgn <= 1; sgn += 2) {
            var len = (8 + rng() * 14) * (1 - tt * 0.22);
            var ang = -Math.PI / 2 + sgn * (0.85 + rng() * 0.5) + dirSign * 0.1;
            var nx = px + Math.cos(ang) * len;
            var ny = py + Math.sin(ang) * len;

            c.strokeStyle = greens[Math.floor(rng() * greens.length)];
            c.globalAlpha = 0.7 + rng() * 0.3;
            c.lineWidth = 0.9 + rng() * 1.2;
            c.beginPath();
            c.moveTo(px, py);
            c.quadraticCurveTo(
              (px + nx) / 2 + (rng() - 0.5) * 3,
              (py + ny) / 2 + (rng() - 0.5) * 2,
              nx, ny
            );
            c.stroke();

            if (rng() < 0.2) {
              c.strokeStyle = frost + (0.25 + rng() * 0.3) + ')';
              c.lineWidth = 0.9;
              c.beginPath();
              c.moveTo(nx, ny);
              c.lineTo(nx + Math.cos(ang) * 3.2, ny + Math.sin(ang) * 3.2);
              c.stroke();
            }
          }
        }
      }
    }

    c.globalAlpha = 1;

    var shade = c.createLinearGradient(0, S, 0, S * 0.55);
    shade.addColorStop(0, 'rgba(8,20,12,0.5)');
    shade.addColorStop(1, 'rgba(8,20,12,0)');
    c.fillStyle = shade;
    c.fillRect(0, S * 0.55, S, S * 0.45);

    var tex = new THREE.CanvasTexture(cvs);
    tex.anisotropy = quality === 'high' ? 8 : 4;
    return tex;
  }

  function treeProfile(y) {
    var t = Math.max(0, Math.min(1, y / TREE_H));
    return 1.62 * Math.pow(1 - t, 0.78) + 0.02;
  }

  function buildTreeLights() {
    var Q = quality === 'high';
    var count = Q ? 230 : 95;
    var pos = new Float32Array(count * 3);
    var col = new Float32Array(count * 3);
    var base = new Float32Array(count * 3);
    var phase = new Float32Array(count);
    var rng = mulberry32(99173);
    for (var i = 0; i < count; i++) {
      var y = 0.65 + rng() * (TREE_H - 1.15);
      var a = rng() * Math.PI * 2;
      var rad = treeProfile(y) * (0.70 + rng() * 0.26) + 0.02;
      pos[i * 3] = Math.cos(a) * rad;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(a) * rad;
      phase[i] = rng() * Math.PI * 2;
      var warm = rng() < 0.75;
      base[i * 3] = 1.0;
      base[i * 3 + 1] = warm ? 0.78 : 0.88;
      base[i * 3 + 2] = warm ? 0.45 : 0.72;
    }
    var size = 64;
    var cvs = document.createElement('canvas');
    cvs.width = size;
    cvs.height = size;
    var g = cvs.getContext('2d');
    var grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grd.addColorStop(0, 'rgba(255,248,222,1)');
    grd.addColorStop(0.25, 'rgba(255,208,130,0.9)');
    grd.addColorStop(0.6, 'rgba(255,170,80,0.28)');
    grd.addColorStop(1, 'rgba(255,160,70,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, size, size);
    var tex = new THREE.CanvasTexture(cvs);
    if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var colAttr = new THREE.BufferAttribute(col, 3);
    colAttr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('color', colAttr);
    var mat = new THREE.PointsMaterial({
      map: tex,
      size: Q ? 0.13 : 0.15,
      vertexColors: true,
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
      fog: false
    });
    if (mat.toneMapped !== undefined) mat.toneMapped = false;
    var points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    points.renderOrder = 4;
    function update(time) {
      for (var i = 0; i < count; i++) {
        var k = i * 3;
        var tw = 0.55 + 0.45 * Math.sin(time * 2.0 + phase[i]);
        col[k] = base[k] * tw;
        col[k + 1] = base[k + 1] * tw;
        col[k + 2] = base[k + 2] * tw;
      }
      colAttr.needsUpdate = true;
    }
    update(0);
    return { points: points, update: update };
  }

  function buildTree() {
    var Q = quality === 'high';
    var group = new THREE.Group();

    var frondTex = createNeedleTexture();

    var frondNormal = createNeedleNormalMap();
    frondNormal.repeat.set(2, 2);

    var frondLight = new THREE.MeshStandardMaterial({
      map: frondTex,
      normalMap: frondNormal,
      normalScale: new THREE.Vector2(1.05, 1.05),
      alphaTest: 0.38,
      side: THREE.DoubleSide,
      roughness: 0.84,
      metalness: 0,
      color: 0x7bbd86,
      envMapIntensity: 0.55
    });
    var frondDark = frondLight.clone();
    frondDark.color = new THREE.Color(0x3f744d);
    frondDark.alphaTest = 0.4;

    var frondMid = frondLight.clone();
    frondMid.color = new THREE.Color(0x599468);
    frondMid.alphaTest = 0.36;

    var frondSnow = frondLight.clone();
    frondSnow.color = new THREE.Color(0xdbeaf2);
    frondSnow.alphaTest = 0.52;
    frondSnow.roughness = 0.62;
    frondSnow.envMapIntensity = 0.9;

    var trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.16, TREE_H * 0.95, Q ? 12 : 7),
      new THREE.MeshStandardMaterial({ color: 0x3a2a1d, roughness: 0.95, metalness: 0 })
    );
    trunk.position.y = TREE_H * 0.47;
    trunk.castShadow = Q;
    trunk.receiveShadow = Q;
    group.add(trunk);

    var core = new THREE.Mesh(
      new THREE.ConeGeometry(treeProfile(TREE_H * 0.35) * 0.5, TREE_H * 0.88, Q ? 14 : 8, 1),
      new THREE.MeshStandardMaterial({ color: 0x122b1c, roughness: 1, metalness: 0 })
    );
    core.position.y = TREE_H * 0.46;
    group.add(core);

    var branchGeo = new THREE.PlaneGeometry(1, 1);
    branchGeo.translate(0, 0.5, 0);

    var rng = mulberry32(777001);
    var tiers = Q ? 28 : 14;

    for (var t = 0; t < tiers; t++) {
      var f = tiers > 1 ? t / (tiers - 1) : 0;
      var y = 0.1 + f * (TREE_H - 0.42);
      var crownR = treeProfile(y);
      var count = Q ? (34 - Math.round(f * 12)) : 18;

      for (var b = 0; b < count; b++) {
        var ang = (b / count) * Math.PI * 2 + t * 0.83 + (rng() - 0.5) * 0.6;
        var attach = crownR * (0.02 + rng() * 0.2);
        var len = crownR * (0.72 + rng() * 0.28);
        var droop = 0.72 + rng() * 0.5;

        var g = new THREE.Group();
        g.position.set(Math.cos(ang) * attach, y, Math.sin(ang) * attach);
        g.rotation.y = Math.PI / 2 - ang;

        var pivot = new THREE.Group();
        pivot.rotation.x = -droop;
        g.add(pivot);

        var planes = Q ? 3 : 2;
        for (var p = 0; p < planes; p++) {
          var pick = rng();
          var mat = pick < 0.08 ? frondSnow
            : pick < 0.46 ? frondDark
            : pick < 0.78 ? frondMid
            : frondLight;
          var pm = new THREE.Mesh(branchGeo, mat);
          pm.rotation.y = (p / planes) * Math.PI * 0.95 + (rng() - 0.5) * 0.45;
          pm.rotation.z = (rng() - 0.5) * 0.35;
          var sc = len * (0.90 + rng() * 0.40);
          pm.scale.set(sc * 0.92, sc, 1);
          pm.castShadow = Q;
          pm.receiveShadow = Q;
          pm.renderOrder = 1;
          pivot.add(pm);
        }

        var fluffs = Q ? 3 : 1;
        for (var fl = 0; fl < fluffs; fl++) {
          var fm = new THREE.Mesh(branchGeo, rng() < 0.4 ? frondDark : frondMid);
          var fs = len * (0.30 + rng() * 0.22);
          fm.scale.set(fs * 0.9, fs, 1);
          fm.rotation.y = rng() * Math.PI;
          fm.rotation.x = (rng() - 0.5) * 0.5;
          fm.position.set((rng() - 0.5) * fs * 0.35, fs * (0.15 + rng() * 0.5), (rng() - 0.5) * fs * 0.35);
          fm.castShadow = Q;
          fm.receiveShadow = Q;
          pivot.add(fm);
        }

        group.add(g);
      }

      var inner = Q ? 7 : 4;
      for (var i2 = 0; i2 < inner; i2++) {
        var angI = (i2 / inner) * Math.PI * 2 + t * 1.7 + rng();
        var gI = new THREE.Group();
        gI.position.set(Math.cos(angI) * crownR * 0.16, y - 0.05, Math.sin(angI) * crownR * 0.16);
        gI.rotation.y = Math.PI / 2 - angI;
        var pI = new THREE.Group();
        pI.rotation.x = -(0.85 + rng() * 0.35);
        gI.add(pI);
        var mI = new THREE.Mesh(branchGeo, rng() < 0.5 ? frondDark : frondLight);
        var scI = crownR * (0.5 + rng() * 0.25);
        mI.rotation.y = (rng() - 0.5) * 0.9;
        mI.scale.set(scI * 0.9, scI, 1);
        pI.add(mI);
        group.add(gI);
      }
    }

    for (var t2 = 0; t2 < (Q ? 7 : 4); t2++) {
      var angT = (t2 / (Q ? 7 : 4)) * Math.PI * 2;
      var gT = new THREE.Group();
      gT.position.set(Math.cos(angT) * 0.06, TREE_H - 0.45, Math.sin(angT) * 0.06);
      gT.rotation.y = Math.PI / 2 - angT;
      var pT = new THREE.Group();
      pT.rotation.x = -(0.25 + rng() * 0.25);
      gT.add(pT);
      var mT = new THREE.Mesh(branchGeo, t2 % 3 === 0 ? frondSnow : frondLight);
      var scT = 0.34 + rng() * 0.16;
      mT.scale.set(scT * 0.8, scT, 1);
      pT.add(mT);
      group.add(gT);
    }

    var lights = buildTreeLights();
    group.add(lights.points);

    return { group: group, lights: lights };
  }

  function create(THREEIn, opts) {
    THREE = THREEIn;
    quality = opts.quality === 'low' ? 'low' : 'high';
    var built = buildTree();
    return {
      group: built.group,
      height: TREE_H,
      radiusAt: treeProfile,
      update: function (dt, time) {
        built.lights.update(time);
      }
    };
  }

  global.TopNgTree = { create: create };
})(window);
