/* Yerel yüklemeler. Her videoda ilk ve son poz dahil aynı boyda 25 kare. */
(() => {
  'use strict';
  const count = 25;
  const timeoutMessage = 'Medya hazırlığı zaman aşımına uğradı. Daha küçük bir dosya deneyin.';
  const abortError = () => new DOMException('Yükleme iptal edildi.', 'AbortError');
  const decodeError = (video) =>
    new Error(
      video
        ? 'Tarayıcı bu videoyu açamadı. H.264 kodlu MP4 veya desteklenen bir WebM dosyası dene.'
        : 'Tarayıcı bu fotoğrafı açamadı. JPG, PNG veya WebP dosyası deneyin.'
    );

  function wait(node, event, begin, signal, deadline) {
    return new Promise((resolve, reject) => {
      if (signal?.aborted) return reject(abortError());
      const finish = (error) => {
        clearTimeout(timer);
        node.removeEventListener(event, done);
        node.removeEventListener('error', failed);
        signal?.removeEventListener('abort', aborted);
        if (error) reject(error);
        else resolve();
      };
      const done = () => finish();
      const failed = () => finish(decodeError(node.tagName === 'VIDEO'));
      const aborted = () => finish(abortError());
      const timer = setTimeout(
        () => finish(new Error(timeoutMessage)),
        Math.max(0, Math.min(12000, deadline - performance.now()))
      );
      node.addEventListener(event, done);
      node.addEventListener('error', failed);
      signal?.addEventListener('abort', aborted, { once: true });
      try {
        begin();
      } catch {
        failed();
      }
    });
  }

  function surface(w, h, read = false) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: read });
    if (!ctx) throw new Error('Görüntü için yeterli bellek yok. Daha küçük bir dosya deneyin.');
    return ctx;
  }

  const distance = (a, b) =>
    Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));

  // Ürünün bir köşeye girdiği çekimlerde diğer üç köşenin ortak rengini al.
  function background({ data, width: w, height: h }) {
    const side = Math.max(1, Math.min(24, Math.floor(Math.min(w, h) * 0.035)));
    const corners = [
      [0, 0],
      [w - side, 0],
      [0, h - side],
      [w - side, h - side],
    ];
    const samples = corners.map(([sx, sy]) => {
      const rgb = [0, 0, 0];
      for (let y = sy; y < sy + side; y++) {
        for (let x = sx; x < sx + side; x++) {
          const p = (y * w + x) * 4;
          for (let c = 0; c < 3; c++) rgb[c] += data[p + c];
        }
      }
      return rgb.map((v) => Math.round(v / (side * side)));
    });
    const group = samples
      .map((a) => samples.filter((b) => distance(a, b) <= 16))
      .sort((a, b) => b.length - a.length)[0];
    if (group.length < 3) return null;
    return [0, 1, 2].map((c) => group.map((x) => x[c]).sort((a, b) => a - b)[1]);
  }

  function bounds({ data, width: w, height: h }) {
    let l = w,
      r = -1,
      t = h,
      b = -1,
      visible = 0;
    for (let y = 0, p = 3; y < h; y++) {
      for (let x = 0; x < w; x++, p += 4) {
        if (data[p] === 0) continue;
        l = Math.min(l, x);
        r = Math.max(r, x);
        t = Math.min(t, y);
        b = y;
        visible++;
      }
    }
    return { l, r, t, b, visible };
  }

  // Dört kenardan yalnız kesintisiz zemin boyunca ilerle. Yumuşak geçişte dur,
  // böylece kıvrımların çevrelediği açık kumaşlar da korunur.
  function cut(image, rgb, queue, pale) {
    const { data, width: w, height: h } = image;
    // On high contrast objects JPEG ringing can leave colored specks.
    // Keep conservative thresholds for low contrast (e.g. cream on white).
    let contrast = 0,
      samples = 0;
    for (let y = Math.floor(0.18 * h); y < h * 0.83; y += 5) {
      for (let x = Math.floor(0.28 * w); x < w * 0.72; x += 5) {
        const p = 4 * (y * w + x);
        samples++;
        if (
          Math.max(
            Math.abs(data[p] - rgb[0]),
            Math.abs(data[p + 1] - rgb[1]),
            Math.abs(data[p + 2] - rgb[2])
          ) > 58
        )
          contrast++;
      }
    }
    const distinct = contrast > samples * 0.55;
    const inner = distinct ? 18 : pale ? 3 : 9;
    const outer = distinct ? 44 : pale ? 11 : 26;
    let head = 0,
      tail = 0;
    function visit(i) {
      const p = i * 4;
      if (data[p + 3] !== 255) return;
      const d = Math.max(
        Math.abs(data[p] - rgb[0]),
        Math.abs(data[p + 1] - rgb[1]),
        Math.abs(data[p + 2] - rgb[2])
      );
      if (d >= outer) return;
      if (d <= inner) {
        data[p + 3] = 0;
        queue[tail++] = i;
      } else {
        const a = (d - inner) / (outer - inner);
        data[p + 3] = Math.round(255 * a * a * (3 - 2 * a));
      }
    }
    for (let x = 0; x < w; x++) {
      visit(x);
      visit((h - 1) * w + x);
    }
    for (let y = 0; y < h; y++) {
      visit(y * w);
      visit(y * w + w - 1);
    }
    while (head < tail) {
      const i = queue[head++];
      if (i >= w) visit(i - w);
      if (i < w * (h - 1)) visit(i + w);
      if (i % w) visit(i - 1);
      if (i % w !== w - 1) visit(i + 1);
    }
    const box = bounds(image);
    const area = (box.r - box.l + 1) * (box.b - box.t + 1);
    if (
      tail < w * h * 0.025 ||
      box.visible < w * h * 0.005 ||
      box.visible < area * (pale ? 0.13 : 0.04)
    )
      return null;
    return box;
  }

  const isVideoFile = (file) =>
    /^video\//i.test(file.type) || /\.(mp4|mov|webm|m4v|ogv|avi|mkv)$/i.test(file.name || '');

  async function load(file, { cutout = true, signal, onProgress } = {}) {
    if (signal?.aborted) throw abortError();
    if (!(file instanceof Blob) || !file.size) throw new Error('Boş veya geçersiz dosya.');
    const name = file.name || '';
    const video = isVideoFile(file);
    if (
      /svg/i.test(file.type) ||
      /\.svgz?$/i.test(name) ||
      (!video &&
        !/^image\//i.test(file.type) &&
        !/\.(jpe?g|png|webp|avif|gif|heif|heic|bmp)$/i.test(name))
    ) {
      throw new Error('Bir fotoğraf veya video dosyası seçin.');
    }
    const maxMB = video ? 100 : 25;
    if (file.size > maxMB * 1024 * 1024)
      throw new Error('Dosya en fazla ' + maxMB + ' MB olabilir.');
    const deadline = performance.now() + (video ? 45000 : 20000);
    const check = () => {
      if (signal?.aborted) throw abortError();
      if (performance.now() >= deadline) throw new Error(timeoutMessage);
    };
    const progress = (n) => {
      check();
      onProgress?.(n);
      check();
    };
    const node = document.createElement(video ? 'video' : 'img');
    const url = URL.createObjectURL(file);
    const pixels = [],
      frames = [];
    let scratch;
    try {
      progress(0);
      if (video) {
        node.preload = 'auto';
        node.playsInline = true;
        node.muted = true;
      } else node.decoding = 'async';
      await wait(
        node,
        video ? 'loadedmetadata' : 'load',
        () => {
          node.src = url;
        },
        signal,
        deadline
      );
      const width = video ? node.videoWidth : node.naturalWidth;
      const height = video ? node.videoHeight : node.naturalHeight;
      if (!width || !height) throw decodeError(video);
      if (width * height > (video ? 9 : 50) * 1e6) {
        throw new Error(
          video ? 'En fazla 4K (9 MP) video yükleyin.' : 'En fazla 50 MP fotoğraf yükleyin.'
        );
      }
      const seek = (t) =>
        wait(
          node,
          'seeked',
          () => {
            node.currentTime = t;
          },
          signal,
          deadline
        );
      let duration = 0;
      if (video) {
        // Bazı MediaRecorder WebM dosyalarında süre ilk aramadan sonra belli olur.
        if (!Number.isFinite(node.duration)) await seek(1e7);
        duration = Number.isFinite(node.duration) ? node.duration : node.currentTime;
        if (!Number.isFinite(duration) || duration <= 0) throw decodeError(true);
        if (duration > 30) throw new Error('En fazla 30 saniyelik bir dönüş videosu yükleyin.');
      }
      const scale = Math.min(1, (video ? 720 : 1100) / Math.max(width, height));
      const w = Math.max(1, Math.round(width * scale)),
        h = Math.max(1, Math.round(height * scale));
      scratch = surface(w, h, true);
      scratch.imageSmoothingQuality = 'high';
      const n = video ? count : 1;
      let hasAlpha = false;
      for (let i = 0; i < n; i++) {
        check();
        if (video) {
          const edge = Math.min(0.004, duration / 1000);
          const time = i === 0 ? 0 : Math.min(duration - edge, (duration * i) / (n - 1));
          if (node.currentTime !== time || node.readyState < 2) await seek(time);
          if (node.readyState < 2) await wait(node, 'loadeddata', () => {}, signal, deadline);
        }
        check();
        scratch.clearRect(0, 0, w, h);
        scratch.drawImage(node, 0, 0, w, h);
        const image = scratch.getImageData(0, 0, w, h);
        pixels.push(image);
        if (!hasAlpha) {
          for (let p = 3; p < image.data.length; p += 4) {
            if (image.data[p] !== 255) {
              hasAlpha = true;
              break;
            }
          }
        }
        progress((0.65 * (i + 1)) / n);
      }

      // Bir kare güvenilir değilse tüm klibi orijinal zeminde tut. Alfa kanalı
      // olan dosyalarda hiç maske uygulama. Kırpma tüm pozların birleşimidir.
      const attempt = Boolean(cutout && !hasAlpha);
      const colors = attempt ? pixels.map(background) : [];
      let clean = attempt && colors.every((c) => c && distance(c, colors[0]) <= 20);
      const pale = clean && colors.some((c) => Math.min(...c) > 215);
      const queue = clean ? new Uint32Array(w * h) : null;
      let left = w,
        top = h,
        right = -1,
        bottom = -1;
      for (let i = 0; i < n; i++) {
        if (clean || hasAlpha) {
          const box = clean ? cut(pixels[i], colors[i], queue, pale) : bounds(pixels[i]);
          if (!box) {
            clean = false;
            break;
          }
          left = Math.min(left, box.l);
          right = Math.max(right, box.r);
          top = Math.min(top, box.t);
          bottom = Math.max(bottom, box.b);
        }
        progress(0.65 + (0.25 * (i + 1)) / n);
        if (video && i % 3 === 2) await new Promise((resolve) => setTimeout(resolve, 0));
      }
      if (!clean && !hasAlpha) {
        left = top = 0;
        right = w - 1;
        bottom = h - 1;
      }
      if (right < left || bottom < top) throw new Error('Dosyada görünür bir görüntü bulunamadı.');
      for (let i = 0; i < n; i++) {
        check();
        const image = pixels[i];
        if (attempt && !clean) {
          for (let p = 3; p < image.data.length; p += 4) image.data[p] = 255;
        }
        const out = surface(right - left + 1, bottom - top + 1);
        frames.push(out.canvas);
        out.putImageData(image, -left, -top);
        pixels[i] = null;
        progress(0.9 + (0.1 * (i + 1)) / n);
      }
      const result = { frames, isVideo: video, hasAlpha };
      if (attempt && !clean)
        result.warning = 'Zemin güvenle ayrılamadığı için özgün arka plan korundu.';
      return result;
    } catch (error) {
      for (const c of frames) c.width = c.height = 0;
      if (signal?.aborted || error.name === 'AbortError') throw abortError();
      if (error instanceof DOMException) throw decodeError(video);
      throw error;
    } finally {
      if (scratch) scratch.canvas.width = scratch.canvas.height = 0;
      pixels.length = 0;
      if (video) node.pause();
      node.removeAttribute('src');
      if (video) node.load();
      URL.revokeObjectURL(url);
    }
  }

  window.AskidaMedia = Object.freeze({ load, isVideoFile });
})();
