"""Four more home-page tabs: Pyramid Builder, Pharaoh Timeline, Memory Match, Nile Map Explorer.
The game logic lives in home.js; this module holds the markup, data, and CSS."""

import html
import json

TIMELINE = [
    ("c. 3100 BCE", "Egypt is united",
     "Traditionally, King Narmer (also called Menes) joined Upper and Lower Egypt into one kingdom. "
     "This began the first dynasty of pharaohs."),
    ("c. 2670 BCE", "The Step Pyramid",
     "King Djoser had the architect Imhotep design the first large stone pyramid, at Saqqara. "
     "It was built in steps, like a staircase to the sky."),
    ("c. 2560 BCE", "Khufu builds the Great Pyramid",
     "The Great Pyramid at Giza was the tallest human-made structure for more than 3,800 years. "
     "It was built as a tomb for King Khufu."),
    ("c. 1870 BCE", "The Middle Kingdom",
     "After a period of trouble, strong pharaohs such as Senusret III reunited Egypt. "
     "Art, writing, and trade grew during this time."),
    ("c. 1479 BCE", "Hatshepsut rules as pharaoh",
     "Hatshepsut ruled for about 20 years, and her reign was peaceful and prosperous. "
     "She sent a famous trading expedition to the land of Punt."),
    ("c. 1350 BCE", "Akhenaten and the sun disk",
     "Pharaoh Akhenaten worshipped only the sun disk, Aten, and built a new capital at Amarna. "
     "After his death, Egypt returned to worshipping many gods."),
    ("c. 1332 BCE", "Tutankhamun, the boy king",
     "Tutankhamun became pharaoh as a child and died young. His tomb, found in 1922 by Howard Carter, "
     "was nearly untouched and is famous around the world."),
    ("c. 1279 BCE", "Ramesses II, the great builder",
     "Ramesses II ruled for about 66 years. He built many temples, including Abu Simbel, "
     "and his statues stand across Egypt."),
    ("332 BCE", "Alexander the Great arrives",
     "Alexander the Great took control of Egypt. He founded the city of Alexandria, and his rule began "
     "a new period with Greek kings."),
    ("305 BCE", "The Ptolemies",
     "Ptolemy I, a Greek general, became king of Egypt. His family, the Ptolemies, ruled for almost "
     "300 years, and their capital was Alexandria."),
    ("51–30 BCE", "Cleopatra VII",
     "Cleopatra was the last ruler of the Ptolemaic kingdom. She spoke many languages and worked to keep "
     "Egypt independent."),
    ("30 BCE", "Egypt becomes a Roman province",
     "After Cleopatra's death, Egypt became part of the Roman Empire. Ancient Egypt's age of pharaohs "
     "had come to an end."),
]

PIC = {"Abu Simbel": "abu-simbel", "Aswan": "aswan", "Kom Ombo": "kom-ombo", "Edfu": "edfu", "Luxor (Thebes)": "luxor", "Abydos": "abydos", "Amarna": "amarna", "Giza": "giza", "Alexandria": "alexandria"}

TIMELINE_PICS = [
    "timeline-01-unification.jpg", "timeline-02-step-pyramid.jpg", "timeline-03-great-pyramid.jpg",
    "timeline-04-middle-kingdom.jpg", "timeline-05-hatshepsut.jpg", "timeline-06-akhenaten.jpg",
    "timeline-07-tutankhamun.jpg", "timeline-08-ramesses.jpg", "timeline-09-alexander.jpg",
    "timeline-10-ptolemies.jpg", "timeline-11-cleopatra.jpg", "timeline-12-roman.jpg",
]

CITIES = [
    # name, x, y, label x, label y, text
    ("Abu Simbel", 62, 24, 74, 28,
     "Two huge temples were carved into a cliff for Ramesses II more than 3,200 years ago. "
     "In the 1960s they were cut into blocks and moved up the hill so they would not be flooded by Lake Nasser."),
    ("Aswan", 80, 100, 92, 104,
     "Aswan has ancient granite quarries. Egyptians cut giant pink granite blocks here, and some were "
     "carried north to make obelisks and temple doorways."),
    ("Kom Ombo", 100, 160, 112, 164,
     "This temple has two halves, one for the crocodile god Sobek and one for the falcon god Horus. "
     "Its walls show carved medical tools from long ago."),
    ("Edfu", 116, 214, 128, 218,
     "The Temple of Horus at Edfu is one of the best-preserved temples in Egypt. Building began more than "
     "2,000 years ago, and two falcon statues of Horus guard its entrance."),
    ("Luxor (Thebes)", 134, 266, 146, 270,
     "Thebes was the capital during the New Kingdom. The Karnak and Luxor temples are on the east bank of "
     "the Nile, and the Valley of the Kings, where pharaohs were buried, is on the west bank."),
    ("Abydos", 152, 326, 164, 330,
     "Abydos was a sacred city of Osiris, the god of the dead. Many early kings were buried here, "
     "and pilgrims came to honor Osiris for thousands of years."),
    ("Amarna", 170, 392, 182, 396,
     "Pharaoh Akhenaten built this city for the sun disk, Aten. After he died, the city was abandoned "
     "and the capital moved back to Thebes."),
    ("Giza", 192, 458, 204, 462,
     "The Great Pyramid was built for King Khufu about 4,500 years ago. The Great Sphinx stands nearby. "
     "The old capital, Memphis, was close by."),
    ("Alexandria", 226, 578, 200, 552,
     "Alexander the Great founded this city in 331 BCE. Its lighthouse, the Pharos, was one of the "
     "Seven Wonders of the Ancient World."),
]

NILE_D = ("M62 24 C70 60 84 84 80 100 C76 118 96 138 100 160 C104 182 112 196 116 214 "
          "C120 232 128 250 134 266 C142 290 150 306 152 326 C154 348 162 366 170 392 "
          "C178 416 186 436 192 458 C198 482 206 506 214 540 C218 556 222 566 226 578")


def timeline_html():
    items = []
    for n, (year, title, text) in enumerate(TIMELINE, start=1):
        pic = TIMELINE_PICS[n - 1] if n - 1 < len(TIMELINE_PICS) else None
        img = (f'<img class="tl-pic" src="images/more/{pic}" alt="" loading="lazy" onerror="this.remove()">'
               if pic else "")
        side = "tl-l" if n % 2 == 1 else "tl-r"
        items.append(
            f'<details class="tl-item {side}"><summary><span class="tl-year">{html.escape(year)}</span> '
            f'<span class="tl-title">{html.escape(title)}</span></summary>'
            f'{img}<p>{html.escape(text)}</p></details>'
        )
    return ('<section class="tab-panel" id="tab-timeline" hidden>'
            '<div class="intro"><h2 class="tab-h">Pharaoh Timeline</h2>'
            '<p>Tap an event to read about it. The dates are approximate.</p></div>'
            f'<div class="tl-zig">{"".join(items)}</div></section>')


def pyramid_html():
    return ('<section class="tab-panel" id="tab-pyramid" hidden>'
            '<div class="intro"><h2 class="tab-h">Pyramid Builder</h2>'
            '<p>A block slides back and forth. Tap <b>Drop block</b> to place it on the pyramid, lined up with the '
            'block below. Each block you place adds a level. Miss the block below and it slips off.</p></div>'
            '<div class="pyr-wrap">'
            '<div class="pyr-stage" id="pyr-stage" role="button" tabindex="0" aria-label="Pyramid area. Tap to drop a block."></div>'
            '<p class="pyr-score" id="pyr-score" aria-live="polite"></p>'
            '<p class="pyr-msg" id="pyr-msg" aria-live="polite"></p>'
            '<p class="pyr-fact" id="pyr-fact" aria-live="polite"></p>'
            '<div class="pyr-actions">'
            '<button class="pyr-btn" id="pyr-drop" type="button">Drop block</button>'
            '<button class="pyr-btn" id="pyr-again" type="button" hidden>Build again</button>'
            '<button class="pyr-btn" id="pyr-full" type="button" hidden>See full tower</button>'
            '</div></div></section>')


def match_html():
    return ('<section class="tab-panel" id="tab-match" hidden>'
            '<div class="intro"><h2 class="tab-h">Memory Match</h2>'
            '<p>Turn over two cards at a time. Find all eight pairs of Egyptian symbols.</p></div>'
            '<div class="mm-wrap">'
            '<div class="mm-grid" id="mm-grid"></div>'
            '<p class="mm-msg" id="mm-msg" aria-live="polite"></p>'
            '<p class="mm-moves" id="mm-moves"></p>'
            '<div class="pyr-actions"><button class="pyr-btn" id="mm-again" type="button">New game</button></div>'
            '</div></section>')


def nile_html():
    return ('<section class="tab-panel" id="tab-nile" hidden>'
            '<div class="intro"><h2 class="tab-h">Nile Map Explorer</h2>'
            '<p>The Nile flows north from the south of Egypt to the Mediterranean Sea. Tap a city to learn about it. '
            'This map is a simple drawing, not to scale.</p></div>'
            f'<div class="nile-wrap"><div class="nile-map" id="nile-map" data-path="{html.escape(NILE_D)}" '
            f'data-cities="{html.escape(json.dumps([{"name":n,"x":x,"y":y,"lx":lx,"ly":ly,"text":t,"pic":"nile-"+PIC[n]+".jpg"} for n,x,y,lx,ly,t in CITIES]), quote=True)}"></div>'
            '<div class="nile-info" id="nile-info" aria-live="polite"></div></div></section>')


def more_tabs_buttons():
    return ('<button class="tab-btn" type="button" role="tab" data-tab="pyramid">Pyramid Builder</button>\n'
            '  <button class="tab-btn" type="button" role="tab" data-tab="timeline">Pharaoh Timeline</button>\n'
            '  <button class="tab-btn" type="button" role="tab" data-tab="match">Memory Match</button>\n'
            '  <button class="tab-btn" type="button" role="tab" data-tab="nile">Nile Map</button>')


def more_tabs_html():
    return pyramid_html() + timeline_html() + match_html() + nile_html()


MORE_CSS = """

.tl-zig{position:relative; max-width:680px; margin:18px auto 0; padding:8px 0}
.tl-zig::before{content:""; position:absolute; left:50%; top:0; bottom:0; width:4px; margin-left:-2px; background:linear-gradient(#c79a5a,#7a3d12); border-radius:2px}
.tl-item{position:relative; box-sizing:border-box; width:calc(50% - 26px); margin:0 0 22px; background:linear-gradient(180deg,#f7ead0,#ead2a0); border:2px solid var(--gold); border-radius:12px; padding:10px 14px; box-shadow:0 3px 8px rgba(59,36,18,.25)}
.tl-item.tl-l{margin-left:0; margin-right:auto}
.tl-item.tl-r{margin-left:auto; margin-right:0}
.tl-item::before{content:""; position:absolute; top:16px; width:14px; height:14px; border-radius:50%; background:var(--terracotta); border:3px solid #fff8e6; box-shadow:0 0 0 2px var(--deep)}
.tl-item.tl-l::before{left:calc(100% + 19px)}
.tl-item.tl-r::before{left:-33px}
.tl-item summary{cursor:pointer; list-style:none; font-family:Georgia,serif; color:var(--deep); font-size:1.02rem; line-height:1.35}
.tl-item summary::-webkit-details-marker{display:none}
.tl-item summary{position:relative; padding-right:26px}
.tl-item summary::after{content:"+"; position:absolute; right:0; top:0; font-weight:bold; color:var(--terracotta); font-size:1.3rem; line-height:1}
.tl-item[open] summary::after{content:"\\2212"}
.tl-year{display:block; font-weight:bold; color:var(--lapis); font-size:.9rem}
.tl-title{display:block}
.tl-item p{margin:8px 0 2px; color:var(--ink); line-height:1.5}
.tl-pic{display:block; width:100%; max-width:240px; aspect-ratio:1/1; object-fit:cover; margin:10px auto 0; border-radius:10px; border:2px solid var(--gold)}
@media (max-width:600px){
  .tl-zig::before{left:14px; margin-left:0}
  .tl-item, .tl-item.tl-l, .tl-item.tl-r{width:auto; margin-left:36px; margin-right:0}
  .tl-item.tl-l::before, .tl-item.tl-r::before{left:-29px}
}
.pyr-wrap, .mm-wrap{max-width:360px; margin:16px auto 0; text-align:center; background:linear-gradient(180deg,#f7ead0,#ead2a0); border:2px solid var(--gold); border-radius:14px; padding:14px; box-sizing:border-box; box-shadow:0 4px 12px rgba(59,36,18,.3)}
.pyr-stage{position:relative; width:320px; height:340px; margin:0 auto; overflow:hidden; border-radius:14px; border:3px double var(--gold);
  background:linear-gradient(180deg,#9fd0e8 0%,#f3dca6 60%,#e0b872 100%); cursor:pointer; box-sizing:content-box}
.pyr-block{position:absolute; height:24px; box-sizing:border-box; border-radius:3px; border:1px solid #8a5a2a;
  background:linear-gradient(180deg,#f0d49c,#c8975a); box-shadow:inset 0 -3px 0 rgba(90,50,20,.2)}
.pyr-move{background:linear-gradient(180deg,#ffe9b0,#e5b56e); border-color:#7a3d12}
.pyr-score{margin:10px 0 0; font-weight:bold; color:var(--deep)}
.pyr-msg{margin:4px 0 0; min-height:1.4em; color:var(--ink)}
.pyr-fact{margin:6px 0 0; min-height:3em; font-style:italic; color:#6b4a2b; line-height:1.4}
.pyr-actions{margin:10px 0 0}
.pyr-btn{font-family:Georgia,serif; font-weight:bold; padding:9px 20px; border-radius:999px; cursor:pointer; color:var(--sand-light); background:linear-gradient(180deg,var(--terracotta),var(--deep)); border:2px solid var(--deep)}
.pyr-btn[disabled]{opacity:.5; cursor:default}

.mm-grid{display:grid; grid-template-columns:repeat(4,1fr); gap:8px}
.mm-card{padding:0; border:none; background:none; cursor:pointer; aspect-ratio:3/4; perspective:600px}
.mm-inner{position:relative; display:block; width:100%; height:100%; transition:transform .45s; transform-style:preserve-3d}
.mm-card.flipped .mm-inner, .mm-card.matched .mm-inner{transform:rotateY(180deg)}
.mm-face{position:absolute; inset:0; border-radius:10px; backface-visibility:hidden; -webkit-backface-visibility:hidden; display:flex; flex-direction:column; align-items:center; justify-content:center; box-sizing:border-box}
.mm-front{background:repeating-linear-gradient(45deg,#7a3d12 0 6px,#a85a2a 6px 12px); border:3px solid var(--gold); box-shadow:inset 0 0 0 3px #2a1608}
.mm-back{transform:rotateY(180deg); background:linear-gradient(180deg,#fff8e6,#f0d9a6); border:3px solid var(--lapis); padding:4px}
.mm-back svg{width:62%; height:auto}
.mm-pic{position:absolute; left:4px; right:4px; top:4px; bottom:20px; width:calc(100% - 8px); height:calc(100% - 24px); object-fit:cover; border-radius:6px}
.mm-back .mm-name{position:absolute; left:4px; right:4px; bottom:4px; background:rgba(255,248,230,.9); border-radius:4px; padding:1px 2px}
.mm-name{font-size:.62rem; font-family:Georgia,serif; color:var(--deep); font-weight:bold; text-align:center; margin-top:2px; line-height:1.1}
.mm-card.matched .mm-back{background:linear-gradient(180deg,#e7f2c8,#b9d68a); border-color:#4f7a2e}
.mm-msg{margin:12px 0 0; min-height:1.4em; color:var(--ink)}
.mm-moves{margin:4px 0 0; font-weight:bold; color:var(--deep)}

.nile-wrap{max-width:560px; margin:16px auto 0; display:flex; flex-wrap:wrap; gap:14px; justify-content:center; align-items:flex-start}
.nile-map{width:300px; flex:0 0 auto; border:3px double var(--gold); border-radius:12px; overflow:hidden; background:#ecd49a}
.nile-map svg{display:block; width:100%; height:auto}
.nile-city{cursor:pointer; outline:none}
.nile-city circle{fill:#8a2a12; stroke:#fff8e6; stroke-width:2; transition:r .15s}
.nile-city:hover circle, .nile-city:focus-visible circle, .nile-city.on circle{fill:#d4a017; stroke:#3b2412}
.nile-city text{font-family:Georgia,serif; font-size:12px; font-weight:bold; fill:#3b2412; paint-order:stroke; stroke:#fff8e6; stroke-width:3px; stroke-linejoin:round}
.nile-info{flex:1 1 220px; min-height:200px; background:linear-gradient(180deg,#f7ead0,#ead2a0); border:2px solid var(--gold); border-radius:12px; padding:14px 16px; box-sizing:border-box; color:var(--ink); line-height:1.5}
.nile-info h3{margin:0 0 6px; font-family:Georgia,serif; color:var(--deep); font-size:1.25rem}
.nile-info p{margin:0}
.nile-pic{display:block; width:100%; max-width:240px; aspect-ratio:1/1; object-fit:cover; border-radius:10px; border:2px solid var(--gold); margin:0 auto 10px}
"""
