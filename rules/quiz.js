/* Practise the rules: a short quiz on the BIOBUZZ rules. Written by G-FORCE 19013 in our own words from the official
   Competition Manual, version TU16. The Head Referee decides; the manual is what counts.
   If a new manual comes out, check every line here against it.
   Line: rule | what happens | right answer | the other answers (split by ";") | why | short quote from that rule in the manual
   Answers made only of result letters (see GF_RESULT in rules/fouls.js) are penalties, others are plain words.
   Opened by rules/finder.js at #rules-quiz. The best score stays in this browser. */
(function () {
  const Q = `
G410|There are 70 seconds left. A robot puts 1 nectar into a flower.|M|N;W;m|Robots may put nectar in a flower only in the last 60 seconds.|MAJOR FOUL per NECTAR.
G410|There are 45 seconds left. A robot drops its own nectar into the top of a flower.|N|W;m;M|The last 60 seconds have started, so nectar may go into flowers.|until the last 60 seconds of the MATCH
G410|There are 90 seconds left. A robot puts 2 nectar into a flower. How many points does the other alliance get in fouls?|=40|=5;=10;=20|It is a major foul for each nectar, and a major foul is 20 points. 2 x 20 = 40.|MAJOR FOUL per NECTAR.
G405|A robot throws a pollen out of the field on purpose.|M|N;W;m|Throwing balls out on purpose is a major foul for each ball.|MAJOR FOUL per SCORING ELEMENT.
G405|A robot shoots at its hive and misses. The pollen flies out of the field.|N|W;m;M|A ball that leaves while a robot is trying to score was not thrown out on purpose.|are not considered deliberate ejections
G405|A robot throws 3 pollen out of the field on purpose. How many points does the other alliance get in fouls?|=60|=5;=15;=20|It is a major foul for each ball, and a major foul is 20 points. 3 x 20 = 60.|MAJOR FOUL per SCORING ELEMENT.
G421|A robot pins another robot against the wall for 2 seconds, then backs off and stays away.|N|W;m;M|A pin is allowed for up to 3 seconds.|for more than 3 seconds
G421|A robot pins another robot against the wall for 4 seconds, then backs off and stays away.|M|N;W;m|More than 3 seconds is a major foul. Every 3 more seconds adds another one.|MAJOR FOUL per instance and an additional MAJOR FOUL for every 3 seconds
G421|You end a pin by backing off for more than 3 seconds. How far away must you be?|=2 ft (61 cm)|=1 ft (30 cm);=3 ft (91 cm);=4 ft (122 cm)|Come back closer than 2 ft too soon and the count goes on.|separated by at least 2 ft.
G407|How many balls may a robot hold at the same time, pollen and nectar together?|=4|=3;=5;=6|Four at most, counting both kinds.|may not simultaneously CONTROL more than 4 SCORING ELEMENTS
G407|A robot takes a fifth ball by accident and spits it out at once. The referee sees no plan to gain from it.|W|N;m;MY|It still breaks the rule, but an accident is only a warning.|VERBAL WARNING. MAJOR FOUL and YELLOW CARD per MATCH, if STRATEGIC.
G407|A robot carries 7 balls to its scoring spot. The referee decides it was done to gain an advantage.|MY|W;m;M|Holding too many balls to gain something costs both the foul and the card.|MAJOR FOUL and YELLOW CARD per MATCH, if STRATEGIC.
G407|A robot drives across the field and bumps some balls that were in its way. It does not steer them anywhere.|N|W;m;M|Bumping balls by accident while driving is not holding them.|inadvertent contact with a SCORING ELEMENT while in the path
G408|A robot picks up one nectar of the other alliance by accident and lets it go.|W|N;m;M|You may not hold their nectar. By accident it is a warning.|VERBAL WARNING. YELLOW CARD per MATCH, if STRATEGIC.
G409|A robot waits under a hive again and again to catch falling balls. The referee decides it was done to gain an advantage.|Y|N;m;M|Balls that fall from a tipped hive must touch something else first, like the floor.|VERBAL WARNING. YELLOW CARD per MATCH, if STRATEGIC.
G404|The match is over. The motors are off, but the robot still rolls a little before it stops.|N|W;m;M|Rolling to a stop is not powered movement.|Movement due to inertia, gravity, or de-energizing of actuators
G403|Between auto and teleop a driver presses INIT and a servo moves. It was an accident and gave no advantage.|W|N;m;MY|Nothing with power may move in that break. If INIT moves a part, wait for teleop to press it.|VERBAL WARNING. MAJOR FOUL and YELLOW CARD per MATCH, if STRATEGIC.
G401|In auto a driver picks up the gamepad and drives the robot to score more. The referee decides it was done to gain an advantage.|MY|W;m;M|Hands off in auto. Doing it to gain costs both the foul and the card.|MAJOR FOUL and YELLOW CARD per MATCH, if STRATEGIC.
G401|In auto the robot goes the wrong way, so a driver presses the stop button.|N|W;m;M|You may press stop in auto whenever you want.|stop button at the team’s discretion
G402|In auto a robot crosses to the other side and hits a robot there, which spoils its auto. The referee does not think it was planned.|M|N;W;m|Disturbing the other alliance's auto is a major foul even when it was not planned.|MAJOR FOUL per MATCH.
G417|A robot bumps a hive frame while it picks up pollen. The referee sees it as an accident.|W|N;m;MY|Only balls shot into the cup that faces up may move a hive. An accident is a warning.|VERBAL WARNING. MAJOR FOUL and YELLOW CARD per MATCH, if STRATEGIC.
G417|A robot holds the other alliance's hive so it cannot tip. The referee decides it was done to gain an advantage.|MY|W;m;M|Stopping a tip is not allowed. Doing it to gain costs both the foul and the card.|MAJOR FOUL and YELLOW CARD per MATCH, if STRATEGIC.
G418|A robot touches a flower while it takes pollen from the bottom.|N|W;m;M|Touching the flower while you collect the right way is fine.|contacting the FLOWER while attempting to enter or remove SCORING ELEMENTS
G418|A robot pulls pollen out through the side of a flower. The referee decides it was done to gain an advantage.|MY|W;m;M|Pollen comes out only from the bottom. Doing it another way to gain costs both the foul and the card.|MAJOR FOUL and YELLOW CARD per MATCH, if STRATEGIC.
G418|What may a robot take out of the bottom of a flower?|=Only pollen|=Only nectar;=Pollen and nectar;=Nothing|Nectar stays in. Both kinds go in only from the top.|only remove POLLEN from the bottom of a FLOWER
G419|A robot rams another one on purpose to gain an advantage. The other robot can no longer drive.|MR|M;MY;W|Breaking a robot on purpose so it cannot drive costs the foul and a red card.|RED CARD per instance if STRATEGIC and opponent ROBOT is unable to drive
G420|One normal bump makes the other robot fall over. The referee sees it was not on purpose.|W|m;MY;MR|One normal hit that ends in a fall is not a planned tip, so it stays a warning.|VERBAL WARNING. MAJOR FOUL and YELLOW CARD per instance, if STRATEGIC.
G420|A robot tips another one with a wedge to gain an advantage. The other robot gets up and drives on.|MY|W;m;M|Tipping on purpose costs both the foul and the card. If the robot could not drive any more, the card would be red.|MAJOR FOUL and YELLOW CARD per instance, if STRATEGIC.
G422|A driver walks out of the alliance area to see better. The referee decides it was done to gain an advantage.|m|N;M;Y|Stay in your own area until the match is over.|MINOR FOUL per instance, if STRATEGIC.
G422|A driver leans over the line of the alliance area during normal play.|N|W;m;M|Only leaning over the line is fine.|Simply breaking the plane of the AREA during normal MATCH play is not a violation.
G423|The drive coach presses INIT on the Driver Station.|N|W;m;M|The coach may hold the Driver Station and press INIT, start and stop. The gamepads are off limits.|pressing the INIT button on the DRIVER STATION app
G423|The drive coach takes a gamepad and drives during the match. The referee decides it was done to gain an advantage.|MY|W;m;M|Only the drivers may use the gamepads.|MAJOR FOUL and YELLOW CARD per MATCH, if STRATEGIC.
G424|The drive coach handles nectar to help the team. The referee decides it was done to gain an advantage.|m|N;M;Y|The coach may touch balls only for safety.|MINOR FOUL per instance, if STRATEGIC.
G425|A driver's sleeve touches a robot by accident. It gave no advantage.|W|N;m;M|Clothes and wires count as touching too. By accident it is a warning.|VERBAL WARNING. MAJOR FOUL and YELLOW CARD per MATCH, if STRATEGIC.
G426|There are 80 seconds left and no hive has tipped. A human player puts 1 nectar into the field.|m|N;M;Y|Before the last 60 seconds you may add 1 nectar only for each tip of your own hive.|MINOR FOUL per NECTAR.
G426|There are 100 seconds left. Your own hive tips, and your human player puts 1 nectar in.|N|W;m;M|Each tip of your own hive lets you add 1 nectar.|NECTAR may be entered for that ALLIANCE
G427|A human player drops nectar straight onto the robot in the loading zone.|m|N;M;Y|The nectar must touch the floor of the loading zone first.|MINOR FOUL per NECTAR.
G427|In the last 60 seconds a human player pushes nectar into the loading zone with a stick.|m|N;M;Y|Nectar goes in by hand. Tools are not allowed.|without the use of a tool
G428|A human player takes a pollen out of the field and keeps it.|m|N;M;R|Once a ball is on the field, people may not take it out.|MINOR FOUL per SCORING ELEMENT.
G203|Your robot passed inspection, but nobody from your team comes to a qualification match.|Q|m;M;Y|At least 1 drive team member must come, even if the robot is broken.|DISQUALIFIED from the current MATCH.
G101|A team member steps onto the field during a match.|W|N;m;M|Stay off the field during the match. This rule gives a warning.|VERBAL WARNING.
G101|A driver points over the field wall to show something. It does not affect the match.|N|W;m;M|Pointing, waving and leaning over the wall are fine if they do not affect the match.|are not violations of the rule
G303|A robot that has not passed inspection plays in a match.|R|W;m;M|A robot must pass inspection before it plays.|CARD if a team’s ROBOT is not compliant with G303.B participates in the MATCH.
G304|How many pollen must your robot touch at the start of the match?|=Exactly 4|=Up to 4;=Exactly 3;=As many as fit|Not 3 and not 5. It must be 4.|in contact with exactly 4 POLLEN pre-loads
G304|Where must your robot be at the start of the match?|=Touching the field wall|=Touching a flower;=In the loading zone;=Next to the middle line|It must also be fully on your own side.|touching the FIELD perimeter wall
G305|Your team has no auto program. What must you still do before the match?|=Choose an OpMode and press INIT|=Nothing;=Turn the robot off;=Ask your partner to start for you|Every team must choose an OpMode and press INIT.|initialized by pressing the INIT button
G413|A referee tells a team to stop its robot. The team keeps driving, and the referee decides it was done to gain an advantage.|R|W;m;Y|When a referee says stop, press stop at once.|RED CARD, if STRATEGIC.
G412|For the first time at this event, a robot hits a referee who stands outside the field.|DW|N;m;M|The robot is turned off, and the team gets a warning. The next time it is a yellow card.|DISABLED and VERBAL WARNING.
G416|A robot reaches past the size limit by accident. It gave no advantage.|W|N;m;M|In the match the limit is 18 x 24 in, and 29 in tall. By accident it is a warning.|VERBAL WARNING. MAJOR FOUL per instance, if STRATEGIC.
G416|A robot reaches past the size limit. The referee decides it was done to gain an advantage.|M|N;W;MY|Going over the size limit to gain is a major foul each time. This rule gives no card.|MAJOR FOUL per instance, if STRATEGIC.
G411|An alliance blocks 10 balls in a corner so the other one cannot reach them. The referee decides it was done to gain an advantage.|MY|W;m;M|You may not keep the other alliance away from more than 8 balls.|MAJOR FOUL and YELLOW CARD per MATCH, if STRATEGIC.
G414|A robot's number sign falls off by accident.|W|N;m;M|Your number and colour must stay easy to see.|VERBAL WARNING. YELLOW CARD, if STRATEGIC.
G204|There are 65 seconds left. A red robot rams a blue one on purpose, so blue drops nectar into a flower too early. Who gets the penalty?|=Red|=Blue;=Both;=Nobody|The team that was forced to break a rule gets no penalty.|that was forced to break a rule will not be assessed a penalty
G301|Your team got a warning for making a qualification match late. It happens again in qualification.|M|W;m;Y|The second time costs a major foul in the match that is about to start.|MAJOR FOUL for the upcoming MATCH if a subsequent violation occurs
R102|How big may a robot be at the start of the match?|=18 x 18 x 18 in|=16 x 16 x 16 in;=20 x 20 x 20 in;=24 x 24 x 24 in|That is 45.7 cm on each side.|limited to an 18-inch Cube
R503|How many motors may a robot have at most?|=8|=6;=10;=12|Motors on swap parts count too.|limited to a total of 8 motors and 8 servos
`.trim().split("\n").map((l, i) => { const p = l.split("|"); return { i, r: p[0], q: p[1], a: p[2], o: p[3].split(";"), w: p[4], c: p[5] }; });

  const KEY = "gforce-rulequiz", N = 10, L = "ABCD";
  const esc = t => String(t == null ? "" : t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const mix = a => { a = a.slice(); for (let i = a.length; i > 1;) { const j = Math.random() * i-- | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const name = c => c[0] === "=" ? c.slice(1) : c.split("").map((x, i) => i ? GF_RESULT[x].toLowerCase() : GF_RESULT[x]).join(" + ");
  const order = ["N", "W", "DW", "m", "M", "Y", "MY", "MR", "R", "Q"]; // penalties always go from light to heavy, so only the words count
  const best = () => { try { return +localStorage.getItem(KEY) || 0; } catch (e) { return 0; } };
  let S = null, last = []; // the round on screen (kept while you look at a rule), and the questions of the last round

  function start(list) {
    const again = !!list;
    if (!list) { // new questions first, at most one for each rule
      const pool = mix(Q.filter(q => !last.includes(q.i))).concat(mix(Q.filter(q => last.includes(q.i)))), used = {}; list = [];
      for (const q of pool) if (list.length < N && !used[q.r]) { used[q.r] = 1; list.push(q); }
      last = list.map(q => q.i);
    }
    S = { again, n: 0, right: 0, pick: null, wrong: [], list: mix(list).map(q => { const o = [q.a].concat(q.o); return { q, o: q.a[0] === "=" ? mix(o) : o.sort((x, y) => order.indexOf(x) - order.indexOf(y)) }; }) };
  }

  function render(V) {
    if (!S) start();
    const D = window.GF_RULES, rule = id => D.rules.find(r => r[0] === id);
    const top = '<a class="bback" href="#rules">← All the rules</a><h2 class="d">Practise the <em>rules</em></h2>';
    const draw = focus => {
      let h = top;
      if (S.n >= S.list.length) {
        const all = S.list.length; let b = best(), rec = false;
        if (!S.again && !S.saved) { S.saved = 1; if (S.right > b) { rec = true; b = S.right; try { localStorage.setItem(KEY, b); } catch (e) {} } }
        h += '<section class="qz"><p class="qzs" id="qzh" tabindex="-1"><b>' + S.right + ' of ' + all + '</b> ' + (S.right === all ? "All correct. You know these rules." : S.right >= all * .7 ? "Good. Read the ones you missed." : "Read the ones you missed, then try again.") + '</p>' +
          '<p class="qzb">' + (rec ? "New best score on this device." : b ? "Your best round: " + b + " of " + N : "") + '</p>' +
          '<div class="qzn">' + (S.wrong.length ? '<button type="button" class="go" data-do="again">Try the ' + (S.wrong.length > 1 ? S.wrong.length + " " : "") + 'missed ' + (S.wrong.length > 1 ? "ones" : "one") + ' again</button>' : "") + '<button type="button"' + (S.wrong.length ? "" : ' class="go"') + ' data-do="new">New round</button></div></section>' +
          (S.wrong.length ? '<div class="bh"><h3>What you missed</h3></div>' + S.wrong.map(q => '<div class="qzm"><p>' + esc(q.q) + '</p><b>' + esc(name(q.a)) + '</b><span>' + esc(q.w) + '</span><a class="rid" href="#rule-' + q.r + '">' + q.r + '</a></div>').join("") : "");
      } else {
        const it = S.list[S.n], q = it.q, r = rule(q.r), done = S.pick != null, ok = done && it.o[S.pick] === q.a;
        h += (S.n || done ? "" : '<p class="note">Read what happens, then pick what the referee gives. Every answer shows the real rule from manual ' + esc(D.version) + '.</p>') +
          '<section class="qz"><div class="qzt"><span>' + (S.again ? "Try again: " : "Question ") + (S.n + 1) + ' of ' + S.list.length + '</span><span>' + S.right + ' correct</span></div><div class="qzp"><i style="width:' + (S.n + (done ? 1 : 0)) / S.list.length * 100 + '%"></i></div>' +
          '<h3 id="qzh" tabindex="-1">' + esc(q.q) + '</h3><div class="qzo" role="group" aria-label="Answers">' + it.o.map((c, i) => '<button type="button" data-i="' + i + '"' + (done ? ' disabled class="' + (c === q.a ? "yes" : i === S.pick ? "no" : "") + '"' : "") + '><kbd>' + L[i] + '</kbd>' + esc(name(c)) + (done && c === q.a ? '<em>Correct</em>' : done && i === S.pick ? '<em>Your answer</em>' : "") + '</button>').join("") + '</div>' +
          (done ? '<div class="qza"><p class="qzv ' + (ok ? "yes" : "no") + '" role="status">' + (ok ? "Correct. " : "Not this one. The answer is: " + esc(name(q.a)) + ". ") + '</p><p>' + esc(q.w) + '</p>' +
            '<div class="qzr"><a class="rid" href="#rule-' + q.r + '">' + q.r + '</a><p><b>' + esc(r[5]) + '</b><br>“' + esc(q.c) + '”</p><small>FIRST’s words, manual ' + esc(D.version) + ', <a href="' + esc(D.source) + '#page=' + r[1] + '" target="_blank" rel="noopener">page ' + r[1] + ' ↗</a>.' + (/STRATEGIC/.test(q.c) ? ' STRATEGIC means done with the aim of gaining a competitive advantage.' : '') + ' <a href="#rule-' + q.r + '">Read the whole rule</a></small></div>' +
            '<div class="qzn"><button type="button" class="go" data-do="next">' + (S.n + 1 < S.list.length ? "Next question" : "See my score") + '</button></div></div>' : "") + '</section>' +
          (S.n || done || !best() ? "" : '<p class="qzb">Your best round: ' + best() + ' of ' + N + '</p>');
      }
      h += '<p class="qzf">G-FORCE wrote these questions from the official manual. They are practice, not a ruling. In a match the Head Referee decides.</p>';
      V.innerHTML = h;
      const f = focus === "next" ? V.querySelector("[data-do=next]") : focus ? V.querySelector("#qzh") : null;
      if (f) { f.focus({ preventScroll: true }); (focus === "next" ? f : V.querySelector(".qz")).scrollIntoView({ block: focus === "next" ? "nearest" : "start", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); }
    };
    const pick = i => { const it = S.list[S.n]; if (!it || S.pick != null || !it.o[i]) return; S.pick = i; if (it.o[i] === it.q.a) S.right++; else S.wrong.push(it.q); draw("next"); };
    const act = d => { if (d === "next") { S.n++; S.pick = null; } else start(d === "again" ? S.wrong : null); draw("top"); };
    V.onclick = e => { const b = e.target.closest("button"); if (!b || !V.contains(b)) return; if (b.dataset.i) pick(+b.dataset.i); else if (b.dataset.do) act(b.dataset.do); };
    keys = e => { // A to D or 1 to 4 pick an answer
      if (location.hash !== "#rules-quiz" || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || document.querySelector("dialog[open]")) return;
      const k = e.key.toUpperCase(), i = k.length === 1 ? Math.max(L.indexOf(k), "1234".indexOf(k)) : -1; if (i >= 0) pick(i);
    };
    draw();
  }
  let keys = null; addEventListener("keydown", e => keys && keys(e));

  const css = document.createElement("style");
  css.textContent = "#view>.bback{display:inline-block;margin-bottom:16px}.qz{background:#141413;border:1px solid #2f2f2b;border-radius:22px;padding:22px 24px;margin:18px 0 14px;max-width:820px;scroll-margin-top:90px}.qz h3{margin:20px 0 18px;font:700 clamp(21px,2.6vw,28px)/1.3 'Space Grotesk',sans-serif;text-transform:none;letter-spacing:0;color:#f4f4ee}.qz :focus-visible{outline:2px solid #d4ff1a;outline-offset:3px}.qz [tabindex]:focus{outline:0}" +
    ".qzt{display:flex;justify-content:space-between;gap:12px;font:700 14px 'Space Grotesk',sans-serif;color:#a3a39a}.qzp{height:6px;border-radius:9px;background:#2a2a27;margin-top:10px;overflow:hidden}.qzp i{display:block;height:100%;border-radius:9px;background:#d4ff1a}" +
    ".qzo{display:grid;grid-template-columns:1fr 1fr;gap:10px}.qzo button{display:flex;align-items:center;gap:12px;min-height:56px;padding:10px 14px;text-align:left;cursor:pointer;background:#0f0f0e;color:#f4f4ee;border:1px solid #3a3a36;border-radius:14px;font:700 17px/1.25 'Space Grotesk',sans-serif}.qzo button:not(:disabled):hover{border-color:#d4ff1a}.qzo kbd{flex:none;width:28px;height:28px;display:grid;place-items:center;border-radius:8px;background:#2a2a27;font:700 14px 'Space Grotesk',sans-serif;color:#f4f4ee}.qzo em{margin-left:auto;font:700 12.5px 'Space Grotesk',sans-serif}.qzo button:disabled{cursor:default;color:#a3a39a}.qzo .yes:disabled{background:#d4ff1a;border-color:#d4ff1a;color:#000}.qzo .no:disabled{border-color:#ff7a70;color:#ff9a92}" +
    ".qza{margin-top:20px;border-top:1px solid #2a2a27;padding-top:16px}.qza p{margin:0;line-height:1.5;font-size:17px;color:#e6e6df;max-width:660px}.qza .qzv{font-weight:700;font-size:19px;color:#ff9a92}.qza .qzv.yes{color:#d4ff1a}.qzr{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;align-items:start;background:#0f0f0e;border:1px solid #2a2a27;border-radius:14px;padding:14px 16px;margin:16px 0}.qzr p{font-size:15.5px}.qzr small{grid-column:2;color:#a3a39a;font-size:13.5px}.qzr small a{color:#d4ff1a}" +
    ".qzn{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}.qzn button{min-height:48px;padding:0 22px;border-radius:99px;border:1px solid #4a4a45;background:none;color:#f4f4ee;font:700 16px 'Space Grotesk',sans-serif;cursor:pointer}.qzn button:hover{border-color:#d4ff1a}.qzn .go{background:#d4ff1a;color:#000;border-color:#d4ff1a}.qzn .go:hover{background:#fff}" +
    ".qzs{margin:0;font-size:18px;line-height:1.5}.qzs b{display:block;font:400 clamp(54px,9vw,88px)/1 Anton,Impact,sans-serif;color:#d4ff1a;margin-bottom:8px}.qzb{margin:8px 0 0;color:#a3a39a;font-size:15px}.qzb:empty{display:none}.qzf{margin:18px 0 0;color:#a3a39a;font-size:14px;max-width:720px}" +
    ".qzm{display:grid;grid-template-columns:1fr auto;gap:4px 14px;align-items:start;max-width:820px;padding:14px 0;border-top:1px solid #2a2a27}.qzm p{margin:0;grid-column:1;line-height:1.45}.qzm b{grid-column:1;color:#d4ff1a}.qzm span{grid-column:1;color:#a3a39a;font-size:15px;line-height:1.45}.qzm .rid{grid-column:2;grid-row:1}" +
    "@media(max-width:560px){.qz{padding:18px 16px;border-radius:18px}.qzo{grid-template-columns:1fr}.qzr{grid-template-columns:1fr}.qzr small{grid-column:1}.qzr .rid{justify-self:start}.qzn button{flex:1 1 100%}}";
  document.head.appendChild(css);
  window.GF_QUIZ = render; window.GF_QUIZ.list = Q;
})();
