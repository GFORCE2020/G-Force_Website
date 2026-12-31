=== ftc-scout
title: Use FTC Scout to find any team, event or match
level: Beginner
ver: Website checked 15 Dec 2026
sum: Look up a team, read its numbers the right way and scout an event before you get there
tags: ftc scout, ftcscout, opr, npopr, scouting, statistics, team lookup, records
find: how to use ftc scout; what is opr; what is npopr; how to look up a team; how to see past matches; ftcscout.org; who is the best team; season records
related: ftc-events, scouting-basics, alliance-selection, qual-ranking
src: FTC Scout | https://ftcscout.org/
src: FTC Scout source code (GitHub) | https://github.com/ftc-scout/ftc-scout
src: FIRST Tech Challenge Events API (where FTC Scout gets its data) | https://ftc-events.firstinspires.org/services/API
area: Competitions
---
**FTC Scout** ([ftcscout.org](https://ftcscout.org/)) is a free website made by FTC volunteers, not by FIRST. It takes the official results from FIRST and adds statistics on top. It is the fastest way to learn about a team before you play with or against it.

{{fig:scout-map}}

## Find a team

1. Type the team number or name in the search box at the top. For us that is `19013`.
2. The team page opens, for example [ftcscout.org/teams/19013](https://ftcscout.org/teams/19013).
3. Pick the season in the season list. Each season is named by the year it **starts**: "2026 BioBuzz", "2025 Decode", and so on.

The page then shows **Quick Stats** (the team's best numbers that season, and its rank in the world) and one card for every event, with every match it played.

## Read one event card

Here is what our 2026 India Championship card (DECODE season) said:

| On the card | What it means |
|---|---|
| 2nd place (quals) | Rank after qualification matches |
| W-L-T: 6-0-0 | 6 wins, 0 losses, 0 ties in qualifications |
| 5.00 RP | Ranking score: average ranking points per match |
| npOPR 117.62 | Estimated points this team adds, fouls not counted (see below) |
| npAVG 190.17 | Average alliance score in its matches, fouls not counted |
| Inspire Award Winner | Awards it won there |

A star after a team number (like `3747*`) means that team played that match as a **surrogate**. Its result did not count for that team.

## OPR in plain words

In a match you only see the **alliance** score, not how much each robot did. **OPR** (offensive power rating) solves this with maths. It looks at all matches at the event together and finds the number for each team that best explains all the alliance scores.

- **OPR** counts all points, including foul points from the other alliance.
- **npOPR** means "no penalties": foul points are taken out. Use this one. Fouls are luck, not skill.
- **Auto / Teleop / Endgame OPR** split it up, so you can see where a team is strong.

OPR needs many matches. After 2 or 3 matches it is very noisy. After 6 it is a fair guess. It is still an estimate, so always [watch the robot too](#a/scouting-basics).

## Scout an event before you go

1. Open the event (from a team page, or **Events** in the top menu). The tabs are **Matches**, **Rankings**, **Insights**, **Awards** and **Teams**.
2. In **Teams**, open each team and look at its last season and this season.
3. In **Rankings** you can sort by any column, and **Export CSV** gives you a file for a spreadsheet.
4. During the event, **Matches** shows each score soon after it is official.

## Season records

**Season Records** in the top menu lists the best teams and matches of a season. You can filter by region (for example only India) to see where you stand.

## Do not

- Do not treat OPR as truth. Two teams with similar OPR can be very different partners.
- Do not quote FTC Scout as the official result. Official results are on [FTC Events](#a/ftc-events).

=== ftc-events
title: Use FTC Events, the official results site
level: Beginner
ver: Website checked 15 Dec 2026
sum: Find your event, its schedule, rankings, playoffs, awards and who advances
tags: ftc events, ftc-events, official results, schedule, rankings, advancement, region
find: where are official ftc results; ftc-events.firstinspires.org; how to find my match schedule; how to see who advanced; which region am i in; event code
related: ftc-scout, advancement-path, advancement-points, event-day
src: FTC Events (FIRST) | https://ftc-events.firstinspires.org/
src: BIOBUZZ Competition Manual TU15, section 4 | https://ftc-resources.firstinspires.org/ftc/game/manual
area: Competitions
---
**FTC Events** ([ftc-events.firstinspires.org](https://ftc-events.firstinspires.org/)) is run by FIRST. It is the **official** place for schedules, results, rankings, awards and advancement.

## How the links work

Every page has the season and an **event code** in its address:

`ftc-events.firstinspires.org/` **season** `/` **EVENTCODE**

- The season is the year it **starts**. BIOBUZZ is `2026`. DECODE was `2025`.
- Example: the 2026 India Championship (DECODE) is `/2025/INCMP`.
- A team page is `/season/team/number`, for example `/2025/team/19013`.

## The pages of one event

{{fig:events-map}}

| Page | Use it for |
|---|---|
| Event Information | Date, venue, region and the team list |
| Practice / Qualification Information | The match schedule and scores |
| Qualification Rankings | The official ranking with all tie-breakers |
| Playoff Information | Alliances and the bracket |
| Advancement points | Every team's points (see [advancement points](#a/advancement-points)) |
| Teams advancing | Who goes to the next level |
| Awards | Who won what |

## Your team page

Look up your number and season. It shows your **region**, all your events, your match record and your awards. The manual says to check your **home region** here (TU15, section 4). You can only advance from events in your home region.

## Good habits

- Before the event, open the event page and check that your team is on the list.
- On the day, the schedule may also be on screens and paper at the venue. The venue copy wins if they differ.
- After the event, check your matches. If a score looks wrong, the [question box rules](../index.html#rules?q=question%20box) say how and when to ask. It is too late once the time limit has passed.

=== advancement-path
title: The road from your first event to the FIRST Championship
level: Beginner
ver: BIOBUZZ 2026-27, TU15
sum: Qualifying and League Tournaments, Super Qualifiers, Regional Championships and how teams move up
tags: advancement, qualifier, league tournament, regional championship, sqt, rcmp, worlds, championship, premier event, home region
find: how do we qualify for worlds; how to get to regional championship; what is a qualifying tournament; what is an sqt; how many events can we go to; can we advance from another region
related: advancement-points, league-play, ftc-events, award-rules
src: BIOBUZZ Competition Manual TU15, section 4 Advancement | https://ftc-resources.firstinspires.org/ftc/game/manual
area: Competitions
---
Each event sends its best teams to the next level. This is called **advancement**. Here is the path, from manual TU15 section 4, in our own words.

{{fig:adv-ladder}}

## The levels

1. **Entry-level events:** Qualifying Tournaments (QT) and League Tournaments (LT).
2. **Super Qualifying Tournament (SQT):** an extra level some big regions use. Not everywhere. A team may play in only **one** SQT.
3. **Regional Championship (RCMP):** may also be called a State, Region or Country Championship.
4. **FIRST Championship** and **FIRST Premier Events.**

Some new regions have a **Pilot event** instead, which can send teams straight to the FIRST Championship or a Premier Event.

## Three rules that matter most

- **Home region only.** You can only advance from events in your own home region. You may be invited to play elsewhere, but you cannot advance from there. Check your region on [FTC Events](#a/ftc-events).
- **Your first three count.** You can advance from any of your **first three** entry-level events (by date). You may play more, but those later ones cannot advance you.
- **One League.** A team may be in only one League per season. See [League play](#a/league-play).

## Who decides the numbers

- Your local **Program Delivery Partner** decides how many teams advance from each event, up to the Regional Championship. These numbers must be public by the start of alliance selection at the latest.
- **FIRST** decides how many go from each Regional Championship to the FIRST Championship and Premier Events. Things that count include how many teams registered in the region before the cutoff. For BIOBUZZ the cutoff is **17 November 2026**.

## How the advancing teams are picked

At each event, teams are sorted by [advancement points](#a/advancement-points). The highest teams that have **not already advanced** take the spots.

=== advancement-points
title: Advancement points, explained with numbers
level: Intermediate
ver: BIOBUZZ 2026-27, TU15
sum: Where the points come from, how much each award is worth and the tie-breakers
tags: advancement points, inspire points, qualification points, alliance points, playoff points, tiebreaker
find: how are advancement points calculated; how many points is inspire worth; how many points for winning; advancement tiebreaker; how to advance without winning
related: advancement-path, qual-ranking, award-rules, alliance-selection
src: BIOBUZZ Competition Manual TU15, section 4.1 and Tables 4-1, 4-2 | https://ftc-resources.firstinspires.org/ftc/game/manual
area: Competitions
---
At every event that can advance teams, each team gets **advancement points** in four ways. The table is from manual TU15, Table 4-1, written in our words.

{{fig:adv-points}}

| Where from | Points |
|---|---|
| Qualification rank | 2 to 16, from a bell-curve formula: the top team gets 16 |
| Alliance lead or draft pick | 21 minus the number. Alliance 3 lead gets 18, and so does the team that accepts the 3rd draft pick |
| Playoffs | 40 winner, 20 finalist, 10 third, 5 fourth (every team on that alliance) |
| Inspire Award | 60 for 1st, 30 for 2nd, 15 for 3rd |
| Other judged awards | 12 for 1st, 6 for 2nd, 3 for 3rd |

## What the numbers tell you

- **Inspire is the biggest single item.** 1st place Inspire (60) is worth more than winning the playoffs (40).
- **Every judged award counts.** A 2nd place award (6 points) can beat a team that only ranked a little higher.
- **Being picked counts.** Leads and picks get the same points, because the manual says picked teams are about as strong as leads.
- Awards that are not given to a team, or not judged at the event, give no points.

## The qualification formula

The manual uses an inverse error function so most teams get middle values and few get the very top or bottom. You do not need to calculate it: the event software does. The manual's example for a 28-team event gives 16 to rank 1, 10 to ranks 12 to 14, and 4 to rank 28.

## Ties

If two teams have the same total, they are sorted by (Table 4-2):

1. Judged award points
2. Playoff points
3. Alliance selection points
4. Qualification points
5. Average qualification match points without fouls
6. Average AUTO points
7. Highest single match (no fouls), then second highest
8. Random

## Worked example

A team ranks 5th of 28 (13 points from the formula), accepts the 2nd draft pick (19), loses in the final (20) and wins 2nd place Think Award (6). Total: **58**. We checked our copy of the formula against the manual's Table 4-3, and it gives the same values. On the day, the event software does the maths.

=== qual-ranking
title: How qualification ranking works
level: Beginner
ver: BIOBUZZ 2026-27, TU15
sum: Ranking points, ranking score, tie-breakers, surrogates and disqualifications
tags: ranking, ranking score, ranking points, rp, rs, tiebreaker, surrogate, qualification matches, schedule
find: how are teams ranked in ftc; what is ranking score; what is a surrogate match; how many qualification matches; ftc tie breaker; does a dq hurt my partner
related: advancement-points, alliance-selection, biobuzz-game, ftc-scout
src: BIOBUZZ Competition Manual TU15, section 13.6 | https://ftc-resources.firstinspires.org/ftc/game/manual
area: Competitions
---
## The schedule

- Every team plays **5 or 6** qualification matches. Bigger events like Regional Championships may play more.
- The software picks your partner and opponents. You cannot swap.
- It tries to give you enough rest, avoid the same partners and opponents again, and give you red and blue about equally.
- The schedule is out at least 15 minutes before qualifications start.

## Surrogates

Sometimes the number of teams does not divide evenly into matches of 4. Then some teams play one extra match as a **surrogate**. It is always their **third** match, it is marked with a `*`, and its result does **not** count for them. Yellow and red cards from it **do** carry on.

## Ranking

- After each match, teams get **ranking points (RP)** for winning, tying and the bonus goals (see [the BIOBUZZ points](#a/biobuzz-game)).
- Your **ranking score (RS)** is your **average** RP over your matches (surrogate match not counted).
- A match where you were disqualified counts as 0 for everything.

## Tie-breakers (Table 13-1)

{{fig:rank-sort}}

1. Ranking score
2. Average alliance match points **without fouls**
3. Average number of HIVE TIPS
4. Average AUTO points
5. Random

On FTC Scout the second column is called **TBP**.

## What this means for strategy

- A bonus RP is worth as much as a win. Going for the RP thresholds is often smarter than a few extra points.
- Fouls do not help your tie-breaker, because points from the opponent's fouls are not counted there.
- In qualifications, a disqualified team does not hurt its partner ([T601](../index.html#rule-T601)).

=== playoff-bracket
title: Playoffs: alliances and the double elimination bracket
level: Beginner
ver: BIOBUZZ 2026-27, TU15
sum: How many alliances, how the bracket works and what happens with ties and disqualifications
tags: playoffs, bracket, double elimination, alliances, upper bracket, lower bracket, finals, eliminations
find: how do ftc playoffs work; how many alliances in playoffs; what is double elimination; what happens if playoff match is a tie; can we have a backup robot
related: alliance-selection, qual-ranking, advancement-points
src: BIOBUZZ Competition Manual TU15, section 13.7 | https://ftc-resources.firstinspires.org/ftc/game/manual
area: Competitions
---
After qualifications, the top teams [choose partners](#a/alliance-selection). In BIOBUZZ an alliance is **2 teams** at normal events (3 at the FIRST Championship).

## How many alliances (Table 13-2)

| Teams that played qualifications | Alliances |
|---|---|
| 4 to 10 | 2 |
| 11 to 20 | 4 |
| 21 to 40 | 6 |
| 41 to 64 | 8 |

## Double elimination

{{fig:bracket}}

- Every alliance starts in the **upper bracket**.
- Lose once and you drop to the **lower bracket**.
- Lose twice and you are out.
- With only 2 alliances, they meet straight in the final.
- A **tie** is replayed until there is a winner.

## Things to know

- **No backup robots** in playoffs ([T703](../index.html#rule-T703)). Pick a reliable partner.
- A disqualification in playoffs hits the **whole alliance** (0 points).
- Your team must send 1 or 2 students to alliance selection, or you cannot play playoffs ([T701](../index.html#rule-T701)).
- The Event Director may let you bring up to 3 extra pit crew ([T704](../index.html#rule-T704)).
- Between back-to-back playoff matches you get at least 8 minutes after the results are posted ([T406](../index.html#rule-T406)).

=== league-play
title: League Meets and League Tournaments
level: Beginner
ver: BIOBUZZ 2026-27, TU15
sum: How leagues work, which matches count and how cards reset
tags: league, league meet, league tournament, top 10 matches
find: what is an ftc league; how does league ranking work; how many league meet matches count; can we join two leagues
related: advancement-path, qual-ranking
src: BIOBUZZ Competition Manual TU15, section 14 | https://ftc-resources.firstinspires.org/ftc/game/manual
area: Competitions
---
Not every region has leagues. Where they exist, a **League** is a fixed group of teams that meet several times over weeks or months.

## League Meets

- Each meet has 5 or 6 qualification matches per team.
- **No playoffs and no judging** at meets.
- Every team should get at least **10** league meet matches in total.
- Warnings and cards **clear** at the end of each meet.

## The League Tournament

- Works like a Qualifying Tournament, with judging and advancement.
- The ranking adds your **best 10 league meet matches** to the matches at the tournament. "Best" uses the same order as the [normal ranking](#a/qual-ranking).
- Played fewer than 10 meet matches? The missing ones count as 0. Go to every meet.
- Advancement points use only the tournament itself, except the qualification points, which use that combined ranking.

## Limits

- One League per team per season, and one League Tournament.
- You may join a League outside your region if it is your only League, but you cannot advance to another region's championship unless both regions agreed to move you for the whole season.

=== award-rules
title: Award rules: who can win what
level: Beginner
ver: BIOBUZZ 2026-27, TU15
sum: One judged award per event, Inspire limits, home region and how many awards an event gives
tags: awards, inspire, eligibility, one award, home region, judged awards
find: can we win two awards; can we win inspire twice; can we win inspire outside our region; how many awards at an event; do we need a portfolio
related: judging-portfolio, advancement-points, advancement-path, interview-plan, award-choose, award-people
src: BIOBUZZ Competition Manual TU15, section 6 (A211 to A215) | https://ftc-resources.firstinspires.org/ftc/game/manual
area: Competitions
---
For how judging and the portfolio work, read [Judging, awards and the portfolio](#a/judging-portfolio). This page is only about **who can win**.

## The rules

- **One judged award per event.** A team can win or be runner-up for only one team judged award at an event ([A215](../index.html#rule-A215)). Alliance awards (winner, finalist) and individual awards do not count against this.
- **Inspire only in your home region.** At Qualifying and League Tournaments you can only be considered for Inspire in your own region ([A213](../index.html#rule-A213)). At the FIRST Championship and Premier Events, everyone can.
- **1st place Inspire once.** You can win 1st place Inspire at only one Qualifying or League Tournament per season. You can still win 2nd or 3rd there later, and you can win it again at your SQT and Regional Championship ([A214](../index.html#rule-A214)).
- **You must do the interview.** Every team judged award needs the initial interview. Some also need the portfolio.
- **Everyone gets feedback** from their initial interview ([A212](../index.html#rule-A212)).

## How many awards an event gives

Bigger events give more places (TU15, Table 6-1). For example, Inspire has only a 1st place at events of 4 to 10 teams, and 1st, 2nd and 3rd place at events of 21 teams or more. Check the table for the other awards.

=== registration-checkin
title: Registration, check-in and being competition ready
level: Beginner
ver: BIOBUZZ 2026-27, TU15
sum: What must be done before you can play, and what to bring to check-in
tags: registration, first dashboard, check-in, ypp, roster, eligibility, adults, competition ready
find: how to register an ftc team; what is the first dashboard; when must we check in; do we need an adult at the event; what to bring to check in
related: event-day, inspection, advancement-path, event-india, new-team
src: BIOBUZZ Competition Manual TU15, section 3 (I101 to I103) | https://ftc-resources.firstinspires.org/ftc/game/manual
src: FIRST Dashboard | https://my.firstinspires.org/Dashboard/
area: Competitions
---
To play matches or win awards, your team must be **competition ready** ([I101](../index.html#rule-I101)).

## Outside North America (India and others)

1. Complete the yearly registration on the **FIRST Dashboard**.
2. Do whatever your local **Program Delivery Partner** asks: fees, forms and youth protection.

(In North America there is a longer list: fee, two screened lead coaches and all students on the dashboard.)

Teams that did not pay the yearly fee get no official season record and cannot advance.

## Check-in on the day

- An **adult** checks in, at least **45 minutes** before qualification matches start, unless the event says otherwise ([I102](../index.html#rule-I102)).
- At least one **student** must already be at the venue.
- Your region may ask for: the roster from the dashboard, local forms, a legal robot, and (optional) a printed portfolio.
- Some things, like inspection and judging, may start **before** the check-in deadline. Read the schedule.

## Adults

At least one adult, two is better, must be responsible for the students for the **whole** event ([I103](../index.html#rule-I103)).

=== rule-finder-guide
title: Find any BIOBUZZ rule in seconds
level: Beginner
ver: BIOBUZZ 2026-27, TU15
sum: Our rule finder: type what happened in your own words and get the matching rules explained
tags: rules, rule finder, game manual, rule search, fouls, penalties
find: how to find a rule; is this a foul; which rule says; search the game manual; pollen out of the field rule
related: biobuzz-game, match-structure, inspection
src: BIOBUZZ Competition Manual TU15 | https://ftc-resources.firstinspires.org/ftc/game/manual
src: FIRST Tech Challenge Q&A | https://ftc-qa.firstinspires.org/
area: Competitions
---
The manual has **171 rules**. Our [Rule finder](../index.html#rules) lets you search them the way you talk.

## How to use it

1. Open the [Rule finder](../index.html#rules).
2. Type what happened, for example **pollen out of the field**, **how many balls can I hold** or **robot size**.
3. The best matching rules come first, each with a short explanation and its page in manual TU15.
4. You can also type a rule number like `G417`, or just `G4` to see all G4xx rules.
5. For things that happen often, such as "we are pinned", you first get an answer: what to do now and which penalty is possible.

Want to learn them? **Start the quiz** asks 10 quick questions: no foul, minor or major?

## Good to know

- Every explanation is **our own summary**, not the official text. For a real decision, open the official manual at the page shown.
- If the manual does not answer it, search the official [Q&A](https://ftc-qa.firstinspires.org/).
- Rules change with Team Updates. Our [rule update tracker](#season) shows what changed.
