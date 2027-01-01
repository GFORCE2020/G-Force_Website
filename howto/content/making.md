=== workshop-safety
title: Workshop safety before you cut anything
level: Beginner
sum: Glasses on, part clamped, mentor there: the rules for every tool
tags: safety, workshop, tools, safety glasses, mentor, drill, saw, first aid
find: how to be safe in the workshop; do we need safety glasses; can I wear gloves with a drill; what tools are allowed in the pit; can we solder at an event; what to do with a burn
related: safety-first, drill-tap-cut, cut-service, soldering, inspection, pit-setup
src: FIRST Safety Manual | https://www.firstinspires.org/hubfs/web/program/all/safety-manual.pdf
src: BIOBUZZ Competition Manual TU15, E101 and E504 to E509 | https://ftc-resources.firstinspires.org/ftc/game/manual
src: OSHA, hand and power tools | https://www.osha.gov/sites/default/files/publications/OSHA3080.pdf
src: OSHA, machines and hands (drill presses) | https://www.osha.gov/sites/default/files/publications/OSHA3170.pdf
src: NHS, burns and scalds | https://www.nhs.uk/conditions/burns-and-scalds/
---
Read this once with the whole team. Then every other guide here is easier and safer.

!> Never use a power tool alone. A mentor or another trained adult must be in the room, and must have shown you that tool first.

## Before you start

- [ ] Safety glasses on, everyone near the tool, not only the person using it
- [ ] Closed shoes
- [ ] Long hair tied back
- [ ] No rings, lanyards, scarves or loose sleeves
- [ ] The part is held in a vice or by clamps, **never** in your hand
- [ ] You know where the stop button and the plug are
- [ ] The robot is off and its battery is unplugged

## Gloves: yes or no?

| Job | Gloves? |
|---|---|
| Drill press, band saw, anything that spins | **No.** The tool can grab the glove and pull your hand in |
| Carrying sheet metal with sharp edges | Yes |
| Chemicals | Yes, the kind made for that chemical |

## The rules for every power tool

1. Look at the cable and the tool. Damaged? Do not use it. Tell a mentor.
2. Leave the guards on.
3. **Unplug it before you change a bit or a blade.** Take the battery out of a cordless one.
4. Let the tool reach full speed before it touches the part.
5. Keep your hands out of the line of the cut.
6. Wait until it has **stopped** before you reach in. Clear chips with a brush, not with your fingers.
7. Nobody talks to the person who is cutting.

## Dust and fumes

- Cut and solder with fresh air moving. Use the extractor if there is one.
- **Do not cut, drill or sand carbon fibre** unless a trained adult has the right mask, extraction and water. The dust is dangerous to breathe.
- Never put an unknown plastic in a laser cutter. See [get a plate cut](#a/cut-service).

## If something goes wrong

Tell a mentor **at once**, even for a small cut. Know where the first aid box is.

For a burn, the NHS says: hold it under cool running water for **20 minutes**, as soon as you can. For anything big, deep or on the face, get medical help. Use your own country's emergency number.

## At the event

| Rule | What it says |
|---|---|
| E101 | Safety glasses, closed shoes, tied hair |
| E504 | Tools that throw sparks or make flames are generally not allowed. Welders, grinders and gas torches are named |
| E505 | Only small bench machines that one person can lift. No floor-standing ones |
| E506 | No welding or brazing |
| E507 | Solder with an electric iron or gun only |
| E509 | Sprays and smelly chemicals only in approved areas |

Finish the cutting at home. The pit is for small repairs.

## Common mistakes

- "It is only one hole." That is the one without glasses.
- Holding a small part by hand under the drill. It catches and spins like a propeller.
- Leaving a hot iron or a sharp blade on the table and walking away.

=== cut-service
title: Laser, CNC or workshop: get a plate cut
level: Intermediate
sum: Pick the machine, the material and the thickness, and send the right file
tags: laser cutting, cnc, router, waterjet, dxf, step, plate, thickness, kerf, workshop, sponsor
find: how to laser cut parts; what can a laser cutter cut; can I laser cut polycarbonate; what file does a workshop need; how thick should a plate be; what is kerf; how to order cut parts; dxf or step
related: cad-plate, sheet-bending, materials, workshop-safety
src: Game Manual 0, laser cutting | https://gm0.org/en/latest/docs/custom-manufacturing/laser-cutting.html
src: Game Manual 0, materials guide | https://gm0.org/en/latest/docs/custom-manufacturing/materials-guide.html
src: University of Alaska Fairbanks, laser cutters | https://www.uaf.edu/makerspace/processes/laser-cutters/
src: University of Colorado, laser cutter safety | https://www.colorado.edu/ehs/laser-cutters
src: Onshape, DXF files | https://www.onshape.com/en/resource-center/tech-tips/tech-tip-importing-and-exporting-dxf-files
src: BIOBUZZ Competition Manual TU15, R201 and R302 | https://ftc-resources.firstinspires.org/ftc/game/manual
---
You do not need to own a machine. A school, a makerspace, a sponsor or a local sign or metal shop can cut a flat part from your file.

```flow
Flat part in CAD -> Paper copy: check it -> DXF and a note -> Workshop cuts -> Remove sharp edges -> Test fit
```

## Which machine?

| Machine | Good for | Remember |
|---|---|---|
| Small diode laser | Paper, card, thin wood | Great for quick test shapes |
| CO2 laser | Wood, acrylic, Delrin | Usually only **marks** metal |
| Fibre laser | Metal sheet | Found in metal shops |
| CNC router or mill | Aluminium, plastics, wood | The tool is round, so inside corners are round |
| Waterjet | Almost any sheet | Cuts right through only |

This is the usual picture. Ask what **your** machine can do.

## Never put these in a hobby laser

!> Burning the wrong plastic can make poison gas or a fire. If you do not know what the sheet is, it does not go in.

| Material | What happens |
|---|---|
| PVC, vinyl, fake leather | Chlorine gas. Bad for your lungs and it eats the machine |
| Polycarbonate (Lexan) | Turns brown, burns, bad fumes |
| ABS | Melts, bad fumes |
| HDPE | Melts and can catch fire |

Polycarbonate and acrylic look the same. Keep the label on the sheet. An adult stays with the laser the **whole** time, with the air on.

Want polycarbonate parts? Use a router, a saw or shears instead.

## How thick?

These starting points come from the community guide Game Manual 0.

| Part | Start with |
|---|---|
| Drivetrain side plate, aluminium | 1/8 in (3.2 mm) or 3/16 in (4.8 mm) |
| Aluminium bracket or mount with load | 1/8 in (3.2 mm) |
| Aluminium with little load | 1/16 in (1.6 mm) |
| Side plate in Delrin | 3/16 in or 1/4 in |
| Shape test | Card or thin plywood |

Buy a thickness the shop has. 3 mm is easy to find where sheets are sold in millimetres. Then use that real number in CAD.

A plate is strong along its flat side and weak across it. Hold two plates apart with **standoffs** and they help each other.

Acrylic cracks when it is hit. Use it for covers, not for parts that carry load.

## Kerf and taper

{{fig:make-kerf}}

- **Kerf** is the material the beam or tool eats. A hole comes out a little bigger, a part a little smaller.
- **Taper** means the cut wall leans a little. It matters for a bearing that must be tight.

Ask first: "Do you correct for kerf?" Many shops do it for you. If they do and you do it too, the part is wrong twice.

For a tight bearing hole: have it cut a bit small, then drill or ream it to size.

## Which file?

| You want | Send |
|---|---|
| A flat cut part | **DXF** of the flat face |
| Pockets that do not go through, or 3D shapes | **STEP** plus a drawing |
| A bent part | DXF of the **flat pattern** plus a drawing with the bends. See [bend sheet metal](#a/sheet-bending) |
| A 3D print | STL or 3MF. See [print settings](#a/print-settings) |

In Onshape: right-click the flat face, then **Export as DXF/DWG**. Open the file again and measure one hole. Is it the right size? Then the units are right.

## The note that goes with it

Copy this and fill it in:

```
Team:            (number)
Part name:       (example: left side plate, version 3)
File:            left-plate-v3.dxf, units: mm
Material:        aluminium, which alloy, or "what do you have?"
Thickness:       3 mm
How many:        2 (plus 1 mirrored?)
Tight holes:     which ones, and the exact size
Threads:         which holes, for example M4
Edges:           please remove sharp edges
Kerf:            do you correct for it?
Needed by:       date
```

A mentor sends it, asks the price and says yes. Shops help teams more gladly when the note is clear.

## Test it before you pay

1. Print the DXF on paper at **100 percent**.
2. Measure one long side with a ruler. Is it right?
3. Lay the paper on the real motor, bearing and channel.
4. Better still: cut one from card or thin wood and screw it on.

## When the part arrives

- [ ] Every edge feels smooth. File sharp ones, because R201 does not allow edges that can hurt people or damage things
- [ ] The holes fit your screws and bearings
- [ ] Left and right are really a mirrored pair
- [ ] You kept the file with its version number

## Common mistakes

- Sending an STL for a flat metal plate. The shop needs lines, not triangles.
- Units mixed up. A part 25 times too big or too small means inches and millimetres were swapped.
- Two lines on top of each other. The machine cuts the same line twice.
- Text or size lines left in the cutting file.

=== sheet-bending
title: Bend sheet metal the right way
level: Intermediate
sum: Bend radius, holes near a bend and the flat pattern, so parts do not crack
tags: sheet metal, bending, brake, flat pattern, bend radius, aluminium 5052, 6061, polycarbonate
find: how to bend aluminium; why did my aluminium crack; what is a flat pattern; how far should a hole be from a bend; 5052 or 6061; how to bend polycarbonate; what is a bend radius
related: cut-service, materials, cad-plate, workshop-safety
src: The Fabricator, holes and flanges near bends | https://www.thefabricator.com/article/bending/design-tips-for-sheet-metal-bend-relief-small-holes-hole-distortion-near-bends-and-minimum-flange-widths
src: The Fabricator, bending 6061 | https://www.thefabricator.com/thefabricator/article/bending/formable-aluminum-press-brake-bending-6061-with-the-20-rule
src: Onshape help, sheet metal table and flat view | https://cad.onshape.com/help/Content/PartStudio/sheet_metal_table.htm
src: Game Manual 0, materials guide | https://gm0.org/en/latest/docs/custom-manufacturing/materials-guide.html
---
One bend can replace a bracket, four screws and four nuts. A bent part is also stiffer than a flat one. But metal cracks if you bend it too sharply.

## Four words

{{fig:make-bend}}

| Word | Meaning |
|---|---|
| Bend radius | How round the inside of the corner is |
| Flange | The part that stands up after bending |
| Flat pattern | The shape before bending. This is what gets cut |
| Bend relief | A small cut at the end of a bend, so the metal does not tear |

## Pick a metal that wants to bend

| Aluminium | Bends? | Inside radius to start with |
|---|---|---|
| 5052 | Easily | About the same as the thickness |
| 6061-T6 | Badly. It likes to crack | Four to eight times the thickness |

6061 is a common alloy for strong plates. It is great **flat**. For a bent part, ask for 5052.

These are general numbers. The shop that bends your part has its own table. **Their number wins.** Ask for it before you draw.

## Rules for your drawing

- Keep the **edge of every hole** at least 2 times the thickness away from where the bend starts. Closer, and the hole turns into an egg.
- Make a flange at least 4 times the thickness long, or the machine cannot hold it.
- Put a bend relief where a bend stops in the middle of an edge.
- Use the same radius for every bend in the part.

**Example:** the sheet is 2 mm, 5052, radius 2 mm. The flange should be 8 mm or longer. A hole edge stays 4 mm or more from the start of the bend.

## In Onshape

1. Use the **Sheet metal model** tool. Type the real thickness and bend radius.
2. Draw the part and add flanges.
3. Open **Sheet metal table and flat view** on the right. You see the flat pattern.
4. Right-click the flat pattern and export the DXF.
5. Send the DXF and a drawing that says: which way, how many degrees, which radius.

## Bend a small one yourself

!> With a mentor. Wear safety glasses. Wear gloves to carry the sheet, because the edges are sharp. Keep fingers out of the brake.

You need a small sheet metal brake, or a vice with two straight bars.

1. File the sharp edges first.
2. Mark the bend line with a marker, not with a knife. A scratch becomes a crack.
3. Bend a **scrap** of the same sheet first. Look at the outside of the bend. Any small cracks? Use a bigger radius.
4. Clamp the part with the line at the edge of the bar.
5. Bend slowly, a little too far. Metal springs back.
6. Check with a square.

Do not bend the same place back and forth. It gets hard, and then it breaks.

## Polycarbonate

Thin polycarbonate can be bent **cold**, in a brake or over a straight edge. Bend it in one piece instead of joining two pieces with screws. Heating it with a heat gun can bubble the plastic and burn you, so leave that to a trained adult.

## Test it

- [ ] No cracks on the outside of the bend, under a bright light
- [ ] The angle is right on both ends
- [ ] The holes are still round
- [ ] The bent part fits the paper or card copy

## Common mistakes

- Drawing the bent part from its outside sizes and cutting it flat. The bend uses up some length. Let the CAD tool work it out.
- A hole that is impossible to reach with a screwdriver after bending.
- Bending the left and the right part the same way. One must be the mirror.

=== drill-tap-cut
title: Cut, drill and tap by hand
level: Beginner
sum: Straight cuts, holes in the right place, and threads that hold
tags: drill, tap, hacksaw, file, deburr, thread, hole size, centre punch, m3, m4, m5
find: how to cut goBILDA channel; how to cut extrusion; how to drill metal; what size drill for m4 tap; how to make a thread; how to tap a hole; why does my drill slip; how to remove sharp edges
related: workshop-safety, screws-rivets, cut-service, materials
src: REV, tips and tricks (cutting) | https://docs.revrobotics.com/duo-build/building/tips-and-tricks
src: TR Fastenings, tapping sizes and clearance holes | https://www.trfastenings.com/Knowledge-Base/Engineering-Data/tapping-sizes-and-clearance-holes
src: OSHA, machines and hands (drill presses) | https://www.osha.gov/sites/default/files/publications/OSHA3170.pdf
src: Game Manual 0, fastener guide | https://gm0.org/en/latest/docs/hardware-components/fastener-guide.html
src: BIOBUZZ Competition Manual TU15, R201, R302 and R504 | https://ftc-resources.firstinspires.org/ftc/game/manual
---
You may cut, drill and change raw materials and kit parts (R302). Motors are different: you may only do the few things that R504 lists. Never drill into a motor, a hub or a battery.

!> Read [workshop safety](#a/workshop-safety) first. Glasses on, part clamped, no gloves near a drill, and a mentor with you.

## What you need

- Vice or two clamps, with thin wood to protect the part
- Ruler, square and a sharp marker or scriber
- Hacksaw with a fine metal blade
- Centre punch and hammer
- Drill (a drill press is best) and sharp drill bits
- Flat file, and a deburring tool or a bigger drill bit
- For threads: a tap, a tap handle and cutting oil

## Cut a channel or extrusion

1. **Measure twice.** Use a straight ruler.
2. Mark with a sharp marker. Put painter's tape along the line and wrap it around the part. Now you see on every side where to cut.
3. Clamp it so that **both sides** of the cut are supported.
4. Start with a few slow pulls. Then use the whole blade, with light pressure.
5. Go slowly at the end, so that the piece does not tear off.
6. File the edges and the corners smooth.

REV says **not** to use a chop saw or powered mitre saw for this. The part can kick away. For powered cutting REV suggests a horizontal band saw, with good clamps. That is a job for a trained adult.

## Drill a hole

{{fig:make-hole}}

1. Mark the centre with a cross.
2. Tap the centre punch once with a hammer. The small dent stops the drill from walking away.
3. Clamp the part on a piece of scrap wood.
4. Drill a small hole first, about 2 to 3 mm.
5. Then drill the real size. Go slowly and use a drop of cutting oil on metal.
6. Pull the bit out now and then to clear the chips.
7. Press **less** just before you break through. That is when the bit grabs.
8. Remove the sharp ring on both sides.

## Which drill?

| Screw | Hole the screw **passes** | Hole you will **tap** |
|---|---|---|
| M3 | 3.4 mm | 2.5 mm |
| M4 | 4.5 mm | 3.3 mm |
| M5 | 5.5 mm | 4.2 mm |

These are for normal metric threads. Easy to remember: tap hole = screw size minus the thread pitch. M4 has a pitch of 0.7, so 4 − 0.7 = 3.3.

Two parts joined by a screw into a thread: the first part gets the bigger hole, the second part gets the thread. Threads in both parts keep a gap between them.

## Make a thread

1. Drill the tap hole, straight and all the way through if you can.
2. Put the tap in the handle, and a drop of oil on the tap.
3. Hold it **square** to the part. Check from two sides.
4. Turn half a turn forward, then a quarter turn back. The step back breaks the chip.
5. Does it get tight? Stop, turn back, clear the chips, add oil. **Never force it.** A tap is hard and snaps like glass.
6. Turn it out, clean the hole, try a screw by hand.

Thin sheet holds only one or two turns of thread. If the sheet is thinner than the screw is wide, use a nut or a [rivet](#a/screws-rivets) instead.

## Test it

- [ ] The part is the right length and the end is square
- [ ] The screw passes through without force
- [ ] The screw turns into the thread by hand
- [ ] Run a cloth along the edges. It does not catch (R201)

## Common mistakes

- **No centre punch.** The hole ends up 2 mm away from the cross.
- **Holding the part by hand.** The bit catches and the part spins.
- **A blunt bit pushed hard.** It gets hot, squeaks and makes a bad hole. Use a sharp one.
- **Chips near the hubs.** Metal dust inside electronics makes shorts. Take the part off the robot, or cover the electronics and clean up after.

=== screws-rivets
title: Screws, nuts, rivets and threadlocker
level: Beginner
sum: Which fastener goes where, and how to stop it from shaking loose
tags: screws, bolts, nuts, nyloc, rivets, threadlocker, loctite, m3, m4, hex key, set screw
find: why do our screws come loose; what is a nyloc nut; red or blue loctite; can I use loctite on polycarbonate; how to use pop rivets; which screw should I use; how tight should a screw be; stripped screw
related: drill-tap-cut, heat-set, robot-parts, event-day
src: Game Manual 0, fastener guide | https://gm0.org/en/latest/docs/hardware-components/fastener-guide.html
src: Henkel, Loctite Blue 242 data sheet | https://datasheets.tdx.henkel.com/LOCTITE-THREADLOCKER-BLUE-242-en_US.pdf
src: REV, tips and tricks | https://docs.revrobotics.com/duo-build/building/tips-and-tricks
src: REV, M3 hardware | https://docs.revrobotics.com/duo-build/structure/m3-hardware
src: Albany County Fasteners, blind rivet guide | https://www.albanycountyfasteners.com/fasteners-101-blind-rivets-information
---
Robots shake. A screw that was fine at home can fall out in match three. The right fastener stops that.

## Which head?

| Screw | Looks like | Use it for |
|---|---|---|
| Socket head | A tall round head | Most joints. The key grips well |
| Button head | A low round head | Where something passes close by |
| Countersunk | A cone, sits flat | A smooth surface. Needs a cone-shaped hole |
| Set screw (grub screw) | No head at all | Holding a hub on a shaft |

Learn the name: **M4 × 12** is 4 mm thick and 12 mm long. The next number, if there is one, is the thread pitch.

REV parts use M3. The nut fits a 5.5 mm nut driver. Metric and inch screws look alike but do not fit each other, so keep them in different boxes.

## How long?

- With a nut: the screw should come out of the nut by one or two threads. Not less.
- Much longer? It scratches wires and other parts. Take a shorter one.

## How tight?

**Snug, not stuck.** Stop when it is firm. If you keep going you bend the channel or round out the screw.

- Use the right key and push it all the way in.
- A worn key ruins screws. Throw it away.
- Put in all the screws of a part loosely first. Then tighten them in turn.

## Stop them from coming loose

| Way | Good for | Not for |
|---|---|---|
| **Nyloc nut** (plastic ring inside) | Almost everywhere. The ring side faces out | Places where no nut fits |
| **Blue threadlocker** | Metal screw into a metal thread: motor mounts, set screws | Plastic |
| **Red threadlocker** | Almost never. It is meant to stay for good | Anything you want to open again |

## Use blue threadlocker

1. A mentor is there. Read the label. Keep it off your skin and away from your eyes.
2. Clean and dry both threads.
3. One small drop on the thread. More does not help.
4. Put the screw in and tighten it.
5. Wait. Loctite 242 sets in about 10 minutes on steel and is fully hard after 24 hours. So do it the evening before, not in the queue.

!> Keep threadlocker away from polycarbonate, acrylic and printed parts. The Loctite 242 data sheet says it is not for plastic, because the plastic can crack. Use a nyloc nut there.

The colour of the **liquid** counts, not of the bottle. Blue Loctite often comes in a red bottle.

## Rivets

A pop rivet (blind rivet) joins two sheets when you can only reach one side. It is light and does not shake loose. But you must drill it out to open the joint.

{{fig:make-rivet}}

1. Add up the thickness of everything you join.
2. Choose a rivet whose **grip range** includes that number. It is on the packet.
3. Drill the hole size that the packet says. A hole that is too big makes a weak joint.
4. Keep the rivet at least **2 times its own width** from the edge of the sheet.
5. Remove the sharp ring around the holes and press the sheets together.
6. Put on your glasses. Push the rivet in, hold the tool straight, and squeeze until the pin snaps.
7. Throw the pin away at once. It must not land in the robot.

**To remove one:** drill into the middle of the head with a bit as wide as the hole, with a mentor. The head comes off. Push out the rest.

| | Screw and nut | Rivet |
|---|---|---|
| Open it again | Yes | Drill it out |
| Reach from both sides | Yes | No, one side is enough |
| Best for | Everything you will change | Panels and brackets that stay |

## Check before every match

- [ ] Try the motor mounts and the wheel hubs with a key
- [ ] Look at the set screws
- [ ] Draw a line with a paint marker across the screw and the part. If the line is broken, the screw turned
- [ ] A small box with spare screws and nuts is in the pit

## Common mistakes

- Tightening one screw fully before the others are in. Now the last hole does not line up.
- A normal nut on a part that shakes.
- The key slips in a worn screw head, and you try ten more times. Stop. Ask a mentor to drill the head off or cut a slot in it.

=== heat-set
title: Threaded inserts and nuts in 3D prints
level: Intermediate
sum: Give a printed part a metal thread that lasts
tags: heat set insert, threaded insert, embedded nut, 3d print, soldering iron, m3, m4
find: how to put a thread in a 3d print; how to use heat set inserts; what temperature for heat set inserts; how to put a nut in a print; insert pulls out; screws strip in 3d prints
related: cad-fit, strong-prints, screws-rivets, soldering
src: FTC Docs, working with screws | https://ftc-docs.firstinspires.org/en/latest/manufacturing/3d_printing/designing_and_slicing/working_with_screws/working_with_screws.html
src: Markforged, using heat set inserts | https://markforged.com/resources/blog/heat-set-inserts
---
A screw straight into plastic holds a few times, then the thread is gone. A small metal part inside the print fixes that. [Make 3D printed parts fit](#a/cad-fit) compares the ways. This guide shows how to do the two best ones.

## The easy way: a nut in a pocket

No hot tools. Start here.

1. Measure your nut with a caliper: across the flats, and how thick it is.
2. In CAD, draw a **hexagon** pocket a little bigger, about 0.2 mm. Test it on your own printer.
3. Put the pocket on the side **away** from the screw head. The screw then pulls the nut into the plastic.
4. Leave plenty of plastic between the nut and the screw head.
5. Print, press the nut in, screw it together.

**Hidden nut:** let the printer pause at the top of the pocket, drop the nut in, and go on. Most slicers can add a pause at a layer. The nut must sit below the top, or the nozzle hits it.

## The strong way: a heat-set insert

A brass insert is pressed in with a hot iron. The plastic melts around its rough outside and holds it.

### What you need

- Inserts, and the **hole size from the insert maker**
- A soldering iron, best with a tip made for inserts
- A print with the right holes
- A mentor, safety glasses, fresh air, and a surface that can get hot

!> The iron is far hotter than boiling water, and the insert stays hot after you lift the iron. Do this with an adult. Do not touch the insert until it has cooled.

### Put it on the right side

{{fig:make-insert}}

Tightening the screw should pull the insert **deeper into** the plastic. If it pulls the insert out, turn the design around.

### Steps

1. Look up the hole size and depth from the insert's maker. Every brand is different.
2. Make the hole a little **deeper** than the insert, so that melted plastic has somewhere to go.
3. Keep at least 2 mm of plastic around it. Less? Use a smaller insert. Use 4 walls or more.
4. Print a small test block with one hole.
5. Heat the iron. Markforged uses about 340 to 400 °C on its own plastics. PLA melts much sooner, so start lower and try it on the test block.
6. Set the insert on the hole, straight.
7. Rest the iron on it. Let the **heat** do the work and push only lightly.
8. Stop when the insert is level with the surface. Lift the iron straight up.
9. Wait a few minutes before you put a screw in.

## Test it

- [ ] A screw goes in by hand and stands straight
- [ ] Tighten it on the test block until something gives. Was it the plastic or the insert? Now you know the limit
- [ ] Open and close it ten times. The insert does not turn

## Common mistakes

- **Pushed in crooked.** Press the flat side of a metal block on it while it is warm, or use a drill press that is switched **off** as a guide.
- **Plastic inside the thread.** The hole was not deep enough.
- **The insert turns.** The hole was too big, or there were too few walls.
- **Threadlocker on it.** It can crack the plastic. See [screws and threadlocker](#a/screws-rivets).

=== strong-prints
title: Stronger prints and flexible TPU
level: Intermediate
sum: Walls, direction, dry filament, and rollers that grip
tags: tpu, flexible, nylon, petg, infill, walls, gyroid, filament, dry, strong, roller
find: how to print tpu; tpu settings; how to make 3d prints stronger; how much infill for strong parts; my tpu is stringy; how to dry filament; why do my prints break; flexible intake rollers
related: print-settings, cad-fit, heat-set, intake
src: FTC Docs, slicer settings | https://ftc-docs.firstinspires.org/en/latest/manufacturing/3d_printing/designing_and_slicing/slicing_settings/slicing_settings.html
src: FTC Docs, common filaments | https://ftc-docs.firstinspires.org/en/latest/manufacturing/3d_printing/filament_choice/common_filaments/common_filaments.html
src: FTC Docs, advanced filaments | https://ftc-docs.firstinspires.org/en/latest/manufacturing/3d_printing/filament_choice/advanced_filaments/advanced_filaments.html
src: FTC Docs, filament storage | https://ftc-docs.firstinspires.org/en/latest/manufacturing/3d_printing/filament_choice/filament_storage/filament_storage.html
src: Prusa, flexible materials | https://help.prusa3d.com/article/flexible-materials_2057
---
Start with [3D print parts that last](#a/print-settings). This guide is the next step: parts that carry load, and parts that bend.

## First, print it in the right direction

{{fig:make-layers}}

A print is a stack of thin layers. It is strong **along** the layers and weak **between** them. Turning the part costs nothing and often helps more than any setting.

Can no direction work? Split the part in two and screw the halves together.

## Then walls and infill

FTC Docs gives these starting points for PLA:

| Part | Infill | Walls |
|---|---|---|
| Only for looks | 5 to 10% | 3 |
| Normal use | 10 to 20% | 3 to 4 |
| Carries load | 40 to 60% | 4 to 5 |
| Must survive a robot falling | 80% or more | 4 to 5 |

- Choose a **3D pattern**: cubic or gyroid. They are strong in every direction.
- Stop at about 90%. FTC Docs says that a full 100% can even be weaker if the printer pushes out too much plastic.
- "Alternate extra wall" in your slicer locks the walls to the infill.

## Better by design

- Round the inside corners.
- Make it thicker where it breaks, not everywhere.
- Put a long **screw** right through the part, across the layers, with a nut. The metal then holds the layers together.
- Is it still breaking? Use [aluminium](#a/materials). A print does not have to do everything.

## Print TPU

{{img:tpu|Flexible printed rollers.}}

TPU bends like rubber and is hard to break. Use it for intake rollers, bumpers and grips. The number 95A tells you how soft it is. Lower is softer and harder to print. Start with **95A**.

| Setting | Start here (FTC Docs) |
|---|---|
| Nozzle | 210 to 250 °C. Follow the label on the spool |
| Bed | Cool or warm, not over 60 °C |
| Speed, motor on the print head | 50 mm/s at most. Slower is safer |
| Speed, long tube to the head (Bowden) | 20 mm/s at most, and it is difficult |

1. Dry the filament.
2. Put a thin layer of glue stick on a smooth bed. TPU can stick so hard that it damages the sheet.
3. Load it slowly.
4. Print a small ring first.
5. Too much string? Drier filament and a little less heat. Change the retraction only in small steps.

**Softer or harder roller:** change walls and infill, not the plastic. Few walls and little infill squash more.

## Keep filament dry

Filament drinks water from the air. TPU and nylon are the worst.

- Store it in a closed box with dry silica packets.
- **Popping sounds** while printing mean that it is wet.
- Dry it in a filament dryer at the temperature on the label.
- Print TPU and nylon straight out of a dry box.

## Nylon and carbon-filled

Strong, but not for a first try.

- They need a hot nozzle. Not every printer may go that hot. Check the printer's manual.
- Carbon-filled plastic wears out a brass nozzle. Use a hardened one.
- Sanding makes dust that you must not breathe. Ask a mentor first.

!> ABS and nylon need good ventilation. Do not sit next to the printer in a closed room.

## Test it

Break one on purpose, safely:

1. Print two parts that differ in **one** thing, for example 3 walls and 5 walls.
2. Clamp them the way they sit on the robot. Glasses on.
3. Hang weight on them, a little more each time.
4. Write down when and **where** each one broke.

If it split flat between layers, turn the part. If it tore through the plastic, make it thicker there.

## Common mistakes

- 100% infill and 2 walls. Turn it around: more walls, less infill.
- A PLA part next to a hot motor or in a hot car. It goes soft.
- Printing the only copy the night before. Always have a spare.
