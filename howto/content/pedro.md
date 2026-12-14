=== pedro-start
title: Pedro Pathing 3: install and first setup
level: Intermediate
ver: Pedro Pathing 3
sum: What it needs, how to add it, and the Constants file
tags: pedro pathing, install, constants, follower, quickstart
find: how to install pedro pathing; what is pedro pathing; pedro pathing constants; what is a follower; pedro pathing 3 setup; can I use pedro pathing with tank drive
related: pedro-autotune, pedro-auto, odometry, rr-start
src: Pedro Pathing docs | https://pedropathing.com/docs/pathing
src: Pedro Pathing quickstart | https://github.com/Pedro-Pathing/Quickstart
---
Pedro Pathing follows curves and corrects the robot all the time. If something pushes it, it goes back to the path.

## You need

- A drivetrain that moves sideways: **mecanum** or **swerve**. Tank will not work.
- A localizer: Pinpoint, OctoQuad, OTOS, two wheels, three wheels, or three wheels and IMU.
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
        c.xPodOffset.set(2.187);
        c.yPodOffset.set(-4.572);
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

`p.mirrorX(72)` gives you a new factory that mirrors every pose at x = 72. First check in the field drawing that a mirror is really what this season needs.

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
