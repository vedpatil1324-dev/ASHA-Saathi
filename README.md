# ASHA Saathi

**A voice-first assistant for ASHA health workers.** Saathi listens to a home visit in the family's own language, fills the government forms on its own, tells the ASHA what to ask next, and answers her doubts from official guidelines. She checks a short form and taps once to save and share.

Built for **Build for Bharat 2026 · Wispr Flow × Scaler**, Round 2, theme **Healthcare access**, by **Team Ektara**: Ved Ramchandra Patil, Parv Singhal and Dhwani Jain.

**Most health apps are built for one patient. ASHA Saathi is built for the health worker who looks after a whole village.** India has more than 10.40 lakh ASHAs. Each visit means questions to remember, forms on several government portals, and incentives she has to track herself. Saathi lets her just talk with the family and does the paperwork from the conversation.

- **Code:** https://github.com/vedpatil1324-dev/ASHA-Saathi
- **Run it:** `docker compose up --build`, then open http://localhost:3000 (no keys needed)
- **Pitch deck (PDF, 30 pages):** [docs/ASHA_Saathi_Pitch_Deck_Team_Ektara.pdf](docs/ASHA_Saathi_Pitch_Deck_Team_Ektara.pdf)
- **Demo video:** [YouTube link to be added]

## Submission materials

| What | Where | Notes |
|---|---|---|
| Code | this repository | Starts with one command, no secret keys. `.env.example` lists the optional key. |
| Pitch deck | [docs/ASHA_Saathi_Pitch_Deck_Team_Ektara.pdf](docs/ASHA_Saathi_Pitch_Deck_Team_Ektara.pdf) | 30 pages, under 10 MB, text is selectable. Also editable in our Figma file on the page "Pitch deck · Round 2". |
| Demo video | YouTube (link to be added) | Under 3 minutes: a 40-second intro, then the working app. |
| Intro video | [docs/ASHA_Saathi_Intro_40s_1080p.mp4](docs/ASHA_Saathi_Intro_40s_1080p.mp4) | 1080p, with an original, quiet background tune. |
| Video script | [docs/ASHA_Saathi_Video_Script.pdf](docs/ASHA_Saathi_Video_Script.pdf) | Voiceover, on-screen actions and timings for the recording. |

**What the deck covers**, in the order the brief asks:

1. **Problem and solution (slides 3–14):** ASHAs spend 1 to 2 hours every evening re-typing visits into up to seven apps and registers; Saathi turns the visit conversation into checked forms. Includes why voice comes first, one visit start to finish, the product, trust and safety, and what is real versus simulated in the prototype.
2. **Who it is for and the market (slides 15–20):** ASHA workers, designed for through one composite persona (Sunita) and a tabular empathy map. Market tiers: Pune and neighbouring districts first (5,000 to 15,000 ASHAs), then Maharashtra (70,000+), then all 10.40 lakh ASHAs. Who else benefits, and the business model (free for ASHAs, paid by state health missions, CSR-backed pilots).
3. **Third-party dependencies (slides 21–24):** every voice provider, model and API, with its cost, availability risk and fallback (see the table below).
4. **Go-to-market (slides 25–30):** a shadow pilot with 25 to 50 ASHAs at 2 to 3 PHCs in rural Pune, block roll-out through ASHA facilitators (20 facilitators onboard 500+ ASHAs), then state scale. Pilot targets (at least 60% less evening paperwork), risks, and what we build at the finale.

## Third-party dependencies

The core flow does not depend on any one outside company. Speech engines only turn audio into text; our own rules decide what goes into each form field.

| Service | Used for | Cost | If it gets costly or stops |
|---|---|---|---|
| Browser speech recognition (Chrome, Edge) | Speech to text today, no key | Free | Fall back to on-phone Whisper (planned), then typing or Demo mode |
| Wispr Flow API (planned) | More accurate code-switched dictation | Paid per use | Fall back to Bhashini or browser speech |
| Sarvam AI or Bhashini (optional) | Speech, translation and voice across many Indian languages | Sarvam: per minute. Bhashini: free, needs onboarding | Switch to free browser speech or on-phone Whisper |
| Whisper in the browser, Transformers.js (planned) | Fully offline speech to text | Free, one-time model download | Optional per phone; typing always works |
| Our rule parser (`public/js/extract.js`, in-house) | Answers to form fields, units, danger signs | ₹0, runs on the phone | Not needed: no outside service |
| OpenAI GPT-4o-mini (optional) | Extra help mapping answers | A fraction of a rupee per visit (estimate) | Rules run everything; the app shows "key not set" |
| Browser text to speech | Reading answers aloud in Ask | Free | Answers are always shown as text |

**Languages:** Saathi is built for ASHAs to speak in their own language. The prototype is tested in Hindi and Hinglish today; more Indian languages (Marathi, Bhojpuri, Gujarati, Bengali, Tamil, Telugu and others) plug in through Bhashini or Sarvam, with matching rule vocabularies.

---

## Run it (one command)

For the judges, or anyone who already has Docker:

```bash
git clone https://github.com/vedpatil1324-dev/ASHA-Saathi.git
cd ASHA-Saathi
docker compose up --build
```

Open **http://localhost:3000** in **Chrome** (or Edge). **No API keys are needed:** the app starts and every screen works without any keys.

## Step-by-step setup (Mac, first time)

### 1. Install the tools (once)

- **Docker Desktop:** download it from [docker.com](https://www.docker.com/products/docker-desktop/), install it, and open it. Wait until the whale icon in the top menu bar stops moving, which means Docker is running.
- **Git:** open **Terminal** (press `Cmd + Space` and type "Terminal") and run `git --version`. If a window asks to install the "command line developer tools", click **Install** and wait about 10 minutes.

### 2. Download the project (first time only)

Paste these into Terminal one line at a time, pressing Enter after each:

```bash
cd ~
git clone https://github.com/vedpatil1324-dev/ASHA-Saathi.git
cd ASHA-Saathi
```

### 3. Start the app

```bash
docker compose up --build
```

The first start takes 1–2 minutes. When Terminal shows **"ASHA Saathi is running on http://localhost:3000"**, open **http://localhost:3000** in Chrome.

To **stop** the app, click Terminal and press `Ctrl + C`.

### 4. Get the latest version (every time the code is updated)

Stop the app with `Ctrl + C`, then:

```bash
cd ~/ASHA-Saathi
git pull
docker compose up --build
```

In Chrome, press `Cmd + Shift + R` so the page loads the new version.

### Other ways to run it

- **Without Docker:** install Node.js 18 or newer from [nodejs.org](https://nodejs.org) (the LTS version), then run:
  ```bash
  cd ~/ASHA-Saathi
  npm start
  ```
  Open http://localhost:3000.
- **Without git:** download the [zip of the code](https://github.com/vedpatil1324-dev/ASHA-Saathi/archive/refs/heads/main.zip) and double-click it to unzip. Then run:
  ```bash
  cd ~/Downloads/ASHA-Saathi-main
  docker compose up --build
  ```

### If something goes wrong

| What you see | What to do |
|---|---|
| `xcode-select: note: No developer tools were found` | Git is not installed yet. Click **Install** in the window that pops up, then run the step again. |
| `cd: no such file or directory: ASHA-Saathi` | The download step didn't work. Run `cd ~` and then the `git clone …` line again. |
| `fatal: destination path 'ASHA-Saathi' already exists` | You already have it. Run `cd ~/ASHA-Saathi` and `git pull` instead. |
| `Cannot connect to the Docker daemon` | Open **Docker Desktop** and wait until it's running, then try again. |
| `port is already allocated` / `address already in use` | The app is already running in another Terminal window. Close that one with `Ctrl + C`, or just open http://localhost:3000. |
| Page looks old after an update | Press `Cmd + Shift + R` in Chrome. |
| Microphone doesn't work | Use **Chrome**, open the page as `http://localhost:3000` (not an IP address), and click **Allow** when it asks for the microphone. |


---

## Try the main flow (2 minutes)

The screens follow the **Final-Final-Version** frames in the Figma file. Every screen has the Android status bar, and the whole app uses **Instrument Sans** (bundled, works offline).

1. **Splash.** "ASHA saathi · Powered by NHM" shows for 3 seconds, then **Home** opens.
2. **Home** (Friday, 29 Nov) shows today's round (Today / Week), **Next visits** in walking order, **Today's route** on the village map, **Completed today** and **Completed yesterday**. The map is described in [The village map](#the-village-map).
3. **See all** opens **Visits**: a date strip with Friday 29 selected and **Today's visits**. Tap another day to see what was done or is planned. Today's list stays the same while you work; progress shows on Home.
   - **Add New Visit for Today** (on Home or on Visits) opens **Select Household for Visit** directly. Search or sort (Recent, Alphabetical, Priority). Tap a family that isn't in today's list and it is **added to today's visits** and to the map.
   - **New household** registers a family just by talking (step 4).
4. **Tell Saathi about the family.** Use the **Live / Demo** switch at the top:
   - **Demo** plays the Pandey family conversation and the **Draft profile** fills itself: head of family, address, members with what's due (CBAC, pregnancy, MR dose), and **Ask before you leave**.
   - **Live** uses your microphone. Say, for example, *"Ward 4, mandir ke peeche, Ramdas Pandey ka parivaar. Ramdas ji 58 saal, patni Kamala 54, bahu Sita 24, teen mahine ka garbh. Pota Aarav 2 saal, khasra ka doosra teeka baaki hai."* Saathi builds the same profile from what it hears.
   - **Create profile** opens **Pandey family added**, with the next visits, **Information Verified with Official Documents** (✓ turns blue with a white tick, ✕ turns red with a white cross) and where it was registered. The **pencil** on any member opens the on-screen keyboard to correct it. **Start Listening** opens Sita Pandey's first pregnancy visit, built from what was said.
5. **Before the visit** (tap **Meena Sharma** on Home):
   - Last visit summary in Hinglish and **You should**.
   - **Directions to Meena Sharma's House** opens a pop-up with the village map, animating the walk from Sunita's current location to the house, with distance and minutes. **Replay** plays it again.
   - **Aaj kis liye aaye hain?** lists the family. **No one is selected at first.** Tap a member and a bottom sheet opens with who they are, why forms are due, and the portals and forms (HBNC / U-WIN, ANC / RCH, NCD / CBAC, Ni-kshay). Forms that fit that member are **already ticked and tagged "Recommended"** (see [Recommended forms](#recommended-forms-for-each-family-member)). Change anything and tap **Done**; the chosen forms show under the name.
   - **Start listening** works once the family has agreed and at least one member is chosen. The same **Live / Demo** switch is at the top.
6. **Start listening** opens the **Visit transcription**:
   - **Demo** plays the visit with Meena Sharma and her family line by line, including one noisy moment ("Didn't catch that · asking again").
   - **Live** listens through the microphone. Sunita's questions go on the right, the family's answers on the left. A question ticks the item as **asked** (dot) and an answer ticks it **done**. Tap a bubble if the speaker was guessed wrong.
7. **Finish · Check the form** opens **Forms are ready**: one card per member (baby Raghav and Meena), amber **!** on things to watch, and the portals it goes to (via E-Kavach). The **pencil** on any value raises an **on-screen phone keyboard** from the bottom to correct it (see [Editing](#editing-with-the-on-screen-keyboard)). **Approve** saves it.
8. **Visit saved and shared** shows where the record went, when the next visit is, and the **pay for this visit**. **Done** goes back Home: the house gets a **tick on the map**, the visit moves to **Completed today**, and the route moves on to the next house.
9. **Ask** is a chat with Saathi: type, or tap the mic (the input turns into a live waveform; tap the square to stop). Tap the small speaker to hear an answer read aloud.
10. **Earnings** shows today / this week / this month, approved vs waiting, the next payment, what is waiting for approval, what is in progress, and the full NHM ASHA incentive list.

### Things to say in microphone mode (newborn visit, Meena Sharma)

| Say | Saathi fills |
|---|---|
| "Wajan 2.6 kilo hai" / "वजन 2.6 किलो है" | Baby's weight: 2.6 kg |
| "Naal par thoda tel lagate hain" | Cord: oil being applied (*Please check*) |
| "Aankh mein thoda kichad aata hai" | Eyes: mild discharge (*Please check*) |
| "Din mein 8 se 10 baar doodh peeta hai" | Feeding: 8–10 times a day |
| "Hatheli aur talwe peele nahi hain" | Palms/soles: not yellow |
| "Meena ka bukhar 99 ke aas paas hai" | Mother's temperature: about 99°F |

The pregnancy, NCD (CBAC) and TB visits have their own phrases too; see `public/js/extract.js`.

---

## Who's in the demo

The same people, ages and dates are used on every screen: Home, the map, Visits, the visit page, the transcript, the forms, the saved screen, Ask and Earnings. The ASHA is **Sunita**, and the ANM is **ANM Kavita**.

| Household | Visit today | Family members | Next visit |
|---|---|---|---|
| **Meena Sharma** | Newborn visit, Day 7 (baby **Raghav**), visit 2 of 6 | Parveshwar Sharma (husband), Shanti Sharma (mother-in-law) | Day 14 · 6 Dec |
| **Harish ji** | NCD screening (CBAC), 52 | Sarla Devi (wife) | Screening day · 3 Dec |
| **Ramesh** | TB follow-up, month 3 | Geeta (wife) | Weekly visit · 6 Dec |
| **Savita Kumari** | Newborn visit, Day 3 (baby girl **Munni**), first home visit after a hospital delivery on 26 Nov | Ravi Kumar (husband), Lalita Devi (mother-in-law) | Day 7 · 3 Dec |
| Sakshi Verma *(can be added)* | Pregnancy, 7 months | Amit Verma (husband) | BP check · 2 Dec |
| Kunal Yadav *(can be added)* | NCD screening (CBAC), 46 | | |
| Mohan Lal *(can be added)* | TB follow-up, month 2 | | |
| Pandey family *(registered by voice)* | Sita Pandey, first pregnancy check-up, 3 months | Ramdas, Kamala, Raju, Aarav (2, MR dose due) | Check-up · 3 Dec |

**Done yesterday (Thu 28 Nov):** Rekha Devi (last of 6 newborn visits, Day 42), Pooja (new pregnancy registered), Shobha ji (BP follow-up).

Newborn visits follow the HBNC schedule (Day 3, 7, 14, 21, 28, 42), so the next-visit dates, reminders, the Visits calendar and the answers in Ask all agree.

## The village map

The **Today's route** card on Home is a live map of the village:

- **Routes follow the lanes.** Paths are drawn along the village roads (a small lane graph and a shortest-path search in `app.js`), not as straight lines.
- **Nearest first.** Stops are numbered from where Sunita is now, and **Next visits** uses the same order. The card shows the total distance and walking time.
- **Where she is.** At the start of the day the blue dot is at her home (Chandani chowk). When a visit starts, the dot moves to that house and the card says "You are at Meena's house".
- **Done visits get a tick.** After **Approve**, the house shows a blue tick with the name crossed out, the dot steps back onto the lane, and the route recalculates: "Next: Harish ji's house · 440 m".
- **Start Navigation stays in the app.** It animates Sunita's dot walking to the next house while the path darkens behind her. When she arrives, the button becomes **Open visit**. Nothing opens Google Maps or any other app.
- The next leg is solid with a flowing dash, later legs are dotted, and all motion turns off if the phone is set to reduce motion.

## Recommended forms for each family member

On **Aaj kis liye aaye hain?** nothing is pre-selected, because the ASHA decides who she is seeing today. When she taps a member, the forms sheet opens with the forms that fit that person **at the top of the list**, already ticked and tagged **Recommended**, and a line saying why. The other forms follow below in their usual order:

| Member | Recommended | Why |
|---|---|---|
| Meena Sharma | HBNC / U-WIN | Mother, 24 · Day 7 after delivery. Newborn visit for her and baby Raghav |
| Parveshwar Sharma | NCD / CBAC | Husband, 31 · turned 30 this year, no CBAC screening yet |
| Shanti Sharma | NCD / CBAC | Mother-in-law, 56 · BP was 140/90 at the June survey |
| Geeta | Ni-kshay | Wife, 34 · lives with a TB patient, needs contact screening |
| Ravi Kumar | *nothing* | Husband, 26 · nothing due today (the sheet says so) |

For a family registered by voice, the recommendation comes from what was said: pregnant gives ANC / RCH, a small child gives HBNC / U-WIN, and anyone 30 or older gives NCD / CBAC. She can tick or untick anything and tap **Done**.

## Editing with the on-screen keyboard

Every pencil button (on **Forms are ready** and on the new family's profile) raises a phone keyboard from the bottom, because the app is used on a phone:

- Letters, a shift key, numbers and symbols (**?123**, including ₹ and °), comma, a plain space bar, full stop and backspace.
- The field shows the text with a blinking cursor. **Undo changes** brings back the original value, **Cancel** closes without saving, and the blue **✓** saves.
- On a laptop, the normal keyboard types into it too (Enter saves, Esc cancels).
- The keyboard is drawn by the app, so it doesn't offer Hindi or voice typing.

## Pay and incentives

Amounts come from the NHSRC **ASHA Incentive** list (January 2025, rural rates), stored in `public/js/data.js` (`INCENTIVES`).

- **Per visit:** at the end of each visit, Saathi lists the incentives that visit counts toward. It works these out from what was heard. For example, swelling with headache in pregnancy gives E-PMSMA (₹300 + ₹100 a visit), and cough with night sweats in an NCD screening gives the TB informant incentive (₹500 if TB is confirmed). Each shows when it is paid and who approves it.
- **Not sure what counts?** On Earnings, the ASHA says or types what she did in her own words, for example "delivery ke liye hospital le gayi" or "bachche ko saare teeke lag gaye". Saathi finds the matching incentive, and she can add it to her claims.
- **All incentives:** the full list, grouped by programme, with the amount and condition for each.

## Questions and answers tick live

While the visit is going on, Saathi ticks the checklist in two steps:

1. **Asked:** as soon as Sunita asks about something ("bachche ka wajan kitna hai?"), that item gets a blue ring with a dot. The question gets an "Asked: Baby's weight" chip, and *Ask next* shows "Asked · waiting for the answer".
2. **Answered:** when the family replies, the item turns solid blue with a tick, and the answer gets a chip with its value ("Baby's weight: 2.6 kg"). The answer is understood together with the question it answers, so "do kilo chhe sau gram" after a weight question becomes 2.6 kg, and "haan, thoda tel" after a cord question becomes "oil on cord". If Saathi can't understand an answer, it keeps the words and marks the item *Please check*.

Topic words for every item are in `public/js/data.js` (`TOPIC_KW`).

## Two voices in live mode

Browsers turn speech into text but don't say who spoke. Saathi measures each sentence's voice (median pitch and brightness) and keeps a profile for the ASHA and one for the family:

- The first sentence of a visit, usually her greeting, teaches it the ASHA's voice.
- Each new sentence goes to the closer voice. Questions ("kya", "kitna", "?") lean towards the ASHA.
- While someone is still talking, their words already appear on their side, marked "speaking".
- The ASHA's lines sit on the right in blue and the family's on the left in white.
- Questions and advice from the ASHA don't fill the form. A short family answer ("haan, thoda tel") takes its meaning from the ASHA's last question.
- If a bubble lands on the wrong side, **tap it** to switch, and Saathi relearns both voices.

## How it works

```
Microphone ──► Browser speech recognition (hi-IN, free, no key)
                    │  final sentences + confidence
                    ▼
            Built-in rules (extract.js)  ──►  checklist, chips, "ask next", form
                    │
                    └─► optional: /api/extract on the server (only if OPENAI_API_KEY is set)
```

- **Speech to text:** the browser's built-in speech recognition, set to Hindi (India), handles Hindi, Hinglish and English in one sentence. No account or key.
- **Understanding:** `public/js/extract.js` maps Devanagari and Latin spellings of each word to form fields ("naal par tel" means oil on the cord) and handles "nahi / नहीं" negation and Hindi number words. Risky practices and low-confidence speech are marked *Please check*, never guessed.
- **Noise and mishearing:** very low confidence, near-empty speech or 12 seconds of silence show "Didn't catch that, please repeat". Every value keeps the words it came from, so a mistake is easy to spot. Nothing is saved until the ASHA confirms.
- **Optional AI:** set `OPENAI_API_KEY` (for example in a `.env` file, see `.env.example`) and the server also asks a language model to fill fields. If the key is missing, or the service is slow or down, the app keeps using the built-in rules and shows "AI key not set, using built-in rules".
- **Privacy:** in demo mode nothing leaves the device. In microphone mode the browser's speech service converts speech to text, and only text is sent to the optional AI.

## Project layout

```
server/server.js     web server + API (Node standard library only, no npm install)
server/ai.js         optional AI understanding (used only when a key is set)
public/index.html    screens (template)
public/css/app.css   design: Instrument Sans, blue #3B6BE0, soft cards, subtle motion
public/js/engine.js  tiny template engine that updates the page without losing scroll or focus
public/js/app.js     app logic and all screen states, village route (shortest path), on-screen keyboard
public/js/voice.js   microphone + live waveform
public/js/extract.js speech → form fields rules (Hindi, Hinglish, English)
public/js/household.js household profile from speech (names, ages, relations, pregnancy, vaccines due)
public/js/data.js    the demo cast, visits, scripts, checklists, recommended forms, map lanes, incentives
test/                tests for the rules (npm test)
docs/                pitch deck PDF, demo video script and intro video
```

## Tests

```bash
npm test
```

## Notes

- Live microphone mode needs **Chrome or Edge**, and the page must be opened as `http://localhost` (or over https) for the browser to allow the mic.
- Data shown is sample data for a demo; the "saved to" apps (Shaishav, ANMOL, MCP card, block registers, WhatsApp groups) are simulated.
- Planned, not built yet: Wispr Flow speech as the main engine, offline Whisper, offline sync with SMS danger alerts, and connections to the real government portals.
- The map picture is a screenshot used for the prototype. A licensed or hand-drawn village map should replace it before any public launch.
