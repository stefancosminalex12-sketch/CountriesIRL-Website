// Puts real screenshots on the home page and the press page.
// Pictures live in assets/press. Captions live in assets/press/captions.txt,
// one line each: file name, a bar, then the caption.
// node tools/build-shots.js [--root <site>]
// With no pictures, both places stay hidden.

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const args = process.argv.slice(2);
function flag(name) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : "";
}
const ROOT = path.resolve(flag("--root") || path.join(__dirname, ".."));
const PRESS = path.join(ROOT, "assets", "press");
const BUILT = path.join(PRESS, "built");

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function between(text, start, end, inner) {
  const a = text.indexOf(start);
  const b = text.indexOf(end);
  if (a < 0 || b < 0 || b < a) throw new Error("missing markers " + start);
  return text.slice(0, a + start.length) + inner + text.slice(b);
}

function setHidden(html, id, hide) {
  const withHidden = 'id="' + id + '" hidden';
  const plain = 'id="' + id + '"';
  if (hide) {
    if (html.includes(withHidden)) return html;
    return html.replace(plain, withHidden);
  }
  return html.replace(withHidden, plain);
}

function readCaptions() {
  const file = path.join(PRESS, "captions.txt");
  if (!fs.existsSync(file)) return new Map();
  const map = new Map();
  const text = fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const bar = trimmed.indexOf("|");
    if (bar < 0) throw new Error("captions.txt needs a bar in: " + trimmed);
    const name = trimmed.slice(0, bar).trim();
    const caption = trimmed.slice(bar + 1).trim();
    if (!name || !caption) throw new Error("captions.txt has an empty name or caption: " + trimmed);
    map.set(name, caption);
  }
  return map;
}

function pictures(captions) {
  if (!fs.existsSync(PRESS)) return [];
  return fs.readdirSync(PRESS)
    .filter((name) => /\.(png|jpe?g)$/i.test(name) && captions.has(name))
    .sort((a, b) => a.localeCompare(b, "en"));
}

function webp(src, dest, width) {
  execFileSync("ffmpeg", [
    "-y", "-i", src,
    "-vf", "scale=" + width + ":-2",
    "-c:v", "libwebp", "-q:v", "85", "-compression_level", "6",
    dest
  ], { stdio: "pipe" });
  const probe = execFileSync("ffprobe", [
    "-v", "error", "-select_streams", "v:0",
    "-show_entries", "stream=width,height",
    "-of", "csv=p=0", dest
  ], { encoding: "utf8" }).trim();
  const [w, h] = probe.split(",").map(Number);
  if (!w || !h) throw new Error("no size for " + dest);
  return { w, h };
}

function homeSlide(shot, index) {
  const first = index === 0;
  return '<figure class="home-slide"' + (first ? '' : ' aria-hidden="true" inert') + '><a class="shot" href="assets/press/built/' + esc(shot.wide.file) + '"><img src="assets/press/built/' + esc(shot.wide.file) + '" srcset="assets/press/built/' + esc(shot.slim.file) + ' ' + shot.slim.w + 'w, assets/press/built/' + esc(shot.wide.file) + ' ' + shot.wide.w + 'w" sizes="(max-width: 1200px) 100vw, 1200px" width="' + shot.wide.w + '" height="' + shot.wide.h + '" alt="' + esc(shot.caption) + '" loading="' + (first ? 'eager' : 'lazy') + '"' + (first ? ' fetchpriority="high"' : '') + '></a><figcaption>' + esc(shot.caption) + '</figcaption></figure>';
}

function homeSlideshow(made) {
  if (!made.length) return '<div id="home-slideshow" class="home-slideshow" hidden></div>';
  const controlsHidden = made.length < 2 ? ' hidden' : '';
  const slides = made.map(homeSlide).join("");
  const dots = made.map((shot, index) => '<button class="dot' + (index === 0 ? ' active' : '') + '" type="button" data-slide-to="' + index + '" aria-label="Show picture ' + (index + 1) + ' of ' + made.length + '" aria-pressed="' + (index === 0) + '"></button>').join("");
  return '<div id="home-slideshow" class="home-slideshow" role="region" aria-label="Game pictures" tabindex="0"><div class="home-slides">' + slides + '</div><div class="controls" aria-label="Slideshow controls"' + controlsHidden + '><div class="dots" role="group" aria-label="Choose a picture">' + dots + '</div><div class="arrows"><button class="arrow prev" type="button" aria-label="Previous picture">←</button><button class="arrow next" type="button" aria-label="Next picture">→</button></div></div></div>';
}

function main() {
  const captions = readCaptions();
  const files = pictures(captions);
  for (const name of captions.keys()) {
    if (!fs.existsSync(path.join(PRESS, name))) throw new Error(name + " is listed in captions.txt but is missing");
  }
  for (const name of files) {
    if (!captions.get(name)) throw new Error(name + " has no caption in assets/press/captions.txt");
  }

  const made = files.map((name) => {
    const src = path.join(PRESS, name);
    const stem = name.replace(/\.(png|jpe?g)$/i, "");
    fs.mkdirSync(BUILT, { recursive: true });
    const wideName = stem + "-1920.webp";
    const slimName = stem + "-960.webp";
    const wide = webp(src, path.join(BUILT, wideName), 1920);
    const slim = webp(src, path.join(BUILT, slimName), 960);
    wide.file = wideName;
    slim.file = slimName;
    return { name, caption: captions.get(name), wide, slim };
  });

  const homePath = path.join(ROOT, "index.html");
  if (fs.existsSync(homePath)) {
    let html = fs.readFileSync(homePath, "utf8");
    html = between(html, "<!-- home-slideshow -->", "<!-- /home-slideshow -->", homeSlideshow(made));
    fs.writeFileSync(homePath, html);
  }

  const pressPath = path.join(ROOT, "press", "index.html");
  if (fs.existsSync(pressPath)) {
    let html = fs.readFileSync(pressPath, "utf8");
    const cards = made.map((shot) => {
      return '<figure class="press-shot"><img src="/assets/press/built/' + esc(shot.slim.file) + '" width="' + shot.slim.w + '" height="' + shot.slim.h + '" alt="' + esc(shot.caption) + '"><figcaption>' + esc(shot.caption) + '</figcaption><a class="button" href="/assets/press/' + esc(shot.name) + '" download>Download</a></figure>';
    }).join("");
    html = between(html, "<!-- press-shots -->", "<!-- /press-shots -->", cards);
    html = setHidden(html, "shots", made.length === 0);
    fs.writeFileSync(pressPath, html);
  }

  console.log("pictures " + made.length);
}

try {
  main();
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
