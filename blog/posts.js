/* G-FORCE #19013 · FTC News & Updates — article and document database.
   Tracking started 10 December 2026.

   HOW TO ADD AN ARTICLE
   1. Add a source document to DOCS if it is new (never edit or delete old ones; set the old one's status to "Previous").
   2. Add an article object to the top of POSTS. Never change an old article's "published" date;
      if you correct an article, set "modified" to the correction date.
   3. Body blocks: ["h","Heading"] ["p","Text"] ["ul",["item","item"]] ["note","Our analysis / caveat"]
      ["official","Text taken from an official FIRST document"]
      ["changes",[{rule,prev,latest,what,impact,action}]]   ["link",["Label","https://..."]]
   Text is plain text (HTML is escaped when shown). */
window.GF_BLOG = {
  trackingStart: "2026-12-10",
  CATEGORIES: [
    "FTC Rule Updates", "Game Manual Updates", "FIRST Announcements", "Team Updates", "Competition News",
    "Robot Engineering", "Programming", "Game Strategy", "Team G-Force News", "STEM Outreach", "Important Announcements"
  ],
  DOCS: [
    {
      id: "biobuzz-cm-v0", name: "2026–2027 FIRST Tech Challenge Competition Manual (BIOBUZZ)", season: "2026–27 BIOBUZZ",
      version: "V0", revision: "Not identified", teamUpdate: "None", published: "Not printed in the document",
      fileDate: "2026-07-31", uploaded: "2026-12-10", type: "Competition Manual (early release, 93 pages)",
      source: "https://ftc-resources.firstinspires.org/ftc/game/manual", comparison: "Not compared (V1 used as the baseline)", status: "Previous"
    },
    {
      id: "biobuzz-cm-v1", name: "2026–2027 FIRST Tech Challenge Competition Manual (BIOBUZZ)", season: "2026–27 BIOBUZZ",
      version: "V1", revision: "Not identified", teamUpdate: "None", published: "Not printed in the document",
      fileDate: "2026-09-12", uploaded: "2026-12-10", type: "Competition Manual (173 pages)",
      source: "https://ftc-resources.firstinspires.org/ftc/game/manual", comparison: "Baseline", status: "Previous"
    },
    {
      id: "biobuzz-cm-tu12", name: "2026–2027 FIRST Tech Challenge Competition Manual (BIOBUZZ)", season: "2026–27 BIOBUZZ",
      version: "TU12 (cover reads “Version: TU12”)", revision: "Not identified",
      teamUpdate: "12 — taken from the cover label; the separate Team Update 12 post was not provided",
      published: "Not printed in the document", fileDate: "2026-12-03", uploaded: "2026-12-10", type: "Competition Manual (171 pages)",
      source: "https://ftc-resources.firstinspires.org/ftc/game/manual", comparison: "Compared with V1 · 10 Dec 2026", status: "Previous"
    },
    {
      id: "biobuzz-cm-tu14", name: "2026–2027 FIRST Tech Challenge Competition Manual (BIOBUZZ)", season: "2026–27 BIOBUZZ",
      version: "TU14 (cover reads “Version: TU14”)", revision: "Not identified",
      teamUpdate: "14",
      published: "Not printed in the document", fileDate: "2026-12-17", uploaded: "2026-12-21", type: "Competition Manual (175 pages)",
      source: "https://ftc-resources.firstinspires.org/ftc/game/manual", comparison: "Compared with TU13 · 21 Dec 2026", status: "Previous"
    },
    {
      id: "biobuzz-cm-tu15", name: "2026–2027 FIRST Tech Challenge Competition Manual (BIOBUZZ)", season: "2026–27 BIOBUZZ",
      version: "TU15 (cover reads “Version: TU15”)", revision: "Not identified",
      teamUpdate: "15",
      published: "Not printed in the document", fileDate: "2026-12-23", uploaded: "2026-12-25", type: "Competition Manual (175 pages)",
      source: "https://ftc-resources.firstinspires.org/ftc/game/manual", comparison: "Compared with TU14 · 25 Dec 2026", status: "Previous"
    },
    {
      id: "biobuzz-cm-tu16", name: "2026–2027 FIRST Tech Challenge Competition Manual (BIOBUZZ)", season: "2026–27 BIOBUZZ",
      version: "TU16 (cover reads “Version: TU16”)", revision: "Not identified",
      teamUpdate: "16",
      published: "Not printed in the document", fileDate: "2026-12-31", uploaded: "2027-01-01", type: "Competition Manual (175 pages)",
      source: "https://ftc-resources.firstinspires.org/ftc/game/manual", comparison: "Compared with TU15 · 1 Jan 2027", status: "Latest"
    }
  ],
  /* The website shows the blog built into index.html. This file feeds the rule update tracker in How To:
     for each new manual, add its document above and an entry with its "changes" here, newest first. */
  POSTS: [
    {
      id: "a011", slug: "biobuzz-manual-tu15-changes", featured: false, title: "BIOBUZZ manual TU15: one new note about field parts",
      published: "2026-12-25", modified: "", category: "Game Manual Updates", tags: ["BIOBUZZ", "TU15"], summary: "",
      sourceDoc: "biobuzz-cm-tu15", manualVersion: "TU15", teamUpdate: "15", related: [],
      sources: [["Game and Season Materials (official manual page)", "https://ftc-resources.firstinspires.org/ftc/game/manual"]],
      body: [
        ["changes", [
          { rule: "T404 · Competition fields match each other",
            prev: "The note under the rule only said that other FIELDS, such as practice FIELDS, do not need to match.",
            latest: "The note also says what volunteers should do when an event is short of field parts. First, the FIELD must work the same for both ALLIANCES. Second, it should look the same for both ALLIANCES. Third, if possible, all competition FIELDS should work and look the same.",
            what: "A new note tells volunteers what to keep equal first when field parts run short.",
            impact: "At a small or busy event, two competition FIELDS may not be exactly the same, but both sides of one FIELD should work the same.",
            action: "Use the measurement and calibration time (T405) if your event has it, and check your AUTO on each competition FIELD. If something works differently for one ALLIANCE, tell the FTA or the Head REFEREE." }
        ]]
      ]
    },
    {
      id: "a010", slug: "biobuzz-manual-tu14-changes", featured: false, title: "BIOBUZZ manual TU14: PARK, replays and one typo",
      published: "2026-12-21", modified: "", category: "Game Manual Updates", tags: ["BIOBUZZ", "TU14"], summary: "",
      sourceDoc: "biobuzz-cm-tu14", manualVersion: "TU14", teamUpdate: "14", related: [],
      sources: [["Game and Season Materials (official manual page)", "https://ftc-resources.firstinspires.org/ftc/game/manual"]],
      body: [
        ["changes", [
          { rule: "Section 10.5.4 · PARK",
            prev: "A ROBOT had to be at least partially in “the LOADING ZONE”.",
            latest: "A ROBOT must be at least partially in its ALLIANCE’S LOADING ZONE. The Glossary says the same.",
            what: "PARK counts only in your own alliance’s LOADING ZONE.",
            impact: "A robot in the other alliance’s LOADING ZONE gets no PARK points. PARK is still 5 in AUTO and 5 in TELEOP.",
            action: "End every AUTO path, and every match, in your own LOADING ZONE. Check both the red and the blue path." },
          { rule: "T201 · Replays",
            prev: "No note on what counts as normal field behaviour.",
            latest: "A new note says field tolerances are set by the Field Acceptance Checklist. Unexpected behaviour is not a “broken FIELD element” if it cannot be reproduced during a Field Acceptance Check.",
            what: "A strange field event is not an ARENA FAULT if field staff cannot make it happen again.",
            impact: "Something odd in your match does not mean you will get a replay.",
            action: "Go to the Question Box straight after the match (Section 13.3) and say exactly what happened and when." },
          { rule: "R603 · Main Power Switch",
            prev: "“though the Main Power Switch”",
            latest: "“through the Main Power Switch”",
            what: "Only a spelling fix.",
            impact: "None. The rule is the same.",
            action: "Nothing to do." }
        ]]
      ]
    },
    {
      id: "a001", slug: "biobuzz-manual-tu12-changes-since-v1", featured: true,
      title: "BIOBUZZ manual TU12: every rule that changed since V1",
      published: "2026-12-10", modified: "",
      category: "Game Manual Updates", tags: ["BIOBUZZ", "Competition Manual", "TU12", "Rule changes", "G411", "G407", "R612"],
      summary: "We compared the V1 and TU12 Competition Manuals line by line. Hoarding is now defined as 8 elements, sorting intakes get a warning, Regional Championship RP thresholds are set, and slip rings on power paths must be COTS.",
      sourceDoc: "biobuzz-cm-tu12", compareWith: "biobuzz-cm-v1", manualVersion: "TU12", teamUpdate: "12",
      sources: [["Game and Season Materials (official manual page)", "https://ftc-resources.firstinspires.org/ftc/game/manual"], ["FIRST Tech Challenge Q&A", "https://ftc-qa.firstinspires.org/"]],
      related: ["a002", "a003", "a004"],
      body: [
        ["p", "FIRST has published the BIOBUZZ Competition Manual labelled “Version: TU12”. This is the first manual we are tracking on this blog, so we compared it against the V1 manual from September, rule by rule, to find what actually changed for teams."],
        ["note", "How we compared: we extracted the text of both PDFs and compared every rule (171 in each version) and every paragraph. Page-number, layout and formatting differences were ignored. The TU12 PDF has no yellow highlights or strikethroughs, so changes made in earlier Team Updates are not marked in the document itself. The rule text below is summarised; the official PDF is the final authority."],
        ["h", "What's new"],
        ["ul", [
          "Regional Championship ranking-point thresholds are now set: SWARM 16 points, POLLINATOR 1 at 4 TIPS, POLLINATOR 2 at 7 TIPS (Table 10-3). FIRST Championship is still TBA.",
          "G411 hoarding now has a number: you may not prevent the other alliance from accessing more than 8 SCORING ELEMENTS.",
          "G407 and G408 now warn that sorting intakes do not excuse REPEATED over-control or controlling opponent NECTAR.",
          "G420 now says attaching to or tangling with exposed wiring or a delicate MECHANISM (like an intake) in normal play is not likely a violation.",
          "R612 now requires slip rings and sliding contacts on critical power paths to be unmodified COTS parts.",
          "The FLOWER-ownership audio cue at 1:00 is now a “Chime” (Table 9-1).",
          "A Digital Animation Award (sponsored by WPI) is now described in Section 6.6.1."
        ]],
        ["h", "What's changed, rule by rule"],
        ["changes", [
          { rule: "Table 10-3 · RP thresholds",
            prev: "Regional Championships: TBA for SWARM, POLLINATOR 1 and POLLINATOR 2.",
            latest: "Regional Championships: 16 points, 4 TIPS, 7 TIPS (same as all other events). FIRST Championship: TBA.",
            what: "Regional Championship thresholds are filled in.",
            impact: "Teams heading to a Regional Championship can plan their RP strategy with the same numbers as qualifiers.",
            action: "Keep practising for 4 and 7 TIPS and 16 LEAVE + PARK points. Note the sentence under the table still says Regional thresholds “will be announced in Team Updates”, which conflicts with the filled-in table; check the Q&A if this matters to you." },
          { rule: "G411 · Do not hoard",
            prev: "An alliance may not STRATEGICALLY prevent the other alliance from accessing SCORING ELEMENTS. MAJOR FOUL and YELLOW CARD per MATCH.",
            latest: "An alliance may not prevent the other alliance from accessing more than 8 SCORING ELEMENTS. VERBAL WARNING; MAJOR FOUL and YELLOW CARD per MATCH if STRATEGIC. Corralling more than 8 relevant elements, including in the GARDEN, while blocking access is likely STRATEGIC.",
            what: "A clear threshold (8) replaces a judgement call, a VERBAL WARNING step is added, and normal scoring (elements in a FLOWER, the HIVE, or held by a robot) is named as allowed.",
            impact: "Defensive corralling and GARDEN stacking have a hard line now.",
            action: "Drive teams should count: never box in more than 8 elements the opponent needs. Strategists can plan GARDEN play around the 8 limit." },
          { rule: "G407 · No more than 4 at a time",
            prev: "The 4-element CONTROL limit, with no note on sorting mechanisms.",
            latest: "Adds: REPEATED instances of CONTROLLING 5 or more elements are likely STRATEGIC, even with a “keep 4 and discard the rest” sorting mechanism.",
            what: "Sorting intakes are not a safe harbour for briefly holding a 5th element.",
            impact: "Intakes that swallow extra POLLEN and spit it out can rack up penalties.",
            action: "Design intakes that physically cannot take a 5th element, or gate the intake in software once 4 are detected." },
          { rule: "G408 · Don't CONTROL opponent NECTAR",
            prev: "A robot may not CONTROL the opponent's NECTAR. VERBAL WARNING; YELLOW CARD per MATCH if STRATEGIC.",
            latest: "Same penalty, plus: REPEATED control of opponent NECTAR is likely STRATEGIC even if a sorter automatically returns it.",
            what: "Colour sorters that grab then eject opponent NECTAR are called out.",
            impact: "Auto-sorting by colour after intake is risky.",
            action: "Prefer colour detection before intake (camera or sensor) so the robot avoids opponent NECTAR in the first place." },
          { rule: "G402 · Don't disrupt AUTO",
            prev: "Disruption of the opponent's AUTO is not allowed (no examples given).",
            latest: "Adds examples: CONTROLLING elements on the opponent's side of the field, and contacting an opponent robot on their side.",
            what: "Clear examples of what counts as disrupting AUTO.",
            impact: "AUTO paths that cross the midline are higher risk.",
            action: "Keep AUTO routines on your own side unless you are sure there is no contact or control on the far side." },
          { rule: "G304 and 10.3.4 · Pre-load POLLEN",
            prev: "Each robot starts contacting exactly 4 POLLEN pre-loads.",
            latest: "Pre-load POLLEN placed on the TILES must be fully on the robot's own ALLIANCE side. Touching other field POLLEN does not count toward the 4.",
            what: "Clarifies where floor pre-loads can sit and that field POLLEN is not a pre-load.",
            impact: "Start positions near the midline need checking.",
            action: "Mark legal pre-load spots on your practice field and drill setup." },
          { rule: "G405 · Ejecting SCORING ELEMENTS",
            prev: "Elements leaving the field during scoring attempts or robot-to-robot interaction are not deliberate ejections.",
            latest: "Adds: elements leaving the field because a robot blocked another robot's scoring attempt are also not deliberate ejections.",
            what: "Blocking-related ejections are excused.",
            impact: "Less risk for both the shooter and the blocker in contested launches.",
            action: "No change needed; good to know for refs' calls." },
          { rule: "G412 · Robots must be under control",
            prev: "Repeat violations: YELLOW CARD per MATCH.",
            latest: "Repeat violations: DISABLED and YELLOW CARD per MATCH.",
            what: "A repeat unsafe robot is now also disabled.",
            impact: "A second unsafe incident ends your match.",
            action: "Fix anything that flails outside the field before the next match." },
          { rule: "G420 · Do not tip or entangle",
            prev: "No exemption for exposed parts.",
            latest: "Adds: attaching to or entangling with exposed/unprotected wiring or a delicate MECHANISM (such as an intake) in normal gameplay is not likely a violation.",
            what: "Teams with exposed parts carry the risk themselves.",
            impact: "If your intake or wiring snags an opponent, you probably won't get a penalty in your favour.",
            action: "Protect wiring and shield delicate intakes." },
          { rule: "G423 and G425 · Who gets the penalty",
            prev: "Penalties applied to the DRIVE TEAM member.",
            latest: "The penalty is applied to the team that the DRIVE TEAM member belongs to.",
            what: "Clarifies which team in an alliance is penalised.",
            impact: "Matters for cards and per-team consequences.",
            action: "Brief human players on the human-player rules." },
          { rule: "G426 · Entering NECTAR",
            prev: "One NECTAR may be entered each time your HIVE is TIPPED, or all remaining NECTAR at 60 seconds.",
            latest: "Says “one additional NECTAR” per TIP, adds that NECTAR does not have to be entered immediately after a TIP, and that NECTAR that leaves the field can be re-entered any time via G427.",
            what: "More flexibility for the human player.",
            impact: "Human players can time NECTAR entry instead of rushing.",
            action: "Practise human-player timing with your drivers." },
          { rule: "R612 · Critical power paths",
            prev: "No rule on slip rings or sliding contacts.",
            latest: "Sliding contacts and continuous-rotation interfaces (slip rings) on critical power paths must be unmodified COTS items; custom ones are banned.",
            what: "New robot-construction requirement.",
            impact: "Affects turrets and rotating mechanisms that pass power through a slip ring.",
            action: "If you use a slip ring for power, make sure it is an unmodified COTS part before inspection." },
          { rule: "R403 · Team numbers on ROBOT SIGNS",
            prev: "Numbers must be legible.",
            latest: "Adds: small decorative elements and gaps in numbers are okay if the number is legible from 12 ft (3.65 m) at a glance.",
            what: "A little more design freedom for signs.",
            impact: "Stylised numbers are allowed within limits.",
            action: "Check your sign from 12 ft away." },
          { rule: "T402 · Disabling robots",
            prev: "A robot may be DISABLED for a rule violation or a robot failure.",
            latest: "Only REFEREES can declare a robot DISABLED, and only as a consequence of a rule violation.",
            what: "Robot failure is no longer a reason for a referee DISABLE.",
            impact: "Clearer rules for when a robot is disabled.",
            action: "None; awareness for drive teams." },
          { rule: "Section 13.3 · Asking the Head Referee",
            prev: "Up to two STUDENTS address the Head REFEREE.",
            latest: "Up to two representatives address the Head REFEREE.",
            what: "Wording widened from students to representatives.",
            impact: "Small process change at the Question Box.",
            action: "Decide in advance who goes to the Question Box." }
        ]],
        ["h", "Why it matters"],
        ["p", "Most of these changes turn judgement calls into clear numbers (8 elements for hoarding, 4 elements for control) and close loopholes that sorting intakes could have used. Teams that built a sort-and-eject intake, or plan GARDEN-heavy defence, are the most affected."],
        ["h", "Impact on teams"],
        ["ul", [
          "Robot construction and CAD: check slip rings (R612), shield wiring and intakes (G420), and make the 4-element limit physical (G407).",
          "Programming: stop intaking once 4 elements are held; detect NECTAR colour before intake; keep AUTO paths on your side (G402).",
          "Game strategy: plan GARDEN and defence around the 8-element hoarding limit (G411).",
          "Scoring: point values in Table 10-2 did not change between V1 and TU12.",
          "Driver and human-player practice: NECTAR entry timing (G426) and pre-load setup (G304).",
          "Inspection: R612 and R403 are checked at inspection.",
          "Competition prep: Regional Championship RP thresholds are now known (16 / 4 / 7)."
        ]],
        ["h", "What should teams do?"],
        ["ul", [
          "Read G407, G408, G411 and R612 in full in the official PDF.",
          "Test your intake: can it ever hold a 5th element, even briefly?",
          "Update scoring tools to the TU12 values. Our BIOBUZZ Scorer already uses them.",
          "Ask the official Q&A if the Table 10-3 wording conflict affects your event."
        ]],
        ["note", "Everything under “What's changed” is a summary of the official manuals. “Why it matters”, “Impact on teams” and “What should teams do” are our own analysis, not official FIRST guidance."]
      ]
    },
    {
      id: "a002", slug: "regional-championship-rp-thresholds-tu12", featured: false,
      title: "Regional Championship RP thresholds are set: 16 / 4 / 7",
      published: "2026-12-10", modified: "",
      category: "Competition News", tags: ["Ranking points", "Regional Championship", "Table 10-3", "TU12"],
      summary: "In TU12, Regional Championships use the same ranking-point thresholds as other events. FIRST Championship thresholds are still to be announced.",
      sourceDoc: "biobuzz-cm-tu12", compareWith: "biobuzz-cm-v1", manualVersion: "TU12", teamUpdate: "12",
      sources: [["Game and Season Materials (official manual page)", "https://ftc-resources.firstinspires.org/ftc/game/manual"]],
      related: ["a001", "a004"],
      body: [
        ["p", "Table 10-3 of the BIOBUZZ Competition Manual sets how many points or HIVE TIPS an alliance needs to earn each bonus ranking point."],
        ["official", "TU12, Table 10-3: SWARM RP 16 points · POLLINATOR 1 RP 4 TIPS · POLLINATOR 2 RP 7 TIPS, for both Regional Championships and all other events. FIRST Championship: TBA. Premier Events can set their own thresholds."],
        ["h", "What's changed"],
        ["changes", [
          { rule: "Table 10-3 · Regional Championships",
            prev: "V1: TBA for all three thresholds.",
            latest: "TU12: 16 points / 4 TIPS / 7 TIPS.",
            what: "Regional thresholds now match qualifier thresholds.",
            impact: "No need to re-plan RP strategy between qualifiers and Regionals.",
            action: "Keep your RP targets the same." }
        ]],
        ["note", "Possible conflict: the note under Table 10-3 in TU12 still says thresholds for Regional Championships and FIRST Championship “will be announced in Team Updates”, while the table itself lists numbers for Regional Championships. We are reporting the table values and flagging the wording. Check the official Q&A for your event."],
        ["h", "Ranking points at a glance (TU12)"],
        ["ul", ["WIN: 3 RP · TIE: 1 RP", "SWARM: combined LEAVE + PARK points at or above 16", "POLLINATOR 1: 4 or more HIVE TIPS", "POLLINATOR 2: 7 or more HIVE TIPS"]],
        ["link", ["Score a match with the BIOBUZZ Scorer", "#scorer"]]
      ]
    },
    {
      id: "a003", slug: "sorting-intakes-and-hoarding-g407-g408-g411", featured: false,
      title: "Sorting intakes and hoarding: what G407, G408 and G411 mean for your robot",
      published: "2026-12-10", modified: "",
      category: "Robot Engineering", tags: ["Intake design", "G407", "G408", "G411", "Game strategy", "TU12"],
      summary: "TU12 warns that “keep 4 and discard the rest” and auto-eject colour sorters do not protect you from penalties, and puts a hard number on hoarding.",
      sourceDoc: "biobuzz-cm-tu12", compareWith: "biobuzz-cm-v1", manualVersion: "TU12", teamUpdate: "12",
      sources: [["Game and Season Materials (official manual page)", "https://ftc-resources.firstinspires.org/ftc/game/manual"]],
      related: ["a001"],
      body: [
        ["p", "Three rules about SCORING ELEMENTS gained new text between V1 and TU12. Together they affect how intakes should be designed and how alliances can play defence."],
        ["official", "G407 (TU12): REPEATED instances of a ROBOT CONTROLLING 5 or more SCORING ELEMENTS are likely to be perceived as STRATEGIC, even with a “keep 4 and discard the rest” sorting mechanism."],
        ["official", "G408 (TU12): REPEATED control of an opponent's NECTAR is likely STRATEGIC, even if a sorting mechanism returns it to approximately its original state."],
        ["official", "G411 (TU12): an alliance may not prevent the opposing alliance from accessing more than 8 SCORING ELEMENTS."],
        ["h", "Robot engineering"],
        ["ul", [
          "Make the 4-element limit physical: size the intake path so a 5th element cannot enter.",
          "Sense before you grab: detect NECTAR colour before the intake closes on it, rather than sorting afterwards.",
          "Shield delicate intakes and wiring; under G420 the risk of snagging is on you."
        ]],
        ["h", "Programming"],
        ["ul", [
          "Count held elements with sensors and stop the intake at 4.",
          "Reverse or lift the intake when an opponent-colour NECTAR is detected in front of it."
        ]],
        ["h", "Game strategy"],
        ["ul", [
          "GARDEN stacking and corralling are fine up to 8 relevant elements; past that, keep a lane open for the opponent.",
          "Elements in a FLOWER, the HIVE, or held by a robot count as normal offensive play under G411."
        ]],
        ["note", "The design and programming ideas above are our own suggestions, not official FIRST guidance. Always check the official manual and Q&A."]
      ]
    },
    {
      id: "a004", slug: "g-force-scorer-updated-to-tu12", featured: false,
      title: "Our BIOBUZZ Scorer now follows the TU12 manual",
      published: "2026-12-10", modified: "",
      category: "Team G-Force News", tags: ["BIOBUZZ Scorer", "Tools", "TU12"],
      summary: "We checked every value in our free BIOBUZZ Scorer against the TU12 manual. Point values and fouls already matched; the ranking-point note now covers Regional Championships.",
      sourceDoc: "biobuzz-cm-tu12", compareWith: "", manualVersion: "TU12", teamUpdate: "12",
      sources: [["Game and Season Materials (official manual page)", "https://ftc-resources.firstinspires.org/ftc/game/manual"]],
      related: ["a002", "a001"],
      body: [
        ["p", "Our BIOBUZZ Scorer is a free tool any FTC team can use to score a full match. When TU12 arrived we checked it against Table 10-2 (point values), Table 10-3 (RP thresholds) and Table 10-4 (fouls)."],
        ["ul", [
          "Point values (LEAVE 3, PARK 5/5, HIVE TIP 20/20, CELL 2, Bottom NECTAR 5, owned FLOWER 2, GARDEN 1): already correct.",
          "Fouls (MINOR 5, MAJOR 20 to the opponent): already correct.",
          "RP thresholds: the default 16 / 4 / 7 was already right; the help note now says these apply to Regional Championships too, and that FIRST Championship values are still TBA."
        ]],
        ["note", "The scorer gives an estimate, not an official score. Referees' calls and the official manual always win."],
        ["link", ["Open the BIOBUZZ Scorer", "#scorer"]]
      ]
    }
  ]
};
