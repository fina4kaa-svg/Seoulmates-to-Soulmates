const FLIP_DURATION = 350;
const FLIP_EASING = "cubic-bezier(0.4, 0, 0.2, 1)";

function pageSrc(n) {
  const filename = n === 1 ? "S2S_WEB_images.jpg" : `S2S_WEB_images${n}.jpg`;
  return `WEB_images/${filename}`;
}

// Page 1 is a lone cover on the right. Pages 2-51 pair up as spreads.
// Page 52 is a lone back cover on the left.
const spreads = [{ left: null, right: 1 }];
for (let i = 2; i <= 50; i += 2) spreads.push({ left: i, right: i + 1 });
spreads.push({ left: 52, right: null });

const imageCache = new Map();
function preload(n) {
  if (!n || imageCache.has(n)) return;
  const img = new Image();
  img.src = pageSrc(n);
  imageCache.set(n, img);
}
for (let n = 1; n <= 52; n++) preload(n);

const book = document.getElementById("book");
const bookShadow = document.getElementById("book-shadow");
const leftPage = document.getElementById("left-page");
const rightPage = document.getElementById("right-page");
const leaf = document.getElementById("leaf");
const leafFront = leaf.querySelector(".leaf-front");
const leafBack = leaf.querySelector(".leaf-back");

function setPage(img, n) {
  if (n) {
    img.src = pageSrc(n);
    img.classList.remove("slot-empty");
  } else {
    img.removeAttribute("src");
    img.classList.add("slot-empty");
  }
}

function setShadow(spread) {
  bookShadow.classList.remove("shadow-spread", "shadow-left", "shadow-right");
  if (spread.left && spread.right) bookShadow.classList.add("shadow-spread");
  else if (spread.left) bookShadow.classList.add("shadow-left");
  else bookShadow.classList.add("shadow-right");
}

// 2 = full-width spread, 1 = single lone page.
function spreadWidth(spread) {
  return spread.left && spread.right ? 2 : 1;
}

// Spreads are 0-indexed with the cover as spread 1 (index 0).
const musicTracks = [
  { start: 4, end: 10, src: "audio/Clairo - Sexy to Someone.mp3", volume: 0.3 },
  {
    start: 12,
    end: 17,
    src: "audio/Daft Punk - Something About Us (Official Video).mp3",
    startAt: 20,
  },
  { start: 19, end: spreads.length - 2, src: "audio/Jorja Smith X Preditah - On My Mind.mp3", volume: 0.6},
];

const audioCache = new Map();
function getAudio(track) {
  if (!audioCache.has(track.src)) {
    const a = new Audio(encodeURI(track.src));
    a.volume = track.volume ?? 1;
    a.addEventListener("ended", () => {
      a.currentTime = track.startAt || 0;
      a.play().catch(() => {});
    });
    audioCache.set(track.src, a);
  }
  return audioCache.get(track.src);
}

let currentTrackSrc = null;
let soundOn = true;

function updateMusic(spreadIndex) {
  const track = musicTracks.find((t) => spreadIndex >= t.start && spreadIndex <= t.end);
  const nextSrc = track ? track.src : null;
  if (nextSrc === currentTrackSrc) return;

  if (currentTrackSrc) {
    const prevTrack = musicTracks.find((t) => t.src === currentTrackSrc);
    const prev = getAudio(prevTrack);
    prev.pause();
  }
  currentTrackSrc = nextSrc;
  if (track) {
    const audio = getAudio(track);
    audio.currentTime = track.startAt || 0;
    audio.muted = !soundOn;
    audio.play().catch(() => {});
  }
}

let currentSpread = 0;
let animating = false;

setPage(leftPage, spreads[currentSpread].left);
setPage(rightPage, spreads[currentSpread].right);
setShadow(spreads[currentSpread]);

function setInstant(el, transform) {
  el.style.transition = "none";
  el.style.transform = transform;
  el.getBoundingClientRect(); // force reflow
}

function animateTo(el, transform) {
  el.style.transition = `transform ${FLIP_DURATION}ms ${FLIP_EASING}`;
  el.style.transform = transform;
}

function flipNext() {
  if (animating || currentSpread >= spreads.length - 1) return;
  animating = true;

  const cur = spreads[currentSpread];
  const next = spreads[currentSpread + 1];

  updateMusic(currentSpread + 1);

  const growing = spreadWidth(next) > spreadWidth(cur);

  setPage(leafFront, cur.right);
  setPage(leafBack, next.left);
  setPage(rightPage, next.right); // hidden underneath the leaf
  if (!growing) setShadow(next);

  leaf.style.display = "block";
  setInstant(leaf, "rotateY(0deg)");

  requestAnimationFrame(() => animateTo(leaf, "rotateY(-180deg)"));

  leaf.addEventListener("transitionend", function handler() {
    leaf.removeEventListener("transitionend", handler);
    currentSpread++;
    setPage(leftPage, next.left);
    if (growing) setShadow(next);
    leaf.style.display = "none";
    animating = false;
  });
}

function flipPrev() {
  if (animating || currentSpread <= 0) return;
  animating = true;

  const cur = spreads[currentSpread];
  const prev = spreads[currentSpread - 1];

  updateMusic(currentSpread - 1);

  const growing = spreadWidth(prev) > spreadWidth(cur);

  setPage(leafFront, prev.right);
  setPage(leafBack, cur.left);
  setPage(leftPage, prev.left); // hidden underneath the leaf
  if (!growing) setShadow(prev);

  leaf.style.display = "block";
  setInstant(leaf, "rotateY(-180deg)");

  requestAnimationFrame(() => animateTo(leaf, "rotateY(0deg)"));

  leaf.addEventListener("transitionend", function handler() {
    leaf.removeEventListener("transitionend", handler);
    currentSpread--;
    setPage(rightPage, prev.right);
    if (growing) setShadow(prev);
    leaf.style.display = "none";
    animating = false;
  });
}

let downX = null;

book.addEventListener("pointerdown", (e) => {
  downX = e.clientX;
});

book.addEventListener("pointerup", (e) => {
  if (downX === null) return;
  const dx = e.clientX - downX;
  const rect = book.getBoundingClientRect();
  downX = null;

  if (Math.abs(dx) > 40) {
    if (dx < 0) flipNext();
    else flipPrev();
  } else {
    const x = e.clientX - rect.left;
    if (x > rect.width / 2) flipNext();
    else flipPrev();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight") flipNext();
  if (e.key === "ArrowLeft") flipPrev();
});

function goToSpread(index) {
  if (animating) return;
  currentSpread = index;
  leaf.style.display = "none";
  setPage(leftPage, spreads[currentSpread].left);
  setPage(rightPage, spreads[currentSpread].right);
  setShadow(spreads[currentSpread]);
  updateMusic(currentSpread);
}

const logo = document.getElementById("logo-overlay");
logo.addEventListener("click", () => goToSpread(0));

document.querySelectorAll(".toc-item").forEach((item) => {
  item.addEventListener("pointerdown", (e) => e.stopPropagation());
  item.addEventListener("click", (e) => {
    e.stopPropagation();
    goToSpread(Number(item.dataset.spread));
  });
});

const soundToggle = document.getElementById("sound-toggle");

soundToggle.addEventListener("pointerdown", (e) => e.stopPropagation());
soundToggle.addEventListener("click", (e) => {
  e.stopPropagation();
  soundOn = !soundOn;
  soundToggle.textContent = soundOn ? "sound on" : "sound off";
  if (currentTrackSrc) {
    const track = musicTracks.find((t) => t.src === currentTrackSrc);
    getAudio(track).muted = !soundOn;
  }
});
