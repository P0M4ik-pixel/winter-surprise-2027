/* ==========================================================================
   Top_NG_Site — плотный снег
   Три слоя частиц: мелкий, средний и крупный. Плотнее, чем в исходниках.
   Модуль не зависит от ёлки и камеры: возвращает group + update(dt, time).
   ========================================================================== */
(function (global) {
  'use strict';

  function makeSoftDotTexture(THREE, size) {
    var data = new Uint8Array(size * size * 4);
    var c = (size - 1) / 2;
    for (var y = 0; y < size; y++) {
      for (var x = 0; x < size; x++) {
        var dx = (x - c) / c;
        var dy = (y - c) / c;
        var r = Math.sqrt(dx * dx + dy * dy);
        var a = r >= 1 ? 0 : Math.pow(1 - r, 1.7);
        if (r < 0.22) a = Math.min(1, a + (0.22 - r) * 1.6);
        var o = (y * size + x) * 4;
        data[o] = 255;
        data[o + 1] = 255;
        data[o + 2] = 255;
        data[o + 3] = Math.round(Math.max(0, Math.min(1, a)) * 255);
      }
    }
    return data;
  }

  function makeLayer(THREE, dotData, texSize, count, size, opacity, area, height) {
    var positions = new Float32Array(count * 3);
    var speeds = new Float32Array(count);
    var phases = new Float32Array(count);
    var drift = new Float32Array(count);
    var breathe = new Float32Array(count);
    for (var i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * area * 2;
      positions[i * 3 + 1] = Math.random() * height;
      positions[i * 3 + 2] = (Math.random() - 0.5) * area * 2;
      speeds[i] = 0.55 + Math.random() * 0.9;
      phases[i] = Math.random() * Math.PI * 2;
      drift[i] = 0.08 + Math.random() * 0.22;
      /* индивидуальный период «дыхания»: 3.5–7 с */
      breathe[i] = 3.5 + Math.random() * 3.5;
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    var tex = new THREE.DataTexture(dotData, texSize, texSize, THREE.RGBAFormat);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    var mat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: tex },
        uColor: { value: new THREE.Color(0xe4f0ff) },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uOpacity: { value: opacity },
        uSize: { value: size },
        uFade: { value: 1 }
      },
      vertexShader: [
        'attribute float aTwinkle;',
        'uniform float uPixelRatio;',
        'uniform float uSize;',
        'varying float vTwinkle;',
        'void main() {',
        '  vTwinkle = aTwinkle;',
        '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
        '  gl_Position = projectionMatrix * mv;',
        '  gl_PointSize = clamp(uSize * (300.0 / max(0.1, -mv.z)) * uPixelRatio * (0.72 + 0.56 * aTwinkle), 1.0, 64.0);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform sampler2D uMap;',
        'uniform vec3 uColor;',
        'uniform float uOpacity;',
        'uniform float uFade;',
        'varying float vTwinkle;',
        'void main() {',
        '  vec4 d = texture2D(uMap, gl_PointCoord);',
        '  float a = d.a * uOpacity * uFade * (0.62 + 0.52 * vTwinkle);',
        '  if (a < 0.004) discard;',
        '  gl_FragColor = vec4(uColor * (0.85 + 0.25 * vTwinkle), a);',
        '}'
      ].join('\n'),
      transparent: true,
      depthWrite: false,
      depthTest: true
    });
    var points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    points.userData = {
      speeds: speeds,
      phases: phases,
      drift: drift,
      breathe: breathe,
      baseOpacity: opacity,
      baseSize: size,
      area: area,
      height: height,
      count: count
    };
    var tw = new Float32Array(count);
    for (var ti = 0; ti < count; ti++) tw[ti] = Math.random();
    geo.setAttribute('aTwinkle', new THREE.BufferAttribute(tw, 1));
    return points;
  }

  function create(THREE, opts) {
    opts = opts || {};
    var q = opts.quality === 'low' ? 'low' : 'high';
    var area = opts.area || 7.5;
    var height = opts.height || 11;
    var DOT_SIZE = 128;
    var dotData = makeSoftDotTexture(THREE, DOT_SIZE);
    var group = new THREE.Group();

    var layers = q === 'low'
      ? [
          { count: 1500, size: 0.024, opacity: 0.50 },
          { count: 600, size: 0.045, opacity: 0.66 },
          { count: 200, size: 0.080, opacity: 0.82 }
        ]
      : [
          { count: 4500, size: 0.020, opacity: 0.50 },
          { count: 1700, size: 0.038, opacity: 0.66 },
          { count: 500, size: 0.070, opacity: 0.82 }
        ];

    for (var i = 0; i < layers.length; i++) {
      var L = layers[i];
      group.add(makeLayer(THREE, dotData, DOT_SIZE, L.count, L.size, L.opacity, area, height));
    }

    var fade = 1;
    /* «Дыхание» снега: общий плавный цикл (5.4 с) меняет плотность и размер,
       а каждый слой дополнительно мягко пульсирует со своим сдвигом фазы. */
    function update(dt, time) {
      var breath = 0.5 + 0.5 * Math.sin(time * (Math.PI * 2 / 5.4));
      var layerBreath = [0, 1.1, 2.3];
      for (var li = 0; li < group.children.length; li++) {
        var pts = group.children[li];
        var d = pts.userData;
        var pos = pts.geometry.attributes.position.array;
        var local = 0.5 + 0.5 * Math.sin(time * (Math.PI * 2 / 5.4) + (layerBreath[li] || 0));
        var wave = breath * 0.65 + local * 0.35;
        pts.material.uniforms.uOpacity.value = d.baseOpacity * (0.86 + 0.14 * wave);
        pts.material.uniforms.uFade.value = fade;
        pts.material.uniforms.uSize.value = d.baseSize * (0.94 + 0.10 * wave);
        for (var i = 0; i < d.count; i++) {
          var k = i * 3;
          pos[k + 1] -= d.speeds[i] * dt;
          pos[k] += Math.sin(time * 0.55 + d.phases[i]) * d.drift[i] * dt;
          pos[k + 2] += Math.cos(time * 0.4 + d.phases[i]) * d.drift[i] * 0.45 * dt;
          if (pos[k + 1] < -0.4) {
            pos[k + 1] = d.height;
            pos[k] = (Math.random() - 0.5) * d.area * 2;
            pos[k + 2] = (Math.random() - 0.5) * d.area * 2;
          }
          if (pos[k] > d.area) pos[k] = -d.area;
          if (pos[k] < -d.area) pos[k] = d.area;
          if (pos[k + 2] > d.area) pos[k + 2] = -d.area;
          if (pos[k + 2] < -d.area) pos[k + 2] = d.area;
        }
        pts.geometry.attributes.position.needsUpdate = true;
      }
    }

    /* Плавное появление снега (0..1): при перелёте снег проявляется из тумана,
       до перелёта скрыт, в сцене полностью виден. */
    function setFade(v) {
      fade = Math.max(0, Math.min(1, v));
      group.visible = fade > 0.001;
      group.userData.fade = fade;
    }

    function getFade() { return fade; }

    return { group: group, update: update, setFade: setFade, getFade: getFade, layers: layers };
  }

  global.TopNgSnow = { create: create };
})(window);
