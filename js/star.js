/* ==========================================================================
   Top_NG_Site — звезда
   Форма, материал и пульсация: Sonnet. Модуль не зависит от ёлки:
   звезда ставится на переданную высоту y.
   ========================================================================== */
(function (global) {
  'use strict';

  function makeGlowTexture(THREE) {
    var size = 128;
    var c = document.createElement('canvas');
    c.width = c.height = size;
    var g = c.getContext('2d');
    var grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grd.addColorStop(0, 'rgba(255,250,235,1)');
    grd.addColorStop(0.22, 'rgba(255,225,170,0.88)');
    grd.addColorStop(0.55, 'rgba(255,180,95,0.30)');
    grd.addColorStop(1, 'rgba(255,170,80,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, size, size);
    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function create(THREE, opts) {
    var quality = opts.quality === 'low' ? 'low' : 'high';
    var y = opts.y || 5.1;
    var starScale = opts.scale || 1;
    var envMap = opts.envMap || null;
    var glowTex = opts.glowTexture || makeGlowTexture(THREE);
    var high = quality === 'high';

    var shape = new THREE.Shape();
    var outer = 0.78, inner = 0.33;
    for (var i = 0; i < 10; i++) {
      var r = i % 2 === 0 ? outer : inner;
      var a = Math.PI / 2 + i * Math.PI / 5;
      if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    shape.closePath();

    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.07,
      bevelSize: 0.06,
      bevelSegments: high ? 3 : 1,
      steps: 1
    });
    geo.center();

    var mat = new THREE.MeshStandardMaterial({
      color: 0xffcf7a,
      emissive: 0xff9a36,
      emissiveIntensity: 0.62,
      metalness: 0.85,
      roughness: 0.22,
      envMapIntensity: envMap ? 1.7 : 0
    });

    var mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = false;

    var group = new THREE.Group();
    group.add(mesh);

    var glowMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffc06a,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false
    });
    var glow = new THREE.Sprite(glowMat);
    glow.scale.set(3.4, 3.4, 1);
    group.add(glow);

    var hit = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 8, 6),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.userData.star = true;
    group.add(hit);

    group.position.set(0, y, 0);
    group.scale.setScalar(starScale);

    var light = null;
    if (high) {
      light = new THREE.PointLight(0xffc97f, 1.45, 9, 2);
      light.position.set(0, y - 0.3, 0);
    }

    function update(dt, time) {
      var pulse = 0.5 + 0.5 * Math.sin(time * 2.2);
      mat.emissiveIntensity = 0.52 + 0.22 * pulse;
      mesh.rotation.y += dt * 0.38;
      var sc = 1 + 0.035 * pulse;
      mesh.scale.setScalar(sc);
      glowMat.opacity = 0.38 + 0.20 * pulse;
    }

    return {
      group: group,
      mesh: mesh,
      glow: glow,
      hit: hit,
      light: light,
      update: update
    };
  }

  global.TopNgStar = { create: create };
})(window);
