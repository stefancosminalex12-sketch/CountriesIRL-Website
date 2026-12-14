# Hardcase Studios website

The public site for Hardcase Studios. It is a World War II strategy game for PC, with no name and no release date yet.

The live address is still countriesirl.com. The old site is no longer on a GitHub branch. Its pages are still in the history of this repository. This PC still has a local copy named `archive/countriesirl-before-replacement`. Leave that copy where it is.

## Pages

- `index.html` — home
- `privacy/index.html` — what a visit does
- `press/index.html` — facts and logos
- `404.html` — missing pages
- `assets/brand/` — logo, icons, share image

## Preview

Open `index.html` in a browser, or from this folder:

```
py -m http.server 8000
```

Then open http://127.0.0.1:8000/

Do not push to the live site until that step is asked for.

## Add a post

1. Add a Markdown file in `posts`, named with the date and a short name, such as `2026-12-14-what-we-are-making.md`. Start the name with `_` to keep it a draft.
2. Put the title, the date and one summary line at the top, then the text.
3. Run `node tools/build-dispatches.js`. Drafts are skipped. The home page, the list, the feed and the sitemap update from the finished posts.

The Apache 2.0 license in `LICENSE` lets people use, copy, change and share this site, including commercially, if they keep the license and say what they changed.
