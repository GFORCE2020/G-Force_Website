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
   News from FIRST (not about a manual): leave out sourceDoc and manualVersion, and add
      label: "Official source"   only when every fact comes from FIRST or the partner that runs the thing
      sourceDate: the date(s) printed on the sources        checked: the day we read them
   Put the date in the name of each source. Only official pages: no forum guesses and no leaks.
   Questions from the official FTC forum: label "FTC forum", own words, no names, link the thread, say who answered (FIRST staff or other teams).
   After every change run tools/blog_pages.py (next to the website folder): it makes the page of each article for Google.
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
  POSTS: [
    {
      id: "a023",
      slug: "ftc-forum-questions-answered-biobuzz",
      featured: false,
      label: "FTC forum",
      sourceDate: "6 August to 15 October 2026",
      checked: "2027-01-02",
      title: "Ten questions from the FTC forum, answered",
      published: "2027-01-02",
      modified: "",
      category: "Programming",
      tags: ["FTC forum", "SDK 12.0", "Android Studio", "AprilTag", "Control Hub", "Limelight", "Wiring", "R601", "R602", "R611"],
      summary: "Android Studio, Control Hub disconnects, AprilTag clusters, connectors and more: short answers to what teams asked on FIRST’s official forum this season.",
      sources: [["FTC forum, 6 August 2026: Android Studio Quail", "https://ftc-community.firstinspires.org/t/does-the-current-ftc-sdk-work-with-android-studio-quail/1337"], ["FTC forum, 28 September 2026: Gradle sync fails", "https://ftc-community.firstinspires.org/t/gradle-project-sync-fails-in-android-studio/1353"], ["FTC forum, 21 September 2026: REV Hardware Client 2", "https://ftc-community.firstinspires.org/t/rev-hardware-client-2/1352"], ["FTC forum, 28 September 2026: Telemetry display format", "https://ftc-community.firstinspires.org/t/is-the-telemetry-display-format-always-set-back-to-classic-when-a-new-opmode-starts/1350"], ["FTC forum, 19 September 2026: Sloth Load", "https://ftc-community.firstinspires.org/t/sloth-load-not-working/1344"], ["FTC forum, 19 September 2026: AprilTag clusters", "https://ftc-community.firstinspires.org/t/april-tag-pose-solvers-with-clusters/1349"], ["FTC forum, 19 September 2026: Two cameras on a Control Hub", "https://ftc-community.firstinspires.org/t/two-cameras-on-a-control-hub-how-are-you-powering-them-and-has-it-caused-disconnects/1347"], ["FTC forum, 2 September 2026: StarterBot controls", "https://ftc-community.firstinspires.org/t/starterbot-autonomous-does-nothing-in-both-java-and-blocks-teleop-controls-behaving-incorrectly/1341"], ["FTC forum, 30 August 2026: Power distribution blocks", "https://ftc-community.firstinspires.org/t/power-distribution-blocks/1343"], ["FTC forum, 15 October 2026: Optical isolators", "https://ftc-community.firstinspires.org/t/optical-isolators/1355"], ["Competition Manual TU16 (R601, R602, R611)", "https://ftc-resources.firstinspires.org/ftc/game/manual"]],
      related: ["a014", "a022"],
      body: [
        ["p", "FIRST runs an official forum for FTC teams. We read this season’s threads and picked ten questions that other teams are likely to have too. The answers are in our own words, with a link to each thread."],
        ["h", "Does the FTC SDK work with Android Studio Quail?"],
        ["p", "Yes. FIRST staff said in August 2026 that they had checked it. SDK 12.0 came out after that answer, in September, so read its release notes too."],
        ["link", ["Read the thread: Android Studio Quail", "https://ftc-community.firstinspires.org/t/does-the-current-ftc-sdk-work-with-android-studio-quail/1337"]],
        ["h", "Why does Gradle sync fail with “Highest language level could not be found”?"],
        ["p", "FIRST staff pointed to the Java version: a version that the SDK does not support will not work, and you cannot force a newer one. The team had installed Java 25. The thread stops there, so we do not know if changing it fixed the error."],
        ["link", ["Read the thread: Gradle sync fails", "https://ftc-community.firstinspires.org/t/gradle-project-sync-fails-in-android-studio/1353"]],
        ["h", "REV Hardware Client 2 will not install on Windows. What can we do?"],
        ["p", "FIRST staff had the same problem with version 1.4.2. What worked was the “Download ZIP” button instead of the installer. Unzip the folder and open “REV Hardware Client 2.exe” inside its bin folder. REV was working on the installer in September, so try the newest version first."],
        ["link", ["Read the thread: REV Hardware Client 2", "https://ftc-community.firstinspires.org/t/rev-hardware-client-2/1352"]],
        ["h", "Do we have to set the telemetry display format in every OpMode?"],
        ["p", "Yes, set it in every OpMode that needs one, such as HTML. One team found that the format can stay on from the OpMode before, but FIRST staff say not to rely on that."],
        ["link", ["Read the thread: Telemetry display format", "https://ftc-community.firstinspires.org/t/is-the-telemetry-display-format-always-set-back-to-classic-when-a-new-opmode-starts/1350"]],
        ["h", "Can we use Sloth to load code faster?"],
        ["p", "You can while you practise, but FIRST staff strongly advise against it at competitions. FIRST does not support Sloth, so the technical staff at an event cannot help if it goes wrong. Ask for help on Sloth’s own GitHub page."],
        ["link", ["Read the thread: Sloth Load", "https://ftc-community.firstinspires.org/t/sloth-load-not-working/1344"]],
        ["h", "Is an AprilTag cluster read as one big tag?"],
        ["p", "No. The SDK uses the corners of every tag it can see in the cluster, so the position is more accurate than from one tag. FIRST staff said clusters should not change how the pose solvers work."],
        ["link", ["FIRST’s guide to AprilTag clusters", "https://ftc-docs.firstinspires.org/apriltag-clusters"]],
        ["link", ["Read the thread: AprilTag clusters", "https://ftc-community.firstinspires.org/t/april-tag-pose-solvers-with-clusters/1349"]],
        ["h", "Our Control Hub disconnects when we use two cameras. What should we check?"],
        ["ul", ["From FIRST staff: change the USB cable. A poorly shielded cable can make the hub restart. Do not use the orange USB-A to USB-C cable that came with the Control Hub for this. Buy one from a known brand.", "From other teams: check for a loose XT30 battery plug or a broken solder joint, and for a motor that is stalling.", "From other teams: lower the camera resolution and frame rate, because big video streams can overload the hub.", "From other teams: a Limelight draws power all the time. A USB hub powered by a battery pack takes that load off the robot battery. R611 allows a battery pack that meets R602, or the 5 V auxiliary port."]],
        ["link", ["FIRST’s robot wiring guide", "https://ftc-docs.firstinspires.org/en/latest/robot_building/wiring_guide/wiring-guide.html"]],
        ["link", ["Read the thread: Two cameras on a Control Hub", "https://ftc-community.firstinspires.org/t/two-cameras-on-a-control-hub-how-are-you-powering-them-and-has-it-caused-disconnects/1347"]],
        ["h", "Our StarterBot moves forward when we push the stick sideways. Why?"],
        ["p", "FIRST staff think the two values in arcadeDrive were swapped. It should read: arcadeDrive(-gamepad1.left_stick_y, gamepad1.right_stick_x). Get TeleOp working first, then autonomous. This was about the 2025 goBILDA StarterBot."],
        ["link", ["Read the thread: StarterBot controls", "https://ftc-community.firstinspires.org/t/starterbot-autonomous-does-nothing-in-both-java-and-blocks-teleop-controls-behaving-incorrectly/1341"]],
        ["h", "Can we use Anderson Powerpole connectors and a power distribution block?"],
        ["p", "FIRST staff said the manual does not limit the type of power distribution, as long as you follow every other rule, such as safety, wire size and wire colour. R601 part B lets you change the battery’s connector to Anderson Powerpole, XT30 or one with a similar power rating. Take the fuse out of the battery before you change it."],
        ["link", ["Read the thread: Power distribution blocks", "https://ftc-community.firstinspires.org/t/power-distribution-blocks/1343"]],
        ["h", "Can an optical isolator let the Control Hub switch LEDs that run on another battery?"],
        ["p", "Probably not. FIRST staff read R602 part B as not allowing it: a USB battery pack may not power a device that gets control signals from the robot. They also said the forum is not the official Q&A, so ask there before you build it."],
        ["link", ["Official FTC Q&A", "https://ftc-qa.firstinspires.org/"]],
        ["link", ["Read the thread: Optical isolators", "https://ftc-community.firstinspires.org/t/optical-isolators/1355"]],
        ["note", "A forum answer is help, not a rule. Only the Competition Manual, Team Updates and the official Q&A decide what is legal. We checked R601, R602 and R611 in manual TU16. We have not tested these fixes on our own robot."]
      ]
    },
    {
      id: "a022", slug: "biobuzz-manual-tu16-no-changes", featured: true,
      title: "BIOBUZZ manual TU16: no rule changes",
      published: "2027-01-01", modified: "",
      category: "Game Manual Updates", tags: ["BIOBUZZ", "Competition Manual", "TU16", "Team Update 16"],
      summary: "We compared TU16 with TU15. The wording is the same on all 175 pages, and Team Update 16 says “No updates this week!”. If you follow TU15, nothing changes for you.",
      sourceDoc: "biobuzz-cm-tu16", compareWith: "biobuzz-cm-tu15", manualVersion: "TU16", teamUpdate: "16",
      sources: [["Game and Season Materials (official manual page)", "https://ftc-resources.firstinspires.org/ftc/game/manual"], ["FTC Team Updates, all in one PDF", "https://ftc-resources.firstinspires.org/ftc/game/tu-combined"]],
      related: ["a011", "a010", "a006"],
      body: [
        ["p", "The newest BIOBUZZ Competition Manual is labelled “Version: TU16”. Your robot, your strategy and your scoring stay the same."],
        ["official", "Team Update 16, 31 December 2026: “No updates this week!” Under Competition Manual it says “N/A”."],
        ["h", "What changed"],
        ["ul", ["Only the version label, from TU15 to TU16."]],
        ["h", "What stayed the same"],
        ["ul", [
          "All 171 rules, all point values and all fouls.",
          "Ranking-point thresholds: 16 points, 4 TIPS and 7 TIPS. FIRST Championship: still TBA.",
          "Page numbers. A note that points to a page in TU15 still works in TU16."
        ]],
        ["h", "What to do"],
        ["ul", [
          "Download TU16 so you have the latest copy at your event.",
          "Still on TU14 or older? Read what changed in TU14 and TU15 first."
        ]],
        ["link", ["See every version compared with the one before it", "#post-biobuzz-team-updates-02-to-11"]],
        ["note", "How we compared: we extracted the text of both PDFs and compared every word. The photos and pictures saved inside both files are identical. We also compared a small, blurred image of every page to look for changed drawings, and found only tiny shifts in position. The official manual and the Head Referee are final."]
      ]
    },
    {
      id: "a012",
      slug: "event-preferencing-2027-championship-premier-events",
      featured: false,
      label: "Official source",
      sourceDate: "21 December 2026",
      checked: "2026-12-31",
      title: "Advancing this season? You must send FIRST a list of events",
      published: "2026-12-31",
      modified: "",
      category: "Competition News",
      tags: ["Event preferencing", "FIRST Championship", "Premier Events", "Regional Championship", "BIOBUZZ"],
      summary: "Teams that advance do not get a place at the FIRST Championship or a Premier Event by themselves. Your lead coach must rank the events you want. The first deadline is 6 January 2027.",
      sources: [["FIRST blog, 21 December 2026: Event Preferencing", "https://www.firstinspires.org/community-blog/2026-event-preferencing-biobuzz-presented-by-rtx"], ["FIRST: Premier Events list", "https://www.firstinspires.org/resources/library/ftc/premier-events"]],
      related: ["a014", "a020", "a002"],
      body: [
        ["h", "What happened"],
        ["p", "FIRST has opened its event list system again for BIOBUZZ. Teams rank the season’s last big events: the FIRST Championship and the Premier Events. FIRST then gives each advancing team one event, using its list and its place in the advancement order."],
        ["p", "There are 1,272 places in total. 1,090 go to advancing teams this way, and the hosts of Premier Events keep the other 182 to invite teams."],
        ["h", "What it means for an FTC team"],
        ["p", "This matters if your region’s championship is still to come, or if you have just advanced. No list means no place, even for the FIRST Championship."],
        ["p", "FIRST’s numbers from last season show why a longer list helps:"],
        ["ul", ["1 event on the list: 68% of teams got a place.", "2 events: 84%.", "3 events: 93%.", "4 events: 99%."]],
        ["p", "The deadline depends on when FIRST approves the results of your event:"],
        ["ul", ["Results approved by 3 January 2027: send the list by 6 January.", "By 15 February: send it by 17 February.", "By 1 March: send it by 3 March.", "By 22 March: send it by 24 March.", "By 22 April: send it by 22 April. The FIRST Championship and the New England Premier Event are not in this last round."]],
        ["h", "What to do"],
        ["ul", ["Ask Lead Coach 1 or 2 to open the FIRST Event Portal, choose your team and open Event Preferencing. You can do this before your event and change it later.", "List at least 4 or 5 events, but only ones you really want to attend.", "Check the dates, travel and fees first. FIRST’s page says Premier Event fees run from $800 to $2,500 this season.", "If you know you cannot go, decline before the deadline so another team can."]]
      ]
    },
    {
      id: "a013",
      slug: "digital-animation-award-2027-rewild-the-future",
      featured: false,
      label: "Official source",
      sourceDate: "20 October 2026",
      checked: "2026-12-31",
      title: "Digital Animation Award: films are due 12 January 2027",
      published: "2026-12-31",
      modified: "",
      category: "Competition News",
      tags: ["Awards", "Digital Animation Award", "FIRST CANOPY"],
      summary: "FTC teams can enter a short animation on the theme “Rewild the Future”. It does not count for advancement, but the FTC winner gets a trophy and a team sponsorship.",
      sources: [["FIRST blog, 20 October 2026: Digital Animation Award", "https://www.firstinspires.org/community-blog/2026-digital-animation-award-for-first-canopy-season"], ["WPI: award page and rules", "https://www.wpi.edu/k-12/robotics-resource-center/robotics-events/first-digital-animation-award"], ["FTC Team Update 06, 22 October 2026 (all Team Updates)", "https://ftc-resources.firstinspires.org/ftc/game/tu-combined"]],
      related: ["a016", "a012"],
      body: [
        ["h", "What happened"],
        ["p", "FIRST and Worcester Polytechnic Institute (WPI) are running the Digital Animation Award again. The theme is “Rewild the Future”: a future where STEM and nature work together to bring an ecosystem back to life."],
        ["p", "The video must be online and the form sent by 11:59 pm EST on 12 January 2027. That is 10:29 am on 13 January in India."],
        ["h", "What it means for an FTC team"],
        ["p", "Any FTC team may enter, and it is optional. There is one winner for FTC and another for FRC. It gives no advancement points."],
        ["p", "WPI’s page lists a $2,000 sponsorship for the FTC winner, as long as the entry meets all its rules."],
        ["h", "What to do"],
        ["ul", ["Only enter if you have time next to your robot and portfolio work.", "Read the entry rules on WPI’s page before you start.", "Upload a day early. The deadline is in US time."]]
      ]
    },
    {
      id: "a014",
      slug: "systemcore-ftc-what-changes-2027-28",
      featured: false,
      label: "Official source",
      sourceDate: "8 December 2025, with news up to 23 September 2026",
      checked: "2026-12-31",
      title: "Systemcore: FTC gets a new control system from 2027-28",
      published: "2026-12-31",
      modified: "",
      category: "FIRST Announcements",
      tags: ["Systemcore", "Motioncore", "Control Hub", "Control system", "2027-28 season"],
      summary: "FIRST is replacing the Control Hub with a new system called Systemcore. FTC teams can compete with it from the 2027-28 season. Your Control Hub stays legal until at least 2030-31.",
      sources: [["FIRST blog, 8 December 2025: Control System Update, FTC Edition", "https://www.firstinspires.org/community-blog/control-system-update-first-tech-challenge-edition"], ["FIRST blog, 23 September 2026: Systemcore Pricing and Availability", "https://www.firstinspires.org/community-blog/2026-systemcore-pricing-and-availability"]],
      related: ["a015", "a017"],
      body: [
        ["h", "What happened"],
        ["p", "FTC and FRC are moving to the same new robot controller. FRC starts in the 2027 season. FTC teams can compete with it from the 2027-28 season."],
        ["p", "FIRST says every FTC robot on the new system will need these parts:"],
        ["ul", ["Systemcore: the robot’s brain. It replaces the Control Hub.", "Motioncore: shares out the power and connects motors and sensors, with 20 device ports.", "FIRST A301: one smart motor that does the job of both motors and servos.", "An 18 V power tool battery and a dock for it. FIRST will publish which batteries are legal.", "A Driver Station. The REV Driver Hub stays legal during the change, with new software."]],
        ["h", "What it means for an FTC team"],
        ["p", "Nothing changes this season. Systemcore is not legal at BIOBUZZ events."],
        ["p", "From 2027-28 until at least the 2030-31 season, FIRST plans to allow three kinds of robot:"],
        ["ul", ["The old system: REV Control Hub and Expansion Hub with today’s motors and servos.", "A mix: Systemcore with REV Expansion Hubs.", "The full new system."]],
        ["p", "So parts you own today are not useless."],
        ["h", "What to do"],
        ["ul", ["Keep building with your Control Hub.", "Do not buy new control parts for this season because of this news.", "Ask your mentors to plan money for the change over a few seasons, not all at once."]],
        ["note", "FIRST’s FTC details are from December 2025, and testing was still going on. Parts and dates can change, so check FIRST’s blog before you buy anything."]
      ]
    },
    {
      id: "a015",
      slug: "systemcore-price-ftc-teams-cannot-buy-yet",
      featured: false,
      label: "Official source",
      sourceDate: "23 September to 2 December 2026",
      checked: "2026-12-31",
      title: "Systemcore costs $550 or $450, but FTC teams should wait",
      published: "2026-12-31",
      modified: "",
      category: "FIRST Announcements",
      tags: ["Systemcore", "Price", "Control system", "FRC"],
      summary: "FIRST has set the price of the new controller. The first units are only for FRC teams. There is no price yet for the other parts an FTC robot needs.",
      sources: [["FIRST blog, 23 September 2026: Systemcore Pricing and Availability", "https://www.firstinspires.org/community-blog/2026-systemcore-pricing-and-availability"], ["FIRST blog, 17 November 2026: On-sale Date Update (FRC)", "https://www.firstinspires.org/community-blog/2026-systemcore-on-sale-date-update"], ["FIRST blog, 2 December 2026: Shipping Details (FRC)", "https://www.firstinspires.org/community-blog/2026-systemcore-shipping-details"]],
      related: ["a014", "a017"],
      body: [
        ["h", "What happened"],
        ["p", "FIRST will sell two versions:"],
        ["ul", ["4 GB memory: $550. On sale since 3 December 2026.", "2 GB memory: $450. Sales start in 2027, with no exact date yet."]],
        ["p", "For now this is FRC news. Only FRC teams that are registered and paid for the 2027 season can buy one, and FIRST expected to start shipping in late December. The sale was first planned for 18 November and then moved."],
        ["h", "What it means for an FTC team"],
        ["p", "FTC teams can buy a Systemcore later: when shops sell it to everyone, or when FIRST’s own store moves to the 2027-28 season."],
        ["p", "In September FIRST said the prices of Motioncore, the A301 motor and the battery were still being decided. We found no price for them on FIRST’s control system blog on 31 December 2026. So nobody can say yet what a full FTC set will cost."],
        ["h", "What to do"],
        ["ul", ["Nothing to buy yet.", "Do not trust a “total price” you see online until FIRST gives the price of every part.", "If you coach an FRC team too, that team gets one 4 GB unit in its 2027 Kickoff Kit."]]
      ]
    },
    {
      id: "a016",
      slug: "ftc-awards-biobuzz-interview-and-portfolio-changes",
      featured: false,
      label: "Official source",
      sourceDate: "Manual TU15, 24 December 2026",
      checked: "2026-12-31",
      title: "FTC awards: what changed in judging since last season",
      published: "2026-12-31",
      modified: "",
      category: "Competition News",
      tags: ["Awards", "Judging", "Portfolio", "Initial Interview", "A201", "A203", "A208", "A214"],
      summary: "We compared the award rules in the BIOBUZZ manual with last season’s DECODE manual. The interview has a new name and may happen in your pit, and your portfolio must hide full names.",
      sources: [["FTC Competition Manual, version TU15", "https://ftc-resources.firstinspires.org/ftc/game/manual"], ["Last season’s DECODE manual (Team Update 32)", "https://ftc-resources.firstinspires.org/ftc/archive/2026/game/manual"]],
      related: ["a018", "a013"],
      body: [
        ["h", "What happened"],
        ["p", "We read Section 6 of both manuals side by side. These are the changes most teams will notice:"],
        ["ul", ["The “structured interview” is now called the Initial Interview. It can be at a set time in a room, without a set time (in your pit or a judging room), or online. Your event chooses one way for everyone (6.1.2).", "Portfolio privacy is stricter. Teams must keep personal information to a minimum: first names and last initials only. Photos of students are allowed, but not with full names (A201).", "The portfolio may only cover work since 1 January 2026 (A201).", "Teams are encouraged to keep a second copy of the portfolio in the pit for the judges (A202).", "“One adult” may now watch the interview. Before, it said one adult mentor. The adult still may not help (A208).", "The manual now says clearly that a team that won 1st place Inspire at a qualifier can still win it at its Regional Championship (A214)."]],
        ["h", "What it means for an FTC team"],
        ["p", "You may have to present in a loud pit, with no fixed time. You still get at least 10 minutes, and the first 5 are yours if you want to present (A205, A207)."],
        ["p", "A portfolio with full names can break the new privacy wording, even if last season’s was fine."],
        ["h", "What to do"],
        ["ul", ["Ask your event which kind of interview it uses.", "Practise your talk standing in your pit, with noise around you.", "Check every page of the portfolio for full names, photo captions too.", "Print one extra portfolio for the pit."]],
        ["note", "This is our own comparison, in our own words. It lists the changes we think matter most, not every small edit. Read Section 6 of the manual before your event."]
      ]
    },
    {
      id: "a017",
      slug: "first-a301-one-motor-for-ftc",
      featured: false,
      label: "Official source",
      sourceDate: "9 December 2025",
      checked: "2026-12-31",
      title: "FIRST A301: one motor to replace FTC motors and servos",
      published: "2026-12-31",
      modified: "",
      category: "Robot Engineering",
      tags: ["A301", "Motors", "Servos", "Systemcore", "2027-28 season"],
      summary: "FIRST and REV Robotics made a small smart motor for the new control system. On a robot with the full new system it will be the only legal motor. Your motors stay fine on the old system.",
      sources: [["FIRST blog, 9 December 2025: Introducing the FIRST A301", "https://www.firstinspires.org/community-blog/introducing-the-first-a301"], ["FIRST blog, 23 September 2026: Systemcore Pricing and Availability", "https://www.firstinspires.org/community-blog/2026-systemcore-pricing-and-availability"]],
      related: ["a014", "a015"],
      body: [
        ["h", "What happened"],
        ["p", "FIRST showed the A301, a brushless motor that can also hold a position like a servo. REV Robotics makes it. FIRST’s numbers:"],
        ["ul", ["Size: 38 x 28 x 81 mm.", "Power: 30 W at most. FIRST may set the final limit lower in software.", "Swappable gearboxes, and an encoder built into the output.", "One 4-pin plug for both power and data."]],
        ["p", "FIRST says it wants simpler rules, lower cost pressure and a smaller gap between teams."],
        ["h", "What it means for an FTC team"],
        ["p", "The rule planned for 2027-28 depends on your control system:"],
        ["ul", ["Full new system: the A301 is the only legal motor or servo.", "Old system (Control Hub): keep your motors and servos, but you may not use the A301.", "A mix of both: at least one kind will be allowed. FIRST will give details after testing."]],
        ["p", "None of this is legal or needed in BIOBUZZ."],
        ["h", "What to do"],
        ["ul", ["Nothing to do this season.", "If you buy motors now, choose them for BIOBUZZ. They stay legal with the old system until at least 2030-31.", "CAD members can use the size above to think ahead, but wait for the final drawings before making parts."]]
      ]
    },
    {
      id: "a018",
      slug: "deans-list-is-now-the-first-leadership-award",
      featured: false,
      label: "Official source",
      sourceDate: "19 February 2026",
      checked: "2026-12-31",
      title: "The Dean’s List Award is now the FIRST Leadership Award",
      published: "2026-12-31",
      modified: "",
      category: "FIRST Announcements",
      tags: ["Awards", "FIRST Leadership Award", "Dean’s List", "Team Update 24"],
      summary: "FIRST changed the name in February 2026. The award itself is the same: it is for student leaders in 10th or 11th grade.",
      sources: [["DECODE Team Update 24, 19 February 2026 (all Team Updates)", "https://ftc-resources.firstinspires.org/ftc/archive/2026/game/tu-combined"], ["FTC key season dates 2026-27, 24 June 2026", "https://ftc-resources.firstinspires.org/ftc/archive/2027/event/season-dates"], ["FTC Competition Manual, version TU15", "https://ftc-resources.firstinspires.org/ftc/game/manual"]],
      related: ["a016", "a019"],
      body: [
        ["h", "What happened"],
        ["p", "Team Update 24 of last season gave the Dean’s List Award a new name: the FIRST Leadership Award. It started at events from 18 February 2026. FIRST wrote that the purpose and the criteria did not change. The BIOBUZZ manual uses the new name (6.5.1)."],
        ["h", "What it means for an FTC team"],
        ["p", "It is an award for a student, not for the team, so it gives no advancement points. Past winners keep their place in the records under the old name for now."],
        ["p", "Nominations for this season closed on 15 December 2026 on FIRST’s calendar. Finalists must reach FIRST by 15 February 2027."],
        ["h", "What to do"],
        ["ul", ["If you nominated someone, help them get ready for their interview.", "Use the new name in your portfolio and posts.", "If you missed it, write down now what your 9th and 10th graders do, for next season’s nomination."]]
      ]
    },
    {
      id: "a019",
      slug: "dean-kamen-leaves-first-board-interim-ceo",
      featured: false,
      label: "Official source",
      sourceDate: "31 January, 11 March and 25 September 2026",
      checked: "2026-12-31",
      title: "Changes at the top of FIRST: Dean Kamen and the CEO",
      published: "2026-12-31",
      modified: "",
      category: "FIRST Announcements",
      tags: ["FIRST", "Dean Kamen", "Leadership", "CEO"],
      summary: "FIRST’s founder Dean Kamen left its board in March 2026, and the CEO changed in September. FTC events and rules go on as normal.",
      sources: [["FIRST press release, 31 January 2026", "https://www.firstinspires.org/about/press-room/a-statement-from-first-board-chair-laurie-leshin"], ["FIRST press release, 11 March 2026", "https://www.firstinspires.org/about/press-room/an-update-from-first-board-chair-laurie-leshin"], ["FIRST press release, 25 September 2026", "https://www.firstinspires.org/about/press-room/former-first-president-don-bossi-to-serve-as-interim-ceo"]],
      related: ["a018", "a021"],
      body: [
        ["h", "What happened"],
        ["p", "This is what FIRST has published:"],
        ["ul", ["31 January 2026: the US Department of Justice had released documents about contact between Dean Kamen and Jeffrey Epstein. FIRST’s board hired an outside law firm for an independent review. Kamen took leave from the board and all FIRST activities.", "11 March 2026: Kamen resigned from the board by his own choice and withdrew from FIRST activities. FIRST said the review found no evidence of misconduct by him. It also said he acknowledged errors in judgment, because he had not avoided contact with Epstein after Epstein’s conviction in 2008.", "25 September 2026: CEO Chris Moore stepped down after five years. Don Bossi, who was FIRST’s President from 2013 to 2019, became interim CEO the same day. The board is looking for a permanent CEO."]],
        ["h", "What it means for an FTC team"],
        ["p", "No FTC rule, event or date changed because of this. FIRST says it stays focused on its mission and its teams."],
        ["h", "What to do"],
        ["p", "Nothing to do. If someone asks, use FIRST’s own statements, linked below."],
        ["note", "We used only FIRST’s own press releases here."]
      ]
    },
    {
      id: "a020",
      slug: "first-championship-stays-in-houston-until-2034",
      featured: false,
      label: "Official source",
      sourceDate: "22 January and 12 November 2026",
      checked: "2026-12-31",
      title: "FIRST Championship: 28 April to 1 May 2027, in Houston until 2034",
      published: "2026-12-31",
      modified: "",
      category: "Competition News",
      tags: ["FIRST Championship", "Houston", "2027"],
      summary: "336 FTC teams will play at the 2027 FIRST Championship. FIRST has also decided to keep the event in Houston, Texas, through 2034.",
      sources: [["FIRST blog, 12 November 2026: Join Us at the 2027 FIRST Championship", "https://www.firstinspires.org/community-blog/2026-join-us-at-the-2027-first-championship"], ["FIRST blog, 22 January 2026: Future of FIRST Championship", "https://www.firstinspires.org/community-blog/update-future-of-first-championship"], ["FTC key season dates 2026-27, 24 June 2026", "https://ftc-resources.firstinspires.org/ftc/archive/2027/event/season-dates"]],
      related: ["a012", "a013"],
      body: [
        ["h", "What happened"],
        ["p", "The 2027 FIRST Championship is in Houston from 28 April to 1 May 2027. FIRST expects 336 FTC teams."],
        ["p", "In January FIRST said the event stays at the George R. Brown Convention Center in Houston through 2034. It looked at other cities, but only a few can host an event this big."],
        ["h", "What it means for an FTC team"],
        ["p", "If you advance, you know the city and the dates now, so you can plan early."],
        ["p", "FIRST’s calendar gives 9 April 2027 as the final payment deadline for the Championship. A first payment is due two weeks after you are given your place."],
        ["h", "What to do"],
        ["ul", ["Teams from outside the US: check passports and visa waiting times early.", "Talk to your sponsors about travel money before your championship, not after it.", "Put the FIRST Championship on your event list if you want to go. It is not automatic."]]
      ]
    },
    {
      id: "a021",
      slug: "first-k8-program-2027-qualcomm-disney-rev",
      featured: false,
      label: "Official source",
      sourceDate: "18 November 2026",
      checked: "2026-12-31",
      title: "New FIRST programs for younger students from 2027-28",
      published: "2026-12-31",
      modified: "",
      category: "FIRST Announcements",
      tags: ["FIRST K-8", "FIRST LEGO League", "Qualcomm", "Arduino", "REV Robotics", "Disney"],
      summary: "FIRST is building new robotics programs for ages 5 to 14 with Qualcomm, Arduino, Walt Disney Imagineering and REV Robotics. LEGO is not part of them, but SPIKE sets will still work for a while.",
      sources: [["FIRST press release, 18 November 2026", "https://www.firstinspires.org/about/press-room/first-and-qualcomm-technologies-inc.-launch-next-generation-of-k-8-robotics-education"], ["FIRST: K-8 Programs, 2027 and Beyond", "https://www.firstinspires.org/programs/k-8"]],
      related: ["a019", "a014"],
      body: [
        ["h", "What happened"],
        ["p", "FIRST named its partners for the next programs for younger students. Qualcomm brings the technology with Arduino. Walt Disney Imagineering helps with the game and the themes. REV Robotics makes the robot parts for grades 3 to 8."],
        ["p", "The press release says the launch is in spring 2027. FIRST’s program page says the first season is 2027-28. The programs will get new names."],
        ["h", "What it means for an FTC team"],
        ["p", "FTC does not change. This is about younger students, for example the FIRST LEGO League teams your FTC team may mentor."],
        ["p", "FIRST says the new programs will also work with LEGO Education SPIKE Prime and Essential sets through the 2028-29 season. It also says they are not sponsored or endorsed by LEGO."],
        ["h", "What to do"],
        ["ul", ["Nothing to do for your FTC robot.", "If you mentor a younger team, tell its coach not to throw out the SPIKE sets.", "Wait for the price and the parts list before planning a new team."]]
      ]
    },
    {
      id: "a011", slug: "biobuzz-manual-tu15-changes", featured: false,
      title: "BIOBUZZ manual TU15: one new note about field parts",
      published: "2026-12-25", modified: "2026-12-31",
      category: "Game Manual Updates", tags: ["BIOBUZZ", "Competition Manual", "TU15", "T404", "FIELD"],
      summary: "We compared TU15 with TU14 word by word and picture by picture. One thing changed: a note under T404 tells volunteers what to keep equal when an event is short of field parts. Points, fouls and robot rules are the same.",
      sourceDoc: "biobuzz-cm-tu15", compareWith: "biobuzz-cm-tu14", manualVersion: "TU15", teamUpdate: "15",
      sources: [["Game and Season Materials (official manual page)", "https://ftc-resources.firstinspires.org/ftc/game/manual"], ["FTC Team Updates, all in one PDF", "https://ftc-resources.firstinspires.org/ftc/game/tu-combined"], ["FIRST Tech Challenge Q&A", "https://ftc-qa.firstinspires.org/"]],
      related: ["a010", "a005", "a001"],
      body: [
        ["p", "The newest BIOBUZZ Competition Manual is labelled “Version: TU15”. FIRST’s page lists it as updated on 24 December 2026. We compared it with TU14, and only one thing changed. Your robot, your strategy and your scoring stay the same."],
        ["note", "Added on 31 December 2026: Team Update 15 itself also says that some official FIELDS now come with substitute parts. FLOWER pipes may be yellow instead of green. FIRST says the parts work the same and do not change the game. If your AUTO or camera code looks for green pipes, test it with yellow ones too."],
        ["h", "T404 · All competition FIELDS must match"],
        ["official", "T404: “All competition FIELDS at an event must be consistent with each other.” TU15 adds to the note below the rule: if an event is short of field parts, volunteers put things in this order. First, both ALLIANCES get a FIELD that works the same. Second, both ALLIANCES get a FIELD that looks the same. Third, if possible, every competition FIELD works and looks the same."],
        ["changes", [
          { rule: "T404 · Competition fields match each other",
            prev: "The note under the rule only said that other FIELDS, such as practice FIELDS, do not need to match.",
            latest: "The note also says what volunteers should do when an event is short of field parts. First, the FIELD must work the same for both ALLIANCES. Second, it should look the same for both ALLIANCES. Third, if possible, all competition FIELDS should work and look the same.",
            what: "A new note tells volunteers what to keep equal first when field parts run short.",
            impact: "At a small or busy event, two competition FIELDS may not be exactly the same, but both sides of one FIELD should work the same.",
            action: "Use the measurement and calibration time (T405) if your event has it, and check your AUTO on each competition FIELD. If something works differently for one ALLIANCE, tell the FTA (the FIRST Technical Advisor, the volunteer who helps the event run smoothly, safely and by FIRST’s rules) or the Head REFEREE." }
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
        ["note", "How we compared: we extracted the text of both PDFs and compared every word, then compared every picture. The rule change comes from the manual itself. The part about FLOWER pipes comes from the separate Team Update 15. The boxes marked “Official · from FIRST” are short quotes or close summaries of the manual. Everything else is our own explanation. The official manual and the Head Referee are final."]
      ]
    },
    {
      id: "a010", slug: "biobuzz-manual-tu14-changes", featured: false,
      title: "BIOBUZZ manual TU14: PARK, replays and one typo",
      published: "2026-12-21", modified: "2026-12-31",
      category: "Game Manual Updates", tags: ["BIOBUZZ", "Competition Manual", "TU14", "PARK", "T201", "R603"],
      summary: "We compared TU14 with TU13 word by word and picture by picture. PARK now only counts in your own alliance's LOADING ZONE, T201 explains when a field problem is an ARENA FAULT (an error in how the field or its equipment works), and R603 fixes a typo. Point values did not change.",
      sourceDoc: "biobuzz-cm-tu14", compareWith: "biobuzz-cm-tu13", manualVersion: "TU14", teamUpdate: "14",
      sources: [["Game and Season Materials (official manual page)", "https://ftc-resources.firstinspires.org/ftc/game/manual"], ["Field Acceptance Checklist", "https://ftc-resources.firstinspires.org/ftc/archive/2027/field/field-check"], ["Field Mitigation Guide", "https://ftc-resources.firstinspires.org/ftc/archive/2027/field/field-mitigation-guide"], ["FIRST Tech Challenge Q&A", "https://ftc-qa.firstinspires.org/"]],
      related: ["a005", "a006", "a001"],
      body: [
        ["p", "The newest BIOBUZZ Competition Manual is labelled “Version: TU14”. We compared it with TU13. Three things changed. For each one below, you first get the rule as FIRST wrote it, then what it means in our words."],
        ["h", "PARK · Section 10.5.4 and the Glossary"],
        ["official", "TU14, Section 10.5.4: “To qualify for PARK points, a ROBOT must move so that it is at least partially in its ALLIANCE’S LOADING ZONE.”"],
        ["note", "TU13 said “the LOADING ZONE”. TU14 makes it clear that only your own alliance's LOADING ZONE counts. A robot parked in the other alliance's LOADING ZONE gets no PARK points. The Glossary entry for PARK says the same. PARK is still worth 5 points per robot in AUTO and 5 in TELEOP, and it still counts towards the SWARM ranking point, which you get when your ALLIANCE’S LEAVE and PARK points together reach the target (16 at most events)."],
        ["ul", [
          "Drivers: at the end of AUTO and TELEOP, head for your own LOADING ZONE.",
          "Programmers: make sure every AUTO path ends in your alliance's LOADING ZONE, on both the red and the blue side.",
          "Scouts and scorers: only count PARK in the robot's own LOADING ZONE."
        ]],
        ["h", "T201 · Replays are allowed, but rare"],
        ["official", "T201: “Replays are allowed, but rare.” TU14 adds a note under item C (field elements moving beyond normal tolerances): field tolerances and accepted behaviour are set by the Field Acceptance Checklist, the Field Mitigation Guide helps fix field problems, some variation is expected in normal play, and unexpected behaviour is not a “broken FIELD element” if it cannot be reproduced during a Field Acceptance Check."],
        ["note", "If something on the field acts strangely in your match, that alone will not get you a replay. Field staff check it against the Field Acceptance Checklist. If they cannot make it happen again, it does not count as an ARENA FAULT, so there is no replay. Replays are still only for real ARENA FAULTS, or for matches stopped to prevent damage or injury."],
        ["ul", [
          "If something looks wrong, go to the Question Box straight after the match (Section 13.3). It is the marked place near the field where teams ask about a match. Send up to two people with a DRIVE TEAM badge, and describe exactly what happened and when.",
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
      published: "2026-12-13", modified: "2027-01-01",
      category: "Team Updates", tags: ["BIOBUZZ", "Team Updates", "Rule changes", "G401", "G407", "G411", "G412", "G420", "G426", "R612"],
      summary: "V1 to TU16, one step at a time, with the official dates. Find the version you last read and start from there.",
      sourceDoc: "biobuzz-cm-tu16", compareWith: "", docs: ["biobuzz-tu00", "biobuzz-tu01", "biobuzz-tu02", "biobuzz-tu03", "biobuzz-tu04", "biobuzz-tu05", "biobuzz-tu06", "biobuzz-tu07", "biobuzz-tu08", "biobuzz-tu09", "biobuzz-tu10", "biobuzz-tu11", "biobuzz-tu12", "biobuzz-tu13", "biobuzz-cm-tu14", "biobuzz-cm-tu15"],
      manualVersion: "TU16", teamUpdate: "00 to 16",
      sources: [["Game and Season Materials (official manual page)", "https://ftc-resources.firstinspires.org/ftc/game/manual"], ["FTC Team Updates, all in one PDF", "https://ftc-resources.firstinspires.org/ftc/game/tu-combined"], ["FIRST Tech Challenge Q&A", "https://ftc-qa.firstinspires.org/"]],
      related: ["a022", "a011", "a010", "a005", "a008", "a009", "a007"],
      body: [
        ["p", "FIRST posts a Team Update almost every week, and each one changes the version before it. All rule changes below are already inside the TU16 manual. The dates are the ones printed on each update."],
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
          "R612: slip rings and sliding contacts on critical power paths must be unmodified COTS parts. COTS means a standard part that any team can buy from a shop (Commercial-Off-The-Shelf).",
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
        ["h", "TU14 against TU13 · 17 December 2026"],
        ["ul", [
          "10.5.4: PARK only counts in your own ALLIANCE’S LOADING ZONE.",
          "T201: strange FIELD behaviour is not a “broken FIELD element” if FIELD STAFF cannot make it happen again in a Field Acceptance Check.",
          "R603: a spelling fix. The rule is the same."
        ]],
        ["link", ["Read TU14 against TU13", "#post-biobuzz-manual-tu14-changes"]],
        ["h", "TU15 against TU14 · 24 December 2026"],
        ["ul", [
          "T404: a new note says what volunteers should keep equal first when an event is short of field parts.",
          "Team Update 15 also says some official FIELDS now come with substitute parts. FLOWER pipes may be yellow instead of green."
        ]],
        ["link", ["Read TU15 against TU14", "#post-biobuzz-manual-tu15-changes"]],
        ["h", "TU16 against TU15 · 31 December 2026"],
        ["ul", ["No updates."]],
        ["link", ["Read TU16 against TU15", "#post-biobuzz-manual-tu16-no-changes"]],
        ["note", "Five steps are checked PDF against PDF: TU12 with V1, TU13 with TU12, TU14 with TU13, TU15 with TU14, and TU16 with TU15. We do not have the manuals for the weeks between V1 and TU12, so for those steps we used the changes marked in each Team Update. The TU12 manual also fixes a wrong label in Figure 10-2 (a blue CELL was labelled red) that no Team Update mentions. The bullets are our short summaries. The official manual always wins."]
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
      published: "2026-12-10", modified: "2026-12-31",
      category: "Game Manual Updates", tags: ["BIOBUZZ", "Competition Manual", "TU12", "Rule changes", "G411", "G407", "R612"],
      summary: "We compared the V1 and TU12 Competition Manuals line by line. Hoarding is now defined as 8 elements, sorting intakes get a warning, Regional Championship RP thresholds are set, and slip rings on power paths must be COTS (standard parts any team can buy).",
      sourceDoc: "biobuzz-cm-tu12", compareWith: "biobuzz-cm-v1", manualVersion: "TU12", teamUpdate: "12",
      sources: [["Game and Season Materials (official manual page)", "https://ftc-resources.firstinspires.org/ftc/game/manual"], ["FIRST Tech Challenge Q&A", "https://ftc-qa.firstinspires.org/"]],
      related: ["a005", "a006", "a009", "a002", "a003", "a004"],
      body: [
        ["p", "FIRST has published the BIOBUZZ Competition Manual labelled “Version: TU12”. This is the first manual we are tracking on this blog, so we compared it against the V1 manual from September, rule by rule, to find what actually changed for teams."],
        ["note", "How we compared: we extracted the text of both PDFs and compared every rule (171 in each version) and every paragraph. Page-number, layout and formatting differences were ignored. The TU12 PDF has no yellow highlights or strikethroughs, so changes made in earlier Team Updates are not marked in the document itself. The rule text below is summarised; the official PDF is the final authority."],
        ["note", "Update, 13 December 2026: we added three smaller changes we had missed (G401, G419 and Section 10.8.4) and one corrected HIVE height in Figure 9-10. They are at the end of the list."],
        ["note", "Correction, 31 December 2026: this article used to say 175 rules. V1, TU12 and TU15 all have 171. Our old count also took in four part numbers that look like rule numbers, such as the Logitech C270 webcam. No rule was added or removed, and our Rule Finder has all 171."],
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
