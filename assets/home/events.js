/* G-FORCE #19013 · THE ONE PLACE FOR COMPETITION DATES
   The season calendar, the "Pick the event" list and the BIOCORE card all read this file.
   Change a date here and every place on the site follows.

   id      season/event code, the same code FTC Events and FTC Scout use
   start   first day   end   last day (both in the event's own local time)   at   start time on the first day, if we know it
   tz      the event's offset from UTC, so "upcoming / on now / finished" is right in every country
   played  true once we have played there. Only played events appear in the "Pick the event" list
   Dates and places come from ftc-events.firstinspires.org, checked on 27 December 2026. */
(function () {
  const EVENTS = [
    { id: "2026/INCMP", season: "2026–27 · BIOBUZZ", name: "India Championship", start: "2027-02-12", at: "08:00", end: "2027-02-14", tz: "+05:30", place: "Illinois Tech Mumbai, Mumbai" },
    { id: "2026/INMUQ", season: "2026–27 · BIOBUZZ", name: "Mumbai Qualifier", start: "2027-01-30", at: "08:00", end: "2027-01-31", tz: "+05:30", place: "Nita Mukesh Ambani Junior School, Mumbai" },
    { id: "2025/FTCCMP1", season: "2025–26 · DECODE", name: "FIRST Championship · Houston", start: "2026-04-29", end: "2026-05-02", tz: "-05:00", place: "George R. Brown Convention Center, Houston, USA", played: true },
    { id: "2025/INCMP", season: "2025–26 · DECODE", name: "India Championship", start: "2026-02-06", end: "2026-02-08", tz: "+05:30", place: "SGT University, Gurugram", played: true },
    { id: "2025/INPUQ", season: "2025–26 · DECODE", name: "C. V. Raman West India Regional", start: "2026-01-25", end: "2026-01-26", tz: "+05:30", place: "Nita Mukesh Ambani Junior School, Mumbai", played: true },
    { id: "2024/INCMP", season: "2024–25 · Into the Deep", name: "India Championship", start: "2025-02-27", end: "2025-03-03", tz: "+05:30", place: "Pune", played: true },
    { id: "2024/KZCMP", season: "2024–25 · Into the Deep", name: "Kazakhstan Central Asia Championship", start: "2025-02-20", end: "2025-02-23", tz: "+05:00", place: "Atakent, Almaty, Kazakhstan", played: true },
    { id: "2023/INCMP", season: "2023–24 · Centerstage", name: "India Championship", start: "2024-01-25", end: "2024-01-28", tz: "+05:30", place: "Dr Shyama Prasad Mukherjee Indoor Stadium, Goa", played: true },
    { id: "2023/AUMPOS", season: "2023–24 · Centerstage", name: "APOC Off-Season", start: "2024-07-11", end: "2024-07-14", tz: "+10:00", place: "Macquarie University, Sydney, Australia", played: true },
    { id: "2022/INCMP", season: "2022–23 · Powerplay", name: "India Championship", start: "2023-03-10", end: "2023-03-12", tz: "+05:30", place: "Shree Shiv Chhatrapati Sports Complex, Pune", played: true },
    { id: "2022/AUMPOS1", season: "2022–23 · Powerplay", name: "AU APOC 2023", start: "2023-07-14", end: "2023-07-16", tz: "+10:00", place: "Macquarie University, Sydney, Australia", played: true },
    { id: "2021/INCMP", season: "2021–22 · Freight Frenzy", name: "India Championship", start: "2022-03-12", end: "2022-03-13", tz: "+05:30", place: "Shree Shiv Chhatrapati Sports Complex, Pune", played: true },
    { id: "2020/GBENGLOQT2", season: "2020–21 · Ultimate Goal", name: "UK FTC Qualifying Tournament Event #2", start: "2021-06-14", end: "2021-06-20", tz: "+01:00", place: "Remote event", played: true },
    { id: "2020/USIAICOS2", season: "2020–21 · Ultimate Goal", name: "IA FTC Off-Season Invitational", start: "2021-07-11", end: "2021-07-17", tz: "-05:00", place: "Remote event", played: true }
  ];
  /* The FIRST Robotics Competition Kickoff: Saturday, January 9, 2027, 12:00 p.m. US Eastern time */
  const BIOCORE = { reveal: "2027-01-09T12:00:00-05:00", day: "January 9, 2027" };

  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function dates(e) {
    const a = e.start.split("-").map(Number), b = e.end.split("-").map(Number), m = x => MONTHS[x[1] - 1];
    return (a[1] === b[1] ? a[2] + "–" + b[2] : a[2] + " " + m(a) + " – " + b[2]) + " " + m(b) + " " + b[0];
  }
  const begins = e => Date.parse(e.start + "T" + (e.at || "00:00") + ":00" + e.tz);
  const from = e => e.at ? ", from " + (+e.at.slice(0, 2) % 12 || 12) + (e.at.slice(3) === "00" ? "" : ":" + e.at.slice(3)) + (e.at < "12" ? " am" : " pm") : "";
  function state(e, now) {
    now = now || Date.now();
    if (now < begins(e)) return "upcoming";
    return now <= Date.parse(e.end + "T23:59:59" + e.tz) ? "on now" : "finished";
  }
  const get = id => EVENTS.find(e => e.id === id);
  function fill(now) {
    document.querySelectorAll("[data-ev-when]").forEach(el => { const e = get(el.dataset.evWhen); if (e) el.textContent = dates(e) + from(e) + " · " + e.place; });
    document.querySelectorAll("[data-ev-day]").forEach(el => { const e = get(el.dataset.evDay); if (e) el.textContent = dates(e); });
    document.querySelectorAll("[data-ev-state]").forEach(el => { const e = get(el.dataset.evState); if (e) el.textContent = state(e, now); });
    document.querySelectorAll("[data-biocore]").forEach(el => {
      el.textContent = (now || Date.now()) < Date.parse(BIOCORE.reveal) ? "Coming up: the game will be revealed at Kickoff on " + BIOCORE.day + "." : "The game was revealed at Kickoff on " + BIOCORE.day + ".";
    });
  }
  window.GFEvents = { all: EVENTS, biocore: BIOCORE, dates, begins, state, get, fill };
  fill();
})();
