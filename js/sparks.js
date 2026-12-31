/* ==========================================================================
   Top_NG_Site — искры вокруг ёлки
   Портировано из Sonnet5.5_NG_Site: медленно поднимаются от веток вверх,
   голубые и ~20% золотых, плавно проявляются и гаснут.
   ========================================================================== */
(function (global) {
  'use strict';

  function makeDotTexture(THREE) {
    var size = 64;
    var c = document.createElement('canvas');
    c.width = c.height = size;
    var g = c.getContext('2d');
    var gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.35, 'rgba(255,255,255,0.55)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, size, size);
    var t = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding !== undefined) t.encoding = THREE.sRGBEncoding;
    return t;
  }

  function create(THREE, opts) {
    opts = opts || {};
    var quality = opts.quality === 'low' ? 'low' : 'high';
    var high = quality === 'high';
    var treeHeight = opts.treeHeight || 4.6;
    var treeRadius = opts.treeRadius || function () { return 1.2; };
    var max = high ? 160 : 70;
    var size = high ? 0.16 : 0.20;

    var pos = new Float32Array(max * 3);
    var col = new Float32Array(max * 3);
    var vel = new Float32Array(max * 3);
    var base = new Float32Array(max * 3);
    var life = new Float32Array(max);
    var maxLife = new Float32Array(max);
    var next = 0;
    var dirty = true;
    var acc = 0;

    var geo = new THREE.BufferGeometry();
    var posAttr = new THREE.BufferAttribute(pos, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    var colAttr = new THREE.BufferAttribute(col, 3);
    colAttr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', posAttr);
    geo.setAttribute('color', colAttr);

    var mat = new THREE.PointsMaterial({
      size: size,
      map: makeDotTexture(THREE),
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
      fog: false
    });
    if (mat.toneMapped !== undefined) mat.toneMapped = false;
    var points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    points.renderOrder = 6;

    function spawn(x, y, z, vx, vy, vz, r, g, b, lf) {
      var i = next;
      next = (i + 1) % max;
      var k = i * 3;
      pos[k] = x; pos[k + 1] = y; pos[k + 2] = z;
      vel[k] = vx; vel[k + 1] = vy; vel[k + 2] = vz;
      base[k] = r; base[k + 1] = g; base[k + 2] = b;
      col[k] = 0; col[k + 1] = 0; col[k + 2] = 0;
      life[i] = lf;
      maxLife[i] = lf;
    }

    function emit(dt) {
      var rate = high ? 9 : 4;
      acc += dt * rate;
      var guard = 0;
      while (acc >= 1 && guard < 24) {
        guard++;
        acc -= 1;
        var t = 0.05 + Math.random() * 0.75;
        var a = Math.random() * Math.PI * 2;
        var y = 0.35 + t * treeHeight * 1.06;
        var r = treeRadius(Math.min(y, treeHeight * 0.98)) + 0.28 + Math.random() * 0.8;
        var gold = Math.random() < 0.2;
        var c = gold ? [1, 0.88, 0.6] : [0.75, 0.88, 1];
        spawn(
          Math.cos(a) * r, y, Math.sin(a) * r,
          (Math.random() - 0.5) * 0.2,
          0.15 + Math.random() * 0.35,
          (Math.random() - 0.5) * 0.2,
          c[0] * 0.9, c[1] * 0.9, c[2] * 0.9,
          2 + Math.random() * 2
        );
      }
      if (acc > 2) acc = 0;
    }

    function update(dt) {
      emit(dt);
      var any = false;
      for (var i = 0; i < max; i++) {
        var l = life[i];
        if (l <= 0) continue;
        any = true;
        var nl = l - dt, k = i * 3;
        life[i] = nl;
        if (nl <= 0) {
          col[k] = col[k + 1] = col[k + 2] = 0;
          continue;
        }
        var dr = Math.max(0, 1 - 0.1 * dt);
        vel[k] *= dr;
        vel[k + 1] = vel[k + 1] * dr - (-0.02) * dt;
        vel[k + 2] *= dr;
        pos[k] += vel[k] * dt;
        pos[k + 1] += vel[k + 1] * dt;
        pos[k + 2] += vel[k + 2] * dt;
        var f = nl / maxLife[i];
        var fade = Math.sin(Math.PI * (1 - f));
        col[k] = base[k] * fade;
        col[k + 1] = base[k + 1] * fade;
        col[k + 2] = base[k + 2] * fade;
      }
      if (any || dirty) {
        posAttr.needsUpdate = true;
        colAttr.needsUpdate = true;
        dirty = any;
      }
    }

    return { points: points, update: update };
  }

  global.TopNgSparks = { create: create };
})(window);
