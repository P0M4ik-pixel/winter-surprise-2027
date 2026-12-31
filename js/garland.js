(function (global) {
  'use strict';

  var PHRASE = [
    'Моя гордость',
    'Твой голос',
    'Моя муза',
    'Твои объятия',
    'Мой уют',
    'Твои глаза',
    'Моя жизнь',
    'Твоя забота',
    'Моя близкая',
    'Твоя теплота',
    'Моя добрая',
    'С тобой спокойно',
    'Моя хорошая',
    'Твоя нежность',
    'Моя прекрасная',
    'Твои руки',
    'Моя тёплая',
    'Твоя улыбка',
    'Моя сила',
    'Тёплые объятия',
    'Моя удача',
    'Целую нежно',
    'Моя отрада',
    'Целую в носик',
    'Мой дом',
    'Люблю тебя',
    'Мой человек',
    'Будь рядом',
    'Моя радость',
    'Рядом теплее',
    'Моя половинка',
    'С тобой тепло',
    'Моё спокойствие',
    'Твоя любовь',
    'Моё тепло',
    'Родная моя',
    'Моя верная',
    'С тобой хорошо',
    'Мой самый близкий',
    'Ты и я',
    'Моё утро',
    'Самая любимая',
    'Моя поддержка',
    'Домашнее тепло',
    'Моя опора',
    'Лапушка моя',
    'Моя награда',
    'Солнце моё',
    'Моё дыхание',
    'Зайка моя',
    'Моё вдохновение',
    'Наше тепло',
    'Моя единственная',
    'Верю в нас',
    'Моя необыкновенная',
    'С тобой легко',
    'Моя душа',
    'Поцелуй меня',
    'Моя забота',
    'Всегда рядом',
    'Моя нужная',
    'Только ты',
    'Моя надежда',
    'Люблю и целую',
    'Моя защита',
    'Навсегда рядом',
    'Моя умная',
    'Счастье моё',
    'Моя милая',
    'Любимая',
    'Моя желанная',
    'Держу за руку',
    'Моя нежность',
    'Береги себя',
    'Моя смелая',
    'Одна такая',
    'Мой родной',
    'Родные глаза',
    'Мой любимый',
    'Доброе утро',
    'Моё всё',
    'Счастье с тобой',
    'Моя навсегда',
    'Нежно обнимаю',
    'Моё сердцебиение',
    'Родная душа',
    'Мой подарок',
    'Улыбнись',
    'Моя искра',
    'Тихое счастье',
    'Люблю сильно',
    'Солнышко моё',
    'Роднее всех',
    'Всё получится',
    'Любимые руки',
    'Тёплые ладошки',
    'Скучаю',
    'Любовь моя',
    'Люби меня',
    'Нежные слова',
    'Ты не одна',
    'Будь моей',
    'Никогда не отпущу',
    'Рядом с тобой',
    'Обними меня',
    'Крепко-крепко',
    'Сладких снов',
    'Жду тебя',
    'Целую в щёчку',
    'Малышка моя',
    'Котик мой',
    'Мой вечер',
    'Дорогая моя',
    'Пусть сбудется',
    'Наш уют',
    'Не отпускай',
    'Хорошего дня',
    'Каждый день рядом',
    'Праздник мой',
    'Я с тобой',
    'Ближе всех',
    'Твой смех',
    'Моя весна',
    'Обнимаю крепко',
    'Сердце моё',
    'Роднуля моя',
    'Самая родная',
    'Золотце моё',
    'Домашний уют',
    'Самая красивая',
    'Крепко целую',
    'Тихая радость'
  ];

  var STRANDS = [
    { braidPhase: 0 },
    { braidPhase: Math.PI * 2 / 3 },
    { braidPhase: Math.PI * 4 / 3 }
  ];

  /* Фразы в PHRASE уже в перемешанном порядке: соседние не из одной группы
     («Моя …», «Твоя …», «Самая …» и т. д.). Каждая фраза используется не более
     одного раза (счётчик globalWord); лишние остаются в резерве. */
  function makeWordTexture(THREE, word, quality) {
    var font = quality === 'low' ? 76 : 92;
    var measure = document.createElement('canvas').getContext('2d');
    var fontStr = '700 ' + font + 'px "Segoe UI", Arial, sans-serif';
    measure.font = fontStr;
    var textW = measure.measureText(word).width;
    var pad = font * 0.5;
    var W = Math.ceil(textW + pad * 2);
    var H = Math.ceil(font * 1.7);
    var c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    var g = c.getContext('2d');
    g.font = fontStr;
    g.textAlign = 'center';
    g.textBaseline = 'middle';

    var grad = g.createLinearGradient(W * 0.08, 0, W * 0.92, 0);
    grad.addColorStop(0, '#fffdf4');
    grad.addColorStop(0.38, '#ffe4a8');
    grad.addColorStop(0.72, '#ffc46b');
    grad.addColorStop(1, '#fff0c4');
    g.strokeStyle = 'rgba(22,10,4,0.86)';
    g.lineWidth = Math.max(2, font * 0.085);

    function draw() {
      g.fillText(word, W / 2, H * 0.53);
    }

    g.shadowColor = 'rgba(255,178,86,0.82)';
    g.shadowBlur = font * 0.15;
    draw();
    draw();
    g.shadowBlur = 0;
    g.strokeText(word, W / 2, H * 0.53);
    g.fillStyle = grad;
    draw();

    var tex = new THREE.CanvasTexture(c);
    if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = quality === 'low' ? 1 : 4;
    tex.userData = { aspect: W / H };
    return tex;
  }

  function smooth01(x) {
    x = Math.max(0, Math.min(1, x));
    return x * x * (3 - 2 * x);
  }

  function centerPoints(THREE, opts) {
    var points = [];
    var star = new THREE.Vector3(0, opts.starY, 0);
    for (var i = 0; i <= opts.segments; i++) {
      var t = i / opts.segments;
      var y = opts.yTop + (opts.yBottom - opts.yTop) * t;
      var angle = opts.basePhase + t * opts.baseTurns * Math.PI * 2;
      var rad = opts.treeRadius(y) * 0.90 + 0.10;
      var normal = new THREE.Vector3(
        Math.cos(angle) * rad,
        y,
        Math.sin(angle) * rad
      );
      var k = t < opts.topBlend ? smooth01(t / opts.topBlend) : 1;
      points.push(star.clone().lerp(normal, k));
    }
    return points;
  }

  function braidPoints(THREE, centers, strand, braidTurns, braidRadius, topBlend, cum) {
    var points = [];
    var n = centers.length;
    var tangent = new THREE.Vector3();
    var normal = new THREE.Vector3();
    var binormal = new THREE.Vector3();
    var total = cum && cum.length ? cum[cum.length - 1] || 1 : 1;

    for (var i = 0; i < n; i++) {
      var a = centers[Math.max(0, i - 1)];
      var b = centers[Math.min(n - 1, i + 1)];
      tangent.subVectors(b, a).normalize();

      normal.set(centers[i].x, 0, centers[i].z).normalize();
      normal.addScaledVector(tangent, -normal.dot(tangent));
      if (normal.lengthSq() < 1e-5) normal.set(0, 0, 1);
      normal.normalize();

      binormal.crossVectors(tangent, normal).normalize();
      var t = i / (n - 1);
      var taper = t < topBlend ? smooth01(t / topBlend) : 1;
      var radius = braidRadius * taper;
      /* Свивка идёт по длине нити, а не по высоте: при 7 витках коса идёт ровно,
         без растянутых колец. */
      var s = cum && cum.length ? (cum[i] || 0) / total : t;
      var theta = strand.braidPhase + s * braidTurns * Math.PI * 2;
      var point = centers[i].clone()
        .addScaledVector(normal, Math.cos(theta) * radius)
        .addScaledVector(binormal, Math.sin(theta) * radius);
      points.push(point);
    }
    return points;
  }

  function pointAt(points, cum, dist) {
    var lo = 0;
    var hi = cum.length - 1;
    while (lo < hi - 1) {
      var mid = (lo + hi) >> 1;
      if (cum[mid] <= dist) lo = mid;
      else hi = mid;
    }
    var span = cum[hi] - cum[lo] || 1;
    var t = Math.max(0, Math.min(1, (dist - cum[lo]) / span));
    return points[lo].clone().lerp(points[hi], t);
  }

  function wordGeometry(THREE, points, cum, mid, wordLength, wordHeight, flipU) {
    var segs = 6;
    var samples = [];
    for (var s = 0; s <= segs; s++) {
      var d = mid - wordLength * 0.5 + (s / segs) * wordLength;
      samples.push(pointAt(points, cum, d));
    }

    var pos = new Float32Array((segs + 1) * 2 * 3);
    var uv = new Float32Array((segs + 1) * 2 * 2);
    var idx = [];
    var up = new THREE.Vector3(0, 1, 0);
    var tan = new THREE.Vector3();
    var wd = new THREE.Vector3();
    var half = wordHeight * 0.5;

    for (var i = 0; i <= segs; i++) {
      var a = samples[Math.max(0, i - 1)];
      var b = samples[Math.min(segs, i + 1)];
      tan.subVectors(b, a).normalize();
      wd.copy(up).addScaledVector(tan, -up.dot(tan));
      if (wd.lengthSq() < 1e-5) wd.set(0, 0, 1);
      wd.normalize();

      var p = samples[i];
      var o = i * 6;
      pos[o] = p.x - wd.x * half;
      pos[o + 1] = p.y - wd.y * half;
      pos[o + 2] = p.z - wd.z * half;
      pos[o + 3] = p.x + wd.x * half;
      pos[o + 4] = p.y + wd.y * half;
      pos[o + 5] = p.z + wd.z * half;

      var u = i / segs;
      if (flipU) u = 1 - u;
      var q = i * 4;
      uv[q] = u;
      uv[q + 1] = 0;
      uv[q + 2] = u;
      uv[q + 3] = 1;

      if (i < segs) {
        var l = i * 2;
        var r = l + 1;
        var ln = l + 2;
        var rn = l + 3;
        idx.push(l, r, ln, r, rn, ln);
      }
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeBoundingSphere();
    return geo;
  }

  function create(THREE, opts) {
    var quality = opts.quality === 'low' ? 'low' : 'high';
    var treeHeight = opts.treeHeight;
    var treeRadius = opts.treeRadius;
    var group = new THREE.Group();
    group.name = 'text-garland';
    var lines = [];
    var words = [];
    var wires = [];
    var perLine = [];
    var textures = [];
    var wordH = quality === 'low' ? 0.118 : 0.126;
    var gap = quality === 'low' ? 0.09 : 0.075;
    var balls = opts.balls || [];

    function hitsBall(p, margin) {
      for (var b = 0; b < balls.length; b++) {
        var ball = balls[b];
        if (ball.x * ball.x + ball.z * ball.z < 0.04) continue;
        var dx = p.x - ball.x;
        var dy = p.y - ball.y;
        var dz = p.z - ball.z;
        var rr = ball.r + margin;
        if (dx * dx + dy * dy + dz * dz < rr * rr) return true;
      }
      return false;
    }

    for (var t = 0; t < PHRASE.length; t++) {
      textures.push(makeWordTexture(THREE, PHRASE[t], quality));
    }

    var cfg = {
      segments: quality === 'low' ? 180 : 320,
      treeRadius: treeRadius,
      yTop: treeHeight + 0.22,
      yBottom: 0.55,
      starY: treeHeight + 0.30,
      topBlend: 0.16,
      basePhase: 0.35,
      baseTurns: quality === 'low' ? 5.5 : 7.0
    };
    var braidRadius = quality === 'low' ? 0.10 : 0.12;
    var braidTurns = quality === 'low' ? 4.2 : 5.2;
    cfg.balls = opts.balls || [];
    cfg.avoidMargin = braidRadius + 0.08;
    var centers = centerPoints(THREE, cfg);
    var centerCum = [0];
    var centerLen = 0;
    for (var ci = 1; ci < centers.length; ci++) {
      centerLen += centers[ci].distanceTo(centers[ci - 1]);
      centerCum.push(centerLen);
    }

    var order = PHRASE.map(function (_, i) { return i; });
    var globalWord = 0;

    for (var h = 0; h < STRANDS.length; h++) {
      var conf = STRANDS[h];
      var points = braidPoints(THREE, centers, conf, braidTurns, braidRadius, cfg.topBlend, centerCum);
      var cum = [0];
      var length = 0;
      for (var i = 1; i < points.length; i++) {
        length += points[i].distanceTo(points[i - 1]);
        cum.push(length);
      }

      var topIdx = Math.floor(cfg.topBlend * (points.length - 1));
      var cursor = (cum[topIdx] || 0) + 0.08 + h * 0.18;
      var wordIndex = 0;
      var lineWords = 0;
      var lineQuota = Math.ceil((order.length - globalWord) / (STRANDS.length - h));
      while (cursor < length - 0.2 && lineWords < lineQuota) {
        if (globalWord >= order.length) break;
        var wi = order[globalWord];
        var tex = textures[wi];
        var wWorld = wordH * tex.userData.aspect;
        var mid = cursor + wWorld * 0.5;
        if (mid > length - 0.12) break;

        if (hitsBall(pointAt(points, cum, mid), 0.015)) {
          cursor += 0.05;
          continue;
        }

        var pos = pointAt(points, cum, mid);
        var radial = new THREE.Vector3(pos.x, 0, pos.z).normalize();
        var pA = pointAt(points, cum, Math.max(0, mid - 0.08));
        var pB = pointAt(points, cum, Math.min(length, mid + 0.08));
        var tangent = pB.sub(pA).normalize();
        var upVec = new THREE.Vector3(0, 1, 0);
        var xAxis = new THREE.Vector3().crossVectors(upVec, radial).normalize();
        var tProj = tangent.addScaledVector(radial, -tangent.dot(radial));
        var flipU = tProj.lengthSq() > 1e-6 && tProj.dot(xAxis) < 0;
        var wGeo = wordGeometry(THREE, points, cum, mid, wWorld, wordH, flipU);
        var mat = new THREE.MeshBasicMaterial({
          map: tex,
          color: 0xffffff,
          transparent: false,
          opacity: 1,
          alphaTest: 0.28,
          side: THREE.FrontSide,
          depthTest: true,
          depthWrite: true,
          blending: THREE.NormalBlending,
          toneMapped: false
        });
        var mesh = new THREE.Mesh(wGeo, mat);
        mesh.renderOrder = 5;
        mesh.userData = {
          phase: h * 1.4,
          twinkle: wordIndex * 0.61 + h * 1.7,
          word: PHRASE[wi]
        };
        group.add(mesh);
        words.push(mesh);
        lineWords++;
        globalWord++;

        cursor = mid + wWorld * 0.5 + gap;
        wordIndex++;
      }
      perLine.push(lineWords);

      var wirePos = [];
      for (var wi = 0; wi < points.length - 1; wi++) {
        if (hitsBall(points[wi], 0.03) || hitsBall(points[wi + 1], 0.03)) continue;
        wirePos.push(
          points[wi].x, points[wi].y, points[wi].z,
          points[wi + 1].x, points[wi + 1].y, points[wi + 1].z
        );
      }
      var wireGeo = new THREE.BufferGeometry();
      wireGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(wirePos), 3));
      var wireMat = new THREE.LineBasicMaterial({
        color: 0xffc98e,
        transparent: true,
        opacity: 0.55,
        depthTest: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false
      });
      var wire = new THREE.LineSegments(wireGeo, wireMat);
      wire.renderOrder = 3;
      group.add(wire);
      wires.push(wire);
      lines.push({ wire: wire, phase: conf.braidPhase, words: lineWords });
    }

    function update(dt, time) {
      for (var i = 0; i < words.length; i++) {
        var mesh = words[i];
        var ud = mesh.userData;
        var tw = 0.5 + 0.5 * Math.sin(time * 2.8 + ud.twinkle);
        var spark = 0.5 + 0.5 * Math.sin(time * 5.7 + ud.twinkle * 1.9);
        var wave = Math.max(tw, spark * 0.9);
        var hue = 0.095 + 0.035 * (0.5 + 0.5 * Math.sin(time * 0.8 + ud.phase));
        mesh.material.opacity = 1;
        mesh.material.color.setHSL(hue, 0.82 - 0.38 * wave, 0.70 + 0.24 * wave);
      }
      for (var l = 0; l < wires.length; l++) {
        var waveL = 0.5 + 0.5 * Math.sin(time * 1.1 + l * 1.6);
        var hueL = 0.10 + 0.03 * (0.5 + 0.5 * Math.sin(time * 0.4 + l));
        wires[l].material.opacity = 0.28 + 0.08 * waveL;
        wires[l].material.color.setHSL(hueL, 0.72, 0.66);
      }
    }

    return {
      group: group,
      lines: lines,
      words: words,
      wires: wires,
      count: lines.length,
      wordCount: words.length,
      perLine: perLine,
      update: update
    };
  }

  global.TopNgGarland = { create: create };
})(window);
