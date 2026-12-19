(() => {
  'use strict';
  const $ = (s) => document.querySelector(s),
    all = (s) => [...document.querySelectorAll(s)];
  const stage = $('#stage'),
    rig = $('#rig'),
    rack = $('#items'),
    panel = $('#panel'),
    input = $('#input');
  const motion = matchMedia('(prefers-reduced-motion: reduce)'),
    phone = matchMedia('(max-width:560px)');
  const clamp = (x, l, h) => Math.min(h, Math.max(l, x)),
    pad = (n) => ('0' + n).slice(-2);
  const theme = [
    ['Kum taşı', '#eae8e2'],
    ['Bulut', '#f7f8fa'],
    ['Adaçayı', '#ced9cc'],
    ['Puslu mavi', '#c2d2e2'],
    ['Antrasit', '#393d43'],
  ];
  let samples = [],
    list = [],
    index = 0,
    mine = false,
    preview = false,
    job = null,
    angle = 0,
    rotation = 0;
  let last = 0,
    raf = 0,
    hoverTimer = 0,
    move = null,
    grab = null,
    undoState = null,
    undoTimer = 0;

  const picked = () => list[index],
    reduce = () => !$('#swing').checked;
  const icon = (k) => '<svg aria-hidden="true"><use href="#i-' + k + '"/></svg>';
  const clearFrames = (fs) => {
    for (const c of fs) c.width = c.height = 0;
  };
  const range = (el, v) => {
    el.value = v;
    el.style.setProperty('--fill', ((v - el.min) / (el.max - el.min)) * 100 + '%');
  };
  function useTheme(i) {
    stage.style.setProperty('--wall', theme[i][1]);
    stage.classList.toggle('dark', i === 4);
    stage.style.setProperty('--label', i === 4 ? '#fff' : '#242423');
    all('#colors button').forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
  }
  theme.forEach(([name, c], i) => {
    const b = document.createElement('button');
    b.style.setProperty('--c', c);
    b.title = name;
    b.setAttribute('aria-label', name);
    b.innerHTML = icon('check');
    b.onclick = () => useTheme(i);
    $('#colors').append(b);
  });
  useTheme(0);
  $('#swing').checked = !motion.matches;
  function item(name, media, file = null) {
    const el = document.createElement('div'),
      c = document.createElement('canvas');
    el.className = 'garment';
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', name);
    el.append(c);
    return {
      name,
      file,
      ...media,
      el,
      c,
      ctx: c.getContext('2d'),
      scale: 100,
      offset: 0,
      wood: !!file,
      cut: true,
      frame: -1,
      goal: null,
      pose: null,
      velocity: [0, 0, 0, 0, 0],
      thumb: null,
    };
  }
  function hanger(ctx, w, h, productWidth) {
    // Align the hook and the shoulder joint separately from the photograph.
    const x = w / 2,
      s = h / 900;
    ctx.save();
    ctx.translate(x, 0);
    ctx.scale(s, s);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const hook = new Path2D('M-27 31 C-25 -1 22 -2 23 25 C24 48 0 43 0 65 L0 86');
    for (const [l, c] of [
      [5, '#4c4c49'],
      [3.2, '#acaaa2'],
      [1.1, '#f9f7ed'],
    ]) {
      ctx.strokeStyle = c;
      ctx.lineWidth = l;
      ctx.stroke(hook);
      ctx.translate(-0.35, -0.4);
    }
    ctx.scale(clamp(productWidth / 890, 0.44, 1), 1);
    const wood = ctx.createLinearGradient(0, 76, 15, 196);
    wood.addColorStop(0, '#d79954');
    wood.addColorStop(0.22, '#ecba79');
    wood.addColorStop(0.72, '#c58846');
    wood.addColorStop(1, '#9f642e');
    const path = new Path2D(
      'M0 69C31 69 41 95 96 110L239 160C261 169 262 195 237 189L67 140Q23 127 0 113Q-23 127 -67 140L-237 189C-262 195 -261 169 -239 160L-96 110C-41 95 -31 69 0 69Z'
    );
    ctx.fillStyle = wood;
    ctx.strokeStyle = '#975d32';
    ctx.lineWidth = 2;
    ctx.stroke(path);
    ctx.fill(path);
    ctx.strokeStyle = '#ffdfa697';
    ctx.lineWidth = 2.5;
    ctx.stroke(new Path2D('M-240 164L-90 112 C-28 94 -31 73 0 73 S28 94 90 112L240 164'));
    ctx.restore();
  }
  function draw(p, f, force = false) {
    f = clamp(Math.round(f), 0, p.frames.length - 1);
    if (!force && p.frame === f) return;
    const img = p.frames[f],
      ctx = p.ctx,
      c = p.c;
    if (!img) return;
    p.frame = f;
    if (!p.file) {
      if (c.width !== 512) c.width = c.height = 512;
      ctx.clearRect(0, 0, 512, 512);
      ctx.drawImage(img, 0, 0);
      p.hook = 0.018;
    } else {
      const size = 900,
        ratio = img.width / img.height,
        h = Math.min(p.wood ? 770 : 870, 980 / ratio),
        w = h * ratio;
      const width = Math.max(Math.ceil(w + 8), p.wood ? 544 : 20),
        y = p.wood ? 94 + p.offset * 2.3 : 12;
      if (c.width !== width || c.height !== size + 82) {
        c.width = width;
        c.height = size + 82;
      }
      ctx.clearRect(0, 0, c.width, c.height);
      if (p.wood) hanger(ctx, c.width, size, w);
      ctx.drawImage(img, (width - w) / 2, y, w, h);
      p.hook = p.wood ? 0.01 : (y + (p.topInset || 0) * h) / c.height;
    }
  }
  function spin(p, n, instant = false) {
    cancelAnimationFrame(rotation);
    angle = n;
    if (!p?.isVideo) return;
    const end = Math.round(((p.frames.length - 1) * n) / 2),
      start = Math.max(0, p.frame);
    all('#turns button').forEach((b) =>
      b.setAttribute('aria-pressed', String(+b.dataset.rot === n))
    );
    if (instant || reduce() || start === end) {
      draw(p, end);
      return;
    }
    const ms = 120 + Math.abs(start - end) * 19;
    let begin = null;
    function step(t) {
      if (picked() !== p) return;
      begin ??= t;
      const v = clamp((t - begin) / ms, 0, 1);
      draw(p, start + (end - start) * (v * v * (3 - 2 * v)));
      if (v < 1) rotation = requestAnimationFrame(step);
    }
    rotation = requestAnimationFrame(step);
  }
  function request() {
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function transform(p) {
    const [x, y, w, h, rot] = p.pose;
    const lean = reduce() ? 0 : clamp(-p.velocity[0] / 410, -1.45, 1.45);
    p.el.style.transform =
      'translate3d(' +
      (x - w / 2).toFixed(2) +
      'px,' +
      y.toFixed(2) +
      'px,0) perspective(6000px) rotateZ(' +
      lean.toFixed(2) +
      'deg) rotateY(' +
      (p.side ? 0 : rot).toFixed(2) +
      'deg)';
    if (p.side) {
      const u = clamp((rot - 43) / 26, 0, 1),
        blend = u * u * (3 - 2 * u);
      p.c.style.opacity = (1 - blend).toFixed(3);
      p.c.style.transform =
        'perspective(5000px) rotateY(' + Math.min(73, rot * 1.19).toFixed(2) + 'deg)';
      p.side.style.opacity = blend.toFixed(3);
    }
    const box = w.toFixed(2) + ' ' + h.toFixed(2);
    if (box !== p.box) {
      p.box = box;
      p.el.style.width = w.toFixed(2) + 'px';
      p.el.style.height = h.toFixed(2) + 'px';
    }
  }
  function tick(now) {
    raf = 0;
    const dt = last ? clamp((now - last) / 1000, 0.001, 0.039) : 1 / 75;
    last = now;
    let alive = false;
    for (const p of list) {
      if (!p.goal) continue;
      let moving = false;
      for (let j = 0; j < 5; j++) {
        const target = p.goal[j],
          d = p.pose[j] - target,
          v = p.velocity[j];
        if (!d && !v) continue;
        const speed = 17,
          k = Math.exp(-speed * dt),
          a = v + speed * d;
        p.pose[j] = target + (d + a * dt) * k;
        p.velocity[j] = (v - speed * a * dt) * k;
        if (Math.abs(p.pose[j] - target) < 0.06 && Math.abs(p.velocity[j]) < 1.1) {
          p.pose[j] = target;
          p.velocity[j] = 0;
        }
        moving = true;
      }
      if (moving) {
        transform(p);
        alive = true;
      }
    }
    if (alive) request();
    else last = 0;
  }
  function layout(immediate = false) {
    if (!list.length) return;
    const W = stage.clientWidth,
      H = stage.clientHeight,
      one = list.length === 1,
      compact = W < 650;
    const top = preview ? H * 0.125 : Math.min(H * 0.187, Math.max(85, H * 0.163));
    const foot = $('#caption').offsetHeight + (compact ? 26 : Math.max(28, H * 0.06)) + 22;
    const space = H - top - foot;
    let base = Math.min(
      space * 0.92,
      W * (compact ? (one ? 0.94 : 0.855) : one ? 0.68 : 0.485),
      720
    );
    if (!mine && compact) base = Math.min(space * 0.97, W * 0.91);
    const unit = (p) =>
      Math.min(space * 1.04, (base * p.scale) / 100, (W * 0.92 * p.c.height) / p.c.width);
    const focus = picked(),
      width = (unit(focus) * focus.c.width) / focus.c.height;
    const lim = Math.min(
      (W * (compact ? 1 : 0.89) - width * 0.8) / Math.max(1, list.length - 1),
      base * (mine && list.length <= 3 ? 0.82 : 0.47)
    );
    const pitch = compact ? Math.max(W * 0.22, width * 0.13) : Math.max(22, lim);
    const anchor = compact ? 0 : (index - (list.length - 1) / 2) * pitch;
    const railY = top + Math.max(0, space - base) * 0.26;
    rig.style.setProperty('--y', railY + 'px');
    rig.style.setProperty('--h', Math.ceil(Math.min(space + 20, base * 1.16)) + 'px');
    list.forEach((p, i) => {
      const d = i - index,
        dir = Math.sign(d),
        current = !d;
      const h = unit(p) * (current ? 1 : compact ? 0.88 : 0.94);
      const w = (h * p.c.width) / p.c.height;
      const x = d ? anchor + dir * (width * 0.42 + (Math.abs(d) - 0.5) * pitch) : anchor;
      const degrees = !d
        ? 0
        : p.side
          ? 74
          : p.isVideo
            ? 0
            : -dir * clamp((1 - pitch / (w * 0.81)) * 45, 10, 39);
      const y = -p.hook * h + 1;
      p.goal = [x, y, w, h, degrees];
      p.el.classList.toggle('active', current);
      p.el.style.zIndex = String(15 - Math.abs(d));
      if (!p.pose || immediate || reduce()) {
        p.pose = p.goal.slice();
        p.velocity.fill(0);
        transform(p);
      }
    });
    request();
  }
  function syncKnobs() {
    const p = picked();
    if (!p) return;
    range($('#scale'), p.scale);
    $('#size').textContent = '%' + p.scale;
    range($('#offset'), p.offset);
    $('#pos').textContent = (p.offset > 0 ? '+' : '') + p.offset;
    $('#wood').checked = p.wood;
    $('#cut').checked = p.cut;
    $('#offsetField').hidden = !mine || !p.wood;
    $('#cutRow').hidden = !mine || !!p.hasAlpha;
    $('#warning').hidden = !p.warning;
    $('#warning').textContent = p.warning || '';
  }
  function sync() {
    const p = picked();
    if (!p) return;
    $('#title').textContent = p.name;
    $('#title').title = p.name;
    $('#name').value = p.name;
    $('#current').textContent = pad(index + 1);
    $('#total').textContent = pad(list.length);
    $('.ticker').style.setProperty('--p', (index + 1) / list.length);
    $('#collection span').textContent = mine ? 'Koleksiyonum' : 'Örnek koleksiyon';
    $('#prev').disabled = $('#next').disabled = list.length < 2;
    $('#turns').hidden = !p.isVideo;
    rack.classList.toggle('video', p.isVideo);
    if (p.isVideo)
      all('#turns button').forEach((b) =>
        b.setAttribute('aria-pressed', String(+b.dataset.rot === angle))
      );
    list.forEach((q, i) => q.thumb?.setAttribute('aria-pressed', String(index === i)));
    $('#capacity').textContent = list.length + ' / 8';
    $('#addText').textContent = mine ? (list.length < 8 ? 'Ürün ekle' : 'Askı dolu') : 'Dosya seç';
    $('#pick').disabled = !!job || (mine && list.length >= 8);
    syncKnobs();
  }
  function select(i, snap = false) {
    if (job || !list.length || i === index) return;
    cancelAnimationFrame(rotation);
    const before = picked();
    if (before?.isVideo) draw(before, Math.floor(before.frames.length / 2));
    index = i;
    angle = 0;
    const p = picked();
    sync();
    layout(snap);
    if (p.isVideo) spin(p, 0, snap);
  }
  function rebuild(newList, i, user) {
    cancelAnimationFrame(rotation);
    clearTimeout(hoverTimer);
    grab = null;
    move = null;
    $('#starting').hidden = !!newList.length;
    list = newList;
    mine = user;
    index = clamp(i, 0, list.length - 1);
    angle = 0;
    document.body.classList.toggle('mine', mine);
    for (const sel of ['#manage', '#empty', '#woodRow', '#cutRow']) $(sel).hidden = !mine;
    rack.replaceChildren();
    $('#thumbs').replaceChildren();
    if (!list.length) {
      $('#collection span').textContent = 'Koleksiyon';
      $('#title').textContent = 'Ürün ekle';
      $('#current').textContent = $('#total').textContent = '00';
      $('#turns').hidden = true;
      $('#prev').disabled = $('#next').disabled = true;
      return;
    }
    list.forEach((p, j) => {
      draw(p, p.isVideo && j !== index ? (p.frames.length - 1) / 2 : 0, true);
      rack.append(p.el);
      if (mine) {
        const b = document.createElement('button'),
          c = document.createElement('canvas'),
          f = p.frames[0];
        b.title = p.name;
        b.setAttribute('aria-label', p.name);
        b.onclick = () => select(j);
        const s = 118 / Math.max(f.width, f.height);
        c.width = Math.max(1, Math.round(f.width * s));
        c.height = Math.max(1, Math.round(f.height * s));
        c.getContext('2d').drawImage(f, 0, 0, c.width, c.height);
        b.append(c);
        $('#thumbs').append(b);
        p.thumb = b;
      }
    });
    sync();
    layout(true);
  }
  function next(dir) {
    if (list.length > 1) select((index + dir + list.length) % list.length);
  }
  $('#prev').onclick = () => next(-1);
  $('#next').onclick = () => next(1);
  all('#turns button').forEach((b) => (b.onclick = () => spin(picked(), +b.dataset.rot)));
  function hit(clientX) {
    const rect = stage.getBoundingClientRect(),
      x = clientX - rect.left - rect.width / 2;
    let min = Infinity,
      best = -1;
    list.forEach((p, j) => {
      const [cx, , w, , rot] = p.pose;
      const dist = Math.abs(x - cx),
        half = w * (p.file ? 0.47 : 0.385) * Math.cos((rot * Math.PI) / 180);
      if (j === index && dist < half) {
        min = -1;
        best = j;
      }
      if (dist < min && dist <= half + 15) {
        min = dist;
        best = j;
      }
    });
    return best;
  }
  rack.onpointermove = (e) => {
    if (!picked() || job) return;
    if (!grab) {
      if (e.pointerType !== 'mouse' || stage.clientWidth < 650) return;
      const slot = hit(e.clientX);
      if (slot === move) return;
      move = slot;
      clearTimeout(hoverTimer);
      if (slot !== index && slot >= 0)
        hoverTimer = setTimeout(() => {
          if (!grab && move === slot) select(slot);
        }, 58);
      return;
    }
    if (grab.id !== e.pointerId) return;
    const dx = e.clientX - grab.x,
      dy = e.clientY - grab.y;
    if (Math.abs(dx) < 7 && !grab.drag) return;
    if (!grab.drag && Math.abs(dy) > Math.abs(dx)) {
      grab = null;
      return;
    }
    grab.drag = true;
    const p = picked();
    if (p.isVideo && grab.start === index) {
      cancelAnimationFrame(rotation);
      const f = grab.frame,
        max = p.frames.length - 1;
      const to =
        f === 0 || f === max
          ? f + (Math.abs(dx) * (f === 0 ? 1 : -1) * max) / (p.pose[2] * 0.52)
          : f - (dx * max) / (p.pose[2] * 0.52);
      draw(p, clamp(to, 0, max));
      angle = (p.frame / max) * 2;
      all('#turns button').forEach((b) =>
        b.setAttribute('aria-pressed', String(+b.dataset.rot === Math.round(angle)))
      );
    } else if (e.pointerType === 'mouse') {
      const i = hit(e.clientX);
      if (i >= 0) select(i);
    }
  };
  rack.onpointerleave = () => {
    clearTimeout(hoverTimer);
    move = null;
  };
  rack.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || !picked() || job) return;
    clearTimeout(hoverTimer);
    grab = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      start: hit(e.clientX),
      frame: picked().frame,
      drag: false,
    };
    rack.setPointerCapture(e.pointerId);
  };
  rack.onpointercancel = () => {
    grab = null;
  };
  rack.onpointerup = (e) => {
    if (!grab || e.pointerId !== grab.id) return;
    const g = grab;
    grab = null;
    if (!g.drag) {
      if (g.start >= 0) select(g.start);
      return;
    }
    if (picked().isVideo && g.start === index) {
      spin(picked(), Math.round(angle));
      return;
    }
    if (e.pointerType !== 'mouse' && Math.abs(e.clientX - g.x) > 30) next(e.clientX < g.x ? 1 : -1);
  };
  function setPreview(flag) {
    preview = flag;
    document.body.classList.toggle('preview', flag);
    $('#preview').setAttribute('aria-pressed', String(flag));
    $('#preview').innerHTML =
      icon(flag ? 'back' : 'expand') + '<span>' + (flag ? 'Düzenle' : 'Vitrini gör') + '</span>';
    scrollTo(0, 0);
    layout(true);
  }
  $('#preview').onclick = () => setPreview(!preview);
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.altKey || e.ctrlKey || e.target.matches('input') || $('dialog[open]'))
      return;
    if (e.key === 'Escape' && preview) setPreview(false);
    if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault();
      next(e.key === 'ArrowRight' ? 1 : -1);
    }
  });
  new ResizeObserver(() => layout(true)).observe(stage);
  const problem = (msg) => {
    $('#problem span').textContent = msg;
    $('#problem').hidden = !msg;
  };
  $('#problem button').onclick = () => problem('');
  function busy(v) {
    $('#work').hidden = !v;
    $('#panel').setAttribute('aria-busy', String(v));
    for (const sel of [
      '#discard',
      '#empty',
      '#cut',
      '#wood',
      '#reset',
      '#name',
      '#rename',
      '#offset',
      '#scale',
    ])
      $(sel).disabled = v;
    $('#pick').disabled = v || (mine && list.length >= 8);
  }
  function release(p) {
    if (!p?.file) return;
    clearFrames(p.frames);
    p.frames = [];
    p.c.width = p.c.height = 0;
    p.el.remove();
    p.thumb = null;
    p.file = null;
  }
  function forget() {
    clearTimeout(undoTimer);
    $('#toast').hidden = true;
    if (undoState) release(undoState.p);
    undoState = null;
  }
  const videoFile = AskidaMedia.isVideoFile;
  function newJob() {
    cancelAnimationFrame(rotation);
    clearTimeout(hoverTimer);
    move = null;
    grab = null;
    job = new AbortController();
    busy(true);
    problem('');
    $('#work progress').value = 0;
    return job.signal;
  }
  function endJob() {
    job = null;
    busy(false);
    sync();
  }
  // A very narrow isolated stem high above the shoulders usually means
  // a photographed hook. The user can always override the suggestion.
  function likelyHasHook(p) {
    const frame = p.frames[0];
    const w = frame.width,
      h = frame.height;
    if (w < 80 || h < 100) return false;
    const bits = frame.getContext('2d').getImageData(0, 0, w, Math.ceil(h * 0.1)).data;
    let stem = 0;
    for (let y = 0; y < Math.floor(0.092 * h); y++) {
      let l = w,
        r = -1;
      for (let x = 0; x < w; x++)
        if (bits[(y * w + x) * 4 + 3] > 70) {
          l = Math.min(l, x);
          r = Math.max(r, x);
        }
      if (l <= r && p.topInset === undefined) p.topInset = y / h;
      if (l <= r && r - l < w * 0.13 && l > w * 0.32 && r < w * 0.68) stem++;
    }
    return stem > h * 0.05;
  }
  const friendlyName = (f) =>
    f.name
      .replace(/\.[^.]+$/, '')
      .replace(/[_-]+/g, ' ')
      .trim()
      .slice(0, 50) || 'Yeni ürün';
  async function add(files) {
    if (job || !files.length) return;
    if (preview) setPreview(false);
    forget();
    const original = mine ? list.slice() : [],
      ok = [],
      errors = [];
    let videos = original.filter((p) => p.isVideo).length;
    const signal = newJob();
    if (phone.matches) $('#work').scrollIntoView({ block: 'nearest' });
    try {
      const accepted = files.slice(0, 8 - original.length);
      if (accepted.length !== files.length) errors.push('Askıya en fazla 8 ürün ekleyebilirsin.');
      for (const [j, file] of accepted.entries()) {
        if (signal.aborted) break;
        if (videoFile(file) && videos >= 2) {
          errors.push('Aynı anda en fazla iki video ekleyebilirsin.');
          continue;
        }
        $('#loading').textContent =
          accepted.length > 1
            ? 'Ürün hazırlanıyor (' + (j + 1) + '/' + accepted.length + ')'
            : 'Ürün hazırlanıyor…';
        try {
          const media = await AskidaMedia.load(file, {
            signal,
            onProgress: (v) => ($('#work progress').value = (j + v) / accepted.length),
          });
          const p = item(friendlyName(file), media, file);
          if (!p.isVideo && !media.warning) p.wood = !likelyHasHook(p);
          if (p.isVideo) videos++;
          p.defaultWood = p.wood;
          ok.push(p);
        } catch (e) {
          if (e.name !== 'AbortError') errors.push(file.name.slice(0, 24) + ' — ' + e.message);
        }
      }
      if (signal.aborted) {
        for (const p of ok) release(p);
        return;
      }
      if (ok.length) {
        rebuild([...original, ...ok], original.length, true);
        if (picked().isVideo && !reduce()) {
          draw(picked(), Math.floor(picked().frames.length / 2));
          spin(picked(), 0);
        }
        panel.scrollTop = 0;
        scrollTo(0, 0);
      }
      if (errors.length) {
        problem(errors.slice(0, 2).join(' '));
        $('#problem').scrollIntoView({ block: 'nearest' });
      }
    } finally {
      endJob();
    }
  }
  $('#cancel').onclick = () => job?.abort();
  $('#pick').onclick = () => input.click();
  input.onchange = () => {
    const files = [...input.files];
    input.value = '';
    add(files);
  };
  const isFiles = (e) => e.dataTransfer && Array.from(e.dataTransfer.types).includes('Files');
  let depth = 0;
  addEventListener('dragenter', (e) => {
    if (isFiles(e)) {
      e.preventDefault();
      depth++;
      if (!job && !$('dialog[open]')) $('#drop').hidden = false;
    }
  });
  addEventListener('dragover', (e) => {
    if (isFiles(e)) {
      e.preventDefault();
      e.dataTransfer.dropEffect = job ? 'none' : 'copy';
    }
  });
  addEventListener('dragleave', () => {
    depth = Math.max(0, depth - 1);
    if (!depth) $('#drop').hidden = true;
  });
  addEventListener('drop', (e) => {
    e.preventDefault();
    depth = 0;
    $('#drop').hidden = true;
    if (!$('dialog[open]')) add([...e.dataTransfer.files]);
  });
  addEventListener('paste', (e) => {
    if (e.target.matches('input') || $('dialog[open]') || !e.clipboardData.files.length) return;
    e.preventDefault();
    add([...e.clipboardData.files]);
  });
  $('#name').oninput = (e) => {
    if (!mine || job) return;
    const p = picked();
    p.name = e.target.value.trim() || friendlyName(p.file);
    p.el.setAttribute('aria-label', p.name);
    $('#title').textContent = p.name;
    $('#title').title = p.name;
    p.thumb.title = p.name;
    p.thumb.setAttribute('aria-label', p.name);
  };
  $('#name').onblur = () => {
    if (mine) $('#name').value = picked().name;
  };
  $('#rename').onclick = () => {
    $('#name').focus();
    $('#name').select();
  };
  $('#name').onkeydown = (e) => {
    if (e.key === 'Enter') e.target.blur();
  };
  $('#discard').onclick = () => {
    if (!mine || job) return;
    forget();
    problem('');
    undoState = { p: picked(), at: index };
    const nextSet = list.filter((p) => p !== picked());
    if (nextSet.length) rebuild(nextSet, Math.min(index, nextSet.length - 1), true);
    else rebuild(samples, 2, false);
    $('#toast span').textContent = 'Ürün kaldırıldı.';
    $('#toast').hidden = false;
    undoTimer = setTimeout(forget, 7500);
  };
  $('#undo').onclick = () => {
    if (!undoState || job) return;
    const { p, at } = undoState;
    undoState = null;
    forget();
    const restored = mine ? list.slice() : [];
    restored.splice(at, 0, p);
    rebuild(restored, at, true);
  };
  $('#cut').onchange = async (e) => {
    if (job || !mine) return;
    const p = picked(),
      cut = e.target.checked,
      signal = newJob();
    $('#loading').textContent = 'Görsel hazırlanıyor…';
    try {
      const result = await AskidaMedia.load(p.file, {
        cutout: cut,
        signal,
        onProgress: (v) => ($('#work progress').value = v),
      });
      clearFrames(p.frames);
      p.cut = cut;
      p.warning = result.warning;
      p.topInset = undefined;
      p.frames = result.frames;
      if (!p.isVideo && cut && !p.warning) likelyHasHook(p);
      rebuild(list, index, true);
    } catch (e) {
      if (e.name !== 'AbortError') problem(e.message);
    } finally {
      endJob();
    }
  };
  $('#wood').onchange = (e) => {
    const p = picked();
    if (!p || !mine) return;
    p.wood = e.target.checked;
    draw(p, p.frame, true);
    syncKnobs();
    layout(true);
  };
  $('#offset').oninput = (e) => {
    const p = picked();
    if (!p) return;
    p.offset = +e.target.value;
    draw(p, p.frame, true);
    syncKnobs();
  };
  $('#scale').oninput = (e) => {
    const p = picked();
    if (!p) return;
    p.scale = +e.target.value;
    syncKnobs();
    layout(true);
  };
  $('#swing').onchange = () => {
    layout(true);
    if (picked()?.isVideo) spin(picked(), angle, true);
  };
  motion.onchange = () => {
    $('#swing').checked = !motion.matches;
    layout(true);
  };
  $('#reset').onclick = () => {
    useTheme(0);
    $('#swing').checked = !motion.matches;
    const p = picked();
    if (!p) return;
    p.scale = 100;
    p.offset = 0;
    p.wood = p.defaultWood ?? false;
    draw(p, p.frame, true);
    syncKnobs();
    layout(true);
  };
  $('#empty').onclick = () => $('#confirm').showModal();
  $('#stay').onclick = () => $('#confirm').close();
  $('#yes').onclick = () => {
    $('#confirm').close();
    forget();
    problem('');
    for (const p of list) release(p);
    rebuild(samples, 2, false);
    $('#reset').click();
    panel.scrollTop = 0;
    scrollTo(0, 0);
  };
  $('#guide').onclick = () => {
    $('#begin').hidden = !!job || (mine && list.length >= 8);
    $('#help').showModal();
  };
  $('#close').onclick = () => $('#help').close();
  $('#begin').onclick = () => {
    $('#help').close();
    if (preview) setPreview(false);
    input.click();
  };
  for (const dialog of all('dialog'))
    dialog.onclick = (e) => {
      if (e.target !== dialog) return;
      const b = dialog.getBoundingClientRect();
      if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
        dialog.close();
    };
  async function examples() {
    const atlas = new Image(),
      profiles = new Image();
    atlas.src = 'assets/collection.png';
    profiles.src = 'assets/profile.png';
    await Promise.all([atlas.decode(), profiles.decode()]);
    const names = [
      'Örgü kazak',
      'Çizgili gömlek',
      'Kanvas ceket',
      'Pamuklu tişört',
      'Bomber ceket',
    ];
    samples = names.map((name, i) => {
      const f = document.createElement('canvas');
      f.width = f.height = 512;
      f.getContext('2d').drawImage(
        atlas,
        (i % 3) * 512,
        Math.floor(i / 3) * 512,
        512,
        512,
        0,
        0,
        512,
        512
      );
      const p = item(name, { frames: [f], isVideo: false });
      const side = document.createElement('canvas');
      side.width = side.height = 512;
      side
        .getContext('2d')
        .drawImage(
          profiles,
          (i % 3) * 512,
          Math.floor(i / 3) * 512,
          512,
          512,
          [0, 0, 29, 0, 0][i],
          i >= 3 ? 3 : 0,
          512,
          512
        );
      side.className = 'profile';
      p.side = side;
      p.el.append(side);
      return p;
    });
    if (!mine) rebuild(samples, 2, false);
  }
  examples().catch(() => {
    $('#starting').textContent = 'Ürününü seçerek başla';
    if (!mine) {
      rebuild([], 0, false);
      problem('Örnek ürünler açılamadı. Kendi ürününü seçerek başlayabilirsin.');
    }
  });
})();
