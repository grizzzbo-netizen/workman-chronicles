#!/usr/bin/env python3
"""
Builds the Workman Family stories website.

HOW TO USE
  1. Put each story in the  uploads/  folder as .docx, .txt, or .md
     (name files so they sort in reading order, e.g. 01-The-Nile-Journey.docx)
  2. Run:  python3 build.py
  3. Open  index.html  in a browser.

Each story gets its own page in  stories/<story-name>.html
Paragraphs are kept as written. Lines starting with '#' become chapter headings.
"""
import html
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
UPLOADS = ROOT / "uploads"
OUT_STORIES = ROOT / "stories"
SITE_TITLE = "The Workman Family Chronicles"
SITE_TAGLINE = "Adventures along the Nile in ancient Egypt"

CSS = """
:root{
  --sand:#e9d3a6; --sand-light:#f6ead0; --terracotta:#a8532b; --deep:#5a2e16;
  --gold:#c99a2e; --lapis:#1f4e8c; --ink:#3b2412; --turquoise:#2a8c8a;
}
*{box-sizing:border-box}
body{
  margin:0; font-family:Georgia,"Times New Roman",serif; color:var(--ink);
  background:
    radial-gradient(circle at 20% 10%, rgba(255,240,200,.5), transparent 40%),
    linear-gradient(180deg,#f3e2b8 0%,#e6c98f 100%);
  min-height:100vh; line-height:1.8;
}
header{
  text-align:center; padding:48px 20px 24px; position:relative;
  background:linear-gradient(180deg,var(--deep),var(--terracotta));
  color:var(--sand-light); border-bottom:6px solid var(--gold);
}
header h1{margin:0; font-size:2.6rem; letter-spacing:.06em; text-transform:uppercase}
header p{margin:8px 0 0; font-style:italic; color:var(--sand)}
.frieze{display:block; margin:0 auto; width:min(640px,90%); height:44px}
nav{text-align:center; padding:12px}
nav a{color:var(--deep); margin:0 12px; text-decoration:none; font-weight:bold}
nav a:hover{color:var(--terracotta); text-decoration:underline}
main{max-width:860px; margin:0 auto; padding:24px 22px 60px}
.card-grid{display:grid; grid-template-columns:repeat(auto-fill,minmax(250px,1fr)); gap:22px; margin-top:20px}
.card{
  background:var(--sand-light); border:3px double var(--gold); border-radius:14px;
  padding:22px; text-decoration:none; color:var(--ink);
  box-shadow:0 6px 14px rgba(90,46,22,.25); transition:transform .15s;
}
.card:hover{transform:translateY(-4px)}
.card .num{color:var(--lapis); font-size:.85rem; letter-spacing:.15em; text-transform:uppercase}
.card h2{margin:6px 0 8px; font-size:1.4rem; color:var(--deep)}
.card p{margin:0; font-size:.95rem; color:#6b4a2b}
.card .read{display:inline-block; margin-top:12px; color:var(--turquoise); font-weight:bold}
.intro{text-align:center; font-size:1.1rem; max-width:620px; margin:0 auto}
article{background:var(--sand-light); border:3px double var(--gold); border-radius:14px;
  padding:40px 46px; box-shadow:0 8px 20px rgba(90,46,22,.2)}
article h1{font-size:2.2rem; color:var(--deep); text-align:center; margin:0 0 6px}
article .byline{text-align:center; color:var(--lapis); font-style:italic; margin-bottom:28px}
article h2{color:var(--terracotta); border-top:2px solid var(--gold); padding-top:18px; margin-top:36px; font-size:1.5rem}
article p{font-size:1.1rem; text-indent:1.6em; margin:0 0 1em; text-align:justify}
article p.noindent{text-indent:0}
.dropcap::first-letter{float:left; font-size:3.8rem; line-height:.9; padding:6px 10px 0 0; color:var(--lapis); font-weight:bold}
.back{display:inline-block; margin:0 0 18px; color:var(--deep); font-weight:bold; text-decoration:none}
.end{text-align:center; color:var(--gold); font-size:1.6rem; margin-top:30px}
footer{text-align:center; padding:24px; color:var(--deep); font-size:.9rem; border-top:4px solid var(--gold)}
@media (max-width:600px){ article{padding:26px 20px} header h1{font-size:1.8rem} article p{text-align:left} }
"""

# Simple Egyptian-style frieze: alternating lotus-like motifs and key pattern, drawn in SVG
FRIEZE = """<svg class="frieze" viewBox="0 0 640 44" aria-hidden="true">
  <rect x="0" y="0" width="640" height="44" fill="none"/>
  <g fill="none" stroke="#c99a2e" stroke-width="2">
    <path d="M0 6 H640 M0 38 H640"/>
  </g>
  <g fill="#f6ead0" stroke="#c99a2e" stroke-width="1.5">
    __MOTIFS__
  </g>
</svg>"""


def make_frieze():
    parts = []
    for i in range(0, 640, 40):
        x = i + 20
        # lotus-like petal shape centred at x
        parts.append(
            f'<path d="M{x} 36 Q{x-10} 22 {x} 8 Q{x+10} 22 {x} 36 Z" fill="#a8532b"/>'
        )
        parts.append(f'<circle cx="{x}" cy="22" r="3" fill="#1f4e8c"/>')
    return FRIEZE.replace("__MOTIFS__", "\n    ".join(parts))


def page(title, body, active=""):
    return f"""<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{html.escape(title)} | {SITE_TITLE}</title>
<style>{CSS}</style>
</head><body>
<header>
  <h1>{SITE_TITLE}</h1>
  <p>{SITE_TAGLINE}</p>
  {make_frieze()}
</header>
<nav><a href="{'../' if active=='story' else ''}index.html">Home</a></nav>
<main>
{body}
</main>
<footer>&#9775; {SITE_TITLE} &#9775;</footer>
</body></html>
"""


def slugify(name):
    s = re.sub(r"[^a-zA-Z0-9]+", "-", name).strip("-").lower()
    return s or "story"


def pretty_title(stem):
    stem = re.sub(r"^\d+[\s._-]*", "", stem)  # drop leading numbers like "01-"
    return re.sub(r"[-_]+", " ", stem).strip().title() or stem


def read_docx(path):
    import docx
    d = docx.Document(str(path))
    lines = []
    for p in d.paragraphs:
        text = p.text.strip()
        if not text:
            continue
        style = (p.style.name or "").lower() if p.style else ""
        if style.startswith("heading") or style == "title":
            lines.append("# " + text)
        else:
            lines.append(text)
    return lines


def read_text(path):
    raw = path.read_text(encoding="utf-8-sig", errors="replace")
    return [l.strip() for l in raw.splitlines() if l.strip()]


def parse_story(lines, fallback_title):
    """Returns (title, byline, blocks). blocks = list of ('h2', text) or ('p', text)."""
    title = fallback_title
    byline = ""
    blocks = []
    body_started = False
    for line in lines:
        if line.lower().startswith("title:") and not body_started:
            title = line.split(":", 1)[1].strip()
            continue
        if line.lower().startswith("by:") and not body_started:
            byline = line.split(":", 1)[1].strip()
            continue
        body_started = True
        if line.startswith("#"):
            blocks.append(("h2", line.lstrip("#").strip()))
        else:
            blocks.append(("p", line))
    return title, byline, blocks


def story_html(title, byline, blocks, prev_link, next_link):
    out = [f'<a class="back" href="../index.html">&larr; Back to all stories</a>']
    out.append('<article>')
    out.append(f"<h1>{html.escape(title)}</h1>")
    if byline:
        out.append(f'<div class="byline">{html.escape(byline)}</div>')
    first_para = True
    for kind, text in blocks:
        if kind == "h2":
            out.append(f"<h2>{html.escape(text)}</h2>")
            first_para = True
        else:
            cls = "dropcap" if first_para else ""
            out.append(f'<p class="{cls}">{html.escape(text)}</p>' if cls else f"<p>{html.escape(text)}</p>")
            first_para = False
    out.append('<div class="end">&#10086; &#10086; &#10086;</div>')
    out.append("</article>")
    nav = []
    if prev_link:
        nav.append(f'<a class="card read" href="{prev_link[0]}">&larr; {html.escape(prev_link[1])}</a>')
    if next_link:
        nav.append(f'<a class="card read" href="{next_link[0]}" style="margin-left:auto">{html.escape(next_link[1])} &rarr;</a>')
    if nav:
        out.append(f'<div style="display:flex;gap:12px;margin-top:24px;flex-wrap:wrap">{"".join(nav)}</div>')
    return "\n".join(out)


def build():
    UPLOADS.mkdir(exist_ok=True)
    OUT_STORIES.mkdir(exist_ok=True)
    files = sorted(
        [p for p in UPLOADS.iterdir() if p.suffix.lower() in (".docx", ".txt", ".md")],
        key=lambda p: p.name.lower(),
    )

    stories = []
    for f in files:
        if f.suffix.lower() == ".docx":
            lines = read_docx(f)
        else:
            lines = read_text(f)
        title, byline, blocks = parse_story(lines, pretty_title(f.stem))
        slug = slugify(f.stem)
        stories.append({"title": title, "byline": byline, "blocks": blocks, "slug": slug})

    # Individual story pages
    for i, s in enumerate(stories):
        prev_l = (f"{stories[i-1]['slug']}.html", stories[i-1]["title"]) if i > 0 else None
        next_l = (f"{stories[i+1]['slug']}.html", stories[i+1]["title"]) if i < len(stories) - 1 else None
        body = story_html(s["title"], s["byline"], s["blocks"], prev_l, next_l)
        (OUT_STORIES / f"{s['slug']}.html").write_text(page(s["title"], body, active="story"), encoding="utf-8")

    # Home page
    cards = []
    for i, s in enumerate(stories, 1):
        words = sum(len(t.split()) for k, t in s["blocks"])
        mins = max(1, round(words / 220))
        excerpt = next((t for k, t in s["blocks"] if k == "p"), "")
        excerpt = (excerpt[:150] + "...") if len(excerpt) > 150 else excerpt
        cards.append(
            f'<a class="card" href="stories/{s["slug"]}.html">'
            f'<div class="num">Story {i}</div>'
            f'<h2>{html.escape(s["title"])}</h2>'
            f'<p>{html.escape(excerpt)}</p>'
            f'<span class="read">Read &rarr; ({mins} min)</span></a>'
        )
    if not cards:
        cards_html = '<p class="intro">No stories yet. Add .docx, .txt or .md files to the uploads folder and run build.py.</p>'
    else:
        cards_html = f'<div class="card-grid">{"".join(cards)}</div>'
    home_body = (
        f'<p class="intro">Follow the Workman family as they journey through the land of the pharaohs. '
        f'Choose a story below and read at your own pace.</p>{cards_html}'
    )
    (ROOT / "index.html").write_text(page("Home", home_body), encoding="utf-8")
    print(f"Built {len(stories)} stories -> index.html and stories/")


if __name__ == "__main__":
    build()
