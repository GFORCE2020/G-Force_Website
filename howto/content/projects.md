=== project-week
title: Project: a simple robot in one week
level: Beginner
ver: TU15, SDK 12.0
sum: Seven days from a box of parts to a robot that drives, collects and shoots
tags: project, starterbot, rookie, first robot, week, plan, simple robot
find: how to build a robot in one week; simple robot for rookies; where do we start with our first robot; robot in 3 days; starterbot biobuzz; what to build first
related: robot-parts, drivetrain-types, project-intake, project-shooter, inspection, driver-practice
src: FIRST, BIOBUZZ kickoff and season resources | https://www.firstinspires.org/community-blog/biobuzz-kickoff-and-season-resources
src: goBILDA StarterBot Resource Guide 2026-2027 | https://www.gobilda.com/ftc-starter-bot-resource-guide-2026-2027-season/
src: Studica Starter Bot Resource Guide 2026-2027 | https://www.studica.com/ftc-starter-bot-resource-guide-2026-2027
src: BIOBUZZ Competition Manual TU15, R102, R105 and R301 | https://ftc-resources.firstinspires.org/ftc/game/manual
---
A simple robot that works on day 7 beats a clever one that is ready the night before the event. This is an example plan. Move the days around as you need.

> The plan means seven **full** days, with all parts already in the room. With two hours after school, the same steps take several weeks.

## What it must do

Three things, and nothing else:

1. Drive well.
2. Pick up POLLEN from the floor.
3. Launch it into the CELL that looks up.

No lift, no turret, no camera. You can add them later, one at a time.

## Do not start from zero

FIRST worked with AndyMark, goBILDA, REV and Studica on **StarterBots** for BIOBUZZ. They come with building steps, and the goBILDA and Studica pages also have CAD files and example code. FIRST calls them a starting point, not an ending point.

You may use one: R301 allows mechanisms from the official StarterBots. Your team still has to build it (R101).

## The seven days

| Day | Build | Done when |
|---|---|---|
| 1 | Read the rules, choose, sort the parts | Everybody can say what the robot does |
| 2 | The base: frame, motors, wheels | It rolls straight when you push it |
| 3 | Wiring, configuration, driving code | A driver drives a square |
| 4 | Intake | 18 of 20 balls go in |
| 5 | Launcher | 8 of 10 go in from one place |
| 6 | Put it together, inspection, repairs | The checklist has no open line |
| 7 | Drive, drive, drive | 10 practice matches, no breakdown |

### Day 1: choose

- [The game and the points](#a/biobuzz-game), then [make a plan](#a/strategy-plan)
- [Which drivetrain?](#a/drivetrain-types) Take the one that your kit is made for
- Lay out all parts. Is something missing? Find out today, not on day 5

### Day 2: the base

- [Bearings and shafts](#a/bearings-shafts) and [screws that stay tight](#a/screws-rivets)
- Heavy things low and in the middle: [weight and balance](#a/weight-balance)
- Leave space for the hub, the battery and the switch **now**

!> Cutting and drilling only with an adult or mentor next to you, with safety glasses. See [workshop safety](#a/workshop-safety).

### Day 3: wires and driving

- [Wiring plan](#a/wiring-plan), then [power wiring](#a/power-wiring)
- [Robot configuration](#a/robot-config). Use the names from the table below
- [First OpMode](#a/opmode-first), then [mecanum TeleOp](#a/mecanum-teleop)
- Wheels in the air for the first test. Each wheel must turn the right way

### Day 4: intake

Follow the [intake project](#a/project-intake). Skip the ball counter if time is short, and let the driver count.

### Day 5: launcher

Follow the [shooter project](#a/project-shooter). Use **one** fixed angle and **one** shooting place. A robot that hits from one place is better than one that misses from five.

### Day 6: put it together

- One TeleOp for everything, below
- [Self inspection](#a/inspection): 18 inch cube at the start (R102), and 18 x 24 x 29 inches when open (R105)
- Pull on every wire. Tighten every screw

### Day 7: drive

[Practice like a match](#a/driver-practice): 2 minutes, 10 times, with the real drivers. Write down what stops you. Fix the thing that happens most.

## One TeleOp for all of it

It uses three classes from other guides: [`MecanumBase.java`](#code/MecanumBase.java), [`Intake.java`](#code/Intake.java) and [`Launcher.java`](#code/Launcher.java). Put all of them in your project.

| Name in the configuration | What |
|---|---|
| `front left`, `front right`, `back left`, `back right` | Drive motors |
| `intake` | Intake motor |
| `launcher` | Launcher motor, with encoder cable |
| `feeder` | Servo that pushes a ball into the wheel |

```java file=WeekTeleOp.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;

/** Drive, collect and shoot. Needs MecanumBase, Intake and Launcher from the How To. */
@TeleOp(name = "Week robot")
public class WeekTeleOp extends LinearOpMode {
    static final double SHOT_INCHES = 45;     // your one shooting place, see the table in Launcher

    @Override
    public void runOpMode() {
        MecanumBase base = new MecanumBase(hardwareMap);
        Intake intake = new Intake(hardwareMap);
        Launcher launcher = new Launcher(hardwareMap);

        telemetry.addLine("Left stick drives, right stick turns");
        telemetry.addLine("Right trigger in, left trigger out");
        telemetry.addLine("A shoots one, B stops the launcher");
        telemetry.update();
        waitForStart();

        while (opModeIsActive()) {
            double slow = gamepad1.left_bumper ? 0.4 : 1.0;
            base.drive(-gamepad1.left_stick_y * slow,
                    gamepad1.left_stick_x * slow,
                    gamepad1.right_stick_x * slow);

            intake.setPower(gamepad1.right_trigger - gamepad1.left_trigger);
            intake.update();

            if (gamepad1.aWasPressed() && !launcher.isBusy()) launcher.shoot(SHOT_INCHES, 1);
            if (gamepad1.bWasPressed()) launcher.stop();
            launcher.update();

            telemetry.addData("Launcher", launcher.isBusy() ? "busy" : "free");
            telemetry.addData("Wheel speed", "%.0f", launcher.speed());
            telemetry.update();
        }
        launcher.stop();
        base.stop();
    }
}
```

No mecanum wheels? Then replace the line with `base.drive` by your own tank driving code.

## A small autonomous

Leave this for after day 7. Start with [your first autonomous](#a/auto-first).

## Common mistakes

- Changing the design on day 5.
- One person builds and four people watch. Make small groups: base, intake, launcher, code.
- Code only starts when the robot is finished. Test on a [board with one motor](#a/motor-direction) from day 1.
- No time to drive.

=== project-intake
title: Project: build an intake
level: Intermediate
ver: TU15, SDK 12.0
sum: From two sticks and a roller to an intake that stops at four balls
tags: project, intake, roller, build, pollen, collect
find: intake project; how to build an intake step by step; intake with ball counter; intake parts list; intake teleop code
related: intake, sensor-count, project-indexer, motor-choose, test-mechanism
src: BIOBUZZ Competition Manual TU15, G407, R105 and R203 | https://ftc-resources.firstinspires.org/ftc/game/manual
src: Game Manual 0, active intakes | https://gm0.org/en/latest/docs/common-mechanisms/active-intake/index.html
---
This project takes you through parts, CAD, wires, code and tests. How an intake works is in [Intakes: touch it, own it](#a/intake). Read that first.

An example design, not our robot.

```flow
Try: wood and hands -> Draw: the gap in CAD -> Build: side plates and roller -> Code: in, out, count -> Test: 20 balls
```

## 1. Write the goal

"Picks up a POLLEN from the floor in under 1 second, 19 times out of 20, and never holds more than 4." Your numbers may differ, but write numbers.

Rules to remember:

- 4 balls at most (G407)
- 18 inch cube at the start, 18 x 24 x 29 inches when open (R102, R105)
- Balls must come out with the power **off** (R203)

## 2. Try it with your hands

Two pieces of wood, a shaft and some soft wheels. Turn the shaft with a drill, slowly. Push a ball in at different heights.

| Gap | POLLEN 1 | POLLEN 2 | NECTAR |
|---|---|---|---|
| 2.6 in | | | |
| 2.4 in | | | |
| 2.2 in | | | |

Which gap works for all balls? This table saves you a week. POLLEN is about 2.8 in, and no two are the same.

!> Drill with a mentor. No gloves, no loose sleeves or long hair near a shaft that turns.

## 3. Parts

| Part | Compare when you choose |
|---|---|
| Roller | Soft wheels, flexible print or flaps. How far do they bend? |
| Shaft and 2 bearings | Hex shafts hold wheels without slipping |
| Motor | Fast, for example about 435 RPM. See [which motor](#a/motor-choose) |
| Belt or chain | Keeps the motor out of the way of crashes. See [chain and belt](#a/chain-belt) |
| 2 side plates | Slots for the shaft, so that the gap can change |
| 2 beam breaks | For the counter |

## 4. CAD

1. Draw a circle of 2.8 in on the floor line, and one of 3.6 in.
2. Put the roller over it, with your gap from step 2.
3. Draw the side plate around it. **Slots** for the bearings, about 0.5 in long. How: [draw a plate](#a/cad-plate).
4. The roller must be the first thing that touches the ball, in front of the frame.
5. Check the 18 inch cube. Does it fold? Check it open as well: [check your CAD](#a/cad-check).

## 5. Wires

| Name | Port | What |
|---|---|---|
| `intake` | Motor | Intake motor |
| `beam in` | Digital | Behind the roller |
| `beam out` | Digital | Where balls leave the robot |

Tie the motor cable to the part that does not move. Where to put the beams: [count the balls](#a/sensor-count).

## 6. Code

Take [`Intake.java`](#code/Intake.java), which clears jams, and [`BallCounter.java`](#code/BallCounter.java). This OpMode joins them:

```java file=IntakeTeleOp.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;

/** Tests the intake on its own. Needs Intake and BallCounter from the How To. */
@TeleOp(name = "Intake project", group = "Test")
public class IntakeTeleOp extends LinearOpMode {
    @Override
    public void runOpMode() {
        Intake intake = new Intake(hardwareMap);
        BallCounter balls = new BallCounter(hardwareMap, 0);
        boolean wasFull = false;

        waitForStart();
        while (opModeIsActive()) {
            double power = gamepad1.right_trigger - gamepad1.left_trigger;

            balls.update(power >= 0);
            if (balls.isFull() && power > 0) power = 0;     // G407: stop at four
            if (balls.count() > BallCounter.MAX) power = -0.5;   // one too many: out again

            intake.setPower(power);
            intake.update();

            if (balls.isFull() && !wasFull) gamepad1.rumble(300);
            wasFull = balls.isFull();
            if (gamepad1.backWasPressed()) balls.set(0);    // the robot is empty

            telemetry.addData("Balls", "%d of %d", balls.count(), BallCounter.MAX);
            telemetry.addData("Power", "%.2f", power);
            telemetry.update();
        }
    }
}
```

## 7. Test it

!> Robot on blocks, wheels in the air. Fingers away from the roller. Switch **off** before you pull out a jam.

| Test | Tries | Goal | Yours |
|---|---|---|---|
| Ball in front, robot stands still | 20 | 19 | |
| Ball at the edge of the roller | 20 | 17 | |
| Driving at full speed | 20 | 17 | |
| Against a wall | 10 | 8 | |
| Fifth ball stays out | 10 | 10 | |
| Take 4 balls out with power off | 3 | 3 | |

More about good tests: [test a mechanism](#a/test-mechanism).

## 8. Make it better

| You see | Try |
|---|---|
| Ball spins in front | Smaller gap, or softer roller |
| Motor slows down | Bigger gap, or a slower gearbox |
| Ball is pushed away | Roller faster, or drive slower |
| Jams at one side | Funnel, and no screw heads inside |

## Common mistakes

- CAD first and the hand test never. The gap is then a guess.
- Round holes for the bearings. You cannot change the gap any more.
- Only new, clean balls in the test.

=== project-lift
title: Project: build a lift
level: Intermediate
ver: TU15, SDK 12.0
sum: A slide lift that reaches the FLOWER, finds its zero and stays in the size limit
tags: project, lift, slides, flower, homing, spool
find: lift project; how to build a lift step by step; how high must a lift go for the flower; ticks per inch lift; lift with limit switch
related: lift-basics, sensor-homing, motor-choose, pid-feedforward, project-claw
src: BIOBUZZ Competition Manual TU15, R102, R105, G410 and section 9.7 | https://ftc-resources.firstinspires.org/ftc/game/manual
src: Field Acceptance Checklist, 1.7 and 1.13 | https://ftc-resources.firstinspires.org/ftc/field/field-check
src: Game Manual 0, linear motion | https://gm0.org/en/latest/docs/common-mechanisms/linear-motion-guide/index.html
---
How slides and strings work is in [Lifts: linear slides that stay straight](#a/lift-basics). Here you build one. It is an example design, not our robot.

## 1. Is a lift right for BIOBUZZ?

{{fig:pr-height}}

- The CELL is far above your size limit, and robots may only **launch** into it (G417). A lift does not help there.
- The top of a FLOWER is 21.5 in high. Something must carry a ball there and let go. A lift can do that, and so can an [arm](#a/project-arm).
- NECTAR may only go into a FLOWER in the last 60 seconds (G410).

Can your launcher drop balls into a FLOWER as well? Then you may not need a lift at all.

## 2. Sums first

**Height.** The bottom of the ball must get over 21.5 in, and over the backstop if you come from that side (1.25 in more). Plan for 24 in at the bottom of the ball. The top of the robot must stay below **29 in**, together with the claw. A NECTAR alone is about 3.6 in tall, so there is very little room for the claw. Measure early.

**Motor.** `torque = weight x spool radius`. The worked example is in [which motor for which job](#a/motor-choose).

**Ticks for each inch.**

`ticks per inch = ticks per turn / (spool diameter x 3.14)`

Example: 537.7 ticks for each turn and a 1.5 in spool: 537.7 / 4.71 = about **114 ticks per inch**. With cascade strings the top moves further than the string: with 3 moving stages, 1 in of string lifts the top 3 in.

## 3. Parts

| Part | Compare when you choose |
|---|---|
| 2 sets of slides | Length closed, length open, weight that they carry |
| Spool | With high sides, so the string stays on |
| String | Does not stretch. Knots that do not slip |
| Motor with encoder | From your sum |
| Limit switch | See [homing step by step](#a/sensor-homing) |
| 2 hard stops | Metal, one at the top and one at the bottom |
| Bar between both sides | Stiff, near the top of the moving part |

## 4. CAD

1. Draw the lift **closed** in the 18 inch cube.
2. Draw it **open**. Is it below 29 in everywhere?
3. Set the top hard stop there. R105 says that the robot must stay in its limits **without software**. A number in the code is not enough.
4. Draw the string as a line. It must leave every pulley straight.
5. Leave a hole to reach the knot with a tool.

## 5. Wires

| Name | Port | What |
|---|---|---|
| `lift` | Motor, with encoder cable | Lift motor |
| `lift bottom` | Digital, odd channel for a REV Touch Sensor | Limit switch |

Wires that go up need a loose loop or a cable carrier. Move the lift by hand from bottom to top and look at every cable.

## 6. Code

It uses [`HomingLift.java`](#code/HomingLift.java).

```java file=LiftTeleOp.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;

/** Tests the lift on its own. Needs HomingLift from the How To. */
@TeleOp(name = "Lift project", group = "Test")
public class LiftTeleOp extends LinearOpMode {
    // Example numbers. Work out your own.
    static final double TICKS_PER_TURN = 537.7;
    static final double SPOOL_INCHES = 1.5;          // diameter
    static final double STAGES = 1;                  // cascade: number of moving stages
    static final double TICKS_PER_INCH = TICKS_PER_TURN / (SPOOL_INCHES * Math.PI * STAGES);

    static final double CARRY = 2, FLOWER = 14;      // inches above the bottom

    @Override
    public void runOpMode() {
        HomingLift lift = new HomingLift(hardwareMap);
        waitForStart();
        lift.startHoming();                          // after START, never before

        while (opModeIsActive()) {
            if (gamepad1.aWasPressed()) lift.goTo(0);
            if (gamepad1.xWasPressed()) lift.goTo(ticks(CARRY));
            if (gamepad1.yWasPressed()) lift.goTo(ticks(FLOWER));
            if (gamepad1.backWasPressed()) lift.startHoming();
            lift.update();

            if (lift.hasFailed()) telemetry.addLine("NO ZERO. Check the switch, then press BACK");
            else telemetry.addData("Lift", lift.isReady() ? "ready" : "looking for zero");
            telemetry.addLine("A down, X carry, Y flower");
            telemetry.update();
        }
    }

    static int ticks(double inches) {
        return (int) Math.round(inches * TICKS_PER_INCH);
    }
}
```

## 7. Test it

!> A lift can crush fingers. Wheels in the air, hands away, one person on STOP. Before you work on the string: power **off** and the lift **down**.

Start with `setPower(0.3)` in place of 0.8 in `goTo`.

- [ ] By hand, power off: no tight spots
- [ ] Goes up when it should. If not, change the [direction](#a/motor-direction)
- [ ] Height on the tape measure is the height in the code
- [ ] Pull out the switch cable: it stops by itself
- [ ] Drive it into the top stop at low power: nothing bends, still below 29 in
- [ ] 50 times up and down with a load, then feel the motor and look at the string

## 8. Make it better

| You see | Try |
|---|---|
| It drops slowly | [Feedforward](#a/pid-feedforward), or a stronger gearbox |
| One side is higher | A stiffer bar, equal strings, or [two motors in step](#a/motor-sync) |
| String jumps off | Straight path to the spool, higher sides |
| Robot tips when it drives | Lift down while driving |

## Common mistakes

- Top limit only in the code.
- No string that pulls **down**.
- The claw on top was not in the height sum.

=== project-claw
title: Project: build a claw
level: Beginner
ver: TU15, SDK 12.0
sum: Hold a NECTAR safely, close by itself, and let go above the FLOWER
tags: project, claw, gripper, nectar, flower, servo
find: claw project; how to build a claw step by step; claw that closes by itself; claw for a ball; servo claw code with sensor
related: claw, servo-choose, servo-linkage, servo-range, project-arm, project-lift
src: BIOBUZZ Competition Manual TU15, G408, G410, sections 9.7 and 9.8 | https://ftc-resources.firstinspires.org/ftc/game/manual
src: goBILDA Laser Distance Sensor | https://www.gobilda.com/laser-distance-sensor-1m-range-3-3-5v-digital-or-analog-output/
---
A claw is the best first project: one servo, a few printed parts, and you see at once if it works. The basics are in [Claws and grippers](#a/claw). It is an example design, not our robot.

## 1. The job

Hold **one** NECTAR and drop it into the top of a FLOWER.

- NECTAR is about 3.6 in. The FLOWER opening is about 4 in. Only 0.2 in are left on each side.
- So the fingers do **not** fit in with the ball. Open the claw **above** the ring, and let the ball fall.
- Only your own colour (G408), and only in the last 60 seconds (G410).

## 2. Try it with cardboard

Cut two fingers from thick cardboard and fix them to a board with screws as joints. Hold a ball. Turn it, shake it. Change the shape until it stays.

A good finger goes a bit **past the middle** of the ball, on both sides. Then the ball cannot roll out to the front.

## 3. Parts

| Part | Compare when you choose |
|---|---|
| Servo | Strength at 5 V, metal gears. See [choose a servo](#a/servo-choose) |
| 2 fingers | Printed or cut. See [strong prints](#a/strong-prints) |
| 2 gears or a link | One servo moves both fingers the same |
| Soft skin | Rubber or silicone tape |
| Rubber band or spring | A little give, so the servo does not stall |
| Sensor | A small distance sensor in digital mode, or a beam break |

**How strong?** `torque = force at the tip x finger length`. Example: 1 kg at 8 cm is 8 kg·cm. Take a servo with more than twice that.

## 4. CAD

1. Draw the ball first: a circle of 3.6 in (91 mm). Balls vary, so draw one that is 3 mm bigger too.
2. Draw a finger around it that goes past the middle.
3. Turn it around its joint to **open**. Does the ball get through easily?
4. Holes: [make parts that fit](#a/cad-fit). Use the maker's hole pattern for the servo horn.
5. Fingers printed flat, so that the layers do not split.

## 5. Wires

| Name | Port | What |
|---|---|---|
| `claw` | Servo | Claw servo |
| `claw sensor` | Digital | Sees the ball between the fingers |

## 6. Code

Find OPEN and CLOSED with [`ServoFinder.java`](#code/ServoFinder.java). Then this class closes by itself when a ball is there. After you open it, it waits until the ball has gone before it may close again.

```java file=GrabAssist.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.hardware.DigitalChannel;
import com.qualcomm.robotcore.hardware.HardwareMap;
import com.qualcomm.robotcore.hardware.Servo;
import com.qualcomm.robotcore.util.ElapsedTime;

/** A claw that closes when it sees a ball. Call update() in every loop. */
public class GrabAssist {
    static final double OPEN = 0.30, CLOSED = 0.62;   // find yours with ServoFinder
    static final boolean SEES_BALL = true;            // what getState() gives with a ball there
    static final double MUST_SEE = 0.05;              // seconds, so that a flash does not count
    static final double MOVE_TIME = 0.30;             // seconds the servo needs, measure it

    private final Servo servo;
    private final DigitalChannel sensor;
    private final ElapsedTime seen = new ElapsedTime();
    private final ElapsedTime sinceMove = new ElapsedTime();
    private boolean closed, armed = true;

    public GrabAssist(HardwareMap hw) {
        servo = hw.get(Servo.class, "claw");
        sensor = hw.get(DigitalChannel.class, "claw sensor");
        sensor.setMode(DigitalChannel.Mode.INPUT);
    }

    public void open() {
        servo.setPosition(OPEN);
        closed = false;
        armed = false;                                // first let the ball go away
        sinceMove.reset();
    }

    public void close() {
        servo.setPosition(CLOSED);
        closed = true;
        sinceMove.reset();
    }

    public void update() {
        boolean ball = sensor.getState() == SEES_BALL;
        if (!ball) {
            seen.reset();
            if (!closed && sinceMove.seconds() > MOVE_TIME) armed = true;
        } else if (!closed && armed && seen.seconds() > MUST_SEE) {
            close();
        }
    }

    /** True when the claw had enough time to close. Now you may lift. */
    public boolean isHolding() {
        return closed && sinceMove.seconds() > MOVE_TIME;
    }
}
```

In your TeleOp, the driver can always decide:

```java pseudo
GrabAssist claw = new GrabAssist(hardwareMap);
waitForStart();
claw.open();
while (opModeIsActive()) {
    if (gamepad2.aWasPressed()) claw.open();
    if (gamepad2.bWasPressed()) claw.close();
    claw.update();
}
```

## 7. Test it

!> Keep fingers out of the claw when the power is on. A servo jumps to its first position at once.

- [ ] Holds a ball for one minute while you shake it
- [ ] 20 times: ball in, closes by itself
- [ ] 20 times: drop it into a ring of 4 in at a height of 21.5 in
- [ ] Hold for five minutes, then touch the servo. Hot means it closes too far
- [ ] Smallest and biggest ball
- [ ] Sensor unplugged: the buttons still work

## Common mistakes

- Two servos that fight each other. One servo and gears are simpler.
- Lifting before the claw is closed. Wait for `isHolding()`.
- Fingers that grip below the middle. The ball jumps out upward.

=== project-arm
title: Project: build an arm
level: Advanced
ver: TU15, SDK 12.0
sum: Sums, a big gear, hard stops, and code that knows the angle from the first second
tags: project, arm, pivot, potentiometer, gravity, feedforward
find: arm project; how to build an arm step by step; arm code with potentiometer; arm that holds its position; arm with gravity feedforward
related: arm-basics, sensors-analog, pid-feedforward, gear-ratio, project-claw
tools: gear-calc
src: BIOBUZZ Competition Manual TU15, R102, R105 and section 9.7 | https://ftc-resources.firstinspires.org/ftc/game/manual
src: REV Potentiometer specifications | https://docs.revrobotics.com/rev-crossover-products/sensors/potentiometer/specifications
---
Why an arm is difficult is in [Arms: the weight is never the same](#a/arm-basics). Here is the way to build one, as an example design and not our robot.

{{fig:pr-arm}}

## 1. The job and the space

Example: lift one ball from the floor to the top of a FLOWER, 21.5 in high.

- Joint at 12 in, arm 14 in long: straight up it reaches 26 in. With a claw on top, you are soon at the limit of 29 in.
- Straight out, it may stick out of the robot only as far as R105 allows: 18 x 24 in seen from above, **all** of the robot together.
- Draw the circle that the tip makes. It must stay in that box at every angle, or a hard stop must end it before.

## 2. Sums first

`torque = weight x distance from the joint to the middle of the weight`

| Part | Weight | Distance | Torque |
|---|---|---|---|
| Claw and ball | 0.35 kg | 35 cm | 12.3 kg·cm |
| Arm itself | 0.25 kg | 17 cm | 4.3 kg·cm |
| Together | | | **16.6 kg·cm** |

Example weights. Put yours on a scale. Four times that is about 66 kg·cm at the joint. Example: a motor with 24.3 kg·cm and a last gear of 4:1 gives 97 kg·cm before losses. Good.

Speed: 312 RPM / 4 = 78 RPM without load. A quarter turn takes about 0.2 s, which is too fast. Slow it down in code, or take a bigger gear ratio.

## 3. Parts

| Part | Compare when you choose |
|---|---|
| Motor with a **planetary** gearbox | Takes the hits. See [which motor](#a/motor-choose) |
| Big gear or chain sprocket | Fixed to the **arm**, not only to the shaft |
| Shaft with 2 bearings, far apart | Less wobble |
| 2 hard stops | On the frame, with rubber |
| Potentiometer | Knows the angle right after power on. REV's turns 270° |
| Spring or rubber | Helps against the weight |

## 4. CAD

1. A sketch from the side: joint, arm, floor, FLOWER. Move the arm through all angles.
2. Look for hits: wheels, hub, wires, floor.
3. Draw the hard stops **into** the frame. They must hold the arm at full motor power.
4. The potentiometer sits on the joint itself, not on the motor. Then loose gears do not matter.
5. Holes for a pin that locks the arm when you work on it.

## 5. Wires

| Name | Port | What |
|---|---|---|
| `arm` | Motor | Arm motor |
| `arm pot` | Analog. REV Potentiometer: port 0 or 2 | Angle |

Wires cross the joint **close to its middle**, with a loose loop.

## 6. Code

First set the four numbers in [`ArmAngle.java`](#code/ArmAngle.java). Here 0° is straight out and 90° is straight up.

```java file=ArmControl.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.hardware.AnalogInput;
import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.hardware.HardwareMap;
import com.qualcomm.robotcore.util.Range;

/** Moves an arm to an angle and holds it. Call update() in every loop. */
public class ArmControl {
    // Example numbers. Tune them in the order of the guide.
    static final double HOLD = 0.15;                  // power that holds it straight out
    static final double KP = 0.012;                   // power for each degree of error
    static final double MAX_POWER = 0.5;
    static final double LOWEST = -10, HIGHEST = 100;  // a bit inside the hard stops
    static final double BROKEN = 15;                  // this far outside: the sensor is wrong

    private final DcMotorEx motor;
    private final ArmAngle angle;
    private double target;

    public ArmControl(HardwareMap hw) {
        motor = hw.get(DcMotorEx.class, "arm");
        angle = new ArmAngle(hw.get(AnalogInput.class, "arm pot"));
        motor.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER);
        motor.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.BRAKE);
        target = Range.clip(angle.degrees(), LOWEST, HIGHEST);   // stay where you are
    }

    public void goTo(double degrees) {
        target = Range.clip(degrees, LOWEST, HIGHEST);
    }

    public void update() {
        double now = angle.degrees();
        if (!isSensorOk()) {
            motor.setPower(0);                        // cable off: do not guess
            return;
        }
        double hold = HOLD * Math.cos(Math.toRadians(now));
        double fix = KP * (target - now);
        motor.setPower(Range.clip(hold + fix, -MAX_POWER, MAX_POWER));
    }

    public boolean isSensorOk() {
        double now = angle.degrees();
        return now > LOWEST - BROKEN && now < HIGHEST + BROKEN;
    }

    public boolean isThere() {
        return isSensorOk() && Math.abs(target - angle.degrees()) < 3;
    }

    public double degrees() {
        return angle.degrees();
    }
}
```

Check what your sensor gives with the cable **out**. With the example numbers, 0 volts means -28°, and that is outside, so the motor stops. If your 0 volts is a normal angle, turn the sensor on its shaft.

### Tune in this order

1. `KP = 0`, `HOLD = 0`. Move the arm by hand and check the angle on the screen.
2. Raise `HOLD` by 0.01 until the arm just stays when it is straight out.
3. Raise `KP` until it moves well and does not swing.
4. Too fast at the end? Lower `MAX_POWER`. More: [tuning](#a/pid-tuning).

## 7. Test it

!> An arm hits hard. Safety glasses on, heads out of its circle, one person on STOP. Lock it with the pin before you work on it. If the arm has a spring, take the spring off first: it moves even with no power.

- [ ] Power off: moves freely from stop to stop
- [ ] Pushed to both stops at low power: nothing bends, still inside 18 x 24 x 29 in
- [ ] Goes to three angles, 10 times each, within 3°
- [ ] Holds for one minute straight out. Is the motor cool?
- [ ] Sensor cable out: the motor stops

## Common mistakes

- The gear is only held by a small screw on the shaft. It slips on the first day.
- Limits only in the code. See R105.
- Sensor on the motor side. You measure the loose play of the gears.

=== project-shooter
title: Project: build a shooter
level: Advanced
ver: TU15, SDK 12.0
sum: Work out the first speed, build a stiff wheel, and find real numbers with a test program
tags: project, shooter, launcher, flywheel, hood, hive, cell, speed
find: shooter project; how to build a flywheel shooter step by step; how fast must the flywheel spin; how to find the shooting speed; shooter for the hive
related: launcher, motor-choose, apriltag-biobuzz, project-indexer, pid-feedforward
tools: rpm-calc
src: BIOBUZZ Competition Manual TU15, G417, R105 and section 9.6 | https://ftc-resources.firstinspires.org/ftc/game/manual
src: Field Acceptance Checklist, 1.13 and 2.3 to 2.6 | https://ftc-resources.firstinspires.org/ftc/field/field-check
src: SDK DcMotorEx | https://github.com/FIRST-Tech-Challenge/FtcRobotController
---
How a flywheel works, and the class that shoots, are in [Launchers: the same shot each time](#a/launcher). This project gets you from nothing to your own table of speeds. The photo shows our launcher, but the steps below are a general example and not its plan.

## 1. The target

{{fig:pr-shot}}

- The bottom edge of the CELL opening is **53.5 in** above the tiles when the CELL is up.
- The opening is about 20 in wide and 14 in tall.
- Only shoot at the CELL that looks up (G417).
- On a field that is set up well, an empty CELL tips with the **8th** POLLEN.

## 2. A first speed

Choose how far away you shoot and at which angle. This sum gives the speed of the ball, without air:

`speed² = 9.81 x distance² / (2 x cos²(angle) x (distance x tan(angle) - height))`

All in metres. Height is target minus the point where the ball leaves.

**Example.** 60 in away (1.52 m), 60° up, ball leaves at 14 in, target at 60 in (1.17 m higher). Speed = about **5.6 m/s**.

With one wheel and a fixed curved hood, the ball rolls along the hood and leaves with about **half** the speed of the wheel's edge. So the edge needs 11.2 m/s:

`RPM = edge speed x 60 / (wheel diameter x 3.14)`

With a 96 mm wheel that is about **2200 RPM**.

> The real number is higher. Air slows a light ball down, and the wheel slips. Choose a motor and gears that can do about twice this speed. The test program finds the true number.

## 3. Parts

| Part | Compare when you choose |
|---|---|
| Wheel | Soft edge, runs true, made for high speed |
| Motor | Fast, about 6000 RPM without gears. See [which motor](#a/motor-choose) |
| Extra weight on the shaft | Less speed lost with each ball |
| 2 stiff side plates | The squeeze must not change |
| Hood | Smooth, same distance from the wheel everywhere |
| Feeder | A servo that pushes one ball in |
| **Guard** | A cover over the wheel |

## 4. CAD

1. Draw the wheel and the ball. The gap is a little smaller than the ball. Try the squeeze by hand first, as in the [intake project](#a/project-intake).
2. The hood is an arc around the wheel. Where it ends decides the angle.
3. Two bearings, one on each side of the wheel, close to it.
4. A cover, so that no finger and no cable can reach the wheel.
5. Whole robot below 18 in at the start.

## 5. Wires

| Name | Port | What |
|---|---|---|
| `launcher` | Motor, with encoder cable | Wheel |
| `feeder` | Servo | Pushes the ball |

## 6. Find the numbers

This test program lets you change the speed while it runs. It also shows how far the speed **drops** with a shot.

```java file=ShotFinder.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;
import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.hardware.Servo;
import com.qualcomm.robotcore.util.ElapsedTime;
import com.qualcomm.robotcore.util.Range;

/** Finds the launcher speed for each distance. Write the numbers into the table in Launcher. */
@TeleOp(name = "Shot finder", group = "Test")
public class ShotFinder extends LinearOpMode {
    static final double MAX = 2400;                        // ticks per second, below your motor's limit
    static final double FEED_IN = 0.20, FEED_OUT = 0.60;   // find yours with ServoFinder
    static final double FEED_TIME = 0.25;

    @Override
    public void runOpMode() {
        DcMotorEx wheel = hardwareMap.get(DcMotorEx.class, "launcher");
        Servo feeder = hardwareMap.get(Servo.class, "feeder");
        wheel.setMode(DcMotor.RunMode.RUN_USING_ENCODER);
        wheel.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.FLOAT);

        double target = 1000, lowest = 0;
        boolean running = false;
        ElapsedTime sinceShot = new ElapsedTime();

        telemetry.addLine("Y start, B stop, A shoot. D-pad changes the speed");
        telemetry.addLine("Glasses on. Nobody in front of the robot");
        telemetry.update();
        waitForStart();
        feeder.setPosition(FEED_IN);

        while (opModeIsActive()) {
            if (gamepad1.dpadUpWasPressed()) target += 100;
            if (gamepad1.dpadDownWasPressed()) target -= 100;
            if (gamepad1.dpadRightWasPressed()) target += 20;
            if (gamepad1.dpadLeftWasPressed()) target -= 20;
            target = Range.clip(target, 0, MAX);

            if (gamepad1.yWasPressed()) running = true;
            if (gamepad1.bWasPressed()) running = false;
            if (running) wheel.setVelocity(target);
            else wheel.setPower(0);

            double now = wheel.getVelocity();
            if (gamepad1.aWasPressed() && running) {
                feeder.setPosition(FEED_OUT);
                sinceShot.reset();
                lowest = now;
            }
            if (sinceShot.seconds() > FEED_TIME) feeder.setPosition(FEED_IN);
            if (sinceShot.seconds() < 1.0) lowest = Math.min(lowest, now);

            telemetry.addData("Wheel", running ? "ON" : "off");
            telemetry.addData("Target", "%.0f", target);
            telemetry.addData("Now", "%.0f", now);
            telemetry.addData("Lowest in the last shot", "%.0f", lowest);
            telemetry.update();
        }
    }
}
```

1. Tape on the floor at 30, 45, 60 and 75 in from the target.
2. At each line, change the speed until 9 of 10 go in.
3. Write it into the `TABLE` in [`Launcher.java`](#code/Launcher.java).
4. Now test a place **between** two lines.

No field? Build a box at the right height: [practice field at low cost](#a/project-field).

## 7. Test it

!> A flywheel keeps turning after you switch off. Safety glasses for everybody in the room. Never stand in front, never look into it. Wait until it has stopped before you reach in. Guard always on.

- [ ] First run at low speed, everybody back. Does it shake? Then stop and fix it
- [ ] 10 shots from one line: at least 9 go in
- [ ] 4 shots in a row: is the 4th as good as the 1st?
- [ ] The same with a battery at about 12 V
- [ ] NECTAR too, if you want to shoot it. It needs its own table
- [ ] Look at the balls. Deep marks or torn pieces are not allowed (R201)

## 8. Make it better

| You see | Try |
|---|---|
| Left and right spread | Wheel shakes, or the ball does not enter in the middle |
| Long and short spread | Wait for steady speed, stiffer plates |
| 2nd shot too short | More weight on the shaft, wait longer |
| Speed never reached | Faster gears, less squeeze, [motor test](#a/motor-check) |

## Common mistakes

- Using the speed from this page. It is only a start.
- Only testing with a full battery.
- No guard "because it is only a test".

=== project-turret
title: Project: build a turret
level: Advanced
ver: TU15, SDK 12.0
sum: A ring, a gear, safe wires, and code that keeps pointing while the robot turns
tags: project, turret, aim, ring gear, heading, wires
find: turret project; how to build a turret step by step; turret code java; keep the turret pointed at the goal; turret degrees to ticks
related: turret, project-shooter, imu-basics, apriltag-biobuzz, pid-tuning
tools: gear-calc
src: BIOBUZZ Competition Manual TU15, R102 and R105 | https://ftc-resources.firstinspires.org/ftc/game/manual
src: Game Manual 0, turrets | https://gm0.org/en/latest/docs/common-mechanisms/turrets/index.html
---
Which kinds there are, and if you need one, is in [Turrets: aim without turning the robot](#a/turret). Build this one **last**, when driving, intake and shooter already work. It is an example design, not our robot.

## 1. The space

- Turn the whole top in CAD, all the way. Its corners make a circle. That circle must stay inside 18 x 24 in (R105), at **every** angle that it can reach.
- At the start, everything is inside the 18 inch cube.
- Balls come from below, through the middle. So the hole must be bigger than a ball: more than 3 in for POLLEN.

## 2. Sums first

**Gear.** Ring gear teeth / small gear teeth. Example: 120 / 30 = 4:1.

**Ticks for each degree.**

`ticks per degree = ticks per turn x ratio / 360`

Example: 537.7 x 4 / 360 = about **6.0**.

**Speed.** 312 RPM / 4 = 78 RPM, or 468° each second without load. That is plenty. A heavy turret needs a slower gearbox.

**How exact?** At 60 in, one degree is about 1 in to the side. The CELL opening is 20 in wide. So 3° of error is fine, and loose play in the gears matters less than you think.

## 3. Parts

| Part | Compare when you choose |
|---|---|
| Ring or bearing | Size of the hole, play when you push the edge |
| Small gear and motor | Teeth must match the ring |
| 2 hard stops | On the frame |
| Zero switch | Touch or magnetic, see [homing](#a/sensor-homing) |
| Cable loop or guide | Long enough for both ends |

## 4. CAD

1. The ring first, everything else around it.
2. The heaviest part, often the shooter, over the middle.
3. Slots for the motor, so that you can push the gears together.
4. Draw the wires as a thick line at both ends of the turn. Do they pull?
5. Limit the turn with metal. 150° to each side is enough for most shots.

## 5. Wires

| Name | Port | What |
|---|---|---|
| `turret` | Motor, with encoder cable | Turret motor |
| `turret zero` | Digital, odd channel for a REV Touch Sensor | Pressed in the middle position |

## 6. Code

The turret must turn **against** the robot to stay on the target. In this code, plus is to the left (counterclockwise), like the heading of the [IMU](#a/imu-basics).

```java file=Turret.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.hardware.HardwareMap;
import com.qualcomm.robotcore.hardware.TouchSensor;
import com.qualcomm.robotcore.util.Range;

import org.firstinspires.ftc.robotcore.external.navigation.AngleUnit;

/** Points a turret. Degrees, 0 is straight ahead, plus is to the left. Call update() in every loop. */
public class Turret {
    // Example numbers. Measure yours.
    static final double TICKS_PER_DEGREE = 6.0;
    static final double LIMIT = 140;              // a bit before the hard stops
    static final double KP = 0.02;                // power for each degree
    static final double START_POWER = 0.05;       // just enough to beat friction
    static final double MAX_POWER = 0.6;
    static final double CLOSE_ENOUGH = 1.5;       // degrees

    private final DcMotorEx motor;
    private final TouchSensor zero;
    private double target;
    private boolean reachable = true, hasZero;

    public Turret(HardwareMap hw) {
        motor = hw.get(DcMotorEx.class, "turret");
        zero = hw.get(TouchSensor.class, "turret zero");
        motor.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.BRAKE);
        motor.setMode(DcMotor.RunMode.STOP_AND_RESET_ENCODER);
        motor.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER);
        hasZero = zero.isPressed();               // put it in the middle before INIT
    }

    /** False: it was not in the middle at INIT. Then it will not move. */
    public boolean hasZero() {
        return hasZero;
    }

    /** Angle from the front of the robot. */
    public void aim(double degrees) {
        double wanted = AngleUnit.normalizeDegrees(degrees);
        reachable = Math.abs(wanted) <= LIMIT;
        target = Range.clip(wanted, -LIMIT, LIMIT);
    }

    /** Keeps pointing at a direction on the field while the robot turns. */
    public void aimOnField(double fieldDegrees, double robotHeading) {
        aim(fieldDegrees - robotHeading);
    }

    public double degrees() {
        return motor.getCurrentPosition() / TICKS_PER_DEGREE;
    }

    public void update() {
        double error = target - degrees();
        if (!hasZero || Math.abs(error) < CLOSE_ENOUGH) {
            motor.setPower(0);
            return;
        }
        double power = KP * error + Math.signum(error) * START_POWER;
        motor.setPower(Range.clip(power, -MAX_POWER, MAX_POWER));
    }

    /** Only shoot when this is true. */
    public boolean isOnTarget() {
        return hasZero && reachable && Math.abs(target - degrees()) < 2 * CLOSE_ENOUGH;
    }
}
```

Where do you get the direction? Begin with the IMU and a button that says "the goal is there". Later take it from [AprilTags](#a/apriltag-biobuzz) or [odometry](#a/odometry).

```java pseudo
double heading = imu.getRobotYawPitchRollAngles().getYaw(AngleUnit.DEGREES);
if (gamepad2.xWasPressed()) goal = heading + turret.degrees();   // the turret points at it now
turret.aimOnField(goal, heading);
turret.update();
```

> When the target goes behind the robot, the turret must swing the long way round. `isOnTarget()` is false until it has arrived, so no ball flies to the wrong side.

## 7. Test it

!> Keep fingers out of the ring gear. Shooter **off** and wheels in the air for all tests. Start with `MAX_POWER` at 0.2.

- [ ] Power off: turn it from stop to stop. No wire pulls
- [ ] Turn it to the left by hand. The number must go **up**. If not, [reverse the motor](#a/motor-direction)
- [ ] Turn it 90° by hand. Does the screen say 90?
- [ ] Not in the middle at INIT: it must not move
- [ ] Turn the robot by hand on the floor. The turret keeps its direction
- [ ] 100 turns from end to end, then check every cable

## Common mistakes

- Wrong sign. The turret turns with the robot and runs into the stop.
- Encoder zero at a random place.
- Limits in the code only. After one hit the zero is wrong, and so are they.

=== project-indexer
title: Project: build an indexer
level: Advanced
ver: TU15, SDK 12.0
sum: Hold the balls in a row and give the shooter exactly one at a time
tags: project, indexer, transfer, belt, feed, one ball
find: indexer project; how to build an indexer step by step; feed one ball at a time; how to stop balls before the shooter; two balls go in at once
related: transfer, sensor-count, project-shooter, project-intake, chain-belt
src: BIOBUZZ Competition Manual TU15, G407, R203 and section 9.8 | https://ftc-resources.firstinspires.org/ftc/game/manual
src: Game Manual 0, transfer mechanisms | https://gm0.org/en/latest/docs/common-mechanisms/transfers/transfer-types.html
---
The indexer sits between the intake and the shooter. It keeps up to four balls in order. Ways to move balls are in [Transfer](#a/transfer). This is an example design, not our robot.

```flow
Load: belt runs until a ball is at the top -> Wait: belt stands still -> Feed: belt gives one ball to the wheel
```

## 1. The one sum that matters

{{fig:pr-index}}

The distance from the sensor to the place where the wheel grabs the ball must be:

- **Longer** than the way the belt still rolls after you stop it. Otherwise the waiting ball touches the wheel.
- **Shorter** than a ball. Then the wheel already holds ball 1 when its end leaves the sensor, and the belt can stop for ball 2.

Example for POLLEN (2.8 in): if the belt rolls on for 0.5 in, then 1.5 in is a good place to start.

## 2. Try it by hand

A wooden channel, two strips of wood and a belt. Push four balls through. Look for the place where they get stuck. Use small, big and scratched balls.

## 3. Parts

| Part | Compare when you choose |
|---|---|
| Round belts or soft wheels | Grip, and an easy way to join them. See [chain and belt](#a/chain-belt) |
| Motor or [continuous servo](#a/crservo) | A few balls are light. You need speed control, not force |
| Smooth back wall | Thin plastic, no screw heads |
| Slots for one side | To set the squeeze |
| Beam break at the top | Close to the wheel, as in the sum |

## 4. CAD

1. Draw four balls of 2.8 in in a row, along the path. That is more than 11 in. Where does it fit? Often as a curve.
2. One side moves (belt), the other side stands still (wall). The ball rolls between them and moves at **half** the belt speed.
3. Shooting NECTAR too? Draw 3.6 in balls. One hard channel does not fit both, so one side needs to give.
4. A door or a flap to take balls out with the power off (R203).

## 5. Wires

| Name | Port | What |
|---|---|---|
| `belt` | Motor | Indexer motor |
| `beam top` | Digital | Ball in front of the wheel |

## 6. Code

```java file=Indexer.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.hardware.DigitalChannel;
import com.qualcomm.robotcore.hardware.HardwareMap;
import com.qualcomm.robotcore.util.ElapsedTime;

/** Keeps one ball ready and feeds one at a time. Call update() in every loop. */
public class Indexer {
    public enum State { LOADING, READY, FEEDING, JAMMED }

    // Example numbers.
    static final double LOAD_POWER = 0.5, FEED_POWER = 0.8;
    static final boolean BLOCKED = false;      // what getState() gives with a ball there
    static final double FEED_TIMEOUT = 1.0;    // seconds

    private final DcMotorEx belt;
    private final DigitalChannel top;
    private final ElapsedTime timer = new ElapsedTime();
    private State state = State.LOADING;
    private int fed;

    public Indexer(HardwareMap hw) {
        belt = hw.get(DcMotorEx.class, "belt");
        top = hw.get(DigitalChannel.class, "beam top");
        top.setMode(DigitalChannel.Mode.INPUT);
        belt.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.BRAKE);   // stop at once
    }

    /**
     * collecting: true while balls may move up.
     * shoot: true when the driver wants to shoot AND the wheel has the right speed.
     */
    public State update(boolean collecting, boolean shoot) {
        boolean ball = top.getState() == BLOCKED;
        switch (state) {
            case LOADING:
                belt.setPower(!ball && (collecting || shoot) ? LOAD_POWER : 0);
                if (ball) go(State.READY);
                break;
            case READY:
                belt.setPower(0);
                if (!ball) go(State.LOADING);          // somebody took it out
                else if (shoot) go(State.FEEDING);
                break;
            case FEEDING:
                belt.setPower(FEED_POWER);
                if (!ball) {                           // its end has left the sensor
                    belt.setPower(0);
                    fed++;
                    go(State.LOADING);
                } else if (timer.seconds() > FEED_TIMEOUT) {
                    belt.setPower(0);
                    go(State.JAMMED);
                }
                break;
            case JAMMED:
                belt.setPower(0);                      // wait for the driver
                break;
        }
        return state;
    }

    /** For a button. Runs back while you hold it, then starts again. */
    public void clear() {
        belt.setPower(-0.5);
        state = State.LOADING;
    }

    private void go(State next) {
        state = next;
        timer.reset();
    }

    public int fed() {
        return fed;
    }
}
```

Use it like this. The indexer waits for the wheel, so each ball flies at the right speed:

```java pseudo
boolean speedOk = Math.abs(wheel.getVelocity() - target) < 40;
if (gamepad2.left_bumper) indexer.clear();
else indexer.update(intakePower > 0, gamepad2.right_bumper && speedOk);
if (indexer.fed() > lastFed) balls--;      // one has left
```

> With this indexer the belt feeds the wheel, so you do not need the feeder servo in [`Launcher.java`](#code/Launcher.java). Keep only its speed table.

Balls that touch can look like one long ball. Put the beam near the **edge** of the balls, as shown in [count the balls](#a/sensor-count).

## 7. Test it

!> Shooter wheel **off** for the first three tests. Power off before you reach in.

- [ ] Load 4 balls. The first one stops before the wheel, 20 times
- [ ] One press gives exactly one ball, 20 times
- [ ] Hold a ball so that it cannot move: JAMMED after 1 second
- [ ] Now with the wheel on: 4 balls, 4 good shots, 10 times
- [ ] Drive hard with 4 balls. Does one creep into the wheel?

## 8. Make it better

| You see | Try |
|---|---|
| Two balls at once | Sensor nearer to the wheel, less feed power, or a gate with a servo |
| Ball touches the wheel while waiting | Sensor further away, or lower load power |
| Balls get stuck at the bottom | The belt must reach down to the intake roller |
| Too slow | Feed power up, and a wheel that recovers faster |

## Common mistakes

- The sensor sits at any place where it fits. Do the sum first.
- Belt set to float. It rolls on and pushes the ball into the wheel.
- No way to run backward.

=== project-field
title: Project: a practice field at low cost
level: Beginner
ver: TU15
sum: Build only the parts you practise on, with sizes from the official documents
tags: project, practice field, low cost, tiles, hive, flower, diy, apriltag
find: practice field at low cost; how to build a practice field; cheap ftc field; how big is an ftc field; hive dimensions; flower dimensions; how high is the cell; print apriltags
related: driver-practice, project-shooter, biobuzz-game, apriltag-biobuzz, workshop-safety
src: FIRST Playing Field Resources | https://ftc-resources.firstinspires.org/ftc/field
src: BIOBUZZ Competition Manual TU15, section 9 | https://ftc-resources.firstinspires.org/ftc/game/manual
src: Initial Field Element Assembly Guide V1.0 | https://ftc-resources.firstinspires.org/ftc/field/initialfieldguide
src: Event Field Setup Guide V1.0 | https://ftc-resources.firstinspires.org/ftc/field/eventfieldguide
src: Field Acceptance Checklist 26-27.3 | https://ftc-resources.firstinspires.org/ftc/field/field-check
src: FTC Docs, playing field resources | https://ftc-docs.firstinspires.org/en/latest/game_specific_resources/playing_field_resources/playing_field_resources.html
---
You do not need a full field to practise. You need the floor, one target at the right height, and real balls.

> Practice parts are only for practice. At an event the official field decides. Sizes taken from the field CAD have a general tolerance of about 1 inch, and the manual tells teams to plan for small differences.

## Four steps, from cheap to complete

| Step | What you have | What you can practise |
|---|---|---|
| 1 | Real balls and a few tiles | Intake, driving |
| 2 | A box at CELL height | Shooting |
| 3 | A FLOWER model and printed AprilTags | Placing, aiming |
| 4 | An official **partial** field | Tipping the HIVE, whole routines |

Ask first: other teams near you, last season's teams, your event partner. Many share a field or sell used tiles. Compare the price of new and used, and add the shipping.

## The official sizes

All from the manual, section 9, and the Field Acceptance Checklist.

| Part | Size |
|---|---|
| Field inside the walls | 144 x 144 in (366 x 366 cm) |
| One tile | 24 x 24 x 0.59 in (61 x 61 x 1.5 cm), 36 in total |
| CELL opening | About 20 in wide, 14 in tall, 12 in deep |
| Bottom edge of the opening, CELL up | 53.5 in (135.9 cm) above the tiles, ± 0.5 in |
| HIVE frame on the floor | 49.46 x 38.95 in (125.7 x 99 cm) |
| FLOWER top opening | About 4 in wide, 21.5 in (54.6 cm) above the tiles, ± 0.25 in |
| FLOWER opening at the bottom | About 3.55 in tall and 3.57 in deep |
| LOADING ZONE | 23 x 11 in, with the tape |
| POLLEN, NECTAR | About 2.8 in and 3.6 in |
| One AprilTag | 3.25 in (8.25 cm), family 36h11 |

{{fig:pr-height}}

The angle of the CELL and small details are in the official field CAD, linked on the [Playing Field Resources](https://ftc-resources.firstinspires.org/ftc/field) page. Open it there and measure. FIRST says that it is the official model of the field.

## Step 1: floor and balls

{{fig:pr-field}}

- **9 tiles** make a quarter field of 72 x 72 in (183 x 183 cm). The manual names the tile: FIRST Tech Challenge Field Soft Tiles, am-2499, or equal ones. Other foam can be harder or smoother. Then your robot drives differently.
- Put them on a **hard, flat** floor, as the setup guide says.
- **Balls: buy the real ones.** Grip, weight and size decide how your intake and shooter work. The manual gives the part numbers am-5851 (POLLEN) and am-5852 (NECTAR). Eight POLLEN are enough to begin.
- Walls: straight boards on two sides, fixed so that they do not fall over. The wall does not need to be the official one.

## Step 2: a box at CELL height

You need: a box or a wood frame with an opening of 20 x 14 in and 12 in deep, a strong stand, and a net or sheet behind it.

1. Make the opening. Cardboard is fine for the first week.
2. Mount it so that the bottom edge of the opening is **53.5 in** above the tiles. Tilt it as in the official CAD.
3. Put soft cloth inside, so balls do not jump out.
4. Put it at the inner corner of your 9 tiles. The HIVE stands in the middle of the field.

!> A target at this height can fall on somebody. Give it a wide base with weight on it, or fix it to a wall. Pull on the top edge before you use it. Sawing and drilling only with an adult or mentor and with safety glasses.

A box does not tip. Count the balls: with a well set HIVE, the **8th** POLLEN in an empty CELL makes it tip. After 8, walk over and turn to the "other side".

## Step 3: FLOWER and AprilTags

**FLOWER.** A tube or four thin pipes between two rings. The top ring has an opening of 4 in at a height of 21.5 in, and there is a 3.55 in tall opening at the bottom. Test it as the checklist does: a POLLEN must stay in it by itself, and come out when you pull it to the side.

**AprilTags.** FIRST has printable sheets for A4 and US Letter on the same page.

1. Print at **100%** or "actual size". Never "fit to page".
2. Measure one tag: 3.25 in (8.25 cm). A wrong size gives a wrong distance.
3. Glue it on flat, stiff board. A bent tag is read badly.
4. Use the right numbers: 30 to 37 for the red CELLS, 38 to 45 for the blue ones.
5. On the real field the tags are on the **bottom** of the CELL and look down. Copy that too.

Then check it with the [AprilTag guide](#a/apriltag-biobuzz).

## Step 4: a partial field

FIRST's assembly guide also lists a **partial field**. Per that list you get the frame with one HIVE (red or blue), 2 FLOWERS, 20 POLLEN and 8 NECTAR. Tiles and walls are not on that list. FTC Docs says that a partial set costs less and fits teams without room for a full field.

Look for sellers under "Where to Buy" on the resources page.

## No room at all?

- 4 tiles are enough to test an intake.
- Tape on the floor of a hall shows the 144 in square. Ask first, and use tape that comes off.
- Drive a match on the screen: [our simulator](#a/gforce-simulator).

## Test it

- [ ] Measure all heights **from the top of the tiles**, not from the floor
- [ ] Shake the target. Does it stand?
- [ ] Drive the robot against the walls slowly
- [ ] Write on each part what is different from the real one

## Common mistakes

- Heights measured from the floor. The tile is 0.59 in thick.
- Tennis balls in place of POLLEN. All your numbers will be wrong.
- Every part built before anybody has driven. Start with step 1 today.
