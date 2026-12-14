// Turns posts/*.md into the Dispatches pages. No packages.
// A file whose name starts with _ is a draft and is skipped, unless --drafts is set.
// node tools/build-dispatches.js [--root <site>] [--posts <dir>] [--drafts]

const fs = require("fs");
const path = require("path");
const https = require("https");

const args = process.argv.slice(2);
function flag(name) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : "";
}
const ROOT = path.resolve(flag("--root") || path.join(__dirname, ".."));
const POSTS = path.resolve(flag("--posts") || path.join(ROOT, "posts"));
const DRAFTS = args.includes("--drafts");
const SITE = "https://countriesirl.com";

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatText(s) {
  let t = esc(s);
  t = t.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  t = t.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  return t;
}

function allowedHref(href) {
  return /^(https:\/\/|http:\/\/|\/|#)/.test(href);
}

function inline(s) {
  let out = "";
  let i = 0;
  while (i < s.length) {
    const start = s.indexOf("[", i);
    const mid = start >= 0 ? s.indexOf("](", start) : -1;
    if (start < 0 || mid < 0) {
      out += formatText(s.slice(i));
      break;
    }
    let j = mid + 2;
    let depth = 1;
    while (j < s.length && depth > 0) {
      if (s[j] === "(") depth += 1;
      else if (s[j] === ")") depth -= 1;
      if (depth > 0) j += 1;
    }
    if (depth !== 0) {
      out += formatText(s.slice(i));
      break;
    }
    out += formatText(s.slice(i, start));
    const href = s.slice(mid + 2, j);
    const label = formatText(s.slice(start + 1, mid));
    if (allowedHref(href)) out += '<a href="' + esc(href) + '">' + label + "</a>";
    else out += label;
    i = j + 1;
  }
  return out;
}

function youtubeId(text) {
  const m = String(text).trim().match(
    /^(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})(?:[&?].*)?$/
  );
  return m ? m[1] : "";
}

function saveStill(id) {
  const dir = path.join(ROOT, "dispatches", "stills");
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, id + ".jpg");
  if (fs.existsSync(file) && fs.statSync(file).size > 1000) return Promise.resolve(file);
  const url = "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg";
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      if (res.statusCode !== 200) {
        res.resume();
        reject(new Error("still " + id + " came back " + res.statusCode));
        return;
      }
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => {
        fs.writeFileSync(file, Buffer.concat(chunks));
        resolve(file);
      });
    }).on("error", reject);
  });
}

function renderBlocks(body, stills) {
  const blocks = body.replace(/\r\n/g, "\n").trim().split(/\n{2,}/);
  const html = [];
  for (const block of blocks) {
    const lines = block.split("\n");
    const yt = youtubeId(block);
    if (yt) {
      stills.push(yt);
      html.push(
        '<a class="yt" href="https://www.youtube.com/watch?v=' + yt +
        '" target="_blank" rel="noopener"><img src="/dispatches/stills/' + yt +
        '.jpg" alt="Play on YouTube"><span aria-hidden="true"></span></a>'
      );
      continue;
    }
    if (lines.every((l) => /^#{1,3} /.test(l))) {
      for (const l of lines) {
        const level = Math.min(l.match(/^#+/)[0].length + 1, 4);
        html.push("<h" + level + ">" + inline(l.replace(/^#+\s*/, "")) + "</h" + level + ">");
      }
      continue;
    }
    if (lines.every((l) => /^[-*] /.test(l))) {
      html.push("<ul>" + lines.map((l) => "<li>" + inline(l.replace(/^[-*] /, "")) + "</li>").join("") + "</ul>");
      continue;
    }
    if (lines.length === 1 && /^!\[[^\]]*\]\([^)]+\)$/.test(lines[0].trim())) {
      const m = lines[0].trim().match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
      html.push('<img src="' + esc(m[2]) + '" alt="' + esc(m[1]) + '">');
      continue;
    }
    html.push("<p>" + lines.map(inline).join("<br>") + "</p>");
  }
  return html.join("\n");
}

function readPost(file) {
  const raw = fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const fm = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!fm) throw new Error(path.basename(file) + " has no title block");
  const meta = {};
  for (const line of fm[1].split("\n")) {
    const m = line.match(/^([a-z_]+):\s*(.*)$/);
    if (m) meta[m[1]] = m[2].trim();
  }
  if (!meta.title || !meta.date || !meta.summary) {
    throw new Error(path.basename(file) + " needs a title, a date and a summary");
  }
  const base = path.basename(file, ".md").replace(/^_/, "");
  const slug = base.replace(/^\d{4}-\d{2}-\d{2}-/, "");
  return { title: meta.title, date: meta.date, summary: meta.summary, image: meta.image || "", body: fm[2], slug, file };
}

function rssDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toUTCString();
}

function prettyDate(iso) {
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const [y, m, d] = iso.split("-").map(Number);
  return d + " " + months[m - 1] + " " + y;
}

function shell(title, description, main, showNav) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#171917">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests">
<meta name="description" content="${esc(description)}">
<title>${esc(title)} — Hardcase Studios</title>
<link rel="alternate" type="application/rss+xml" title="Dispatches" href="/dispatches/feed.xml">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="icon" href="/assets/brand/icon-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="/assets/brand/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="stylesheet" href="/css/style.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header id="top">
<a class="brand" href="/" aria-label="Hardcase Studios home"><img class="brand-logo" src="/assets/brand/hcs-logo.png" alt="Hardcase Studios"></a>
<button class="menu" aria-expanded="false" aria-controls="nav" aria-label="Toggle menu"><i></i><i></i></button>
<nav class="nav" id="nav" aria-label="Main navigation"><a href="/#game">The game</a>${showNav ? '<a href="/dispatches/">Dispatches</a>' : ""}<a href="/#studio">Studio</a><a class="nav-cta" href="/#follow">Follow the work <b>↗</b></a></nav>
</header>
${main}
<footer>
<a class="brand" href="/" aria-label="Hardcase Studios home"><img class="brand-logo" src="/assets/brand/hcs-logo.png" alt="Hardcase Studios"></a>
<p>Hardcase Studios — independent game studio.</p>
<nav class="foot-links" aria-label="Site"><a href="/press/">Press</a><a href="/privacy/">Privacy</a></nav>
<small>© <span id="year"></span> Hardcase Studios</small>
</footer>
<script src="/js/main.js" defer></script>
</body>
</html>
`;
}

function between(text, start, end, inner) {
  const a = text.indexOf(start);
  const b = text.indexOf(end);
  if (a < 0 || b < 0 || b < a) throw new Error("missing markers " + start);
  return text.slice(0, a + start.length) + inner + text.slice(b);
}

async function main() {
  const names = fs.existsSync(POSTS) ? fs.readdirSync(POSTS).filter((n) => n.endsWith(".md")) : [];
  const posts = names
    .filter((n) => DRAFTS || !n.startsWith("_"))
    .map((n) => readPost(path.join(POSTS, n)))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  const stills = [];
  const pages = posts.map((p) => {
    let picture = "";
    if (p.image) {
      const src = path.resolve(path.dirname(p.file), p.image);
      const destDir = path.join(ROOT, "dispatches", p.slug);
      fs.mkdirSync(destDir, { recursive: true });
      const dest = path.join(destDir, path.basename(p.image));
      fs.copyFileSync(src, dest);
      picture = '<img src="' + esc(path.basename(p.image)) + '" alt="">';
    }
    const article = renderBlocks(p.body, stills);
    const main = `<main class="page post" id="main">
<p class="eyebrow dark"><i></i> ${esc(prettyDate(p.date))}</p>
<h1>${esc(p.title)}</h1>
<p class="summary">${esc(p.summary)}</p>
${picture}
<article>
${article}
</article>
</main>`;
    return { post: p, html: shell(p.title, p.summary, main, true) };
  });

  for (const id of [...new Set(stills)]) await saveStill(id);

  const listItems = posts.map((p) => {
    return `<article class="dispatch-row"><p class="eyebrow dark"><i></i> ${esc(prettyDate(p.date))}</p><h2><a href="/dispatches/${esc(p.slug)}/">${esc(p.title)}</a></h2><p>${esc(p.summary)}</p></article>`;
  }).join("\n");
  const listMain = `<main class="page" id="main">
<p class="eyebrow dark"><i></i> From the workbench</p>
<h1>Dispatches.</h1>
${listItems || "<p>No notes yet.</p>"}
</main>`;
  const dispatchDir = path.join(ROOT, "dispatches");
  fs.mkdirSync(dispatchDir, { recursive: true });
  const keep = new Set(posts.map((p) => p.slug));
  for (const name of fs.readdirSync(dispatchDir)) {
    const full = path.join(dispatchDir, name);
    if (!fs.statSync(full).isDirectory() || name === "stills" || keep.has(name)) continue;
    fs.rmSync(full, { recursive: true });
  }
  fs.writeFileSync(path.join(dispatchDir, "index.html"), shell("Dispatches", "Notes from Hardcase Studios.", listMain, posts.length > 0));

  for (const page of pages) {
    const dir = path.join(ROOT, "dispatches", page.post.slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "index.html"), page.html);
  }

  const rssItems = posts.map((p) => {
    const link = SITE + "/dispatches/" + esc(p.slug) + "/";
    return `<item><title>${esc(p.title)}</title><link>${link}</link><guid isPermaLink="true">${link}</guid><pubDate>${rssDate(p.date)}</pubDate><description>${esc(p.summary)}</description></item>`;
  }).join("");
  fs.writeFileSync(
    path.join(ROOT, "dispatches", "feed.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Hardcase Studios — Dispatches</title><link>${SITE}/dispatches/</link><description>Notes from Hardcase Studios.</description>${rssItems}</channel></rss>\n`
  );

  const home = path.join(ROOT, "index.html");
  if (fs.existsSync(home)) {
    let html = fs.readFileSync(home, "utf8");
    const nav = posts.length
      ? '<a href="dispatches/">Dispatches</a>'
      : "";
    html = between(html, "<!-- dispatch-nav -->", "<!-- /dispatch-nav -->", nav);
    const cards = posts.slice(0, 3).map((p) => {
      return `<article class="dispatch-row"><p class="eyebrow dark"><i></i> ${esc(prettyDate(p.date))}</p><h3><a href="dispatches/${esc(p.slug)}/">${esc(p.title)}</a></h3><p>${esc(p.summary)}</p></article>`;
    }).join("");
    html = between(html, "<!-- dispatch-list -->", "<!-- /dispatch-list -->", cards);
    if (posts.length) html = html.replace('id="dispatches" hidden', 'id="dispatches"');
    else if (!html.includes('id="dispatches" hidden')) html = html.replace('id="dispatches"', 'id="dispatches" hidden');
    fs.writeFileSync(home, html);
  }

  const map = path.join(ROOT, "sitemap.xml");
  if (fs.existsSync(map)) {
    let xml = fs.readFileSync(map, "utf8");
    const urls = posts.length
      ? "\n  <url><loc>" + SITE + "/dispatches/</loc></url>\n" +
        posts.map((p) => "  <url><loc>" + SITE + "/dispatches/" + esc(p.slug) + "/</loc></url>").join("\n") + "\n  "
      : "";
    xml = between(xml, "<!-- dispatches -->", "<!-- /dispatches -->", urls);
    fs.writeFileSync(map, xml);
  }

  console.log("posts " + posts.length + (DRAFTS ? " (drafts included)" : ""));
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
