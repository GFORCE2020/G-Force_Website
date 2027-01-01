=== what-is-ftc
title: What is FIRST Tech Challenge?
level: Beginner
sum: FIRST, FTC, the season and the words everyone uses on day one
tags: first, ftc, season, beginner
find: what is ftc; what is first robotics; how does an ftc season work; how do I start an ftc team
related: match-structure, biobuzz-game, team-roles, robot-parts, new-team
src: FIRST Tech Challenge | https://www.firstinspires.org/robotics/ftc
src: FTC game manuals | https://ftc-docs.firstinspires.org/en/latest/manuals/game_manuals/game_manuals.html
---
**FIRST** is a non-profit that runs robotics programs for young people. **FIRST Tech Challenge**, or FTC, is its program for teams of students who design, build and program a robot and then play a new game every season.

You do not need to know robotics to join. Most people learn it here.

## How a season goes

```flow
Kickoff: the new game is shown -> Design and build: weeks of trying ideas -> Events: matches and judging -> Championship: for teams that advance -> Off season: learn and teach
```

1. **Kickoff.** Everyone sees the game at the same time. Read the manual before you draw a robot.
2. **Build.** Pick a plan, make a rough version fast, then improve it.
3. **Events.** You play matches with and against other teams, and judges interview you.
4. **Advance.** Teams earn points for winning, for awards and for alliance selection. The manual's section 4 explains how teams move up in your region.

## More than a robot

Two things are scored at an event: how the robot plays, and what your team did. Judges look at your engineering, your learning and your work with other people. A simple robot with a strong team story can win awards.

FIRST uses the words **Gracious Professionalism** for this. Compete hard, and help the team next to you. You will lend a battery one day and borrow one the next.

## Read the manual the smart way

The manual changes during the season through **Team Updates**. Always check the version number on the cover.

1. Read the game section once, as a whole team.
2. Read the robot rules (section 12) before buying parts.
3. Search the manual for a word, such as "expand", when you argue about a rule.
4. Ask in the official Q&A if it is still not clear.

> Our season pages use **BIOBUZZ, 2026 to 2027, manual version TU15**. If a newer version is out, the manual wins.

## First week checklist

- [ ] Everyone has read the game section
- [ ] One person is in charge of the manual and its updates
- [ ] You know the date of your first event
- [ ] Jobs are shared out. See [team roles](#a/team-roles)
- [ ] The Control Hub and Driver Hub are updated and renamed

=== biobuzz-game
title: BIOBUZZ: the game and the points
level: Beginner
ver: BIOBUZZ 2026-27, TU15
sum: POLLEN, NECTAR, HIVES and FLOWERS, and what each one is worth
tags: biobuzz, scoring, pollen, nectar, hive, flower, garden, points
find: how many points is a hive tip; how do you score in biobuzz; what is pollen; what is nectar; ranking points in biobuzz; how big is a pollen ball
related: match-structure, strategy-plan, gforce-scorer, pollen-overview, human-player
src: BIOBUZZ Competition Manual, sections 9 and 10 | https://ftc-docs.firstinspires.org/en/latest/manuals/game_manuals/game_manuals.html
---
Two alliances of two robots play on a 12 by 12 foot field. Robots collect balls and use them in three places: the HIVE, the FLOWERS and the GARDEN.

## The pieces

| Piece | Colour | Size | How many |
|---|---|---|---|
| POLLEN | Yellow | about 2.8 in (7.1 cm) | 40 |
| NECTAR | Red or blue, one per alliance | about 3.6 in (9.1 cm) | 8 red and 8 blue |

They are hollow plastic balls. The manual says they are not perfect spheres and sizes vary, so leave room in your intake.

## The points

| Action | AUTO | TELEOP |
|---|---|---|
| LEAVE the wall | 3 | - |
| PARK in your **own** LOADING ZONE | 5 | 5 |
| HIVE TIP | 20 | 20 |
| Each ball left in an upward CELL at the end | - | 2 |
| Bottom NECTAR bonus in a FLOWER | - | 5 |
| Each ball in a FLOWER you own | - | 2 |
| Each ball in your GARDEN | - | 1 |

**HIVE TIP:** launch balls into the CELL that points up until the HIVE swings over to the other side. This is the biggest score in the game.

**FLOWER:** put balls in at the top. The alliance with the **highest** NECTAR of its colour owns the FLOWER and gets 2 points for every ball between the middle ring and the top ring. Balls lower down do not count.

**PARK:** at the end of AUTO and again at the end of TELEOP, be at least partly inside your **own** alliance's LOADING ZONE. The other alliance's zone gives you nothing (section 10.5.4).

**GARDEN:** balls on the floor in your own GARDEN. It is simple, so it is a good job for a first robot.

## Ranking points

| What | Ranking points |
|---|---|
| Win | 3 |
| Tie | 1 |
| SWARM: 16 or more points from LEAVE and PARK together | 1 |
| POLLINATOR 1: 4 or more HIVE TIPS | 1 |
| POLLINATOR 2: 7 or more HIVE TIPS | 1 |

These limits are for normal events and regional championships. The FIRST Championship numbers were not published in TU15.

## Rules robots break most

- **G407:** never control more than **4** balls at once.
- **G408:** never control the other alliance's NECTAR.
- **G410:** no NECTAR into a FLOWER until the last **60 seconds**.
- **G417:** do not push or hold the HIVE. Launching into the upward CELL is the only legal way to tip it.

> Count a full practice match with our [Scorer](#a/gforce-scorer). You will learn the points in one evening.

=== match-structure
title: How a match works
level: Beginner
ver: BIOBUZZ 2026-27, TU15
sum: AUTO, the 8 second gap, TELEOP, and what your drive team does in each
tags: match, auto, teleop, endgame, drive team, timer
find: how long is an ftc match; what is autonomous period; what is the 8 second transition; who is allowed on the drive team
related: biobuzz-game, team-roles, auto-first, gforce-scorer, match-routine, human-player
src: BIOBUZZ Competition Manual, section 10 | https://ftc-docs.firstinspires.org/en/latest/manuals/game_manuals/game_manuals.html
---
{{fig:match}}

## Before the match

1. Put the robot in its start place, inside the 18 inch cube.
2. Load your 4 POLLEN.
3. Pick the right AUTO program on the Driver Hub and press INIT.
4. Put the gamepads down and step back.

## AUTO: 30 seconds

The robot runs alone. Nobody touches a gamepad or the robot (G401). In a full match the clock shows 2:30 and counts down to 2:00.

## The gap: 8 seconds

Robots must stay still (G403). Drivers pick up the gamepads, choose TeleOp and press INIT.

> Set a preselected TeleOp in your autonomous: `@Autonomous(name = "Red left", preselectTeleOp = "Main TeleOp")`. The Driver Hub then picks TeleOp for you.

## TELEOP: 2 minutes

Drivers control the robot. The last minute is special in BIOBUZZ, because NECTAR may go into FLOWERS from 1:00 on. Plan it before the match, not during it.

## Stop

At 0:00 everything powered must stop (G404). A mechanism that falls or coasts is different from one your code still drives, so end your program cleanly.

## The drive team

Up to 4 people, all from your team:

| Role | How many | What they do |
|---|---|---|
| Drive coach | 1 | Watches the whole field and the clock. May be an adult. May not touch the controls |
| Drivers | up to 3, students | Control the robot |
| Human player | part of the 3 | Enters NECTAR in the LOADING ZONE when the rules allow it |

Table 10-1 in the manual has the exact rules and badges.

## Practice it

- [ ] Run INIT to AUTO to TeleOp ten times, with a real 8 second gap
- [ ] Practise with the match sounds from our [Scorer](#a/gforce-scorer)
- [ ] Practise what you do if AUTO fails
- [ ] Agree on short words: "stop", "park", "flower left"

=== team-roles
title: Team roles and who does what
level: Beginner
sum: Share the work so that nothing important belongs to only one person
tags: team, roles, planning, organisation
find: what roles are in an ftc team; how to organise an ftc team; what does the drive coach do; what does the coding lead do
related: what-is-ftc, judging-portfolio, event-day, drive-jobs, new-team, team-meetings, handover
---
Small teams share roles. Big teams split them. Both work if each job has a name next to it.

| Department | Main work | Finished when |
|---|---|---|
| CAD | Design the robot before cutting parts | The drawing matches the robot |
| Mechanical | Build, repair, keep spares | Nothing falls off in ten practice matches |
| Electronics | Wiring, ports, batteries | Every wire has a label |
| Coding | Autonomous, TeleOp, sensors | Code is saved in one shared place |
| Scouting | Data on other teams | The captain trusts the list |
| Documentation | Portfolio and engineering notes | Written each week, not the night before |
| Outreach and media | Teaching, events, videos, sponsors | People outside the team know you |

## Three habits that help

1. **Two people per job.** If one is ill on event day, nothing stops.
2. **A ten minute meeting** at the start of each session. What did we finish? What is stuck? Who helps?
3. **Write it down the same day.** One photo and three lines are enough.

## Pick drivers with a test

Give everyone the same short course and time it, three runs each. Add one run where you say something wrong on purpose. You want someone fast who also stays calm. Then give the chosen drivers as many practice hours as you can. It is the cheapest upgrade a robot can get.

## Common mistakes

- One person holds all the code on one laptop. Use Git, or at least copy it to a second place.
- The mechanical team finishes the robot the day before the event, so coding gets one evening. Agree on a date when the robot goes to coding.

=== inspection
title: Pass robot inspection first time
level: Beginner
ver: BIOBUZZ 2026-27, TU16
sum: Check the same things the inspectors check, at home, with no surprises
tags: inspection, rules, size, safety, checklist
find: how to pass robot inspection; what size can an ftc robot be; what do inspectors check; how big must the robot signs be; is there a weight limit in ftc; expansion limit; do I need a team number sign
related: safety-first, robot-parts, power-wiring, driver-hub, event-day, packing-list
src: FTC self inspection guide | https://ftc-docs.firstinspires.org/en/latest/hardware_and_software_configuration/self_inspect/self-inspect.html
src: BIOBUZZ Competition Manual TU16, sections 3 and 12 | https://ftc-docs.firstinspires.org/en/latest/manuals/game_manuals/game_manuals.html
---
You cannot play official matches until your robot passes. Inspectors want you to pass. Bring students who know the robot, the robot itself, the Driver Hub, the gamepads and every mechanism you may swap in.

!> Change something after you pass? Most changes need a new check (section 3.3.2). Ask before your next match.

## Size and build

- [ ] Fits in an 18 x 18 x 18 inch box at the start, switched off and standing still (R102)
- [ ] When open, stays inside 18 x 24 inches, and 29 inches tall (R105)
- [ ] Something **physical** stops it from opening further. Software limits alone are not allowed (R105)
- [ ] No sharp edges
- [ ] Weight: there is **no weight limit** (R104). But a heavy robot is slower, empties the battery faster and is hard to carry
- [ ] Can be taken off the field without power (R203)

## Signs

- [ ] At least two robot signs, on sides that are opposite or next to each other (R401)
- [ ] Each sign is at least **6.5 inches wide and 2.5 inches tall** (16.5 x 6.4 cm), strong, and held by the frame (R401)
- [ ] The background is solid red or solid blue. The colour of the other alliance must not show (R402)
- [ ] Your team number is in solid **white** digits, about **2.25 inches** (5.7 cm) tall, with about **0.25 inch** (0.6 cm) of background around them (R403)
- [ ] The digits stand next to each other, not one above the other. No LED numbers (R403)

> Stand 12 feet (3.65 m) away. Can you read the number on both signs? That is what the rule is for.

## Power and control

- [ ] One legal battery, fixed in place
- [ ] One legal main switch, easy to see
- [ ] 8 motors and 8 servos or fewer (R503)
- [ ] Every motor is on the list in R501
- [ ] Only allowed devices on USB: webcam, Limelight 3A, hub or switch, Expansion Hub (R707)
- [ ] Frame is not part of any circuit (R605)

## Software

- [ ] Control Hub is named `19013-RC` with your own number, and the Driver Hub `19013-DS` (R705)
- [ ] Wi-Fi password is not the default one (R711)
- [ ] Hub, Driver Hub and app versions are up to date
- [ ] FTC Dashboard and similar live viewers are off in matches (R704)

> Use the official Inspection Checklist from the FTC site too. Ours is a short version to help you prepare.

=== safety-first
title: Safety: start here
level: Beginner
ver: BIOBUZZ 2026-27, TU16
sum: The basics for everybody on one page, and the right safety guide for each job
tags: safety, safety glasses, shoes, workshop, battery, electronics, event, drivers
find: ftc safety rules; what safety gear do we need; do we need safety glasses in ftc; robotics team safety checklist; what shoes do I need for ftc; how to lift a robot safely
related: workshop-safety, battery-test, soldering, event-rules, drive-clean, pit-setup
src: BIOBUZZ Competition Manual TU16, E101 | https://ftc-resources.firstinspires.org/ftc/game/manual
src: FIRST Safety Manual | https://info.firstinspires.org/hubfs/web/program/all/safety-manual.pdf
src: FIRST Youth Protection Program | https://www.firstinspires.org/programs/youth-protection-program
---
Read this with the whole team at the first meeting. It takes five minutes. Then open the guide for the job you are going to do.

## The basics: rule E101

At an event, everybody on the team must:

- [ ] Wear **safety glasses** in the marked areas. They need a safety mark, such as ANSI, UL, CE EN166, AS/NZS or CSA. Clear or lightly tinted is best
- [ ] Wear **shoes** that are closed at the toes and the heel
- [ ] Tie back **long hair**, and take off lanyards, rings and anything that hangs loose near a robot or a tool
- [ ] Wear clothes that fit the work
- [ ] **Walk**, never run
- [ ] Follow the health and safety rules of the hall

Bring your own glasses. Keep the same habits at home, because the tools there are just as sharp.

## Which guide do I need?

| You want to... | Read |
|---|---|
| Cut, drill or saw | [Workshop safety](#a/workshop-safety) |
| Solder, or use a heat gun | [Solder and heat shrink, safely](#a/soldering) |
| Charge or store a battery | [Test your batteries](#a/battery-test) |
| Work on wires or the switch | [Battery, power and wiring](#a/power-wiring) |
| Look for a short circuit | [Find a broken wire](#a/broken-wire) |
| Work in the pit | [Set up a pit](#a/pit-setup) |
| Know the rules in the hall | [Rules of the event](#a/event-rules) |
| Drive in a match without fouls and damage | [Drive clean](#a/drive-clean) |
| Test an autonomous program | [Make AUTO reliable](#a/auto-reliable) |

## Around a robot that is switched on

1. Say it out loud: "Robot on!" Wait until everybody is clear.
2. One person is at the Driver Hub with a finger near **STOP**.
3. Hands stay out. Need to touch it? Press STOP, then turn the main switch off.
4. Test wheels with the robot on blocks. Let nobody stand in front of a launcher.

This list is our advice for practice.

## Lift and carry

- Switch it off first.
- Decide who lifts and where you hold it. Hold the frame, never a mechanism or a wire.
- Two people for a heavy robot. Bend your knees and lift together.

## If somebody gets hurt

Stop the work. Tell an adult **at once**, also for a small cut. Everybody should know where the first aid box is and who can help. For an emergency, call the emergency number of your country.

For questions about the safety of young people, use FIRST's own [Youth Protection pages](https://www.firstinspires.org/programs/youth-protection-program).

=== judging-portfolio
title: Judging, awards and the portfolio
level: Beginner
ver: BIOBUZZ 2026-27, TU15
sum: What judges may use, how the interview works, and a portfolio that gets read
tags: awards, judging, portfolio, notebook, inspire, think, control
find: how does ftc judging work; what awards can we win; how many pages is the portfolio; how to write an engineering portfolio; what is the inspire award
related: team-roles, what-is-ftc, event-day, interview-plan, judge-questions, award-choose, portfolio-pages
src: BIOBUZZ Competition Manual, section 6 | https://ftc-docs.firstinspires.org/en/latest/manuals/game_manuals/game_manuals.html
---
Judges pick award winners from **what they see and hear at that event**: your interview, any follow-up talk, and your portfolio. You can win awards even without a working robot.

## The interview

1. At least **10 minutes** in total (A205).
2. The first **5 minutes** are yours, with no interruptions, if you want to present (A207).
3. Then the judges ask questions.

Bring at least two students, your portfolio and the robot if you can. Adults may watch but not help (A204, A208).

## The portfolio rules (A201)

- One cover page with your team number, then **15 pages** at most
- A4 or US Letter size. Under 15 MB if digital
- Only things that happened since **1 January 2026**
- First names and last initials only. No full names
- Judges will not open links or play videos

You may use AI tools to help write it, if you say so in the document.

## The awards

| Award | In one line | Portfolio needed? |
|---|---|---|
| Inspire | Strong in every area | Yes |
| Think | The best engineering story on paper | Yes |
| Control | Sensors and software that solve a game problem | Yes |
| Design | A whole robot that is efficient and well made | No |
| Innovate | One creative and reliable idea | No |
| Connect | Learning from people who work in STEM | No |
| Reach | Bringing new teams, coaches, mentors or volunteers into FIRST | No |
| Sustain | Making sure the team lives on | No |

What each one must have: [which award fits your team](#a/award-choose). A plan for the 15 pages: [page by page](#a/portfolio-pages).

## Write pages that win

For each big choice, show four things:

1. **The problem.** "The lift fell when power was cut."
2. **The options.** Three ideas in a small table.
3. **The numbers.** Test results, not feelings.
4. **What you learned.** Say what failed. Judges like honest teams.

> The engineering notebook is your full diary. The portfolio is the short version. Write the diary every week and the portfolio almost writes itself.

## Practise

Plan [your ten minutes](#a/interview-plan) and use our [practice questions](#a/judge-questions).

Ask a friend who knows nothing about robots to interview you. If they understand your robot, a judge will too.

=== event-day
title: Event day, from packing to the last match
level: Beginner
sum: What to bring, when to do it, and how to stay calm between matches
tags: competition, event, pit, packing, preparation, safety
find: what to bring to an ftc competition; how to prepare for a competition; what to do between matches; pit checklist
related: inspection, scouting-basics, alliance-selection, power-wiring, match-routine, match-review, packing-list, event-india, event-schedule, pit-crew, after-event
src: BIOBUZZ Competition Manual, section 3 | https://ftc-docs.firstinspires.org/en/latest/manuals/game_manuals/game_manuals.html
---
## The order of the day

```flow
Check in: an adult and a student -> Inspection -> Judging -> Qualification matches -> Alliance selection -> Playoffs
```

Check in is no later than 45 minutes before qualification matches start, unless your event says otherwise (I102).

## Pack the night before

This is the short list. The full one, box by box, is in [the event packing list](#a/packing-list).

- [ ] Robot, battery, spare batteries, charger
- [ ] Driver Hub, its charger, gamepads and a spare cable
- [ ] Laptop with the code, and the code saved on a second device
- [ ] Spare motor, servo, wheels, belts, printed parts
- [ ] Tools, zip ties, tape, safety glasses
- [ ] Two printed portfolios
- [ ] Red and blue signs
- [ ] Roster and forms your region asks for
- [ ] Water and food

## Between every match

1. New battery. Write its number on your sheet.
2. Tug the XT30, motor and USB plugs.
3. Look for loose screws on the drivetrain first.
4. Run each mechanism once.
5. Check the next alliance partner. Talk about AUTO paths now. Our [scouting app](#a/gforce-scouting) can show if two autos hit each other.
6. Be in the queue early.

!> Do not upload new code in the last ten minutes before a match. If you must, test it on the practice field first.

## If something breaks

Say the problem out loud in one sentence. Pick one person to fix and one to hand over tools. Everyone else steps back. If you cannot fix it, play defence legally or park. Parking is still 5 points.

## Stay safe

Glasses on in the pit and at the field. Tie back long hair. No running. One person powers the robot on, and says "power on" first.

=== robot-gallery
title: Learn from real robots
level: Beginner
sum: Look at robots from many seasons, and know what to look for
tags: robots, examples, gallery, ideas, design, photos
find: what does an ftc robot look like; examples of ftc robots; good ftc robots; robot ideas; pictures of ftc robots
related: robot-parts, drivetrain-types, intake, cad-start
src: Game Manual 0, robot examples | https://gm0.org/en/latest/docs/robot-design/index.html
---
Before you design, look at what worked for others. Do not copy a whole robot. Find the **idea** behind one part.

{{gallery:robot-9971,robot-8393,robot-731,field-robot,robot-8644,robot-9889}}

## What to look for

| Look at | Ask |
|---|---|
| The sides | How are they stiff and still light? |
| Wires | Can someone fix one in two minutes? |
| The intake | How does it touch the piece first? |
| Weight | Is the heavy stuff low? |
| Covers | What protects the hubs from hits? |

## Same job, different answers

All of these robots lift something. Compare them.

{{gallery:slides-up,double-fourbar,arm-robot,pivot-arm,linkage-slides,turret-slides}}

Slides go straight and far. Arms are simple and quick. Four bars keep the piece level. There is no best one. There is one that fits **your** plan.

## Do this with your team

- [ ] Each person picks one robot and finds one clever idea
- [ ] Say why it is clever in one sentence
- [ ] Draw how it would work on your robot
- [ ] Check it against this year's rules. Old seasons had other rules

> Judges like it when you say where an idea came from and what you changed.

=== read-manual
title: Read the competition manual without getting lost
level: Beginner
ver: BIOBUZZ 2026-27, TU15
sum: What is in each section, how versions work and how to find the rule you need
tags: game manual, competition manual, rules, team update, version, q&a
find: how to read the game manual; where are the rules; what is a team update; which manual version is current; what do capital words in the manual mean
related: biobuzz-game, rule-finder-guide, inspection, match-structure
src: BIOBUZZ Competition Manual TU15 | https://ftc-resources.firstinspires.org/ftc/game/manual
src: FIRST Tech Challenge Q&A | https://ftc-qa.firstinspires.org/
---
The BIOBUZZ Competition Manual is long (175 pages in version TU15). Nobody reads it like a book. Learn where things are, then look things up.

## The parts that matter most

| Section | What is in it | Who needs it |
|---|---|---|
| 3 Eligibility and inspection (I) | Registration, check-in, inspection | Team lead, mentor |
| 4 Advancement | How teams move up | Everyone, once |
| 5 Event rules (E) | Safety and behaviour at events | Everyone |
| 6 Awards (A) | Portfolio, interview, every award | Outreach and portfolio people |
| 9, 10 Arena and game details | The field, the balls and the points | Drivers, strategy |
| 11 Game rules (G) | What robots and drivers may do in a match | Drivers, coach, programmers |
| 12 Robot construction (R) | Size, motors, servos, wiring, electronics | Builders, electrical, inspection |
| 13 Tournament (T) | Ranking, playoffs, replays, question box | Coach, scouts |
| 16 Glossary | Meaning of every CAPITAL word | Everyone |

## Three things to understand

- **CAPITAL words have a fixed meaning.** CONTROL, PIN, LAUNCH and so on are defined in the glossary. Read them there, not from everyday English.
- **The grey boxes explain, the rule decides.** Each rule has a short headline, the rule text, then often an explanation box with examples.
- **The version is printed on every page.** Each page says for example "Version: TU15". Rules change through **Team Updates**. Always check you have the newest one on the [official page](https://ftc-resources.firstinspires.org/ftc/game/manual).

## Find a rule fast

1. Use our [Rule finder](../index.html#rules). Type what happened in your own words.
2. Open the official manual at the page it shows and read the full rule.
3. Still not sure? Search the official [Q&A](https://ftc-qa.firstinspires.org/). If nobody asked yet, a student on your team can ask.

## A good team habit

Each team member reads the sections for their job, then explains three rules to the rest of the team. Repeat when a new Team Update comes out. Our [blog](../index.html#blog) explains what changed in each update.

=== engineering-notebook
title: Keep an engineering notebook that turns into a portfolio
level: Beginner
ver: BIOBUZZ 2026-27, TU15
sum: A simple way to record decisions every week, so the portfolio almost writes itself
tags: engineering notebook, notebook, portfolio, documentation, design process, judging
find: do we need an engineering notebook; what to write in an engineering notebook; how to document our robot; notebook vs portfolio
related: judging-portfolio, team-roles, award-rules, portfolio-pages
src: BIOBUZZ Competition Manual TU15, A201 (portfolio) | https://ftc-resources.firstinspires.org/ftc/game/manual
---
**Important:** the TU15 manual does not ask for an engineering notebook. Judges use your interview and your **portfolio** (A201). The portfolio is short: 1 cover page and at most 15 pages, only about work since 1 January 2026.

So why keep a notebook? Because you cannot write a good 15-page portfolio from memory in the week before an event. The notebook is your **team's own record**. The portfolio is the best of it.

## One entry, every meeting

Keep it short. Five lines are enough:

| Line | Example |
|---|---|
| Date and who was there | 12 Dec, 5 people |
| Goal | Intake picks up 2 balls side by side |
| What we did | Tried 2 roller heights |
| What we found | 45 mm grabbed both, 60 mm missed small balls |
| Next | Print a 45 mm bracket, test 20 times |

## Record decisions, not only work

Judges want to know **why**. When you choose one idea over another, write down:

- the options you had,
- how you tested or compared them (numbers if you can),
- what you chose and why.

## Pictures

Take a photo or a screenshot every time something changes: sketches, CAD, failed parts, test setups. A broken part with a note is great evidence.

## Outreach and team

Also record outreach events, what you taught, how many people came, and what you learned as a team. Several awards look at this.

## Turning it into a portfolio

Once a month, pick the 3 best stories from the notebook and write each as one page: the problem, what you tried, the numbers, the result. Read [Judging, awards and the portfolio](#a/judging-portfolio) for the portfolio rules.
