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
import base64
import re
from tabs_extra import gods_tab_html, coloring_tab_html, animals_tab_html, EXTRA_CSS as TABS_CSS, ANIMAL_CSS
from tabs_more import more_tabs_buttons, more_tabs_html, MORE_CSS
from pathlib import Path

ROOT = Path(__file__).resolve().parent
import hashlib as _hashlib
def _asset_version(name):
    """Short content hash so browsers fetch a fresh copy after every change."""
    return _hashlib.sha1((ROOT / name).read_bytes()).hexdigest()[:10]

UPLOADS = ROOT / "uploads"
OUT_STORIES = ROOT / "stories"
SITE_TITLE = "The Workman Family Chronicles"
# Scene image for each book, in reading order
BOOK_SCENES = ["book1-nile-journey.jpg", "book2-tomb.jpg", "book3-medicine.jpg", "book4-coop.jpg", "book5-sycamore.jpg", "book6-bend.jpg", "book7-treasure.jpg", "book8-abydos.jpg"]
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
  background-color:#b8733f;
  background-image:url(__SANDSTONE__);
  background-size:cover; background-position:center; background-attachment:fixed;
  color:#fff6e0; border-bottom:6px solid var(--gold);
  box-shadow:inset 0 -10px 18px rgba(59,24,8,.35);
}
header h1{margin:0; font-size:2.6rem; letter-spacing:.05em; text-transform:uppercase; position:relative; background:linear-gradient(rgba(34,12,4,.74),rgba(34,12,4,.74)), url(__SANDSTONE__) center/cover fixed; -webkit-background-clip:text; background-clip:text; color:transparent; filter:drop-shadow(0 -1px 0 rgba(12,4,1,.95)) drop-shadow(0 1px 0 rgba(255,226,180,.65)) drop-shadow(0 2px 2px rgba(20,7,2,.6))}
header p{margin:8px 0 0; font-style:italic; color:#fbe9c8; text-shadow:0 1px 3px rgba(40,18,6,.85)}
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
article h2{color:var(--terracotta); padding-top:0; margin-top:40px; font-size:calc(1.5rem * var(--text-scale,1)); text-align:center}
article h2::before{content:"\\13002 \\132F9 \\131F3 \\132F9 \\13002"; display:block; font-family:"Noto Sans Egyptian Hieroglyphs","Segoe UI Historic","Aegyptus","Egyptian Text",serif; color:var(--lapis); font-size:1.4rem; letter-spacing:.35em; margin-bottom:8px}
article p{font-size:calc(1.1rem * var(--text-scale,1)); text-indent:1.6em; margin:0 0 1em; text-align:justify}
article p.noindent{text-indent:0}
.dropcap::first-letter{float:left; font-size:3.8rem; line-height:.9; padding:6px 10px 0 0; color:var(--lapis); font-weight:bold}
.back{display:inline-block; margin:0 0 18px; color:var(--deep); font-weight:bold; text-decoration:none}
.end{text-align:center; color:var(--gold); font-size:1.6rem; margin-top:30px}
footer{text-align:center; padding:24px; color:var(--deep); font-size:.9rem; border-top:4px solid var(--gold)}

.scene{position:fixed; inset:0; z-index:-3; background-size:cover; background-position:center; background-repeat:no-repeat}
.scene::after{content:""; position:absolute; inset:0; background:linear-gradient(rgba(246,234,208,.10),rgba(90,46,22,.35))}
.scene.home::after{background:linear-gradient(rgba(255,240,200,.05),rgba(59,36,18,.15))}
.shimmer{position:fixed; left:0; right:0; bottom:0; height:38%; z-index:-2; pointer-events:none;
  background:repeating-linear-gradient(100deg, rgba(255,250,225,0) 0 40px, rgba(255,250,225,.22) 60px, rgba(255,250,225,0) 90px);
  background-size:300px 100%; mix-blend-mode:soft-light; animation:shimmer 14s linear infinite}
@keyframes shimmer{from{background-position:0 0} to{background-position:600px 0}}
.haze{position:fixed; top:-10%; left:-40%; width:180%; height:45%; z-index:-2; pointer-events:none; opacity:.35;
  background:radial-gradient(ellipse at 50% 50%, rgba(255,245,215,.8), rgba(255,245,215,0) 60%); animation:drift 40s ease-in-out infinite alternate}
@keyframes drift{from{transform:translateX(-6%)} to{transform:translateX(8%)}}
@keyframes sway{from{transform:rotate(-3deg)} to{transform:rotate(3deg)}}
.panel{background:rgba(246,234,208,.94); border:3px double var(--gold); border-radius:14px; padding:22px 26px; box-shadow:0 8px 20px rgba(59,36,18,.25)}
.intro{background:rgba(246,234,208,.92); border:3px double var(--gold); border-radius:14px; padding:18px 22px; box-shadow:0 8px 20px rgba(59,36,18,.25)}
.story-top{background:rgba(246,234,208,.0)}

article.paper{position:relative; margin-top:12px}
article.paper{
  background-color:#f3e3bd;
  background-image:
    url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='260' height='260'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.012 0.09' numOctaves='3' seed='7' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.42  0 0 0 0 0.28  0 0 0 0 0.12  0 0 0 0.28 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>"),
    repeating-linear-gradient(92deg, rgba(120,80,40,0.05) 0px, rgba(120,80,40,0.05) 2px, rgba(255,255,255,0) 2px, rgba(255,255,255,0) 11px),
    repeating-linear-gradient(3deg, rgba(160,110,50,0.035) 0px, rgba(160,110,50,0.035) 1px, rgba(255,255,255,0) 1px, rgba(255,255,255,0) 17px),
    radial-gradient(ellipse at 30% 20%, rgba(255,250,230,0.5), rgba(255,250,230,0) 60%);
  box-shadow:inset 0 0 40px rgba(120,70,30,0.18), 0 8px 20px rgba(59,36,18,0.25);
}

.back{margin-bottom:44px !important}
.gl{position:absolute; display:flex; align-items:center; justify-content:space-between; overflow:hidden; pointer-events:none; box-sizing:border-box; color:#e2b84a; font-family:\"Noto Sans Egyptian Hieroglyphs\",\"Segoe UI Historic\",\"Aegyptus\",\"Egyptian Text\",serif; background:repeating-radial-gradient(circle at 30% 40%, rgba(255,255,255,.035) 0 1px, transparent 1px 4px), repeating-radial-gradient(circle at 70% 60%, rgba(0,0,0,.25) 0 1px, transparent 1px 5px), linear-gradient(180deg,#2f2823,#17130f); border:2px solid #b8891f; box-shadow:inset 0 0 6px rgba(0,0,0,.7), 0 2px 6px rgba(40,25,10,.35)}
.gl span{display:block; line-height:1; font-size:14px; text-shadow:0 0 2px rgba(255,214,110,.55), 0 1px 0 rgba(0,0,0,.6)}
.gl-top,.gl-bottom{left:-6px; right:-6px; height:24px; padding:0 12px; flex-direction:row}
.gl-top{top:-30px} .gl-bottom{bottom:-30px}
.gl-left,.gl-right{top:-6px; bottom:-6px; width:24px; padding:12px 0; flex-direction:column}
.gl-left{left:-28px} .gl-right{right:-28px}
@media (max-width:600px){ .gl-left{left:-12px} .gl-right{right:-12px} .gl-top,.gl-bottom{left:0; right:0} .gl-top,.gl-bottom{height:20px} }


html, body{cursor:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'><path d='M5 3 L5 25 L11 19.5 L16 29 L20 27 L15 18 L23 18 Z' fill='%23c99a2e' stroke='%233b2412' stroke-width='1.6' stroke-linejoin='round'/><circle cx='5' cy='3' r='2' fill='%231f4e8c'/></svg>") 4 3, auto}
a, button, .card, [role=button]{cursor:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'><ellipse cx='16' cy='8' rx='5.5' ry='6.5' fill='none' stroke='%23c99a2e' stroke-width='3.2'/><path d='M16 14.5 V29 M9 21 H23' stroke='%23c99a2e' stroke-width='3.2' stroke-linecap='round' fill='none'/><ellipse cx='16' cy='8' rx='5.5' ry='6.5' fill='none' stroke='%231f4e8c' stroke-width='1.2'/><path d='M16 14.5 V29 M9 21 H23' stroke='%231f4e8c' stroke-width='1.2' stroke-linecap='round' fill='none'/></svg>") 16 16, pointer}
body.home, body.home *{cursor:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'><path d='M28 28 L17 17' stroke='%238a5a2b' stroke-width='2.4' stroke-linecap='round'/><path d='M28 28 L24 26.5 M28 28 L26.5 24' stroke='%231f4e8c' stroke-width='1.6' stroke-linecap='round'/><path d='M2 2 L17 5.5 L11.5 11.5 L5.5 17 Z' fill='%23a39c8a' stroke='%233b2412' stroke-width='1.4' stroke-linejoin='round'/><path d='M5 5 L13 7.5 M5.5 9 L11 10.5' stroke='%23d8d1bd' stroke-width='1' fill='none'/><path d='M4 4 L9 12' stroke='%23ffffff' stroke-width='0.8' opacity='.6'/></svg>") 2 2, auto}
body.home a, body.home button, body.home .card{cursor:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'><path d='M28 28 L17 17' stroke='%238a5a2b' stroke-width='2.4' stroke-linecap='round'/><path d='M28 28 L24 26.5 M28 28 L26.5 24' stroke='%231f4e8c' stroke-width='1.6' stroke-linecap='round'/><path d='M2 2 L17 5.5 L11.5 11.5 L5.5 17 Z' fill='%23a39c8a' stroke='%233b2412' stroke-width='1.4' stroke-linejoin='round'/><path d='M5 5 L13 7.5 M5.5 9 L11 10.5' stroke='%23d8d1bd' stroke-width='1' fill='none'/><path d='M4 4 L9 12' stroke='%23ffffff' stroke-width='0.8' opacity='.6'/></svg>") 2 2, pointer}
.bm-btn{position:fixed; right:18px; bottom:18px; z-index:50; font-family:Georgia,serif; font-size:.95rem; color:var(--sand-light); background:linear-gradient(180deg,var(--terracotta),var(--deep)); border:2px solid var(--gold); border-radius:999px; padding:10px 18px; box-shadow:0 6px 14px rgba(59,36,18,.35)}
.bm-btn:hover{filter:brightness(1.1)}
.bm-resume{display:inline-block; margin:0 0 18px 14px; font-family:Georgia,serif; color:var(--deep); background:var(--sand-light); border:2px solid var(--gold); border-radius:999px; padding:8px 16px}
.bm-toast{position:fixed; left:50%; bottom:76px; transform:translateX(-50%); z-index:60; background:var(--deep); color:var(--sand-light); padding:10px 18px; border-radius:10px; border:2px solid var(--gold); transition:opacity .5s}
.bm-toast.bm-hide{opacity:0}
@media (max-width:600px){ .bm-btn{right:10px; bottom:10px; font-size:.85rem} }
@media (max-width:600px){ .game-card{padding:10px 12px; max-width:100%} .game-card h3{font-size:1.1rem; margin-bottom:4px} .game-card p{font-size:.9rem; margin-bottom:8px; line-height:1.35} .game-card button{padding:8px 18px; font-size:1rem} }


.rd-panel{position:fixed; left:14px; bottom:14px; z-index:55; display:flex; flex-wrap:wrap; align-items:center; gap:8px; background:var(--sand-light); border:2px solid var(--gold); border-radius:14px; padding:8px 12px; box-shadow:0 6px 14px rgba(59,36,18,.3); font-family:Georgia,serif; color:var(--deep); max-width:calc(100vw - 150px)}
.rd-panel .rd-title{font-weight:bold; letter-spacing:.08em; text-transform:uppercase; font-size:.75rem}
.rd-panel button{font-family:Georgia,serif; font-weight:bold; background:var(--terracotta); color:var(--sand-light); border:none; border-radius:8px; padding:4px 10px; font-size:1rem}
.rd-panel .rd-size{min-width:44px; text-align:center; font-size:.9rem}
.rd-panel .rd-label{font-size:.85rem; display:flex; align-items:center; gap:6px}
.rd-panel select{font-family:Georgia,serif; padding:3px 6px; border-radius:6px; border:1px solid var(--gold); background:#fff8e6; color:var(--ink)}
html[data-theme=contrast] article.paper{background:#ffffff !important; background-image:none !important; color:#000 !important; box-shadow:0 0 0 3px #000 inset, 0 8px 20px rgba(0,0,0,.2)}
html[data-theme=contrast] article p, html[data-theme=contrast] article h1, html[data-theme=contrast] article h2, html[data-theme=contrast] article .byline{color:#000 !important; text-shadow:none}
html[data-theme=contrast] article p{font-weight:500}
html[data-theme=contrast] article h2{color:#5a0000 !important}
html[data-theme=contrast] .gl{background:#ffffff !important; color:#000 !important; border-color:#000 !important}
html[data-theme=sepia] article.paper{background:#efdcaa !important; background-image:none !important; color:#3b2412 !important}
html[data-theme=sepia] article p{color:#3b2412 !important}
html[data-theme=sepia] .gl{background:#efdcaa !important}
html[data-theme=dark] article.paper{background:#2a1d12 !important; background-image:none !important; color:#f3e6c8 !important; box-shadow:0 8px 24px rgba(0,0,0,.5)}
html[data-theme=dark] article p{color:#f3e6c8 !important}
html[data-theme=dark] article h1{color:#f3e6c8 !important}
html[data-theme=dark] article h2{color:#e9b860 !important}
html[data-theme=dark] article .byline{color:#c9b38a !important}
html[data-theme=dark] .gl{background:#2a1d12 !important; color:#e9b860 !important; border-color:#c99a2e !important}
html[data-theme=dark] .back{color:#e9b860 !important}
@media (max-width:600px){ .rd-panel{left:8px; bottom:auto; top:auto; bottom:70px; max-width:calc(100vw - 16px)} }


.rd-panel{transition:transform .35s ease}
.rd-panel.rd-closed{transform:translateX(calc(-100% - 40px))}
.rd-tab{position:fixed; left:0; bottom:14px; z-index:56; font-family:Georgia,serif; font-weight:bold; font-size:1rem; color:var(--sand-light); background:linear-gradient(180deg,var(--lapis),#15365f); border:2px solid var(--gold); border-left:none; border-radius:0 12px 12px 0; padding:8px 12px; box-shadow:0 4px 10px rgba(59,36,18,.3)}
.rd-tab:hover{filter:brightness(1.12)}
@media (prefers-reduced-motion: reduce){ .rd-panel{transition:none} }

@media (prefers-reduced-motion: reduce){ .shimmer,.haze{animation:none} }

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


NARR_CSS = ".narr{margin:0 0 18px} .narr-box{background:var(--sand-light); border:2px solid var(--gold); border-radius:12px; padding:12px 16px; text-align:center; max-width:560px; margin:0 auto 18px} .narr-title{font-weight:bold; color:var(--deep); margin-bottom:8px} .narr-box audio{width:100%; max-width:520px} .narr-dl{display:inline-block; margin-top:8px; color:var(--terracotta); font-weight:bold} .narr-msg{color:#8a2a1a; font-style:italic; margin:8px 0 0} .narr-opt{display:flex; flex-wrap:wrap; justify-content:center; gap:14px; align-items:center; margin-top:14px} .narr-opt label{font-family:Georgia,serif; color:var(--deep); font-weight:bold}"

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



STORY_PAD_CSS = "main{padding-bottom:75vh}"
CRICKET_CSS = """
.cricket-wrap{position:fixed; left:0; top:0; width:70px; height:70px; z-index:-1; pointer-events:none;
  animation: crick-x 26s ease-in-out infinite alternate, crick-y 17s ease-in-out infinite alternate}
.cricket-wrap svg{width:70px; height:70px; animation: crick-hop .5s ease-in-out infinite alternate}
@keyframes crick-x{from{transform:translateX(4vw)} 50%{transform:translateX(88vw)} to{transform:translateX(12vw)}}
@keyframes crick-y{from{top:14vh} 33%{top:72vh} 66%{top:30vh} to{top:82vh}}
@keyframes crick-hop{from{transform:translateY(0) rotate(-4deg)} to{transform:translateY(-6px) rotate(4deg)}}
@media (prefers-reduced-motion: reduce){ .cricket-wrap,.cricket-wrap svg{animation:none} }
"""
CRICKET_HTML = """<div class="cricket-wrap" aria-hidden="true"><svg viewBox="0 0 80 80">
  <g stroke="#3b2412" stroke-width="2" fill="none" stroke-linecap="round">
    <path d="M38 22 Q28 4 14 6"/><path d="M42 22 Q52 4 66 6"/>
    <path d="M34 40 L18 54 M34 46 L20 66"/><path d="M46 40 L62 54 M46 46 L60 66"/>
  </g>
  <ellipse cx="40" cy="44" rx="13" ry="18" fill="#6b4a2b" stroke="#3b2412" stroke-width="2"/>
  <ellipse cx="40" cy="34" rx="7" ry="6" fill="#8a5a2b" stroke="#3b2412" stroke-width="1.5"/>
  <circle cx="37" cy="33" r="1.8" fill="#1f4e8c"/><circle cx="43" cy="33" r="1.8" fill="#1f4e8c"/>
  <path d="M30 40 Q40 36 50 40 L44 62 L36 62 Z" fill="#8a5a2b" opacity=".6"/>
</svg></div>"""

HOME_TABS_TEMPLATE = """<div class="tabs" role="tablist">
  <button class="tab-btn" type="button" role="tab" data-tab="stories">Stories</button>
  <button class="tab-btn" type="button" role="tab" data-tab="names">Hieroglyph Names</button>
  <button class="tab-btn" type="button" role="tab" data-tab="egypt">Egypt &amp; the Nile</button>
  <button class="tab-btn" type="button" role="tab" data-tab="gods">Egyptian Gods</button>
  <button class="tab-btn" type="button" role="tab" data-tab="game">Harvest Game</button>
  <button class="tab-btn" type="button" role="tab" data-tab="learn">Learn &amp; Play</button>
  <button class="tab-btn" type="button" role="tab" data-tab="coloring">Coloring Page</button>
  <button class="tab-btn" type="button" role="tab" data-tab="animals">Guess the Animal</button>
  {MORE_TAB_BUTTONS}
  <button class="tab-btn" type="button" role="tab" data-tab="options">Options</button>
</div>"""
HOME_TABS = HOME_TABS_TEMPLATE.replace("{MORE_TAB_BUTTONS}", more_tabs_buttons())

HOME_NAMES = """<section class="tab-panel" id="tab-names" hidden>
  <div class="intro">
    <h2 class="tab-h">Write Your Name in Hieroglyphs</h2>
    <p>Ancient Egyptians wrote with pictures called hieroglyphs. Most signs stood for a sound, a bit like a letter.
    Type a name below to see it written in signs. Letters without their own sign use the closest one, so the spelling is a fun approximation.</p>
    <input id="name-input" class="name-input" type="text" maxlength="30" placeholder="Type your name" aria-label="Your name">
  </div>
  <div id="name-output" class="name-output"></div>
  <p id="name-note" class="name-note"></p>
  <div class="intro alpha-box">
    <h2 class="tab-h">The Hieroglyphic Alphabet</h2>
    <p>These are the single-sound signs. Each one is shown with the letter it stands for.</p>
    <div id="alphabet-grid" class="alphabet-grid"></div>
  </div>
</section>"""

HOME_EGYPT = """<section class="tab-panel" id="tab-egypt" hidden>
  <div class="intro">
    <h2 class="tab-h">Egypt and the Gift of the Nile</h2>
    <p>Egypt is a land of desert, and almost all of its life grows beside one great river. Here is why the Nile mattered so much to the families in our stories.</p>
  </div>
  <div class="info-grid">
    <div class="panel info-card">
      <h3>A Gift Every Year</h3>
      <p>Each year the Nile rose and spread across the valley, leaving a layer of dark, rich soil. The ancient Egyptians called their homeland <em>Kemet</em>, the Black Land, after this soil. The surrounding desert they called <em>Deshret</em>, the Red Land.</p>
    </div>
    <div class="panel info-card">
      <h3>Three Seasons</h3>
      <p>Egyptians divided the year by the river. <em>Akhet</em> was the flood season, when fields were underwater. <em>Peret</em> was the growing season, when crops sprouted. <em>Shemu</em> was the harvest, when the water had drained away.</p>
    </div>
    <div class="panel info-card">
      <h3>Hapi and Sobek</h3>
      <p>People honored the gods of the river. <em>Hapi</em> was the god of the yearly flood, who brought abundance. <em>Sobek</em>, the crocodile god, was linked with the water's dangers and its power. Offerings to both appear in Book One.</p>
    </div>
    <div class="panel info-card">
      <h3>A River of Roads</h3>
      <p>The Nile was Egypt's main highway. Boats carried grain, stone for temples and pyramids, copper, and people from town to town. Sailors on the river could travel far more easily than over the desert.</p>
    </div>
    <div class="panel info-card">
      <h3>Papyrus and Reeds</h3>
      <p>Tall papyrus grew in the marshes. Its stalks were used for boats, baskets, sandals, and paper, and the reeds gave shelter to birds and fish. The reed beds appear in several of our stories.</p>
    </div>
  </div>
</section>"""

HOME_OPTIONS = """<section class="tab-panel" id="tab-options" hidden>
  <div class="intro">
    <h2 class="tab-h">Reading Options</h2>
    <p>These settings apply to every story and are remembered on this device.</p>
    <div class="rd-panel rd-inline" role="group" aria-label="Reading options">
      <span class="rd-title">Text size</span>
      <button type="button" id="rd-smaller" aria-label="Smaller text">A&minus;</button>
      <span id="rd-size-label" class="rd-size"></span>
      <button type="button" id="rd-larger" aria-label="Larger text">A+</button>
      <label class="rd-label">Colors
        <select id="rd-theme" aria-label="Color theme">
          <option value="classic">Classic</option>
          <option value="contrast">High contrast</option>
          <option value="sepia">Sepia</option>
          <option value="dark">Night</option>
        </select>
      </label>
    </div>
  </div>
    <div class="narr-opt" role="radiogroup" aria-label="Narrator">
      <span class="rd-title">Narrator</span>
      <label><input type="radio" name="narrator" value="female"> Female</label>
      <label><input type="radio" name="narrator" value="male"> Male</label>
      <label><input type="radio" name="narrator" value="none"> No narration</label>
    </div>
  </div>
</section>"""

HOME_GAME = """<section class="tab-panel" id="tab-game" hidden>
  <div class="intro">
    <h2 class="tab-h">Harvest Race</h2>
    <p>Gather every bundle of barley before the alligator reaches you. Use the arrow keys or WASD, press and drag on the field, or use the arrows below. Gather 5 bundles within 3 seconds to get a 4-second speed boost!</p>
    <div class="game-tools">
      <button id="game-full" type="button">Full screen</button>
      <button id="game-board-open" type="button">Best times</button>
    </div>
    <div id="game-wrap" class="game-wrap">
      <canvas id="game-canvas" width="640" height="400" aria-label="Harvest Race game field"></canvas>
      <button id="game-full-exit" class="fs-exit" type="button" hidden>Exit full screen</button>
      <div class="dpad" aria-label="Move the farmer">
        <button type="button" data-dir="u" aria-label="Move up">&#9650;</button>
        <div class="dpad-row">
          <button type="button" data-dir="l" aria-label="Move left">&#9664;</button>
          <button type="button" data-dir="d" aria-label="Move down">&#9660;</button>
          <button type="button" data-dir="r" aria-label="Move right">&#9654;</button>
        </div>
      </div>
      <div id="game-overlay" class="game-overlay">
        <div class="game-card">
          <h3 id="go-title"></h3>
          <p id="go-text"></p>
          <div id="go-name-box" hidden>
            <label for="go-name">Your name on the best times list</label>
            <input id="go-name" type="text" maxlength="16" autocomplete="off">
          </div>
          <div id="go-board" hidden>
            <ol id="board-list" class="board-list"></ol>
            <p id="board-empty" class="go-msg" hidden>No times yet. Be the first to finish!</p>
          </div>
          <p id="go-msg" class="go-msg" role="status"></p>
          <div class="go-actions">
            <button id="go-btn" type="button">Start harvest</button>
            <button id="go-save" type="button" hidden>Save my time</button>
            <button id="go-board-btn" type="button" class="ghost" hidden>Best times</button>
          </div>
        </div>
      </div>
    </div>
    <p id="game-hud" class="game-hud"></p>
  </div>
</section>"""

GAME_EXTRA_CSS = """
.home-banner{width:100%; aspect-ratio:32/10; max-height:380px; min-height:150px; overflow:hidden; background:#5a2e16 url("images/banner-poster.jpg") center/cover no-repeat; border-bottom:3px solid var(--gold)}
.home-banner video{pointer-events:none; display:block; width:100%; height:100%; object-fit:cover; object-position:center center}
@media (prefers-reduced-motion: reduce){ .home-banner video{display:none} }
.game-overlay .game-card{width:min(440px, 100%); box-sizing:border-box; flex-shrink:1; margin:auto}
@media (max-width:600px){ .game-overlay{padding:4px} .game-overlay .game-card{padding:8px 10px} .game-overlay .game-card h3{font-size:1.05rem; margin-bottom:2px} .game-overlay .game-card p{font-size:.8rem; line-height:1.3; margin-bottom:6px} .game-overlay .go-actions{margin-top:4px} .game-overlay .go-actions button{padding:6px 14px; font-size:.95rem} }
.game-tools{display:flex; justify-content:center; gap:10px; flex-wrap:wrap; margin:10px 0 0}
.game-tools button, .go-actions button{font-family:Georgia,serif; font-weight:bold; font-size:1rem; color:var(--sand-light); background:linear-gradient(180deg,var(--terracotta),var(--deep)); border:2px solid var(--gold); border-radius:999px; padding:8px 18px; cursor:pointer}
.game-tools button[hidden], .go-actions button[hidden]{display:none}
.game-card button.ghost{background:transparent; color:var(--deep); border:2px solid var(--terracotta)}
.go-actions{display:flex; gap:8px; justify-content:center; flex-wrap:wrap; margin-top:10px}
.game-card label{display:block; font-weight:bold; color:var(--deep); margin-bottom:4px}
.game-card input{width:100%; box-sizing:border-box; padding:8px 10px; font:inherit; border:2px solid var(--gold); border-radius:8px; background:#fffaf0; color:var(--ink)}
.game-card #go-name-box{margin-bottom:6px}
.go-msg{color:#8a2a12; font-size:.9rem; min-height:1.2em; margin:6px 0 0 !important}
.board-list{list-style:none; padding:0; margin:0 0 6px; text-align:left; max-height:220px; overflow-y:auto}
.board-list li{display:flex; align-items:center; gap:8px; padding:6px 4px; border-bottom:1px dashed var(--gold)}
.board-list li.new{background:rgba(201,154,46,.28); border-radius:6px}
.board-list .rk{width:26px; font-weight:bold; color:var(--lapis)}
.board-list input{flex:1; min-width:0; padding:4px 8px}
.board-list .tm{font-variant-numeric:tabular-nums; color:var(--deep); font-weight:bold; white-space:nowrap}
.game-wrap .fs-exit{position:absolute; top:10px; right:10px; z-index:5; font-family:Georgia,serif; font-weight:bold; font-size:.95rem; color:var(--sand-light); background:linear-gradient(180deg,var(--terracotta),var(--deep)); border:2px solid var(--gold); border-radius:999px; padding:6px 14px; cursor:pointer}
.game-wrap .fs-exit[hidden]{display:none}
.game-wrap .dpad{margin:0; padding:10px 0 12px; background:#2d5a2d}
.game-wrap:fullscreen, .game-wrap:-webkit-full-screen{max-width:none; width:100vw; height:100vh; margin:0; border:none; border-radius:0; display:flex; flex-direction:column; align-items:center; justify-content:center; background:#2d5a2d; box-shadow:none}
.game-wrap:fullscreen #game-canvas, .game-wrap:-webkit-full-screen #game-canvas{width:min(100vw, calc((100vh - 130px) * 1.6)); height:auto; border-radius:10px}
.game-wrap:fullscreen .dpad, .game-wrap:-webkit-full-screen .dpad{padding:6px 0 4px}
.game-wrap:fullscreen .dpad button, .game-wrap:-webkit-full-screen .dpad button{width:56px; height:46px}
"""

HOME_LEARN = """<section class="tab-panel" id="tab-learn" hidden>
  <div class="intro">
    <h2 class="tab-h">Learn &amp; Play</h2>
    <p>Practice writing letters and numbers, or practice adding and taking away with barley bundles.</p>
    <div class="sub-tabs">
      <button class="sub-btn active" type="button" data-sub="trace">Trace Letters &amp; Numbers</button>
      <button class="sub-btn" type="button" data-sub="math">Barley Math</button>
    </div>
  </div>
  <div id="sub-trace" class="sub-panel">
    <div class="intro">
      <p class="trace-target">Trace: <strong id="trace-char">A</strong> <span id="trace-count" class="trace-count"></span></p>
      <div class="trace-wrap">
        <canvas id="trace-canvas" width="600" height="400" aria-label="Tracing area"></canvas>
      </div>
      <div class="trace-controls">
        <button type="button" id="trace-prev">&larr; Back</button>
        <button type="button" id="trace-hint">Show me</button>
        <button type="button" id="trace-clear">Clear</button>
        <button type="button" id="trace-next">Next &rarr;</button>
      </div>
      <p id="trace-msg" class="trace-msg">Follow the dashed line with your finger or mouse.</p>
    </div>
  </div>
  <div id="sub-math" class="sub-panel" hidden>
    <div class="intro">
      <p class="math-level">Numbers up to
        <select id="math-max" aria-label="Largest number">
          <option value="5">5</option>
          <option value="10" selected>10</option>
          <option value="20">20</option>
        </select>
      </p>
      <p id="math-count" class="math-count"></p>
      <div id="math-scene" class="math-scene"></div>
      <p id="math-question" class="math-question"></p>
      <div id="math-choices" class="math-choices"></div>
      <p id="math-msg" class="trace-msg"></p>
      <button type="button" id="math-new" class="math-new" hidden>Play again</button>
    </div>
  </div>
</section>"""

BOOK_CSS = """
.book-grid{display:grid; grid-template-columns:repeat(auto-fill,minmax(230px,1fr)); gap:40px 28px; margin-top:24px; padding:8px 0 20px}
.book-item{text-align:center}
.book{position:relative; display:block; aspect-ratio:2/3; max-width:250px; margin:0 auto; perspective:1400px; text-decoration:none; color:var(--ink); border-radius:6px; outline:none}
.book:focus-visible{box-shadow:0 0 0 3px var(--gold)}
.book .pages{position:absolute; inset:4px 6px 4px 4px; border-radius:4px; box-sizing:border-box; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; padding:16px 14px; background:linear-gradient(90deg,#e9d6a8,#fbf3da 35%,#fbf3da 70%,#e9d6a8); box-shadow:inset 0 0 18px rgba(90,46,22,.22), 0 8px 16px rgba(90,46,22,.3); border:1px solid #c9a46a}
.book .pages .tp-num{color:var(--lapis); letter-spacing:.2em; text-transform:uppercase; font-size:.72rem}
.book .pages h3{margin:10px 0 6px; font-family:\"Cinzel Decorative\",\"Cinzel\",Georgia,serif; font-weight:700; color:#5a2e16; font-size:1.05rem; line-height:1.25; letter-spacing:.02em}
.book .pages .tp-line{width:55%; height:2px; background:var(--gold); margin:6px 0}
.book .pages .tp-sub{margin:0 0 6px; font-size:.8rem; color:var(--terracotta); font-style:italic; line-height:1.3}
.book .pages .tp-by{margin:4px 0 0; font-size:.75rem; color:#6b4a2b; letter-spacing:.08em}
.book .cover{position:absolute; inset:0; overflow:hidden; border-radius:4px 8px 8px 4px; border:2px solid var(--gold); box-shadow:0 10px 18px rgba(90,46,22,.35); transform-origin:left center; transform-style:preserve-3d; backface-visibility:hidden; transition:transform .9s cubic-bezier(.45,.05,.25,1); background:var(--sand)}
.book .cover::before{content:""; position:absolute; left:0; top:0; bottom:0; width:10px; background:linear-gradient(90deg,#4a2212,#8a4b26); z-index:2}
.book .cover img{display:block; width:100%; height:100%; object-fit:cover}
.book .cover .band{position:absolute; left:14px; right:8px; top:0; padding:22px 10px 16px; text-align:center; background:linear-gradient(180deg,rgba(40,15,5,.62),rgba(40,15,5,.22) 70%,rgba(40,15,5,0)); border:none; z-index:1}
.book .cover .band span{display:block; font-family:\"Cinzel\",Georgia,serif; font-weight:600; font-size:.7rem; letter-spacing:.22em; text-transform:uppercase; color:#f3d78a; text-shadow:0 1px 0 #2a0f04, 0 0 6px rgba(20,8,2,.8)}
.book .cover .band h2{margin:4px 0 0; font-family:\"Cinzel Decorative\",\"Cinzel\",Georgia,serif; font-weight:700; font-size:1.02rem; line-height:1.22; letter-spacing:.02em; color:#e9b84e; background:linear-gradient(180deg,#fff1b8 0%,#f0c35a 45%,#b9801f 100%); -webkit-background-clip:text; background-clip:text; -webkit-text-fill-color:transparent; filter:drop-shadow(0 1px 0 #2a0f04) drop-shadow(0 0 3px rgba(20,8,2,.85))}
.book:hover .cover, .book:focus-visible .cover, .book.is-open .cover{transform:rotateY(-160deg)}
.book-cap{margin:14px auto 0; max-width:250px; font-size:.92rem; color:#6b4a2b; line-height:1.45}
.book-read{display:inline-block; margin-top:8px; color:var(--turquoise); font-weight:bold; text-decoration:none}
@media (prefers-reduced-motion: reduce){ .book .cover{transition:none} }
/* 3D books with visible page edges; the first covers peek open on load */
.book-grid{perspective:1600px}
.book{transform-style:preserve-3d; transform:rotateY(-14deg) rotateX(3deg); transition:transform .6s ease, box-shadow .6s ease}
.book:hover, .book:focus-visible, .book.is-open{transform:rotateY(-4deg) rotateX(1deg)}
.book .pages{inset:6px 0 6px 6px; box-shadow:2px 2px 0 #f7eed6, 3px 3px 0 #d8bd8b, 4px 4px 0 #f7eed6, 5px 5px 0 #d1ae74, 6px 6px 0 #f5e8c8, 7px 7px 0 #c9a06a, 8px 9px 0 #ead9b0, 12px 16px 22px rgba(60,30,12,.45)}
.book .cover{box-shadow:-4px 0 0 #3d1c0c, 10px 12px 20px rgba(60,30,12,.45)}
.book .cover::after{content:""; position:absolute; right:0; top:0; bottom:0; width:10px; background:linear-gradient(90deg,rgba(0,0,0,0),rgba(255,236,190,.35) 60%,rgba(0,0,0,.18)); z-index:2; pointer-events:none}
.book .cover .band{left:16px}
@keyframes bookPeek{0%,100%{transform:rotateY(0deg)} 22%,50%{transform:rotateY(-38deg)} 70%{transform:rotateY(-12deg)}}
.book-item:nth-child(1) .cover{animation:bookPeek 3.2s ease-in-out .5s 1}
.book-item:nth-child(2) .cover{animation:bookPeek 3.2s ease-in-out .9s 1}
.book-item:nth-child(3) .cover{animation:bookPeek 3.2s ease-in-out 1.3s 1}
.book-item:nth-child(4) .cover{animation:bookPeek 3.2s ease-in-out 1.7s 1}
.book-item:nth-child(5) .cover{animation:bookPeek 3.2s ease-in-out 2.1s 1}
.book-item:nth-child(6) .cover{animation:bookPeek 3.2s ease-in-out 2.5s 1}
@media (prefers-reduced-motion: reduce){ .book, .book .cover{animation:none !important; transition:none !important} .book{transform:none} }
"""

BANNER_HTML = """<div class="home-banner" aria-hidden="true">
  <video autoplay muted loop playsinline disablepictureinpicture disableremoteplayback controlslist="nodownload noremoteplayback nofullscreen" tabindex="-1" preload="auto" poster="images/banner-poster.jpg">
    <source src="images/banner-loop.mp4" type="video/mp4">
  </video>
</div>"""

SHELF_CSS = """
.shelves{max-width:980px; margin:14px auto 0; padding:0 4px}
.shelf-row{position:relative; aspect-ratio:2/1; background:url(images/shelf-row.jpg) center/100% 100% no-repeat; display:flex; align-items:flex-end; justify-content:center; gap:clamp(8px,2.2vw,22px); padding:0 9% 17.5% 9%; box-sizing:border-box}
.shelf-base{height:74px; background:linear-gradient(rgba(20,10,4,.35),rgba(20,10,4,.5)), url(__SANDSTONE__) center/cover; border-top:3px solid #3b1d0b; border-bottom:3px solid #3b1d0b; box-shadow:0 10px 18px rgba(40,18,6,.45)}
.spine{position:relative; flex:0 1 128px; max-width:128px; min-width:62px; height:80%; border:none; border-radius:4px 4px 2px 2px; background:linear-gradient(90deg, rgba(0,0,0,.45), rgba(255,240,200,.12) 22%, rgba(0,0,0,0) 50%, rgba(0,0,0,.35)), var(--spine); box-shadow:inset 0 0 0 2px #b8891f, inset 0 0 0 3px rgba(0,0,0,.4), 0 6px 10px rgba(0,0,0,.45); cursor:pointer; padding:14px 6px; display:flex; flex-direction:column; align-items:center; justify-content:space-between; color:#f3d78a; transition:transform .35s ease, box-shadow .35s ease}
.spine:hover, .spine:focus-visible{transform:translateY(-8px); box-shadow:inset 0 0 0 2px #e2b24a, 0 14px 18px rgba(0,0,0,.5); outline:none}
.spine::before, .spine::after{content:""; position:absolute; left:0; right:0; height:10px; background:linear-gradient(#e7c26a,#8a5a14); opacity:.9}
.spine::before{top:12px} .spine::after{bottom:12px}
.spine-num{margin-top:26px; font-family:"Cinzel",Georgia,serif; font-weight:600; font-size:.62rem; letter-spacing:.2em; text-transform:uppercase; color:#f3d78a; text-shadow:0 1px 0 #2a0f04}
.spine-title{margin:auto 0; max-height:70%; writing-mode:vertical-rl; transform:rotate(180deg); font-family:"Cinzel Decorative","Cinzel",Georgia,serif; font-weight:700; font-size:.92rem; line-height:1.15; letter-spacing:.05em; text-align:center; color:#f6d67a; text-shadow:0 1px 0 #2a0f04, 0 0 4px rgba(20,8,2,.8)}
@media (max-width:640px){ .shelf-row{aspect-ratio:auto; min-height:300px; background-size:cover; background-position:center bottom; padding:0 4% 16px} .spine{height:250px; flex:0 1 84px; min-width:56px} .spine-title{font-size:.78rem} }
.bk-stage{position:fixed; inset:0; z-index:200; display:none; align-items:center; justify-content:center; overflow:hidden}
.bk-stage.open{display:flex}
.bk-backdrop{position:absolute; inset:0; background:radial-gradient(ellipse at center, rgba(60,28,10,.9), rgba(12,6,2,.97))}
.bk-close{position:absolute; top:14px; left:16px; z-index:4; font-family:"Cinzel Decorative","Cinzel",Georgia,serif; font-weight:700; font-size:.8rem; letter-spacing:.07em; text-transform:uppercase; color:#e2b24a; background:linear-gradient(rgba(14,8,4,.84),rgba(14,8,4,.84)), url(__SANDSTONE__) center/cover fixed; border:2px solid #8a6419; border-radius:10px; padding:8px 14px; cursor:pointer; text-shadow:0 1px 0 rgba(255,226,170,.22), 0 -1px 0 rgba(0,0,0,.9)}
.bk-book{position:absolute; width:min(330px,74vw); aspect-ratio:2/3; perspective:1400px; transform:translateY(110vh) rotate(-8deg) scale(.7); opacity:0; transition:transform .9s cubic-bezier(.2,.8,.2,1), opacity .5s ease; z-index:2}
.bk-stage.pulled .bk-book{transform:none; opacity:1}
.bk-stage.opened .bk-book{opacity:0; transform:translateX(-30vw) scale(.9); transition:transform .8s ease .55s, opacity .6s ease .55s}
.bk-cover{position:absolute; inset:0; transform-origin:left center; transform-style:preserve-3d; transition:transform 1s cubic-bezier(.45,.05,.25,1); cursor:pointer; border-radius:4px 8px 8px 4px; box-shadow:-6px 0 0 #3d1c0c, 12px 14px 28px rgba(0,0,0,.6); overflow:hidden; backface-visibility:hidden; outline:none}
.bk-cover::before{content:""; position:absolute; left:0; top:0; bottom:0; width:10px; background:linear-gradient(90deg,#4a2212,#8a4b26); z-index:2}
.bk-cover img{display:block; width:100%; height:100%; object-fit:cover}
.bk-band{position:absolute; left:16px; right:10px; top:0; padding:22px 10px 16px; text-align:center; background:linear-gradient(180deg,rgba(40,15,5,.62),rgba(40,15,5,.22) 70%,rgba(40,15,5,0))}
.bk-num{display:block; font-family:"Cinzel",Georgia,serif; font-weight:600; font-size:.7rem; letter-spacing:.22em; text-transform:uppercase; color:#f3d78a; text-shadow:0 1px 0 #2a0f04}
.bk-title{margin:4px 0 0; font-family:"Cinzel Decorative","Cinzel",Georgia,serif; font-weight:700; font-size:1.25rem; line-height:1.22; letter-spacing:.02em; color:#e9b84e; background:linear-gradient(180deg,#fff1b8 0%,#f0c35a 45%,#b9801f 100%); -webkit-background-clip:text; background-clip:text; -webkit-text-fill-color:transparent; filter:drop-shadow(0 1px 0 #2a0f04) drop-shadow(0 0 3px rgba(20,8,2,.85))}
.bk-stage.opened .bk-cover{transform:rotateY(-165deg)}
.bk-reader{position:absolute; inset:0; overflow:auto; padding:70px 16px 28px; box-sizing:border-box; opacity:0; transform:translateY(30px); transition:opacity .7s ease .7s, transform .7s ease .7s; pointer-events:none; z-index:3}
.bk-stage.opened .bk-reader{opacity:1; transform:none; pointer-events:auto}
.bk-reader .paper{max-width:820px; margin:0 auto}
"""

HOME_CSS = NARR_CSS + BOOK_CSS + GAME_EXTRA_CSS + TABS_CSS + ANIMAL_CSS + MORE_CSS + SHELF_CSS + """
.tabs{display:flex; flex-wrap:wrap; justify-content:center; gap:10px; margin:6px auto 22px; max-width:900px}
.stone-intro{background:linear-gradient(rgba(14,8,4,.84),rgba(14,8,4,.84)), url(__SANDSTONE__) center/cover fixed; border:2px solid #8a6419; border-radius:10px; padding:16px 22px; box-shadow:inset 0 2px 3px rgba(0,0,0,.7), inset 0 -1px 0 rgba(255,214,160,.15), 0 4px 10px rgba(30,12,4,.35); font-family:\"Marcellus\",\"Cinzel\",Georgia,serif; font-weight:400; font-size:1.12rem; line-height:1.7; letter-spacing:.03em; text-transform:lowercase; color:#e2b24a; text-shadow:0 1px 0 rgba(255,226,170,.22), 0 -1px 0 rgba(0,0,0,.9)}
.tab-btn{font-family:\"Cinzel Decorative\",\"Cinzel\",Georgia,serif; font-weight:700; font-size:.9rem; letter-spacing:.07em; text-transform:uppercase; color:#e2b24a; background:linear-gradient(rgba(14,8,4,.84),rgba(14,8,4,.84)), url(__SANDSTONE__) center/cover fixed; border:2px solid #8a6419; border-radius:10px; padding:9px 18px; box-shadow:inset 0 2px 3px rgba(0,0,0,.7), inset 0 -1px 0 rgba(255,214,160,.15), 0 4px 10px rgba(30,12,4,.35); text-shadow:0 1px 0 rgba(255,226,170,.22), 0 -1px 0 rgba(0,0,0,.9)}
.tab-btn:hover{border-color:#e2b24a; color:#f6d67a}
.tab-btn.active{color:#fbe3a0; border-color:#e2b24a; box-shadow:inset 0 2px 4px rgba(0,0,0,.8), 0 0 0 2px rgba(226,178,74,.35), 0 4px 10px rgba(30,12,4,.4)}
.tab-panel[hidden]{display:none !important}
.tab-h{color:var(--deep); margin:0 0 8px; font-size:1.7rem; text-align:center}
.info-grid{display:grid; grid-template-columns:repeat(auto-fill,minmax(260px,1fr)); gap:18px; margin-top:18px}
.info-card h3{margin:0 0 8px; color:var(--terracotta); font-size:1.2rem}
.info-card p{margin:0; color:var(--ink); line-height:1.6}
.name-input{display:block; width:min(420px,90%); margin:14px auto 0; font-family:Georgia,serif; font-size:1.2rem; padding:10px 14px; border-radius:10px; border:2px solid var(--gold); background:#fff8e6; color:var(--ink); text-align:center}
.name-output{display:flex; flex-wrap:wrap; justify-content:center; align-items:flex-end; gap:12px; margin:22px auto 6px; max-width:860px; min-height:120px}
.name-cell{display:flex; flex-direction:column; align-items:center; min-width:76px; background:var(--sand-light); border:2px solid var(--gold); border-radius:12px; padding:8px 10px; box-shadow:0 4px 10px rgba(59,36,18,.25)}
.name-sign{font-family:"Noto Sans Egyptian Hieroglyphs","Segoe UI Historic","Aegyptus","Egyptian Text",serif; font-size:48px; line-height:1.1; color:var(--lapis)}
.name-letter{font-family:Georgia,serif; font-size:.9rem; color:var(--deep); margin-top:4px; letter-spacing:.1em}
.name-gap{width:24px}
.name-hint,.name-note{text-align:center; color:var(--deep); margin:4px 0 0; font-style:italic}
.alpha-box{margin-top:26px}
.alphabet-grid{display:grid; grid-template-columns:repeat(auto-fill,minmax(110px,1fr)); gap:12px; margin-top:12px}
.alpha-cell{background:var(--sand-light); border:2px solid var(--gold); border-radius:12px; padding:10px 6px; text-align:center}
.alpha-sign{font-family:"Noto Sans Egyptian Hieroglyphs","Segoe UI Historic","Aegyptus","Egyptian Text",serif; font-size:40px; line-height:1.15; color:var(--lapis)}
.alpha-sound{font-weight:bold; color:var(--deep); letter-spacing:.1em}
.alpha-name{font-size:.8rem; color:#6b4a2b; font-style:italic}
.game-wrap{position:relative; max-width:640px; margin:12px auto 0; border:3px double var(--gold); border-radius:14px; overflow:hidden; box-shadow:0 8px 20px rgba(59,36,18,.3); background:#2d5a2d}
#game-canvas{display:block; width:100%; height:auto; touch-action:none; cursor:crosshair; border-radius:10px}
.game-overlay{position:absolute; inset:0; display:flex; align-items:center; justify-content:center; background:rgba(40,25,12,.55); overflow-y:auto; -webkit-overflow-scrolling:touch; padding:8px; box-sizing:border-box}
.game-overlay .game-card{margin:auto; flex-shrink:0}
.game-overlay[hidden]{display:none}
.game-card{background:var(--sand-light); border:3px double var(--gold); border-radius:14px; padding:20px 22px; max-width:440px; text-align:center; box-shadow:0 8px 20px rgba(0,0,0,.3)}
.game-card h3{margin:0 0 8px; color:var(--deep); font-size:1.4rem}
.game-card p{margin:0 0 14px; color:var(--ink); line-height:1.5}
.game-card button{font-family:Georgia,serif; font-weight:bold; font-size:1.05rem; color:var(--sand-light); background:linear-gradient(180deg,var(--terracotta),var(--deep)); border:2px solid var(--gold); border-radius:999px; padding:10px 22px}
.dpad{display:flex; flex-direction:column; align-items:center; gap:6px; margin:12px auto 0; user-select:none; -webkit-user-select:none}
.dpad-row{display:flex; gap:8px}
.dpad button{width:64px; height:56px; font-size:1.4rem; color:var(--sand-light); background:linear-gradient(180deg,var(--terracotta),var(--deep)); border:2px solid var(--gold); border-radius:14px; touch-action:none; box-shadow:0 4px 10px rgba(59,36,18,.3)}
.dpad button:active{filter:brightness(1.25)}
.sub-tabs{display:flex; flex-wrap:wrap; justify-content:center; gap:10px; margin:12px 0 4px}
.sub-btn{font-family:Georgia,serif; font-weight:bold; font-size:.95rem; color:var(--deep); background:var(--sand-light); border:2px solid var(--gold); border-radius:999px; padding:7px 16px}
.sub-btn.active{background:linear-gradient(180deg,var(--lapis),#15365f); color:var(--sand-light)}
.sub-panel[hidden]{display:none !important}
.trace-target{text-align:center; font-size:1.2rem; color:var(--deep); margin:0 0 8px}
.trace-count{font-size:.9rem; color:#6b4a2b; font-style:italic}
.trace-wrap{max-width:600px; margin:0 auto; border:3px double var(--gold); border-radius:14px; overflow:hidden; box-shadow:0 8px 20px rgba(59,36,18,.25); background:#f6ead0; touch-action:none}
#trace-canvas{display:block; width:100%; height:auto; touch-action:none; cursor:crosshair}
.trace-controls{display:flex; flex-wrap:wrap; justify-content:center; gap:10px; margin-top:12px}
.trace-controls button, .math-new{font-family:Georgia,serif; font-weight:bold; font-size:1rem; color:var(--sand-light); background:linear-gradient(180deg,var(--terracotta),var(--deep)); border:2px solid var(--gold); border-radius:999px; padding:9px 18px}
.trace-msg{text-align:center; font-size:1.1rem; color:var(--deep); min-height:1.6em; margin:12px 0 0}
.trace-msg.good{color:#2a6b2a; font-weight:bold}
.math-level{text-align:center; font-size:1.1rem; color:var(--deep)}
.math-level select{font-family:Georgia,serif; font-size:1rem; padding:4px 8px; border-radius:8px; border:2px solid var(--gold); background:#fff8e6}
.math-count{text-align:center; color:#6b4a2b; font-style:italic; margin:4px 0}
.math-scene{min-height:110px; display:flex; justify-content:center; align-items:center; margin:8px auto; background:rgba(255,248,230,.7); border:2px solid var(--gold); border-radius:14px; padding:12px}
.bundle-row{display:flex; flex-wrap:wrap; justify-content:center; align-items:center; gap:6px; max-width:620px}
.bundle{font-size:2.1rem; line-height:1; transition:opacity .3s}
.bundle.gone{opacity:.25; filter:grayscale(1)}
.op{font-size:2.4rem; color:var(--lapis); font-weight:bold; margin:0 8px}
.math-question{text-align:center; font-size:2.2rem; color:var(--deep); font-weight:bold; margin:10px 0 6px; letter-spacing:.05em}
.math-choices{display:flex; flex-wrap:wrap; justify-content:center; gap:14px; margin-top:10px}
.choice{width:92px; height:72px; font-family:Georgia,serif; font-size:2rem; font-weight:bold; color:var(--deep); background:var(--sand-light); border:3px solid var(--gold); border-radius:16px; box-shadow:0 4px 10px rgba(59,36,18,.25)}
.choice.right{background:#bfe3a8; border-color:#2a6b2a; color:#1d4a1d}
.choice.wrong{background:#f2c2b0; border-color:#a8532b; color:#7a2e10; opacity:.7}
.math-new{margin:14px auto 0; display:block}
.game-hud{text-align:center; color:var(--deep); font-style:italic; margin:12px 0 0; min-height:1.4em}
.rd-inline{position:static !important; transform:none !important; max-width:none; margin:14px auto 0; justify-content:center; width:fit-content}
.rd-inline button{min-width:40px}
"""

# Readability: links and labels that sit directly on the busy scene art get a light backing
READ_CSS = """
nav a{background:linear-gradient(rgba(14,8,4,.84),rgba(14,8,4,.84)), url(__SANDSTONE__) center/cover fixed; border:2px solid #8a6419; border-radius:10px; padding:8px 18px; font-family:\"Cinzel Decorative\",\"Cinzel\",Georgia,serif; font-weight:700; font-size:.9rem; letter-spacing:.07em; text-transform:uppercase; text-decoration:none; color:#e2b24a; box-shadow:inset 0 2px 3px rgba(0,0,0,.7), inset 0 -1px 0 rgba(255,214,160,.15), 0 4px 10px rgba(30,12,4,.35); text-shadow:0 1px 0 rgba(255,226,170,.22), 0 -1px 0 rgba(0,0,0,.9); margin:4px 8px; display:inline-block}
nav a:hover{border-color:#e2b24a; color:#f6d67a}
.back{background:linear-gradient(rgba(14,8,4,.84),rgba(14,8,4,.84)), url(__SANDSTONE__) center/cover fixed; border:2px solid #8a6419; border-radius:10px; padding:8px 18px; font-family:\"Cinzel Decorative\",\"Cinzel\",Georgia,serif; font-weight:700; font-size:.9rem; letter-spacing:.07em; text-transform:uppercase; text-decoration:none; color:#e2b24a; box-shadow:inset 0 2px 3px rgba(0,0,0,.7), inset 0 -1px 0 rgba(255,214,160,.15), 0 4px 10px rgba(30,12,4,.35); text-shadow:0 1px 0 rgba(255,226,170,.22), 0 -1px 0 rgba(0,0,0,.9); display:inline-block}
footer{background:rgba(246,234,208,.92); color:var(--deep); font-weight:bold}
article.paper{position:relative}
"""

_SANDSTONE_URI = "data:image/jpeg;base64," + base64.b64encode((Path(__file__).parent / "images" / "sandstone-banner.jpg").read_bytes()).decode("ascii")

def page(title, body, active="", scene=None, extra_css="", extra_html=""):
    return _page_raw(title, body, active=active, scene=scene, extra_css=extra_css, extra_html=extra_html).replace("__SANDSTONE__", _SANDSTONE_URI)

def _page_raw(title, body, active="", scene=None, extra_css="", extra_html=""):
    return f"""<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600&family=Cinzel+Decorative:wght@700&family=Marcellus&display=swap" rel="stylesheet">
<title>{html.escape(title)} | {SITE_TITLE}</title>
<style>{CSS}{READ_CSS}{HOME_CSS if active != 'story' else ''}{extra_css}</style>
</head><body class="{'home' if (scene is None and active != 'story') else ''}">
<div class="scene {'home' if scene is None else ''}" style="background-image:url('{scene or 'images/home-nile.jpg'}')"></div>
<div class="haze"></div>
<div class="shimmer"></div>

{BANNER_HTML if (scene is None and active != 'story') else ''}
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
{extra_html}
{'<script src="../bookmarks.js" defer></script><script src="../reader.js" defer></script><script src="../narrator.js" defer></script>' if active == 'story' else f'<script src="reader.js" defer></script><script src="narrator.js" defer></script><script src="home.js?v={_asset_version('home.js')}" defer></script><script src="game.js?v={_asset_version('game.js')}" defer></script><script src="learn.js" defer></script>'}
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


GLYPH_ROW = '𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 𓂀 𓋹 𓇳 𓋹 𓂀 '

_GLYPHS = ['𓀀', '𓉹', '𓇳']
GLYPH_H = ''.join(f'<span>{_GLYPHS[i % 3]}</span>' for i in range(44))
GLYPH_V = ''.join(f'<span>{_GLYPHS[i % 3]}</span>' for i in range(70))

def story_html(title, byline, blocks, prev_link, next_link):
    out = [f'<a class="back" href="../index.html">&larr; Back to all stories</a>']
    out.append('<article class="paper">')
    out.append(f'<div class="gl gl-top">{GLYPH_H}</div><div class="gl gl-bottom">{GLYPH_H}</div>')
    out.append(f'<div class="gl gl-left">{GLYPH_V}</div><div class="gl gl-right">{GLYPH_V}</div>')
    out.append(f"<h1>{html.escape(title)}</h1>")
    if byline:
        out.append(f'<div class="byline">{html.escape(byline)}</div>')
    first_para = True
    para_no = 0
    for kind, text in blocks:
        if kind == "h2":
            out.append(f"<h2>{html.escape(text)}</h2>")
            first_para = True
        else:
            cls = "dropcap" if first_para else ""
            pid = f' id="p-{para_no}"'
            para_no += 1
            body_html = re.sub(r"\*([^*\n]+)\*", r"<em>\1</em>", html.escape(text))
            out.append(f'<p class="{cls}"{pid}>{body_html}</p>' if cls else f"<p{pid}>{body_html}</p>")
            first_para = False
    out.append('<div class="end">&#10086; &#10086; &#10086;</div>')
    out.append("</article>")
    out.append("<script>(function(){var G=['𓀀', '𓉹', '𓇳'];function fill(el,n){el.textContent='';for(var i=0;i<n;i++){var s=document.createElement('span');s.textContent=G[i%3];el.appendChild(s);}}function run(){document.querySelectorAll('.gl-top,.gl-bottom').forEach(function(e){fill(e,Math.max(4,Math.floor(e.clientWidth/24)))});document.querySelectorAll('.gl-left,.gl-right').forEach(function(e){fill(e,Math.max(4,Math.floor(e.clientHeight/24)))});}run();window.addEventListener('resize',run);})();</script>")
    nav = []
    if prev_link:
        nav.append(f'<a class="card read" href="{prev_link[0]}">&larr; {html.escape(prev_link[1])}</a>')
    if next_link:
        nav.append(f'<a class="card read" href="{next_link[0]}" style="margin-left:auto">{html.escape(next_link[1])} &rarr;</a>')
    if nav:
        out.append(f'<div style="display:flex;gap:12px;margin-top:24px;flex-wrap:wrap">{"".join(nav)}</div>')
    return "\n".join(out)


BK_OVERLAY = """<div class="bk-stage" id="bk-stage" role="dialog" aria-modal="true" aria-label="Book">
  <div class="bk-backdrop" data-close="1"></div>
  <button class="bk-close" id="bk-close" type="button">&larr; Back to the shelf</button>
  <div class="bk-book" id="bk-book">
    <div class="bk-cover" id="bk-cover" role="button" tabindex="0" aria-label="Open the book">
      <img id="bk-img" alt="">
      <div class="bk-band"><span class="bk-num" id="bk-num"></span><h2 class="bk-title" id="bk-title"></h2></div>
    </div>
  </div>
  <div class="bk-reader" id="bk-reader"><div id="bk-reader-body"></div></div>
</div>"""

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
        body = f'<div class="narr" data-book="{i+1}" hidden></div>' + body
        scene_file = BOOK_SCENES[i] if i < len(BOOK_SCENES) else None
        scene_url = f"../images/{scene_file}" if scene_file else None
        extra = dict(extra_css=STORY_PAD_CSS + NARR_CSS + (CRICKET_CSS if i == 3 else ""), extra_html=CRICKET_HTML if i == 3 else "")
        (OUT_STORIES / f"{s['slug']}.html").write_text(page(s["title"], body, active="story", scene=scene_url, **extra), encoding="utf-8")

    # Home page
    spines = []
    colors = ["#1f4e8c", "#7a3418", "#2f5a3a", "#5a2e16", "#8a6419", "#1d3b5c", "#6b2c1d", "#3b5c2a"]
    for i, s in enumerate(stories, 1):
        if (ROOT / "images" / f"cover-book{i}.jpg").exists():
            cover_src = f"images/cover-book{i}.jpg"
        else:
            cover_src = "images/" + (BOOK_SCENES[i - 1] if i - 1 < len(BOOK_SCENES) else "home-nile.jpg")
        t = html.escape(re.sub(r"[:\s]*Book \d+$", "", s["title"]).strip())
        spines.append(
            f'<button class="spine" type="button" style="--spine:{colors[(i - 1) % len(colors)]}" '
            f'data-src="stories/{s["slug"]}.html" data-cover="{cover_src}" data-title="{t}" data-num="Book {i}" '
            f'aria-label="Pull out {t}">'
            f'<span class="spine-num">Book {i}</span><span class="spine-title">{t}</span></button>'
        )
    if not spines:
        cards_html = '<p class="intro">No stories yet. Add .docx, .txt or .md files to the uploads folder and run build.py.</p>'
    else:
        rows = []
        for r in range(0, len(spines), 4):
            rows.append('<div class="shelf-row">' + "".join(spines[r:r + 4]) + '</div>')
        cards_html = '<div class="shelves">' + "".join(rows) + '<div class="shelf-base"></div></div>'
    home_body = HOME_TABS + (
        '<section class="tab-panel" id="tab-stories">'
        f'<p class="intro stone-intro">Follow the Workman family as they journey through the land of the pharaohs. '
        f'Choose a story below and read at your own pace.</p>{cards_html}{BK_OVERLAY}</section>'
        + HOME_NAMES + HOME_EGYPT + gods_tab_html() + HOME_GAME + coloring_tab_html() + animals_tab_html() + more_tabs_html() + HOME_LEARN + HOME_OPTIONS
    )
    (ROOT / "index.html").write_text(page("Home", home_body), encoding="utf-8")
    print(f"Built {len(stories)} stories -> index.html and stories/")


if __name__ == "__main__":
    build()
