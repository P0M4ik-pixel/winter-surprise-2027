/* ==========================================================================
   Top_NG_Site — фейерверки
   Система частиц и запуск: Sonnet. Модуль не зависит от ёлки.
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
    t.encoding = THREE.sRGBEncoding;
    return t;
  }

  function Particles(THREE, max, size, tex, mode, grav, drag) {
    this.max = max;
    this.mode = mode;
    this.grav = grav;
    this.drag = drag;
    this.next = 0;
    this.dirty = true;
    this.pos = new Float32Array(max * 3);
    this.col = new Float32Array(max * 3);
    this.vel = new Float32Array(max * 3);
    this.base = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    this.maxLife = new Float32Array(max);
    var geo = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(this.pos, 3);
    this.posAttr.setUsage(THREE.DynamicDrawUsage);
    this.colAttr = new THREE.BufferAttribute(this.col, 3);
    this.colAttr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', this.posAttr);
    geo.setAttribute('color', this.colAttr);
    var mat = new THREE.PointsMaterial({
      size: size,
      map: tex,
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
      fog: false
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
  }

  Particles.prototype.spawn = function (x, y, z, vx, vy, vz, r, g, b, life) {
    var i = this.next;
    this.next = (i + 1) % this.max;
    var k = i * 3;
    this.pos[k] = x; this.pos[k + 1] = y; this.pos[k + 2] = z;
    this.vel[k] = vx; this.vel[k + 1] = vy; this.vel[k + 2] = vz;
    this.base[k] = r; this.base[k + 1] = g; this.base[k + 2] = b;
    this.col[k] = this.mode === 0 ? r : 0;
    this.col[k + 1] = this.mode === 0 ? g : 0;
    this.col[k + 2] = this.mode === 0 ? b : 0;
    this.life[i] = life;
    this.maxLife[i] = life;
  };

  Particles.prototype.update = function (dt) {
    var any = false;
    for (var i = 0; i < this.max; i++) {
      var l = this.life[i];
      if (l <= 0) continue;
      any = true;
      var nl = l - dt, k = i * 3;
      this.life[i] = nl;
      if (nl <= 0) {
        this.col[k] = this.col[k + 1] = this.col[k + 2] = 0;
        continue;
      }
      var dr = 1 - this.drag * dt;
      this.vel[k] *= dr;
      this.vel[k + 1] = this.vel[k + 1] * dr - this.grav * dt;
      this.vel[k + 2] *= dr;
      this.pos[k] += this.vel[k] * dt;
      this.pos[k + 1] += this.vel[k + 1] * dt;
      this.pos[k + 2] += this.vel[k + 2] * dt;
      var f = nl / this.maxLife[i];
      var fade = this.mode === 0 ? f * f : Math.sin(Math.PI * (1 - f));
      this.col[k] = this.base[k] * fade;
      this.col[k + 1] = this.base[k + 1] * fade;
      this.col[k + 2] = this.base[k + 2] * fade;
    }
    if (any || this.dirty) {
      this.posAttr.needsUpdate = true;
      this.colAttr.needsUpdate = true;
      this.dirty = any;
    }
  };

  var FW_COLORS = [
    [0.55, 0.8, 1],
    [0.8, 0.7, 1],
    [0.95, 0.97, 1],
    [0.95, 0.82, 0.5],
    [0.5, 0.95, 0.95],
    [0.62, 0.62, 1]
  ];

  function create(THREE, opts) {
    var quality = opts.quality === 'low' ? 'low' : 'high';
    var high = quality === 'high';
    var tex = makeDotTexture(THREE);
    var particles = new Particles(THREE, high ? 900 : 380, high ? 0.3 : 0.36, tex, 0, 1.5, 1.1);

    function launchBurst(camera) {
      var az = Math.atan2(camera.position.z, camera.position.x) + Math.PI + (Math.random() - 0.5) * 1.9;
      var rad = 7 + Math.random() * 5;
      var cx = Math.cos(az) * rad;
      var cz = Math.sin(az) * rad;
      var cy = 9 + Math.random() * 6;
      var col = FW_COLORS[(Math.random() * FW_COLORS.length) | 0];
      var n = high ? 70 : 38;
      var k = 0.7;
      for (var i = 0; i < n; i++) {
        var u = Math.random() * 2 - 1;
        var th = Math.random() * 6.283;
        var s = Math.sqrt(1 - u * u);
        var sp = (2.2 + Math.random() * 1.6) * (0.7 + 0.3 * Math.random());
        particles.spawn(
          cx, cy, cz,
          s * Math.cos(th) * sp, u * sp, s * Math.sin(th) * sp,
          col[0] * k, col[1] * k, col[2] * k,
          1.8 + Math.random() * 0.8
        );
      }
    }

    return {
      points: particles.points,
      launchBurst: launchBurst,
      update: function (dt) { particles.update(dt); }
    };
  }

  global.TopNgFireworks = { create: create };
})(window);
