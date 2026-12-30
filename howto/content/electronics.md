=== crimping
title: Crimp a connector that never falls off
level: Intermediate
sum: Right wire, right metal contact, right tool, then the pull test
tags: crimp, jst vh, jst ph, xt30, anderson powerpole, connector, wire size, awg, dupont
find: how to crimp a wire; which connector does the control hub use; how to make a motor cable; what is jst; what wire size for motors; should I solder before crimping; connector falls off
related: soldering, wiring-plan, broken-wire, hub-ports
src: REV, JST VH motor power connector | https://docs.revrobotics.com/duo-control/control-system-overview/cables-and-connectors/jst-vh-motor-power
src: REV, JST PH sensor connector | https://docs.revrobotics.com/duo-control/control-system-overview/cables-and-connectors/jst-ph-sensors-and-rs485
src: Game Manual 0, connectors and wires | https://gm0.org/en/latest/docs/power-and-electronics/connectors-and-wires.html
src: Game Manual 0, wiring | https://gm0.org/en/latest/docs/power-and-electronics/wiring.html
src: SparkFun, working with wire | https://learn.sparkfun.com/tutorials/working-with-wire/all
src: BIOBUZZ Competition Manual TU15, R504, R609 and R610 | https://ftc-resources.firstinspires.org/ftc/game/manual
---
A crimp is a small metal sleeve pressed around a wire, so hard that they become one piece. A good one survives years of shaking. A bad one works on Friday and fails on Saturday.

**First question: do you have to?** REV says to use ready-made cables in most cases, because a factory makes better crimps. Buy the right length if you can. Learn to crimp for repairs and odd lengths.

!> Switch off and take the battery **out** before you touch any connector. Never work on both battery wires at the same time. Glasses on when you cut wire, because small ends fly.

## Which connector is it?

| Connector | Where | How it is made |
|---|---|---|
| **XT30** | Battery, switch, hub power | **Soldered**, not crimped |
| **JST VH** (2 pins, small latch) | Motor power on the hub | Crimped |
| **JST PH** (4 pins, small) | Encoder, I2C, analog, digital | Crimped |
| **JST PH** (3 pins) | RS485 between two hubs | Crimped |
| **Dupont** (3 pins in a row) | Servos | Crimped |
| **Bullet, 3.5 mm** | goBILDA Yellow Jacket motors | Soldered |
| **Anderson Powerpole** | Some batteries and motors | Crimped, with its own tool |

## Wire size

A smaller AWG number is a **thicker** wire. The manual sets the thinnest you may use (R609):

| Use | Thinnest wire allowed |
|---|---|
| 12 V main power, motors, fuse of 11 to 20 A | 18 AWG |
| TETRIX MAX and REV Core Hex motors | 22 AWG |
| Servos, LEDs, fuse up to 10 A | 22 AWG |
| Signals: I2C, digital, analog, encoder, RS485 | 28 AWG |

- Wires that came with a legal part are fine as they are.
- Two thin wires side by side do **not** count as one thick wire.
- 12 V and 5 V power wires have fixed colours (R610). Plus: red, yellow, white, brown, or black with a stripe. Minus: black or blue.
- The wire must also fit the contact. REV lists 16 to 22 AWG for JST VH and 24 to 32 AWG for JST PH.

You may shorten motor wires and put connectors on them (R504). You may not open the motor.

## What you need

- Stranded wire of the right size (many thin threads, not one stiff one)
- The matching metal contacts and plastic housing
- A crimp tool made for **that** contact
- Wire strippers. Not a knife, not your teeth
- A mentor for the first few

## Steps

{{fig:el-crimp}}

1. Practise on scrap wire first. Make five.
2. Strip only as much as the **front** wings need. The back wings must grip the plastic coat.
3. Look at the threads. Did you cut some off? Start again.
4. Twist the threads a little. **Do not solder them.** Solder slowly creeps under pressure, and the crimp goes loose and hot.
5. Put the contact in the slot of the tool that fits your wire size.
6. Push the wire in and squeeze until the tool opens by itself.
7. Check it against the drawing.
8. **Pull test:** pull firmly. If it moves, cut it off and do it again.
9. Push the contact into the housing until it clicks. Pull again.

## Which hole does each wire go in?

Never guess, and never trust only the colour. Put a working cable beside yours and copy it, hole by hole, with the latch on the same side. Then check it with a [multimeter](#a/multimeter) **before** you plug it in. A swapped plus and minus can kill a sensor.

## Pull it out the right way

- Hold the **plastic plug**. Never pull on the wire.
- JST VH has a small latch. Press it first.
- JST PH holds only by friction, and it goes in one way. If you need force, it is the wrong way round.

## Test it

- [ ] Every contact passes the pull test
- [ ] No bare thread sticks out
- [ ] The meter beeps from end to end on each wire
- [ ] The meter does **not** beep between two different wires

## Common mistakes

- Using pliers. It looks crimped. It is not.
- The back wings hold bare wire, or the front wings hold plastic.
- Cheap copies of Powerpole. Game Manual 0 warns that they are often unreliable.

=== soldering
title: Solder and heat shrink, safely
level: Intermediate
sum: Join two wires that stay joined, without a burn
tags: solder, soldering iron, heat shrink, xt30, splice, flux, lead free
find: how to solder; how to join two wires; how to use heat shrink; what temperature for soldering; what is a cold joint; is solder toxic; how to solder an xt30
related: crimping, workshop-safety, multimeter, wiring-plan
src: FIRST Safety Manual, soldering | https://www.firstinspires.org/hubfs/web/program/all/safety-manual.pdf
src: Adafruit, guide to excellent soldering | https://learn.adafruit.com/adafruit-guide-excellent-soldering/preparation
src: FTC Docs, robot wiring guide | https://ftc-docs.firstinspires.org/en/latest/robot_building/wiring_guide/wiring-guide.html
src: NHS, burns and scalds | https://www.nhs.uk/conditions/burns-and-scalds/
src: BIOBUZZ Competition Manual TU15, E507, R601 and R609 | https://ftc-resources.firstinspires.org/ftc/game/manual
---
Solder is a soft metal that melts and joins wires. On a robot you need it for XT30 plugs, bullet plugs and for making a wire longer.

## Safety first

!> A mentor or another trained adult stays with you the whole time. The tip is hotter than an oven and it looks the same hot or cold.

- [ ] Safety glasses on
- [ ] Fresh air, or a small fan or filter that pulls the smoke **away** from your face
- [ ] Cotton clothes that cover your arms and legs, hair tied back
- [ ] A surface that cannot burn. The iron sits in its **stand**, never on the table
- [ ] Lead-free solder. FIRST strongly recommends it, and lead is on the list of hazardous materials (R202)
- [ ] No food or drink here. Wash your hands with soap after
- [ ] The part has no power. For a robot, the battery is out

**Burnt?** Hold it under cool running water for 20 minutes, straight away, and tell the mentor.

## What you need

- An iron with temperature control
- Lead-free solder with flux inside, made for **electronics**. Not plumber's solder
- A damp sponge or brass wool
- Something that holds the wire: a clip stand or a small vice
- Heat shrink tube, a bit wider than the joint, and a small heat gun

## Join two wires

{{fig:el-solder}}

1. Cut a piece of heat shrink and **slide it onto one wire now**. Push it far away from the heat. Everybody forgets this once.
2. Strip about 10 mm from both ends. Twist the threads.
3. Lay the ends side by side, or twist them together. Clamp them so that they cannot move.
4. Heat the iron. Adafruit suggests about 400 °C for lead-free solder. Follow the label on yours.
5. Wipe the tip on the sponge. Melt a little solder on it, so that it shines.
6. Hold the tip under the joint. Heat the **wire**, not the solder.
7. After a second or two, touch the solder to the **wire**. It flows in by itself.
8. Take the solder away, then the iron. Do not move the joint until it is solid.
9. Let it cool. Pull on it. Look at it.
10. Slide the heat shrink over the middle. Warm it all around until it is tight.

## Good or bad?

| You see | It means |
|---|---|
| Smooth, solder soaked into the threads | Good |
| A ball that sits on top | The wire was too cold. Heat again |
| Lumpy, cracked | It moved while it cooled. Heat again |
| A sharp spike | Iron taken away too slowly or too cold |
| Melted wire coat | Too long. Cut it off and start again |

Lead-free solder looks a bit less shiny than old solder. That is normal.

## XT30 plugs

- Put the plug into a matching plug while you solder. It keeps the pins straight and takes heat away.
- Solder **one** wire, cover it with heat shrink, let it cool. Only then the second.
- Look at the plus and minus marks on the plastic. Check twice.
- **On a battery, pull the fuse out first**, and ask an adult to do it. The wires of a battery are never "off". If the two bare ends touch, there is a big spark. The rules allow you to change the plug on a battery (R601), and nothing else inside.

## Solder or crimp?

| Solder | Crimp |
|---|---|
| Two wires joined in the middle | Wire into a plug |
| XT30 and bullet plugs | JST and Dupont plugs |
| Stiff joint. It breaks if it is bent often | Handles shaking better |

So tie down the wire on both sides of a soldered joint. Never put one where the wire bends.

## At the event

An electric soldering iron or gun is allowed, no other kind (E507). Ask where you may use it.

## Test it

- [ ] The joint survives a firm pull
- [ ] No bare metal is visible
- [ ] The meter beeps along the wire and not across to the next one

## Common mistakes

- Solder carried on the tip of the iron to the joint. The flux is gone and it will not stick.
- Tape instead of heat shrink. Tape gets warm and slides off.
- A wire that is thinner than the rule allows. See the table in [crimping](#a/crimping).

=== multimeter
title: Use a multimeter in ten minutes
level: Beginner
sum: Volts, the beep test and ohms: three settings that find most faults
tags: multimeter, voltage, continuity, resistance, probe, test, battery, short circuit
find: how to use a multimeter; how to check if a wire is broken; how to measure battery voltage; what does OL mean; continuity test; how to check for a short; what does 1 mean on a multimeter
related: broken-wire, volts-amps, battery-test, power-wiring
src: SparkFun, how to use a multimeter | https://learn.sparkfun.com/tutorials/how-to-use-a-multimeter/all
src: FTC Docs, robot grounding | https://ftc-docs.firstinspires.org/en/latest/robot_building/best_practices/robot-grounding.html
src: BIOBUZZ Competition Manual TU15, R605 | https://ftc-resources.firstinspires.org/ftc/game/manual
---
A multimeter lets you **see** electricity. A cheap one is fine. You need only three of its settings.

!> Use it on the robot, never on a wall socket. A mentor is there the first few times. Never let the two metal tips touch each other on a battery.

## Set it up

1. Black lead into **COM**.
2. Red lead into the hole marked **V** (often V, Ω and mA together).
3. **Never** use the hole marked **10A** or 20A for these tests. With the lead there, the meter is like a plain wire and makes a short circuit.

{{fig:el-meter}}

## 1. Volts: is there power?

Power is **on**. Turn the knob to **V with a straight line** (DC). If your meter has numbers, choose **20**. That means "up to 20 volts", which is right for our 12 V battery.

1. Black tip on minus, red tip on plus.
2. Read the number.

| You read | It means |
|---|---|
| 12 to 14 | A battery with charge |
| A minus sign | The tips are swapped. Nothing is broken |
| 1 or OL | More volts than this setting can show |
| 0 on a battery | Often a blown fuse. See [batteries](#a/battery-test) |

A battery at rest tells you only a little. A weak one can still show 12 V. Test it under load.

**Where to measure:** the metal inside an XT30 plug is close together. An adult holds the plug, or use a small battery checker with an XT30 plug.

## 2. The beep: does it connect?

Power is **off** and the battery is **out**. Turn the knob to the sound waves sign.

1. Touch the tips together. It beeps. Good.
2. Put one tip on each end of a wire.

| It does | It means |
|---|---|
| Beep | Connected |
| No beep | Broken, or a tip does not touch metal |
| Beep between **plus and minus** | Maybe a short circuit. Do not plug in the battery. Ask a mentor |

A very short beep that stops can be normal on electronics: a small part fills up with charge.

## 3. Ohms: how much does it resist?

Power is **off**. Use Ω. The part must be **unplugged**, or you measure everything around it too.

You will use this for the frame test below, and to check a potentiometer: turn it, and the number should change smoothly.

## Is the frame free of electricity?

The robot frame must not carry current (R605). FTC Docs gives this test:

1. Take the battery out. Turn the main switch **on**.
2. Set the meter to Ω.
3. Red tip on the plus input of the switch. Black tip on bare metal of the frame.
4. It must show **more than 120 Ω**. Then do the same with the minus input.

Channel often has a coating that does not conduct. Touch a screw or a scratched spot, or you test the coating and not the frame.

## Never do this

- Ohms or beep on something that has power.
- Ohms on a **battery**. FTC Docs warns that it blows the fuse in the meter and can damage it.
- Measure amps across a battery.

## Test yourself

- [ ] Measure a battery, and say if the number is good
- [ ] Find the broken wire in a cable that a mentor prepared
- [ ] Do the frame test on your own robot and write the numbers down

## Common mistakes

- The red lead was left in the 10A hole by the last person. Look **every** time.
- Pushing the tips so deep into a plug that its metal bends open.
- Forgetting to switch it off. Then the meter's own battery is empty next time.

=== broken-wire
title: Find a broken wire
level: Beginner
sum: Swap one thing at a time and cut the problem in half
tags: broken wire, loose connection, troubleshooting, continuity, swap test, wiggle, intermittent
find: motor stopped working is it the wire; how to find a loose wire; sensor works sometimes; robot works then stops; is it the motor or the cable; encoder reads zero
related: multimeter, fix-motor, fix-encoder, fix-sensor, wiring-tidy
src: FTC Docs, robot wiring guide | https://ftc-docs.firstinspires.org/en/latest/robot_building/wiring_guide/wiring-guide.html
src: REV, loose XT30 ports | https://docs.revrobotics.com/duo-control/troubleshooting-the-control-system/expansion-hub-troubleshooting
src: SparkFun, how to use a multimeter | https://learn.sparkfun.com/tutorials/how-to-use-a-multimeter/all
---
A part stopped. Is it the part, the cable, the port or the code? Do not change four things at once. **Swap one thing**, look, and you know more every time.

```flow
Look -> Swap the port -> Swap the cable -> Swap the part -> Test the wire
```

!> Switch the robot off before you unplug or plug in a cable. Wheels off the ground when you test a motor.

## 1. Look, one minute

- Is the plug all the way in? Is it in the right port?
- Follow the wire with your finger. Is it flat, cut or shiny somewhere?
- Look at the places where wires really break: at the plug, at a sharp edge, at a joint that moves.
- Does only one thing fail, or everything on one hub? If it is everything, look at power and at the cable between the hubs.

## 2. The swap test

Say that the front left motor is dead. The front right one works.

{{fig:el-swap}}

| Swap this between the two | The fault moves to the other side? | Then |
|---|---|---|
| The ports on the hub | It stays with the motor | The port is fine. Go on |
| | It stays with the **port** | Port or configuration |
| The cables | It moves with the cable | **The cable is bad** |
| | It stays | Look at the motor |

Write down what you swap. Put it back after. The names in the configuration belong to the **ports**, so think about which name you are running.

## 3. The beep test

Battery out. Unplug the cable at **both** ends. Follow [the beep test](#a/multimeter).

1. Test each wire from end to end.
2. Then test each wire against its neighbours. No beep here.
3. **Wiggle it** while you listen. A wire that beeps and stops has a broken place inside. You can hear where it is.

A long cable made of two or three pieces? Test in the middle first. Now you know which half is bad. Go on like that.

## 4. It works sometimes

These are the hard ones. The cause is nearly always something that moves.

1. Put the value on the Driver Hub: an encoder, a sensor or the battery voltage.
2. Shake, bend and press **one** plug at a time, with the motors stopped.
3. Watch the number. When it jumps, you have found it.
4. Move the arm or lift by hand through its whole path. Same check.

## Loose XT30 on the hub

REV says the most common cause of a wobbly power plug is that the pins are pressed together. Each pin has four small fingers with a gap between them. A mentor can open the gap a little with a very thin blade, **with the battery out**. REV warns to be careful: too far, and the plug does not fit any more.

## Repair or replace?

| Fault | Do |
|---|---|
| Ready-made cable is broken | Take a new one. Cut the plug off the old one, so nobody uses it again |
| Broken at the plug | New [crimp](#a/crimping) |
| Cut in the middle, wire does not bend there | [Solder and heat shrink](#a/soldering) |
| Broke at a joint that moves | New wire **and** a better path, or it breaks again |

## Test it

- [ ] It works ten times in a row
- [ ] It still works while you shake the cable
- [ ] The fault is written down: what, where, why

## Common mistakes

- A new motor goes in, and it was the cable. Always swap first.
- The bad cable goes back in the box. It will come back at the event.
- Changing the code to "fix" a loose plug.

=== wiring-plan
title: Make a wiring plan and labels
level: Beginner
sum: One drawing, one table and labels on both ends
tags: wiring plan, diagram, labels, port list, strain relief, service loop, cable
find: how to make a wiring diagram; how to plan the wiring; how to label wires; what is a service loop; port map for robot; how far from the plug should the zip tie be
related: wiring-tidy, robot-config, hub-ports, crimping, inspection
src: FTC Docs, robot wiring guide | https://ftc-docs.firstinspires.org/en/latest/robot_building/wiring_guide/wiring-guide.html
src: BIOBUZZ Competition Manual TU15, R601 to R613 | https://ftc-resources.firstinspires.org/ftc/game/manual
---
[Wiring you can fix in two minutes](#a/wiring-tidy) shows how to lay the wires. This guide is about the **plan** that comes before, and the labels that save you in the pit.

## Step 1: the port table

Write this table together: the builder and the coder, at the same table. The names must be **exactly** the names in the robot configuration.

| Name in code | What | Hub | Port | Label | Wire |
|---|---|---|---|---|---|
| `leftFront` | Drive motor | Control | Motor 0 | LF | 18 AWG |
| `rightFront` | Drive motor | Control | Motor 1 | RF | 18 AWG |
| `lift` | Lift motor | Expansion | Motor 0 | LIFT | 18 AWG |
| `claw` | Servo | Control | Servo 0 | CLAW | 22 AWG |
| `liftStop` | Touch sensor | Expansion | Digital 0 and 1 | STOP | sensor cable |

This is an example. Use your own ports. Empty ports are worth writing down too: that is where a new sensor can go.

## Step 2: the drawing

{{fig:el-plan}}

1. Draw the robot from above, as a box.
2. Put in the big things: battery, switch, hubs, motors.
3. Draw **power** first, in red: battery, switch, hub, second hub.
4. Then draw motors, then servos and sensors, each in its own colour.
5. Mark every place where a wire crosses something that moves.
6. Take a photo. Put it in the pit box and in the notebook.

Rules to check on the drawing (TU15):

- [ ] One battery (R601) and one main switch (R603)
- [ ] Fuses and hub lights can be seen (R606)
- [ ] Sensors get power only from the hub that they plug into (R613)
- [ ] Nothing uses the frame as a wire (R605)

## Step 3: labels

- Label **both** ends, and also the port side of a hub that is hard to see.
- Short words: LF, RF, LIFT. The same as in the table.
- Fold a piece of tape over the wire like a small flag and write on it. Clear tape on top keeps the ink.
- One colour for each hub helps when you have two.

## Step 4: hold it

{{fig:el-relief}}

- **Strain relief:** fix the wire **1 to 2 inches** (3 to 5 cm) from the plug, with a little slack on the plug side. The tie takes the pull.
- **Service loop:** a loose loop where something moves or must be unplugged.
- **Plug to plug** on a longer servo cable: tape or clip the two plugs together. They pull apart easily.
- **Grommet:** a rubber ring in a hole in metal, so that the edge cannot cut the wire.
- Cut zip ties **flat**. A sharp end cuts hands and wires.
- Do not pull ties too tight, above all not around a battery.

## Test it

- [ ] A teammate who did not build it finds port, plug and motor in ten seconds, using only the plan
- [ ] The arm and lift move through their whole path, power off, and no wire gets tight
- [ ] Pull on every wire between two ties. No plug moves
- [ ] Plan, configuration and robot say the same thing

## Common mistakes

- The plan was made once and never changed. Write the date on it. A new motor means a new line today.
- Wires cut to the exact length. Leave enough to make a new plug twice.
- Everything in one thick bundle. Then you cannot take out one wire.

=== static-ground
title: Static and grounding
level: Intermediate
sum: Why a robot dies when it touches a wall, and five ways to stop it
tags: static, esd, grounding strap, ferrite, isolation, disconnect, shock
find: robot disconnects when it hits the wall; how to stop static; what is a grounding strap; can we ground the robot to the frame; what are ferrite chokes; can we spray anti static on the tiles
related: fix-disconnect, wiring-tidy, multimeter, hub-ports
src: FTC Docs, managing static electricity | https://ftc-docs.firstinspires.org/en/latest/hardware_and_software_configuration/configuring/managing_esd/managing-esd.html
src: FTC Docs, robot grounding | https://ftc-docs.firstinspires.org/en/latest/robot_building/best_practices/robot-grounding.html
src: BIOBUZZ Competition Manual TU15, R605 | https://ftc-resources.firstinspires.org/ftc/game/manual
---
Rub your socks on a carpet and touch a door handle: zap. A robot does the same. Its wheels rub on the tiles and the metal frame fills with charge. When it touches a wall or another robot, the charge jumps. If it jumps through your electronics, the hub can lose a sensor or the Wi-Fi.

Wheels that **slide**, for example when you turn or push, make more charge than wheels that roll.

## Is it static?

| Sign | Points to |
|---|---|
| It stops at the moment it touches something metal | Static |
| It is worse on dry, cold days | Static |
| The hub light restarts | [Power](#a/fix-battery) first |
| It stops when you hit a bump | [A loose plug](#a/broken-wire) |

## Five ways to stop it

{{fig:el-static}}

### 1. Put the electronics on plastic or wood

Mount the hubs on a thin sheet of wood or plastic, not on the metal frame.

### 2. Leave a gap

Static can jump more than **10 mm (3/8 in)** through the air. Keep bare metal of plugs further than that from the frame. The small 4-pin sensor plugs and servo plugs are the weak spots. No room? Cover the plug or the metal with electrical tape.

### 3. Cover the outside

Tape or plastic on the metal parts that touch walls and other robots.

### 4. Ferrite clips

A ferrite is a small ring that clips around a cable and blocks sudden jumps. Put them on USB, sensor, encoder and servo cables, near the hub.

### 5. An approved grounding strap

It joins the electronics and the frame through a **resistor**, so the charge can leak away slowly. Only these are legal this season (R605):

| Strap | Part number |
|---|---|
| AndyMark resistive grounding strap | am-4648a |
| REV resistive grounding strap | REV-31-1269 |
| Swyft grounding cable | SR-Ground-01 |

- One end plugs into an **XT30** plug of a ready-made part.
- The other end is screwed straight to the frame. Scratch off the coating under that screw, because the coating does not conduct.
- One is enough.

!> Never make your own strap and never connect the frame with plain wire. The resistor is what protects you if a 12 V wire touches the frame. A home-made one breaks R605.

## Camera on the right USB port

FTC Docs warns that static on the **USB 2.0** port of a Control Hub can cut the Wi-Fi. Plug a webcam into the **USB 3.0** port.

## What about the tiles?

Special spray on the tiles helps a lot. But only the **event host** may do that. Teams may not spray the field.

## Test it

- [ ] Do the [frame test](#a/multimeter/is-the-frame-free-of-electricity) with a meter: more than 120 Ω
- [ ] Every bare plug is more than 10 mm from metal, or covered
- [ ] Drive hard for two minutes on tiles, then touch the wall. Do it five times. Count the stops

## Common mistakes

- A hub screwed to channel with metal screws, metal to metal.
- A metal camera or sensor case that touches the frame. FTC Docs says that some cases are connected inside. Put plastic between them.
- Blaming static for everything. Do the shake test first.

=== battery-test
title: Test your batteries and keep a log
level: Beginner
sum: Find the weak battery at home, not in the finals
tags: battery, nimh, charger, voltage sag, log, fuse, internal resistance, charging
find: how to test a battery; which battery is weak; when to replace the battery; how to charge a nimh battery; charge at 0.9 or 1.8 amps; how long to charge; battery log; what voltage is too low
related: power-wiring, fix-battery, multimeter, event-day
src: FTC Docs, battery care, charging and fuses | https://ftc-docs.firstinspires.org/en/latest/tech_tips/tech-tips/tech-tip-battery-care/tech-tip-battery-care.html
src: FTC Docs, what makes battery voltage sag | https://ftc-docs.firstinspires.org/en/latest/tech_tips/tech-tips/tech-tip-battery-voltage-sag/tech-tip-battery-voltage-sag.html
src: REV, 12V battery best practices | https://docs.revrobotics.com/duo-control/troubleshooting-the-control-system/12v-battery-best-practices-and-troubleshooting
src: BIOBUZZ Competition Manual TU15, R601 | https://ftc-resources.firstinspires.org/ftc/game/manual
---
All batteries show about the same number when they rest. The weak one shows itself when the robot works hard. So measure it **while it works**, and write it down.

## Give each battery a name

With tape and a marker, write on each one:

- Your team number
- The year that you bought it
- A name or number: A, B, C
- A small line for each charge

FTC Docs says that NiMH batteries last about 200 to 300 charges.

## Charge it right

!> Charge where an adult can see it, on a surface that cannot burn, and never overnight or alone. Use only a charger made for NiMH.

| Battery | Charge at |
|---|---|
| REV 12 V Slim Battery | 1.8 A on the REV charger |
| TETRIX MAX 12 V | 0.9 A |
| Matrix 12 V, with the goBILDA charger | It has no switch. At most 1.0 A |
| Another legal battery | What its label or maker says |

- REV's charger may come set to 0.9 A. Look at the switch.
- Let a hot battery cool to room temperature before you charge it.
- REV: check the light every 30 minutes. After 2 hours at 1.8 A it counts as full, even if the light is not green.
- Take full batteries off the charger.
- Recharge every 2 to 3 months, also in the holidays. A resting battery loses about 1% each day.
- Keep it between 10 and 40 °C. Not in a hot car.

## The sag test

When motors pull hard, the voltage drops for a moment. This is called **sag**. An old battery sags more.

{{fig:el-sag}}

Put this in your test OpMode. It shows the voltage now and the lowest so far:

```java frag
// before the loop
VoltageSensor battery = hardwareMap.voltageSensor.iterator().next();
double lowest = battery.getVoltage();

// inside the loop
double volts = battery.getVoltage();
lowest = Math.min(lowest, volts);
telemetry.addData("Battery now", "%.1f V", volts);
telemetry.addData("Battery lowest", "%.1f V", lowest);
```

It is an example that was not run on a real robot. Reading the voltage takes a little time in each loop, so use it for tests and not in a fast control loop.

1. Charge **all** batteries fully. Let them rest and cool.
2. Write down the voltage at rest.
3. Do the same hard drive for one minute with each battery: same path, same floor, same driver.
4. Write down the lowest number.
5. Sag = rest − lowest.

Compare your batteries **with each other**. The one that sags much more than the rest is for practice only.

FTC Docs says to avoid running a battery below **10 V** for long, and never below **9 V**.

## The log

Copy this table onto paper or a shared sheet:

| Date | Battery | Rest (V) | Lowest (V) | Sag (V) | Used for | Notes |
|---|---|---|---|---|---|---|
| example | A | 13.2 | 11.4 | 1.8 | Match 3 | fine |
| example | C | 13.1 | 9.8 | 3.3 | Match 5 | weak, practice only |

The numbers are made up to show how to fill it in.

## When is it finished?

- **At once:** torn or melted cover, bare wire, swelling, a smell, or a damaged plug. Do not charge it. Give it to an adult and recycle it.
- **Soon:** much more sag than your others, or very hot after normal use.
- **By number:** a battery tester can measure the **internal resistance**. Measure when it is new. When it is 50% higher, replace the battery. A normal multimeter **cannot** measure this. Do not try, because it damages the meter.

## It shows 0 volts

Most likely the fuse is blown. An adult pulls it out and looks: is the metal inside broken? Only put in the same kind, a **20 A ATM mini blade fuse** (R601). If the new one blows too, stop. There is a short circuit. [Find it first](#a/broken-wire).

## On match day

- [ ] A full, cool battery for every match
- [ ] Full ones on one side, used ones on the other. A clip or rubber band marks a used one
- [ ] The best two are kept for the playoffs
- [ ] Carry it by the pack. Unplug by the plastic plug, not by the wire
- [ ] No loose screws or tools in the battery box

## Common mistakes

- "It shows 12.6 V, so it is good." At rest, almost all do.
- Charging every battery to the end at the wrong current.
- One battery does all the practice and all the matches.

=== i2c-problems
title: I2C problems, sensor cables and level shifters
level: Advanced
sum: Same address, wrong voltage or bad cable: find out which
tags: i2c, sensor, address, bus, level shifter, logic level converter, 3.3v, 5v, jst ph, pinpoint
find: i2c sensor not found; two color sensors do not work together; what is an i2c address; do I need a level shifter; can I use a 5v sensor; what colour is sda; sensor cable too long; how many i2c sensors can I use
related: fix-sensor, sensors-color-distance, hub-ports, multimeter, broken-wire
src: REV, I2C | https://docs.revrobotics.com/duo-control/sensors/i2c
src: REV, using 5 V sensors | https://docs.revrobotics.com/duo-control/sensors/5v-sensors
src: REV, sensor compatibility chart | https://docs.revrobotics.com/duo-control/sensors/5v-sensors/sensor-compatibility-chart
src: REV, JST PH sensor connector | https://docs.revrobotics.com/duo-control/control-system-overview/cables-and-connectors/jst-ph-sensors-and-rs485
src: FTC SDK, HardwareDevice | https://javadoc.io/doc/org.firstinspires.ftc/RobotCore/latest/com/qualcomm/robotcore/hardware/HardwareDevice.html
src: BIOBUZZ Competition Manual TU15, R609 and R613 | https://ftc-resources.firstinspires.org/ftc/game/manual
---
I2C (say "eye squared see") is how smart sensors talk to the hub: colour, distance, IMU and odometry computers. Many sensors can share two signal wires, because each one has an **address**, like a house number.

## The four wires

These are the colours of the REV 4-pin sensor cable **on an I2C port**:

| Wire | Job |
|---|---|
| Black | Ground |
| Red | Power, 3.3 V |
| White | SDA, the data |
| Blue | SCL, the clock |

Cables from other makers can have other colours. Check their page.

## One street, one house number

{{fig:el-i2c}}

Each I2C port on the hub is its **own bus**, its own street.

- Two **different** addresses on one bus: fine.
- Two **same** addresses on one bus: both answer at once and you get nonsense.
- The same address on two buses: fine.

So put two REV colour sensors on two different ports. REV's Color Sensor V3 and its 2m Distance Sensor also share one address (0x52), so they need two ports as well. The IMU inside the Control Hub already lives on **bus 0**.

## Not found? Check in this order

1. **Port type.** I2C, digital, analog and encoder plugs all fit into each other. Read the label on the hub.
2. **Configuration.** The right hub, the right **bus number**, the right sensor type, the right name.
3. **Alone.** Unplug every other I2C sensor and test only this one. If it works now, two addresses clash.
4. **Cable.** Try a cable that works on another sensor. Do the [beep test](#a/multimeter) on this one, battery out.
5. **Another bus.** Change the port **and** the configuration.
6. **Another sensor** of the same type.

One change at a time. Restart the robot after each change.

## Show what the robot thinks is where

This lists every device in the configuration with its place. Use it to compare with your [wiring plan](#a/wiring-plan):

```java frag
for (HardwareDevice d : hardwareMap.getAll(HardwareDevice.class)) {
    telemetry.addLine(d.getDeviceName() + " | " + d.getConnectionInfo());
}
telemetry.update();
```

It is an example that was not run on a real robot. It shows what is **configured**. It does not prove that a sensor answers.

## 3.3 volts or 5 volts?

The hub speaks **3.3 V**. Some sensors speak **5 V**. They need a translator between them: a **level shifter**, also called a logic level converter. REV sells one (REV-31-1389).

| Sensor | Needs a level shifter? |
|---|---|
| Says 3.3 V, or "works with REV hubs" | No |
| 5 V I2C or digital sensor | **Yes** |
| Old Modern Robotics I2C sensors | Usually. Look in REV's chart |
| 5 V encoder | **Yes** |

Look in REV's **sensor compatibility chart** before you buy or plug in. It also says which ones need a special cable. The goBILDA Pinpoint and the REV sensors are listed there as fitting directly.

!> Do not connect a 5 V signal straight to the hub to "just try it". It can damage the port. Ask a mentor if you are not sure what your sensor needs.

Do not give the sensor power from somewhere else either. A sensor gets its power only from the hub it is plugged into (R613).

## Good sensor cables

- Use a ready-made cable. REV says that factory crimps are better.
- Keep it **short**. REV sells 30, 50 and 100 cm. Long cables pick up more noise, so take the shortest one that fits.
- Keep it away from motor wires. If they must cross, cross them straight, not side by side.
- Make it longer with a joiner board, not by twisting wires.
- 28 AWG is the thinnest allowed for signals (R609).
- Tie it near the plug. These plugs hold only by friction.
- [Static](#a/static-ground) loves these plugs. Tape them, and keep them 10 mm away from metal.

## Works, but the robot is slow

Each I2C read takes time. Read each sensor **once** per loop and keep the value in a variable. If you do not need a sensor in this part of the match, do not read it.

## Test it

- [ ] Every sensor shows a live value at the same time
- [ ] Shake each cable. No value freezes
- [ ] Run the lift and the drive motors. The values stay calm

## Common mistakes

- Moving the plug and forgetting the configuration.
- Two distance sensors on one port with a splitter cable. Same address, so it cannot work.
- Plugging a sensor in while the robot is on. Switch off first.
