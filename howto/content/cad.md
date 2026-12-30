=== cad-start
title: Start with CAD
level: Beginner
sum: Pick a free program, use ready parts and design in the right order
tags: cad, onshape, fusion, design, assembly
find: which cad program should I use; how to start with cad; is onshape free for ftc; how to design a robot in cad; where to get cad parts for ftc
related: onshape-first-part, cad-kit-parts, cad-fit, drivetrain-types
src: Onshape for education | https://www.onshape.com/en/education/
src: FTC Docs, CAD resources | https://ftc-docs.firstinspires.org/en/latest/cad_resources/index.html
---
**CAD** means computer-aided design. You build the robot on a screen first. Mistakes there cost a minute. Mistakes in metal cost a week.

## Which program?

| Program | Good | Note |
|---|---|---|
| Onshape | Runs in the browser, whole team in one file | Free for students and teachers. Free public plans are visible to everyone |
| Fusion | Strong tools, also for cutting | Free education licence, needs a good laptop |
| SolidWorks | Used in many companies | Ask about a sponsored licence for teams |

Choose what your mentor or an older member knows. If nobody knows one, start with Onshape.

{{img:our-plates|Cut plates on our own robot. Every hole was drawn first.}}

{{img:plate-cad|One side of a drivetrain in CAD, with wheels, chain and plates.}}

## The order

```flow
Strategy: what must it do? -> Sketch on paper -> Boxes: size and place only -> Drivetrain -> One mechanism -> Wires and hubs -> Check size -> Build
```

1. **Draw the limit first:** an 18 inch cube. Everything must start inside it (R102). Then check the bigger limit for when it opens (R105).
2. Put in the **game piece**, real size. POLLEN is about 2.8 inches.
3. Use simple boxes for each mechanism. Do they fit together?
4. Only now design real parts.
5. Leave space for the battery, the hubs, the wires, and **your hands with a tool**.

## Do not draw what you can download

REV, goBILDA and others give CAD files of their parts on the product pages. Download the STEP file. Never measure a motor by hand if the maker has a file. [How to use kit parts in your CAD](#a/cad-kit-parts).

## Good habits

- Name each part: `intake-side-left`, not `Part 47`.
- Sketches fully defined. Nothing should move when you pull it.
- Same hole pattern as your kit.
- One person owns the main assembly.
- Update CAD when you change the real robot. Judges like to see it.

## Common mistakes

- No room for a screwdriver.
- Wires forgotten until the end.
- Parts that are beautiful and need three days to print.

=== cad-fit
title: Parts that really fit
level: Intermediate
sum: Clearance, holes, nuts and a test piece that saves hours
tags: tolerance, clearance, holes, heat set insert, nut, fit
find: what tolerance for 3d printing; my printed part does not fit; how big should a screw hole be; how to put a nut in a print; what is clearance
related: cad-start, print-settings
---
A printed hole comes out a little smaller than you drew it. So you add space. That space is called **clearance**.

## Starting numbers

These are for a normal 0.4 mm nozzle. Your printer is different, so print the test piece below.

| Fit | Add to the diameter |
|---|---|
| Press fit, must hold | about 0.1 mm |
| Goes in by hand | about 0.2 to 0.3 mm |
| Moves freely | about 0.4 to 0.5 mm |

## The test piece

1. Make a small plate with holes of 4.0, 4.1, 4.2, 4.3, 4.4 and 4.5 mm.
2. Print it lying flat, in the plastic you will use.
3. Try an M4 screw. Write down which hole is tight and which is loose.
4. Put those numbers on the wall next to the printer.

Do it again for each new plastic.

{{gallery:printing,printed-part,prints}}

## Screws in plastic

| Way | Strength | When |
|---|---|---|
| Screw straight into plastic | Low | Covers, things you rarely open |
| Nut in a pocket | High | Easy and cheap. Best first choice |
| Heat-set insert | High | You open it often |
| Bolt right through, nut behind | Highest | Anything that carries load |

A heat-set insert is a small brass nut that you melt in with a soldering iron. Work with an adult, in fresh air. Step by step: [inserts and nuts in prints](#a/heat-set).

## Make it strong

- Round the inside corners. Cracks start in sharp ones.
- At least 3 walls around each screw hole.
- Think about the layers: a print breaks **between** layers. Turn the part so the force goes along them.

=== print-settings
title: 3D print parts that last
level: Beginner
sum: Pick the plastic, the settings and the direction, then fix bad prints
tags: 3d printing, pla, petg, tpu, infill, supports, layers
find: which filament for ftc; pla or petg; how much infill; how to 3d print strong parts; print does not stick to the bed; when do I need supports
related: cad-fit, cad-start
src: FTC Docs, 3D printing | https://ftc-docs.firstinspires.org/en/latest/manufacturing/3d_printing/index.html
---
{{img:print|Robot parts being printed, one layer on top of the other.}}

## Which plastic?

| Plastic | Feels | Use it for | Careful |
|---|---|---|---|
| PLA | Hard, easy to print | Prototypes, covers, many brackets | Gets soft in a hot car. Breaks suddenly |
| PETG | Tough, bends a little | Parts that get hit | Strings, sticks hard to some beds |
| TPU | Like rubber | Rollers, bumpers, grips | Print slowly |
| Nylon, carbon-filled | Very strong | Gears, highly loaded parts | Must be dry. Filled ones wear out normal nozzles |

Start with PLA or PETG. They do most jobs.

## Settings that matter

| Setting | Start | For more strength |
|---|---|---|
| Layer height | 0.2 mm | Keep |
| Walls | 3 | 4 to 6. **Best trick** |
| Infill | 20% | 30 to 40% |
| Top and bottom | 4 layers | 5 |

More walls help more than more infill. For high loads and TPU, see [stronger prints](#a/strong-prints).

## Direction

Put the part down so that:

1. A big flat side is on the bed.
2. Force goes **along** the layers, not pulling them apart.
3. Nothing hangs over more than about 45°. Otherwise it needs **supports**.

## Bad print?

| You see | Try |
|---|---|
| Does not stick | Clean the bed, nozzle closer, slower first layer |
| Corners lift up | Add a brim, keep cold air away |
| Strings | Dry the plastic, lower the heat a little |
| Layers split | A bit hotter, less fan |
| Part is shifted | Belt loose, or the nozzle hit the print |

!> Printers are hot. Let the nozzle cool down, and use fresh air.

## Plan for a broken part

- [ ] Each printed part has a spare at the event
- [ ] Files are in a shared folder, with the settings
- [ ] You know how long each part takes

=== onshape-first-part
title: Onshape from zero: your first part
level: Beginner
sum: Account, sketch, extrude, holes: a real bracket in half an hour
tags: onshape, cad, sketch, extrude, hole, bracket, beginner
find: how to use onshape; how to make a part in onshape; what is a sketch; what is an extrude; how to make holes in cad; how to export an stl; why is my sketch blue
related: cad-start, onshape-assembly, cad-fit, print-settings
src: Onshape education plans | https://www.onshape.com/en/education/plans
src: Onshape help, sketch tools | https://cad.onshape.com/help/Content/sketch-tools.htm
src: Onshape help, constraints and their colours | https://cad.onshape.com/help/Content/constraints.htm
src: Onshape help, extrude | https://cad.onshape.com/help/Content/extrude.htm
src: Onshape help, hole | https://cad.onshape.com/help/Content/hole.htm
src: Onshape help, exporting files | https://cad.onshape.com/help/Content/File/exporting_files.htm
---
You will draw a small bracket with two screw holes. Almost every robot part is made with the same four steps.

```flow
Sketch: flat shape -> Sizes: until it is black -> Extrude: make it thick -> Holes
```

## What you need

- A computer with a browser. Nothing to install.
- A free account. Choose the **Student** plan if you are a student and the **Educator** plan if you are a mentor. Both are free, and files made with them are not public.
- A ruler or caliper.

> Under 13? Onshape asks for consent from an adult. Do this step with your mentor or a parent.

## Make the bracket

{{fig:cad-sketch}}

1. Create a new **document**. It opens with a **Part Studio** (for parts) and an **Assembly** (for putting parts together). Stay in the Part Studio.
2. Set the units to millimetres. Most FTC kits are metric.
3. Click **Sketch** and choose the **Top** plane.
4. Draw a **centre point rectangle** from the middle. Now the part sits in the centre, and mirroring is easy later.
5. Use the **dimension** tool: 40 mm wide, 24 mm high.
6. Put two **points** on the middle line, 24 mm apart, the same distance from the centre.
7. Finish the sketch. Click **Extrude**, type **New**, depth 3 mm.
8. Click **Hole**. Pick your two points. Choose **Clearance** for the hole type and the screw you use, for example M4. Let it go **through all**.
9. Right-click the part, set a **material**, and give it a real name: `sensor-bracket`.

Why 24 mm? goBILDA parts use 4 mm holes on an 8 mm grid, and 24 is three steps of 8. For another kit, use that kit's spacing.

## Read the colours

| Lines are | It means | Do this |
|---|---|---|
| Blue | Something can still move | Add a size or a rule, such as "these are equal" |
| Black | Fully defined | Good. Go on |
| Red | Two sizes or rules fight | Delete the last one you added |

Pull a corner with the mouse. If it moves, the sketch is not finished.

## Change it later

Double-click the sketch in the list on the left and change 40 to 56. The part follows. That is why we draw with sizes and not by eye.

## Get it out of Onshape

| You want to | Export |
|---|---|
| 3D print it | Right-click the part, **Export**, 3MF or STL. For STL choose millimetres |
| Laser or CNC cut it | Right-click the flat **face**, export as **DXF** |
| Send it to another CAD program | **STEP** |

## Test it

- [ ] All sketch lines are black
- [ ] The measure tool says 24 mm between the holes
- [ ] Print the drawing on paper at 100 percent, or print the part, and hold it on the real thing

## Common mistakes

- Sizes typed in inches when the document is in millimetres. Check the number after you type it.
- One giant sketch for everything. Two simple ones are easier to fix.
- Holes drawn as circles with a guessed size. The Hole tool knows the screw sizes. For 3D printed holes also read [Parts that really fit](#a/cad-fit).

=== onshape-assembly
title: Assemblies and moving joints
level: Beginner
sum: Put parts together, make them move, and stop them where the real ones stop
tags: assembly, mate, joint, onshape, revolute, slider, limits, gear relation
find: how to put parts together in onshape; what is a mate; how to make an arm move in cad; how to make a slide in cad; my parts fly away; how to set limits
related: onshape-first-part, cad-kit-parts, cad-check, arm-basics
src: Onshape help, mates | https://cad.onshape.com/help/Content/mate.htm
src: Onshape help, insert parts | https://cad.onshape.com/help/Content/Assembly/insert_parts_and_assemblies.htm
src: Onshape help, gear relation | https://cad.onshape.com/help/Content/materelation-gear.htm
---
An **assembly** is where parts meet. A **mate** is the joint between two of them. It says how they may move.

{{fig:cad-mates}}

## What you need

- Two parts. A plate and an arm are enough.
- Five minutes to think: does the real thing turn, slide, or stay?

## Pick the mate

| On the robot | Mate |
|---|---|
| Bracket screwed to a channel | Fastened |
| Arm on a shaft, wheel, hinge | Revolute |
| Linear slide | Slider |
| Shaft that can turn and slide in a bearing | Cylindrical |

In Onshape **one** mate between two parts is usually enough. You do not need three.

## Build it

1. Open the Assembly tab. Click **Insert** and choose your parts.
2. Right-click the first part and choose **Fix**. It is now your ground. Without it, everything floats.
3. Click **Mate** (or press `M`). Choose the type.
4. Click the centre of a round edge on part one, then on part two. The parts jump together.
5. Wrong way round? Use the button that flips the axis.
6. Press **Animate** in the mate window to see the movement.

## Set the limits

A real arm stops. Open the mate, tick **Limits**, and type the smallest and largest angle or distance. Now you cannot drag it into a place that does not exist.

This matters for the rules too. R105 wants something **physical** that stops your robot from getting too big. The limit in CAD is only a drawing of that stop. You still have to build the stop.

## Gears that turn together

1. Give each gear a Revolute mate.
2. Add a **Gear relation** and click both mates.
3. The ratio is the teeth of the driving gear divided by the teeth of the driven gear. 20 driving 40 is `0.5`.
4. They turn the same way? Tick reverse.

## Keep it tidy

- One sub-assembly for each mechanism: `drive`, `intake`, `lift`. Then put them in `robot`.
- Name important mates: `arm pivot`, not `Revolute 14`.
- A red mate means two mates fight. Remove the newest one first.

## Test it

- [ ] Pull each part with the mouse. Only the right ones move
- [ ] Every moving part stops at its limit
- [ ] Open the robot fully and [check the size](#a/cad-check)

## Common mistakes

- No fixed part.
- Mating to an edge that disappears when you change the part. Holes and shafts are safer.
- Fastening something that should turn, so nobody sees that it hits the battery.

=== cad-kit-parts
title: Put goBILDA and REV parts in your CAD
level: Beginner
sum: Use the maker's own files, and stop drawing motors by hand
tags: step, import, gobilda, rev robotics, parts library, onshape, cad
find: where to download gobilda cad; rev robotics step file; how to import a step file into onshape; ftc parts library; cad model of a motor; how to add screws in onshape
related: cad-start, onshape-assembly, cad-drivetrain, robot-parts
src: Onshape for FIRST teams, with the FTC Parts Library | https://www.onshape.com/en/education/robotics
src: Onshape, importing standard file formats | https://www.onshape.com/en/resource-center/tech-tips/import-file-formats-step-parasolid-stl-dxf-dwg-pdf
src: Onshape help, standard content | https://cad.onshape.com/help/Content/Assembly/standard_content.htm
src: Game Manual 0, getting parts | https://gm0.org/en/latest/docs/design-skills/cad.html
---
Never draw a motor. The makers give you exact models for free.

## Three ways to get a part

| Way | Best for |
|---|---|
| **FTC Parts Library** in Onshape | Most common parts. Linked on Onshape's page for FIRST teams |
| **STEP file** from the product page | One special part. Works in every CAD program |
| **Onshape link** on a REV product page | REV parts, opens straight in Onshape |

## Import a STEP file

1. Open the part on the maker's shop page. Look for **STEP File**. goBILDA gives it as a zip.
2. Check the part number on the page and on your real part. They must match.
3. Unzip it.
4. In your Onshape document, press the **plus** at the bottom left and choose import. You can also drop files on the Documents page.
5. Wait for the new tab. Open it and measure one thing you know, such as the shaft. That shows the size came in right.
6. Go to your assembly, click **Insert**, and pick the part.

> An imported part has no steps you can edit, only the shape. That is fine. You buy it, you do not make it.

## Screws and nuts

Do not download them. In an assembly, Insert has a tab called **Standard content** with bolts, nuts and washers. The auto-size button picks a size from the hole you click.

You do not need every screw. Put them where something could hit the head, and where a tool must fit.

## Build your own shelf

Make one document called `kit parts`. Put in the motors, wheels, hubs, channel and hub plates that your team **really owns**. Everyone inserts from there. The model then uses the same parts as your cupboard.

## Two kits, one robot

| Kit | Frame | Usual screw | Chain |
|---|---|---|---|
| goBILDA | Channel with 4 mm holes on an 8 mm grid | M4 | 8 mm pitch |
| REV | 15 mm extrusion, parts slide along the slot | M3 | #25 |

The chains do not mix. A sprocket for one does not fit the other. If you join the kits, draw the adapter plate first and check both hole patterns.

## Test it

- [ ] The part number in CAD is the part number on your shelf
- [ ] The motor shaft goes through the hole and does not touch
- [ ] The document still opens quickly. If not, use simpler models for small parts

## Common mistakes

- A file from an unknown website with the wrong size. Use the maker's own file first.
- A model of the motor with the wrong gearbox. The length changes with the ratio.
- Sharing a maker's file as your own work. Say where it comes from.

=== cad-plate
title: Design a plate with lightening holes
level: Intermediate
sum: Holes first, struts second, corners round: a side plate you can cut
tags: plate, lightening, pocketing, weight, side plate, dxf, laser, cnc
find: how to make a lighter plate; what is pocketing; how to do lightening holes; how thick should a plate be; how to design a side plate; cheese holes
related: cad-check, cad-drivetrain, materials, onshape-first-part
src: Game Manual 0, pocketing guide | https://gm0.org/en/latest/docs/design-skills/cad-tutorials.html
src: Onshape, DXF files | https://www.onshape.com/en/resource-center/tech-tips/tech-tip-importing-and-exporting-dxf-files
src: BIOBUZZ Competition Manual TU15, R104, R201 and R302 | https://ftc-resources.firstinspires.org/ftc/game/manual
---
There is no weight limit for the robot (R104). But a lighter robot speeds up faster and is kinder to the battery. Cutting away metal you do not need is called **pocketing** or lightening.

{{img:our-plates|Cut plates on our own robot.}}

## Holes come first

Lightening is the **last** step. A plate has a job. Do the job first.

1. Draw the outline, a little bigger than you think.
2. Place the **bearing holes** and **motor holes**. Everything else depends on them.
3. Place the screw holes on your kit's spacing.
4. Add slots where a chain or belt must be tightened.
5. Put the plate in the assembly. Does it all fit? Only then go on.

## Now take metal away

{{fig:cad-pocket}}

1. Choose **one** number for how wide the leftover metal is. Make it a **variable** in Onshape, for example `strut`. Then you can change the whole plate in one place.
2. Draw a helper circle around every hole. Its radius is the hole radius plus `strut`. Nothing inside that circle may be cut.
3. Keep the same band along the outside edge.
4. Join the circles with straight struts. Triangles are stiff. Long thin boxes bend.
5. Cut the leftover shapes.
6. **Round every inside corner.** Sharp corners are where cracks start, and a round tool cannot cut them anyway.

## How much?

There is no magic number. It depends on the material, the thickness and the hits it takes.

| Plate | Take away |
|---|---|
| Drivetrain, bumped by others | A little |
| Tower or arm, only its own weight | More |
| Small bracket | Nothing. It is not worth it |

If you are not sure how wide a strut should be, make it wider. You can cut again later. You cannot add metal.

## Send it out

Right-click the flat face and export a **DXF**. Tell the workshop the material, the thickness, the units and how many you need. [Get a plate cut](#a/cut-service) has a note you can copy.

## Test it

- [ ] Print the plate on paper at 100 percent. Lay it on the real motor and bearings
- [ ] Every screw hole has metal all around it
- [ ] Twist a cardboard or 3D printed copy by hand. Where does it bend?
- [ ] No sharp edges or points on the finished part (R201)

## Common mistakes

- Pocketing first, and then a new screw hole lands in the air.
- Struts that end at nothing. Every strut goes from hole to hole or to the edge.
- Forgetting that a wire, a tie or a sensor wants to be fixed there too.

=== cad-power
title: Gears, belts and chains in CAD
level: Intermediate
sum: Work out the centre distance once, and it runs the first time
tags: centre distance, center distance, gear, belt, chain, gearbox, module, pitch, reduction
find: how far apart should gears be; how to calculate belt length; center to center distance; how to design a gearbox; what is module; how to calculate chain length; two stage gearbox
related: chain-belt, gear-ratio, bearings-shafts, cad-plate
tools: gear-calc
src: REV, gears and spacing | https://docs.revrobotics.com/duo-build/motion/gears/gears-advanced
src: REV, timing belts and pulleys | https://docs.revrobotics.com/duo-build/motion/timing-belts-and-pulleys
src: REV, sprockets and chain | https://docs.revrobotics.com/duo-build/motion/sprockets-and-chain/sprockets-and-chain-advanced
src: Game Manual 0, belt calculator | https://gm0.org/en/latest/docs/common-mechanisms/power-transmission/belt.html
src: Game Manual 0, chain | https://gm0.org/en/latest/docs/common-mechanisms/power-transmission/chain.html
---
Not sure whether to use gears, a belt or a chain? Read [Chains, belts and gears](#a/chain-belt) first. This page is about drawing them so they really run.

The one number that matters is the **centre distance**: from the middle of one shaft to the middle of the next.

{{fig:cad-centre}}

## Gears

**Module** is the tooth size. Two gears only work together if the module is the same. It is on the product page.

`centre distance = module × (teeth A + teeth B) ÷ 2`

Example from REV's own page: 60 and 72 teeth, module 0.75.
`0.75 × (60 + 72) ÷ 2 = 49.5 mm`

- REV plastic gears are module 0.75. REV metal gears are 0.8. REV says not to mix them.
- Too far apart, and the teeth skip. Too close, and they grind.

## Belts

**Pitch** is the distance from tooth to tooth. Belts come in fixed lengths, so start with the belt you can buy.

Two pulleys of the **same** size:
`centre distance = pitch × (belt teeth − pulley teeth) ÷ 2`

Example: 3 mm pitch, 88 tooth belt, two 24 tooth pulleys.
`3 × (88 − 24) ÷ 2 = 96 mm`

Pulleys of different sizes need a longer formula. Use the calculator on the Game Manual 0 page in the sources.

## Chains

Two sprockets of the **same** size:
`links = 2 × centre distance ÷ pitch + sprocket teeth`

Example: 8 mm chain, 96 mm apart, 16 teeth each.
`2 × 96 ÷ 8 + 16 = 40 links`

- Want an even number of links. Inside and outside links take turns, so an odd number does not close without a special link.
- Chain gets longer with use. Draw a **slot** for the motor, or a tensioner.

> On goBILDA's 8 mm hole grid, 8 mm chain and the usual 3 mm and 5 mm belts can land exactly on the holes. Check the numbers for your sizes anyway.

## A gearbox, step by step

1. Decide the reduction. `teeth of the driven gear ÷ teeth of the driving gear`. 20 to 60 is 3 to 1: three times slower, about three times stronger.
2. More than one pair? **Multiply**. 3 to 1 and then 2 to 1 is 6 to 1.
3. In a sketch, draw one circle for each gear at its pitch size. `pitch diameter = module × teeth`. Make the circles **touch**. That is your centre distance, drawn.
4. Put a bearing hole at each centre, on **two** plates. Every shaft needs two supports.
5. Add spacers so gears cannot slide along the shaft.
6. Add the screws and posts that hold the plates apart. Keep them away from the gears.
7. In the assembly, give each gear a Revolute mate and a [gear relation](#a/onshape-assembly).

The rules call a single speed gearbox that you buy fine (R303). The inside of a motor may not be changed. R504 lists the few things you may touch, such as the mounting bracket, the output shaft and the pinion gear.

## Test it

- [ ] The formula and the CAD measure give the same number
- [ ] The belt or chain length is one you can really buy or make
- [ ] At least a quarter of each pulley or sprocket is wrapped. Half is better
- [ ] Print the plates first, turn everything by hand, then cut metal

## Common mistakes

- Using the outside diameter of a gear and not the pitch diameter.
- Mixing 5 mm and 3 mm pitch, or module 0.75 and 0.8.
- No way to take the belt off without taking the robot apart.

=== cad-drivetrain
title: Draw a full drivetrain, start to finish
level: Intermediate
sum: Four wheels, four motors, one frame: the order that works
tags: drivetrain, chassis, mecanum, cad, wheelbase, frame, ground clearance
find: how to design a drivetrain in cad; how to make a chassis in onshape; how to cad a mecanum drive; how wide should my robot be; ground clearance; where to put the battery
related: drivetrain-types, mecanum-drive, cad-plate, cad-power, weight-balance
src: Game Manual 0, drivetrain in an hour | https://gm0.org/en/latest/docs/design-skills/cad-tutorials.html
src: Game Manual 0, drivetrains | https://gm0.org/en/latest/docs/common-mechanisms/drivetrains/index.html
src: BIOBUZZ Competition Manual TU15, R102, R503 and R606 | https://ftc-resources.firstinspires.org/ftc/game/manual
---
Pick the type first with [Choose a drivetrain](#a/drivetrain-types). This guide draws a simple one: four wheels, four motors, a frame of plates or channel.

{{fig:cad-base}}

## What you need

- CAD models of your real wheels, motors, bearings and frame parts. See [kit parts](#a/cad-kit-parts).
- These answers, on paper:

| Question | Why |
|---|---|
| Which wheels, how wide? | Sets the space between the plates |
| Motor straight on the wheel, or belt, chain, gears? | Sets where the motor sits |
| How wide must the intake be? | Sets the space in the middle |
| What lies on the field that you drive over? | Sets the height under the robot |

## The steps

1. **Draw the box.** An 18 inch square on the floor (R102). Make your frame clearly smaller. Screw heads, wires and signs stick out.
2. **One side, one sketch.** Draw the side of the robot: floor line, two wheel circles that touch it, motor shafts. Wheels far apart front to back are steadier. Close together turns easier.
3. **Height under the frame.** On a flat field Game Manual 0 suggests about a quarter to half an inch, because the wheels sink into the soft tiles. Only wheels should touch the floor.
4. **Make the inside plate.** Bearing holes, motor holes, holes for the beams.
5. **Copy it for the outside plate.** Same bearing holes, no motor holes. Now every wheel shaft has two supports.
6. **Fill the side.** Wheels, shafts, spacers, bearings, belts. Leave a small gap between the wheel and the plates. Spacers keep it.
7. **Mirror the side.** Do not draw it twice. With mecanum wheels, **do not just mirror the wheels**: use the maker's left and right wheels and check the [X shape from above](#a/mecanum-drive).
8. **Join the sides** with at least two beams, front and back, so the frame cannot fold into a diamond.
9. **Put in the heavy and awkward things now:** battery low and near the middle, hubs, main switch, wires. You must be able to swap the battery fast. Inspectors must be able to see the fuses and the lights on the hub (R606).

## Count your motors

You may use 8 motors in total (R503). Four for driving leaves four for everything else.

## Test it

- [ ] The outside size is inside 18 inches with the screws and signs on
- [ ] All four wheels touch one flat plane
- [ ] A hand with a tool reaches every wheel and motor screw
- [ ] [No parts hit each other](#a/cad-check)
- [ ] Build one side first. Spin the wheels by hand before you make the second

## Common mistakes

- A frame of exactly 18 inches. Then you add one screw.
- Wheel shafts held on one side only. They bend.
- Everything is drawn and there is no place for the Control Hub.
- Motor wires that point straight into the floor.

=== cad-check
title: Check for hits, size and weight in CAD
level: Intermediate
sum: Ten minutes of checking before you cut anything
tags: interference, collision, mass, centre of mass, size, sizing, onshape, inspection
find: how to check if parts collide in cad; interference detection onshape; how heavy is my robot in cad; how to check the 18 inch cube; expansion limit; center of mass in onshape
related: cad-drivetrain, onshape-assembly, weight-balance, inspection
src: Onshape help, interference detection | https://cad.onshape.com/help/Content/View/interference_detection.htm
src: Onshape help, mass properties | https://cad.onshape.com/help/Content/massprops-asmb.htm
src: Onshape help, materials | https://cad.onshape.com/help/Content/PartStudio/customizing_part_materials.htm
src: BIOBUZZ Competition Manual TU15, R102 to R105 | https://ftc-resources.firstinspires.org/ftc/game/manual
---
CAD lets two pieces of metal be in the same place. The real world does not. Check before you order.

## 1. Do parts hit each other?

1. Open the assembly. At the **bottom right**, open the analysis tools and choose **Interference detection**.
2. Drag a box around the parts you want to check.
3. Hits are shown in **red**, with a list of the parts.
4. Now move the arm or lift to its other end and check **again**. Do it in the middle too. This tool only sees the position you are in.

Some hits are normal, such as a screw drawn a little bigger than its thread. Look at each one. Do not just ignore the list.

## 2. Does it fit the size rules?

{{fig:cad-size}}

| When | Limit | Rule |
|---|---|---|
| Start of the match | 18 × 18 × 18 inches, everything inside, not leaning on the sizing box | R102, R103 |
| After the start | 18 × 24 inches on the floor, 29 inches high | R105 |

1. Draw two see-through boxes with these sizes in their own Part Studio.
2. Put them in the robot assembly, on the floor.
3. Fold the robot to its start position. Is anything outside the small box?
4. Open **everything** at the same time, as far as it can physically go. Is anything outside the big box?

!> A limit in your code does not count. The robot must be **physically** unable to go past the size (R105). If two arms can open to both sides at once, both count together.

A SCORING ELEMENT that you pre-load may stick out of the start box (R102).

## 3. How heavy is it, and where?

1. Give every part a **material**. Parts with no material are left out of the sum.
2. Bought parts are hollow or wrong inside in many models. Weigh the real one and type the weight in with **override**.
3. Click the small scale at the bottom right: **Mass properties**.
4. Read the mass and the **centre of mass**. Onshape marks the spot on the model.

You want that spot low and between the wheels. Check it with the lift up as well. More in [weight and balance](#a/weight-balance).

There is no weight limit (R104). The number is for you: battery, speed and tipping.

## 4. Can a human build it?

- [ ] A screwdriver reaches each screw in a straight line
- [ ] The battery comes out without tools
- [ ] You can plug in every cable
- [ ] The main switch can be reached from outside

## Test it for real

CAD is a promise, not a proof. Weigh the finished robot and compare. Build a cardboard or wood box with the inside size of the limit and put the robot in it, long before the event.

## Common mistakes

- Checking only the start position.
- Forgetting tubing, ties and wires. They count for the size.
- Trusting a weight when half of the parts have no material.

=== cad-team
title: Drawings, parts lists and CAD as a team
level: Beginner
sum: Many people, one model, no lost work, and paper the workshop can use
tags: drawing, bill of materials, bom, sharing, version, branch, teamwork, onshape
find: how to share onshape with my team; how to make a drawing for a workshop; what is a bom; how to make a parts list; how do two people work on one cad; how to go back to an old version; numbering parts
related: cad-start, cad-check, git-team, engineering-notebook
src: Onshape help, share documents | https://cad.onshape.com/help/Content/Collaboration/share_documents.htm
src: Onshape help, versions and branches | https://cad.onshape.com/help/Content/versionmanager.htm
src: Onshape help, bill of materials | https://cad.onshape.com/help/Content/Assembly/bill_of_material.htm
src: Onshape help, drawings | https://cad.onshape.com/help/Content/drawings.htm
---
A robot in CAD is only useful if the whole team finds the right file, and the person with the drill can read it.

## Share it

1. Each person uses their **own** account. Never share one login.
2. Press **Share** and add teammates. Give **edit** to those who design and **view** to the rest.
3. Let a mentor own the document, or make sure one can edit it. Then the robot stays when someone leaves the team.

!> **Link sharing** lets anyone who has the link look at the file, even without an account. **Public** lets every Onshape user look and copy. Think first: is there a name, phone number or address in the file?

## One robot, many hands

| Person | Owns |
|---|---|
| CAD lead | The `robot` assembly. Only this person moves big things |
| Drivetrain | `drive` |
| Mechanism people | One sub-assembly each |

Agree on the borders on day one: which holes, which space, which side. Write it on the wall.

## Names and numbers

Simple and always the same, for example `INT-03 roller plate left, 4 mm polycarbonate, make 2`. The code says the mechanism, the number, what it is, the material and how many.

## Save a moment: versions

A **version** is a photo of the whole document that nobody can change.

- Make one before each big change and before each order. Name it: `v4, sent to laser, 12 plates`.
- Want to try a wild idea? Make a **branch**. The main robot stays safe. If the idea is good, merge it.

It is the same idea as [Git for code](#a/git-team).

## The parts list

Onshape makes a **bill of materials** (BOM) from the assembly by itself. Open it at the side of the assembly.

1. Add columns you need: material, where to buy, who makes it.
2. Compare the numbers with your cupboard before you order.
3. Keep it for judging. It shows planning.

## A drawing for the workshop

A cutter or a mentor with a drill needs paper, not a 3D file.

1. Right-click the part and create a **drawing**.
2. Put in the front view, and a side view for the thickness.
3. Add sizes: outside, hole positions **from one corner**, hole diameters.
4. Write in the corner: part name, material, thickness, **how many**, units, date, version.
5. Say which sizes are important: "bearing hole: test fit first".
6. Export a PDF.

## Test it

- [ ] Someone who did not design the part makes it from the drawing, with no questions
- [ ] The drawing has units and a version on it
- [ ] The number of parts in the BOM is the number on the table

## Common mistakes

- `final`, `final2`, `final_real`. Use versions.
- The real robot is changed and the CAD is not. Fix it the same day.
- Sending a file to be cut, then changing it, and nobody knows which one was made.
