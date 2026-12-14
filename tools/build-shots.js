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

function pictures() {
  if (!fs.existsSync(PRESS)) return [];
  return fs.readdirSync(PRESS)
    .filter((name) => /\.(png|jpe?g)$/i.test(name))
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

function homeFigure(file, caption, wide, slim) {
  return '<a class="shot" href="assets/press/built/' + esc(wide.file) + '"><img src="assets/press/built/' + esc(slim.file) + '" width="' + slim.w + '" height="' + slim.h + '" alt="' + esc(caption) + '"></a>';
}

function main() {
  const files = pictures();
  const captions = readCaptions();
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
    const lead = made[0] ? homeFigure(made[0], made[0].caption, made[0].wide, made[0].slim) : "";
    const grid = made.slice(1, 5).map((shot) => {
      return '<figure>' + homeFigure(shot, shot.caption, shot.wide, shot.slim) + "<figcaption>" + esc(shot.caption) + "</figcaption></figure>";
    }).join("");
    html = between(html, "<!-- shots-lead -->", "<!-- /shots-lead -->", lead);
    html = between(html, "<!-- shots-grid -->", "<!-- /shots-grid -->", grid);
    html = setHidden(html, "shot-lead", made.length === 0);
    html = setHidden(html, "shot-grid", made.length < 2);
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
