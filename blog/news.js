/* G-FORCE #19013 · FTC News & Updates — article and document database.
   These are the articles the blog shows, on the website and in the blog app. (blog/posts.js is a separate list for How To.)
   Tracking started 10 December 2026.

   HOW TO ADD AN ARTICLE
   1. Add a source document to DOCS if it is new (never edit or delete old ones; set the old one's status to "Previous").
      Always compare a new version with the one just before it (TU14 against TU13, and so on), and compare the pictures too.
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
      id: "biobuzz-tu00", name: "BIOBUZZ Team Update 00", season: "2026–27 BIOBUZZ",
      version: "—", revision: "Not identified", teamUpdate: "00", published: "2026-09-12",
      fileDate: "2026-12-10", uploaded: "2026-12-13", type: "Team Update (3 pages)",
      source: "https://ftc-resources.firstinspires.org/ftc/game", comparison: "Kickoff · what changed since V0 and last season", status: "Included in TU13"
    },
    {
      id: "biobuzz-cm-v1", name: "2026–2027 FIRST Tech Challenge Competition Manual (BIOBUZZ)", season: "2026–27 BIOBUZZ",
      version: "V1", revision: "Not identified", teamUpdate: "None", published: "Not printed in the document",
      fileDate: "2026-09-12", uploaded: "2026-12-10", type: "Competition Manual (173 pages)",
      source: "https://ftc-resources.firstinspires.org/ftc/game/manual", comparison: "Baseline", status: "Previous"
    },
    {
      id: "biobuzz-tu01", name: "BIOBUZZ Team Update 01", season: "2026–27 BIOBUZZ",
      version: "—", revision: "Not identified", teamUpdate: "01", published: "2026-09-17",
      fileDate: "2026-09-17", uploaded: "2026-12-13", type: "Team Update (2 pages)",
      source: "https://ftc-resources.firstinspires.org/ftc/game", comparison: "TU01 against V1 · 13 Dec 2026", status: "Included in TU13"
    },
    {
      id: "biobuzz-tu02", name: "BIOBUZZ Team Update 02", season: "2026–27 BIOBUZZ",
      version: "—", revision: "Not identified", teamUpdate: "02", published: "2026-09-24",
      fileDate: "2026-09-24", uploaded: "2026-12-13", type: "Team Update (4 pages)",
      source: "https://ftc-resources.firstinspires.org/ftc/game/manual", comparison: "TU02 against TU01 · 13 Dec 2026", status: "Included in TU13"
    },
    {
      id: "biobuzz-tu03", name: "BIOBUZZ Team Update 03", season: "2026–27 BIOBUZZ",
      version: "—", revision: "Not identified", teamUpdate: "03", published: "2026-10-01",
      fileDate: "2026-10-01", uploaded: "2026-12-13", type: "Team Update (1 page)",
      source: "https://ftc-resources.firstinspires.org/ftc/game/manual", comparison: "TU03 against TU02 · 13 Dec 2026", status: "Included in TU13"
    },
    {
      id: "biobuzz-tu04", name: "BIOBUZZ Team Update 04", season: "2026–27 BIOBUZZ",
      version: "—", revision: "Not identified", teamUpdate: "04", published: "2026-10-08",
      fileDate: "2026-10-08", uploaded: "2026-12-13", type: "Team Update (1 page)",
      source: "https://ftc-resources.firstinspires.org/ftc/game/manual", comparison: "TU04 against TU03 · 13 Dec 2026", status: "Included in TU13"
    },
    {
      id: "biobuzz-tu05", name: "BIOBUZZ Team Update 05", season: "2026–27 BIOBUZZ",
      version: "—", revision: "Not identified", teamUpdate: "05", published: "2026-10-15",
      fileDate: "2026-10-15", uploaded: "2026-12-13", type: "Team Update (2 pages)",
      source: "https://ftc-resources.firstinspires.org/ftc/game/manual", comparison: "TU05 against TU04 · 13 Dec 2026", status: "Included in TU13"
    },
    {
      id: "biobuzz-tu06", name: "BIOBUZZ Team Update 06", season: "2026–27 BIOBUZZ",
      version: "—", revision: "Not identified", teamUpdate: "06", published: "2026-10-22",
      fileDate: "2026-10-22", uploaded: "2026-12-13", type: "Team Update (2 pages)",
      source: "https://ftc-resources.firstinspires.org/ftc/game/manual", comparison: "TU06 against TU05 · 13 Dec 2026", status: "Included in TU13"
    },
    {
      id: "biobuzz-tu07", name: "BIOBUZZ Team Update 07", season: "2026–27 BIOBUZZ",
      version: "—", revision: "Not identified", teamUpdate: "07", published: "2026-10-29",
      fileDate: "2026-10-29", uploaded: "2026-12-13", type: "Team Update (2 pages)",
      source: "https://ftc-resources.firstinspires.org/ftc/game/manual", comparison: "TU07 against TU06 · 13 Dec 2026", status: "Included in TU13"
    },
    {
      id: "biobuzz-tu08", name: "BIOBUZZ Team Update 08", season: "2026–27 BIOBUZZ",
      version: "—", revision: "Not identified", teamUpdate: "08", published: "2026-11-05",
      fileDate: "2026-11-05", uploaded: "2026-12-13", type: "Team Update (1 page)",
      source: "https://ftc-resources.firstinspires.org/ftc/game/manual", comparison: "TU08 against TU07 · 13 Dec 2026", status: "Included in TU13"
    },
    {
      id: "biobuzz-tu09", name: "BIOBUZZ Team Update 09", season: "2026–27 BIOBUZZ",
      version: "—", revision: "Not identified", teamUpdate: "09", published: "2026-11-12",
      fileDate: "2026-11-12", uploaded: "2026-12-13", type: "Team Update (1 page)",
      source: "https://ftc-resources.firstinspires.org/ftc/game/manual", comparison: "TU09 against TU08 · 13 Dec 2026", status: "Included in TU13"
    },
    {
      id: "biobuzz-tu10", name: "BIOBUZZ Team Update 10", season: "2026–27 BIOBUZZ",
      version: "—", revision: "Not identified", teamUpdate: "10", published: "2026-11-19",
      fileDate: "2026-11-19", uploaded: "2026-12-13", type: "Team Update (1 page)",
      source: "https://ftc-resources.firstinspires.org/ftc/game/manual", comparison: "TU10 against TU09 · 13 Dec 2026", status: "Included in TU13"
    },
    {
      id: "biobuzz-tu11", name: "BIOBUZZ Team Update 11", season: "2026–27 BIOBUZZ",
      version: "—", revision: "Not identified", teamUpdate: "11", published: "2026-11-26",
      fileDate: "2026-11-25", uploaded: "2026-12-13", type: "Team Update (1 page)",
      source: "https://ftc-resources.firstinspires.org/ftc/game/manual", comparison: "TU11 against TU10 · 13 Dec 2026", status: "Included in TU13"
    },
    {
      id: "biobuzz-tu12", name: "BIOBUZZ Team Update 12", season: "2026–27 BIOBUZZ",
      version: "—", revision: "Not identified", teamUpdate: "12", published: "2026-12-03",
      fileDate: "2026-12-03", uploaded: "2026-12-13", type: "Team Update (1 page)",
      source: "https://ftc-resources.firstinspires.org/ftc/game", comparison: "TU12 against TU11 · 13 Dec 2026", status: "Included in TU13"
    },
    {
      id: "biobuzz-cm-tu12", name: "2026–2027 FIRST Tech Challenge Competition Manual (BIOBUZZ)", season: "2026–27 BIOBUZZ",
      version: "TU12 (cover reads “Version: TU12”)", revision: "Not identified",
      teamUpdate: "12",
      published: "Not printed in the document", fileDate: "2026-12-03", uploaded: "2026-12-10", type: "Competition Manual (171 pages)",
      source: "https://ftc-resources.firstinspires.org/ftc/game/manual", comparison: "Compared with V1 · 10 Dec 2026, and with TU11 · 13 Dec 2026", status: "Previous"
    },
    {
      id: "biobuzz-tu13", name: "BIOBUZZ Team Update 13", season: "2026–27 BIOBUZZ",
      version: "—", revision: "Not identified", teamUpdate: "13", published: "2026-12-10",
      fileDate: "2026-12-10", uploaded: "2026-12-13", type: "Team Update (1 page)",
      source: "https://ftc-resources.firstinspires.org/ftc/game", comparison: "TU13 against TU12 · 13 Dec 2026", status: "Included in TU13"
    },
    {
      id: "biobuzz-cm-tu13", name: "2026–2027 FIRST Tech Challenge Competition Manual (BIOBUZZ)", season: "2026–27 BIOBUZZ",
      version: "TU13 (cover reads “Version: TU13”)", revision: "Not identified",
      teamUpdate: "13",
      published: "Not printed in the document", fileDate: "2026-12-10", uploaded: "2026-12-13", type: "Competition Manual (175 pages)",
      source: "https://ftc-resources.firstinspires.org/ftc/game/manual", comparison: "Compared with TU12 · 13 Dec 2026", status: "Previous"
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
      source: "https://ftc-resources.firstinspires.org/ftc/game/manual", comparison: "Compared with TU14 · 25 Dec 2026", status: "Latest"
    }
  ],
  POSTS: [
    {
      id: "a011", slug: "biobuzz-manual-tu15-changes", featured: true,
      title: "BIOBUZZ manual TU15: one new note about field parts",
      published: "2026-12-25", modified: "",
      category: "Game Manual Updates", tags: ["BIOBUZZ", "Competition Manual", "TU15", "T404", "FIELD"],
      summary: "We compared TU15 with TU14 word by word and picture by picture. One thing changed: a note under T404 tells volunteers what to keep equal when an event is short of field parts. Points, fouls and robot rules are the same.",
      sourceDoc: "biobuzz-cm-tu15", compareWith: "biobuzz-cm-tu14", manualVersion: "TU15", teamUpdate: "15",
      sources: [["Game and Season Materials (official manual page)", "https://ftc-resources.firstinspires.org/ftc/game/manual"], ["FIRST Tech Challenge Q&A", "https://ftc-qa.firstinspires.org/"]],
      related: ["a010", "a005", "a001"],
      body: [
        ["p", "The newest BIOBUZZ Competition Manual is labelled “Version: TU15”. FIRST’s page lists it as updated on 24 December 2026. We compared it with TU14, and only one thing changed. Your robot, your strategy and your scoring stay the same."],
        ["h", "T404 · All competition FIELDS must match"],
        ["official", "T404: “All competition FIELDS at an event must be consistent with each other.” TU15 adds to the note below the rule: if an event is short of field parts, volunteers put things in this order. First, both ALLIANCES get a FIELD that works the same. Second, both ALLIANCES get a FIELD that looks the same. Third, if possible, every competition FIELD works and looks the same."],
        ["changes", [
          { rule: "T404 · Competition fields match each other",
            prev: "The note under the rule only said that other FIELDS, such as practice FIELDS, do not need to match.",
            latest: "The note also says what volunteers should do when an event is short of field parts. First, the FIELD must work the same for both ALLIANCES. Second, it should look the same for both ALLIANCES. Third, if possible, all competition FIELDS should work and look the same.",
            what: "A new note tells volunteers what to keep equal first when field parts run short.",
            impact: "At a small or busy event, two competition FIELDS may not be exactly the same, but both sides of one FIELD should work the same.",
            action: "Use the measurement and calibration time (T405) if your event has it, and check your AUTO on each competition FIELD. If something works differently for one ALLIANCE, tell the FTA or the Head REFEREE." }
        ]],
        ["note", "The rule itself did not change. The new part is mostly for the volunteers who build the FIELDS. For teams it means that being fair to both ALLIANCES in a MATCH comes first, and making every FIELD at the event the same comes after that."],
        ["ul", [
          "Programmers: if your event has two competition FIELDS, check your AUTO on both when you get the chance.",
          "Drivers: if one side of the FIELD works differently from the other, tell the FTA or the Head REFEREE."
        ]],
        ["h", "What stayed the same"],
        ["ul", [
          "All point values (Table 10-2) and fouls (Table 10-4).",
          "Ranking-point thresholds: 16 points, 4 TIPS and 7 TIPS. FIRST Championship: still TBA.",
          "Every game rule, every robot rule and every picture.",
          "The changes from TU14, including PARK only in your own ALLIANCE’S LOADING ZONE."
        ]],
        ["p", "Page numbers moved. From Section 13.5 to the start of Section 14, everything is one page later than in TU14. Our Rules page shows the new page numbers."],
        ["h", "Our tools"],
        ["ul", [
          "BIOBUZZ Scorer and Simulator: nothing about scoring had to change.",
          "Rules: checked against TU15, with the new note in T404.",
          "How To: checked against TU15, and its rule update tracker now includes TU14 and TU15."
        ]],
        ["link", ["Read every rule, with FIRST's statement and ours", "#rules"]],
        ["note", "How we compared: we extracted the text of both PDFs and compared every word, then compared every picture. We did not use the separate Team Update 15 post, so this comes from the manual itself. The boxes marked “Official · from FIRST” are short quotes or close summaries of the manual. Everything else is our own explanation. The official manual and the Head Referee are final."]
      ]
    },
    {
      id: "a010", slug: "biobuzz-manual-tu14-changes", featured: false,
      title: "BIOBUZZ manual TU14: PARK, replays and one typo",
      published: "2026-12-21", modified: "",
      category: "Game Manual Updates", tags: ["BIOBUZZ", "Competition Manual", "TU14", "PARK", "T201", "R603"],
      summary: "We compared TU14 with TU13 word by word and picture by picture. PARK now only counts in your own alliance's LOADING ZONE, T201 explains when a field problem is an ARENA FAULT, and R603 fixes a typo. Point values did not change.",
      sourceDoc: "biobuzz-cm-tu14", compareWith: "biobuzz-cm-tu13", manualVersion: "TU14", teamUpdate: "14",
      sources: [["Game and Season Materials (official manual page)", "https://ftc-resources.firstinspires.org/ftc/game/manual"], ["Field Acceptance Checklist", "https://ftc-resources.firstinspires.org/ftc/archive/2027/field/field-check"], ["Field Mitigation Guide", "https://ftc-resources.firstinspires.org/ftc/archive/2027/field/field-mitigation-guide"], ["FIRST Tech Challenge Q&A", "https://ftc-qa.firstinspires.org/"]],
      related: ["a005", "a006", "a001"],
      body: [
        ["p", "The newest BIOBUZZ Competition Manual is labelled “Version: TU14”. We compared it with TU13. Three things changed. For each one below, you first get the rule as FIRST wrote it, then what it means in our words."],
        ["h", "PARK · Section 10.5.4 and the Glossary"],
        ["official", "TU14, Section 10.5.4: “To qualify for PARK points, a ROBOT must move so that it is at least partially in its ALLIANCE’S LOADING ZONE.”"],
        ["note", "TU13 said “the LOADING ZONE”. TU14 makes it clear that only your own alliance's LOADING ZONE counts. A robot parked in the other alliance's LOADING ZONE gets no PARK points. The Glossary entry for PARK says the same. PARK is still worth 5 points per robot in AUTO and 5 in TELEOP, and it still counts towards the SWARM ranking point."],
        ["ul", [
          "Drivers: at the end of AUTO and TELEOP, head for your own LOADING ZONE.",
          "Programmers: make sure every AUTO path ends in your alliance's LOADING ZONE, on both the red and the blue side.",
          "Scouts and scorers: only count PARK in the robot's own LOADING ZONE."
        ]],
        ["h", "T201 · Replays are allowed, but rare"],
        ["official", "T201: “Replays are allowed, but rare.” TU14 adds a note under item C (field elements moving beyond normal tolerances): field tolerances and accepted behaviour are set by the Field Acceptance Checklist, the Field Mitigation Guide helps fix field problems, some variation is expected in normal play, and unexpected behaviour is not a “broken FIELD element” if it cannot be reproduced during a Field Acceptance Check."],
        ["note", "If something on the field acts strangely in your match, that alone will not get you a replay. Field staff check it against the Field Acceptance Checklist. If they cannot make it happen again, it does not count as an ARENA FAULT, so there is no replay. Replays are still only for real ARENA FAULTS, or for matches stopped to prevent damage or injury."],
        ["ul", [
          "If something looks wrong, go to the Question Box straight after the match (Section 13.3) and describe exactly what happened and when.",
          "A video from the stands helps you explain it, but the Head Referee decides."
        ]],
        ["h", "R603 · Connect the ROBOT battery through the Main Power Switch"],
        ["official", "R603: “Connect the ROBOT battery through the Main Power Switch.”"],
        ["note", "Only a spelling fix: TU13 said “though” instead of “through”. The rule itself did not change: one approved main power switch must control all the power from the battery."],
        ["h", "What stayed the same"],
        ["ul", [
          "All point values (Table 10-2) and fouls (Table 10-4).",
          "Ranking-point thresholds: 16 points, 4 TIPS and 7 TIPS, for Regional Championships and all other events. FIRST Championship: still TBA.",
          "All other rules, and every picture. The playoff bracket picture (Figure 13-6) was swapped for a sharper copy that shows the same thing."
        ]],
        ["h", "Our tools"],
        ["ul", [
          "BIOBUZZ Scorer: the PARK switch now says “Park in your loading zone”. Points did not change.",
          "Simulator: it already counted PARK only in your own LOADING ZONE, so nothing changed.",
          "Rules: every rule now shows FIRST's rule statement first and then our explanation, from TU14."
        ]],
        ["link", ["Read every rule, with FIRST's statement and ours", "#rules"]],
        ["note", "How we compared: we extracted the text of both PDFs and compared every word, then compared every page as a picture. We did not have the separate Team Update 14 post, so this list comes from the manual itself. The boxes marked “Official · from FIRST” are short quotes or close summaries of the manual. Everything else is our own explanation. The official manual and the Head Referee are final."]
      ]
    },
    {
      id: "a005", slug: "biobuzz-manual-tu13-no-rule-changes", featured: false,
      title: "BIOBUZZ manual TU13 is out: no rule changes",
      published: "2026-12-13", modified: "",
      category: "Game Manual Updates", tags: ["BIOBUZZ", "Competition Manual", "TU13", "Section 11.4"],
      summary: "We compared TU13 with TU12 word by word. Every rule, point value and penalty is the same. One missing heading is back, so two section numbers moved.",
      sourceDoc: "biobuzz-cm-tu13", compareWith: "biobuzz-cm-tu12", manualVersion: "TU13", teamUpdate: "13",
      sources: [["Game and Season Materials (official manual page)", "https://ftc-resources.firstinspires.org/ftc/game/manual"], ["FIRST Tech Challenge Q&A", "https://ftc-qa.firstinspires.org/"]],
      related: ["a008", "a006", "a001"],
      body: [
        ["p", "The newest BIOBUZZ Competition Manual is labelled “Version: TU13”. If you already follow TU12, nothing changes for your robot, your strategy or your scoring."],
        ["h", "What's changed"],
        ["changes", [
          { rule: "Section 11.4 · Headings and numbers",
            prev: "The “ROBOT” heading was missing, so Opponent Interaction was 11.4.4 and Human was 11.4.5.",
            latest: "11.4.4 ROBOT is back above G412. Opponent Interaction is 11.4.5 and Human is 11.4.6.",
            what: "Only the section numbers. The rules, from G401 to G428, keep their numbers and wording.",
            impact: "Notes that point to “11.4.4” or “11.4.5” in TU12 now point to a different section.",
            action: "Use rule numbers (like G420) in your notes, not section numbers." }
        ]],
        ["h", "What stayed the same"],
        ["ul", [
          "All point values and fouls.",
          "Ranking-point thresholds: 16 points, 4 TIPS and 7 TIPS, for Regional Championships and all other events.",
          "FIRST Championship thresholds: still TBA.",
          "All robot construction rules."
        ]],
        ["h", "What should teams do?"],
        ["ul", ["Download TU13 so you have the latest copy at your event.", "Coming from an older version? Read our version-by-version list of changes."]],
        ["link", ["See every version compared with the one before it", "#post-biobuzz-team-updates-02-to-11"]],
        ["note", "How we compared: we extracted the text of both PDFs and compared every word, then compared the pictures. TU13 has 4 more pages, but that is only layout. Team Update 13 itself, dated 10 December 2026, says “No updates this week!”. It does not mention the heading."]
      ]
    },
    {
      id: "a008", slug: "biobuzz-tu12-against-tu11", featured: false,
      title: "TU12 against TU11: one rule changed, G411 hoarding",
      published: "2026-12-13", modified: "",
      category: "FTC Rule Updates", tags: ["BIOBUZZ", "TU12", "G411", "Game strategy", "GARDEN"],
      summary: "Team Update 12 only touched the hoarding rule. Scoring and carrying elements is fine. Blocking more than 8 in the GARDEN is not.",
      sourceDoc: "biobuzz-tu12", compareWith: "biobuzz-tu11", docs: ["biobuzz-cm-tu12"], manualVersion: "TU12", teamUpdate: "12",
      sources: [["Game and Season Materials (official page)", "https://ftc-resources.firstinspires.org/ftc/game"]],
      related: ["a005", "a003", "a006"],
      body: [
        ["p", "Team Update 12 is dated 3 December 2026. Team Update 11 had no updates, so this is the first change after Team Update 10. TU13 keeps the same text."],
        ["h", "What's changed"],
        ["changes", [
          { rule: "G411 · What is allowed",
            prev: "Using your own NECTAR and/or POLLEN “for scoring” is not a violation.",
            latest: "Using them for “typical offensive gameplay” is not a violation. Examples: elements scored in a FLOWER or HIVE, and elements CONTROLLED by your ROBOT.",
            what: "The safe list is wider, and now has examples.",
            impact: "Elements you have scored in a FLOWER or HIVE, or are carrying, are not hoarding.",
            action: "Score and carry as normal." },
          { rule: "G411 · The GARDEN",
            prev: "Corralling more than 8 elements in a limited part of the FIELD and blocking access is likely STRATEGIC.",
            latest: "The same, with the words “including the GARDEN” added.",
            what: "The GARDEN is named.",
            impact: "Blocking more than 8 elements in a GARDEN can cost a MAJOR FOUL and a YELLOW CARD.",
            action: "Once more than 8 elements are in the GARDEN, do not park across it." }
        ]],
        ["note", "“What changed”, “Impact” and “Action” are our own words, not official FIRST guidance."]
      ]
    },
    {
      id: "a009", slug: "hive-height-corrected-30-6-inches", featured: false,
      title: "Built from the V1 manual? Check your HIVE height",
      published: "2026-12-13", modified: "",
      category: "Robot Engineering", tags: ["BIOBUZZ", "HIVE", "Figure 9-10", "Team Update 01", "CAD"],
      summary: "V1 printed the wrong gap under the HIVE. It is 30.6 in, not 25.5 in. Fix it in your CAD and practice field.",
      sourceDoc: "biobuzz-tu01", compareWith: "biobuzz-cm-v1", docs: ["biobuzz-cm-tu13"], manualVersion: "TU13", teamUpdate: "01",
      sources: [["Game and Season Materials (official page)", "https://ftc-resources.firstinspires.org/ftc/game"]],
      related: ["a006", "a005"],
      body: [
        ["p", "Team Update 01, dated 17 September 2026, corrected one number in Figure 9-10. It is in a picture, so a text search will not find it."],
        ["changes", [
          { rule: "Figure 9-10 · Bottom of HIVE above TILES",
            prev: "25.5 in (64.75 cm)",
            latest: "30.6 in (77.70 cm)",
            what: "A drawing correction. The other heights in the figure are the same: 53.5 in to the bottom of the HIVE opening and 65.6 in to the top.",
            impact: "There is 5.1 in more room under the lowest CELL than V1 showed.",
            action: "Check your CAD, your practice HIVE and any “can we drive under it” plans." }
        ]],
        ["note", "Our take: R105 lets a ROBOT expand to 29 in tall. That is too tall for the V1 number but fits under 30.6 in, with only about 1.6 in to spare. Field parts can be off by about 1 in, so test it on a real HIVE. A TIP also moves the CELLS."]
      ]
    },
    {
      id: "a006", slug: "biobuzz-team-updates-02-to-11", featured: false,
      title: "BIOBUZZ: every version compared with the one before it",
      published: "2026-12-13", modified: "",
      category: "Team Updates", tags: ["BIOBUZZ", "Team Updates", "Rule changes", "G401", "G407", "G411", "G412", "G420", "G426", "R612"],
      summary: "V1 to TU13, one step at a time, with the official dates. Find the version you last read and start from there.",
      sourceDoc: "biobuzz-tu13", compareWith: "", docs: ["biobuzz-tu00", "biobuzz-tu01", "biobuzz-tu02", "biobuzz-tu03", "biobuzz-tu04", "biobuzz-tu05", "biobuzz-tu06", "biobuzz-tu07", "biobuzz-tu08", "biobuzz-tu09", "biobuzz-tu10", "biobuzz-tu11", "biobuzz-tu12"],
      manualVersion: "TU13", teamUpdate: "00 to 13",
      sources: [["Game and Season Materials (official manual page)", "https://ftc-resources.firstinspires.org/ftc/game/manual"], ["FIRST Tech Challenge Q&A", "https://ftc-qa.firstinspires.org/"]],
      related: ["a005", "a008", "a009", "a007"],
      body: [
        ["p", "FIRST posts a Team Update almost every week, and each one changes the version before it. Everything below is already inside the TU13 manual. The dates are the ones printed on each update."],
        ["h", "V1 · Kickoff, 12 September 2026 (Team Update 00)"],
        ["ul", [
          "R503: the limit is 8 motors and 8 servos. The servo limit was reduced to 8.",
          "R501: the WATTOS Stingray motor was added to the allowed list.",
          "R105: new expansion limits for BIOBUZZ.",
          "The rule restricting gamepads (last season's R903) was removed.",
          "STRATEGIC became a defined term, used in many violations.",
          "G202: follow the Competition Integrity Contract (CIC).",
          "E510: do not heat or cool ROBOT components to gain an advantage.",
          "The Structured Interview is now called the Initial Interview."
        ]],
        ["h", "TU01 against V1 · 17 September 2026"],
        ["ul", [
          "Figure 9-10: “Bottom of HIVE above TILES” was corrected from 25.5 in to 30.6 in (77.70 cm).",
          "Section 13.3: up to two “representatives”, not “STUDENTS”, may ask the Head REFEREE about a ruling.",
          "G204: an example now points to G427 instead of G426.",
          "10.6.1: duplicated text was removed."
        ]],
        ["link", ["Check your HIVE height", "#post-hive-height-corrected-30-6-inches"]],
        ["h", "TU02 against TU01 · 24 September 2026"],
        ["ul", [
          "G420: getting tangled with exposed wiring or a delicate intake in normal play is not likely a violation.",
          "G423 and G425: the penalty goes to the team the DRIVE TEAM member belongs to.",
          "G426: each HIVE TIP lets you enter one additional NECTAR. You do not have to enter it right away. NECTAR that leaves the FIELD can be re-entered at any time (see G427).",
          "Table 10-6: the examples that explain penalties were reworded."
        ]],
        ["h", "TU03 against TU02 · 1 October 2026"],
        ["ul", [
          "10.3.4 and G304: pre-load POLLEN placed on the TILES must be fully on your own side of the FIELD.",
          "The Outreach Terms and Definitions were updated for this season."
        ]],
        ["h", "TU04 against TU03 · 8 October 2026"],
        ["ul", [
          "Table 9-1: the sound at 1:00, when FLOWER ownership unlocks, is a “Chime”.",
          "The Judging Feedback Form, Judge Interview Question Bank and Escalation Guidelines were linked."
        ]],
        ["h", "TU05 against TU04 · 15 October 2026"],
        ["ul", [
          "G407: REPEATED CONTROL of 5 or more SCORING ELEMENTS is likely STRATEGIC, even with a “keep 4 and discard the rest” sorter.",
          "G408: REPEATED CONTROL of opponent NECTAR is likely STRATEGIC, even if a sorter puts it back.",
          "R403: small decorations and gaps in team numbers are okay if the number is readable from 12 ft at a quick glance.",
          "10.8.4: after the MATCH, the signal no longer mentions stopping ROBOTS. It starts FIELD reset and tells you to collect your ROBOT."
        ]],
        ["h", "TU06 against TU05 · 22 October 2026"],
        ["ul", [
          "G401: in AUTO you may press stop at your team's own discretion. The words about the Head REFEREE telling you to were removed.",
          "G402: two examples of disrupting AUTO were added: CONTROLLING elements on the opponent's side, and contacting an opponent ROBOT on their side.",
          "6.6.1: the Digital Animation Award, sponsored by WPI, was added. It is optional.",
          "Inspection Checklist version 26-27.2 was posted."
        ]],
        ["h", "TU07 against TU06 · 29 October 2026"],
        ["ul", [
          "G304: you may touch other POLLEN on the FIELD at setup, but it does not count as one of your 4 pre-loads.",
          "G412: a later out-of-control violation at the event now means DISABLED as well as a YELLOW CARD.",
          "G419: unplugging an opponent's battery or switching off their ROBOT is now listed as an example of a ROBOT no longer able to drive. The words “clearly results in a RED CARD” were removed."
        ]],
        ["h", "TU08 against TU07 · 5 November 2026"],
        ["ul", [
          "G405: an element that leaves the FIELD because a ROBOT blocked a shot is not a deliberate ejection.",
          "R612: slip rings and sliding contacts on critical power paths must be unmodified COTS parts.",
          "T402: a ROBOT can only be DISABLED for a rule violation. “ROBOT failure” was removed."
        ]],
        ["h", "TU09 against TU08 · 12 November 2026"],
        ["ul", [
          "G411: hoarding now has a number. You may not stop the other ALLIANCE from accessing more than 8 SCORING ELEMENTS. First a VERBAL WARNING; a MAJOR FOUL and YELLOW CARD if STRATEGIC.",
          "Field Mitigation Guide version 26-27.2 was posted."
        ]],
        ["h", "TU10 against TU09 · 19 November 2026"],
        ["ul", ["Table 10-3: Regional Championship ranking-point thresholds were set at 16 points, 4 TIPS and 7 TIPS."]],
        ["link", ["Why FIRST did not raise them", "#post-why-regional-rp-thresholds-did-not-go-up"]],
        ["h", "TU11 against TU10 · 26 November 2026"],
        ["ul", ["No updates."]],
        ["h", "TU12 against TU11 · 3 December 2026"],
        ["ul", ["G411: explains what is not hoarding, and names the GARDEN. This is the only rule change."]],
        ["link", ["Read TU12 against TU11", "#post-biobuzz-tu12-against-tu11"]],
        ["h", "TU13 against TU12 · 10 December 2026"],
        ["ul", ["No rule changes. Two section numbers moved."]],
        ["note", "Two versions are checked PDF against PDF: TU12 with V1, and TU13 with TU12. We do not have the manuals for the weeks in between, so for those steps we used the changes marked in each Team Update. The TU12 manual also fixes a wrong label in Figure 10-2 (a blue CELL was labelled red) that no Team Update mentions. The bullets are our short summaries. The official manual always wins."]
      ]
    },
    {
      id: "a007", slug: "why-regional-rp-thresholds-did-not-go-up", featured: false,
      title: "Why Regional RP thresholds did not go up",
      published: "2026-12-13", modified: "",
      category: "FIRST Announcements", tags: ["Ranking points", "Regional Championship", "FIRST Championship", "Team Update 10", "Table 10-3"],
      summary: "FIRST chose to keep the Regional Championship thresholds the same. The FIRST Championship ones may still go up.",
      sourceDoc: "biobuzz-tu10", compareWith: "", manualVersion: "TU13", teamUpdate: "10",
      sources: [["Game and Season Materials (official manual page)", "https://ftc-resources.firstinspires.org/ftc/game/manual"]],
      related: ["a002", "a006", "a005"],
      body: [
        ["p", "In Team Update 10, dated 19 November 2026, FIRST set the Regional Championship thresholds and explained the choice."],
        ["official", "Team Update 10, summarised: FIRST looked at BIOBUZZ match data from each week and compared it with past seasons. It chose not to increase the thresholds for Regional Championships, and expects even more alliances to earn these ranking points there. It will keep watching the data, and thresholds may increase for the FIRST Championship."],
        ["h", "The numbers"],
        ["ul", ["SWARM: 16 points", "POLLINATOR 1: 4 TIPS", "POLLINATOR 2: 7 TIPS", "FIRST Championship: still TBA in TU13"]],
        ["h", "What this means for you"],
        ["ul", [
          "Plan for the same targets at qualifiers and Regionals.",
          "If more alliances earn these points, a missed one costs you more in the rankings.",
          "Aiming for the FIRST Championship? Practise past 7 TIPS, in case the number goes up."
        ]],
        ["note", "“What this means for you” is our own analysis, not official FIRST guidance."],
        ["link", ["Practise with the BIOBUZZ Scorer", "#scorer"]]
      ]
    },
    {
      id: "a001", slug: "biobuzz-manual-tu12-changes-since-v1", featured: false,
      title: "BIOBUZZ manual TU12: every rule that changed since V1",
      published: "2026-12-10", modified: "2026-12-13",
      category: "Game Manual Updates", tags: ["BIOBUZZ", "Competition Manual", "TU12", "Rule changes", "G411", "G407", "R612"],
      summary: "We compared the V1 and TU12 Competition Manuals line by line. Hoarding is now defined as 8 elements, sorting intakes get a warning, Regional Championship RP thresholds are set, and slip rings on power paths must be COTS.",
      sourceDoc: "biobuzz-cm-tu12", compareWith: "biobuzz-cm-v1", manualVersion: "TU12", teamUpdate: "12",
      sources: [["Game and Season Materials (official manual page)", "https://ftc-resources.firstinspires.org/ftc/game/manual"], ["FIRST Tech Challenge Q&A", "https://ftc-qa.firstinspires.org/"]],
      related: ["a005", "a006", "a009", "a002", "a003", "a004"],
      body: [
        ["p", "FIRST has published the BIOBUZZ Competition Manual labelled “Version: TU12”. This is the first manual we are tracking on this blog, so we compared it against the V1 manual from September, rule by rule, to find what actually changed for teams."],
        ["note", "How we compared: we extracted the text of both PDFs and compared every rule (175 in each version) and every paragraph. Page-number, layout and formatting differences were ignored. The TU12 PDF has no yellow highlights or strikethroughs, so changes made in earlier Team Updates are not marked in the document itself. The rule text below is summarised; the official PDF is the final authority."],
        ["note", "Update, 13 December 2026: we added three smaller changes we had missed (G401, G419 and Section 10.8.4) and one corrected HIVE height in Figure 9-10. They are at the end of the list."],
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
            action: "Decide in advance who goes to the Question Box." },
          { rule: "G401 · Stopping a robot in AUTO",
            prev: "You may press stop at the team's discretion or on instruction of the Head REFEREE.",
            latest: "You may press stop at the team's discretion.",
            what: "The words about the Head REFEREE were removed.",
            impact: "Stopping in AUTO is described as your own team's choice.",
            action: "Agree before the match who presses stop, and when." },
          { rule: "G419 · Do not damage an opponent robot",
            prev: "Disconnecting a battery or powering off an opponent “clearly results in a RED CARD”.",
            latest: "The same actions are listed as examples of a robot no longer able to drive.",
            what: "The examples were reworded.",
            impact: "The actions are still examples of functionally impairing a robot.",
            action: "Protect your own battery and power switch." },
          { rule: "Section 10.8.4 · Field reset",
            prev: "A signal tells DRIVE TEAMS to stop their robots and starts field reset.",
            latest: "A signal starts field reset and prompts DRIVE TEAMS to retrieve their robots.",
            what: "The words about stopping robots were removed.",
            impact: "No change to when you may collect your robot.",
            action: "Wait for the signal before you go in." },
          { rule: "Figure 9-10 · Bottom of HIVE above TILES",
            prev: "25.5 in (64.75 cm)",
            latest: "30.6 in (77.70 cm)",
            what: "A wrong number in the drawing was corrected (Team Update 01).",
            impact: "There is more room under the lowest CELL than V1 showed.",
            action: "Check your CAD and your practice HIVE." }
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
