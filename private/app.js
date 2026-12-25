function bindVideoCards(root) {
  root.querySelectorAll(".play").forEach((btn) => {
    btn.addEventListener("click", () => {
      const video = btn.parentElement.querySelector("video");
      if (!video) return;
      const attempt = video.play();
      if (attempt && attempt.catch) {
        attempt.catch(() => {
          btn.textContent = "Tap play on the video";
        });
      }
    });
  });
}

function photoUrl(name) {
  return "/media/photos/" + encodeURIComponent(name);
}

const mediaQueue = [];
let mediaActive = 0;
const MEDIA_LIMIT = 3;

function pumpMedia() {
  while (mediaActive < MEDIA_LIMIT && mediaQueue.length) {
    const job = mediaQueue.shift();
    mediaActive += 1;
    job(() => {
      mediaActive -= 1;
      pumpMedia();
    });
  }
}

function enqueueMedia(job) {
  mediaQueue.push(job);
  pumpMedia();
}

function whenNear(el, start) {
  if (!("IntersectionObserver" in window)) {
    start();
    return;
  }
  const watch = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    watch.disconnect();
    start();
  }, { rootMargin: "700px 0px", threshold: 0 });
  watch.observe(el);
}

function loadPhoto(img, name) {
  const base = photoUrl(name);
  let tries = 0;
  img.decoding = "async";
  const attempt = (done) => {
    tries += 1;
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      img.removeEventListener("load", onLoad);
      img.removeEventListener("error", onError);
      done();
    };
    const retryOrFinish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      img.removeEventListener("load", onLoad);
      img.removeEventListener("error", onError);
      if (tries >= 4) {
        done();
        return;
      }
      window.setTimeout(() => attempt(done), 280 * tries);
    };
    const onLoad = () => finish();
    const onError = () => retryOrFinish();
    const timer = window.setTimeout(retryOrFinish, 45000);
    img.addEventListener("load", onLoad);
    img.addEventListener("error", onError);
    img.src = tries === 1 ? base : base + "?retry=" + tries;
  };
  whenNear(img, () => enqueueMedia(attempt));
}

function loadVideo(video, src) {
  let tries = 0;
  video.preload = "none";
  const attempt = (done) => {
    tries += 1;
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.removeEventListener("loadedmetadata", onReady);
      video.removeEventListener("error", onError);
      done();
    };
    const retryOrFinish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.removeEventListener("loadedmetadata", onReady);
      video.removeEventListener("error", onError);
      if (tries >= 4) {
        done();
        return;
      }
      window.setTimeout(() => attempt(done), 280 * tries);
    };
    const onReady = () => finish();
    const onError = () => retryOrFinish();
    const timer = window.setTimeout(retryOrFinish, 45000);
    video.addEventListener("loadedmetadata", onReady);
    video.addEventListener("error", onError);
    video.preload = "metadata";
    video.src = tries === 1 ? src : src + "?retry=" + tries;
    video.load();
  };
  whenNear(video, () => enqueueMedia(attempt));
}

function fillGalleries() {
  const timeline = document.getElementById("timeline");
  if (!timeline) return;
  timeline.innerHTML = "";
  (window.TIMELINE || []).forEach((group, groupIndex) => {
    const block = document.createElement("section");
    block.className = "month";
    const mark = document.createElement("p");
    mark.className = "month-mark";
    mark.textContent = group.month;
    block.appendChild(mark);
    const sideBase = groupIndex;
    (group.photos || []).forEach((item, index) => {
      const name = typeof item === "string" ? item : item.src;
      const caption = typeof item === "string" ? group.month : (item.caption || group.month);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "flow-item " + ((sideBase + index) % 2 === 0 ? "side-left" : "side-right");
      const img = document.createElement("img");
      img.alt = name.indexOf("Screenshot") === 0 || name === "new-apology-chat.jpg" ? "Screenshot" : "Photograph";
      img.dataset.photo = name;
      const note = document.createElement("span");
      note.className = "photo-caption";
      note.textContent = caption;
      btn.appendChild(img);
      btn.appendChild(note);
      btn.addEventListener("click", () => openLightbox(photoUrl(name)));
      block.appendChild(btn);
    });
    (group.videos || []).forEach((item) => {
      const src = typeof item === "string" ? item : item.src;
      const label = typeof item === "string" ? "A call kept from this month" : item.label;
      const card = document.createElement("div");
      card.className = "video-card flow-item";
      const title = document.createElement("p");
      title.className = "video-label";
      title.textContent = label;
      const video = document.createElement("video");
      video.controls = true;
      video.playsInline = true;
      video.setAttribute("playsinline", "");
      video.setAttribute("webkit-playsinline", "");
      video.preload = "none";
      video.dataset.src = src;
      const play = document.createElement("button");
      play.className = "ghost play";
      play.type = "button";
      play.textContent = "Play this call";
      card.appendChild(title);
      card.appendChild(video);
      card.appendChild(play);
      block.appendChild(card);
    });
    timeline.appendChild(block);
  });
  timeline.querySelectorAll("img[data-photo]").forEach((img) => loadPhoto(img, img.dataset.photo));
  timeline.querySelectorAll("video[data-src]").forEach((video) => loadVideo(video, video.dataset.src));
  bindVideoCards(timeline);
}

function openLightbox(src) {
  const box = document.getElementById("lightbox");
  document.getElementById("lightboxImg").src = src;
  box.classList.remove("hidden");
  requestAnimationFrame(() => box.classList.add("is-open"));
}

function closeLightbox() {
  const box = document.getElementById("lightbox");
  box.classList.remove("is-open");
  window.setTimeout(() => {
    if (box.classList.contains("is-open")) return;
    box.classList.add("hidden");
    document.getElementById("lightboxImg").src = "";
  }, 280);
}

function revealOnScroll() {
  const nodes = document.querySelectorAll(".hero, .panel, .days-wrap, .month-mark");
  if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    nodes.forEach((node) => node.classList.add("is-in"));
    return;
  }
  document.body.classList.add("reveal-ready");
  const seen = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-in");
      seen.unobserve(entry.target);
    });
  }, { threshold: 0, rootMargin: "0px 0px -12% 0px" });
  nodes.forEach((node) => {
    seen.observe(node);
    if (node.tagName === "IMG") {
      node.addEventListener("load", () => seen.observe(node), { once: true });
    }
  });
}

document.getElementById("lightboxClose").addEventListener("click", closeLightbox);
document.getElementById("lightbox").addEventListener("click", (e) => {
  if (e.target.id === "lightbox") closeLightbox();
});

function playUlulation() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  const ctx = new AudioCtx();
  const startAt = ctx.currentTime + 0.02;
  for (let call = 0; call < 4; call += 1) {
    const start = startAt + call * 0.48;
    const voice = ctx.createOscillator();
    const flutter = ctx.createOscillator();
    const flutterGain = ctx.createGain();
    const gain = ctx.createGain();
    voice.type = "sine";
    voice.frequency.setValueAtTime(760, start);
    voice.frequency.linearRampToValueAtTime(1040, start + 0.16);
    voice.frequency.linearRampToValueAtTime(820, start + 0.38);
    flutter.frequency.value = 16;
    flutterGain.gain.value = 36;
    flutter.connect(flutterGain);
    flutterGain.connect(voice.frequency);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.11, start + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.4);
    voice.connect(gain);
    gain.connect(ctx.destination);
    voice.start(start);
    flutter.start(start);
    voice.stop(start + 0.42);
    flutter.stop(start + 0.42);
  }
  window.setTimeout(() => ctx.close(), 2400);
}

function startSongSoftly() {
  let song = document.getElementById("memorySong");
  if (!song) {
    song = document.createElement("audio");
    song.id = "memorySong";
    song.src = "/media/song";
    song.loop = true;
    song.preload = "auto";
    song.setAttribute("playsinline", "");
    document.body.appendChild(song);
  }
  song.loop = true;
  song.volume = 0.001;
  const attempt = song.play();
  if (!attempt || !attempt.then) return;
  attempt.then(() => {
    const started = Date.now();
    const fade = window.setInterval(() => {
      const t = Math.min(1, (Date.now() - started) / 2400);
      song.volume = 0.22 * t;
      if (t >= 1) window.clearInterval(fade);
    }, 80);
  }).catch(() => {});
}

function startSongOnFirstTap() {
  const begin = () => {
    startSongSoftly();
    document.removeEventListener("pointerdown", begin);
    document.removeEventListener("keydown", begin);
  };
  document.addEventListener("pointerdown", begin);
  document.addEventListener("keydown", begin);
}

fillGalleries();
revealOnScroll();
startSongOnFirstTap();
