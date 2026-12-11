import { startBackground } from "./background";

if (typeof window !== "undefined" && !window.__filterMediaPipe) {
  window.__filterMediaPipe = true;
  const errorAsli = console.error;
  console.error = (...args) => {
    if (typeof args[0] === "string" && args[0].startsWith("INFO:")) {
      console.info(...args);
      return;
    }
    errorAsli(...args);
  };
}

export function startGame(root) {
  var dead = false,
    raf = 0;
  function $(id) {
    return root.querySelector("#" + id);
  }
  var cv = $("road"),
    ctx = cv.getContext("2d"),
    W = cv.width,
    H = cv.height;
  var cam = $("cam"),
    msg = $("msg"),
    info = $("info"),
    go = $("go"),
    scoreEl = $("score"),
    trackEl = $("track");
  var running = false,
    px = 0,
    target = 0,
    lean = 0,
    obs = [],
    score = 0,
    t0 = 0,
    spawn = 0,
    speed = 0.5,
    off = 0,
    elapsed = 0;
  var detector = null,
    loading = null,
    stream = null,
    center = null,
    lastVideo = -1,
    lastSeen = 0;
  var GAIN = 4.5; // makin besar = makin sensitif terhadap gerakan kepala
  var MP = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";

  // lebar mengikuti layar HP, tinggi lintasan mengisi sisanya
  function fit() {
    var cs = getComputedStyle(root),
      w = window.innerWidth,
      h = window.innerHeight - parseFloat(cs.top) - parseFloat(cs.marginBottom);
    var k = Math.min(w / 941, h / 1500),
      sh = Math.round(h / k),
      ch = sh - 315;
    root.style.height = sh + "px";
    cv.style.height = ch + "px";
    H = cv.height = Math.round((W * ch) / 941);
    root.style.transform = "scale(" + k + ") translateX(-470.5px)";
    if (TL && !running) idle();
  }
  window.addEventListener("resize", fit);
  ["bThr", "bBrk"].forEach(function (id) {
    $(id).innerHTML = "<i></i>".repeat(7);
  });
  function meter(id, v) {
    Array.prototype.forEach.call($(id).children, function (e, i) {
      e.className = i < Math.round(v * 7) ? "on" : "";
    });
  }

  function startCam() {
    if (stream) return Promise.resolve();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia)
      return Promise.reject();
    return navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "user" }, audio: false })
      .then(function (s) {
        if (dead) {
          s.getTracks().forEach(function (t) {
            t.stop();
          });
          return Promise.reject();
        }
        stream = s;
        cam.srcObject = s;
        return cam.play();
      });
  }
  function loadDetector() {
    if (detector) return Promise.resolve();
    if (!loading)
      loading = import(
        /* @vite-ignore */ /* webpackIgnore: true */ MP + "/vision_bundle.mjs"
      )
        .then(function (v) {
          return v.FilesetResolver.forVisionTasks(MP + "/wasm").then(
            function (files) {
              return v.FaceDetector.createFromOptions(files, {
                baseOptions: {
                  modelAssetPath:
                    "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite",
                },
                runningMode: "VIDEO",
              });
            },
          );
        })
        .then(function (d) {
          detector = d;
        })
        .catch(function (e) {
          loading = null;
          throw e;
        });
    return loading;
  }
  function trackHead(now) {
    if (
      !detector ||
      !stream ||
      !cam.videoWidth ||
      cam.currentTime === lastVideo
    )
      return;
    lastVideo = cam.currentTime;
    var d = detector.detectForVideo(cam, now).detections[0];
    if (!d) {
      if (now - lastSeen > 600) trackEl.textContent = "Wajah tidak terlihat";
      return;
    }
    lastSeen = now;
    trackEl.textContent = "";
    var x = (d.boundingBox.originX + d.boundingBox.width / 2) / cam.videoWidth;
    if (center === null) center = x;
    target = Math.max(-1, Math.min(1, (center - x) * GAIN));
  }

  // ---------- lintasan ----------
  var HZ = 0,
    PT = 0.86,
    STEPS = 40,
    TN = 720,
    LOOK = 70,
    KC = 2.6,
    TH = [],
    TL = 0,
    cxs = [];
  for (var q = 0; q <= STEPS; q++) cxs.push(0);
  function roadHalf(t) {
    return 40 + W * 0.5 * t;
  }
  function ty(t) {
    return HZ + (H - HZ) * t;
  }
  function norm(a) {
    while (a > Math.PI) a -= 2 * Math.PI;
    while (a < -Math.PI) a += 2 * Math.PI;
    return a;
  }
  function initTrack() {
    var t = $("trk"),
      P = [],
      V = [],
      i,
      j;
    TL = t.getTotalLength();
    for (i = 0; i < TN; i++) P.push(t.getPointAtLength((i / TN) * TL));
    for (i = 0; i < TN; i++) {
      var a = P[(i + 3) % TN],
        b = P[(i - 3 + TN) % TN],
        dx = a.x - b.x,
        dy = a.y - b.y,
        l = Math.hypot(dx, dy) || 1;
      V.push([dx / l, dy / l]);
    }
    for (i = 0; i < TN; i++) {
      var x = 0,
        y = 0;
      for (j = -14; j <= 14; j++) {
        var v = V[(i + j + TN) % TN];
        x += v[0];
        y += v[1];
      }
      TH.push(Math.atan2(y, x));
    }
  }
  function curveAt() {
    var k = Math.floor((((off * 18) % TL) / TL) * TN),
      x = 0;
    for (var i = STEPS - 1; i >= 0; i--) {
      x +=
        Math.sin(
          norm(TH[(k + Math.round(((STEPS - i) / STEPS) * LOOK)) % TN] - TH[k]),
        ) * KC;
      cxs[i] = x;
    }
  }
  function cxAt(t) {
    if (t >= 1) return 0;
    var p = Math.max(0, t) * STEPS,
      i = Math.floor(p),
      f = p - i;
    return cxs[i] * (1 - f) + cxs[i + 1] * f;
  }
  function sx(l, t) {
    return W / 2 + cxAt(t) + l * roadHalf(t) * 0.8;
  }
  function quad(color, a, b, c, d, e, f, g, h) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(a, b);
    ctx.lineTo(c, d);
    ctx.lineTo(e, f);
    ctx.lineTo(g, h);
    ctx.fill();
  }

  function drawRoad() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#1d1d22";
    ctx.fillRect(0, 0, W, H);
    var steps = STEPS;
    for (var i = 0; i < steps; i++) {
      var t1 = i / steps,
        t2 = (i + 1) / steps;
      var y1 = ty(t1),
        y2 = ty(t2),
        h1 = roadHalf(t1),
        h2 = roadHalf(t2);
      var c1 = W / 2 + cxs[i],
        c2 = W / 2 + cxs[i + 1];
      ctx.fillStyle = "#5b5d62";
      ctx.beginPath();
      ctx.moveTo(c1 - h1, y1);
      ctx.lineTo(c1 + h1, y1);
      ctx.lineTo(c2 + h2, y2);
      ctx.lineTo(c2 - h2, y2);
      ctx.fill();
      var band = Math.floor(t1 * steps * 0.5 + off * 4) % 2 === 0;
      var kw1 = h1 * 0.12,
        kw2 = h2 * 0.12;
      ctx.fillStyle = band ? "#e4002b" : "#fff";
      ctx.beginPath();
      ctx.moveTo(c1 - h1 - kw1, y1);
      ctx.lineTo(c1 - h1, y1);
      ctx.lineTo(c2 - h2, y2);
      ctx.lineTo(c2 - h2 - kw2, y2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(c1 + h1, y1);
      ctx.lineTo(c1 + h1 + kw1, y1);
      ctx.lineTo(c2 + h2 + kw2, y2);
      ctx.lineTo(c2 + h2, y2);
      ctx.fill();
      if (Math.floor(t1 * steps * 0.5 + off * 4) % 2 === 0) {
        ctx.fillStyle = "#fff8";
        var cw = h1 * 0.03,
          cw2 = h2 * 0.03;
        ctx.beginPath();
        ctx.moveTo(c1 - cw, y1);
        ctx.lineTo(c1 + cw, y1);
        ctx.lineTo(c2 + cw2, y2);
        ctx.lineTo(c2 - cw2, y2);
        ctx.fill();
      }
    }
  }
  function speedLines() {
    var a = Math.max(0, (speed - 0.45) / 0.85);
    if (a <= 0) return;
    ctx.save();
    ctx.lineCap = "round";
    for (var k = 0; k < 18; k++) {
      var ang = Math.PI * (0.08 + 0.84 * ((k * 0.6180339) % 1));
      var r = (off * 2.2 + k * 0.37) % 1;
      var r1 = 120 + r * 330,
        r2 = r1 + 30 + a * 50;
      ctx.strokeStyle = "rgba(255,255,255," + 0.28 * a * (1 - r * 0.6) + ")";
      ctx.lineWidth = 1 + r * 1.5;
      ctx.beginPath();
      ctx.moveTo(W / 2 + Math.cos(ang) * r1 * 1.2, Math.sin(ang) * r1 * 0.9);
      ctx.lineTo(W / 2 + Math.cos(ang) * r2 * 1.2, Math.sin(ang) * r2 * 0.9);
      ctx.stroke();
    }
    ctx.restore();
  }
  // ---------- motor ----------
  var imgSaya = new Image(),
    imgLawan = new Image();
  imgSaya.onload = imgLawan.onload = function () {
    if (!dead && !running) idle();
  };
  imgSaya.src = "assets/player.svg";
  imgLawan.src = "assets/npc.svg";
  function bike(x, y, s, rot, mine) {
    var img = mine ? imgSaya : imgLawan,
      w = 60;
    var PIVOT = 1; // titik putar: 1 = ujung atas (ban depan), 0.5 = tengah, 0 = bawah
    var tinggi =
      img.complete && img.naturalWidth
        ? (w * img.naturalHeight) / img.naturalWidth
        : 91;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.translate(0, -tinggi * PIVOT);
    ctx.rotate(rot);
    ctx.translate(0, tinggi * PIVOT);
    ctx.fillStyle = "#0007";
    ctx.beginPath();
    ctx.ellipse(0, -2, w * 0.45, 7, 0, 0, 7);
    ctx.fill();
    if (img.complete && img.naturalWidth) {
      var h = (w * img.naturalHeight) / img.naturalWidth;
      ctx.drawImage(img, -w / 2, -h, w, h);
    } else {
      // gambar cadangan kalau file SVG tidak ada
      var c = mine ? "#e4002b" : "#1456d9";
      ctx.scale(0.35, 0.35);
      quad("#0a0a0a", -22, -90, 22, -90, 18, 0, -18, 0);
      quad(c, -80, -210, 80, -210, 48, -80, -48, -80);
      quad("#fff", -34, -140, 34, -140, 24, -100, -24, -100);
      quad("#1a2233", -40, -260, 40, -260, 55, -205, -55, -205);
      quad(c, -30, -80, 30, -80, 20, -45, -20, -45);
    }
    ctx.restore();
  }
  function idle() {
    drawRoad();
    bike(sx(0, PT), ty(PT), 1.05, 0, true);
  }

  // ---------- permainan ----------
  function updateHud(dt) {
    elapsed += dt;
    var kmh = Math.round(90 + speed * 200 + Math.sin(elapsed * 7) * 3);
    var danger = obs.some(function (o) {
      return o.t > 0.45 && o.t < PT && Math.abs(o.l - px * 0.95) < 0.3;
    });
    $("vSpeed").textContent = kmh;
    $("hGear").textContent = Math.max(
      1,
      Math.min(6, Math.floor((kmh - 60) / 45) + 1),
    );
    meter("bThr", danger ? 0.15 : Math.max(0.4, 1 - Math.abs(lean) * 0.6));
    meter("bBrk", danger ? 0.85 : 0);
    var deg = Math.round(Math.min(62, Math.abs(px) * 40 + Math.abs(lean) * 20));
    $("vLean").textContent = deg + "°";
    var sec = (elapsed % 60).toFixed(1);
    $("vTime").textContent =
      Math.floor(elapsed / 60) + ":" + (sec < 10 ? "0" : "") + sec;
    var sp = Math.max(0, (speed - 0.4) / 0.9);
    var roll = Math.max(-5, Math.min(5, -(lean * 6 + px * 2)));
    var sh = 0.3 + sp * 1.4;
    cv.style.transform =
      "translate(" +
      ((Math.random() - 0.5) * sh).toFixed(2) +
      "px," +
      ((Math.random() - 0.5) * sh).toFixed(2) +
      "px) rotate(" +
      roll.toFixed(2) +
      "deg) scale(1.12)";
    $("vig").style.opacity = (0.25 + sp * 0.6).toFixed(2);
    var p = $("trk").getPointAtLength((off * 18) % TL);
    $("dot").setAttribute("cx", p.x);
    $("dot").setAttribute("cy", p.y);
  }
  function loop(now) {
    if (!running) return;
    var dt = Math.max(0, Math.min(0.05, (now - t0) / 1000));
    t0 = now;
    trackHead(now);
    var prev = px;
    px += (target - px) * Math.min(1, dt * 9);
    lean += ((px - prev) * 18 - lean) * Math.min(1, dt * 10);
    speed = Math.min(1.3, speed + dt * 0.015);
    off += dt * speed;
    spawn -= dt;
    if (spawn <= 0) {
      obs.push({ l: Math.random() * 1.7 - 0.85, t: 0 });
      spawn = Math.max(0.45, 1.1 - speed * 0.4) * (0.6 + Math.random() * 0.8);
    }
    for (var i = obs.length - 1; i >= 0; i--) {
      var o = obs[i];
      o.t += dt * speed * (0.22 + o.t * 0.9);
      if (o.t > 1.15) {
        obs.splice(i, 1);
        score++;
        scoreEl.textContent = score;
        continue;
      }
      if (
        o.t > PT - 0.07 &&
        o.t < PT + 0.05 &&
        Math.abs(o.l - px * 0.95) < 0.3
      ) {
        gameOver();
        return;
      }
    }
    updateHud(dt);
    curveAt();
    drawRoad();
    speedLines();
    obs.sort(function (a, b) {
      return a.t - b.t;
    });
    obs.forEach(function (o) {
      bike(sx(o.l, o.t), ty(o.t), 0.15 + o.t, 0, false);
    });
    bike(sx(px * 0.95, PT), ty(PT), 1.05, lean * 0.35, true);
    raf = requestAnimationFrame(loop);
  }
  function begin() {
    elapsed = 0;
    off = 0;
    running = true;
    obs = [];
    score = 0;
    px = 0;
    target = 0;
    lean = 0;
    speed = 0.5;
    spawn = 0;
    center = null;
    lastSeen = performance.now();
    msg.style.display = "none";
    scoreEl.textContent = "0";
    t0 = performance.now();
    raf = requestAnimationFrame(loop);
  }
  function gameOver() {
    running = false;
    info.textContent = "Tabrakan! Skor kamu: " + score;
    go.textContent = "Main lagi";
    msg.style.display = "flex";
  }
  go.onclick = function () {
    go.disabled = true;
    go.textContent = "Memuat...";
    trackEl.textContent = "";
    var timeout = new Promise(function (_, no) {
      setTimeout(no, 15000);
    });
    startCam()
      .then(function () {
        return Promise.race([loadDetector(), timeout]);
      })
      .then(
        function () {
          if (dead) return;
          go.disabled = false;
          begin();
          startBackground(cam);
        },
        function () {
          info.textContent =
            "Kamera atau pelacak wajah gagal dimuat. Izinkan kamera, pastikan internet aktif, lalu coba lagi.";
          go.disabled = false;
          go.textContent = "Coba lagi";
        },
      );
  };
  initTrack();
  curveAt();
  fit();

  // bersihkan saat komponen dilepas
  return function () {
    dead = true;
    running = false;
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", fit);
    go.onclick = null;
    if (stream)
      stream.getTracks().forEach(function (t) {
        t.stop();
      });
    if (detector) detector.close();
  };
}
