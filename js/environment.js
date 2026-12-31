/* ==========================================================================
   Top_NG_Site — окружение
   Фон, туман, свет, env-map и снежная земля с сугробами: GigaChat.
   Модуль не зависит от ёлки: добавляет окружение в переданную сцену.
   ========================================================================== */
(function (global) {
  'use strict';

  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function buildEnvMap(THREE, renderer) {
    var w = 512, h = 256;
    var cvs = document.createElement('canvas');
    cvs.width = w; cvs.height = h;
    var c = cvs.getContext('2d');

    var sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#040a19');
    sky.addColorStop(0.36, '#09162f');
    sky.addColorStop(0.55, '#13284c');
    sky.addColorStop(0.66, '#244469');
    sky.addColorStop(0.78, '#10213a');
    sky.addColorStop(1, '#060e1c');
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);

    var lights = [
      { x: 90, y: 165, r: 120, col: 'rgba(255,194,126,0.30)' },
      { x: 380, y: 150, r: 130, col: 'rgba(142,176,232,0.34)' },
      { x: 220, y: 54, r: 62, col: 'rgba(235,242,255,0.90)' },
      { x: 460, y: 96, r: 40, col: 'rgba(160,198,255,0.50)' },
      { x: 30, y: 110, r: 38, col: 'rgba(190,205,255,0.40)' }
    ];
    for (var i = 0; i < lights.length; i++) {
      var L = lights[i];
      var g = c.createRadialGradient(L.x, L.y, 1, L.x, L.y, L.r);
      g.addColorStop(0, L.col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(L.x, L.y, L.r, 0, 6.283);
      c.fill();
    }

    var tex = new THREE.CanvasTexture(cvs);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.encoding = THREE.sRGBEncoding;

    var envMap = null;
    try {
      var pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      envMap = pmrem.fromEquirectangular(tex).texture;
      pmrem.dispose();
    } catch (e) {
      envMap = tex;
    }
    tex.dispose();
    return envMap;
  }

  function makeSkyTexture(THREE) {
    var w = 1024, h = 512;
    var cvs = document.createElement('canvas');
    cvs.width = w; cvs.height = h;
    var c = cvs.getContext('2d');
    var sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#02050f');
    sky.addColorStop(0.32, '#061027');
    sky.addColorStop(0.52, '#0b1d3f');
    sky.addColorStop(0.62, '#1f3d66');
    sky.addColorStop(0.68, '#2b4b70');
    sky.addColorStop(0.78, '#12233d');
    sky.addColorStop(1, '#060e1c');
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);

    var glow = c.createLinearGradient(0, h * 0.48, 0, h * 0.72);
    glow.addColorStop(0, 'rgba(255,190,120,0)');
    glow.addColorStop(0.55, 'rgba(255,198,128,0.16)');
    glow.addColorStop(1, 'rgba(255,190,120,0)');
    c.fillStyle = glow;
    c.fillRect(0, h * 0.46, w, h * 0.28);

    var rng = mulberry32(7721);
    for (var i = 0; i < 520; i++) {
      var x = rng() * w;
      var y = rng() * h * 0.56;
      var r = 0.35 + rng() * 1.1;
      var a = 0.22 + rng() * 0.62;
      c.fillStyle = 'rgba(225,238,255,' + a.toFixed(3) + ')';
      c.beginPath();
      c.arc(x, y, r, 0, 6.283);
      c.fill();
    }
    var tex = new THREE.CanvasTexture(cvs);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function makeSnowTexture(THREE) {
    var S = 256;
    var cvs = document.createElement('canvas');
    cvs.width = S; cvs.height = S;
    var c = cvs.getContext('2d');
    var img = c.createImageData(S, S);
    var rng = mulberry32(424242);
    var data = img.data;
    for (var y = 0; y < S; y++) {
      for (var x = 0; x < S; x++) {
        var u = x / S * Math.PI * 2, v = y / S * Math.PI * 2;
        var n = 0.5 + 0.2 * Math.sin(u * 3 + v * 2) * Math.cos(v * 5 - u * 2)
          + 0.12 * Math.sin(u * 7 - v * 3) + (rng() - 0.5) * 0.1;
        n = Math.max(0, Math.min(1, n));
        var o = (y * S + x) * 4;
        data[o] = Math.round(190 + n * 50);
        data[o + 1] = Math.round(207 + n * 42);
        data[o + 2] = Math.round(228 + n * 24);
        data[o + 3] = 255;
      }
    }
    c.putImageData(img, 0, 0);
    var tex = new THREE.CanvasTexture(cvs);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 16);
    if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  function makeMistTexture(THREE) {
    var S = 256;
    var cvs = document.createElement('canvas');
    cvs.width = cvs.height = S;
    var c = cvs.getContext('2d');
    var img = c.createImageData(S, S);
    var data = img.data;
    for (var y = 0; y < S; y++) {
      for (var x = 0; x < S; x++) {
        var nx = (x / (S - 1)) * 2 - 1;
        var ny = (y / (S - 1)) * 2 - 1;
        var r = Math.sqrt(nx * nx + ny * ny);
        var edge = Math.max(0, 1 - r);
        edge = edge * edge * (3 - 2 * edge);
        var n = 0.5
          + 0.24 * Math.sin(nx * 3.7 + ny * 1.8 + 0.6)
          + 0.16 * Math.sin(nx * 7.1 - ny * 4.3 + 2.2)
          + 0.10 * Math.sin(nx * 12.3 + ny * 9.7 - 1.1);
        var a = Math.max(0, Math.min(1, n)) * edge;
        var o = (y * S + x) * 4;
        data[o] = 205;
        data[o + 1] = 225;
        data[o + 2] = 255;
        data[o + 3] = Math.round(a * 255);
      }
    }
    c.putImageData(img, 0, 0);
    var tex = new THREE.CanvasTexture(cvs);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  /* Лёгкий туман: несколько спрайтов-облаков вокруг ёлки и 2–3 низких
     полупрозрачных «пелены» над снегом. Одна текстура, без шейдеров и
     постобработки; на Low объектов меньше. */
  function addMist(THREE, scene, quality) {
    var Q = quality !== 'low';
    var tex = makeMistTexture(THREE);
    var group = new THREE.Group();
    group.name = 'mist';

    var cloudMat = new THREE.SpriteMaterial({
      map: tex,
      color: 0xbdd7f8,
      transparent: true,
      opacity: Q ? 0.5 : 0.44,
      depthWrite: false,
      depthTest: true,
      fog: false
    });
    var clouds = [];
    var count = Q ? 7 : 4;
    var rngM = mulberry32(77123);
    for (var i = 0; i < count; i++) {
      var sp = new THREE.Sprite(cloudMat);
      var ang = (i / count) * Math.PI * 2 + 0.35 + (rngM() - 0.5) * 0.5;
      var rad = 4.0 + rngM() * 4.0;
      var baseY = 0.95 + rngM() * 1.05;
      var sc = 6.0 + rngM() * 4.5;
      sp.position.set(Math.cos(ang) * rad, baseY, Math.sin(ang) * rad);
      sp.scale.set(sc, sc * (0.24 + rngM() * 0.12), 1);
      sp.userData = {
        baseX: sp.position.x,
        baseY: baseY,
        baseZ: sp.position.z,
        phase: rngM() * 6.283,
        drift: 0.18 + rngM() * 0.25,
        bob: 0.05 + rngM() * 0.07
      };
      group.add(sp);
      clouds.push(sp);
    }

    var veilMat = new THREE.MeshBasicMaterial({
      map: tex,
      color: 0xb3cff3,
      transparent: true,
      opacity: Q ? 0.24 : 0.18,
      depthWrite: false,
      depthTest: true,
      side: THREE.DoubleSide,
      fog: false
    });
    var veils = [];
    var veilCount = Q ? 3 : 2;
    for (var v = 0; v < veilCount; v++) {
      var size = 22 + v * 6;
      var veil = new THREE.Mesh(new THREE.PlaneGeometry(size, size), veilMat);
      veil.rotation.x = -Math.PI / 2;
      veil.rotation.z = v * 0.9;
      veil.position.y = 0.88 + v * 0.32;
      veil.renderOrder = 2 + v;
      group.add(veil);
      veils.push(veil);
    }

    scene.add(group);

    return {
      group: group,
      update: function (dt, time) {
        for (var ci = 0; ci < clouds.length; ci++) {
          var s = clouds[ci];
          var u = s.userData;
          s.position.x = u.baseX + Math.sin(time * u.drift + u.phase) * 0.55;
          s.position.z = u.baseZ + Math.cos(time * u.drift * 0.8 + u.phase) * 0.45;
          s.position.y = u.baseY + Math.sin(time * 0.33 + u.phase) * u.bob;
        }
        for (var vi = 0; vi < veils.length; vi++) {
          veils[vi].rotation.z = vi * 0.9 + time * (0.018 + vi * 0.006) * (vi % 2 ? -1 : 1);
        }
      }
    };
  }

  function addLights(THREE, scene, quality, renderer) {
    var Q = quality !== 'low';
    var env = buildEnvMap(THREE, renderer);
    scene.environment = env;

    scene.add(new THREE.AmbientLight(0x9fb9e6, Q ? 0.22 : 0.44));
    scene.add(new THREE.HemisphereLight(0xdcecff, 0x0a1424, Q ? 0.34 : 0.62));

    if (Q) {
      var key = new THREE.DirectionalLight(0xfff1dc, 1.95);
      key.position.set(5.5, 9.5, 5.0);
      key.castShadow = true;
      key.shadow.mapSize.set(2048, 2048);
      key.shadow.camera.near = 1;
      key.shadow.camera.far = 30;
      key.shadow.camera.left = -7;
      key.shadow.camera.right = 7;
      key.shadow.camera.top = 9;
      key.shadow.camera.bottom = -2;
      key.shadow.bias = -0.0008;
      key.shadow.radius = 3;
      scene.add(key);
      scene.add(key.target);

      var rim = new THREE.DirectionalLight(0x8fb4ff, 0.9);
      rim.position.set(-6, 5, -7);
      scene.add(rim);

      var warm = new THREE.DirectionalLight(0xffc78a, 0.38);
      warm.position.set(-4, 6, 4);
      scene.add(warm);

      var glow = new THREE.PointLight(0xffd8a6, 0.5, 13, 2);
      glow.position.set(0, 4.4, 0);
      scene.add(glow);

      var bounce = new THREE.PointLight(0xa9c8ff, 0.45, 9, 2);
      bounce.position.set(0, 0.5, 2.4);
      scene.add(bounce);
    } else {
      var soft = new THREE.DirectionalLight(0xfff1dc, 1.05);
      soft.position.set(4.5, 8, 6);
      scene.add(soft);
      var soft2 = new THREE.DirectionalLight(0x8fb4ff, 0.45);
      soft2.position.set(-5, 3, -6);
      scene.add(soft2);
    }

    return env;
  }

  function addGround(THREE, scene, quality) {
    var Q = quality !== 'low';
    var segs = Q ? 96 : 56;
    var size = 90;
    var geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);

    var pos = geo.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i), z = pos.getZ(i);
      var d = Math.sqrt(x * x + z * z);

      var h = 0;
      h += 0.42 * Math.sin(x * 0.34 + 1.1) * Math.cos(z * 0.29 - 0.6);
      h += 0.26 * Math.sin(x * 0.72 - z * 0.55 + 2.2);
      h += 0.13 * Math.cos(x * 1.35 + z * 1.1 - 1.4);
      h += 0.07 * Math.sin(x * 2.6 - z * 2.1);

      var flat = Math.min(1, d / 9) * Math.min(1, Math.max(0, (d - 1.3) / 5));
      h *= flat;

      var mound = Math.exp(-Math.pow(Math.max(0, d - 1.5) / 2.0, 2)) * (0.75 + 0.2 * Math.sin(x * 2.1 + z * 1.7));
      h += mound * 0.42;

      h += Math.max(0, Math.sin(x * 0.12) * Math.cos(z * 0.14)) * Math.min(1, d / 14) * 1.1;

      pos.setY(i, h);
    }
    geo.computeVertexNormals();

    var snowTex = makeSnowTexture(THREE);
    var ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      color: 0xd3e1ef,
      map: snowTex,
      bumpMap: snowTex,
      bumpScale: 0.025,
      roughness: 0.88,
      metalness: 0,
      envMapIntensity: 0.45
    }));
    ground.receiveShadow = Q;
    scene.add(ground);

    var rngG = mulberry32(5511);
    var mounds = Q ? 26 : 12;
    var moundMat = new THREE.MeshStandardMaterial({
      color: 0xbdd0e4,
      map: snowTex,
      bumpMap: snowTex,
      bumpScale: 0.02,
      roughness: 0.92,
      metalness: 0,
      envMapIntensity: 0.35
    });
    var moundMeshes = [];
    for (var m = 0; m < mounds; m++) {
      var ang = rngG() * Math.PI * 2;
      var dist = 4.2 + rngG() * 16;
      var rad = 1.1 + rngG() * 2.1;
      var sphere = new THREE.Mesh(
        new THREE.SphereGeometry(rad, Q ? 18 : 10, Q ? 12 : 8),
        moundMat
      );
      sphere.scale.set(1, 0.18 + rngG() * 0.10, 1);
      sphere.position.set(Math.cos(ang) * dist, -rad * 0.06, Math.sin(ang) * dist);
      sphere.castShadow = false;
      sphere.receiveShadow = Q;
      scene.add(sphere);
      moundMeshes.push(sphere);
    }

    return { ground: ground, mounds: moundMeshes };
  }

  function create(THREE, opts) {
    var scene = opts.scene;
    var renderer = opts.renderer;
    var quality = opts.quality === 'low' ? 'low' : 'high';

    scene.background = makeSkyTexture(THREE);
    scene.fog = new THREE.Fog(0x0c1d3a, 9, 29);

    var env = addLights(THREE, scene, quality, renderer);
    var ground = addGround(THREE, scene, quality);
    var mist = addMist(THREE, scene, quality);

    return { envMap: env, ground: ground.ground, mounds: ground.mounds, mist: mist };
  }

  global.TopNgEnvironment = { create: create };
})(window);
