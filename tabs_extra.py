"""Extra home-page tabs: Egyptian Gods (stone tablets) and a Coloring Page tab."""
import html

# (slug, name, epithet, domain, symbols, family, worshipped at, facts)
GODS = [
    ("ra", "Ra (Re)", "The Sun King", "Sun, creation, kingship",
     "Solar disk, falcon, obelisk", "Son of Atum; father of the pharaohs", "Heliopolis",
     ["Each night Ra sailed his boat through the underworld, and each morning he was reborn in the east.",
      "Pharaohs were called 'Sons of Ra' to show that they ruled with the sun god's power.",
      "Ra was often shown as a man with a falcon head crowned by the sun disk."]),
    ("amun", "Amun", "The Hidden One", "Air, wind, hidden power; king of the gods",
     "Two tall plumes, ram, ankh", "Joined with Ra as Amun-Ra; husband of Mut", "Karnak, Thebes",
     ["Amun was a little-known local god of Thebes until his city rose to power in the New Kingdom.",
      "Amun-Ra became the chief god of Egypt, and his temple at Karnak was the largest in the land.",
      "He was shown as a man with a crown of two tall feathers, or as a ram."]),
    ("ptah", "Ptah", "Lord of Truth and Craft", "Creation by thought and word, craftsmen",
     "Mummy wrapping, was-scepter, green skin", "Husband of Sekhmet; father of Nefertum", "Memphis",
     ["Ptah was said to have created the world by speaking the names of things.",
      "He was the patron of builders, sculptors, and craftsmen.",
      "He often appears as a mummy with a tight skullcap and green skin."]),
    ("atum", "Atum", "The Complete One", "Creation, the setting sun",
     "Double crown, lion, snake", "Father of Shu and Tefnut", "Heliopolis",
     ["Atum was the first god, who rose from the waters of chaos on a mound of earth.",
      "He created the first pair of gods, Shu and Tefnut, by spitting or sneezing them out.",
      "He is linked to the evening sun, the old king of the gods before Ra."]),
    ("osiris", "Osiris", "Lord of the Dead", "Underworld, fertility, the Nile flood",
     "Atef crown, crook and flail, green skin", "Husband of Isis; father of Horus", "Abydos",
     ["Set killed Osiris and cut his body into pieces, which Isis gathered back together.",
      "Osiris judged the dead in the Hall of Two Truths and granted eternal life to those found true.",
      "His green skin stood for rebirth and the green crops that grew along the Nile."]),
    ("isis", "Isis", "Queen of Magic", "Magic, healing, motherhood, protection",
     "Throne headdress, cow horns with sun disk, ankh", "Sister and wife of Osiris; mother of Horus", "Philae, throughout Egypt",
     ["Isis used magic and clever words to bring Osiris back to life and conceive their son Horus.",
      "She protected children and healed people who were bitten by snakes or scorpions.",
      "Her worship spread across the Roman world, and she was one of the most popular goddesses in Egypt."]),
    ("horus", "Horus", "The Falcon in the Sky", "Sky, kingship, protection",
     "Falcon, Eye of Horus, double crown", "Son of Osiris and Isis", "Edfu, Behdet",
     ["Horus fought Set for the throne of Egypt to avenge his father, Osiris.",
      "The living pharaoh was seen as the earthly Horus.",
      "The Eye of Horus was a symbol of healing and protection, and was used as an amulet."]),
    ("set", "Set (Seth)", "Lord of Chaos and the Desert", "Desert, storms, foreigners, strength",
     "The 'Set animal' with a curved snout and square ears", "Brother of Osiris and Isis; husband of Nephthys", "Ombos, Avaris",
     ["Set murdered his brother Osiris, and then fought Horus for the throne.",
      "Yet Set also defended Ra's sun boat from the serpent Apep every night.",
      "Set was worshipped as a strong god in some parts of Egypt, and especially by the Hyksos kings."]),
    ("anubis", "Anubis", "Guardian of the Dead", "Mummification, cemeteries, guiding souls",
     "Black jackal, flail, mummy wrappings", "Son of Nephthys (or of Ra); guardian of Osiris's tomb", "Cynopolis, Saqqara",
     ["Anubis prepared bodies for mummification and guarded tombs and cemeteries.",
      "He weighed each dead person's heart against the feather of Maat.",
      "The jackal was a common sight in the desert edge where graves were dug."]),
    ("thoth", "Thoth", "Scribe of the Gods", "Writing, wisdom, the moon, magic",
     "Ibis head, scribe's palette, crescent moon", "Husband of Ma'at (in some myths)", "Hermopolis",
     ["Thoth invented writing and hieroglyphs, and was the patron of scribes.",
      "He recorded the outcome of the weighing of the heart in the afterlife.",
      "He was shown as an ibis or as a baboon, and he was connected with the moon."]),
    ("hathor", "Hathor", "Lady of the Sycamore", "Love, music, dance, joy, motherhood",
     "Cow horns with sun disk, sistrum, menat necklace", "Wife of Horus; mother of Ihy", "Dendera, Serabit el-Khadim",
     ["Hathor was the goddess of joy, music, and dancing, and was often shown with a musical instrument called a sistrum.",
      "She welcomed the dead into the afterlife as a tree goddess, pouring out cool water and fruit.",
      "Women and miners in the Sinai desert prayed to her for protection."]),
    ("bastet", "Bastet", "The Lady of Bubastis", "Home, protection, joy, childbirth",
     "Cat head, sistrum, basket", "Daughter of Ra or Ptah; sometimes the 'Eye of Ra'", "Bubastis",
     ["Bastet was first shown as a lioness, and later as a gentle cat.",
      "Cats were honored, and great numbers of them were mummified as offerings to her.",
      "She protected the home and the family from evil spirits."]),
    ("sekhmet", "Sekhmet", "The Powerful One", "War, plague, healing",
     "Lioness head, sun disk, ankh", "Wife of Ptah; mother of Nefertum", "Memphis, Thebes",
     ["Sekhmet was Ra's fiery eye, sent to punish humans who had rebelled against him.",
      "Ra tricked her by coloring beer red, and she drank until she fell asleep and forgot her anger.",
      "Her priests were also doctors, and they believed she could bring disease or cure it."]),
    ("sobek", "Sobek", "Lord of the Crocodiles", "The Nile, fertility, power, protection",
     "Crocodile head, plumed crown, sun disk", "Son of Neith; husband of Hathor in some myths", "Kom Ombo, Faiyum",
     ["Sobek was the god of the Nile's dangers and its fertility, and crocodiles were sacred to him.",
      "At Kom Ombo, priests kept sacred crocodiles, which were fed and decorated with jewelry.",
      "Pharaohs were sometimes shown with Sobek's power to protect them on the river."]),
    ("khnum", "Khnum", "The Potter", "Creation of humans, the source of the Nile",
     "Ram head, potter's wheel, ankh", "Husband of Satis and Anuket", "Elephantine, Esna",
     ["Khnum shaped the bodies of humans and their children from clay on his potter's wheel.",
      "He was the guardian of the source of the Nile, which was thought to lie near the first cataract.",
      "He was shown as a ram-headed man, a symbol of strength and life."]),
    ("nut", "Nut", "Mother of the Stars", "Sky, stars, the cycle of day and night",
     "Star-covered body arched over the earth", "Wife of Geb; mother of Osiris, Isis, Set, and Nephthys", "Heliopolis, Dendera",
     ["Nut arched over the earth, and the stars were painted on her body.",
      "Every evening she swallowed the sun, and every morning she gave birth to it again.",
      "Her children were the great gods of the Osirian myth."]),
    ("geb", "Geb", "Father of the Earth", "Earth, plants, earthquakes",
     "Goose, a man lying on the earth", "Husband of Nut; father of Osiris, Isis, Set, and Nephthys", "Heliopolis",
     ["Geb was the god of the earth, and the green plants that grew on it.",
      "Egyptians said that his laughter caused earthquakes.",
      "He was often shown as a man lying under the arched body of Nut, the sky."]),
    ("shu", "Shu", "Lord of the Air", "Air, sunlight, holding up the sky",
     "Ostrich feather on his head", "Son of Atum; husband of Tefnut; father of Geb and Nut", "Heliopolis",
     ["Shu lifted Nut the sky high above Geb, the earth, to separate them.",
      "He was the god of the air we breathe and of the light that fills the world.",
      "He was shown as a man with an ostrich feather in his hair."]),
    ("tefnut", "Tefnut", "The Lady of Moisture", "Rain, dew, moisture",
     "Lioness head, sun disk", "Daughter of Atum; wife of Shu; mother of Geb and Nut", "Heliopolis",
     ["Tefnut was the goddess of moisture, rain, and dew.",
      "She was created together with her twin brother, Shu, by the god Atum.",
      "Her lioness form shows her fierce power, like the desert wind."]),
    ("maat", "Maat", "Goddess of Truth", "Truth, justice, order, balance",
     "Ostrich feather", "Daughter of Ra; wife of Thoth in some myths", "Throughout Egypt",
     ["Maat stood for truth, justice, and the order of the universe.",
      "Her feather was placed on one side of a scale, opposite the heart of the dead.",
      "Pharaohs were expected to rule with Maat, keeping the balance of the kingdom."]),
    ("bes", "Bes", "The Protector of Home", "Households, childbirth, music, dance",
     "Bearded dwarf face, lion's mane, feathered crown", "Husband of Beset; protector of women and children", "Throughout Egypt, popular with ordinary people",
     ["Bes was a grotesque and cheerful god, who frightened away evil spirits.",
      "Women gave birth with his image close by, and children played with his amulets.",
      "He was popular with ordinary families, not only with priests."]),
    ("taweret", "Taweret", "The Great One", "Childbirth, fertility, protection of mothers",
     "Pregnant hippopotamus body, crocodile tail, lion's legs", "Companion of Bes", "Throughout Egypt",
     ["Taweret was a hippopotamus goddess who protected women in childbirth.",
      "Her body combined the hippo, lion, and crocodile, the most dangerous animals of the Nile.",
      "Women kept her amulets and figures in their homes."]),
    ("nephthys", "Nephthys", "Lady of the House", "Mourning, the dead, protection",
     "Basket of rulership on her head", "Sister of Isis; wife of Set; mother of Anubis (in some myths)", "Throughout Egypt",
     ["Nephthys helped her sister Isis mourn and protect the body of Osiris.",
      "She was a goddess of the dead and of the protection of tombs.",
      "She was often shown with Isis, standing at the head and foot of the king's coffin."]),
    ("min", "Min", "Lord of the Desert Roads", "Fertility, harvest, desert travel",
     "Raised flail arm, tall feathered crown", "Partner of Isis in some local traditions", "Coptos, Akhmim",
     ["Min was a god of fertility and of the harvest, and he was worshipped at festivals with lettuce, which was thought to help fertility.",
      "He protected travelers in the eastern desert, where mines and quarries were.",
      "He was shown as a man with a tall crown and one arm raised high."]),
    ("neith", "Neith", "Mother Who Gave Birth to Ra", "War, hunting, weaving, wisdom",
     "Red crown of Lower Egypt, bow and arrows, shield with crossed arrows", "Mother of Sobek and sometimes of Ra", "Sais",
     ["Neith was one of the oldest Egyptian goddesses, and her temple at Sais was very important.",
      "She was a warrior goddess, but also the patron of weavers and of wisdom.",
      "The Greeks later identified her with Athena."]),
    ("khonsu", "Khonsu", "Traveler, Moon God", "The moon, healing, time",
     "Crescent moon, side lock of youth, mummy wrappings", "Son of Amun and Mut", "Karnak, Thebes",
     ["Khonsu was the moon god, who traveled across the sky each night.",
      "He was a god of healing, and people asked him to cure illnesses.",
      "He was shown as a young man with a side-lock of youth and the moon disk on his head."]),
    ("mut", "Mut", "The Great Mother", "Motherhood, the sky, royal power",
     "Vulture headdress, double crown", "Wife of Amun; mother of Khonsu", "Karnak, Thebes",
     ["Mut was called 'the Great Mother' and the queen of the gods.",
      "Her temple at Karnak had a sacred lake, and her statues were common in the Theban temples.",
      "She was shown as a woman wearing the vulture headdress with the double crown."]),
    ("wadjet", "Wadjet", "The Green One", "Protection of Lower Egypt",
     "Cobra, the uraeus on the pharaoh's crown", "Partner of Nekhbet", "Buto (Tell el-Fara'in)",
     ["Wadjet was the cobra goddess who protected Lower Egypt, the north.",
      "A cobra, called the uraeus, rose from the front of every pharaoh's crown to show her protection.",
      "Her name means 'the green one', and her city was Buto in the Delta."]),
    ("nekhbet", "Nekhbet", "The White Vulture", "Protection of Upper Egypt",
     "Vulture with spread wings", "Partner of Wadjet", "Nekhen (Hierakonpolis), el-Kab",
     ["Nekhbet was the vulture goddess who protected Upper Egypt, the south.",
      "She was shown together with Wadjet, the cobra, on the pharaoh's crown.",
      "Her city, el-Kab, was one of the oldest and most important in southern Egypt."]),
    ("hapi", "Hapi", "The Spirit of the Flood", "The annual Nile flood, fertility, abundance",
     "Full belly, plants of the Nile, offerings", "Partner of the goddesses of Upper and Lower Egypt", "Throughout the Nile valley",
     ["Hapi was the god of the Nile flood, which brought rich silt to the fields every year.",
      "He was shown as a man with a large belly and drooping breasts, a sign of fertility and plenty.",
      "Pharaohs made offerings to Hapi to ask for a good flood and a good harvest."]),
]


def _tablet_button(slug, name, epithet):
    return (
        f'<button class="tablet" type="button" data-god="{slug}" aria-label="Open {html.escape(name)}">'
        f'<span class="tablet-art"><img src="images/gods/{slug}.jpg" alt="" loading="lazy" '
        f'onerror="this.style.visibility=\'hidden\'"></span>'
        f'<span class="tablet-name">{html.escape(name)}</span>'
        f'<span class="tablet-epithet">{html.escape(epithet)}</span></button>'
    )


def _god_detail(slug, name, epithet, domain, symbols, family, center, facts):
    items = "".join(f"<li>{html.escape(f)}</li>" for f in facts)
    return (
        f'<div id="god-{slug}" hidden>'
        f'<img class="god-big" src="images/gods/{slug}.jpg" alt="Image of {html.escape(name)}" onerror="this.style.display=\'none\'">'
        f'<h3>{html.escape(name)}</h3>'
        f'<p class="god-epithet">{html.escape(epithet)}</p>'
        f'<dl class="god-facts">'
        f'<dt>Domain</dt><dd>{html.escape(domain)}</dd>'
        f'<dt>Symbols</dt><dd>{html.escape(symbols)}</dd>'
        f'<dt>Family</dt><dd>{html.escape(family)}</dd>'
        f'<dt>Worshipped at</dt><dd>{html.escape(center)}</dd>'
        f'</dl>'
        f'<h4>Did you know?</h4><ul class="god-list">{items}</ul>'
        f'</div>'
    )


def gods_tab_html():
    tablets = "".join(_tablet_button(s, n, e) for s, n, e, *_ in GODS)
    details = "".join(_god_detail(*g) for g in GODS)
    return (
        '<section class="tab-panel" id="tab-gods" hidden>'
        '<div class="intro"><h2 class="tab-h">The Egyptian Gods</h2>'
        '<p>Tap a stone tablet to read about a god: the pictures, the symbols, and some facts '
        'about the gods the Workman family prayed to.</p></div>'
        f'<div class="tablet-grid">{tablets}</div>'
        f'<div class="god-store" hidden>{details}</div>'
        '<div id="god-modal" class="god-modal" hidden role="dialog" aria-modal="true" aria-label="God details">'
        '<div class="god-modal-panel tablet-stone">'
        '<button id="god-close" class="god-close" type="button" aria-label="Close">&times;</button>'
        '<div id="god-modal-body"></div></div></div>'
        '</section>'
    )


# ---- Coloring page ----
PALETTE = [("#e7c15a", "Gold"), ("#c8642c", "Terracotta"), ("#1f4e8c", "Lapis blue"), ("#2f8f83", "Turquoise"),
           ("#4f7a2e", "Papyrus green"), ("#f5ecd2", "Linen white"), ("#7a3b1e", "Brown"), ("#2b2118", "Black")]

PICTURES = [
    ("scarab", "Scarab beetle", """
<svg viewBox="0 0 400 400" class="color-svg" role="img" aria-label="Scarab beetle">
  <circle class="region" data-r="sun" cx="200" cy="60" r="36"/>
  <path class="region" data-r="wingL" d="M160 150 Q118 172 128 242 Q152 232 166 200 Z"/>
  <path class="region" data-r="wingR" d="M240 150 Q282 172 272 242 Q248 232 234 200 Z"/>
  <ellipse class="region" data-r="body" cx="200" cy="222" rx="58" ry="78"/>
  <circle class="region" data-r="head" cx="200" cy="140" r="26"/>
  <g class="lines" fill="none" stroke="#2b2118" stroke-width="4" stroke-linecap="round">
    <path d="M200 146 V300"/><path d="M190 180 L140 178"/><path d="M210 180 L260 178"/>
    <path d="M150 230 L110 240"/><path d="M250 230 L290 240"/><path d="M152 290 L120 320"/><path d="M248 290 L280 320"/>
  </g>
</svg>"""),
    ("eye", "Eye of Horus", """
<svg viewBox="0 0 400 400" class="color-svg" role="img" aria-label="Eye of Horus">
  <path class="region" data-r="brow" d="M100 140 Q200 80 300 140 L290 156 Q200 110 110 156 Z"/>
  <ellipse class="region" data-r="eye" cx="200" cy="200" rx="90" ry="50"/>
  <circle class="region" data-r="iris" cx="200" cy="200" r="28"/>
  <path class="region" data-r="cheek" d="M200 255 L186 330 Q200 344 214 330 Z"/>
  <path class="region" data-r="spiral" d="M120 230 Q120 300 170 300 Q180 290 166 280 Q140 276 140 240 Z"/>
  <path class="region" data-r="spiralR" d="M280 230 Q280 300 230 300 Q220 290 234 280 Q260 276 260 240 Z"/>
</svg>"""),
    ("ankh", "Ankh", """
<svg viewBox="0 0 400 400" class="color-svg" role="img" aria-label="Ankh">
  <path class="region" data-r="loop" fill-rule="evenodd" d="M200 60 a60 60 0 1 0 0.1 0 Z M200 88 a32 32 0 1 1 -0.1 0 Z"/>
  <rect class="region" data-r="bar" x="150" y="170" width="100" height="22" rx="6"/>
  <rect class="region" data-r="stem" x="189" y="190" width="22" height="150" rx="6"/>
</svg>"""),
    ("lotus", "Lotus flower", """
<svg viewBox="0 0 400 400" class="color-svg" role="img" aria-label="Lotus flower">
  <path class="region" data-r="petalL" d="M200 230 Q140 200 150 130 Q190 160 200 230 Z"/>
  <path class="region" data-r="petalR" d="M200 230 Q260 200 250 130 Q210 160 200 230 Z"/>
  <path class="region" data-r="petalM" d="M200 230 Q176 170 200 90 Q224 170 200 230 Z"/>
  <path class="region" data-r="water" d="M110 250 Q200 280 290 250 L270 290 Q200 306 130 290 Z"/>
  <path class="region" data-r="leaf" d="M300 280 Q330 240 360 260 Q330 290 300 280 Z"/>
  <path class="region" data-r="leafL" d="M100 280 Q70 240 40 260 Q70 290 100 280 Z"/>
</svg>"""),
]


def coloring_tab_html():
    tabs = "".join(
        f'<button class="pic-btn{" active" if i == 0 else ""}" type="button" data-pic="{slug}">{html.escape(label)}</button>'
        for i, (slug, label, _) in enumerate(PICTURES))
    pics = "".join(
        f'<div class="pic" data-pic="{slug}"{"" if i == 0 else " hidden"}>{svg}</div>'
        for i, (slug, _, svg) in enumerate(PICTURES))
    swatches = "".join(
        f'<button class="swatch{" on" if i == 0 else ""}" type="button" data-color="{c}" '
        f'style="background:{c}" aria-label="{html.escape(n)}" title="{html.escape(n)}"></button>'
        for i, (c, n) in enumerate(PALETTE))
    return (
        '<section class="tab-panel" id="tab-coloring" hidden>'
        '<div class="intro"><h2 class="tab-h">Coloring Page</h2>'
        '<p>Pick a color, then tap any part of the picture to paint it. Try the scarab, the Eye of Horus, the ankh, or the lotus.</p></div>'
        f'<div class="pic-tabs">{tabs}</div>'
        f'<div class="palette">{swatches}</div>'
        f'<div class="color-stage">{pics}</div>'
        '<div class="color-actions"><button id="color-reset" type="button">Start over</button></div>'
        '</section>'
    )


EXTRA_CSS = """
.tablet-grid{display:grid; grid-template-columns:repeat(auto-fill,minmax(150px,1fr)); gap:18px; margin-top:18px}
.tablet{display:flex; flex-direction:column; align-items:center; text-align:center; padding:12px 10px 14px; cursor:pointer; color:var(--ink);
  background:linear-gradient(180deg,#f3e2b8,#e2c48a 70%,#d6b274); border:3px solid var(--gold); border-radius:90px 90px 12px 12px / 56px 56px 12px 12px;
  box-shadow:inset 0 0 14px rgba(120,70,30,.25), 0 6px 12px rgba(59,36,18,.3); transition:transform .15s}
.tablet:hover, .tablet:focus-visible{transform:translateY(-4px)}
.tablet-art{display:block; width:100%; aspect-ratio:1/1; border-radius:50%; overflow:hidden; border:2px solid var(--lapis); background:#c79a5a}
.tablet-art img{width:100%; height:100%; object-fit:cover; display:block}
.tablet-name{display:block; margin-top:8px; font-family:Georgia,serif; font-weight:bold; color:var(--deep); font-size:1.02rem}
.tablet-epithet{display:block; font-size:.78rem; font-style:italic; color:#6b4a2b; margin-top:2px; line-height:1.25}
.god-modal{position:fixed; inset:0; z-index:50; background:rgba(40,25,12,.7); display:flex; align-items:center; justify-content:center; padding:12px; box-sizing:border-box}
.god-modal[hidden]{display:none}
.crack-overlay{position:fixed; inset:0; z-index:60; background:rgba(40,25,12,.82); display:flex; align-items:center; justify-content:center}
.crack-tablet{position:relative; width:min(300px,70vw); aspect-ratio:3/4; border-radius:150px 150px 14px 14px / 110px 110px 14px 14px; border:4px solid var(--gold); background:#c79a5a; box-shadow:0 0 40px rgba(240,200,110,.35)}
.crack-half{position:absolute; inset:0; overflow:hidden; border-radius:inherit; transition:transform .75s ease-in, opacity .75s ease-in}
.crack-half img{width:100%; height:100%; object-fit:cover; display:block}
.crack-l{clip-path:polygon(0 0, 52% 0, 46% 18%, 55% 32%, 44% 48%, 54% 64%, 46% 80%, 52% 100%, 0 100%)}
.crack-r{clip-path:polygon(52% 0, 100% 0, 100% 100%, 52% 100%, 46% 80%, 54% 64%, 44% 48%, 55% 32%, 46% 18%)}
.crack-line{position:absolute; inset:0; width:100%; height:100%; overflow:visible; opacity:0}
.crack-line polyline{fill:none; stroke:#2a1608; stroke-width:2.5; stroke-linejoin:round; stroke-linecap:round; vector-effect:non-scaling-stroke}
.crack-overlay.shake .crack-tablet{animation:crackShake .35s linear}
.crack-overlay.shake .crack-line{opacity:1; transition:opacity .2s}
.crack-overlay.split .crack-l{transform:translate(-46px,18px) rotate(-9deg); opacity:0}
.crack-overlay.split .crack-r{transform:translate(46px,18px) rotate(9deg); opacity:0}
.crack-overlay.split .crack-line{opacity:0; transition:opacity .2s}
.crack-overlay.split .crack-tablet{transition:opacity .75s ease-in; opacity:.6}
@keyframes crackShake{0%,100%{transform:translate(0,0)} 20%{transform:translate(-6px,2px) rotate(-1deg)} 40%{transform:translate(6px,-2px) rotate(1deg)} 60%{transform:translate(-4px,1px)} 80%{transform:translate(4px,-1px)}}
@media (prefers-reduced-motion: reduce){ .crack-half{transition:none} .crack-overlay.shake .crack-tablet{animation:none} }
.god-modal-panel{position:relative; width:min(640px,100%); max-height:92vh; overflow-y:auto; box-sizing:border-box; padding:22px 24px;
  background:linear-gradient(180deg,#f7ead0,#ead2a0); border:4px double var(--gold); border-radius:18px; box-shadow:0 14px 30px rgba(0,0,0,.45)}
.god-close{position:absolute; top:8px; right:12px; font-size:1.8rem; line-height:1; background:none; border:none; color:var(--deep); cursor:pointer}
.god-big{display:block; width:100%; height:auto; aspect-ratio:1/1; object-fit:contain; background:#c79a5a; border-radius:12px; border:2px solid var(--gold); margin-bottom:12px}
.god-modal h3{margin:0; font-family:Georgia,serif; color:var(--deep); font-size:1.6rem}
.god-epithet{margin:2px 0 10px; font-style:italic; color:var(--terracotta)}
.god-facts{display:grid; grid-template-columns:auto 1fr; gap:4px 12px; margin:0 0 10px; font-size:.95rem; color:var(--ink)}
.god-facts dt{font-weight:bold; color:var(--lapis)}
.god-facts dd{margin:0}
.god-modal h4{margin:12px 0 4px; color:var(--deep)}
.god-list{margin:0; padding-left:20px; color:var(--ink); line-height:1.5}
.pic-tabs, .palette{display:flex; flex-wrap:wrap; justify-content:center; gap:8px; margin:14px 0 6px}
.pic-btn{font-family:Georgia,serif; font-weight:bold; padding:8px 14px; border-radius:999px; cursor:pointer; color:var(--deep); background:#f6ead0; border:2px solid var(--terracotta)}
.pic-btn.active{background:linear-gradient(180deg,var(--terracotta),var(--deep)); color:var(--sand-light)}
.swatch{width:36px; height:36px; border-radius:50%; border:3px solid #fff; box-shadow:0 2px 6px rgba(0,0,0,.35); cursor:pointer}
.swatch.on{outline:3px solid var(--deep); outline-offset:2px}
.color-stage{max-width:460px; margin:10px auto 0; background:#fffaf0; border:3px double var(--gold); border-radius:14px; padding:12px}
.color-svg{display:block; width:100%; height:auto}
.color-svg .region{fill:#fffdf6; stroke:#2b2118; stroke-width:4; stroke-linejoin:round; cursor:pointer}
.color-svg .region:hover{opacity:.85}
.color-actions{text-align:center; margin-top:12px}
#color-reset{font-family:Georgia,serif; font-weight:bold; padding:8px 18px; border-radius:999px; cursor:pointer; color:var(--sand-light); background:linear-gradient(180deg,var(--terracotta),var(--deep)); border:2px solid var(--gold)}
"""


# ---- Guess the Animal ----
ANIMALS = [
    ("Cat", "I was sacred to the goddess Bastet. Families kept me to guard the home from mice and snakes.",
     "Cats were mummified by the hundreds of thousands as offerings to Bastet."),
    ("Falcon", "The sky god Horus took my shape. Pharaohs were said to be his living form.",
     "Horus is often shown as a man with a falcon's head."),
    ("Ibis", "The scribe-god Thoth had my head. I was linked to writing and the moon.",
     "Ibis mummies were made in huge numbers and placed in tombs at Saqqara."),
    ("Crocodile", "The god Sobek had my head. I lived in the Nile and was honored at Kom Ombo.",
     "At Kom Ombo, priests kept sacred crocodiles and fed them special meals."),
    ("Hippopotamus", "Taweret, the protector of mothers in childbirth, had my body.",
     "Hippos were feared in the Nile marshes, but Taweret kept mothers safe from harm."),
    ("Lion", "The fierce goddess Sekhmet had my head. Pharaohs were shown hunting lions to show their strength.",
     "The Great Sphinx at Giza has the body of a lion and the head of a king."),
    ("Jackal", "I was the animal of Anubis, guardian of cemeteries. You could see me at the edge of the desert.",
     "Jackals often came near cemeteries, so Egyptians connected them with the dead."),
    ("Scarab beetle", "I rolled a ball of dung across the sand. I was a symbol of the sun rising each morning.",
     "The god Khepri, who rolled the sun across the sky, was shown with a scarab's head."),
    ("Vulture", "The vulture goddess Nekhbet protected Upper Egypt. My spread wings were a symbol of protection.",
     "Pharaohs were often shown with the vulture wings of Nekhbet over their heads."),
    ("Cobra", "The goddess Wadjet took my shape. A cobra on the pharaoh's crown showed protection.",
     "The rearing cobra on a pharaoh's crown is called the uraeus."),
    ("Ram", "The creator god Khnum had my head. He shaped people from clay on his potter's wheel.",
     "Amun, the king of the gods, was also often shown as a ram."),
    ("Baboon", "Thoth, the god of wisdom, was sometimes shown as one of us. We were thought to greet the sunrise.",
     "Egyptians believed baboons welcomed the sun each morning with their calls."),
    ("Gazelle", "I grazed on the desert edge and ran fast across the sand. Hunters chased me in the hills.",
     "Gazelles appear often in tomb paintings, showing the hunts of the desert."),
    ("Donkey", "I carried loads of grain, water, and stone for farmers and builders in the Nile valley.",
     "Donkeys were important pack animals for moving goods across Egypt."),
    ("Bull", "The sacred Apis bull of Memphis was honored as a living form of the god Ptah.",
     "When an Apis bull died, it was mummified with great ceremony and buried in a special tomb."),
    ("Goose", "The earth god Geb was linked with me. I was a symbol of the sun and of new life.",
     "Geese were kept on farms and painted in tombs, and the Nile goose was a symbol of the sun."),
    ("Scorpion", "The goddess Serket guarded people against my sting. Families used charms to keep me away.",
     "Scorpion amulets and spells protected people from stings, especially children."),
    ("Frog", "The goddess Heqet, who helped women give birth, had my shape. I stood for new life.",
     "Frogs were a symbol of rebirth because they appeared after the Nile flood."),
    ("Nile catfish", "I swim in the Nile with whiskers like a cat. Families caught me for food.",
     "Fish from the Nile were an important part of the daily meals of ordinary Egyptians."),
    ("Heron", "I stood in the marshes on one leg, watching for fish. I was painted in tomb pictures.",
     "The benu bird, linked with the sun, was often shown as a heron."),
]


ANIMAL_SLUGS = ["cat", "falcon", "ibis", "crocodile", "hippopotamus", "lion", "jackal", "scarab", "vulture", "cobra",
                "ram", "baboon", "gazelle", "donkey", "bull", "goose", "scorpion", "frog", "catfish", "heron"]


def animals_tab_html():
    data = []
    for (name, clue, fact), slug in zip(ANIMALS, ANIMAL_SLUGS):
        data.append(f'<div class="animal-data" data-name="{html.escape(name)}" data-slug="{slug}" '
                    f'data-clue="{html.escape(clue)}" data-fact="{html.escape(fact)}" hidden></div>')
    return (
        '<section class="tab-panel" id="tab-animals" hidden>'
        '<div class="intro"><h2 class="tab-h">Guess the Animal</h2>'
        '<p>Read the clue and pick the animal from ancient Egypt that it describes. Then learn a fact about it.</p></div>'
        '<div class="animal-quiz" id="animal-quiz">'
        '<p class="quiz-progress" id="quiz-progress"></p>'
        '<p class="quiz-clue" id="quiz-clue"></p>'
        '<div class="quiz-options" id="quiz-options"></div>'
        '<p class="quiz-feedback" id="quiz-feedback" role="status"></p>'
        '<div class="quiz-actions"><button id="quiz-next" type="button" hidden>Next</button></div>'
        '</div>'
        + "".join(data) +
        '</section>'
    )


ANIMAL_CSS = """
.animal-quiz{max-width:560px; margin:18px auto 0; background:linear-gradient(180deg,#f7ead0,#ead2a0); border:4px double var(--gold); border-radius:16px; padding:20px 22px; text-align:center; box-shadow:0 10px 22px rgba(59,36,18,.3)}
.quiz-progress{margin:0; font-weight:bold; color:var(--lapis); letter-spacing:.08em; text-transform:uppercase; font-size:.85rem}
.quiz-clue{font-size:1.2rem; color:var(--deep); line-height:1.5; margin:12px 0 16px; font-family:Georgia,serif}
.quiz-options{display:grid; grid-template-columns:1fr 1fr; gap:10px; max-width:520px; margin:0 auto}
.quiz-options button{font-family:Georgia,serif; font-weight:bold; font-size:1.02rem; padding:6px; border-radius:14px; cursor:pointer; color:var(--deep); background:#fffaf0; border:3px solid var(--terracotta); display:flex; align-items:center; justify-content:center}
.quiz-options button img{width:100%; height:auto; aspect-ratio:1/1; object-fit:cover; border-radius:10px; display:block}
.quiz-options button:hover:not([disabled]){background:#f3e2b8}
.quiz-options button.right{background:#4f7a2e; color:#fff8e6; border-color:#2f5a1e}
.quiz-options button.wrong{background:#8a2a12; color:#fff8e6; border-color:#5a1a0a}
.quiz-options button[disabled]{cursor:default}
.quiz-feedback{min-height:3.2em; margin:14px 0 6px; color:var(--ink); line-height:1.45}
.quiz-actions button{font-family:Georgia,serif; font-weight:bold; font-size:1rem; color:var(--sand-light); background:linear-gradient(180deg,var(--terracotta),var(--deep)); border:2px solid var(--gold); border-radius:999px; padding:8px 22px; cursor:pointer}
.quiz-actions button[hidden]{display:none}
@media (max-width:600px){ .quiz-options{grid-template-columns:1fr} .quiz-clue{font-size:1.05rem} }
"""
