(() => {
  'use strict';
  const element = id => document.getElementById(id);
  const game = element('game');
  const track = element('track');
  const audio = new RideAudio();
  const renderer = new RideRenderer(track);
  const keys = new Set();
  const fingers = new Map();
  const manual = element('manual');
  const pauseMenu = element('break');
  const results = element('results');
  const scoreString = score => String(score).padStart(6, '0');
  const clock = time => {
    const ticks = Math.round(time * 100);
    return `${String(Math.floor(ticks / 6000)).padStart(2, '0')}:${(ticks % 6000 / 100).toFixed(2).padStart(5, '0')}`;
  };
  const getScene = () => game.dataset.scene;
  const playing = () => ['running', 'countdown'].includes(getScene());
  const activeDialog = () => document.querySelector('dialog[open]');
  const text = (id, value) => {
    const node = element(id);
    if (node.textContent !== String(value)) node.textContent = value;
  };
  const setIcon = (id, icon, label, shortcut) => {
    const button = element(id);
    button.setAttribute('aria-label', label);
    button.title = `${label} (${shortcut})`;
    button.querySelector('use').setAttribute('href', '#' + icon);
  };
  function read(key) {
    try { return localStorage.getItem('ringRider.' + key); }
    catch { return null; }
  }
  function save(key, value) {
    try { localStorage.setItem('ringRider.' + key, String(value)); }
    catch { return false; }
    return true;
  }

  let race;
  let record = Number(read('record')) || 0;
  let countdown = 0;
  let noticeTimer = 0;
  let important = false;
  let lastFrame = 0;
  let animation = 0;
  let messageTimeout;
  let drag = null;
  let loading = false;
  let loadError = false;
  const bindings = {
    ArrowLeft:'left', KeyA:'left', ArrowRight:'right', KeyD:'right',
    ArrowDown:'brake', KeyS:'brake', Space:'boost', ArrowUp:'boost', KeyW:'boost'
  };
  const hud = {
    record:element('record'), power:element('energy'), course:element('progress'),
    shield:element('barrier'), notice:element('notice'), charge:document.querySelector('.charge')
  };

  function setScene(scene) {
    game.dataset.scene = scene;
    const home = scene === 'home';
    element('home').hidden = !home;
    element('race').hidden = home;
    element('view').hidden = home;
    element('pause').hidden = home;
    element('fullscreen').hidden = !home || !document.fullscreenEnabled;
    if (!playing()) {
      releaseControls();
      audio.update(0, false, false);
      cancelAnimationFrame(animation);
    }
  }

  function message(value) {
    const node = element('message');
    node.hidden = false;
    node.textContent = value;
    clearTimeout(messageTimeout);
    messageTimeout = setTimeout(() => { node.hidden = true; }, 2800);
  }

  function announce(value, kind = '', duration = .94, priority = false) {
    if (!priority && important && noticeTimer > 0) return;
    important = priority;
    noticeTimer = duration;
    hud.notice.dataset.kind = kind;
    hud.notice.textContent = value;
  }

  function event(name) {
    renderer.reaction(name);
    switch (name) {
      case 'pickup':
        audio.play('pickup');
        announce('金环 +250', 'bonus', .66);
        break;
      case 'shield':
        audio.play('pickup');
        announce('护盾就绪', 'boost', .98, true);
        break;
      case 'protected':
        audio.play('pass');
        announce('护盾抵挡', 'boost', .95, true);
        break;
      case 'pass':
        audio.play('pass');
        announce('超车 +500', 'bonus', .75);
        break;
      case 'draft':
        announce('尾流充能', 'boost', .62);
        break;
      case 'near':
        audio.play('pass');
        announce('擦身而过 +150', 'bonus', .69);
        break;
      case 'rail':
      case 'hit':
        audio.play('hit');
        announce(name === 'rail' ? '擦碰护栏' : '撞上陨石', 'danger', .92, true);
        break;
      case 'zone':
        audio.play('go');
        announce('进入' + Race.zones[race.zone], 'bonus', 1.6, true);
        break;
      case 'boost':
        audio.play('boost');
        break;
    }
  }

  function updateHud() {
    text('position', race.rank);
    text('zoneNum', '0' + (race.zone + 1));
    text('zone', Race.zones[race.zone]);
    text('points', scoreString(race.score));
    text('ringCount', `${race.rings % 3}/3`);
    text('velocity', Math.round(race.speed * 3.6));
    hud.shield.classList.toggle('active', race.shield);
    hud.charge.classList.toggle('powered', race.boosting || race.drafting);
    hud.power.style.transform = `scaleX(${race.energy})`;
    hud.course.style.transform = `scaleX(${race.distance / Race.lengthMeters})`;
  }

  function resetClock() {
    cancelAnimationFrame(animation);
    lastFrame = performance.now();
    animation = requestAnimationFrame(frame);
  }

  async function start() {
    if (loading || playing()) return;
    loading = true;
    audio.unlock();
    activeDialog()?.close();
    const button = element('start');
    button.setAttribute('aria-busy', 'true');
    button.lastChild.textContent = '准备赛道';
    try {
      if (loadError) {
        renderer.ready = renderer.load();
        loadError = false;
      }
      await renderer.ready;
      if (loadError) throw new Error('missing sprite');
    } catch {
      loadError = true;
      message('赛道资源加载失败，请检查游戏文件并重试。');
      return;
    } finally {
      loading = false;
      button.removeAttribute('aria-busy');
      button.lastChild.textContent = '开始游戏';
    }
    document.activeElement?.blur();
    releaseControls();
    renderer.flash = renderer.shake = 0;
    renderer.burst.length = 0;
    race = new Race(event);
    countdown = 2.1;
    setScene('countdown');
    renderer.resize();
    updateHud();
    renderer.draw(race, 0);
    const touch = renderer.touch;
    announce(touch ? '左右转向  ·  闪电冲刺' : '← → 转向  ·  空格冲刺  ·  C 切换视角', '', 2.55, true);
    text('countdown', 3);
    audio.play('tick');
    resetClock();
    if (document.hidden) pause();
  }

  function pause() {
    if (!playing()) return;
    setScene('paused');
    text('elapsed', `${Race.zones[race.zone]}　${clock(race.time)}　 第 ${race.rank} 名`);
    pauseMenu.showModal();
  }

  function resume() {
    if (getScene() !== 'paused') return;
    audio.unlock();
    pauseMenu.close();
    document.activeElement?.blur();
    setScene(countdown > 0 ? 'countdown' : 'running');
    resetClock();
  }

  function home() {
    activeDialog()?.close();
    setScene('home');
    text('record', scoreString(record));
    element('start').focus({preventScroll:true});
  }

  function finish() {
    setScene('finished');
    audio.play('finish');
    const improved = record < race.score;
    record = Math.max(record, race.score);
    save('record', record);
    text('finishTitle', race.rank === 1 ? '冠军！' : `完赛 · 第 ${race.rank} 名`);
    text('finalScore', scoreString(race.score));
    text('finishTime', clock(race.time));
    text('totalRings', race.rings);
    text('bestNotice', improved ? '刷新最高分！' : '最高分  ' + scoreString(record));
    text('notice', '');
    results.showModal();
  }

  function controls() {
    const held = new Set([...Array.from(keys, code => bindings[code]), ...fingers.values()]);
    return {
      turn:Number(held.has('right')) - Number(held.has('left')),
      boost:held.has('boost'), brake:held.has('brake'), aim:drag?.aim
    };
  }

  function frame(now) {
    if (!playing()) return;
    const elapsed = Math.min(.12, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    noticeTimer -= elapsed;
    if (noticeTimer <= 0) text('notice', '');
    if (countdown > 0) {
      const number = Math.ceil(countdown / .7);
      countdown -= elapsed;
      if (countdown <= 0) {
        setScene('running');
        text('countdown', 'GO!');
        audio.play('go');
      } else if (Math.ceil(countdown / .7) !== number) {
        text('countdown', Math.ceil(countdown / .7));
        audio.play('tick');
      }
    } else {
      const input = controls();
      const parts = Math.ceil(elapsed * 100);
      for (let step = 0; step < parts; step++) race.step(elapsed / parts, input);
      if (race.time > .52) text('countdown', '');
      updateHud();
    }
    renderer.draw(race, elapsed);
    audio.update(race.speed / 112, race.boosting, getScene() === 'running');
    if (race.finished) finish();
    else animation = requestAnimationFrame(frame);
  }

  function sound(muted) {
    audio.setMuted(muted);
    setIcon('sound', muted ? 'silent' : 'volume', muted ? '打开声音' : '关闭声音', 'M');
  }

  function toggleSound() {
    audio.unlock();
    sound(!audio.muted);
    save('mute', audio.muted);
    audio.play('click');
  }

  function toggleView() {
    if (!playing()) return;
    renderer.helmet = !renderer.helmet;
    save('helmet', renderer.helmet);
    announce(renderer.helmet ? '车把视角' : '跟车视角', '', .78, true);
    audio.play('click');
  }

  async function toggleScreen() {
    if (!document.fullscreenEnabled) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await game.requestFullscreen();
    } catch {
      message('当前窗口不支持全屏，请在独立窗口中打开游戏。');
    }
  }

  function releaseControls() {
    fingers.clear();
    keys.clear();
    drag = null;
    document.querySelectorAll('.held').forEach(button => button.classList.remove('held'));
  }

  document.addEventListener('keydown', input => {
    if (input.ctrlKey || input.altKey || input.metaKey) return;
    const code = input.code;
    if (manual.open) return;
    if (playing() && bindings[code]) {
      if (code === 'Space' && input.target.tagName === 'BUTTON' && input.target.matches(':focus-visible') && !input.repeat) return;
      input.preventDefault();
      keys.add(code);
      return;
    }
    if (input.repeat) return;
    if (code === 'KeyM') toggleSound();
    if (code === 'KeyF') toggleScreen();
    if (code === 'KeyC') toggleView();
    if (code === 'KeyP' || code === 'Escape') {
      if (playing()) {
        input.preventDefault();
        pause();
      } else if (pauseMenu.open && code === 'KeyP') resume();
      return;
    }
    if (input.target.tagName === 'BUTTON') return;
    if (code === 'Enter' || code === 'Space') {
      input.preventDefault();
      if (getScene() === 'home' || results.open) start();
      else if (pauseMenu.open) resume();
    }
  });
  document.addEventListener('keyup', input => keys.delete(input.code));
  window.addEventListener('blur', pause);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  document.addEventListener('fullscreenchange', () => {
    const full = Boolean(document.fullscreenElement);
    setIcon('fullscreen', full ? 'shrink' : 'expand', full ? '退出全屏' : '全屏', 'F');
  });
  new ResizeObserver(() => {
    renderer.resize();
    if (race && getScene() !== 'home') renderer.draw(race, 0);
  }).observe(game);

  document.querySelectorAll('[data-move]').forEach(button => {
    const stop = input => {
      fingers.delete(input.pointerId);
      if (!Array.from(fingers.values()).includes(button.dataset.move)) button.classList.remove('held');
    };
    button.addEventListener('pointerdown', input => {
      if (!playing()) return;
      input.preventDefault();
      button.setPointerCapture(input.pointerId);
      fingers.set(input.pointerId, button.dataset.move);
      button.classList.add('held');
    });
    for (const type of ['pointerup','pointercancel','lostpointercapture']) button.addEventListener(type, stop);
    button.addEventListener('contextmenu', input => input.preventDefault());
  });
  track.addEventListener('pointerdown', input => {
    if (!playing() || drag || input.button !== 0) return;
    track.setPointerCapture(input.pointerId);
    drag = {id:input.pointerId, start:input.clientX, initial:race.lateral, aim:race.lateral};
  });
  track.addEventListener('pointermove', input => {
    if (input.pointerId !== drag?.id) return;
    const delta = (input.clientX - drag.start) / track.clientWidth;
    drag.aim = Math.min(.86, Math.max(-.86, drag.initial + delta * 3.15));
  });
  track.addEventListener('lostpointercapture', input => { if (input.pointerId === drag?.id) drag = null; });

  element('start').addEventListener('click', start);
  element('help').addEventListener('click', () => {
    if (loading) return;
    audio.unlock();
    audio.play('click');
    manual.showModal();
  });
  manual.querySelectorAll('[data-dismiss]').forEach(button => button.addEventListener('click', () => manual.close()));
  manual.addEventListener('click', input => {
    const bounds = manual.getBoundingClientRect();
    if (input.clientX < bounds.left || input.clientX > bounds.right || input.clientY < bounds.top || input.clientY > bounds.bottom) manual.close();
  });
  element('sound').addEventListener('click', toggleSound);
  element('view').addEventListener('click', toggleView);
  document.querySelector('.tools').addEventListener('click', input => {
    if (input.detail > 0 && input.target.tagName === 'BUTTON') input.target.blur();
  });
  element('fullscreen').addEventListener('click', toggleScreen);
  element('pause').addEventListener('click', pause);
  element('resume').addEventListener('click', resume);
  document.querySelectorAll('[data-restart]').forEach(button => button.addEventListener('click', start));
  document.querySelectorAll('[data-home]').forEach(button => button.addEventListener('click', home));
  pauseMenu.addEventListener('cancel', input => { input.preventDefault(); resume(); });
  results.addEventListener('cancel', input => { input.preventDefault(); home(); });
  for (const [left, top] of [[6,24],[18,13],[28,25],[40,11],[9,70],[24,77],[47,38],[82,16],[88,54],[65,68],[39,86],[55,18]]) {
    const spark = document.createElement('i');
    spark.style.cssText = `left:${left}%;top:${top}%;animation-delay:-${(left + top) / 7}s`;
    document.querySelector('.sparkles').append(spark);
  }
  renderer.ready.catch(() => { loadError = true; });
  renderer.helmet = read('helmet') === 'true';
  hud.record.textContent = scoreString(record);
  sound(read('mute') === 'true');
  setScene('home');
})();
