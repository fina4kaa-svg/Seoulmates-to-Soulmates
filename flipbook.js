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

  setPage(leafFront, cur.right);
  setPage(leafBack, next.left);
  setPage(rightPage, next.right); // hidden underneath the leaf

  leaf.style.display = "block";
  setInstant(leaf, "rotateY(0deg)");

  requestAnimationFrame(() => animateTo(leaf, "rotateY(-180deg)"));

  leaf.addEventListener("transitionend", function handler() {
    leaf.removeEventListener("transitionend", handler);
    currentSpread++;
    setPage(leftPage, next.left);
    setShadow(next);
    leaf.style.display = "none";
    animating = false;
  });
}

function flipPrev() {
  if (animating || currentSpread <= 0) return;
  animating = true;

  const cur = spreads[currentSpread];
  const prev = spreads[currentSpread - 1];

  setPage(leafFront, prev.right);
  setPage(leafBack, cur.left);
  setPage(leftPage, prev.left); // hidden underneath the leaf

  leaf.style.display = "block";
  setInstant(leaf, "rotateY(-180deg)");

  requestAnimationFrame(() => animateTo(leaf, "rotateY(0deg)"));

  leaf.addEventListener("transitionend", function handler() {
    leaf.removeEventListener("transitionend", handler);
    currentSpread--;
    setPage(rightPage, prev.right);
    setShadow(prev);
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
