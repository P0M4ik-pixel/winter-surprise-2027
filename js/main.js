/* ==========================================================================
   Top_NG_Site — сборка
   Ёлка: A (форма GigaChat + переработанные иглы MiniMax).
   Земля/фон/свет: GigaChat. Шары: посадка MiniMax, цвет/гравировка Sonnet.
   Камера и финал: Sonnet. Старт и ошибки: Deepseek. Загрузчик: MiniMax.
   Гирлянда: 3D-слова на трёх переплетённых нитях, видна с запуска.
   ========================================================================== */
(function () {
  'use strict';
  window.__topNgMainLoaded = true;

  var THREE = window.THREE;
  var OrbitControls = THREE && THREE.OrbitControls;
  var CFG = window.TOP_NG || {};
  var $ = function (s) { return document.getElementById(s); };

  var stage, preloader, loaderFill, loaderPct, startScreen, phraseForm, phraseInput,
    fieldWrap, startBtn, qualityBtns, finale, finText, finFx, snowFx, cdnError, glFallback;
  var soundBtn = null, bgm = null, musicHint = null;

  var renderer, scene, camera, controls, clock;
  var env = null, tree = null, balls = null, garland = null, star = null, snow = null,
    fw = null, sparks = null;
  var finParticles = [], finNextBurst = 0, finActive = false, finShownAt = 0;
  var snowFxCtx = null, snowFxFlakes = [], snowFxActive = false, snowFxT = 0, snowFxDur = 3.6;
  var TREE_H = 4.6, TARGET = null;
  var quality = 'high', preset = null;
  var state = 'loading';
  var tween = null, raycaster = null, pointerNDC = null;
  var down = null, restorePos = null, restoreTarget = null;
  var startAz = 0.5;
  var finaleTimers = [];
  var lastTime = 0;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function easeIO(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function isMobile() {
    var ua = navigator.userAgent || '';
    var phone = /Android.*Mobile|iPhone|iPod|Windows Phone|BlackBerry|IEMobile|Opera Mini/i.test(ua);
    var tablet = /iPad|Tablet|PlayBook|Silk|Android(?!.*Mobile)/i.test(ua);
    var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (phone) return true;
    if (tablet) return false;
    return !!(coarse && Math.min(window.innerWidth || 9999, window.innerHeight || 9999) < 520);
  }
  function detectQuality() { return isMobile() ? 'low' : 'high'; }

  function setProgress(pct) {
    var v = clamp(Math.round(pct), 0, 100);
    if (loaderFill) loaderFill.style.width = v + '%';
    if (loaderPct) loaderPct.textContent = v + '%';
  }

  function hidePreloader() {
    if (!preloader) return;
    preloader.classList.add('hidden');
  }

  function showCdnError(title, sub) {
    stopAllAudio();
    if (preloader) preloader.classList.add('hidden');
    if (startScreen) startScreen.classList.add('hidden');
    if (cdnError) {
      var t = cdnError.querySelector('.err-title');
      var s = cdnError.querySelector('.err-sub');
      if (t && title) t.textContent = title;
      if (s && sub) s.textContent = sub;
      cdnError.classList.remove('hidden');
    }
  }

  function showGlFallback(title, sub) {
    stopAllAudio();
    if (preloader) preloader.classList.add('hidden');
    if (startScreen) startScreen.classList.add('hidden');
    if (glFallback) {
      var t = glFallback.querySelector('.gl-title');
      var s = glFallback.querySelector('.gl-note');
      if (t && title) t.textContent = title;
      if (s && sub) s.textContent = sub;
      glFallback.classList.remove('hidden');
    }
  }

  function webglOk() {
    try {
      var c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext &&
        (c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) { return false; }
  }

  /* ---------------------------------------------------------------- камера */
  function overviewDistance() {
    var tv = Math.tan(camera.fov * Math.PI / 360);
    var hNeed = TREE_H * 0.68;
    var wNeed = 3.7;
    return Math.max(hNeed / tv, wNeed / (2 * tv * camera.aspect)) * 1.06;
  }

  function overviewPosition(az) {
    var d = overviewDistance();
    return new THREE.Vector3(
      Math.cos(az) * d,
      TARGET.y + d * 0.12,
      Math.sin(az) * d
    );
  }

  function setInitialCamera() {
    var d = overviewDistance() + 18;
    camera.position.set(Math.cos(startAz) * d, TARGET.y + d * 0.12, Math.sin(startAz) * d);
    controls.target.copy(TARGET);
    camera.lookAt(TARGET);
    controls.update();
    if (scene.fog) { scene.fog.near = 0.5; scene.fog.far = 20; }
  }

  function flyTo(pos, target, dur, onDone) {
    tween = {
      t: 0,
      dur: dur || 1,
      fromPos: camera.position.clone(),
      toPos: pos.clone(),
      fromTgt: controls.target.clone(),
      toTgt: target.clone(),
      onDone: onDone || null
    };
    controls.enabled = false;
  }

  function flyToWithFog(pos, target, dur, onDone) {
    var fromNear = scene.fog ? scene.fog.near : 0;
    var fromFar = scene.fog ? scene.fog.far : 0;
    tween = {
      t: 0,
      dur: dur || 1,
      fromPos: camera.position.clone(),
      toPos: pos.clone(),
      fromTgt: controls.target.clone(),
      toTgt: target.clone(),
      fogFrom: { near: fromNear, far: fromFar },
      fogTo: { near: 9, far: 29 },
      onDone: onDone || null
    };
    controls.enabled = false;
  }

  function updateTween(dt) {
    if (!tween) return;
    tween.t += dt / tween.dur;
    var k = clamp(tween.t, 0, 1);
    var e = easeIO(k);
    camera.position.lerpVectors(tween.fromPos, tween.toPos, e);
    controls.target.lerpVectors(tween.fromTgt, tween.toTgt, e);
    if (tween.fogFrom && scene.fog) {
      scene.fog.near = tween.fogFrom.near + (tween.fogTo.near - tween.fogFrom.near) * e;
      scene.fog.far = tween.fogFrom.far + (tween.fogTo.far - tween.fogFrom.far) * e;
      if (snow && snow.setFade) snow.setFade(clamp(k * 1.08, 0, 1));
    }
    controls.update();
    if (k >= 1) {
      var cb = tween.onDone;
      tween = null;
      if (cb) cb();
    }
  }

  /* ---------------------------------------------------------------- сцена */
  function disposeObject(obj) {
    if (!obj) return;
    if (obj.parent) obj.parent.remove(obj);
    obj.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        var ms = Array.isArray(o.material) ? o.material : [o.material];
        ms.forEach(function (m) {
          for (var k in m) {
            if (m[k] && m[k].isTexture) m[k].dispose();
          }
          m.dispose();
        });
      }
    });
  }

  function buildTreeOnly() {
    tree = window.TopNgTree.create(THREE, { quality: quality });
    TREE_H = tree.height;
    scene.add(tree.group);
  }

  function buildBallsOnly() {
    balls = window.TopNgBalls.create(THREE, {
      phrases: CFG.PHRASES,
      colors: CFG.BALL_COLORS,
      types: CFG.BALL_TYPES,
      count: preset.ballCount,
      quality: quality,
      treeHeight: TREE_H,
      treeRadius: tree.radiusAt,
      renderer: renderer
    });
    scene.add(balls.group);
  }

  function buildGarlandOnly() {
    var ballSpecs = [];
    if (balls && balls.meshes) {
      balls.meshes.forEach(function (m) {
        ballSpecs.push({
          x: m.position.x,
          y: m.position.y,
          z: m.position.z,
          r: (m.userData && m.userData.radius) || 0.15
        });
      });
    }
    garland = window.TopNgGarland.create(THREE, {
      quality: quality,
      treeHeight: TREE_H,
      treeRadius: tree.radiusAt,
      camera: camera,
      balls: ballSpecs
    });
    tree.group.add(garland.group);
  }

  function buildStarOnly() {
    star = window.TopNgStar.create(THREE, {
      y: TREE_H + 0.30,
      quality: quality,
      scale: 0.46,
      envMap: env ? env.envMap : null
    });
    scene.add(star.group);
    if (star.light) scene.add(star.light);
  }

  function buildSnowOnly() {
    snow = window.TopNgSnow.create(THREE, { quality: quality, area: 8, height: 11 });
    if (snow.setFade) {
      snow.setFade(state === 'scene' || state === 'focus' || state === 'finale' ? 1 : 0);
    }
    scene.add(snow.group);
  }

  function buildFireworksOnly() {
    fw = window.TopNgFireworks.create(THREE, { quality: quality });
    scene.add(fw.points);
  }

  function buildSparksOnly() {
    sparks = window.TopNgSparks.create(THREE, {
      quality: quality,
      treeHeight: TREE_H,
      treeRadius: tree.radiusAt
    });
    scene.add(sparks.points);
  }

  function rebuildScene() {
    stopSnowFx();
    if (tree) disposeObject(tree.group);
    if (balls) disposeObject(balls.group);
    if (star) {
      disposeObject(star.group);
      if (star.light && star.light.parent) star.light.parent.remove(star.light);
    }
    if (snow) disposeObject(snow.group);
    if (fw) disposeObject(fw.points);
    if (sparks) disposeObject(sparks.points);
    tree = balls = garland = star = snow = fw = sparks = null;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === 'high' ? 2 : 1.25));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = quality === 'high';

    buildTreeOnly();
    buildBallsOnly();
    buildGarlandOnly();
    buildStarOnly();
    buildSnowOnly();
    buildFireworksOnly();
    buildSparksOnly();
    renderer.render(scene, camera);
  }

  /* ---------------------------------------------------------------- снег перелёта */
  function sizeSnowFx() {
    if (!snowFx) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = window.innerWidth, h = window.innerHeight;
    var pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (snowFx.width !== pw || snowFx.height !== ph) {
      snowFx.width = pw;
      snowFx.height = ph;
    }
    snowFx.userData = { w: w, h: h, dpr: dpr };
  }

  function startSnowFx() {
    if (!snowFx) return;
    sizeSnowFx();
    snowFx.classList.add('show');
    snowFxCtx = snowFx.getContext('2d');
    var w = window.innerWidth, h = window.innerHeight;
    var count = quality === 'low' ? 55 : 110;
    snowFxFlakes = [];
    for (var i = 0; i < count; i++) {
      snowFxFlakes.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.8 + Math.random() * 2.4,
        vy: 28 + Math.random() * 75,
        sway: 8 + Math.random() * 22,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.25 + Math.random() * 0.55
      });
    }
    snowFxActive = true;
    snowFxT = 0;
  }

  function stopSnowFx() {
    snowFxActive = false;
    snowFxFlakes = [];
    if (snowFx) snowFx.classList.remove('show');
    if (snowFxCtx && snowFx) {
      snowFxCtx.setTransform(1, 0, 0, 1, 0, 0);
      snowFxCtx.clearRect(0, 0, snowFx.width, snowFx.height);
    }
  }

  function updateSnowFx(dt, time) {
    if (!snowFxActive || !snowFx || !snowFxCtx) return;
    snowFxT += dt;
    if (snowFxT >= snowFxDur) { stopSnowFx(); return; }
    snowFx.classList.add('show');
    var ud = snowFx.userData || { w: window.innerWidth, h: window.innerHeight, dpr: 1 };
    var w = ud.w, h = ud.h;
    var ctx = snowFxCtx;
    ctx.setTransform(ud.dpr, 0, 0, ud.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    var inn = Math.min(1, snowFxT / 0.45);
    var out = Math.min(1, (snowFxDur - snowFxT) / 0.7);
    var env = Math.max(0, Math.min(1, Math.min(inn, out)));
    ctx.fillStyle = '#e2f2ff';
    for (var i = 0; i < snowFxFlakes.length; i++) {
      var f = snowFxFlakes[i];
      f.y += f.vy * dt;
      f.x += Math.sin(time * 0.7 + f.phase) * f.sway * dt;
      if (f.y > h + 8) { f.y = -8; f.x = Math.random() * w; }
      if (f.x < -8) f.x = w + 8;
      if (f.x > w + 8) f.x = -8;
      ctx.globalAlpha = f.alpha * env;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* ---------------------------------------------------------------- звук */
  var MUSIC_VOL = 0.46;
  var musicFadeTimer = null;
  var sfx = {};
  var SFX_SRC = {
    ball: 'assets/sfx-ball-chime.mp3',
    star: 'assets/sfx-star-arpeggio.mp3',
    whoosh: 'assets/sfx-whoosh-soft.mp3',
    error: 'assets/sfx-error-wood.mp3',
    finale: 'assets/sfx-finale-swell.mp3',
    firework: 'assets/sfx-firework-distant.mp3'
  };
  var SFX_VOL = { ball: 0.2, star: 0.65, whoosh: 0.3, error: 0.45, finale: 0.42, firework: 0.3 };
  /* На старте грузим только короткие звуки; тяжёлые — после стартового экрана. */
  var SFX_PRELOAD = ['ball', 'error', 'whoosh'];

  function makeSfx(name) {
    if (sfx[name]) return sfx[name];
    if (!SFX_SRC[name]) return null;
    try {
      var a = new Audio();
      a.preload = 'auto';
      a.src = SFX_SRC[name];
      a.volume = SFX_VOL[name] || 0.45;
      if (name === 'firework') a.loop = true;
      if (bgm && bgm.muted) a.muted = true;
      a.addEventListener('error', (function (n) {
        return function () { if (window.console) console.warn('[звук] файл не загрузился: ' + n); };
      })(name));
      sfx[name] = a;
      return a;
    } catch (e) { return null; }
  }

  function initSfx() {
    SFX_PRELOAD.forEach(function (name) { makeSfx(name); });
  }

  function warmSfx() {
    ['star', 'finale', 'firework'].forEach(function (name) {
      var a = makeSfx(name);
      if (a) { try { a.load(); } catch (e) {} }
    });
  }

  function primeMusic() {
    if (!bgm) return;
    try {
      if (bgm.preload !== 'auto') {
        bgm.preload = 'auto';
        bgm.load();
      }
    } catch (e) {}
    if (bgm.paused && !bgm.muted) playMusic();
  }

  function playSfx(name) {
    if (!bgm || bgm.muted) return;
    var el = sfx[name] || makeSfx(name);
    if (!el) return;
    try {
      el.pause();
      el.currentTime = 0;
      el.volume = SFX_VOL[name] || 0.45;
      /* Без изменения скорости: растянутый whoosh звучал искусственно. */
      el.playbackRate = 1;
      el.muted = false;
      var p = el.play();
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }

  function stopSfx(name) {
    var el = sfx[name];
    if (!el) return;
    try { el.pause(); el.currentTime = 0; } catch (e) {}
  }

  function hideMusicHint() {
    if (musicHint) musicHint.classList.add('hidden');
  }

  function showMusicHintIfBlocked() {
    if (!musicHint) return;
    var blocked = !!(bgm && bgm.paused && !bgm.muted &&
      (state === 'loading' || state === 'start'));
    musicHint.classList.toggle('hidden', !blocked);
  }

  function stopAllAudio() {
    hideMusicHint();
    if (musicFadeTimer) { clearInterval(musicFadeTimer); musicFadeTimer = null; }
    if (bgm) { try { bgm.pause(); bgm.currentTime = 0; } catch (e) {} }
    if (!sfx) return;
    for (var name in sfx) {
      if (Object.prototype.hasOwnProperty.call(sfx, name)) stopSfx(name);
    }
  }

  function applyMute() {
    var off = !!(bgm && bgm.muted);
    for (var name in sfx) {
      if (!Object.prototype.hasOwnProperty.call(sfx, name)) continue;
      try { sfx[name].muted = off; } catch (e) {}
    }
  }

  function updateSoundBtn() {
    if (!soundBtn || !bgm) return;
    var off = bgm.muted;
    soundBtn.classList.toggle('is-off', off);
    soundBtn.setAttribute('aria-pressed', off ? 'false' : 'true');
    soundBtn.setAttribute('aria-label', off ? 'Включить звук' : 'Выключить звук');
    soundBtn.title = off ? 'Включить звук' : 'Выключить звук';
    soundBtn.textContent = off ? '🔇' : '🔊';
  }

  function fadeMusic(target, dur) {
    if (!bgm) return;
    if (musicFadeTimer) { clearInterval(musicFadeTimer); musicFadeTimer = null; }
    var from = bgm.volume;
    var t0 = performance.now();
    musicFadeTimer = setInterval(function () {
      var k = Math.min(1, (performance.now() - t0) / dur);
      try { bgm.volume = Math.max(0, Math.min(1, from + (target - from) * k)); } catch (e) {}
      if (k >= 1) { clearInterval(musicFadeTimer); musicFadeTimer = null; }
    }, 60);
  }

  function playMusic() {
    if (!bgm || bgm.muted) return;
    var p;
    try { p = bgm.play(); } catch (e) {}
    if (p && p.then) {
      p.then(function () { fadeMusic(MUSIC_VOL, 1200); hideMusicHint(); }).catch(function () {});
    } else {
      fadeMusic(MUSIC_VOL, 1200);
      hideMusicHint();
    }
  }

  function toggleMusic() {
    if (!bgm) return;
    bgm.muted = !bgm.muted;
    applyMute();
    if (!bgm.muted) {
      if (bgm.paused) playMusic();
      else fadeMusic(MUSIC_VOL, 300);
    }
    updateSoundBtn();
    if (bgm.muted) hideMusicHint();
    else if (bgm.paused) showMusicHintIfBlocked();
  }

  function bindAudio() {
    soundBtn = $('soundBtn');
    bgm = $('bgm');
    initSfx();
    if (!bgm) return;
    bgm.volume = 0;
    bgm.muted = false;
    updateSoundBtn();
    if (soundBtn) {
      soundBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        toggleMusic();
      });
    }
    /* Автозапуск разрешён не везде — стартуем по первому жесту и не снимаем
       обработчики, пока музыка реально не пойдёт (важно для iOS/Android). */
    var unlockEvents = ['pointerdown', 'touchstart', 'touchend', 'click', 'keydown'];
    var off = function () {
      unlockEvents.forEach(function (ev) {
        document.removeEventListener(ev, kick, true);
      });
    };
    var kick = function () {
      if (!bgm.muted && bgm.paused) playMusic();
    };
    unlockEvents.forEach(function (ev) {
      document.addEventListener(ev, kick, true);
    });
    bgm.addEventListener('playing', function () { off(); hideMusicHint(); });
    bgm.addEventListener('error', function () {
      hideMusicHint();
      if (window.console) console.warn('[музыка] файл не загрузился');
    });
  }

  /* ---------------------------------------------------------------- старт */
  function showStartScreen() {
    state = 'start';
    stopSnowFx();
    hidePreloader();
    if (startScreen) startScreen.classList.remove('hidden');
    syncQualityButtons();
    setTimeout(primeMusic, 250);
    setTimeout(showMusicHintIfBlocked, 700);
    setTimeout(showMusicHintIfBlocked, 1500);
    setTimeout(warmSfx, 1200);
    setTimeout(function () {
      if (phraseInput) { try { phraseInput.focus(); } catch (e) {} }
    }, 300);
  }

  function syncQualityButtons() {
    if (!qualityBtns) return;
    for (var i = 0; i < qualityBtns.length; i++) {
      qualityBtns[i].classList.toggle('active', qualityBtns[i].getAttribute('data-q') === quality);
    }
  }

  function startTransition() {
    if (state !== 'start') return;
    state = 'transition';
    hideMusicHint();
    playSfx('whoosh');
    if (bgm && bgm.paused && !bgm.muted) playMusic();
    if (startScreen) {
      startScreen.classList.add('is-out');
      setTimeout(function () { startScreen.classList.add('hidden'); }, 750);
    }
    controls.autoRotate = false;
    if (snow && snow.setFade) snow.setFade(0);
    startSnowFx();
    var to = overviewPosition(startAz);
    flyToWithFog(to, TARGET, 3.6, function () {
      state = 'scene';
      controls.enabled = true;
      controls.autoRotate = true;
      controls.autoRotateSpeed = 0.35;
      if (snow && snow.setFade) snow.setFade(1);
      stopSnowFx();
    });
  }

  function validatePhrase(value) {
    return String(value || '').trim().toLowerCase() === CFG.SECRET;
  }

  function shakeField() {
    if (!fieldWrap) return;
    playSfx('error');
    fieldWrap.classList.remove('error');
    void fieldWrap.offsetWidth;
    fieldWrap.classList.add('error');
    setTimeout(function () { fieldWrap.classList.remove('error'); }, 700);
  }

  /* ---------------------------------------------------------------- фокус */
  function focusBall(mesh) {
    if (!mesh || state !== 'scene') return;
    playSfx('ball');
    state = 'focus';
    restorePos = camera.position.clone();
    restoreTarget = controls.target.clone();
    var p = mesh.position.clone();
    var r = mesh.userData.radius || 0.18;
    var outward = new THREE.Vector3(p.x, 0, p.z);
    if (outward.lengthSq() < 1e-4) outward.set(0, 0, 1);
    outward.normalize();
    var camPos = p.clone().add(outward.multiplyScalar(r * 6 + 0.5));
    camPos.y = p.y + r * 0.22;
    flyTo(camPos, p, 0.85, function () {
      controls.enabled = true;
      controls.autoRotate = false;
      controls.minDistance = Math.max(0.45, r * 2.2);
    });
  }

  function unfocus() {
    if (state !== 'focus') return;
    state = 'scene';
    var dir = camera.position.clone().sub(controls.target);
    var az = Math.atan2(dir.z, dir.x);
    var to = overviewPosition(az);
    flyTo(to, TARGET, 0.9, function () {
      controls.enabled = true;
      controls.autoRotate = true;
      controls.autoRotateSpeed = 0.35;
      controls.minDistance = 1.1;
    });
  }

  /* ---------------------------------------------------------------- финал */
  function buildFinText() {
    if (!finText) return;
    finText.innerHTML = '';
    var text = 'С Новым годом, любимая!';
    var words = text.split(' ');
    words.forEach(function (word, wi) {
      var w = document.createElement('span');
      w.className = 'w';
      w.textContent = word;
      w.style.setProperty('--i', String(wi));
      finText.appendChild(w);
      if (wi < words.length - 1) finText.appendChild(document.createTextNode(' '));
    });
  }

  /* 2D-эффекты финала (из Sonnet5.5_NG_Site): снег, звёздочки-искры и дополнительные залпы. */
  function sizeFinFx() {
    if (!finFx) return;
    var w = window.innerWidth, h = window.innerHeight;
    if (finFx.width !== w || finFx.height !== h) { finFx.width = w; finFx.height = h; }
  }

  function clearFinFx() {
    if (!finFx) return;
    var g = finFx.getContext('2d');
    if (g) g.clearRect(0, 0, finFx.width, finFx.height);
  }

  function drawFinFx(dt, now) {
    if (!finFx) return;
    sizeFinFx();
    var g = finFx.getContext('2d');
    if (!g) return;
    var w = finFx.width, h = finFx.height, i;
    g.clearRect(0, 0, w, h);
    var maxP = quality === 'high' ? 140 : 70;
    while (finParticles.length < maxP) {
      var kind = Math.random();
      finParticles.push(kind < 0.55
        ? { t: 'snow', x: Math.random() * w, y: -10 - Math.random() * h * 0.3, vy: 30 + Math.random() * 60, vx: (Math.random() - 0.5) * 20, r: 1 + Math.random() * 2.6, ph: Math.random() * 6 }
        : { t: 'spark', x: w * (0.1 + Math.random() * 0.8), y: h * (0.25 + Math.random() * 0.5), life: 0, max: 1.2 + Math.random() * 1.8, r: 1 + Math.random() * 2.4 });
    }
    g.globalCompositeOperation = 'lighter';
    for (i = finParticles.length - 1; i >= 0; i--) {
      var p = finParticles[i];
      if (p.t === 'snow') {
        p.y += p.vy * dt; p.x += (p.vx + Math.sin(now / 900 + p.ph) * 14) * dt;
        g.fillStyle = 'rgba(225,238,255,0.75)';
        g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.283); g.fill();
        if (p.y > h + 10) finParticles.splice(i, 1);
      } else {
        p.life += dt;
        var f = p.life / p.max;
        if (f >= 1) { finParticles.splice(i, 1); continue; }
        var a = Math.sin(Math.PI * f), s = p.r * (1 + a * 1.6);
        g.strokeStyle = 'rgba(210,230,255,' + (0.8 * a) + ')'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(p.x - s * 3, p.y); g.lineTo(p.x + s * 3, p.y); g.moveTo(p.x, p.y - s * 3); g.lineTo(p.x, p.y + s * 3); g.stroke();
        g.fillStyle = 'rgba(255,255,255,' + (0.9 * a) + ')';
        g.beginPath(); g.arc(p.x, p.y, s * 0.7, 0, 6.283); g.fill();
      }
    }
    g.globalCompositeOperation = 'source-over';
    if (now > finNextBurst) {
      if (fw) fw.launchBurst(camera);
      finNextBurst = now + 1400 + Math.random() * 900;
    }
  }

  function showFinale() {
    if (state !== 'finale') return;
    playSfx('finale');
    finParticles = [];
    finNextBurst = performance.now() + 900;
    finShownAt = performance.now();
    finActive = true;
    sizeFinFx();
    if (finale) finale.classList.add('show');
    if (finText) finText.classList.add('play');
  }

  function startFinale() {
    if (state !== 'scene') return;
    playSfx('star');
    playSfx('firework');
    state = 'finale';
    controls.enabled = false;
    controls.autoRotate = false;
    var az = Math.atan2(camera.position.z, camera.position.x);
    var d = overviewDistance() * 0.78;
    var pos = new THREE.Vector3(Math.cos(az) * d, TARGET.y + 3.1, Math.sin(az) * d);
    flyTo(pos, new THREE.Vector3(0, TREE_H, 0), 1.7);
    [200, 650, 1100, 1550].forEach(function (ms) {
      finaleTimers.push(setTimeout(function () {
        if (fw) fw.launchBurst(camera);
      }, ms));
    });
    finaleTimers.push(setTimeout(function () {
      if (state === 'finale') showFinale();
    }, 1900));
  }

  function endFinale() {
    if (state !== 'finale') return;
    if (finActive && performance.now() - finShownAt < 900) return;
    stopSfx('firework');
    stopSfx('finale');
    stopSfx('star');
    finActive = false;
    if (finale) finale.classList.remove('show');
    if (finText) finText.classList.remove('play');
    finaleTimers.forEach(function (id) { clearTimeout(id); });
    finaleTimers = [];
    state = 'scene';
    finParticles = [];
    setTimeout(clearFinFx, 1300);
    var az = Math.atan2(camera.position.z, camera.position.x);
    flyTo(overviewPosition(az), TARGET, 1.2, function () {
      controls.enabled = true;
      controls.autoRotate = true;
      controls.autoRotateSpeed = 0.35;
    });
  }

  /* ---------------------------------------------------------------- клики */
  function onTap(clientX, clientY) {
    if (state !== 'scene' && state !== 'focus') return;
    if (!raycaster) raycaster = new THREE.Raycaster();
    if (!pointerNDC) pointerNDC = new THREE.Vector2();
    var rect = renderer.domElement.getBoundingClientRect();
    pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNDC, camera);

    var targets = balls ? balls.meshes.slice() : [];
    if (star && star.hit) targets.push(star.hit);
    var hits = raycaster.intersectObjects(targets, false);
    if (hits.length) {
      var obj = hits[0].object;
      if (obj.userData && obj.userData.star) { startFinale(); return; }
      if (obj.userData && obj.userData.isBall) { focusBall(obj); return; }
    }
    if (state === 'focus') unfocus();
  }

  function bindPointer() {
    var el = renderer.domElement;
    el.addEventListener('pointerdown', function (e) {
      down = { x: e.clientX, y: e.clientY, t: performance.now() };
      if (controls) controls.autoRotate = false;
    });
    el.addEventListener('pointerup', function (e) {
      if (!down) return;
      var dx = e.clientX - down.x, dy = e.clientY - down.y;
      var dt = performance.now() - down.t;
      down = null;
      if (dx * dx + dy * dy < 64 && dt < 600) onTap(e.clientX, e.clientY);
    });
    el.addEventListener('pointercancel', function () { down = null; });
  }

  /* ---------------------------------------------------------------- цикл */
  function animate() {
    requestAnimationFrame(animate);
    var dt = Math.min(clock.getDelta(), 0.05);
    var time = clock.elapsedTime;

    updateTween(dt);
    if (star) star.update(dt, time);
    if (tree && tree.update) tree.update(dt, time);
    if (env && env.mist && env.mist.update) env.mist.update(dt, time);
    if (snow) snow.update(dt, time);
    updateSnowFx(dt, time);
    if (garland) {
      garland.group.visible = state !== 'finale';
      garland.update(dt, time);
    }
    if (fw) fw.update(dt);
    if (sparks && state !== 'start' && state !== 'loading') sparks.update(dt);
    if (finActive) drawFinFx(dt, performance.now());
    if (controls && controls.enabled) controls.update();

    renderer.render(scene, camera);
    lastTime = time;
  }

  function onResize() {
    if (!renderer || !camera) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === 'high' ? 2 : 1.25));
    renderer.setSize(window.innerWidth, window.innerHeight);
    sizeFinFx();
    sizeSnowFx();
    renderer.render(scene, camera);
  }

  /* ---------------------------------------------------------------- boot */
  function initRenderer() {
    stage = $('stage');
    renderer = new THREE.WebGLRenderer({
      antialias: quality === 'high',
      alpha: false,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === 'high' ? 2 : 1.25));
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (THREE.sRGBEncoding !== undefined) renderer.outputEncoding = THREE.sRGBEncoding;
    if (THREE.ACESFilmicToneMapping !== undefined) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.0;
    }
    renderer.shadowMap.enabled = quality === 'high';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    stage.appendChild(renderer.domElement);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.05, 140);

    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 1.1;
    controls.maxDistance = 18;
    controls.minPolarAngle = 0.22;
    controls.maxPolarAngle = 1.60;
    controls.rotateSpeed = 0.85;
    controls.zoomSpeed = 0.9;
    controls.autoRotate = false;

    setInitialCamera();
    clock = new THREE.Clock();
    bindPointer();
    window.addEventListener('resize', onResize);
  }

  function boot() {
    preloader = $('preloader');
    loaderFill = $('loader-fill');
    loaderPct = $('loader-pct');
    startScreen = $('startScreen');
    phraseForm = $('phraseForm');
    phraseInput = $('phraseInput');
    fieldWrap = $('fieldWrap');
    startBtn = $('startBtn');
    qualityBtns = document.querySelectorAll('.quality-btn');
    finale = $('finale');
    finText = $('fin-text');
    finFx = $('fin-fx');
    snowFx = $('snowFx');
    cdnError = $('cdnError');
    glFallback = $('glFallback');
    musicHint = $('musicHint');

    /* Музыка запускается сразу при входе на сайт; если браузер запрещает
       автозапуск, те же обработчики поднимут её по первому жесту/клавише. */
    bindAudio();
    primeMusic();
    setTimeout(showMusicHintIfBlocked, 700);
    setTimeout(showMusicHintIfBlocked, 1600);

    if (window.__CDN_FAIL__ || !THREE || !OrbitControls) {
      showCdnError();
      return;
    }
    if (!webglOk()) {
      showGlFallback();
      return;
    }

    TARGET = new THREE.Vector3(0, 2.3, 0);
    quality = detectQuality();
    preset = CFG.QUALITY[quality];
    setProgress(4);

    try {
      initRenderer();
    } catch (e) {
      showCdnError('Не удалось запустить 3D.', 'Обнови страницу или проверь интернет.');
      return;
    }

    phraseForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!validatePhrase(phraseInput.value)) { shakeField(); return; }
      startTransition();
    });

    qualityBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var q = btn.getAttribute('data-q');
        if (!q || q === quality || !CFG.QUALITY[q]) return;
        quality = q;
        preset = CFG.QUALITY[q];
        syncQualityButtons();
        rebuildScene();
      });
    });

    if (finale) finale.addEventListener('click', endFinale);

    buildFinText();

    var steps = [
      { pct: 8, fn: function () {
        env = window.TopNgEnvironment.create(THREE, {
          scene: scene,
          renderer: renderer,
          quality: quality
        });
        if (scene.fog) { scene.fog.near = 0.5; scene.fog.far = 20; }
      } },
      { pct: 28, fn: buildTreeOnly },
      { pct: 52, fn: function () { buildBallsOnly(); buildSnowOnly(); } },
      { pct: 72, fn: function () {
        buildGarlandOnly();
        buildStarOnly();
        buildFireworksOnly();
        buildSparksOnly();
      } }
    ];

    (function next(i) {
      if (i >= steps.length) {
        setProgress(100);
        try { renderer.render(scene, camera); } catch (e) {}
        setTimeout(showStartScreen, 350);
        return;
      }
      setProgress(steps[i].pct);
      setTimeout(function () {
        try {
          steps[i].fn();
          setProgress(steps[i].pct + 12);
          next(i + 1);
        } catch (e) {
          if (window.console) console.error('[ёлка]', e);
          showCdnError('Не удалось собрать сцену.', 'Обнови страницу — и попробуй снова.');
        }
      }, 40);
    })(0);

    animate();
  }

  window.__topNgBoot = boot;
  window.__topNg = {
    get state() { return state; },
    get quality() { return quality; },
    get ballCount() { return balls ? balls.meshes.length : 0; },
    get ballPhrases() {
      var seen = {};
      if (balls) {
        balls.meshes.forEach(function (m) {
          if (m.userData && m.userData.phrase) seen[m.userData.phrase] = true;
        });
      }
      return Object.keys(seen);
    },
    get finaleVisible() { return !!(finale && finale.classList.contains('show')); },
    get garlandLines() { return garland ? garland.count : 0; },
    get garlandWords() { return garland ? garland.wordCount : 0; },
    get garlandPerLine() {
      return garland ? garland.lines.map(function (l) { return l.words; }) : [];
    },
    get scene() { return scene; },
    get camera() { return camera; },
    get renderer() { return renderer; },
    get tween() { return tween; },
    get sfx() { return sfx; },
    get music() { return bgm; },
    tick: function (dt) {
      dt = dt || 0.016;
      updateTween(dt);
      if (star) star.update(dt, clock ? clock.elapsedTime : 0);
      if (tree && tree.update) tree.update(dt, clock ? clock.elapsedTime : 0);
      if (env && env.mist && env.mist.update) env.mist.update(dt, clock ? clock.elapsedTime : 0);
      if (snow) snow.update(dt, clock ? clock.elapsedTime : 0);
      updateSnowFx(dt, clock ? clock.elapsedTime : 0);
      if (garland) {
        garland.group.visible = state !== 'finale';
        garland.update(dt, clock ? clock.elapsedTime : 0);
      }
      if (fw) fw.update(dt);
      if (sparks) sparks.update(dt);
      if (finActive) drawFinFx(dt, performance.now());
      if (controls && controls.enabled) controls.update();
      if (renderer) renderer.render(scene, camera);
    },
    reveal: function () {
      tween = null;
      state = 'scene';
      if (controls) {
        controls.enabled = true;
        controls.autoRotate = false;
        controls.target.copy(TARGET);
      }
      if (camera) {
        camera.position.copy(overviewPosition(startAz));
        camera.lookAt(TARGET);
      }
      if (controls) controls.update();
      if (garland) garland.group.visible = true;
      if (snow && snow.setFade) snow.setFade(1);
      stopSnowFx();
      if (renderer) renderer.render(scene, camera);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
