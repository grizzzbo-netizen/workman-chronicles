# Project Notes

## Story arcs (for later)
- **Missing crew arc (Book 8 or later):** The six crew of the Sea-Hawk (Khenti, Userhat, Pepi, Hetep, Ankh, Nebamun) are "missing and presumed dead" in Book 7. Plan: they were captured and are held as enslaved servants. Brayden later has to find a way to set them free.
  - Open questions: who holds them (Sinai or Red Sea mining crew, a foreign ship, or an Egyptian official holding them in debt bondage); how they are freed (ransom, court ruling, or the House of the Swallow treasure); and when Brayden and the families learn the truth.
  - Status: on hold. Decided by the user: "we will worry about this later."

## Narrative versions
- Voices: male = voice-04, female = voice-05 (registered in this session; the audition results did not state gender, so the mapping follows the request order. Confirm with the user if in doubt).
- Player: narrator.js loads ../audio/book<N>-<male|female>.mp3 for any book. No code change is needed to add a book; commit the two mp3s.
- Book 1, Book 2, Book 3: complete (male and female mp3s in audio/).
- Book 4: complete. Both voices generated in 39 parts each (narr/book4/male and narr/book4/female, text in narr/book4/part001-039.txt). Joined into audio/book4-male.mp3 and audio/book4-female.mp3.
- Books 5, 6, 7, 8: not started. Deferred by the user ("let's do the other books later"). Each book is about 45 parts per voice. The generate_speech tool allows 10 clips per turn, so each book takes several turns.
- Method: split the book .txt in uploads/ into chunks of about 1,400 characters at line breaks (script in session; output in narr/bookN/partNNN.txt), strip leading "# " from headings, generate each part with generate_speech, then join the parts with cat into audio/bookN-<voice>.mp3.
- Earlier note: Book 3 mp3s returned 404 on GitHub Pages in an earlier check. Recheck after the next push.

## Story inconsistencies to fix
- **Book 1, Nile and Red Sea:** Says the Nile "began to widen before meeting the Red Sea." The Nile does not reach the Red Sea. Fix: the route is Coptos, then east by caravan road to the Red Sea.
- **Book 1, trip length:** Brayden is gone "three days, four at most." That is too short for a trip from Thebes to the Red Sea and the mines.
  - Status: the user said to leave Book 1 as it is (decision recorded). Revisit only if the user asks.
- **Hattie's age:** Book 3 and Book 4 both say "seven months old."
- **Book 7 minor:** Teal'c is "seven" in Book 7 and "six" in Books 1 and 2. This fits Book 5 ("turned seven in the spring"). No change needed.

## Open technical items
- Gods tab detail test (/tmp/gods_test.py) fails at line 18: the crack overlay remains after an Osiris open and Escape close.
- Book 7 story frame glyphs: not visible in the test environment (no hieroglyph font). Confirm on the user's screen.

## Book 8: The Road to the Pyramids (written, pushed 350ebd8)
- Setting: second month of Peret, about one month after Book 7. Trip north by river from Thebes to Abydos, then Memphis and Giza. Return late in the third month of Peret. Harvest (Shemu) is still months away at the end.
- Farm work included: bank repair at the north canal, shaduf watering, bird control, goats and granary, tool care, and the hired family (Khonsu, Tiy, son Mery) who run the farm while the family is away.
- Connor and Briana move to a rented house by the masons' village near Memphis and Giza, with a fig tree. Connor works on clearing sand around old monuments under Amenhotep.
- Munga's story of her daughter Sati (died at nine days old, long ago) is told at Abydos. The children say the names of the six lost men and Sati.
- Smaller stories: Asher and the crocodile, Paisley's shell trade, Teal'c learning masons' marks, Paisley and Nefret, and Brayden's reflection at the pyramids.
- Words: about 11,830 words. There is no length target for Book 8 yet.

### New canon to confirm
- Munga had a daughter, Sati, who died at nine days old, before Brayden's time (her grandfather Bop was present). The story says this was "long ago."
- Briana's pregnancy and miscarriage references were removed from Book 8 at the user's request. Do not add them.
- Connor is Brayden's younger brother (Book 3 gives his age as 27).
- Khonsu, Tiy, and their son Mery are new characters. Bop hired them to run the farm while the family is away (updated per user request).

### Historical flags
- Book 4's pyramid, built in the story's New Kingdom period, is not historically accurate (pyramids were built in the Old and Middle Kingdoms). Book 8 treats the Giza pyramids as old monuments, with restoration and sand clearing.
- Book 8 has no cover image yet; it uses the default home image.

### Open decisions
- Kenadee and Nathan are left out of Book 8, as the user asked.
- Festival: the book visits Abydos without naming a specific festival, which avoids a date claim.

### Book 8 consistency pass (done)
- Fixed: Munga is Brayden's mother (not Brooklyn's). Brooklyn calls Munga "Munga" in dialogue, not "Mother." Briana refers to "Munga's cooking."
- Ages checked: Teal'c 7, Paisley 7 (twin), Asher 5, Hattie walking, Connor 27, Brooklyn 30, Munga 60.
- Crew count: six lost men (Khenti, Userhat, Pepi, Hetep, Ankh, Nebamun).
- Unresolved: Brooklyn's and Munga's ages are new to the books (ages not stated in Books 1-7).

### Book 8 ages and art (updated)
- Munga is 58 and Brooklyn is 31 (user's correction; text updated).
- Book 8 cover: images/cover-book8.jpg (Abydos ridge, pilgrims, sycamore). Generated and matched to the other covers.
- Book 8 story background: images/book8-abydos.jpg (green riverbank with lotus, palms, garlands, temple gate). Generated.

### Megan (user correction)
- Megan is Munga and Bop's eldest daughter (Brayden's sister), age 35. She lives in a city not far from Thebes and does not come on the Book 8 trip. She sends a letter in Book 8, Part Two.

## Book 5 consistency review (not yet fixed; awaiting user decision)
- Hattie's age: Book 5 Part One says "eleven months old." Book 4 ends with her at eight months, and Book 5 is about five months later, so she should be about thirteen months. Suggest changing to "thirteen months old."
- Bop's spectacles (Book 5, Part Two): spectacles are anachronistic for New Kingdom Egypt. Suggest replacing with squinting or holding the papyrus close to the light.
- Name clash: the scribe Mery (Book 5, the copper map) shares a name with Khonsu and Tiy's son Mery (Book 8). Also Meryre is a crew member in Book 6. Suggest renaming the Book 5 scribe or the Book 8 son.
- Book 7 Asher age: Book 7 calls Asher "four years old." Books 5 and 6 say he is five. Suggest changing Book 7 to five.
- Book 4 Part 34 calls Teal'c "six-year-old." Book 5 says he turned seven in the spring, which can fit if the birthday came after Book 4. No change needed unless the user wants one.
- Otherwise Book 5 agrees with Books 1 to 4 on Asher's age, the guinea fowl and River, Brooklyn's coop, Bop's cough, and Brayden's copper trips.
