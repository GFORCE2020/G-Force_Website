/* Sources, licences and software records for the How To pages.
   Rules for editing this file:
   - Only write what you have checked. Put the date you checked it.
   - Never invent a licence, an author, a reviewer or a test result. If you do not know, write "unknown"
     and the page will flag it for a person to look at.
   - The guides themselves (content/*.md, the "src:" lines), the pictures (content/pics.js) and
     img/CREDITS.txt are the main records. This file only adds what they cannot hold. */
window.HOWTO_REG = {
  /* Who publishes each website the guides link to. Tier is the TYPE of publisher, not a promise that
     every page is correct:
     1 = primary: FIRST, the maker of the product or library, official documentation
     2 = checked technical material: universities, established reference documentation
     3 = community: other teams, volunteers, forums, community wikis
     4 = unknown author or unclear origin */
  orgs: [
    // [address starts with, organisation, category, tier]
    ["ftc-resources.firstinspires.org", "FIRST", "Official FIRST documentation", 1],
    ["ftc-docs.firstinspires.org", "FIRST", "Official FTC documentation", 1],
    ["ftc-qa.firstinspires.org", "FIRST", "Official FTC documentation", 1],
    ["ftc-events.firstinspires.org", "FIRST", "Official FTC documentation", 1],
    ["my.firstinspires.org", "FIRST", "Official FIRST documentation", 1],
    ["www.firstinspires.org", "FIRST", "Official FIRST documentation", 1],
    ["github.com/FIRST-Tech-Challenge", "FIRST", "GitHub repositories", 1],
    ["javadoc.io/doc/org.firstinspires.ftc", "FIRST (published API docs)", "API references", 1],
    ["docs.revrobotics.com", "REV Robotics", "Manufacturer manuals", 1],
    ["www.revrobotics.com", "REV Robotics", "Official product pages", 1],
    ["www.gobilda.com", "goBILDA", "Official product pages", 1],
    ["www.studica.com", "Studica", "Official product pages", 1],
    ["docs.axon-robotics.com", "Axon Robotics", "Official product docs", 1],
    ["docs.limelightvision.io", "Limelight", "Manufacturer manuals", 1],
    ["limelightvision.io", "Limelight", "Official product pages", 1],
    ["rr.brott.dev", "Road Runner (Ryan Brott)", "Software documentation", 1],
    ["github.com/acmerobotics", "ACME Robotics (Road Runner, FTC Dashboard)", "GitHub repositories", 1],
    ["acmerobotics.github.io", "ACME Robotics", "Software documentation", 1],
    ["pedropathing.com", "Pedro Pathing", "Software documentation", 1],
    ["visualizer.pedropathing.com", "Pedro Pathing", "Software documentation", 1],
    ["github.com/Pedro-Pathing", "Pedro Pathing", "GitHub repositories", 1],
    ["docs.oracle.com", "Oracle (Java)", "Software documentation", 1],
    ["developer.android.com", "Google (Android)", "Software documentation", 1],
    ["docs.opencv.org", "OpenCV", "Software documentation", 1],
    ["april.eecs.umich.edu", "APRIL Robotics Lab, University of Michigan", "Research publications", 2],
    ["www.onshape.com", "Onshape (PTC)", "CAD and manufacturing references", 1],
    ["cad.onshape.com", "Onshape (PTC)", "CAD and manufacturing references", 1],
    ["learn.onshape.com", "Onshape (PTC)", "CAD and manufacturing references", 1],
    ["learn.sparkfun.com", "SparkFun", "Educational tutorials", 1],
    ["learn.adafruit.com", "Adafruit", "Educational tutorials", 1],
    ["www.adafruit.com", "Adafruit", "Official product pages", 1],
    ["www.osha.gov", "OSHA (US workplace safety agency)", "Safety references", 1],
    ["www.nhs.uk", "NHS (UK health service)", "Safety references", 1],
    ["www.uaf.edu", "University of Alaska Fairbanks", "Safety references", 2],
    ["www.colorado.edu", "University of Colorado Boulder", "Safety references", 2],
    ["datasheets.tdx.henkel.com", "Henkel (Loctite)", "Manufacturer manuals", 1],
    ["www.trfastenings.com", "TR Fastenings", "CAD and manufacturing references", 2],
    ["www.thefabricator.com", "The Fabricator (trade magazine)", "CAD and manufacturing references", 2],
    ["www.albanycountyfasteners.com", "Albany County Fasteners", "CAD and manufacturing references", 2],
    ["markforged.com", "Markforged", "CAD and manufacturing references", 1],
    ["help.prusa3d.com", "Prusa Research", "CAD and manufacturing references", 1],
    ["gm0.org", "Game Manual 0 (FTC community)", "Educational tutorials", 3],
    ["github.com/gamemanual0", "Game Manual 0 (FTC community)", "GitHub repositories", 3],
    ["learnroadrunner.com", "Learn Road Runner (community)", "Educational tutorials", 3],
    ["ftcscout.org", "FTC Scout (volunteers)", "Community discussions", 3],
    ["github.com/ftc-scout", "FTC Scout (volunteers)", "GitHub repositories", 3],
    ["github.com/rh-robotics", "RH Robotics (FTC team)", "GitHub repositories", 3],
    ["github.com/alan412", "Alan Smith (FTC volunteer)", "Educational tutorials", 3],
    ["www.ctrlaltftc.com", "Ctrl Alt FTC (community)", "Educational tutorials", 3]
  ],

  /* Where each picture group comes from. Keys match the second field in content/pics.js.
     Checked against the files listed in img/CREDITS.txt and each project's licence file on 15 Dec 2026. */
  picSources: {
    own: { name: "G-Force #19013", url: "", licence: "All rights reserved by G-Force (no public licence chosen)", licenceUrl: "", attribution: "G-Force #19013", changes: "Our own photos and screenshots", status: "Original" },
    gm0: { name: "Game Manual 0", url: "https://gm0.org", repo: "https://github.com/gamemanual0/gm0", licence: "CC BY-NC 2.0", licenceUrl: "https://creativecommons.org/licenses/by-nc/2.0/", attribution: "Team name and season as given by Game Manual 0, with a link to the source", changes: "Resized and saved again as JPG, otherwise unchanged", status: "Verified with restrictions", restriction: "Non-commercial use only. Credit required." },
    pv: { name: "Pedro Pathing Visualizer", url: "https://visualizer.pedropathing.com/", repo: "https://github.com/Pedro-Pathing/Visualizer", licence: "Apache-2.0", licenceUrl: "https://www.apache.org/licenses/LICENSE-2.0", attribution: "Field from the Pedro Pathing Visualizer; notice kept in img/CREDITS.txt", changes: "Cropped, resized, path and robot outlines drawn on top by G-Force", status: "Verified with attribution" },
    dash: { name: "FTC Dashboard", url: "https://github.com/acmerobotics/ftc-dashboard", repo: "https://github.com/acmerobotics/ftc-dashboard", licence: "MIT", licenceUrl: "https://github.com/acmerobotics/ftc-dashboard/blob/master/LICENSE", attribution: "Copyright (c) 2018-2022 ACME Robotics; MIT notice kept in img/CREDITS.txt", changes: "Resized", status: "Verified with attribution" },
    ftc: { name: "FIRST Tech Challenge documentation", url: "https://ftc-docs.firstinspires.org/", repo: "https://github.com/FIRST-Tech-Challenge/ftcdocs", licence: "BSD-3-Clause", licenceUrl: "https://github.com/FIRST-Tech-Challenge/ftcdocs/blob/main/LICENSE", attribution: "Copyright (c) 2022, FIRST Tech Challenge; BSD notice kept in img/CREDITS.txt", changes: "Resized, some cropped", status: "Verified with attribution" }
  },

  /* Software. "used" says where: site = runs on this website, code = needed by our code examples,
     laptop = a tool you run on your computer. Licences read from GitHub on 15 Dec 2026. */
  software: [
    { name: "FTC SDK (FtcRobotController)", org: "FIRST", version: "12.0 (our examples compile against it)", repo: "https://github.com/FIRST-Tech-Challenge/FtcRobotController", licence: "BSD-3-Clause-Clear", used: "code", purpose: "Every Java example" },
    { name: "Road Runner core and actions", org: "ACME Robotics", version: "1.0.1 (ftc 0.1.25)", repo: "https://github.com/acmerobotics/road-runner", licence: "MIT", used: "code", purpose: "Road Runner guides" },
    { name: "Road Runner quickstart", org: "ACME Robotics", version: "as linked in the guide", repo: "https://github.com/acmerobotics/road-runner-quickstart", licence: "BSD-3-Clause-Clear", used: "code", purpose: "Starting project for Road Runner" },
    { name: "FTC Dashboard", org: "ACME Robotics", version: "0.5.1", repo: "https://github.com/acmerobotics/ftc-dashboard", licence: "MIT (own part; the file also contains the FTC SDK BSD licence)", used: "code", purpose: "Graphs and tuning" },
    { name: "Pedro Pathing", org: "Pedro Pathing", version: "revhub 3.0.2, tuning 1.0.3", repo: "https://github.com/Pedro-Pathing/PedroPathing", licence: "BSD-3-Clause", used: "code", purpose: "Pedro Pathing guides" },
    { name: "Ivy (Pedro commands)", org: "Pedro Pathing", version: "1.1.1", repo: "", licence: "unknown", used: "code", purpose: "Commands in the Pedro guides", flag: "We have not checked its licence yet. Check before copying its code." },
    { name: "Pedro Pathing quickstart", org: "Pedro Pathing", version: "as linked in the guide", repo: "https://github.com/Pedro-Pathing/Quickstart", licence: "BSD-3-Clause-Clear", used: "code", purpose: "Starting project for Pedro" },
    { name: "MeepMeep (Road Runner 1.0)", org: "ACME Robotics", version: "as linked in the guide", repo: "https://github.com/acmerobotics/MeepMeep", licence: "unknown", used: "laptop", purpose: "Preview paths", flag: "GitHub finds no licence file. We only link to it and do not copy its code." },
    { name: "MeepMeep (RH Robotics)", org: "RH Robotics", version: "0.1.7 jar used by our compile check", repo: "https://github.com/rh-robotics/MeepMeep", licence: "unknown", used: "laptop", purpose: "Preview 0.5-style paths", flag: "GitHub finds no licence file. We only link to it and do not copy its code." },
    { name: "three.js", org: "three.js authors", version: "0.170.0 from cdn.jsdelivr.net", repo: "https://github.com/mrdoob/three.js", licence: "MIT", used: "site", purpose: "3D view in the simulator season pages (not the How To pages)" },
    { name: "Anton font", org: "The Anton Project Authors", version: "Google Fonts", repo: "https://github.com/google/fonts/tree/main/ofl/anton", licence: "OFL-1.1", used: "site", purpose: "Headings" },
    { name: "Space Grotesk font", org: "The Space Grotesk Project Authors", version: "Google Fonts", repo: "https://github.com/google/fonts/tree/main/ofl/spacegrotesk", licence: "OFL-1.1", used: "site", purpose: "Body text" },
    { name: "Orbitron font", org: "The Orbitron Project Authors", version: "Google Fonts", repo: "https://github.com/google/fonts/tree/main/ofl/orbitron", licence: "OFL-1.1", used: "site", purpose: "Some headings on the main site" }
  ],

  /* What changed, and why. Add a line for every real change. Reviewer stays empty until a team member
     has really reviewed it. */
  revisions: [
    ["2027-01-01", "Scouting guide: Quick match scouting", "The guide now explains Quick and All questions, and the HIVE TIPS counters in AUTO and TeleOp, with a new picture", "Counted in the Scouting app itself: 10 and 7 in Quick, 41 in All questions"],
    ["2027-01-01", "Every guide has its own address", "Each guide is now also a plain page in howto/guide, with its full text, and there is a list of all guides. Old links still work", "Each page is compared with its guide, and every link between the pages is checked"],
    ["2027-01-01", "Wire sizes, robot signs and one safety page", "The wire sizes and colours, the charge rate from REV and the sizes of the robot signs are now in the guides. New: Safety, start here. The Mecanum TeleOp ignores tiny stick values. Links to our other tools at the bottom of each page", "Checked against manual TU16 (E101, E511, R104, R401 to R403, R609, R610) and the REV battery page. The Java was compiled, not run on a robot"],
    ["2027-01-01", "How To checked against manual TU16", "Team Update 16 (31 December 2026) has no changes, so guides that name TU15 are still right", "Compared TU16 with TU15 word by word"],
    ["2026-12-31", "Reach Award corrected", "The guides now name the four groups in manual TU15, table 6-5: new teams, coaches, mentors or volunteers who were not in FIRST before", "Checked against manual TU15"],
    ["2026-12-31", "New pictures of our tools, and different pictures on the cards", "The guides about our Scorer, Scouting app, Simulator and Rule finder were checked against the live tools and corrected. The Simulator needs a computer and does not run on a phone. Cards show a drawing or picture that fits the guide. Two competition drawings had labels on top of each other", "Written with an AI assistant for G-Force from the live tools"],
    ["2026-12-31", "Awards, running a team and event day: 20 more guides", "The awards and how to show your work, the portfolio page by page, the FIRST words for outreach, the feedback form, awards for one person, the event day hour by hour, the pit, event rules, and a new category about running a team", "Written with an AI assistant for G-Force from manual TU15 (sections 1, 3, 5, 6 and 13), the FIRST Outreach Terms and Definitions (Sep 2026), the feedback form 26-27.1, the Judge Volunteer Manual 26-27.2, the FIRST Safety Manual and the FIRST pages for teams. Tables with numbers are examples and not from our team"],
    ["2026-12-31", "New categories: Event Day, and Awards and Judging", "The packing list, FTC events in India, a plan for the ten minutes with the judges and our own practice questions", "Written with an AI assistant for G-Force from manual TU15 (sections 3, 5, 6 and 12), the FIRST Inspection Checklist 26-27.3, the Judging Question Bank and feedback form 26-27.1, the Judge Volunteer Manual 26-27.2, FTC Events and the page of the partner in India. The practice questions are our own and not official"],
    ["2026-12-31", "Coding, autonomous and driving: 24 new guides", "Clean team code, timers, loop time, a motor check, drive to a point without a library, heading hold, one button macros, and a new category for the drive team. Corrected: blue spots in the Pedro and Road Runner examples are now turned by 180 degrees, as the BIOBUZZ field is, and not mirrored", "Written with an AI assistant for G-Force from the FTC SDK 12.0 samples, Game Manual 0, the Pedro Pathing source and manual TU15 (sections 9 to 11). The Java files were compiled against FTC SDK 12.0. Nothing was run on a real robot"],
    ["2026-12-31", "Clearer words in 7 guides and 3 coding lessons", "PID formula and reset, DcMotor is an interface, units for the Pedro pod offsets, port names in plain words, Camera Stream and LiveView. Pictures no longer make the page jump", "Written with an AI assistant for G-Force. Checked against the FTC, REV and Pedro Pathing docs, the Pedro Pathing source and FTC SDK 12.0. Java compiled, not run on a robot"],
    ["2026-12-31", "New category: Build Projects, 9 guides", "A simple robot in one week, intake, lift, claw, arm, shooter, turret, indexer and a practice field at low cost", "Written with an AI assistant for G-Force. Field sizes come from manual TU15 section 9, the assembly and setup guides V1.0 and the Field Acceptance Checklist 26-27.3. The projects are example designs, not our robot. The Java files were compiled against FTC SDK 12.0.0 and not run on a robot", ""],
    ["2026-12-31", "Robot Hardware: 5 new sensor guides", "Choosing a sensor, homing, wall alignment, sorting by colour and counting balls. Also added: the REV Color Sensor V3 and 2m Distance Sensor share one I2C address", "Written with an AI assistant for G-Force from the makers' own pages (REV, goBILDA, Adafruit) and manual TU15 (G407, G408, R105). The Java files were compiled against FTC SDK 12.0.0 and not run on a robot. Hue, power and distance numbers in the code are examples", ""],
    ["2026-12-31", "Motors and Servos: 10 new guides", "Motor curves, choosing a motor, current sensing, care, testing old motors, choosing servos, range, power, linkages and position feedback", "Written with an AI assistant for G-Force from manual TU15 (R501 to R505), the makers' own pages (goBILDA, REV, Axon), Game Manual 0 and the SDK docs. The Java files were compiled against FTC SDK 12.0.0. None of them was run on a robot, and no motor or servo was measured by us", ""],
    ["2026-12-30", "New category: Hands-on Electronics (8 guides)", "Crimping, soldering, the multimeter, finding a broken wire, a wiring plan, static, battery tests with a log, and I2C problems. With our own drawings", "Written with an AI assistant for G-Force from the FIRST Safety Manual, FTC Docs, REV docs, SparkFun, Adafruit, Game Manual 0 and manual TU15. The numbers in the battery log and the sag drawing are made up as examples. The two code examples were not run on a real robot", ""],
    ["2026-12-30", "New category: Making Parts (7 guides)", "Workshop safety, laser and CNC, bending, drilling and tapping, screws and rivets, inserts in prints, stronger prints and TPU. With our own drawings", "Written with an AI assistant for G-Force from the FIRST Safety Manual, OSHA, REV, FTC Docs, Game Manual 0, maker data sheets and manual TU15. Common workshop steps, such as turning a tap back to break the chip, are general practice and have no single source. We did not make the example parts", ""],
    ["2026-12-30", "8 new CAD guides", "Onshape from zero, assemblies, kit parts, plates, gears and belts, a full drivetrain, checking for hits and size, and CAD as a team. With our own drawings", "Written with an AI assistant for G-Force from Onshape help, REV docs, Game Manual 0 and manual TU15. The example sizes are examples, no part was made from them", ""],
    ["2026-12-25", "Rookie coding course added", "34 short lessons with a code box and a simulated robot, from the first variable to the first autonomous. Also new: the FLOWER pipe colours from Team Update 15 in the rule update tracker", "Every lesson answer passes its own check, and every start code fails it, in our browser simulator. Not run on a real robot", ""],
    ["2026-12-25", "How To checked against manual TU15", "PARK counts only in your own LOADING ZONE (changed in TU14); TU15 only adds a note for volunteers under T404. The rule update tracker now includes TU14 and TU15", "Compared TU14 with TU15 word by word and picture by picture, with an AI assistant, for G-Force", ""],
    ["2026-12-15", "New category: Competitions and FTC Websites (10 guides)", "FTC Scout, FTC Events, advancement, ranking, playoffs, leagues, awards, registration", "Written with an AI assistant for G-Force from manual TU13 and the live websites", ""],
    ["2026-12-15", "14 new course lessons", "Lessons the courses pointed to but that did not exist yet", "Written with an AI assistant for G-Force", ""],
    ["2026-12-15", "Rule finder in the blog", "All 171 TU13 rules, explained in our words", "Written with an AI assistant for G-Force from manual TU13", ""],
    ["2026-12-15", "Sources, credits and checks page", "This page", "Built with an AI assistant for G-Force", ""]
  ]
};
