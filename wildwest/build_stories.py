"""Turn a plain-text Wild West story into a story page.

Usage: python3 build_stories.py "/path/to/Story Title.txt" slug
The first line is the title, the second line the subtitle. "Chapter ..." lines become headings.
"""
import re, html, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
STORY_BG = {'the-trappers-son': 'bg-trappers-son-dusk.jpg', 'home-again': 'bg-home-again-night.jpg', 'long-white-winter': 'bg-long-white-winter.jpg'}

def build(src_path, slug):
    raw = Path(src_path).read_text(encoding='utf-8-sig').replace('\r\n', '\n')
    lines = [l.strip() for l in raw.split('\n')]
    lines = [l for l in lines if l != '---']
    nonempty = [l for l in lines if l]
    raw_title = nonempty[0]
    title = raw_title.title() if raw_title.isupper() else raw_title
    raw_sub = nonempty[1] if len(nonempty) > 1 and not nonempty[1].lower().startswith('chapter') and not nonempty[1].startswith('#') else ''
    sub = raw_sub
    body = []
    para = []
    def flush():
        if para:
            text = html.escape(' '.join(para))
            text = re.sub(r'\*(.+?)\*', r'<em>\1</em>', text)
            body.append(f'<p>{text}</p>')
            para.clear()
    seen_title = False
    skip = 1 + (1 if sub else 0)
    for l in lines:
        if not l:
            flush(); continue
        if skip and l in (raw_title, raw_sub):
            skip -= 1; continue
        if re.sub(r'[*_]', '', l).strip().upper() == 'THE END':
            flush(); body.append('<p class="end">The End</p>'); continue
        if l.lower() == 'contents' or re.match(r'^-\s*\*\*Part', l):
            flush(); continue
        m = re.match(r'^#*\s*(Chapter [^\n]+|Part [IVXLC]+:[^\n]*)$', l)
        if m or (l.isupper() and len(l) < 70 and any(c.isalpha() for c in l)):
            flush(); body.append(f'<h2>{html.escape(m.group(1) if m else l.title())}</h2>')
        else:
            para.append(l)
    flush()
    n = 0
    numbered = []
    for x in body:
        if x.startswith('<p>'):
            x = f'<p id="p-{n}">' + x[3:]
            n += 1
        numbered.append(x)
    body = numbered
    story_bg = STORY_BG.get(slug, 'bg-midday.jpg')
    cover_file = HERE / 'images' / f'cover-{slug.replace("the-", "")}.jpg'
    cover_html = f'<img class="story-cover" src="../images/{cover_file.name}" alt="">' if cover_file.exists() else ''
    page = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(title)} | The Wild West Series</title>
<link href="https://fonts.googleapis.com/css2?family=Rye&family=Marcellus&family=Libre+Baskerville:ital@0;1&display=swap" rel="stylesheet">
<style>
  * {{ box-sizing:border-box; }}
  body {{ margin:0; min-height:100vh; color:#2a1a0c; font-family:"Libre Baskerville",Georgia,serif;
         background:#2b2116; padding:16px 16px 42vh; }}
  #bg-layer {{ position:fixed; left:0; top:0; z-index:-1; pointer-events:none; max-width:none; }}
  html {{ overflow-x:hidden; }}
  .story-cover {{ display:block; width:min(100%,240px); height:auto; margin:0 auto 18px; border-radius:6px; box-shadow:0 6px 14px rgba(0,0,0,.35); }}
  .bar {{ display:flex; flex-wrap:wrap; gap:10px; justify-content:center; margin:6px 0 18px; }}
  .bar a {{ text-decoration:none; font-size:1rem; letter-spacing:.06em; padding:10px 18px; background:linear-gradient(rgba(24,15,7,.55),rgba(24,15,7,.55)), url("../images/barnwood.jpg") center / cover no-repeat; border:2px solid #6b4a1f; border-radius:8px; color:#f3d78a; font-family:Rye, Georgia, serif; text-shadow:0 2px 3px rgba(0,0,0,.85); box-shadow:0 4px 10px rgba(0,0,0,.5), inset 0 1px 0 rgba(255,255,255,.12);}}
  .page {{ max-width:760px; margin:0 auto; background:rgba(244,230,196,.9); border:3px solid #b8893b; border-radius:12px;
          padding:clamp(22px,5vw,48px); box-shadow:0 14px 40px rgba(0,0,0,.5); }}
  h1 {{ font-family:Rye,Georgia,serif; font-weight:400; color:#5a2e16; text-align:center; font-size:clamp(1.7rem,5vw,2.5rem); margin:0 0 6px; }}
  .sub {{ text-align:center; font-style:italic; color:#1f4f7a; margin:0 0 30px; }}
  h2 {{ font-family:Rye,Georgia,serif; font-weight:400; color:#8a3e1c; font-size:1.35rem; text-align:center; margin:44px 0 18px; }}
  p {{ font-size:1.05rem; line-height:1.75; margin:0 0 16px; }}
  p.end {{ text-align:center; font-family:Rye,Georgia,serif; font-size:1.4rem; color:#5a2e16; margin-top:40px; }}
  @media (max-width:520px) {{ p {{ font-size:1rem; line-height:1.65; }} }}
  .bm-btn {{ position:fixed; right:18px; bottom:18px; z-index:50; font-family:Rye,Georgia,serif; font-size:.95rem; color:#f3d78a; background:linear-gradient(180deg,#6b4a1f,#2b1a0a); border:2px solid #b8893b; border-radius:999px; padding:10px 18px; box-shadow:0 6px 14px rgba(0,0,0,.45); cursor:pointer; }}
  .bm-btn:hover {{ filter:brightness(1.1); }}
  .bm-resume {{ display:inline-block; margin:0 0 18px 14px; font-family:Rye,Georgia,serif; color:#5a2e16; background:#f4e6c4; border:2px solid #b8893b; border-radius:999px; padding:8px 16px; cursor:pointer; }}
  .bm-toast {{ position:fixed; left:50%; bottom:76px; transform:translateX(-50%); z-index:60; background:#2b1a0a; color:#f3d78a; padding:10px 18px; border-radius:10px; border:2px solid #b8893b; transition:opacity .5s; }}
  .bm-toast.bm-hide {{ opacity:0; }}
  @media (max-width:600px) {{ .bm-btn {{ right:10px; bottom:10px; font-size:.85rem; }} }}
</style>
</head>
<body>
  <img id="bg-layer" src="../images/{story_bg}" alt="" aria-hidden="true">
  <div class="bar">
    <a class="back" href="../index.html">&larr; The Wild West Series</a>
  </div>
  <main class="page"><article>
    {cover_html}
    <h1>{html.escape(title)}</h1>
    {('<p class="sub">' + html.escape(sub) + '</p>') if sub else ''}
{chr(10).join('    ' + x for x in body)}
  </article></main>
<script src="../bookmarks.js" defer></script>
<script>
(function () {{
  var img = document.getElementById("bg-layer");
  function move() {{
    var vh = window.innerHeight, h = img.offsetHeight;
    var max = Math.max(1, document.documentElement.scrollHeight - vh);
    var p = Math.min(1, window.scrollY / max);
    img.style.transform = "translateY(" + (-(p * Math.max(0, h - vh))) + "px)";
  }}
  function size() {{
    var vw = window.innerWidth, vh = window.innerHeight;
    var ar = (img.naturalWidth && img.naturalHeight) ? img.naturalWidth / img.naturalHeight : 1.778;
    var w = Math.max(vw, vh * 1.5 * ar), h = w / ar;
    img.style.width = w + "px"; img.style.height = h + "px";
    img.style.marginLeft = (-(w - vw) / 2) + "px";
    move();
  }}
  if (img.complete) size(); else img.addEventListener("load", size);
  window.addEventListener("resize", size);
  window.addEventListener("scroll", function () {{ requestAnimationFrame(move); }}, {{ passive: true }});
}})();
</script>
</body>
</html>
'''
    out = HERE / 'stories' / f'{slug}.html'
    out.parent.mkdir(exist_ok=True)
    out.write_text(page, encoding='utf-8')
    print(out, 'chapters', sum(x.startswith('<h2') for x in body), 'paragraphs', sum(x.startswith('<p') for x in body))
    print('title:', title, '| subtitle:', sub)

if __name__ == '__main__':
    build(sys.argv[1], sys.argv[2])
