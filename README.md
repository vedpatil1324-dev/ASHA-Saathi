# ASHA Saathi

**A voice-first assistant for ASHA health workers.** Saathi listens to a home visit in Hindi or Hinglish, fills the government forms on its own, tells the ASHA what to ask next, and answers her doubts from official guidelines. She checks a short form and taps once to save and share.

Built for **Build for Bharat · Wispr Flow × Scaler**, theme *Healthcare*.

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
2. **Home** shows today's round (Today / Week), **Next visits**, **Today's route** on the map with numbered stops and **Start Navigation**, and **Completed yesterday**.
3. **Add New Visit for Today** (or **See all**) opens **Visits**: a date strip with Friday 29 selected and **Today's visits**. Tap another day to see what is planned.
   - **Add New Visit for Today** opens **Select Household for Visit**. Search or sort (Recent, Alphabetical, Priority). Tap a family that isn't in today's list and it is **added to today's visits**.
   - **New household** registers a family just by talking (step 4).
4. **Tell Saathi about the family.** Use the **Live / Demo** switch at the top:
   - **Demo** plays the Pandey family conversation and the **Draft profile** fills itself: head of family, address, members with what's due (CBAC, pregnancy, MR dose), and **Ask before you leave**.
   - **Live** uses your microphone. Say, for example, *"Ward 4, mandir ke peeche, Ramdas Pandey ka parivaar. Ramdas ji 58 saal, patni Kamala 54, bahu Sita 24, teen mahine ka garbh. Pota Aarav 2 saal, khasra ka doosra teeka baaki hai."* Saathi builds the same profile from what it hears.
   - **Create profile** opens **Pandey family added**, with the next visits, document check (✓ / ✕) and where it was registered. **Start Listening** opens the first visit for this family.
5. **Before the visit** (tap **Meena Sharma** on Home): last visit summary in Hinglish, **You should**, and **Aaj kis liye aaye hain?** Tap a family member to choose the portals and forms (HBNC / U-WIN, ANC / RCH, NCD / CBAC, Ni-kshay). The same **Live / Demo** switch is at the top.
6. **Start listening** opens the **Visit transcription**:
   - **Demo** plays the visit with Rekha Devi line by line, including one noisy moment ("Didn't catch that · asking again").
   - **Live** listens through the microphone. Sunita's questions go on the right, the family's answers on the left. A question ticks the item as **asked** (dot) and an answer ticks it **done**. Tap a bubble if the speaker was guessed wrong.
7. **Finish · Check the form** opens **Forms are ready**: one card per member (newborn and mother), amber **!** on things to watch, a pencil to correct any value, and the portals it goes to (via E-Kavach). **Approve** saves it.
8. **Visit saved and shared** shows where the record went and the **pay for this visit**. **Done** goes back Home, where the visit moves to **Completed today** and the route updates.
9. **Ask** is a chat with Saathi: type, or tap the mic (the input turns into a live waveform; tap the square to stop). Tap the small speaker to hear an answer read aloud.
10. **Earnings** shows today / this week / this month, approved vs waiting, the next payment, what is waiting for approval, what is in progress, and the full NHM ASHA incentive list.

### Things to say in microphone mode (newborn visit, Rekha Devi)

| Say | Saathi fills |
|---|---|
| "Wajan 2.6 kilo hai" / "वजन 2.6 किलो है" | Baby's weight: 2.6 kg |
| "Naal par thoda tel lagate hain" | Cord: oil being applied (*Please check*) |
| "Aankh mein thoda kichad aata hai" | Eyes: mild discharge (*Please check*) |
| "Din mein 8 se 10 baar doodh peeta hai" | Feeding: 8–10 times a day |
| "Hatheli aur talwe peele nahi hain" | Palms/soles: not yellow |
| "Rekha ka bukhar 99 ke aas paas hai" | Mother's temperature: about 99°F |

The pregnancy, NCD (CBAC) and TB visits have their own phrases too; see `public/js/extract.js`.

---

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
public/js/app.js     app logic and all screen states
public/js/voice.js   microphone + live waveform
public/js/extract.js speech → form fields rules (Hindi, Hinglish, English)
public/js/household.js household profile from speech (names, ages, relations, pregnancy, vaccines due)
public/js/data.js    demo visits, scripts, checklists, advice, records
test/                tests for the rules (npm test)
```

## Tests

```bash
npm test
```

## Notes

- Live microphone mode needs **Chrome or Edge**, and the page must be opened as `http://localhost` (or over https) for the browser to allow the mic.
- Data shown is sample data for a demo; the "saved to" apps (Shaishav, ANMOL, MCP card) are simulated.
