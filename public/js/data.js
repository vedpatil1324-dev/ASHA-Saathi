/* ASHA Saathi — demo data: visits, scripts, checklists, advice and records. */
"use strict";
var VISITS = [
  { id: "nb", short: "Newborn", person: "Rekha Devi", typeLabel: "Newborn visit · Day 7", detail: "Baby boy, 7 days · visit 3 of 6",
    accent: "#8C2F39", soft: "#FFE3E0",
    lastWhen: "Day 3 · 23 Nov", lastNotes: ["Baby 2.5 kg, feeding well, cord clean.", "Rekha had a mild fever in the evening."],
    decided: "Recheck Rekha's temperature today",
    lines: [
      { who: "Sunita", me: true, text: "Rekha, pichhli baar aapko bukhaar tha. Ab kaisa hai?", caps: [] },
      { who: "Rekha", text: "Ab theek hai didi. Taapman 99 ke aas paas.", caps: ["mtemp"] },
      { who: "Sunita", me: true, text: "Bachche ka wajan 2.6 kilo, taapman 98.4.", caps: ["weight", "temp"] },
      { who: "Rekha", text: "Din mein 8-10 baar doodh peeta hai.", caps: ["feed"] },
      { who: "Mother-in-law", text: "Naal par thoda tel lagate hain.", caps: ["cord"] },
      { who: "Rekha", text: "Aankh mein thoda kichad aata hai. Khoon ab kam hai.", caps: ["eyes", "bleed"] }
    ],
    items: {
      weight: { b: "Baby's weight", c: "Baby's weight", k: "Baby's weight", v: "2.6 kg (up 100 g)", q: "wajan 2.6 kilo", s: "heard", ask: "Weigh the baby", chip: "Weight 2.6 kg" },
      temp: { b: "Temperature", c: "Baby's temp", k: "Baby's temperature", v: "98.4°F, normal", q: "taapman 98.4", s: "heard", ask: "Check the baby's temperature", chip: "Temp normal" },
      feed: { b: "Feeding", c: "Feeding", k: "Feeding", v: "8–10 times a day", q: "8-10 baar doodh", s: "heard", ask: "Ask how often the baby feeds", chip: "Feeds 8–10×" },
      latch: { b: "Attachment", c: "Attachment", k: "Attachment at breast", v: "Not observed", s: "missing", ask: "Watch one feed: is the baby latching well?", done: "Good attachment", fq: "Rekha, ek baar doodh pilaiye, latch dekh loon.", fa: "Haan didi, achhe se pakad raha hai.", fw: "Rekha" },
      cord: { b: "Cord", c: "Cord", k: "Cord", v: "Oil being applied", q: "naal par thoda tel", s: "check", ask: "Ask if anything is put on the cord", chip: "Oil on cord", tone: "warn" },
      eyes: { b: "Eyes", c: "Eyes", k: "Eyes", v: "Mild discharge", q: "aankh mein thoda kichad", s: "check", ask: "Check the eyes for discharge", chip: "Eye discharge", tone: "warn" },
      skin: { b: "Yellow palms/soles", c: "Palms/soles", k: "Yellow palms or soles", v: "Not checked", dc: "Palms/soles: not yellow", s: "missing", ask: "Check palms and soles for yellow colour", done: "Not yellow", fq: "Hatheli aur talwe dikhaiye, peele to nahi?", fa: "Nahi, saaf hain.", fw: "Rekha" },
      mtemp: { b: "Rekha's temperature", c: "Rekha's temp", k: "Rekha's temperature", v: "About 99°F, settling", q: "taapman 99 ke aas paas", s: "heard", ask: "Recheck Rekha's fever (decided last time)", chip: "Mother's fever settling" },
      bleed: { b: "Bleeding", c: "Bleeding", k: "Rekha's bleeding", v: "Reducing", q: "khoon ab kam hai", s: "heard", ask: "Ask if bleeding is reducing", chip: "Bleeding reducing" }
    },
    sections: [["Baby", ["weight", "temp", "feed", "latch", "cord", "eyes", "skin"]], ["Mother", ["mtemp", "bleed"]]],
    alert: "", alertAt: 99, banner: "",
    suggestions: [
      ["Explain", "Keep the cord dry and clean. Nothing on it, not even oil. Tell the mother-in-law too.", "blue"],
      ["Watch", "Wipe the eyes with a clean wet cloth. If they swell, turn red or don't improve in 2 days, call the ANM.", "amber"],
      ["Remind", "If Rekha's fever goes above 100°F with a bad-smelling discharge, call straight away.", "red"]
    ],
    questions: [
      ["When is eye discharge dangerous?", "Swelling, redness, pus, or no improvement in 2 days means a referral to the ANM. Mild discharge: show the mother how to wipe from the inside corner out with a clean wet cloth.", "MoHFW newborn home visit job aid"],
      ["Is 2.6 kg good on day 7?", "Yes. The baby has gained from the 2.5 kg birth weight. Babies under 2.5 kg need extra warmth and more frequent feeds.", "HBNC guidelines"]
    ],
    dests: [["Sh", "Shaishav app", "Day 7 newborn visit"], ["MCP", "MCP card", "Read out: mark Day 7, 2.6 kg"], ["AN", "ANMOL · ANM Kavita", "Postnatal visit to approve"], ["XL", "Block newborn sheet", "Row added"], ["WA", "WhatsApp · PHC group", "Summary posted"]],
    remind: "Saathi will remind you about the Day 14 visit on 4 December.", homeDetail: "Baby boy · Day 7", tag: "Newborn", docs: "MCP card, newborn home visit form",
    doneLine: "\"Rekha ka Day 7 visit save ho gaya.\" Saathi will remind you on 4 December.", next: "Day 14 · 4 Dec", claim: "Newborn visit 3 of 6" },

  { id: "pg", short: "Pregnancy", person: "Meena", typeLabel: "Pregnancy visit · 7 months", detail: "Second pregnancy · 2 check-ups done",
    accent: "#6B4A00", soft: "#FFEBC7",
    lastWhen: "Monthly visit · 26 Oct", lastNotes: ["Gave 30 IFA tablets. Calcium started.", "Place of delivery not decided."],
    decided: "Talk to the family about hospital delivery",
    lines: [
      { who: "Sunita", me: true, text: "Meena, IFA ki goli roz le rahi ho?", caps: [] },
      { who: "Meena", text: "10 din se chhoot gayi, ulti jaisa lagta hai.", caps: ["ifa"] },
      { who: "Meena", text: "Calcium le rahi hoon. Pair mein sujan aur sar dard hai.", caps: ["calcium", "swelling", "headache"] },
      { who: "Meena", text: "Aankh se dhundhla nahi dikhta.", caps: ["vision"] },
      { who: "Mother-in-law", text: "Delivery ghar par kar lenge, pehle bhi kiya tha.", caps: ["place"] },
      { who: "Husband", text: "Gaadi ka intezaam nahi hai.", caps: ["transport"] }
    ],
    items: {
      ifa: { k: "IFA tablets", v: "Missed for 10 days (nausea)", q: "10 din se chhoot gayi", s: "heard", ask: "Ask about daily IFA tablets", chip: "IFA missed 10 days", tone: "warn" },
      calcium: { k: "Calcium", v: "Taking daily", q: "Calcium le rahi hoon", s: "heard", ask: "Ask about calcium tablets", chip: "Calcium OK" },
      td: { k: "Td vaccine", v: "Not asked", s: "missing", ask: "Ask about Td vaccine doses", done: "Both doses done", fq: "Td ke dono teeke lag gaye?", fa: "Haan, dono lag gaye.", fw: "Meena" },
      swelling: { k: "Swelling of feet", v: "Yes, since last week", q: "pair mein sujan", s: "heard", ask: "Ask about swelling of hands or feet", chip: "Swelling", tone: "alert" },
      headache: { k: "Headache", v: "Yes", q: "sar dard hai", s: "heard", ask: "Ask about headaches", chip: "Headache", tone: "alert" },
      vision: { k: "Blurred vision", v: "No", q: "dhundhla nahi", s: "heard", ask: "Ask about blurred vision", chip: "No blurred vision" },
      bleed: { k: "Bleeding or fever", v: "Not asked", s: "missing", ask: "Ask about any bleeding or fever", done: "None", fq: "Koi khoon ya bukhaar to nahi?", fa: "Nahi didi, kuch nahi.", fw: "Meena" },
      place: { k: "Place of delivery", v: "Family prefers home", q: "ghar par kar lenge", s: "check", ask: "Ask where she plans to deliver", chip: "Home delivery planned", tone: "warn" },
      transport: { k: "Transport", v: "None arranged", q: "gaadi ka intezaam nahi", s: "heard", ask: "Ask how she will reach the hospital", chip: "No transport", tone: "warn" },
      companion: { k: "Birth companion", v: "Not discussed", s: "missing", ask: "Who will go with her to the hospital?", done: "Mother-in-law", fq: "Hospital kaun saath jayega?", fa: "Main jaungi saath.", fw: "Mother-in-law" }
    },
    sections: [["Pregnancy", ["ifa", "calcium", "td"]], ["Danger signs", ["swelling", "headache", "vision", "bleed"]], ["Birth plan", ["place", "transport", "companion"]]],
    alert: "Swelling with headache is a danger sign. ANM Kavita has been alerted for a BP check within 24 hours.", alertAt: 2,
    banner: "High-risk flag sent to ANM Kavita",
    suggestions: [
      ["Urgent", "BP and urine check tomorrow morning at the sub-centre. ANM Kavita is expecting Meena.", "red"],
      ["Explain", "Take IFA after a meal or at bedtime, not with tea. It helps with nausea.", "blue"],
      ["Explain", "Hospital delivery is free. Write 108 on her MCP card and settle transport now.", "amber"]
    ],
    questions: [
      ["When is swelling dangerous?", "Swelling with headache, blurred vision or fits is a danger sign. Refer for a BP check the same day.", "MCP card danger signs"],
      ["What if IFA causes vomiting?", "Take it after food or at bedtime, not with tea or milk. If it continues, tell the ANM.", "ANC counselling guide"]
    ],
    dests: [["AN", "ANMOL · ANM Kavita", "ANC visit + high-risk flag"], ["BP", "Birth plan", "Gaps highlighted for next visit"], ["MCP", "MCP card", "Read out: mark danger signs"], ["WA", "WhatsApp · ANM Kavita", "Alert sent, reply received"], ["XL", "High-risk pregnancy sheet", "Row added"]],
    remind: "Saathi will remind you about Meena's BP check on 27 November.", homeDetail: "Second pregnancy · 7 months", tag: "Pregnancy", docs: "MCP card, birth plan",
    doneLine: "\"Meena ka visit save ho gaya. ANM Kavita kal BP dekhengi.\"", next: "BP check · 27 Nov", claim: "ANC follow-up logged" },

  { id: "ncd", short: "NCD check", person: "Harish ji", typeLabel: "NCD screening · CBAC", detail: "52 years · first screening this year",
    accent: "#1F3A8A", soft: "#DCE6FF",
    lastWhen: "Household survey · June", lastNotes: ["Listed as 30+ in family folder HH-0142.", "No CBAC form filled yet."],
    decided: "Complete his CBAC this month",
    lines: [
      { who: "Sunita", me: true, text: "Harish ji, aapki umar?", caps: [] },
      { who: "Harish ji", text: "52 saal.", caps: ["age"] },
      { who: "Harish ji", text: "Roz beedi peeta hoon. Sharab roz nahi.", caps: ["tobacco", "alcohol"] },
      { who: "Sunita", me: true, text: "Kamar 98 cm.", caps: ["waist"] },
      { who: "Harish ji", text: "Khet mein roz kaam karta hoon. Pitaji ko sugar thi.", caps: ["activity", "family"] },
      { who: "Harish ji", text: "Do hafte se khansi hai, raat ko pasina aata hai.", caps: ["cough", "sweats"] }
    ],
    items: {
      age: { k: "Age", v: "52 → score 2", q: "52 saal", s: "heard", ask: "Ask his age", chip: "Age 52 · +2" },
      tobacco: { k: "Tobacco", v: "Daily → score 2", q: "roz beedi", s: "heard", ask: "Ask about tobacco use", chip: "Beedi daily · +2", tone: "warn" },
      alcohol: { k: "Alcohol daily", v: "No → score 0", q: "sharab roz nahi", s: "heard", ask: "Ask about daily alcohol", chip: "Alcohol · 0" },
      waist: { k: "Waist", v: "98 cm → score 1", q: "kamar 98", s: "heard", ask: "Measure his waist", chip: "Waist 98 · +1" },
      activity: { k: "150 min activity a week", v: "Farm work daily → score 0", q: "khet mein roz kaam", s: "check", ask: "Ask about weekly physical activity", chip: "Active · 0" },
      family: { k: "Family history", v: "Father had diabetes → score 2", q: "pitaji ko sugar", s: "heard", ask: "Ask about BP, diabetes or heart disease in parents", chip: "Family history · +2", tone: "warn" },
      cough: { k: "Cough over 2 weeks", v: "Yes", q: "do hafte se khansi", s: "heard", ask: "Ask about cough longer than 2 weeks", chip: "Cough 2+ weeks", tone: "alert" },
      sweats: { k: "Night sweats", v: "Yes", q: "raat ko pasina", s: "heard", ask: "Ask about night sweats", chip: "Night sweats", tone: "alert" },
      blood: { k: "Blood in sputum", v: "Not asked", s: "missing", ask: "Ask about blood in sputum", done: "No", fq: "Balgam mein khoon aata hai?", fa: "Nahi, khoon nahi.", fw: "Harish ji" },
      wtloss: { k: "Weight loss", v: "Not asked", s: "missing", ask: "Ask about weight loss", done: "Yes, a little", fq: "Wajan kam hua hai?", fa: "Haan, thoda kam hua hai.", fw: "Harish ji" }
    },
    sections: [["Risk score (Part A)", ["age", "tobacco", "alcohol", "waist", "activity", "family"]], ["TB symptoms", ["cough", "sweats", "blood", "wtloss"]]],
    alert: "Cough for 2+ weeks with night sweats: presumptive TB. Sputum test referral created.", alertAt: 5,
    banner: "CBAC score 7 · above 4, refer for BP and sugar screening",
    suggestions: [
      ["Refer", "Score 7: send him to the Arogya Mandir for BP and sugar screening.", "amber"],
      ["Urgent", "Cough for 2 weeks with night sweats: sputum test. The TB team has the referral.", "red"],
      ["Explain", "Advise quitting beedi. Ask if anyone else at home has a cough.", "blue"]
    ],
    questions: [
      ["What does a score above 4 mean?", "The person should go to the sub-centre or Arogya Mandir for BP, sugar and cancer screening.", "CBAC form, Part A (MoHFW)"],
      ["When do I refer for TB?", "Any of: cough over 2 weeks, blood in sputum, fever, weight loss or night sweats. Refer for a sputum test.", "CBAC form, TB section"]
    ],
    dests: [["NCD", "NCD app (CPHC)", "CBAC entry, score 7"], ["NK", "Ni-kshay", "Presumptive TB referral"], ["XL", "NCD screening sheet", "Row added"], ["WA", "WhatsApp · CHO", "Screening list updated"]],
    remind: "Saathi will remind you about the screening day on 3 December.", homeDetail: "NCD screening · 52 years", tag: "NCD", docs: "CBAC form",
    doneLine: "\"Harish ji ka CBAC ho gaya. Score 7, screening aur balgam jaanch dono.\"", next: "Screening day · 3 Dec", claim: "CBAC entry ₹100" },

  { id: "tb", short: "TB follow-up", person: "Ramesh", typeLabel: "TB follow-up · Month 3", detail: "On treatment since August",
    accent: "#4A3A8C", soft: "#E9E1FF",
    lastWhen: "Weekly visit · 19 Nov", lastNotes: ["7 of 7 doses taken. No side effects.", "Nutrition payment due this month."],
    decided: "Check if the nutrition payment arrived",
    lines: [
      { who: "Sunita", me: true, text: "Ramesh ji, aaj ki dawai?", caps: [] },
      { who: "Ramesh", text: "Le li, subah khaali pet.", caps: ["today"] },
      { who: "Sunita", me: true, text: "Is hafte 7 mein se 6 dose.", caps: ["week"] },
      { who: "Ramesh", text: "Mangal ko kaam par tha. Pair mein jhunjhunahat hoti hai.", caps: ["missed", "side"] },
      { who: "Wife", text: "Khana kam kha rahe hain.", caps: ["appetite"] },
      { who: "Ramesh", text: "Poshan ka paisa is mahine nahi aaya.", caps: ["payment"] }
    ],
    items: {
      today: { k: "Today's dose", v: "Taken, morning", q: "le li, subah", s: "heard", ask: "Ask about today's dose", chip: "Dose taken" },
      week: { k: "Doses this week", v: "6 of 7", q: "7 mein se 6", s: "heard", ask: "Count doses in the box", chip: "6 of 7 doses", tone: "warn" },
      missed: { k: "Why a dose was missed", v: "Tuesday, at work", q: "kaam par tha", s: "check", ask: "Ask why a dose was missed", chip: "Missed: at work", tone: "warn" },
      side: { k: "Side effects", v: "Tingling in feet", q: "pair mein jhunjhunahat", s: "heard", ask: "Ask about side effects", chip: "Tingling feet", tone: "alert" },
      appetite: { k: "Appetite", v: "Eating less", q: "khana kam", s: "heard", ask: "Ask about appetite and food", chip: "Eating less", tone: "warn" },
      payment: { k: "Nutrition payment", v: "Not received this month", q: "paisa nahi aaya", s: "heard", ask: "Ask if the nutrition payment arrived (decided last time)", chip: "Payment pending", tone: "warn" },
      contacts: { k: "Family with cough", v: "Not asked", s: "missing", ask: "Does anyone else at home have a cough?", done: "No one", fq: "Ghar mein kisi aur ko khansi hai?", fa: "Nahi, kisi ko nahi.", fw: "Wife" }
    },
    sections: [["Treatment", ["today", "week", "missed"]], ["Health and support", ["side", "appetite", "payment", "contacts"]]],
    alert: "Tingling in the feet has been reported to the TB team (STS) and doctor.", alertAt: 3,
    banner: "Side effect and payment issue sent to the TB team",
    suggestions: [
      ["Report", "Tingling in the feet goes to the TB team and doctor. Saathi has sent it.", "red"],
      ["Explain", "Take the dose before leaving for work. Never take two doses together.", "blue"],
      ["Help", "Ask the TB team to check the bank link for the nutrition payment.", "amber"]
    ],
    questions: [
      ["What if a dose is missed?", "Don't give two doses together. Record the missed dose and tell the TB supervisor, who will advise.", "TB programme (NTEP) guidance"],
      ["How does the nutrition payment work?", "Under Ni-kshay Poshan Yojana, money goes to the patient's bank account by DBT during treatment. The account must be linked and verified in Ni-kshay.", "Ni-kshay Poshan Yojana"]
    ],
    dests: [["NK", "Ni-kshay", "Doses, side effect, payment flag"], ["WA", "WhatsApp · TB team", "Alert sent, reply received"], ["XL", "TB adherence sheet", "Row added"]],
    remind: "Saathi will remind you about Ramesh's next weekly visit on 3 December.", homeDetail: "TB follow-up · Month 3", tag: "TB", docs: "TB treatment card",
    doneLine: "\"Ramesh ka follow-up save ho gaya. TB team ko bata diya.\"", next: "Weekly visit · 3 Dec", claim: "TB support, month 3" }
];

var SCREENS = [
  { id: "home", label: "Home", sub: "Today at a glance" },
  { id: "visits", label: "Visits", sub: "Schedule + new house" },
  { id: "newhouse", label: "New household", sub: "Profile by voice" },
  { id: "profile", label: "Profile created", sub: "Tasks set up" },
  { id: "brief", label: "Before the visit", sub: "Last visit recap" },
  { id: "live", label: "During the visit", sub: "Listens and prompts" },
  { id: "review", label: "Check the form", sub: "Pre-filled" },
  { id: "guide", label: "Advice + ask", sub: "For this family" },
  { id: "sent", label: "Saved and shared", sub: "Done, back home" },
  { id: "ask", label: "Ask Saathi", sub: "Chat assistant" },
  { id: "records", label: "Records", sub: "Logs and where saved" }
];



var STATIC_DONE = [
  { person: "Pooja", what: "New pregnancy registered", time: "9:18" },
  { person: "Shobha ji", what: "BP follow-up · NCD", time: "8:40" }
];
var DONE_TIMES = ["9:24", "10:42", "11:58", "12:40"];

var WEEK = [
  { person: "Sakshi Verma", detail: "BP check at sub-centre", when: "Mon 2 Dec", bar: "#E0A32E" },
  { person: "Golu", detail: "Child visit · 9 months", when: "Sat 30 Nov", bar: "#3B6BE0" },
  { person: "Harish ji", detail: "Screening day · BP and sugar", when: "Tue 3 Dec", bar: "#3B6BE0" },
  { person: "Ramesh", detail: "TB weekly follow-up", when: "Fri 6 Dec", bar: "#7B6BC9" },
  { person: "Meena Sharma", detail: "Newborn Day 14", when: "Wed 4 Dec", bar: "#D93F55" }
];
var OVERDUE = [
  { person: "Lakshmi", detail: "Pregnancy · second Td dose", when: "3 days overdue", bar: "#D93F55" },
  { person: "Bablu", detail: "Child · measles-rubella dose", when: "1 week overdue", bar: "#D93F55" }
];

var NH_LINES = [
  { text: "Naya ghar. Ward 4, mandir ke peeche, Ramdas Pandey ka parivaar.", fields: ["head", "addr"], mem: [] },
  { text: "Ramdas ji 58 saal, patni Kamala 54. Beta Raju 28, bahu Sita 24, teen mahine ka garbh.", fields: [], mem: [0, 1, 2, 3] },
  { text: "Pota Aarav 2 saal ka. Khasra ka doosra teeka baaki hai.", fields: ["abha"], mem: [4] }
];
var NH_FIELDS = { head: ["Head of family", "Ramdas Pandey"], addr: ["Address", "Ward 4, behind the temple"], phone: ["Contact", "Raju's phone"], abha: ["ABHA", "None yet · consent needed"] };
var NH_MEMBERS = [
  { ini: "RP", name: "Ramdas", meta: "Male · 58", tag: "CBAC due", tone: "amber" },
  { ini: "KP", name: "Kamala", meta: "Female · 54", tag: "CBAC due", tone: "amber" },
  { ini: "RJ", name: "Raju", meta: "Male · 28 · eligible couple", tag: "", tone: "blue" },
  { ini: "SP", name: "Sita", meta: "Female · 24 · eligible couple", tag: "Pregnant · 3 mo", tone: "red" },
  { ini: "AP", name: "Aarav", meta: "Male · 2 years", tag: "MR dose 2 due", tone: "blue" }
];
var PROFILE_ACTIONS = [
  { ini: "SP", who: "Sita · pregnant, 3 months", action: "Pregnancy sent to ANM for RCH. First check-up at VHND, 3 Dec.", tone: "red" },
  { ini: "AP", who: "Aarav · 2 years", action: "Child profile created. MR dose 2 added to the vaccine due list.", tone: "blue" },
  { ini: "RP", who: "Ramdas and Kamala · 30+", action: "Family folder created. CBAC screening this week.", tone: "amber" }
];
var CREATED_IN = ["Household line list", "NCD family folder", "Eligible couple register", "RCH, via ANM", "Shaishav child profile"];

var CHAT_QA = [
  ["Which visits are due this week?", "Today: Meena Sharma (newborn Day 7), Harish ji (CBAC), Ramesh (TB follow-up) and Savita Kumari (first newborn visit). Sat 30 Nov: Golu's 9-month visit. Mon 2 Dec: Sakshi Verma's BP check. Tue 3 Dec: Savita's Day 7 visit and the screening day. Fri 6 Dec: Meena Sharma's Day 14 and Ramesh's weekly TB visit.", "Your visit schedule"],
  ["A newborn has fever. What should I do?", "Fever or a cold body in a newborn is a danger sign. Keep the baby warm against the mother, keep breastfeeding, and refer to the PHC the same day.", "MoHFW newborn home visit job aid"],
  ["How much do I get for newborn visits?", "₹250 per newborn once all scheduled home visits are done: 6 visits for a hospital birth, 7 for a home birth. You have 3 newborns in progress.", "NHM ASHA incentive list"],
  ["What are the danger signs in pregnancy?", "Heavy bleeding, high fever, breathlessness, severe headache, blurred vision, labour pain over 12 hours, or water breaking without labour pain. Refer the same day.", "MCP card"]
];
var CHAT_HELLO = "Namaste Sunita. Ask me anything about visits, danger signs, schedules or incentives.";

var PAST_RECORDS = [
  { person: "Shobha ji", type: "NCD follow-up · Today 8:40", mono: "NCD", soft: "#DCE6FF", accent: "#13286E",
    collected: ["BP 150/95", "Medicine daily", "No dizziness"], dests: [["NCD app (CPHC)", "Synced"], ["NCD screening sheet", "Synced"], ["WhatsApp · CHO", "Posted"]], docs: "NCD register" },
  { person: "Pooja", type: "New pregnancy · Yesterday", mono: "PG", soft: "#FFEBC7", accent: "#6B4A00",
    collected: ["2 months", "First child", "ABHA consent"], dests: [["RCH via ANMOL", "Waiting for ANM"], ["Eligible couple register", "Synced"], ["ABHA consent", "Recorded"]], docs: "ANC register, MCP card" }
];

var TONE = {
  ok: { bg: "#DCE6FF", fg: "#13286E" },
  warn: { bg: "#FFEBC7", fg: "#6B4A00" },
  alert: { bg: "#FFE3E0", fg: "#8C2F39" },
  blue: { bg: "#DCE6FF", fg: "#13286E" },
  amber: { bg: "#FFEBC7", fg: "#6B4A00" },
  red: { bg: "#FFE3E0", fg: "#8C2F39" }
};

var FIELD = {
  heard: { label: "Heard", dot: "#3B6BE0", fg: "#1B3FA8" },
  check: { label: "Please check", dot: "#E0A32E", fg: "#6B4A00" },
  missing: { label: "Not asked", dot: "#D93F55", fg: "#8C2F39" },
  done: { label: "Confirmed", dot: "#3B6BE0", fg: "#1B3FA8" }
};

/* ---------- Village map: road graph (drawn in index.html) ---------- */
var MAPG = {"nodes":{"W1":[0,121],"K":[20,122],"A":[50,126],"J1":[130,112],"J2":[248,88],"E1":[354,62],"T1":[146,160],"S1":[156,200],"J6":[262,58],"N2":[276,0],"J3":[92,60],"N3":[74,0],"W2":[0,46],"J4":[292,150],"E2":[354,176],"J8":[40,172],"W3":[0,190]},"edges":[["W1","K",20.0,[0,121,20,122]],["K","A",30.3,[20,122,50,126]],["A","J1",82.3,[50.0,126.0,57.0,127.1,63.8,127.6,70.7,127.5,77.4,126.8,84.1,125.7,90.8,124.2,97.4,122.5,103.9,120.5,110.5,118.4,117.0,116.2,123.5,114.1,130.0,112.0]],["J1","J2",121.6,[130.0,112.0,137.0,109.8,143.9,107.6,150.8,105.3,157.6,102.9,164.3,100.6,171.1,98.4,177.8,96.2,184.5,94.2,191.3,92.3,198.0,90.7,204.9,89.3,211.8,88.2,218.8,87.4,225.9,86.9,233.1,86.8,240.5,87.2,248.0,88.0]],["J2","E1",110.0,[248.0,88.0,255.1,88.4,262.1,88.1,269.0,87.3,275.8,85.9,282.6,84.1,289.3,82.1,295.9,79.7,302.5,77.2,309.0,74.7,315.5,72.2,322.0,69.7,328.4,67.5,334.8,65.5,341.2,63.9,347.6,62.7,354.0,62.0]],["J1","T1",51.9,[130.0,112.0,130.3,118.4,132.2,124.3,135.2,129.8,138.8,135.2,142.2,140.8,144.9,146.6,146.4,152.9,146.0,160.0]],["T1","S1",42.3,[146.0,160.0,145.5,166.5,146.9,172.5,149.5,178.1,152.5,183.4,155.1,188.7,156.5,194.2,156.0,200.0]],["J2","J6",33.6,[248.0,88.0,249.7,81.8,252.5,76.7,255.8,72.2,258.8,68.0,261.1,63.4,262.0,58.0]],["J6","N2",60.4,[262.0,58.0,262.6,52.0,264.2,46.0,266.5,39.9,269.2,33.6,271.8,27.3,274.1,20.8,275.8,14.1,276.6,7.2,276.0,0.0]],["J1","J3",65.2,[130.0,112.0,125.7,105.7,120.8,99.9,115.7,94.5,110.5,89.3,105.5,84.2,101.0,78.8,97.0,73.1,94.0,66.9,92.0,60.0]],["J3","N3",63.5,[92.0,60.0,90.2,53.3,87.7,46.7,84.7,40.0,81.5,33.3,78.5,26.7,76.0,20.0,74.2,13.3,73.4,6.7,74.0,0.0]],["J3","W2",93.7,[92.0,60.0,84.6,58.9,77.4,57.4,70.1,55.7,63.0,53.9,55.9,52.0,48.8,50.1,41.7,48.4,34.7,46.9,27.8,45.7,20.8,44.9,13.9,44.7,6.9,45.0,0.0,46.0]],["J3","J6",177.6,[92.0,60.0,97.7,56.7,103.5,53.6,109.6,50.8,115.9,48.3,122.3,46.0,128.9,44.0,135.6,42.3,142.4,40.8,149.3,39.5,156.2,38.6,163.3,37.9,170.3,37.4,177.4,37.2,184.4,37.3,191.5,37.6,198.5,38.2,205.4,39.1,212.3,40.2,219.0,41.5,225.7,43.1,232.2,45.0,238.5,47.1,244.7,49.4,250.7,52.0,256.5,54.9,262.0,58.0]],["J2","J4",79.2,[248.0,88.0,253.6,93.4,259.2,98.6,264.7,103.6,270.1,108.5,275.1,113.4,279.8,118.2,283.8,123.2,287.3,128.1,289.9,133.3,291.7,138.6,292.4,144.2,292.0,150.0]],["J4","E2",67.5,[292.0,150.0,299.9,154.9,307.4,159.0,314.7,162.5,321.8,165.5,328.6,168.0,335.3,170.1,341.7,172.1,347.9,174.1,354.0,176.0]],["T1","J4",149.9,[146.0,160.0,153.3,162.5,160.6,164.6,167.9,166.4,175.0,167.7,182.2,168.7,189.2,169.4,196.2,169.8,203.1,169.9,210.0,169.7,216.8,169.2,223.5,168.5,230.1,167.6,236.7,166.4,243.2,165.1,249.6,163.6,255.9,162.0,262.2,160.2,268.3,158.3,274.4,156.4,280.4,154.3,286.2,152.2,292.0,150.0]],["A","J8",47.6,[50.0,126.0,46.6,132.1,44.7,138.4,43.8,144.9,43.3,151.6,42.9,158.3,41.9,165.1,40.0,172.0]],["J8","W3",44.5,[40.0,172.0,33.0,176.8,26.1,181.1,19.2,184.8,12.6,187.6,6.2,189.4,0.0,190.0]],["J8","T1",108.8,[40.0,172.0,47.5,174.3,54.8,175.8,62.1,176.8,69.2,177.2,76.3,177.0,83.2,176.5,90.0,175.5,96.8,174.2,103.3,172.7,109.8,171.0,116.2,169.1,122.4,167.2,128.5,165.3,134.5,163.4,140.3,161.6,146.0,160.0]]]};
var MAP = { you: "A", stop: { nb: "J3", pg: "T1", ncd: "J6", tb: "J4" }, color: { nb: "#C8354B", pg: "#B26F00", ncd: "#3B6BE0", tb: "#6C5BC4" }, doneStatic: ["J8", "K"] };
// Shortest walk along the roads between two junctions. Returns { len, pts } (pts as [x, y] pairs, from a to b).
function mapRoute(a, b) {
  if (a === b) return { len: 0, pts: [MAPG.nodes[a]] };
  var dist = {}, prev = {}, left = Object.keys(MAPG.nodes);
  left.forEach(function (k) { dist[k] = Infinity; }); dist[a] = 0;
  while (left.length) {
    left.sort(function (x, y) { return dist[x] - dist[y]; });
    var u = left.shift(); if (u === b || dist[u] === Infinity) break;
    MAPG.edges.forEach(function (e) {
      var v = e[0] === u ? e[1] : e[1] === u ? e[0] : null; if (!v) return;
      var nd = dist[u] + e[2]; if (nd < dist[v]) { dist[v] = nd; prev[v] = { from: u, e: e }; }
    });
  }
  var pts = [], cur = b;
  while (cur !== a) {
    var st = prev[cur]; if (!st) return { len: 1e6, pts: [] };
    var flat = st.e[3], seg = [];
    for (var i = 0; i < flat.length; i += 2) seg.push([flat[i], flat[i + 1]]);
    if (st.e[0] !== st.from) seg.reverse();
    pts = seg.slice(1).concat(pts); cur = st.from;
  }
  return { len: dist[b], pts: [MAPG.nodes[a]].concat(pts) };
}
function mapPathD(seq) {
  var d = "", len = 0;
  for (var i = 0; i + 1 < seq.length; i++) {
    var r = mapRoute(seq[i], seq[i + 1]); len += r.len;
    r.pts.forEach(function (p, j) { d += (i === 0 && j === 0 ? "M " : " L ") + p[0] + " " + p[1]; });
  }
  return { d: d || "M 0 0", len: len };
}
function mapPt(k) { return MAPG.nodes[k]; }
function mapDist(a, b) { return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]); }
function permute(arr) { if (arr.length <= 1) return [arr.slice()]; var out = []; arr.forEach(function (x, i) { var rest = arr.slice(0, i).concat(arr.slice(i + 1)); permute(rest).forEach(function (p) { out.push([x].concat(p)); }); }); return out; }

var WAVE = [8, 14, 22, 12, 18, 26, 10, 16, 24, 14, 8, 20, 28, 16, 10, 22, 14, 18, 26, 12, 8, 16, 20, 10];

var INIT = { li: 0, w: 0, gap: 0, playing: true, sheet: false, sq: 0, vi: 0, screen: "home", checked: {}, ask: -1, consent: true, done: [0], vtab: "today", nh: 1, houseAdded: true, chat: [1], recOpen: 0, homeTab: "today" };

/* ---------- ASHA incentives (NHSRC "ASHA Incentive", January 2025; rural rates) ---------- */
// kw: words (Hinglish + Hindi + English) that tell Saathi this work was done.
var INCENTIVES = [
  { id: "vhnd", prog: "Routine monthly work", act: "Mobilising and attending VHND", amt: 200, cond: "Per session", kw: ["vhnd", "poshan diwas", "टीकाकरण दिवस", "village health day"], approver: "ANM" },
  { id: "vhsnc", prog: "Routine monthly work", act: "Guiding the monthly VHSNC / MAS meeting", amt: 150, cond: "Per month", kw: ["vhsnc", "samiti", "समिति", "mahila arogya", "mas meeting"], approver: "MO, PHC" },
  { id: "phcmeet", prog: "Routine monthly work", act: "Attending the monthly PHC meeting", amt: 150, cond: "Per month", kw: ["phc meeting", "block meeting", "मीटिंग"], approver: "MO, PHC" },
  { id: "linelist", prog: "Routine monthly work", act: "Household line listing", amt: 300, cond: "Start of the year, updated every 6 months", kw: ["naya ghar", "new household", "survey", "line list", "सर्वे", "parivar ka naam"], approver: "ANM" },
  { id: "register", prog: "Routine monthly work", act: "Village health register, birth and death registration", amt: 300, cond: "Per month", kw: ["register", "रजिस्टर", "janam", "death", "मृत्यु"], approver: "ANM" },
  { id: "duelist", prog: "Routine monthly work", act: "Due lists: immunisation, ANC, eligible couples", amt: 300, cond: "Per list, per month", kw: ["due list", "list banayi", "सूची"], approver: "ANM" },
  { id: "anc", prog: "Pregnancy (JSY)", act: "Ensuring antenatal care", amt: 300, cond: "After her ANC check-ups are done", kw: ["garbh", "गर्भ", "pregnant", "anc", "pet se", "जांच", "pregnancy"], approver: "ANM" },
  { id: "inst", prog: "Pregnancy (JSY)", act: "Facilitating delivery in a hospital", amt: 300, cond: "After the delivery at a facility", kw: ["delivery", "डिलीवरी", "hospital le gayi", "prasav", "प्रसव", "janam hospital"], approver: "MO" },
  { id: "epmsma", prog: "Pregnancy (JSY)", act: "Taking a high-risk pregnant woman to the facility (E-PMSMA)", amt: 300, cond: "₹300, plus ₹100 per visit for up to 3 visits", kw: ["high risk", "sujan", "सूजन", "sar dard", "bp zyada", "khoon kam", "anaemia"], approver: "MO" },
  { id: "epmsma45", prog: "Pregnancy (JSY)", act: "Healthy outcome for a high-risk pregnancy", amt: 500, cond: "Mother and baby well 45 days after delivery", kw: [], approver: "MO" },
  { id: "mdeath", prog: "Pregnancy (JSY)", act: "Reporting a maternal death within 24 hours", amt: 200, cond: "Phone the PHC Medical Officer", kw: ["maut", "मौत", "death of woman"], approver: "MO" },
  { id: "hbnc", prog: "Newborn and child", act: "Newborn and mother home visits (HBNC)", amt: 250, cond: "After 6 visits (hospital birth) or 7 (home birth)", kw: ["newborn", "naya bachcha", "नवजात", "janam ke baad", "baby", "naal", "नाल", "doodh peeta"], approver: "ANM" },
  { id: "hbyc", prog: "Newborn and child", act: "Young child home visits (HBYC)", amt: 250, cond: "₹50 per visit at 3, 6, 9, 12 and 15 months", kw: ["9 mahine", "chhota bachcha", "toddler", "hbyc", "khana khilana"], approver: "ANM" },
  { id: "lbw", prog: "Newborn and child", act: "Follow-up of low-weight or SNCU babies", amt: 50, cond: "Per quarter, 3 months to 1 year", kw: ["kam wajan", "कम वजन", "sncu", "low weight"], approver: "ANM" },
  { id: "fullimm", prog: "Immunisation", act: "Full immunisation of a child under 1", amt: 100, cond: "When all vaccines under 1 year are done", kw: ["sab teeke", "saare teeke", "teeke lag", "सारे टीके", "full immunisation", "teeka", "टीका", "vaccine"], approver: "ANM" },
  { id: "imm2", prog: "Immunisation", act: "Complete immunisation up to 2 years", amt: 75, cond: "After the 1–2 year vaccines", kw: ["booster", "do saal", "2 saal ke teeke"], approver: "ANM" },
  { id: "riday", prog: "Immunisation", act: "Mobilising children for a routine immunisation session", amt: 150, cond: "Per session", kw: ["teeka diwas", "session", "bachchon ko laayi"], approver: "ANM" },
  { id: "space2", prog: "Family planning", act: "Couple keeps a 2-year gap after marriage", amt: 500, cond: "Paid after 2 years", kw: ["shaadi", "शादी", "gap rakh", "antar rakh", "अंतर रख"], approver: "ANM" },
  { id: "space3", prog: "Family planning", act: "Couple keeps a 3-year gap after the first child", amt: 500, cond: "Paid after 3 years", kw: ["doosra bachcha", "पहला बच्चा", "first child", "spacing"], approver: "ANM" },
  { id: "antara", prog: "Family planning", act: "Antara injection (MPA)", amt: 100, cond: "Per dose", kw: ["antara", "अंतरा", "injection", "suyi"], approver: "ANM" },
  { id: "ppiucd", prog: "Family planning", act: "Escorting for PPIUCD (Copper-T after delivery)", amt: 150, cond: "Per case", kw: ["copper", "कॉपर", "ppiucd", "iucd"], approver: "MO" },
  { id: "cbac", prog: "NCD screening", act: "CBAC form for a person aged 30+", amt: 10, cond: "Per person, one time", kw: ["cbac", "bp sugar", "screening", "sugar", "शुगर", "beedi", "बीड़ी", "kamar"], approver: "CHO" },
  { id: "ncdfu", prog: "NCD screening", act: "Follow-up of BP, diabetes or cancer treatment", amt: 50, cond: "Per case, to start and keep treatment", kw: ["bp ki dawai", "sugar ki dawai", "दवाई", "follow up", "medicine daily"], approver: "CHO" },
  { id: "abha", prog: "Other", act: "ABHA ID created and seeded", amt: 10, cond: "Per account", kw: ["abha", "आभा", "health id", "aadhaar"], approver: "ANM" },
  { id: "tbcure", prog: "Tuberculosis", act: "TB treatment supporter", amt: 1000, cond: "When treatment is completed or cured", kw: ["tb ki dawai", "dots", "goli roz", "7 mein se", "treatment supporter"], approver: "STS, TB unit" },
  { id: "tbinf", prog: "Tuberculosis", act: "Referring a person with TB symptoms (informant)", amt: 500, cond: "If TB is confirmed after referral", kw: ["khansi", "खांसी", "cough", "pasina", "पसीना", "balgam", "बलगम", "tb"], approver: "STS, TB unit" },
  { id: "tbbank", prog: "Tuberculosis", act: "Seeding the patient's bank details in Ni-kshay", amt: 50, cond: "Within 15 days of treatment start", kw: ["paisa nahi aaya", "nikshay", "निक्षय", "bank", "500 rupaye"], approver: "STS, TB unit" },
  { id: "tpt", prog: "Tuberculosis", act: "TB preventive treatment completed", amt: 250, cond: "Per person", kw: ["ghar mein kisi aur", "contact", "preventive"], approver: "STS, TB unit" },
  { id: "malaria", prog: "Malaria and fevers", act: "Blood slide or rapid test for malaria", amt: 15, cond: "Per test", kw: ["thand", "kaanp", "कांप", "thand lagke bukhar", "malaria", "मलेरिया", "rdt"], approver: "MPW" },
  { id: "malariatx", prog: "Malaria and fevers", act: "Complete treatment of a malaria (Pf) case", amt: 200, cond: "Per confirmed case", kw: ["malaria positive", "malaria ki dawai"], approver: "MPW" },
  { id: "dengue", prog: "Malaria and fevers", act: "Dengue and chikungunya source reduction", amt: 200, cond: "₹1 per house, up to 200 houses a month", kw: ["machhar", "मच्छर", "paani jama", "dengue", "डेंगू", "larva"], approver: "MPW" },
  { id: "leprosy", prog: "Leprosy", act: "Early referral of a leprosy case", amt: 250, cond: "Per confirmed case", kw: ["daag", "दाग", "sunn", "सुन्न", "patch", "leprosy", "कुष्ठ"], approver: "MO" },
  { id: "sam", prog: "Nutrition", act: "Referring a severely malnourished child to NRC", amt: 300, cond: "₹100 referral, ₹200 follow-up", kw: ["bahut kamzor", "कमजोर", "sukha", "nrc", "kuposhan", "कुपोषण"], approver: "MO" },
  { id: "ifa", prog: "Nutrition", act: "IFA compliance (Anaemia Mukt Bharat)", amt: 50, cond: "Per woman per month (₹100 per child 6–59 months)", kw: ["ifa", "iron", "laal goli", "आयरन"], approver: "ANM" },
  { id: "toilet", prog: "Other", act: "Motivating a household to build and use a toilet", amt: 75, cond: "Per household", kw: ["toilet", "शौचालय", "sauchalay", "latrine"], approver: "Gram panchayat" }
];
// Which incentives each visit counts toward. "need" = items that must be captured in the visit.
var VISIT_INC = {
  nb: [{ inc: "hbnc", st: "waiting", note: "₹250 is paid once all 6 newborn visits (Day 3 to Day 42) are checked." }],
  pg: [{ inc: "anc", st: "building", note: "Counts toward ₹300 once her ANC check-ups are done." },
       { inc: "epmsma", st: "waiting", need: ["swelling", "headache"], note: "Swelling with headache is high risk. Take her to the PHC for E-PMSMA: ₹300 + ₹100 a visit." },
       { inc: "ifa", st: "waiting", need: ["ifa"], note: "Restart her IFA tablets; ₹50 a month when she takes them." }],
  ncd: [{ inc: "cbac", st: "waiting", need: ["age"], note: "₹10 for this CBAC form." },
        { inc: "tbinf", st: "building", need: ["cough"], note: "Cough and night sweats: refer for a TB test. ₹500 if TB is confirmed." },
        { inc: "ncdfu", st: "building", need: ["family"], note: "Score 7: refer for a BP and sugar check. ₹50 once treatment starts." }],
  tb: [{ inc: "tbcure", st: "building", note: "Each weekly visit counts. ₹1,000 when he completes treatment." },
       { inc: "tbbank", st: "waiting", need: ["payment"], note: "His ₹500 payment has not come. Seed his bank details in Ni-kshay: ₹50." }]
};
var EARN_STATIC = [
  { who: "Rekha Devi", what: "Newborn and mother home visits (HBNC)", amt: 250, st: "waiting", when: "today", time: "Yesterday", approver: "ANM Kavita", note: "All 6 visits done yesterday (Day 42). ANM checks the visit cards." },
  { who: "Shobha ji", what: "Follow-up of BP treatment", amt: 50, st: "approved", when: "today", time: "Yesterday", note: "In the next payment" },
  { who: "Savita Kumari", what: "Facilitating delivery in a hospital (JSY)", amt: 300, st: "waiting", when: "today", time: "26 Nov", approver: "MO, PHC", note: "MO checks the delivery record at the PHC" },
  { who: "Pooja", what: "ABHA ID created and seeded", amt: 10, st: "waiting", when: "week", time: "Yesterday", approver: "ANM Kavita", note: "ANM confirms the ABHA ID in RCH" },
  { who: "Golu", what: "Full immunisation of a child under 1", amt: 100, st: "approved", when: "week", time: "Tue 24 Nov", note: "In the next payment" },
  { who: "Ward 4 VHND", what: "Mobilising and attending VHND", amt: 200, st: "approved", when: "week", time: "Mon 23 Nov", note: "In the next payment" },
  { who: "Monthly routine work", what: "Meetings, registers and due lists for November", amt: 1500, st: "waiting", when: "month", time: "November", approver: "MO, PHC", note: "VHSNC ₹150 · PHC meeting ₹150 · register ₹300 · 3 due lists ₹900." },
  { who: "October payment", what: "Paid to your bank (DBT)", amt: 4850, st: "paid", when: "month", time: "10 Nov", note: "Received in your SBI account" },
  { who: "Ramesh", what: "Referring a person with TB symptoms (informant)", amt: 500, st: "paid", when: "month", time: "10 Nov", note: "TB was confirmed after your referral" }
];
var PAY_ST = {
  paid: { label: "Paid", bg: "#3B6BE0", fg: "#FFFFFF" },
  approved: { label: "Approved", bg: "#DCE6FF", fg: "#13286E" },
  waiting: { label: "Waiting for approval", bg: "#FFEBC7", fg: "#6B4A00" },
  building: { label: "In progress", bg: "#EEF2FC", fg: "#4A4F6A" }
};
var FIND_EXAMPLES = ["Took a woman to the hospital for delivery", "Bachche ko saare teeke lag gaye", "Do hafte se khansi aur raat ko pasina", "Thand lagke bukhar aata hai", "Naya ghar, parivaar ka naam likha", "Antara injection lagwaya"];
var NEXT_PAYMENT_DATE = "10 Dec";
function rupees(n) { return "₹" + Number(n).toLocaleString("en-IN"); }
function incById(id) { for (var i = 0; i < INCENTIVES.length; i++) if (INCENTIVES[i].id === id) return INCENTIVES[i]; return null; }
// Find incentives that match what the ASHA says she did (used when she is not sure what counts).
function findIncentives(text) {
  var t = " " + String(text || "").toLowerCase() + " ";
  var scored = INCENTIVES.map(function (inc) {
    var n = inc.kw.filter(function (k) { return t.indexOf(k.toLowerCase()) >= 0; }).length;
    var words = inc.act.toLowerCase().split(/[^a-z]+/).filter(function (w) { return w.length > 4 && t.indexOf(w) >= 0; }).length;
    return { inc: inc, score: n * 2 + words };
  }).filter(function (x) { return x.score > 0; });
  scored.sort(function (a, b) { return b.score - a.score; });
  return scored.slice(0, 3).map(function (x) { return x.inc; });
}

/* ---------- What is being talked about? ----------
 * Words that tell Saathi which checklist item a sentence is about, whether it is
 * the ASHA's question or the family's answer. Hinglish and Hindi spellings.
 * and: every listed group must also appear · not: none of these may appear.
 */
var MOTHER_WORDS = ["rekha", "रेखा", "aapko", "aapka", "apko", "आपको", "आपका", "maa ", "मां", "माँ", "mother", "mujhe", "मुझे"];
var TOPIC_KW = {
  nb: {
    weight: { kw: ["wajan", "wazan", "vajan", "weight", "वजन", "वज़न", "kilo", "किलो", "taula", "तौल"] },
    temp: { kw: ["taapman", "tapman", "तापमान", "temperature", "bukhar", "bukhaar", "बुखार", "thanda", "ठंडा", "garam", "गरम"], not: MOTHER_WORDS },
    feed: { kw: ["doodh", "दूध", "feed", "pila", "पिला", "peeta", "पीता", "stanpan", "स्तनपान"] },
    latch: { kw: ["pakad", "पकड़", "latch", "chus", "चूस", "chhati", "छाती"] },
    cord: { kw: ["naal", "नाल", "nabhi", "नाभि", "cord"] },
    eyes: { kw: ["aankh", "ankh", "आंख", "आँख", "eye", "kichad", "कीचड़"] },
    skin: { kw: ["peela", "peele", "पीला", "पीले", "yellow", "hatheli", "हथेली", "talwe", "तलवे", "jaundice"] },
    mtemp: { kw: ["taapman", "tapman", "तापमान", "temperature", "bukhar", "bukhaar", "बुखार"], and: [MOTHER_WORDS] },
    bleed: { kw: ["khoon", "खून", "bleeding", "srav", "स्राव"] }
  },
  pg: {
    ifa: { kw: ["ifa", "iron", "आयरन", "laal goli", "लाल गोली", "khoon ki goli"] },
    calcium: { kw: ["calcium", "कैल्शियम", "safed goli", "सफेद गोली"] },
    td: { kw: [" td", "teeka", "teeke", "टीका", "टीके", "tika", "injection"] },
    swelling: { kw: ["sujan", "soojan", "सूजन", "swelling"] },
    headache: { kw: ["sar dard", "sir dard", "सर दर्द", "सिर दर्द", "headache"] },
    vision: { kw: ["dhundh", "धुंध", "धुँध", "blur", "dikhai", "दिखाई"] },
    bleed: { kw: ["khoon", "खून", "bukhar", "bukhaar", "बुखार", "bleeding"], not: ["khoon ki goli"] },
    place: { kw: ["delivery", "डिलीवरी", "prasav", "प्रसव", "janam", "ghar par", "घर पर", "kahan karayengi"] },
    transport: { kw: ["gaadi", "gadi", "गाड़ी", "गाडी", "ambulance", "एम्बुलेंस", "102", "108", "transport", "kaise jayengi"] },
    companion: { kw: ["saath", "साथ", "kaun jayega", "कौन जाएगा", "saas", "सास"] }
  },
  ncd: {
    age: { kw: ["umar", "umr", "उम्र", "age", "saal", "साल"], not: ["do hafte", "हफ्ते"] },
    tobacco: { kw: ["beedi", "bidi", "बीड़ी", "बीडी", "cigarette", "सिगरेट", "tambaku", "तंबाकू", "gutkha", "गुटखा"] },
    alcohol: { kw: ["sharab", "शराब", "daru", "दारू", "alcohol"] },
    waist: { kw: ["kamar", "कमर", "waist"] },
    activity: { kw: ["khet", "खेत", "exercise", "kasrat", "kaam karte", "chalte", "walk", "mehnat"] },
    family: { kw: ["pitaji", "पिताजी", "parivar", "परिवार", "sugar", "शुगर", "diabetes", " bp", "बीपी", "dil ki"] },
    cough: { kw: ["khansi", "khaansi", "खांसी", "खाँसी", "cough"], not: ["ghar mein kisi"] },
    sweats: { kw: ["pasina", "paseena", "पसीना", "sweat"] },
    blood: { kw: ["balgam", "बलगम", "sputum", "thook", "थूक"] },
    wtloss: { kw: ["wajan kam", "वजन कम", "weight loss", "dubla", "दुबला"] }
  },
  tb: {
    today: { kw: ["aaj", "आज", "subah", "सुबह"], and: [["dawai", "दवाई", "dava", "दवा", "goli", "गोली", "dose", "le li", "ले ली"]] },
    week: { kw: ["hafte", "हफ्ते", "week", "dibba", "डिब्बा", "box", "mein se", "में से"] },
    missed: { kw: ["chhoot", "छूट", "bhool", "भूल", "miss", "kyun nahi", "kaam par"] },
    side: { kw: ["jhunjhun", "झुनझुन", "jalan", "जलन", "ulti", "उल्टी", "chakkar", "चक्कर", "side effect", "takleef", "तकलीफ"] },
    appetite: { kw: ["khana", "खाना", "bhookh", "भूख", "appetite"] },
    payment: { kw: ["paisa", "पैसा", "paise", "पैसे", "payment", "nikshay", "निक्षय", "500"] },
    contacts: { kw: ["kisi aur", "किसी और", "ghar mein kisi", "family mein"] }
  }
};
function itemTopics(visitId, text) {
  var t = " " + String(text || "").toLowerCase().replace(/[।,!?;:"“”]/g, " ").replace(/\s+/g, " ") + " ";
  var map = TOPIC_KW[visitId] || {};
  var hits = [];
  Object.keys(map).forEach(function (id) {
    var r = map[id], pos = -1;
    r.kw.forEach(function (k) { var i = t.indexOf(k); if (i >= 0 && (pos < 0 || i < pos)) pos = i; });
    if (pos < 0) return;
    if (r.not && r.not.some(function (k) { return t.indexOf(k) >= 0; })) return;
    if (r.and && !r.and.every(function (group) { return group.some(function (k) { return t.indexOf(k) >= 0; }); })) return;
    hits.push({ id: id, pos: pos });
  });
  hits.sort(function (a, b) { return a.pos - b.pos; });
  return hits.map(function (h) { return h.id; });
}

/* ---------- Final design: one connected cast ----------
 * Every household has one visit, and the same names are used on Home, the map,
 * Visits, Before the visit, the transcript, the forms, the saved screen and Earnings.
 *   Meena Sharma   newborn (baby Raghav), Day 7       Sharma family, Ward 2
 *   Harish ji      CBAC screening, 52                 Ward 3
 *   Ramesh         TB follow-up, month 3              Ward 3
 *   Savita Kumari  newborn (baby girl), Day 5         Ward 4
 *   Sakshi Verma   pregnancy, 7 months · Kunal Yadav CBAC · Mohan Lal TB    (can be added)
 * Yesterday: Rekha Devi (newborn, last of 6 visits), Pooja (pregnancy registered), Shobha ji (BP follow-up).
 */
(function () {
  function cloneVisit(base, map) { var s = JSON.stringify(base); Object.keys(map).forEach(function (k) { s = s.split(k).join(map[k]); }); return JSON.parse(s); }
  var ncd = VISITS[2], tb = VISITS[3];
  // Pregnancy: Sakshi Verma (the earlier screens called her Meena, which clashed with Meena Sharma).
  var pg = cloneVisit(VISITS[1], { "Meena": "Sakshi", "27 November": "2 December", "27 Nov": "2 Dec", "kal BP dekhengi": "Monday ko BP dekhengi", "tomorrow morning": "on Monday morning" });
  pg.person = "Sakshi Verma"; VISITS[1] = pg;
  pg.members = [{ ini: "SV", name: "Sakshi Verma", rec: [1], why: "Pregnant, 7 months · monthly ANC visit, BP check on 2 Dec." }, { ini: "AV", name: "Amit Verma", rec: [2], why: "Husband, 34 · CBAC not done this year." }];

  // Newborn: Meena Sharma and baby Raghav (was Rekha Devi in the earlier screens).
  var nb = cloneVisit(VISITS[0], { "Rekha Devi": "Meena Sharma", "Rekha": "Meena", "4 December": "6 December", "4 Dec": "6 Dec", "visit 3 of 6": "visit 2 of 6", "Day 3 · 23 Nov": "Day 3 · 25 Nov" });
  VISITS[0] = nb;
  nb.lastNotes = ["Baby 2.5 kg, feeding well, cord clean.", "Meena ko shaam me bukhar tha."];
  nb.lastDate = "25 Nov · Day 3";
  nb.decided = "Check Meena's temperature today";
  var sv = { weight: "2.6 kg", temp: "98.4°F", feed: "8–10 times a day", latch: "Good attachment", cord: "Oil being applied", eyes: "Mild discharge", skin: "Not yellow", mtemp: "About 99°F", bleed: "Reducing" };
  Object.keys(sv).forEach(function (k) { nb.items[k].sv = sv[k]; });
  nb.checkOrder = ["weight", "temp", "feed", "latch", "cord", "eyes", "skin", "mtemp", "bleed"];
  nb.demo = [
    { who: "Sunita", me: true, text: "Namaste Meena ji, pichhli baar aapko bukhaar tha, ab kaisa hai?", caps: [], asks: ["mtemp"] },
    { who: "Family", text: "Ab theek hai didi, 99 ke aas paas hai", caps: ["mtemp"] },
    { who: "Sunita", me: true, text: "Raghav ka wajan kitna hai?", caps: [], asks: ["weight"] },
    { who: "Family", text: "Do kilo chhe sau gram", caps: ["weight"] },
    { who: "Sunita", me: true, text: "Naal par kuch lagate ho?", caps: [], asks: ["cord"] },
    { who: "Family", text: "Haan, Shanti ji thoda tel lagati hain", caps: ["cord"] },
    { who: "Sunita", me: true, text: "Aankh mein kichad to nahi aata?", caps: [], asks: ["eyes"] },
    { who: "Unclear", text: "… [shor / too quiet] …", caps: [], noisy: true },
    { who: "Sunita", me: true, text: "Shor mein sunai nahi diya. Ek baar phir boliye?", caps: [], asks: [] },
    { who: "Family", text: "Thoda sa kichad aata hai", caps: ["eyes"] },
    { who: "Sunita", me: true, text: "Din mein kitni baar doodh peeta hai?", caps: [], asks: ["feed"] },
    { who: "Family", text: "Din mein 8-10 baar", caps: ["feed"] },
    { who: "Sunita", me: true, text: "Ek baar doodh pilaiye, latch dekh loon.", caps: [], asks: ["latch"] },
    { who: "Family", text: "Haan didi, achhe se pakad raha hai", caps: ["latch"] },
    { who: "Sunita", me: true, text: "Hatheli aur talwe dikhaiye, peele to nahi?", caps: [], asks: ["skin"] },
    { who: "Family", text: "Nahi, saaf hain", caps: ["skin"] },
    { who: "Sunita", me: true, text: "Raghav ka taapman 98.4 hai, theek hai.", caps: ["temp"], asks: ["temp"] },
    { who: "Sunita", me: true, text: "Aur khoon ab kam hua?", caps: [], asks: ["bleed"] },
    { who: "Family", text: "Haan, khoon ab kam hai", caps: ["bleed"] }
  ];
  nb.members = [{ ini: "MS", name: "Meena Sharma", rec: [0], why: "Mother, 24 · Day 7 after delivery. Newborn visit for her and baby Raghav." },
    { ini: "PS", name: "Parveshwar Sharma", rec: [2], why: "Husband, 31 · turned 30 this year, no CBAC screening yet." },
    { ini: "SS", name: "Shanti Sharma", rec: [2], why: "Mother-in-law, 56 · BP was 140/90 at the June survey." }];
  nb.forms = [
    { tag: "Member 1  ·  New Born ", name: "Raghav Sharma", fields: [["Age", "7 days"], ["Weight", "weight", "2.6 kg"], ["Feeding Schedule", "feed", "8-10 Times a day"], ["Latching on Breast", "latch", "Good Attachment"], ["Cord", "cord", "Oil being applied"], ["Eyes", "eyes", "Mild Discharge"], ["Color Palm and Soles", "skin", "Normal"]],
      summary: "Healthy weight and normal palms. Latching is good. Need to pay attention to mild discharge from eyes and oil application on the cord.", chips: ["HBNC", "U-WIN"] },
    { tag: "Member 2  ·  Mother", name: "Meena Sharma", fields: [["Age", "24 years"], ["Weight", "61 kg"], ["Meena’s Temperature", "mtemp", "About 99°F, settling"], ["Meena's bleeding", "bleed", "Reducing"]],
      summary: "Healthy post partum recovery. Fever is better since the last visit and bleeding has reduced. Feet swelling is better. If fever returns, refer to PHC.", chips: ["HBNC", "U-WIN"] }
  ];
  nb.remind = "Saathi will remind you about the Day 14 visit on 6 December.";

  // Harish ji and Ramesh keep their own data.
  ncd.members = [{ ini: "HJ", name: "Harish ji", rec: [2], why: "52 · listed as 30+, first CBAC screening this year." }, { ini: "SD", name: "Sarla Devi", rec: [2], why: "Wife, 48 · CBAC not done yet." }];
  tb = cloneVisit(tb, { "3 December": "6 December", "3 Dec": "6 Dec" }); VISITS[3] = tb;
  tb.members = [{ ini: "RM", name: "Ramesh", rec: [3], why: "On TB treatment, month 3 · weekly follow-up." }, { ini: "GK", name: "Geeta", rec: [3], why: "Wife, 34 · lives with a TB patient, needs contact screening." }];

  // Savita Kumari: her newborn daughter, Day 5. She had a hospital delivery (JSY in Earnings).
  var sav = cloneVisit(nb, { "2.6 kg": "2.7 kg", "2.6 kilo": "2.7 kilo", "Meena Sharma": "Savita Kumari", "Meena": "Savita", "Day 7": "Day 3", "visit 2 of 6": "visit 1 of 6", "7 days": "3 days", "Baby boy": "Baby girl", "Raghav Sharma": "Munni Kumari", "Raghav ka": "Munni ka", "Raghav": "Munni", "Parveshwar Sharma": "Ravi Kumar", "Shanti Sharma": "Lalita Devi", "Shanti ji": "Lalita ji", "achhe se pakad raha": "achhe se pakad rahi", "doodh peeta": "doodh peeti", "Day 14": "Day 7", "6 December": "3 December", "6 Dec": "3 Dec", "Fever is better since the last visit and bleeding has reduced. Feet swelling is better.": "Mild temperature after coming home, bleeding is reducing." });
  sav.detail = "Baby girl, 3 days · visit 1 of 6";
  sav.lastNotes = ["Hospital delivery on 26 Nov at CHC, baby 2.7 kg.", "Discharged 28 Nov. First home visit today."];
  sav.lastDate = "28 Nov · Discharge"; sav.lastWhen = "Discharge · 28 Nov";
  sav.decided = "Check feeding and the cord on the first visit";
  sav.demo[0] = { who: "Sunita", me: true, text: "Namaste Savita ji, ghar aakar kaisa lag raha hai? Bukhaar to nahi?", caps: [], asks: ["mtemp"] };
  sav.demo[1] = { who: "Family", text: "Halka sa hai didi, 99 ke aas paas", caps: ["mtemp"] };
  sav.demo[3] = { who: "Family", text: "Do kilo saat sau gram", caps: ["weight"] };
  sav.items.weight.sv = "2.7 kg"; sav.forms[0].fields[1] = ["Weight", "weight", "2.7 kg"];
  sav.members = [{ ini: "SK", name: "Savita Kumari", rec: [0], why: "Mother, 22 · Day 3, first home visit after hospital delivery." },
    { ini: "RK", name: "Ravi Kumar", rec: [], why: "Husband, 26 · nothing due today." },
    { ini: "LD", name: "Lalita Devi", rec: [2], why: "Mother-in-law, 52 · CBAC due this year." }];
  sav.remind = "Saathi will remind you about the Day 7 visit on 3 December.";
  sav.doneLine = "\"Savita ka pehla visit save ho gaya.\" Saathi will remind you on 3 December."; sav.next = "Day 7 · 3 Dec"; sav.claim = "Newborn visit 1 of 6";
  sav.forms[1].fields[0] = ["Age", "22 years"]; sav.forms[1].fields[1] = ["Weight", "54 kg"];
  VISITS.push(sav);                                                                                   // 4
  VISITS.push(pg);     // 5
  var kun = cloneVisit(ncd, { "Harish ji": "Kunal Yadav", "Harish": "Kunal", "52 years": "46 years", "HH-0142": "HH-0207" }); kun.members = [{ ini: "KY", name: "Kunal Yadav", rec: [2], why: "46 · listed as 30+, first CBAC screening this year." }]; VISITS.push(kun);   // 6
  var moh = cloneVisit(tb, { "Ramesh": "Mohan Lal", "since August": "since October", "month 3": "month 2", "Month 3": "Month 2" }); moh.members = [{ ini: "ML", name: "Mohan Lal", rec: [3], why: "On TB treatment, month 2 · weekly follow-up." }]; VISITS.push(moh);                              // 7
  VISITS.forEach(function (v) { if (!v.lastDate) v.lastDate = v.lastWhen.split(" · ").reverse().join(" · "); });
})();

// A household registered by voice becomes a real visit with its own names.
function visitForNewFamily(p) {
  var preg = p.members.filter(function (m) { return m.preg; })[0];
  var base = preg ? VISITS[1] : VISITS[2];
  var who = preg ? preg.full : (p.head || "New family");
  var first = who.split(" ")[0];
  var v = JSON.parse(JSON.stringify(base).split(preg ? "Sakshi" : "Harish ji").join(first).split("pehle bhi kiya tha").join("ghar ke paas hi").split("Second pregnancy").join("First pregnancy"));
  v.person = who;
  v.typeLabel = preg ? "Pregnancy visit · " + preg.preg + (preg.preg === 1 ? " month" : " months") : "NCD screening · CBAC";
  v.detail = preg ? "First pregnancy check-up · registered today" : "Registered today";
  v.lastNotes = ["Registered today: " + p.members.length + " members, " + (p.address || "address to confirm") + "."];
  if (preg) v.lastNotes.push(first + " ka " + preg.preg + " mahine ka garbh hai, aakhri mahwari ki tareekh pata karni hai.");
  v.lastDate = "Today · Registration";
  v.decided = p.ask ? "Ask " + p.ask.replace(", to fix her due date", "") : "Do the CBAC form for " + first;
  v.members = p.members.slice(0, 5).map(function (m) {
    var rec = m.preg ? [1] : (m.unit === "months" || m.age < 6 ? [0] : (m.age >= 30 ? [2] : []));
    var who = (m.rel ? m.rel.charAt(0).toUpperCase() + m.rel.slice(1) + ", " : "") + m.age + (m.unit === "months" ? " months" : "");
    var why = m.preg ? who + " · pregnant, " + m.preg + " months. First ANC check-up." : (rec[0] === 0 ? who + " · child, check vaccines and growth." : (rec[0] === 2 ? who + " · 30+, CBAC screening due." : who + " · nothing due today."));
    return { ini: m.ini, name: m.full, rec: rec, why: why };
  });
  v.remind = "Saathi will remind you about " + first + "'s check-up on 3 December.";
  return v;
}

var FORM_OPTIONS = ["Bacche Ki Sehat (HBNC / U-WIN)", "Garbhwati Mahila (ANC / RCH)", "30+ Bimari Jaanch (NCD / CBAC)", "TB / Bukhaar Follow-up (Ni-kshay)"];
var FORM_OF_TYPE = { nb: 0, pg: 1, ncd: 2, tb: 3 };

// Households. The list subtitle is always the visit's own type, so names and visits never disagree.
// x, y: the house on the Home map (route card coordinates).
var HOUSEHOLDS = [
  { id: "meena", vi: 0, seen: "Visited 25 Nov", x: 144, y: 190, node: "D", near: "Main Road, near the Nawadkar Aali corner" },
  { id: "harish", vi: 2, seen: "Visited in June", x: 229, y: 150, node: "J", near: "Main Road junction, below Kaalbhairavnath Mandir" },
  { id: "ramesh", vi: 3, seen: "Visited 19 Nov", x: 228, y: 262, node: "N", near: "Lane off Marathi Shala Road" },
  { id: "savita", vi: 4, seen: "Discharged 28 Nov", x: 300, y: 243, node: "Q", near: "Marathi Shala Road" },
  { id: "sakshi", vi: 1, seen: "Visited 26 Oct", x: 60, y: 166, node: "R", near: "Jadhav Ali Road" },
  { id: "kunal", vi: 6, seen: "Visited 3 weeks ago", x: 244, y: 112, node: "K", near: "North road, past the mandir" },
  { id: "mohan", vi: 7, seen: "Visited 19 Nov", x: 165, y: 215, node: "C", near: "Behind the Nawadkar Aali houses" }
];
HOUSEHOLDS.forEach(function (h) { h.name = VISITS[h.vi].person; h.sub = VISITS[h.vi].typeLabel; });
// Village lanes traced from the map (route card coordinates). Routes follow these, not straight lines.
var MAP_START = { x: 95, y: 284, node: "A" };   // Sunita's home at Chandani chowk, where the day starts
var MAP_NODES = { A: [95, 284], B: [101, 272], C: [125, 222], D: [140, 190], E: [100, 178], F: [92, 172], R: [60, 166], G: [24, 160], H: [20, 214], I: [60, 218], S: [92, 220],
  P: [186, 181], J: [228, 158], T: [231, 128], K: [232, 100], L: [252, 188], Q: [300, 243], M: [320, 265], N: [228, 262], O: [285, 287] };
var MAP_EDGES = ["AB", "BC", "CD", "DE", "EF", "FR", "RG", "GH", "HI", "IS", "SC", "DP", "PJ", "JT", "TK", "JL", "LQ", "QM", "LN", "NO"];
var MAP_M_PER_PX = 3.5;   // about 3.5 metres per map pixel
var MAP_WALK_M_PER_MIN = 70;
var TODAY = ["meena", "harish", "ramesh", "savita"];
var DAYS = [
  { d: "Thu", n: "28", label: "Thu, 28-Nov-2026", list: [["Rekha Devi", "Newborn visit · Day 42 · done"], ["Pooja", "New pregnancy registered · done"], ["Shobha ji", "BP follow-up · NCD · done"]] },
  { d: "Fri", n: "29", label: "Fri, 29-Nov-2026", today: true },
  { d: "Sat", n: "30", label: "Sat, 30-Nov-2026", list: [["Golu", "Child visit · 9 months"]] },
  { d: "Sun", n: "1", label: "Sun, 01-Dec-2026", list: [] },
  { d: "Mon", n: "2", label: "Mon, 02-Dec-2026", list: [["Sakshi Verma", "BP check at sub-centre"]] },
  { d: "Tue", n: "3", label: "Tue, 03-Dec-2026", list: [["Savita Kumari", "Newborn visit · Day 7"], ["Harish ji", "Screening day · BP and sugar"]] },
  { d: "Wed", n: "4", label: "Wed, 04-Dec-2026", list: [["Bablu", "Child · measles-rubella dose"]] }
];
var DONE_YESTERDAY = [["Rekha Devi", "Newborn visit · Day 42 · last visit", "10:16 AM"], ["Pooja", "New pregnancy registered", "9:18 AM"], ["Shobha ji", "BP follow-up · NCD", "8:25 AM"]];

var NH_DEMO = [
  { me: true, text: "Namaste, main Sunita hoon, ASHA didi. Aapke ghar ka pata aur parivaar ka naam bataiye?" },
  { me: false, text: "Naya ghar hai. Ward 4, mandir ke peeche, Ramdas Pandey ka parivaar." },
  { me: true, text: "Aapke parivar mai kitne sadasye hain?" },
  { me: false, text: "Ramdas ji 58 saal, patni\nKamala 54. Beta Raju 28, bahu Sita 24, teen mahine ka garbh." },
  { me: false, text: "Pota Aarav 2 saal ka. Khasra ka doosra teeka baaki hai." }
];
var REGISTERED_IN = ["Household line list", "NCD family folder", "Eligible couple register", "RCH, via ANM", "Shaishav child profile"];
INIT.chat = [{ q: "Bacche ko halka sa bukhar ho raha hai..kya karu?", qi: 1 }];
