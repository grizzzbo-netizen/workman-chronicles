"""Turn a plain-text Wild West story into a story page.

Usage: python3 build_stories.py "/path/to/Story Title.txt" slug
The first line is the title, the second line the subtitle. "Chapter ..." lines become headings.
"""
import re, html, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent

def build(src_path, slug):
    raw = Path(src_path).read_text(encoding='utf-8-sig').replace('\r\n', '\n')
    lines = [l.strip() for l in raw.split('\n')]
    lines = [l for l in lines if l != '---']
    nonempty = [l for l in lines if l]
    title = nonempty[0]
    sub = nonempty[1] if len(nonempty) > 1 and not nonempty[1].lower().startswith('chapter') and not nonempty[1].startswith('#') else ''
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
        if skip and l in (title, sub):
            skip -= 1; continue
        m = re.match(r'^#*\s*(Chapter [^\n]+)$', l)
        if m:
            flush(); body.append(f'<h2>{html.escape(m.group(1))}</h2>')
        else:
            para.append(l)
    flush()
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
         background:#2b2116 url("../../images/front-bg.jpg") 0% 50% / cover no-repeat fixed; padding:16px; }}
  .bar {{ display:flex; flex-wrap:wrap; gap:10px; justify-content:center; margin:6px 0 18px; }}
  .bar a {{ color:#e9c46a; text-decoration:none; font-family:Marcellus,Georgia,serif; letter-spacing:.1em;
           background:rgba(20,13,6,.88); border:2px solid #b8893b; border-radius:10px; padding:9px 16px; }}
  .page {{ max-width:760px; margin:0 auto; background:#f4e6c4; border:3px solid #b8893b; border-radius:12px;
          padding:clamp(22px,5vw,48px); box-shadow:0 14px 40px rgba(0,0,0,.5); }}
  h1 {{ font-family:Rye,Georgia,serif; font-weight:400; color:#5a2e16; text-align:center; font-size:clamp(1.7rem,5vw,2.5rem); margin:0 0 6px; }}
  .sub {{ text-align:center; font-style:italic; color:#1f4f7a; margin:0 0 30px; }}
  h2 {{ font-family:Rye,Georgia,serif; font-weight:400; color:#8a3e1c; font-size:1.35rem; text-align:center; margin:44px 0 18px; }}
  p {{ font-size:1.05rem; line-height:1.75; margin:0 0 16px; }}
  @media (max-width:520px) {{ p {{ font-size:1rem; line-height:1.65; }} }}
</style>
</head>
<body>
  <div class="bar">
    <a href="../index.html">&larr; The Wild West Series</a>
    <a href="../../index.html">&larr; Front Page</a>
  </div>
  <main class="page">
    <h1>{html.escape(title)}</h1>
    {('<p class="sub">' + html.escape(sub) + '</p>') if sub else ''}
{chr(10).join('    ' + x for x in body)}
  </main>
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
