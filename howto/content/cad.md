=== cad-start
title: Start with CAD
level: Beginner
sum: Pick a free program, use ready parts and design in the right order
tags: cad, onshape, fusion, design, assembly
find: which cad program should I use; how to start with cad; is onshape free for ftc; how to design a robot in cad; where to get cad parts for ftc
related: cad-fit, print-settings, robot-parts, drivetrain-types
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

REV, goBILDA and others give CAD files of their parts on the product pages. Download the STEP file. Never measure a motor by hand if the maker has a file.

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

A heat-set insert is a small brass nut that you melt in with a soldering iron. Work with an adult, in fresh air.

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

More walls help more than more infill.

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
