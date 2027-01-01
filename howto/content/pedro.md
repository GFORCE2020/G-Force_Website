=== pedro-start
title: Pedro Pathing 3: install and first setup
level: Intermediate
ver: Pedro Pathing 3
sum: What it needs, how to add it, and the Constants file
tags: pedro pathing, install, constants, follower, quickstart
find: how to install pedro pathing; what is pedro pathing; pedro pathing constants; what is a follower; pedro pathing 3 setup; can I use pedro pathing with tank drive
related: pedro-autotune, pedro-auto, odometry, rr-start
src: Pedro Pathing docs | https://pedropathing.com/docs/pathing
src: Pedro Pathing docs, Pinpoint | https://pedropathing.com/docs/pathing/tuning/localization/pinpoint
src: Pedro Pathing quickstart | https://github.com/Pedro-Pathing/Quickstart
---
Pedro Pathing follows curves and corrects the robot all the time. If something pushes it, it goes back to the path.

## You need

- A drivetrain that moves sideways: **mecanum** or **swerve**. Tank will not work.
- A localizer: Pinpoint, OctoQuad, OTOS, two wheels, three wheels, or three wheels and IMU. A **localizer** tells the robot where it is. **Pinpoint** is a small goBILDA computer that reads two odometry wheels and has its own IMU. **OTOS** is a SparkFun sensor that looks at the floor, like a computer mouse, and also has an IMU.
- **Android Studio**. OnBot Java and Blocks will not work.

## Install

**Easy way:** File, New, Project from Version Control, then `https://github.com/Pedro-Pathing/Quickstart.git`

**Into your project:** in `build.dependencies.gradle`:

```groovy
repositories {
    maven { url 'https://repo.dairy.foundation/releases/' }
}

dependencies {
    implementation 'com.pedropathing:revhub:3.0.2'
    implementation 'com.pedropathing:tuning:1.0.3'
    implementation 'com.pedropathing.ivy:pedro:1.1.1'   // optional: Ivy commands
}
```

Sync, then copy the `pedro` folder from the quickstart into your teamcode folder. Check the docs for newer numbers.

## The Constants file

This one file describes your robot. AutoTune writes most of the numbers for you.

```java pedro file=Constants.java
package org.firstinspires.ftc.teamcode.pedro;

import com.pedropathing.algorithm.Foresight;
import com.pedropathing.algorithm.ForesightConfig;
import com.pedropathing.follower.Follower;
import com.pedropathing.revhub.drivetrains.Mecanum;
import com.pedropathing.revhub.drivetrains.MecanumConfig;
import com.pedropathing.revhub.localizers.PinpointConfig;
import com.pedropathing.revhub.localizers.PinpointLocalizer;
import com.qualcomm.hardware.gobilda.GoBildaPinpointDriver;
import com.qualcomm.robotcore.hardware.DcMotorSimple;
import com.qualcomm.robotcore.hardware.HardwareMap;

public class Constants {
    public static MecanumConfig drivetrainConfig = new MecanumConfig(c -> {
        c.frontLeftName.set("front left");
        c.backLeftName.set("back left");
        c.frontRightName.set("front right");
        c.backRightName.set("back right");
        c.frontLeftDirection.set(DcMotorSimple.Direction.REVERSE);
        c.backLeftDirection.set(DcMotorSimple.Direction.REVERSE);
        c.frontRightDirection.set(DcMotorSimple.Direction.FORWARD);
        c.backRightDirection.set(DcMotorSimple.Direction.FORWARD);
    });

    // AutoTune gives you these numbers. The ones here are only examples.
    public static PinpointConfig localizerConfig = new PinpointConfig(c -> {
        c.name.set("pinpoint");
        c.xPodOffset.set(2.187);     // inches from the turning center of the robot
        c.yPodOffset.set(-4.572);    // inches too
        c.xPodDirection.set(GoBildaPinpointDriver.EncoderDirection.FORWARD);
        c.yPodDirection.set(GoBildaPinpointDriver.EncoderDirection.FORWARD);
    });

    // Empty until you run the Foresight tuner. Paste its Java here.
    public static ForesightConfig foresightConfig = new ForesightConfig(c -> {
    });

    public static Follower create(HardwareMap hw) {
        return new Follower(
                new PinpointLocalizer(hw, localizerConfig),
                new Mecanum(hw, drivetrainConfig),
                new Foresight(foresightConfig));
    }
}
```

The two pod offsets are in **inches** in Pedro 3, unless you set `offsetUnits` to something else. goBILDA's own Pinpoint sample uses millimetres, so do not copy its numbers. AutoTune can measure them for you.

The **Follower** joins three things: a localizer (where am I), a drivetrain (how do I move) and an algorithm (how do I correct). **Foresight** is Pedro 3's algorithm.

!> Pedro 2 code does not work in Pedro 3. If a guide uses `PathChain`, `FollowerBuilder` or `new BezierLine`, it is for an older version.

Next: [tune it with AutoTune](#a/pedro-autotune).

=== pedro-auto
title: Build a Pedro autonomous
level: Intermediate
ver: Pedro Pathing 3 with Ivy 1.1
sum: Poses, lines, curves and headings, then a full program
tags: pedro pathing, autonomous, path, curve, line, interpolation, pose factory
find: how to make a pedro pathing autonomous; pedro pathing curve; how to set heading in pedro; pedro coordinates; mirror a path for blue alliance; what is a control point
related: ivy, pedro-visualizer, pedro-start, auto-reliable
src: Pedro autonomous guide | https://pedropathing.com/docs/pathing/guide/auto-usage
src: Pedro coordinates | https://pedropathing.com/docs/pathing/reference/coordinates
---
## Coordinates

{{fig:rrfield}}

Zero is the bottom left corner. x and y go from **0 to 144** inches. 0° points right and left turns are positive.

Your numbers come from FTC or Road Runner coordinates? Use `x' = y + 72`, `y' = 72 - x`, and take 90° off the heading.

## Parts of a path

```java pseudo
PoseFactory p = PoseFactory.degrees();        // write angles in degrees
Pose start = p.of(24, 24, 0);
Pose bend  = p.of(36, 60, 0);                 // control point: pulls the line, robot does not touch it
Pose score = p.of(48, 48, 90);

line(start, score)                            // straight
curve(start, bend, score)                     // curve
```

## Where does the robot look?

| Add this | The robot looks |
|---|---|
| nothing, or `.tangent()` | where it drives |
| `.reverseTangent()` | backwards along the path |
| `.linear(a, b)` | turns slowly from a to b |
| `.constant(a)` | always the same way |
| `.facingPoint(a)` | always at one point, good for aiming |

## The program

```java pedro file=PedroAuto.java with=Constants.java
package org.firstinspires.ftc.teamcode.pedro;

import static com.pedropathing.api.Paths.curve;
import static com.pedropathing.api.Paths.line;
import static com.pedropathing.ivy.Scheduler.schedule;
import static com.pedropathing.ivy.commands.Commands.waitMs;
import static com.pedropathing.ivy.groups.Groups.sequential;
import static com.pedropathing.ivy.pedro.PedroCommands.follow;

import com.pedropathing.api.PoseFactory;
import com.pedropathing.follower.Follower;
import com.pedropathing.ivy.Command;
import com.pedropathing.ivy.Scheduler;
import com.pedropathing.math.Pose;
import com.pedropathing.paths.Path;
import com.qualcomm.robotcore.eventloop.opmode.Autonomous;
import com.qualcomm.robotcore.eventloop.opmode.OpMode;

@Autonomous(name = "Pedro auto", group = "Test")
public class PedroAuto extends OpMode {
    private final PoseFactory p = PoseFactory.degrees();
    private final Pose start = p.of(24, 24, 0);
    private final Pose score = p.of(48, 48, 90);
    private final Pose bend = p.of(72, 40, 0);
    private final Pose park = p.of(72, 72, 90);

    private Follower follower;

    private Path toScore() {
        return line(start, score).linear(start, score);
    }

    private Path toPark() {
        return curve(score, bend, park).constant(score);
    }

    private Command routine() {
        return sequential(
                follow(follower, toScore()),
                waitMs(500),                 // put your scoring command here
                follow(follower, toPark()));
    }

    @Override
    public void init() {
        Scheduler.reset();
        follower = Constants.create(hardwareMap);
        follower.setPose(start);
        follower.update();
    }

    @Override
    public void start() {
        schedule(routine());
    }

    @Override
    public void loop() {
        follower.update();                   // every loop, no exceptions
        Scheduler.execute();

        telemetry.addData("X", "%.1f", follower.pose().x());
        telemetry.addData("Y", "%.1f", follower.pose().y());
        telemetry.addData("Heading", "%.0f", Math.toDegrees(follower.pose().heading()));
        telemetry.addData("Mode", follower.mode());
    }
}
```

## Without Ivy

Use a [state machine](#a/auto-state). Start a path with `follower.follow(path)` and go to the next step when `!follower.isBusy()`.

## Slow down one path

```java pseudo
line(a, b).linear(a, b).with(Constants.foresightConfig.maxPathSpeed.at(0.5));
```

## Both alliances

The BIOBUZZ field is **turned** by 180 degrees between red and blue. `p.mirrorAroundPoint(72, 72)` gives you a new factory that turns every pose around the middle of the field. In a season with a mirrored field you would use `p.mirrorX(72)`. See [one autonomous for red and blue](#a/auto-red-blue).

## Common mistakes

- `follower.update()` is missing, or something in the loop waits. The robot drives on without control.
- `setPose` is not where the robot stands.
- Control points very close together make sharp corners. The robot cannot follow them fast.

=== pedro-teleop
title: Pedro in TeleOp, with a button that drives for you
level: Intermediate
ver: Pedro Pathing 3
sum: Manual and field centric driving, plus an automatic move you can cancel
tags: pedro pathing, teleop, field centric, manual, automatic drive
find: how to use pedro pathing in teleop; automatic drive to a point in teleop; pedro field centric; how to hold position in teleop
related: pedro-auto, field-centric, mecanum-teleop
src: Pedro TeleOp guide | https://pedropathing.com/docs/pathing/guide/teleop-usage
---
The follower knows where the robot is. So in TeleOp you can press a button and the robot drives to the right place alone.

```java pedro file=PedroTeleOp.java with=Constants.java
package org.firstinspires.ftc.teamcode.pedro;

import static com.pedropathing.api.Paths.line;

import com.pedropathing.api.PoseFactory;
import com.pedropathing.follower.Follower;
import com.pedropathing.follower.ManualDrive;
import com.pedropathing.math.Pose;
import com.qualcomm.robotcore.eventloop.opmode.OpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;

@TeleOp(name = "Pedro TeleOp", group = "Match")
public class PedroTeleOp extends OpMode {
    private final Pose start = PoseFactory.degrees().of(72, 72, 90);   // example
    private final Pose score = PoseFactory.degrees().of(48, 96, 135);  // example

    private Follower follower;
    private boolean automatic;

    @Override
    public void init() {
        follower = Constants.create(hardwareMap);
        follower.setPose(start);
        follower.update();
    }

    @Override
    public void loop() {
        double forward = -gamepad1.left_stick_y;
        double right = gamepad1.left_stick_x;
        double turn = gamepad1.right_stick_x;
        boolean driverMoves = Math.abs(forward) + Math.abs(right) + Math.abs(turn) > 0.15;

        if (gamepad1.aWasPressed()) {
            Pose now = follower.pose();
            follower.follow(line(now, score).linear(now, score));
            automatic = true;
        }
        // Touching a stick always gives control back to the driver.
        if (automatic && driverMoves) automatic = false;

        if (!automatic) {
            follower.manual(ManualDrive.fieldCentric(
                    forward, right, turn, follower.pose().heading()));
        }
        follower.update();

        telemetry.addData("Automatic", automatic);
        telemetry.addData("Position", "%.1f, %.1f", follower.pose().x(), follower.pose().y());
    }
}
```

## Keep the position from autonomous

TeleOp starts fresh, so it does not know where autonomous ended. Save it in a `static` variable.

```java pseudo
public class Memory { public static Pose last; }

// autonomous, at the end of loop()
Memory.last = follower.pose();

// TeleOp, in init()
follower.setPose(Memory.last != null ? Memory.last : start);
```

A static value stays as long as the robot app runs. It is gone after a power cycle.

## Test it safely

1. Start in an empty space. Choose a goal 24 inches away.
2. Press A, then touch a stick at once. The robot must give control back.
3. Only then try longer moves. The robot does **not** see other robots or walls.

=== ivy
title: Ivy: commands for mechanisms and paths
level: Advanced
ver: Ivy 1.1
sum: Run things after each other or together, without a big switch
tags: ivy, commands, sequential, parallel, pedro pathing, scheduler
find: what is ivy; how to run two commands at once in pedro; pedro pathing commands; how to make a command; move the lift while following a path
related: pedro-auto, auto-state, lift-basics
src: Ivy docs | https://pedropathing.com/docs/ivy
---
Ivy is Pedro's command library. A **command** is one job with a start, a repeat, an end test and a clean up.

## Make a command

```java pedro file=LiftCommands.java
package org.firstinspires.ftc.teamcode.pedro;

import com.pedropathing.ivy.Command;
import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.hardware.HardwareMap;
import com.qualcomm.robotcore.util.ElapsedTime;

public class LiftCommands {
    private final DcMotorEx lift;
    private final ElapsedTime timer = new ElapsedTime();

    public LiftCommands(HardwareMap hw) {
        lift = hw.get(DcMotorEx.class, "lift");
        lift.setMode(DcMotor.RunMode.STOP_AND_RESET_ENCODER);
        lift.setTargetPosition(0);
        lift.setMode(DcMotor.RunMode.RUN_TO_POSITION);
    }

    public Command goTo(int ticks) {
        return Command.build()
                .setStart(() -> {
                    timer.reset();
                    lift.setTargetPosition(ticks);
                    lift.setPower(0.6);
                })
                .setDone(() -> Math.abs(lift.getCurrentPosition() - ticks) < 15
                        || timer.seconds() > 2.0)
                .requiring(lift);
    }
}
```

`requiring(lift)` tells Ivy that this command uses the lift. Two commands cannot fight over it.

## Put commands together

| Method | Meaning |
|---|---|
| `sequential(a, b)` | a, then b |
| `parallel(a, b)` | Both. Ends when **all** are done |
| `race(a, b)` | Both. Ends when the **first** is done |
| `deadline(a, b)` | Both. Ends when **a** is done |
| `waitMs(500)` | Wait without blocking |
| `waitUntil(() -> x)` | Wait for something to become true |
| `instant(() -> ...)` | Do it once |
| `conditional(test, a, b)` | Choose one |

```java pseudo
Command routine = sequential(
    parallel(
        follow(follower, toScore()),
        lift.goTo(800)),
    instant(() -> claw.open()),
    waitMs(250),
    race(
        follow(follower, toBalls()),
        waitUntil(() -> beam.isBlocked())),    // stop early when we have a ball
    lift.goTo(0));
```

## Remember these three

1. `Scheduler.reset()` in `init()`. Otherwise old commands from the last run may still be there.
2. `schedule(...)` one time, in `start()`.
3. `Scheduler.execute()` in every `loop()`.

=== pedro-codes
title: Pedro codes, explained: 4 programs
level: Intermediate
ver: Pedro Pathing 3 with Ivy 1.1
sum: Four Pedro Pathing programs: the idea first, then a picture, then code with a comment on every step
tags: pedro pathing, code, example, explained, autonomous, teleop, ivy, launcher, intake, red and blue, ready code
find: pedro pathing example code; pedro pathing full autonomous; pedro teleop code; pedro red and blue; how to cancel a path in pedro; pedro launcher code
related: rr-codes, pedro-auto, pedro-teleop, ivy, pedro-autotune, auto-red-blue
src: Pedro autonomous guide | https://pedropathing.com/docs/pathing/guide/auto-usage
src: Pedro TeleOp guide | https://pedropathing.com/docs/pathing/guide/teleop-usage
src: Ivy docs | https://pedropathing.com/docs/ivy
---
Do not copy these yet. Each program starts with **the idea**. Read that, look at the picture, then read the code. If you understand it, you can change it when something goes wrong at an event.

| Program | What you learn |
|---|---|
| 1. Drive test | Can I trust where the robot thinks it is? |
| 2. Launcher and intake | How to turn a job into a **command** |
| 3. Match autonomous | How to put commands and paths in order |
| 4. TeleOp | How the driver and the robot share control |

Using Road Runner? The same four programs are in [Road Runner codes](#a/rr-codes). Never mix the two in one program.

!> These codes compile, but we have not run them on a robot. Run [AutoTune](#a/pedro-autotune) first. Every position, speed and servo number is an **example**. Change them to yours.

## Four words to know first

- **Pose**: where the robot is and where it looks. Three numbers: x, y and heading.
- **Path**: the line the robot must drive, from one pose to another.
- **Follower**: the part of Pedro that keeps the robot on the path. You must call `follower.update()` in every loop.
- **Command**: one small job, like "turn the intake on". Ivy, Pedro's helper library, runs them.

{{fig:rrfield}}

Pedro's zero is the **bottom left corner**, and the field goes from 0 to 144 inches. `PoseFactory.degrees()` lets us write angles in degrees.

## You need

- Your own [Constants file](#a/pedro-start), already tuned
- Ivy in your Gradle file
- Motors named `launcher` and `intake`, and a servo named `feeder`

## 1. Drive test

### The idea

A robot cannot see the floor. It **counts wheel turns** and works out where it must be. That guess is called localization. If the guess is wrong, every path is wrong too, even with perfect code.

So the first program asks one question: drive away, come back, how far off are you?

{{fig:linetest}}

{{img:odo-robot|Small extra wheels between the big ones only measure. They do not push, so they slip less.}}

### Why there is a step number

Pedro's `follow()` does **not** wait. It says "start this path" and your program goes on at once. So the code needs to remember where it is in the plan. That is the job of `step`: 0 means going, 1 means coming back.

### The code

```java pedro file=PedroLineTest.java with=Constants.java
package org.firstinspires.ftc.teamcode.pedro;

import static com.pedropathing.api.Paths.line;

import com.pedropathing.api.PoseFactory;
import com.pedropathing.follower.Follower;
import com.pedropathing.math.Pose;
import com.qualcomm.robotcore.eventloop.opmode.Autonomous;
import com.qualcomm.robotcore.eventloop.opmode.OpMode;

@Autonomous(name = "Pedro line test", group = "Test")
public class PedroLineTest extends OpMode {
    // A factory makes poses. This one takes x, y and an angle in degrees.
    private final PoseFactory p = PoseFactory.degrees();
    private final Pose start = p.of(48, 72, 0);
    private final Pose end = p.of(96, 72, 0);      // 48 inches away. Keep this space free.

    private Follower follower;
    private int step;                              // 0 = going, 1 = coming back

    @Override
    public void init() {
        follower = Constants.create(hardwareMap);  // your motors and your tuning
        follower.setPose(start);                   // tell the robot where it stands
        follower.update();
    }

    @Override
    public void start() {
        // STEP 1: begin the first path. constant(start) means: always look the same way.
        follower.follow(line(start, end).constant(start));
    }

    // loop() runs many times each second. Nothing in here may wait.
    @Override
    public void loop() {
        follower.update();                         // read the wheels, correct, drive a bit

        // STEP 2: the first path is finished, so begin the way back. Only once.
        if (step == 0 && !follower.isBusy()) {
            follower.follow(line(end, start).constant(start));
            step = 1;
        }

        // STEP 3: show how far we are from where we began.
        Pose now = follower.pose();
        telemetry.addData("Step", step == 0 ? "going" : follower.isBusy() ? "coming back" : "done");
        telemetry.addData("X error", "%.2f in", now.x() - start.x());
        telemetry.addData("Y error", "%.2f in", now.y() - start.y());
        telemetry.addData("Heading", "%.1f deg", Math.toDegrees(now.heading()));
    }
}
```

### What the result tells you

Read the numbers when the screen says **done**.

| Screen says | Tape says | It means |
|---|---|---|
| About 0 | About 0 | Good. Go to program 2 |
| About 0 | 3 inches off | The robot **thinks** it is right. The localizer is wrong. Tune it again |
| 3 inches off | 3 inches off | The localizer is right, but the robot does not follow well. Run AutoTune again |

**Try it:** push the robot sideways while it drives. Pedro goes back to the line.

## 2. Launcher, feeder and intake

### The idea

Imagine a cook with two pans. They do not stare at one pan until it is done. They look at pan one, look at pan two, look at pan one again.

A robot must work the same way. If your code waits for the launcher with `sleep`, the follower gets no updates and the robot drives on without control. So Ivy uses **commands**: small jobs it can check again and again.

{{fig:commandrun}}

### Why we wait for the speed

{{img:our-launcher|The launcher on our robot. A heavy wheel keeps more of its speed when a ball goes through.}}

{{fig:shotwait}}

A fixed wait like "half a second" is a guess. A full battery is faster than an empty one. Checking the **real speed** is right every time. But we also add a limit of 2 seconds, because a broken encoder cable must not stop the whole autonomous.

### The code

This file does not run alone. Programs 3 and 4 use it.

```java pedro file=PedroScorer.java
package org.firstinspires.ftc.teamcode.pedro;

import static com.pedropathing.ivy.commands.Commands.instant;
import static com.pedropathing.ivy.commands.Commands.waitMs;
import static com.pedropathing.ivy.groups.Groups.sequential;

import com.pedropathing.ivy.Command;
import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.hardware.HardwareMap;
import com.qualcomm.robotcore.hardware.Servo;
import com.qualcomm.robotcore.util.ElapsedTime;

import java.util.ArrayList;
import java.util.List;

public class PedroScorer {
    // All numbers live here, so you change them in one place. These are examples.
    static final double SPEED = 1200;     // launcher, in encoder ticks per second
    static final double TOLERANCE = 50;   // this close to SPEED is good enough
    static final double FEED_REST = 0.2;  // servo position: waiting
    static final double FEED_PUSH = 0.5;  // servo position: pushes one ball into the wheel

    private final DcMotorEx launcher;     // DcMotorEx, because we need its real speed
    private final DcMotor intake;
    private final Servo feeder;

    public PedroScorer(HardwareMap hw) {
        // The names in quotes must match your robot configuration exactly.
        launcher = hw.get(DcMotorEx.class, "launcher");
        intake = hw.get(DcMotor.class, "intake");
        feeder = hw.get(Servo.class, "feeder");
        launcher.setMode(DcMotor.RunMode.RUN_USING_ENCODER);   // needed for setVelocity
    }

    // An instant command does one thing and is finished at once.
    // The motor keeps running after it, until somebody tells it to stop.
    public Command spinUp()    { return instant(() -> launcher.setVelocity(SPEED)); }
    public Command intakeOn()  { return instant(() -> intake.setPower(0.8)); }
    public Command intakeOff() { return instant(() -> intake.setPower(0)); }

    /** Waits until the wheel is fast enough, but never more than 2 seconds. */
    private Command waitForSpeed() {
        ElapsedTime timer = new ElapsedTime();
        return Command.build()
                // When this command begins: set the clock to zero.
                .setStart(timer::reset)
                // In every loop: are we done? Yes if the speed is right, OR if 2 seconds are over.
                .setDone(() -> Math.abs(launcher.getVelocity() - SPEED) < TOLERANCE
                        || timer.seconds() > 2.0);
    }

    /** Shoots this many balls. Waits for the speed before each one. */
    public Command shoot(int balls) {
        List<Command> steps = new ArrayList<>();                    // a to-do list
        steps.add(spinUp());
        for (int i = 0; i < balls; i++) {
            steps.add(waitForSpeed());                              // 1. fast enough?
            steps.add(instant(() -> feeder.setPosition(FEED_PUSH)));  // 2. push the ball
            steps.add(waitMs(250));                                 // 3. let the servo move
            steps.add(instant(() -> feeder.setPosition(FEED_REST)));  // 4. servo back
            steps.add(waitMs(250));                                 // 5. next ball rolls in
        }
        return sequential(steps.toArray(new Command[0]));           // do the list from top to bottom
    }

    /** Stops everything at once. A normal method, not a command, so it works immediately. */
    public void stop() {
        launcher.setVelocity(0);
        intake.setPower(0);
        feeder.setPosition(FEED_REST);
    }
}
```

### The part people get wrong

`waitMs(250)` is not `sleep(250)`. `sleep` freezes your program. `waitMs` only says "I am not finished yet", and the follower keeps driving.

**Try it:** change `TOLERANCE` to 10. Do the shots get better, or does the robot only wait longer?

## 3. Full match autonomous

### The idea

An autonomous is a list: go, shoot, collect, come back, shoot, park. Three ideas make it good:

1. **Do two things at once.** The wheel gets fast while the robot drives.
2. **Look at the clock.** Do not start a trip that you cannot finish.
3. **Write it once for red.** Let the code work out blue.

{{fig:together}}

### Walk through it

{{tool:auto-steps}}

### The four words that build the plan

| Word | Meaning |
|---|---|
| `sequential(a, b)` | First a, then b |
| `parallel(a, b)` | Both together. It ends when both are done |
| `conditional(test, a, b)` | Ask a question. Yes: do a. No: do b |
| `instant(...)` | Do one thing now |

### How red becomes blue

The BIOBUZZ field is **turned** by 180° between red and blue. The middle is at 72, 72. So `p.mirrorAroundPoint(72, 72)` gives us a new factory, and every pose it makes is already on the blue side: 144 - x, 144 - y, heading + 180.

| Spot | Red: x, y, heading | Blue: x, y, heading |
|---|---|---|
| Start | 36, 132, -90° | 108, 12, 90° |
| Score | 48, 96, -45° | 96, 48, 135° |
| Balls | 24, 72, 180° | 120, 72, 0° |
| Park | 60, 84, -90° | 84, 60, 90° |

!> These spots are **examples to show the idea**. They are not BIOBUZZ positions, and this Park spot scores nothing. In BIOBUZZ, PARK counts only when the robot is at least partly inside your **own** alliance's LOADING ZONE. Measure your field and put in your own numbers.

In another season the field may be **mirrored** and not turned. Then use `p.mirrorX(72)`. Check the field drawing every year. More in [one autonomous for red and blue](#a/auto-red-blue).

### The code

```java pedro file=PedroMatchAuto.java with=Constants.java,PedroScorer.java
package org.firstinspires.ftc.teamcode.pedro;

import static com.pedropathing.api.Paths.line;
import static com.pedropathing.ivy.Scheduler.schedule;
import static com.pedropathing.ivy.commands.Commands.conditional;
import static com.pedropathing.ivy.commands.Commands.instant;
import static com.pedropathing.ivy.commands.Commands.waitMs;
import static com.pedropathing.ivy.groups.Groups.parallel;
import static com.pedropathing.ivy.groups.Groups.sequential;
import static com.pedropathing.ivy.pedro.PedroCommands.follow;

import com.pedropathing.api.PoseFactory;
import com.pedropathing.follower.Follower;
import com.pedropathing.ivy.Command;
import com.pedropathing.ivy.Scheduler;
import com.pedropathing.math.Pose;
import com.qualcomm.robotcore.eventloop.opmode.Autonomous;
import com.qualcomm.robotcore.eventloop.opmode.OpMode;
import com.qualcomm.robotcore.util.ElapsedTime;

@Autonomous(name = "Pedro match auto", group = "Match")
public class PedroMatchAuto extends OpMode {
    static final double LAST_CYCLE_START = 20;   // seconds. After this, only park. Time your own cycle!

    private final ElapsedTime timer = new ElapsedTime();   // our match clock
    private Follower follower;
    private PedroScorer scorer;
    private boolean blue;                        // false = red
    private Pose start, score, balls, park;

    // ---------- the spots ----------

    /** Write every spot for red. The factory turns them for blue. */
    private void setSpots() {
        PoseFactory p = PoseFactory.degrees();
        if (blue) p = p.mirrorAroundPoint(72, 72);   // turned by 180 degrees around the middle
        start = p.of(36, 132, -90);
        score = p.of(48, 96, -45);
        balls = p.of(24, 72, 180);
        park = p.of(60, 84, -90);
        follower.setPose(start);                 // tell the robot where it stands
    }

    // ---------- the parts of our plan ----------

    /** Drive in a straight line, and turn slowly from the first heading to the second. */
    private Command drive(Pose from, Pose to) {
        return follow(follower, line(from, to).linear(from, to));
    }

    /** One trip: score to balls, back to score, shoot. */
    private Command cycle() {
        return sequential(
                scorer.intakeOn(),               // intake first, so it is ready
                drive(score, balls),
                waitMs(300),                     // give the balls time to come in
                parallel(                        // these two happen together:
                        drive(balls, score),     //   drive back
                        sequential(waitMs(500), scorer.intakeOff())),   //   intake off after half a second
                scorer.shoot(3));
    }

    /** Do one more trip, but only if there is time. If not, do nothing. */
    private Command cycleIfTime() {
        // () -> means: ask this question later, when we get here. Not now.
        return conditional(() -> timer.seconds() < LAST_CYCLE_START, cycle(), instant(() -> { }));
    }

    /** The whole autonomous, from top to bottom. */
    private Command routine() {
        return sequential(
                scorer.spinUp(),                 // starts the wheel and is done at once,
                drive(start, score),             // so the wheel gets fast while we drive
                scorer.shoot(3),                 // the balls we already have
                cycleIfTime(),
                cycleIfTime(),
                cycleIfTime(),
                drive(score, park),
                instant(scorer::stop));          // never leave a motor running
    }

    // ---------- the program ----------

    @Override
    public void init() {
        Scheduler.reset();                       // forget commands from the last run
        follower = Constants.create(hardwareMap);
        scorer = new PedroScorer(hardwareMap);
        setSpots();
    }

    // Before START: choose the alliance.
    @Override
    public void init_loop() {
        if (gamepad1.xWasPressed()) { blue = true; setSpots(); }    // X is blue
        if (gamepad1.bWasPressed()) { blue = false; setSpots(); }   // B is red
        follower.update();
        telemetry.addData("Alliance", blue ? "BLUE" : "RED");
        telemetry.addLine("X = blue, B = red");
    }

    // START was pressed. This runs one time.
    @Override
    public void start() {
        timer.reset();
        schedule(routine());                     // hand the whole plan to Ivy
    }

    // This runs many times each second. Nothing in here may wait.
    @Override
    public void loop() {
        follower.update();                       // keeps the robot on the path
        Scheduler.execute();                     // moves the plan forward
        telemetry.addData("Time", "%.1f", timer.seconds());
        telemetry.addData("Position", "%.1f, %.1f", follower.pose().x(), follower.pose().y());
    }

    @Override
    public void stop() {
        Scheduler.reset();
        if (scorer != null) scorer.stop();
    }
}
```

### The part people get wrong

`routine()` does not drive. It only **writes the plan**. The robot moves later, a little bit in every `loop()`. If `follower.update()` or `Scheduler.execute()` is missing, the plan is there but it does not work.

**Try it:** time one trip with a stopwatch. If it takes 8 seconds and autonomous is 30 seconds, the last trip must begin before second 22. Parking needs time too, so choose a smaller number for `LAST_CYCLE_START`.

Before you run it on a field, draw the path in the [Visualizer](#a/pedro-visualizer).

## 4. TeleOp that can drive for you

### The idea

The robot always knows its pose. So in TeleOp it can drive to the goal **alone**, better than a nervous driver. But the driver must always be able to take over.

{{fig:takeover}}

One variable, `automatic`, remembers the mode. If it is `null`, the driver drives. If it holds a command, the robot follows it.

{{img:driver-hub|The gamepads are plugged into the Driver Hub. The driver presses A, then can touch a stick to take over.}}

### The code

```java pedro file=PedroMatchTeleOp.java with=Constants.java,PedroScorer.java
package org.firstinspires.ftc.teamcode.pedro;

import static com.pedropathing.api.Paths.line;
import static com.pedropathing.ivy.groups.Groups.sequential;
import static com.pedropathing.ivy.pedro.PedroCommands.follow;

import com.pedropathing.api.PoseFactory;
import com.pedropathing.follower.Follower;
import com.pedropathing.follower.ManualDrive;
import com.pedropathing.ivy.Command;
import com.pedropathing.ivy.Scheduler;
import com.pedropathing.math.Pose;
import com.qualcomm.robotcore.eventloop.opmode.OpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;

@TeleOp(name = "Pedro match TeleOp", group = "Match")
public class PedroMatchTeleOp extends OpMode {
    // Example spots. Start must be where the robot really stands.
    private final PoseFactory p = PoseFactory.degrees();
    private final Pose start = p.of(60, 84, -90);
    private final Pose score = p.of(48, 96, -45);
    private final Pose balls = p.of(24, 72, 180);

    private Follower follower;
    private PedroScorer scorer;
    private Command automatic;                        // null = the driver drives

    /** A new path from where the robot is right now, wherever that is. */
    private Command driveTo(Pose target) {
        Pose now = follower.pose();
        return follow(follower, line(now, target).linear(now, target));
    }

    /** Switch to automatic mode. We keep the command, so we can cancel it later. */
    private void run(Command command) {
        automatic = command;
        Scheduler.schedule(command);
    }

    /** Back to driver mode, at once. */
    private void cancel() {
        if (automatic != null) Scheduler.cancel(automatic);
        automatic = null;
        scorer.stop();
    }

    @Override
    public void init() {
        Scheduler.reset();                            // forget commands from autonomous
        follower = Constants.create(hardwareMap);
        scorer = new PedroScorer(hardwareMap);
        follower.setPose(start);
        follower.update();
    }

    // loop() runs many times each second. Nothing in here may wait.
    @Override
    public void loop() {
        // 1. READ THE STICKS. Up on a stick is negative, so we flip it.
        double forward = -gamepad1.left_stick_y;
        double right = gamepad1.left_stick_x;
        double turn = gamepad1.right_stick_x;
        // 0.15 and not 0, because a stick never rests exactly at zero.
        boolean driverMoves = Math.abs(forward) + Math.abs(right) + Math.abs(turn) > 0.15;

        // 2. DOES THE DRIVER ASK FOR HELP?
        if (automatic == null) {
            if (gamepad1.aWasPressed()) {             // A: go to the goal and shoot
                run(sequential(scorer.spinUp(), driveTo(score), scorer.shoot(3)));
            } else if (gamepad1.xWasPressed()) {      // X: go to the balls
                run(sequential(scorer.intakeOn(), driveTo(balls)));
            }
        }

        // 3. THE DRIVER ALWAYS WINS. A stick stops the path. B stops everything.
        if (gamepad1.bWasPressed() || (automatic != null && driverMoves)) cancel();

        // 4. DRIVER MODE: send the sticks to the robot.
        //    Field centric: pushing the stick always moves the same way on the field.
        if (automatic == null) {
            follower.manual(ManualDrive.fieldCentric(
                    forward, right, turn, follower.pose().heading()));
        }

        // 5. KEEP EVERYTHING GOING. In both modes, in every loop.
        follower.update();
        Scheduler.execute();

        // 6. FINISHED? Then give the robot back to the driver.
        if (automatic != null && !Scheduler.isRunning(automatic)) automatic = null;

        telemetry.addData("Automatic", automatic != null);
        telemetry.addData("Position", "%.1f, %.1f", follower.pose().x(), follower.pose().y());
    }

    @Override
    public void stop() {
        Scheduler.reset();
        if (scorer != null) scorer.stop();
    }
}
```

### The part people get wrong

When you cancel, you must cancel the **command** too, not only set `automatic` to `null`. If you forget `Scheduler.cancel`, the plan is still running and the robot may shoot later, when nobody expects it.

**Try it:** press A in an empty space, then touch a stick. The robot must be yours again at once. Practise this before you need it.

!> The robot does not see walls or other robots. Keep a thumb on the stick.

## If it goes wrong

| You see | Look here |
|---|---|
| Robot goes to a wrong place | Is the start spot in the code where the robot really stands? |
| It shoots too soon or too slowly | The launcher never reaches `SPEED`. Add `getVelocity()` to your telemetry |
| Blue goes the wrong way | Mirrored or turned field? See program 3 |
| Robot keeps driving without control | Something in `loop()` waits. Never use `sleep` here |
| It skips the last trip | `LAST_CYCLE_START`. Time one trip with a stopwatch |
