=== auto-first
title: Your first autonomous, by time
level: Beginner
sum: Drive forward and stop. The simplest auto there is, and why it is not enough
tags: autonomous, timed, beginner, leave
find: how to write an autonomous; how to make the robot move by itself; timed autonomous; my first auto; how to score leave points
related: auto-encoder, imu-turn, match-structure, opmode-first, auto-plan, auto-choose
src: SDK sample RobotAutoDriveByTime_Linear.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/RobotAutoDriveByTime_Linear.java
---
In BIOBUZZ, moving off the wall in AUTO gives **3 points** for LEAVE. Seven lines of code do it.

You need the [`MecanumBase`](#a/mecanum-teleop) class first.

```java file=LeaveAuto.java with=MecanumBase.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.eventloop.opmode.Autonomous;
import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.util.ElapsedTime;

@Autonomous(name = "Leave by time", group = "Match", preselectTeleOp = "Main TeleOp")
public class LeaveAuto extends LinearOpMode {
    @Override
    public void runOpMode() {
        MecanumBase base = new MecanumBase(hardwareMap);
        telemetry.addLine("Ready");
        telemetry.update();
        waitForStart();

        ElapsedTime timer = new ElapsedTime();
        while (opModeIsActive() && timer.seconds() < 1.0) {
            base.drive(0.4, 0, 0);      // forward at 40% power
        }
        base.stop();
    }
}
```

## What each part does

- `ElapsedTime` is a stopwatch. It starts when you create it.
- The loop has **two** reasons to end: the time is up, or someone pressed STOP. Always keep both.
- `preselectTeleOp` picks your TeleOp on the Driver Hub when autonomous ends.

## Why time is not enough

One second at 40% is a different distance when:

- the battery is fresh or tired
- the robot is heavier today
- the tiles are dusty

Two runs can end several inches apart. That is fine for LEAVE. It is useless for scoring.

```flow
Time: guesses -> Encoders: counts wheels -> IMU: knows the angle -> Odometry: knows the place
```

Each step to the right makes autonomous more reliable. Next: [drive by encoder](#a/auto-encoder).

=== auto-encoder
title: Drive an exact distance with encoders
level: Beginner
sum: Turn inches into ticks and drive straight with a speed that slows at the end
tags: autonomous, encoder, distance, drive, inches
find: how to drive a certain distance; how to drive forward 24 inches; how to convert inches to ticks; autonomous with encoders
related: encoders, imu-turn, auto-first, odometry, auto-heading
tools: encoder-calc
src: SDK sample RobotAutoDriveByEncoder_Linear.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/RobotAutoDriveByEncoder_Linear.java
---
## 1. How many ticks in one inch?

`ticks per inch = ticks per wheel turn / (3.1416 x wheel diameter)`

{{tool:encoder-calc}}

## 2. Drive until the count is reached

```java file=EncoderAuto.java with=MecanumBase.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.eventloop.opmode.Autonomous;
import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.util.ElapsedTime;
import com.qualcomm.robotcore.util.Range;

@Autonomous(name = "Drive by encoder", group = "Test")
public class EncoderAuto extends LinearOpMode {
    // Example: 537.7 ticks for each wheel turn, 104 mm (4.094 in) wheel. Use your own numbers.
    static final double TICKS_PER_INCH = 537.7 / (Math.PI * 4.094);

    private MecanumBase base;
    private DcMotorEx wheel;

    @Override
    public void runOpMode() {
        base = new MecanumBase(hardwareMap);
        wheel = hardwareMap.get(DcMotorEx.class, "front left");
        waitForStart();

        forward(24, 3.0);
        sleep(300);
        forward(-24, 3.0);
    }

    /** Positive inches go forward. Gives up after timeout seconds. */
    private void forward(double inches, double timeout) {
        int start = wheel.getCurrentPosition();
        ElapsedTime timer = new ElapsedTime();

        while (opModeIsActive() && timer.seconds() < timeout) {
            double moved = (wheel.getCurrentPosition() - start) / TICKS_PER_INCH;
            double error = inches - moved;
            if (Math.abs(error) < 0.5) break;

            // Far away: 0.5 power. Close: slower, but never too weak to move.
            double power = Range.clip(error * 0.06, -0.5, 0.5);
            if (Math.abs(power) < 0.12) power = Math.signum(power) * 0.12;
            base.drive(power, 0, 0);

            telemetry.addData("Moved", "%.1f of %.1f in", moved, inches);
            telemetry.update();
        }
        base.stop();
    }
}
```

## 3. Measure and correct

1. Put tape on the floor and drive 48 inches.
2. Measure what it really did. Say 46.
3. New ticks per inch = old x 48 / 46.
4. Run five times. All five should land inside one inch.

## Limits

- It does not know the robot turned a little. Add the [IMU](#a/imu-turn).
- Mecanum wheels slip when you go sideways. Do not trust drive encoders for strafing. Use [odometry](#a/odometry).

=== imu-turn
title: Turn to an exact angle
level: Intermediate
sum: Turn with the IMU, take the short way, and stop without overshooting
tags: imu, turn, heading, autonomous, angle
find: how to turn 90 degrees; how to turn with the imu; robot turns too far; robot turns the long way around; angle wrap
related: imu-basics, auto-encoder, pid-basics, pid-tuning
src: SDK sample RobotAutoDriveByGyro_Linear.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/RobotAutoDriveByGyro_Linear.java
---
Look at the heading, compare it with the angle you want, and turn faster when you are far and slower when you are near.

## The trap at 180

Yaw jumps from +180 to -180. You are at 170 and want -170. That is only 20 degrees away, but `-170 - 170 = -340`. The robot would spin nearly all the way round.

The SDK has a method that fixes it: `AngleUnit.normalizeDegrees(-340)` gives **20**.

```java file=TurnAuto.java with=MecanumBase.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.hardware.rev.RevHubOrientationOnRobot;
import com.qualcomm.robotcore.eventloop.opmode.Autonomous;
import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.hardware.IMU;
import com.qualcomm.robotcore.util.ElapsedTime;
import com.qualcomm.robotcore.util.Range;

import org.firstinspires.ftc.robotcore.external.navigation.AngleUnit;

@Autonomous(name = "Turn with IMU", group = "Test")
public class TurnAuto extends LinearOpMode {
    // Starting numbers. Tune them on your robot.
    static final double KP = 0.015;
    static final double MIN_POWER = 0.08;
    static final double MAX_POWER = 0.5;

    private MecanumBase base;
    private IMU imu;

    @Override
    public void runOpMode() {
        base = new MecanumBase(hardwareMap);
        imu = hardwareMap.get(IMU.class, "imu");
        imu.initialize(new IMU.Parameters(new RevHubOrientationOnRobot(
                RevHubOrientationOnRobot.LogoFacingDirection.UP,        // match your robot
                RevHubOrientationOnRobot.UsbFacingDirection.FORWARD)));

        waitForStart();
        imu.resetYaw();

        turnTo(90, 3.0);     // face left
        sleep(500);
        turnTo(0, 3.0);      // face forward again
    }

    /** Angles are measured from where the robot started. Left is positive. */
    private void turnTo(double target, double timeout) {
        ElapsedTime timer = new ElapsedTime();
        ElapsedTime settled = new ElapsedTime();

        while (opModeIsActive() && timer.seconds() < timeout) {
            double heading = imu.getRobotYawPitchRollAngles().getYaw(AngleUnit.DEGREES);
            double error = AngleUnit.normalizeDegrees(target - heading);

            // Must stay within 1 degree for 0.15 s, so a fast pass does not count.
            if (Math.abs(error) > 1.0) settled.reset();
            if (settled.seconds() > 0.15) break;

            double power = Range.clip(error * KP, -MAX_POWER, MAX_POWER);
            if (Math.abs(error) > 1.0 && Math.abs(power) < MIN_POWER) {
                power = Math.signum(error) * MIN_POWER;
            }
            base.drive(0, 0, -power);   // drive() is positive clockwise, yaw is positive left

            telemetry.addData("Target", target);
            telemetry.addData("Heading", "%.1f", heading);
            telemetry.update();
        }
        base.stop();
    }
}
```

## Tune it

| You see | Do this |
|---|---|
| Swings past and back again | Lower `KP` |
| Stops before the angle | Raise `MIN_POWER` a little |
| Very slow | Raise `KP`, then `MAX_POWER` |
| Turns away and never stops | The sign is wrong, or a motor is reversed |

Want it faster with no overshoot? Add the D part. See [PID basics](#a/pid-basics).

## Turn to, not turn by

`turnTo(90)` means "face 90". If a robot bumps you and you end at 86, the next `turnTo` corrects it. With "turn by 90", every mistake adds up.

=== auto-state
title: State machines: many things at once
level: Intermediate
sum: Drive, lift and intake at the same time, without sleep()
tags: state machine, autonomous, fsm, enum, timer
find: what is a state machine; how to do two things at once in autonomous; how to run code without sleep; finite state machine java
related: java-decisions, auto-reliable, ivy, rr-actions, auto-time, teleop-macro
---
`sleep(1000)` stops your whole program for a second. Nothing else can happen. A **state machine** lets the loop keep running and remembers which step you are on.

```flow
DRIVE OUT -> SCORE: lift is up -> DRIVE BACK -> DONE
```

```java file=StateAuto.java with=MecanumBase.java,DualLift.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.eventloop.opmode.Autonomous;
import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.util.ElapsedTime;

@Autonomous(name = "State machine", group = "Test")
public class StateAuto extends LinearOpMode {
    private enum Step { DRIVE_OUT, SCORE, DRIVE_BACK, DONE }

    private Step step;
    private final ElapsedTime inStep = new ElapsedTime();

    private void go(Step next) {
        step = next;
        inStep.reset();
    }

    @Override
    public void runOpMode() {
        MecanumBase base = new MecanumBase(hardwareMap);
        DualLift lift = new DualLift(hardwareMap);
        waitForStart();
        go(Step.DRIVE_OUT);

        while (opModeIsActive() && step != Step.DONE) {
            switch (step) {
                case DRIVE_OUT:
                    lift.setTarget(800);            // goes up WHILE we drive
                    base.drive(0.4, 0, 0);
                    if (inStep.seconds() > 1.2) go(Step.SCORE);
                    break;
                case SCORE:
                    base.stop();
                    boolean ready = Math.abs(lift.position() - 800) < 20;
                    if (ready || inStep.seconds() > 1.5) go(Step.DRIVE_BACK);
                    break;
                case DRIVE_BACK:
                    lift.setTarget(0);
                    base.drive(-0.4, 0, 0);
                    if (inStep.seconds() > 1.2) go(Step.DONE);
                    break;
                default:
                    break;
            }
            lift.update();                          // runs in every step

            telemetry.addData("Step", step);
            telemetry.addData("Time in step", "%.1f", inStep.seconds());
            telemetry.update();
        }
        base.stop();
    }
}
```

This example drives by time to keep it short. Swap those lines for encoders or a path.

## Three rules

1. Every step has a **reason to end** and a **timeout**.
2. Nothing inside a step waits. No `sleep`, no inner `while`.
3. Things that must always run go **after** the switch.

> Road Runner [Actions](#a/rr-actions) and Pedro's [Ivy commands](#a/ivy) are state machines that someone else wrote for you. Learn this first and they will make sense.

=== auto-reliable
title: Make autonomous work every time
level: Intermediate
sum: Ten runs in a row, not one lucky one. Where the errors come from and how to kill them
tags: autonomous, reliability, repeatability, checklist, testing
find: why is my autonomous different every time; how to make autonomous consistent; autonomous checklist; how to choose an auto on the driver hub; red and blue autonomous
related: odometry, auto-state, rr-tuning, pedro-auto, fix-auto, auto-red-blue, auto-log
---
An auto that works 10 times out of 10 for 20 points beats one that works 4 times out of 10 for 40.

## Where errors come from

| Cause | Fix |
|---|---|
| Robot placed a bit differently | Make a wooden jig or tape marks. Use a corner of the field tile |
| Battery level | Use encoders or velocity, not time |
| Wheels slip at the start | Speed up gently |
| A jam | Timeout on every step |
| Small drift adds up | Use odometry. Reset your position at a wall |
| A partner in your way | Talk before the match. Add a start delay |

## One program for both alliances

Choose during INIT. You can read the gamepad before START.

```java file=AutoPicker.java with=Alliance.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.eventloop.opmode.Autonomous;
import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;

@Autonomous(name = "Auto with menu", group = "Match")
public class AutoPicker extends LinearOpMode {
    @Override
    public void runOpMode() {
        Alliance alliance = Alliance.RED;
        int delay = 0;

        while (opModeInInit()) {
            if (gamepad1.xWasPressed()) alliance = Alliance.BLUE;
            if (gamepad1.bWasPressed()) alliance = Alliance.RED;
            if (gamepad1.dpadUpWasPressed()) delay = Math.min(10, delay + 1);
            if (gamepad1.dpadDownWasPressed()) delay = Math.max(0, delay - 1);

            telemetry.addLine("X blue, B red, D-pad changes the delay");
            telemetry.addData("Alliance", alliance);
            telemetry.addData("Wait before start", "%d s", delay);
            telemetry.update();
        }

        waitForStart();
        sleep(delay * 1000L);
        if (!opModeIsActive()) return;

        double side = alliance == Alliance.RED ? 1 : -1;   // for field numbers with zero in the middle
        telemetry.addData("Running", "%s, side %.0f", alliance, side);
        telemetry.update();
        sleep(2000);
    }
}
```

> The BIOBUZZ field is turned by 180 degrees, not mirrored. So left stays left. What you must change, and what not, is in [one autonomous for red and blue](#a/auto-red-blue).

## The ten run test

1. Same start, ten times. Change the battery after five.
2. Write down where the robot stops each time.
3. Fix the **first** step that moves around. Errors later often come from there.
4. Do it again after any hardware change.

## Before each match

- [ ] Right program for our alliance
- [ ] Robot in the jig, switch on, lift down
- [ ] Preload is in
- [ ] INIT pressed and telemetry looks right
- [ ] Partner knows our path

=== auto-choose
title: Which way of driving should our auto use?
level: Beginner
ver: SDK 12.0, Pedro Pathing 3, Road Runner 1.0
sum: Time, encoders, IMU, your own point driver, Pedro or Road Runner: pick the smallest that works
tags: autonomous, choose, encoder, imu, odometry, pedro, road runner, vision
find: which autonomous method is best; do we need pedro pathing; do rookies need road runner; how to improve our autonomous; what to learn after encoder auto
related: auto-first, auto-encoder, auto-heading, auto-point, pedro-start, rr-start
src: FTC SDK samples | https://github.com/FIRST-Tech-Challenge/FtcRobotController/tree/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples
src: Pedro Pathing docs | https://pedropathing.com/docs/pathing
src: Road Runner 1.0 docs | https://rr.brott.dev/docs/v1-0/installation/
---
You do not need a path library to score in autonomous. Each step below is a bit more work and gives you a bit more trust. Stop at the step that does your job.

| Step | You need | Good for | It fails when |
|---|---|---|---|
| 1. [Time](#a/auto-first) | Nothing | Leaving the wall | The battery changes |
| 2. [Encoders](#a/auto-encoder) | Motor encoders | One straight line | The robot turns a little |
| 3. [Encoders and IMU](#a/auto-heading) | The IMU in the hub | Lines and turns, an L shape | Wheels slip, or somebody bumps you |
| 4. [Drive to a point](#a/auto-point) | Odometry | Three to five places, in any order | You want fast, round paths |
| 5. [Pedro](#a/pedro-start) or [Road Runner](#a/rr-start) | Odometry and tuning time | Many trips at full speed | There was no time to tune it |

## How to decide

1. **What must it do?** Write the plan on paper first. See [plan your autonomous](#a/auto-plan).
2. **What do you have?** No odometry pods or sensor: stay on step 3.
3. **How many practice days with a working robot are left?** Fewer than about ten: do not begin a new library. Make the one you have work ten times out of ten.

## Where vision fits

A camera is not another step on this ladder. It answers other questions:

- Where is the **ball**? See [find POLLEN](#a/pollen-overview).
- Is the HIVE CELL **in front of me**? See [BIOBUZZ tags](#a/apriltag-biobuzz).

It does not tell you where the robot stands on the BIOBUZZ field, because the tags on the HIVE move.

## Do not mix

Only **one** thing may drive the wheels at a time. Two libraries, or a library and your own code, fight each other. Pedro and Road Runner each want to own the drive motors.

## Move up without losing points

Keep the old auto on the robot as a second program. When the new one has a bad day, choose the old one on the Driver Hub.

=== auto-plan
title: Plan your autonomous on paper
level: Beginner
ver: BIOBUZZ 2026-27, TU15
sum: What scores in 30 seconds, what the rules say about the start, and a time budget
tags: autonomous, plan, points, time budget, biobuzz, leave, park, start position
find: how to plan an autonomous; what should our autonomous do in biobuzz; how many points can you score in auto; where can the robot start in biobuzz; how to get the swarm ranking point
related: biobuzz-game, auto-first, auto-time, auto-red-blue, strategy-plan
src: BIOBUZZ Competition Manual TU15, sections 10.3 to 10.5, G304, G402 | https://ftc-resources.firstinspires.org/ftc/game/manual
---
A programmer without a plan writes code for the wrong thing. Take thirty minutes, one field drawing and a pencil.

## 1. What counts in AUTO

| Action | Points | Remember |
|---|---|---|
| LEAVE | 3 | The robot does not touch the wall any more |
| PARK | 5 | At least partly in your own LOADING ZONE |
| HIVE TIP | 20 | Only by launching into the CELL that points up |

LEAVE and PARK are judged at the **end** of AUTO. A TIP counts for AUTO when it is finished before TELEOP begins.

> The LOADING ZONE lies against the wall. A robot that parks there and still **touches the wall** gets PARK, but not LEAVE. Stop a few inches before the wall. The zone is about 11 inches deep, so there is room.

**SWARM ranking point.** It needs 16 points from LEAVE and PARK together, for the whole alliance. One way: both robots LEAVE (3 + 3) and both PARK once, in AUTO or at the end (5 + 5). That is exactly 16. The number is for normal events; championships can have another one.

## 2. Where you may start

From G304. The robot must be:

- on your own side: columns A, B, C for red, D, E, F for blue
- touching the perimeter wall
- **not** in the LOADING ZONE, and not touching a FLOWER
- inside its starting size, and standing still after INIT
- touching exactly 4 POLLEN, which you get as preload

## 3. Where you should not go

In AUTO each alliance has the first right to its own half. If you disrupt the other alliance there, G402 costs a MAJOR FOUL, 20 points for them. Plan all your lines on your own side, and leave room for a robot that ends a little wrong.

## 4. A time budget

{{fig:auto-budget}}

Write real times from your robot, not wishes. Measure each part five times and take the **slowest**.

| Part | Slowest time | Total |
|---|---|---|
| Drive to the launch place | 2.5 s | 2.5 s |
| Launch 4 balls | 4 s | 6.5 s |
| One trip: collect, come back, launch | 9 s | 15.5 s |
| Second trip | 9 s | 24.5 s |
| Drive to PARK | 3 s | 27.5 s |
| Left over | 2.5 s | 30 s |

These times are only an example. Keep two or three seconds free. Something always takes longer.

## 5. Order: safe points first

Ask two questions for each action. How many points per second? How often does it work?

`worth = points x how often it works / seconds`

An action with 5 points that works 9 times out of 10 in 3 seconds gives 1.5 per second. One with 20 points that works half of the time in 10 seconds gives 1. Do the sure thing, but only skip the big thing when there is no time for both.

## 6. Talk to your partner

You share one half of the field. Before the match, both teams draw their lines on one paper. Where they cross, one robot waits. Build a **start delay** into your program for that. The [menu program](#a/auto-reliable) has one.

## Your plan sheet

- [ ] Start place, drawn to scale, with a way to place the robot the same each time
- [ ] Every line, with a number for each stop
- [ ] Slowest time for each part
- [ ] What happens if a step fails
- [ ] Version B, when the partner wants the same place
- [ ] Version C, only LEAVE and PARK

Version C is quick to write and saves a match when a mechanism breaks.

=== auto-heading
title: Drive a straight line with encoders and the IMU
level: Intermediate
ver: SDK 12.0
sum: Encoders say how far, the IMU keeps the nose straight, together they make an L shape work
tags: imu, encoder, heading, straight, autonomous, mecanum
find: robot does not drive straight; robot curves in autonomous; how to keep heading in autonomous; drive straight with the imu; combine encoder and imu
related: auto-encoder, imu-turn, imu-basics, auto-point, fix-drive
src: SDK sample RobotAutoDriveByGyro_Linear.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/RobotAutoDriveByGyro_Linear.java
---
A robot that turns by only 3 degrees at the start is 2.5 inches off after 48 inches. The encoders do not see it, because the wheels did turn the right amount. The IMU sees it at once.

## The idea

In each loop, two small sums:

- **How far still?** From the encoders. It sets the forward power.
- **How crooked?** From the IMU. It sets a small turn power.

`turn = (heading I want - heading now) x a small number`

```java file=StraightAuto.java with=MecanumBase.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.hardware.rev.RevHubOrientationOnRobot;
import com.qualcomm.robotcore.eventloop.opmode.Autonomous;
import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.hardware.IMU;
import com.qualcomm.robotcore.util.ElapsedTime;
import com.qualcomm.robotcore.util.Range;

import org.firstinspires.ftc.robotcore.external.navigation.AngleUnit;

@Autonomous(name = "Straight with IMU", group = "Test")
public class StraightAuto extends LinearOpMode {
    // Example: 537.7 ticks for each wheel turn, 104 mm (4.094 in) wheel. Use your own numbers.
    static final double TICKS_PER_INCH = 537.7 / (Math.PI * 4.094);
    static final double KP_DRIVE = 0.06;     // power for each inch still to go
    static final double KP_TURN = 0.02;      // power for each degree crooked
    static final double MAX_DRIVE = 0.5, MIN_DRIVE = 0.12, MAX_TURN = 0.3;

    private MecanumBase base;
    private DcMotorEx left, right;
    private IMU imu;

    @Override
    public void runOpMode() {
        base = new MecanumBase(hardwareMap);
        left = hardwareMap.get(DcMotorEx.class, "front left");
        right = hardwareMap.get(DcMotorEx.class, "front right");
        imu = hardwareMap.get(IMU.class, "imu");
        imu.initialize(new IMU.Parameters(new RevHubOrientationOnRobot(
                RevHubOrientationOnRobot.LogoFacingDirection.UP,        // match your robot
                RevHubOrientationOnRobot.UsbFacingDirection.FORWARD)));

        waitForStart();
        imu.resetYaw();

        straight(36, 0, 4);       // 36 inches, nose at 0 degrees
        turnTo(90, 3);            // left is plus
        straight(24, 90, 3);      // 24 inches, nose at 90 degrees
    }

    private double heading() {
        return imu.getRobotYawPitchRollAngles().getYaw(AngleUnit.DEGREES);
    }

    /** Turn power that brings the nose back. drive() is plus clockwise, yaw is plus left. */
    private double steer(double wanted) {
        double error = AngleUnit.normalizeDegrees(wanted - heading());
        return Range.clip(-error * KP_TURN, -MAX_TURN, MAX_TURN);
    }

    private double ticks() {
        return (left.getCurrentPosition() + right.getCurrentPosition()) / 2.0;
    }

    private void straight(double inches, double nose, double timeout) {
        double start = ticks();
        ElapsedTime timer = new ElapsedTime();
        while (opModeIsActive() && timer.seconds() < timeout) {
            double toGo = inches - (ticks() - start) / TICKS_PER_INCH;
            if (Math.abs(toGo) < 0.5) break;

            double power = Range.clip(toGo * KP_DRIVE, -MAX_DRIVE, MAX_DRIVE);
            if (Math.abs(power) < MIN_DRIVE) power = Math.signum(power) * MIN_DRIVE;
            base.drive(power, 0, steer(nose));

            telemetry.addData("To go", "%.1f in", toGo);
            telemetry.addData("Heading", "%.1f, want %.0f", heading(), nose);
            telemetry.update();
        }
        base.stop();
    }

    private void turnTo(double nose, double timeout) {
        ElapsedTime timer = new ElapsedTime();
        ElapsedTime steady = new ElapsedTime();
        while (opModeIsActive() && timer.seconds() < timeout) {
            double error = AngleUnit.normalizeDegrees(nose - heading());
            if (Math.abs(error) > 1.5) steady.reset();
            if (steady.seconds() > 0.15) break;

            double turn = steer(nose);
            if (Math.abs(error) > 1.5 && Math.abs(turn) < 0.1) turn = Math.signum(turn) * 0.1;
            base.drive(0, 0, turn);
        }
        base.stop();
    }
}
```

## Why the average of two encoders?

When the robot corrects itself, the left wheel goes a bit further and the right wheel a bit less, or the other way round. The average stays right.

## Test it

1. Robot on blocks. Run it, and turn the robot by hand to the left. The wheels must try to turn it back to the **right**.
2. If they turn it further to the left, the sign is wrong. The hub direction in the code does not match your robot. See [the IMU](#a/imu-basics).
3. On the floor: tape line, 48 inches, five times. Give the robot a small push from the side in the middle.

| You see | Change |
|---|---|
| It swings left and right like a snake | `KP_TURN` lower |
| It stays crooked | `KP_TURN` higher |
| Straight, but always too short | Your ticks per inch. See [encoders](#a/auto-encoder) |
| Straight nose, but it slides sideways after a push | Only odometry sees that. See [drive to a point](#a/auto-point) |

## Headings are always from the start

`straight(24, 90, 3)` says "nose at 90", not "turn by 90". So a small mistake in the first turn is gone in the next line. It does not add up.

=== auto-point
title: Drive to a point, without a library
level: Advanced
ver: SDK 12.0
sum: Say "go to x, y and look that way". One class with Pinpoint odometry does it
tags: odometry, pinpoint, point, pose, p controller, autonomous, mecanum
find: how to drive to a coordinate; drive to position without pedro pathing; how to use pinpoint in autonomous; go to point mecanum code; drive to x y ftc
related: odometry, auto-heading, pid-basics, auto-time, auto-red-blue, pedro-start
src: SDK sample SensorGoBildaPinpoint.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/SensorGoBildaPinpoint.java
src: SDK sample RobotTeleopMecanumFieldRelativeDrive.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/RobotTeleopMecanumFieldRelativeDrive.java
---
With [odometry](#a/odometry) the robot knows its place. Then driving is a simple question in each loop: where am I, where do I want to be, so which way now?

This is less than Pedro or Road Runner can do. It drives a straight line to each point and slows down there. But you understand every line of it, and for three or four places it is enough.

## The idea

{{fig:goto-vec}}

1. **How far off?** Take the point minus my place. That is an arrow on the **field**.
2. **Turn the arrow.** The wheels only know "forward" and "right" of the **robot**. So we turn the arrow by the heading.
3. **Arrow times a small number = power.** Far away: fast. Near: slow.

x is forward from where the robot started, y is to the left, and left turns are plus. It is the same as in the [Pinpoint test](#a/odometry). Do that test first. If those numbers are wrong, nothing here can work.

## Set up the Pinpoint once

```java file=OdoSetup.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.hardware.gobilda.GoBildaPinpointDriver;
import com.qualcomm.robotcore.hardware.HardwareMap;

import org.firstinspires.ftc.robotcore.external.navigation.DistanceUnit;

/** The Pinpoint settings of our robot, in one place. */
public class OdoSetup {
    public static GoBildaPinpointDriver get(HardwareMap hw) {
        GoBildaPinpointDriver odo = hw.get(GoBildaPinpointDriver.class, "pinpoint");
        // Example offsets. First: how far LEFT the forward pod is. Second: how far FORWARD the strafe pod is.
        odo.setOffsets(-3.3, -6.6, DistanceUnit.INCH);
        odo.setEncoderResolution(GoBildaPinpointDriver.GoBildaOdometryPods.goBILDA_4_BAR_POD);
        odo.setEncoderDirections(GoBildaPinpointDriver.EncoderDirection.FORWARD,
                GoBildaPinpointDriver.EncoderDirection.FORWARD);
        return odo;
    }
}
```

## The driver

```java file=PointDriver.java with=MecanumBase.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.hardware.gobilda.GoBildaPinpointDriver;
import com.qualcomm.robotcore.util.ElapsedTime;
import com.qualcomm.robotcore.util.Range;

import org.firstinspires.ftc.robotcore.external.navigation.AngleUnit;
import org.firstinspires.ftc.robotcore.external.navigation.DistanceUnit;
import org.firstinspires.ftc.robotcore.external.navigation.Pose2D;

/** Drives in a straight line to a point and holds a heading. Call update() in every loop. */
public class PointDriver {
    // Starting numbers. Tune them on your robot.
    static final double KP_DRIVE = 0.05;      // power for each inch
    static final double KP_TURN = 0.015;      // power for each degree
    static final double MAX_DRIVE = 0.5, MAX_TURN = 0.4;
    static final double CLOSE_INCHES = 1.0, CLOSE_DEGREES = 2.0;

    private final MecanumBase base;
    private final GoBildaPinpointDriver odo;
    private final ElapsedTime steady = new ElapsedTime();
    private double x, y, nose;                // where we want to be

    public PointDriver(MecanumBase base, GoBildaPinpointDriver odo) {
        this.base = base;
        this.odo = odo;
    }

    public void goTo(double xInches, double yInches, double noseDegrees) {
        x = xInches;
        y = yInches;
        nose = noseDegrees;
        steady.reset();
    }

    /** One small step. Gives true when the robot is there and stands still. */
    public boolean update() {
        odo.update();
        if (odo.getDeviceStatus() != GoBildaPinpointDriver.DeviceStatus.READY) {
            base.stop();                      // no good position: never drive blind
            steady.reset();
            return false;
        }
        Pose2D me = odo.getPosition();
        double errorX = x - me.getX(DistanceUnit.INCH);
        double errorY = y - me.getY(DistanceUnit.INCH);
        double errorNose = AngleUnit.normalizeDegrees(nose - me.getHeading(AngleUnit.DEGREES));

        // Turn the arrow from the field to the robot.
        double h = me.getHeading(AngleUnit.RADIANS);
        double forward = errorX * Math.cos(h) + errorY * Math.sin(h);
        double left = -errorX * Math.sin(h) + errorY * Math.cos(h);

        // Make both parts smaller together, so the direction stays the same.
        double distance = Math.hypot(forward, left);
        double power = Math.min(distance * KP_DRIVE, MAX_DRIVE);
        double scale = distance > 0.001 ? power / distance : 0;
        double turn = Range.clip(errorNose * KP_TURN, -MAX_TURN, MAX_TURN);

        // drive(): right and clockwise are plus. We have left and counterclockwise.
        base.drive(forward * scale, -left * scale, -turn);

        boolean close = distance < CLOSE_INCHES && Math.abs(errorNose) < CLOSE_DEGREES;
        if (!close) steady.reset();
        return steady.seconds() > 0.2;
    }
}
```

## An autonomous with it

```java file=PointAuto.java with=MecanumBase.java,PointDriver.java,OdoSetup.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.hardware.gobilda.GoBildaPinpointDriver;
import com.qualcomm.robotcore.eventloop.opmode.Autonomous;
import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.util.ElapsedTime;

@Autonomous(name = "Drive to points", group = "Test")
public class PointAuto extends LinearOpMode {
    private MecanumBase base;
    private PointDriver driver;

    @Override
    public void runOpMode() {
        base = new MecanumBase(hardwareMap);
        GoBildaPinpointDriver odo = OdoSetup.get(hardwareMap);
        odo.resetPosAndIMU();                 // the robot must stand still now
        driver = new PointDriver(base, odo);

        telemetry.addLine("Do not touch the robot. Ready.");
        telemetry.update();
        waitForStart();

        go(24, 0, 0, 3);                      // two feet forward
        go(24, 24, 90, 3);                    // two feet to the left, and look left
        go(0, 0, 0, 5);                       // back to the start
    }

    /** Gives false when the time was over before we arrived. */
    private boolean go(double x, double y, double nose, double timeout) {
        driver.goTo(x, y, nose);
        ElapsedTime timer = new ElapsedTime();
        while (opModeIsActive() && timer.seconds() < timeout) {
            if (driver.update()) {
                base.stop();
                return true;
            }
        }
        base.stop();
        return false;
    }
}
```

## Check the maths with one example

The robot looks left: heading 90 degrees. The point is 10 inches further in x. Then `forward = 0` and `left = -10`. So it drives 10 inches to its **right**. Draw it: a robot that looks along y has x on its right side. Correct.

## Tune it

!> Begin with `MAX_DRIVE` at 0.25, free floor on all sides, and one person with a finger on STOP. If a sign is wrong, the robot runs **away** from the point, faster and faster.

1. Only a nose target first: `go(0, 0, 0, 30)`. Turn the robot by hand. It must turn back.
2. Then push it away by hand. It must come back.
3. Raise `KP_DRIVE` until it gets there fast and only just does not swing.

| You see | Change |
|---|---|
| Stops 2 inches before the point | `KP_DRIVE` up, or add a small smallest power as in [this guide](#a/auto-heading) |
| Swings around the point | `KP_DRIVE` down, or add the D part from [PID](#a/pid-basics) |
| Good point, but it arrives crooked | `KP_TURN` up |
| It never says "arrived" | `CLOSE_INCHES` is too small for your robot |

## When to change to a library

When you want round paths at full speed, or the robot should **not** slow down at each point. Then learn [Pedro](#a/pedro-start) or [Road Runner](#a/rr-start). You will know what they do inside.

=== auto-red-blue
title: One autonomous for red and blue
level: Intermediate
ver: BIOBUZZ 2026-27, TU15
sum: The BIOBUZZ field is turned by 180 degrees, not mirrored. That makes your job easier
tags: red, blue, alliance, rotate, mirror, coordinates, biobuzz
find: how to make a blue autonomous from red; is the biobuzz field mirrored or rotated; how to flip a path; same autonomous for both alliances; convert red to blue coordinates
related: auto-reliable, auto-plan, auto-point, pedro-auto, rr-auto
src: BIOBUZZ Competition Manual TU15, figures 9-2 and 10-2 | https://ftc-resources.firstinspires.org/ftc/game/manual
src: Pedro Pathing docs, Pose Factory | https://pedropathing.com/docs/pathing/reference/posefactory
src: FTC field coordinate system | https://ftc-docs.firstinspires.org/en/latest/game_specific_resources/field_coordinate_system/field-coordinate-system.html
---
You tune a path for red for two weeks. Nobody wants to do that again for blue. How you change it depends on the field.

{{fig:bb-turn}}

Look at the drawing in the manual. The red LOADING ZONE and the blue one are in **opposite** places, and so are the GARDENS, the FLOWERS and the HIVES. If you turn the drawing upside down, red is exactly where blue was.

So the BIOBUZZ field is **turned by 180 degrees**. It is not a mirror picture.

## What that means for you

A robot that stands in the red start place and one that stands in the **turned** blue start place see the same field. The LOADING ZONE is on the same hand for both.

| Your auto measures from | What to change for blue |
|---|---|
| The start of the robot: time, encoders, IMU, or [drive to a point](#a/auto-point) with 0, 0 at the start | **Nothing.** The same numbers work |
| A corner or the middle of the field: Pedro, Road Runner | Turn each point by 180 degrees |

!> In a season with a mirrored field, "left" becomes "right" for blue. In BIOBUZZ it does **not**. If you copy old code that flips left and right, your blue robot drives to the wrong side.

## Turn a point

| Zero is | Turned x | Turned y | Turned heading |
|---|---|---|---|
| In a corner, 0 to 144 inches (Pedro) | 144 - x | 144 - y | heading + 180 |
| In the middle (Road Runner) | -x | -y | heading + 180 |

Example with zero in the corner: red (30, 50) looking at 90 degrees is blue (114, 94) looking at 270 degrees. That is the same as -90.

```java file=FieldSpot.java with=Alliance.java
package org.firstinspires.ftc.teamcode;

import org.firstinspires.ftc.robotcore.external.navigation.AngleUnit;

/** A place on the field: zero in a corner, inches from 0 to 144, degrees. */
public class FieldSpot {
    static final double FIELD = 144;

    public final double x, y, heading;

    public FieldSpot(double x, double y, double heading) {
        this.x = x;
        this.y = y;
        this.heading = heading;
    }

    /** The same place for the other alliance on a field that is turned by 180 degrees. */
    public FieldSpot turned() {
        return new FieldSpot(FIELD - x, FIELD - y, AngleUnit.normalizeDegrees(heading + 180));
    }

    /** Write every spot for red. This gives the right one for your alliance. */
    public FieldSpot on(Alliance us) {
        return us == Alliance.RED ? this : turned();
    }
}
```

**Pedro Pathing** can do it for you: `p.mirrorAroundPoint(72, 72)` turns every pose by 180 degrees around the middle. `p.mirrorX(72)` is for a mirrored field, so it is the wrong one this season.

## What is still different

- The colour of your NECTAR. G408: never control the other alliance's.
- The [AprilTag names](#a/apriltag-biobuzz): `RED` and `BLUE`.
- The room at the event: light, people, windows. A camera sees a different background.

So your program still needs to know the alliance. Choose it [during INIT](#a/auto-reliable), and show it big in telemetry.

## Test it

1. Say it aloud: red start place, turn the paper, blue start place.
2. Put the robot there. Check with a tape measure to the two nearest walls.
3. Run the blue program slowly, at 30 percent.
4. Run red and blue five times each. Both must end at the same place **for their side**.

No blue half at home? Turn the robot, not the field. If your auto starts from its own zero, it cannot know the difference.

=== auto-time
title: An autonomous that saves itself
level: Intermediate
ver: BIOBUZZ 2026-27, SDK 12.0
sum: Watch the clock, skip a step that fails, and still park
tags: autonomous, timeout, clock, park, recover, fallback, 30 seconds
find: how to park before autonomous ends; how to skip a step in autonomous; robot gets stuck in autonomous; how to check the time in autonomous; what if a step fails
related: auto-state, auto-point, auto-plan, auto-reliable, java-timers
src: BIOBUZZ Competition Manual TU15, section 10.5 | https://ftc-resources.firstinspires.org/ftc/game/manual
---
A simple auto is a list. If step 2 hangs, steps 3, 4 and 5 never happen, and you lose the easy points for PARK too. A good auto asks two questions all the time: **did it work?** and **is there time?**

```flow
Is there time for one more trip? -> Yes: do it -> Ask again
```

When the answer is no, go and park.

## The clock

```java file=AutoClock.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.util.ElapsedTime;

/** Counts the 30 seconds of autonomous. Make it new directly after waitForStart(). */
public class AutoClock {
    static final double AUTO_SECONDS = 30;

    private final ElapsedTime timer = new ElapsedTime();

    public double left() {
        return AUTO_SECONDS - timer.seconds();
    }

    /** Is there time for a job that takes this long? */
    public boolean enoughFor(double seconds) {
        return left() > seconds;
    }
}
```

## The program

It uses the [point driver](#a/auto-point). All places are examples, measured from the start of the robot.

```java file=TripAuto.java with=MecanumBase.java,PointDriver.java,OdoSetup.java,AutoClock.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.hardware.gobilda.GoBildaPinpointDriver;
import com.qualcomm.robotcore.eventloop.opmode.Autonomous;
import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.util.ElapsedTime;

@Autonomous(name = "Trips with a clock", group = "Test")
public class TripAuto extends LinearOpMode {
    // Your SLOWEST measured times, plus a little.
    static final double TRIP_SECONDS = 9;
    static final double PARK_SECONDS = 4;

    private MecanumBase base;
    private PointDriver driver;

    @Override
    public void runOpMode() {
        base = new MecanumBase(hardwareMap);
        GoBildaPinpointDriver odo = OdoSetup.get(hardwareMap);
        odo.resetPosAndIMU();
        driver = new PointDriver(base, odo);

        telemetry.addLine("Ready");
        telemetry.update();
        waitForStart();
        AutoClock clock = new AutoClock();

        boolean good = go(24, 0, 0, 3);           // drive to the launch place
        // launch the preload here

        int trips = 0;
        while (opModeIsActive() && good && clock.enoughFor(TRIP_SECONDS + PARK_SECONDS)) {
            good = go(24, 24, 90, 3)              // to the balls
                    && go(24, 0, 0, 3);           // and back. Only if the first part worked
            if (good) trips++;                    // launch here
        }

        // Whatever happened before: we always come here.
        go(6, -18, 0, PARK_SECONDS);
        telemetry.addData("Trips", trips);
        telemetry.addData("All steps worked", good);
        telemetry.addData("Time left", "%.1f", clock.left());
        telemetry.update();
        while (opModeIsActive()) idle();          // keep the text on the screen
    }

    private boolean go(double x, double y, double nose, double timeout) {
        driver.goTo(x, y, nose);
        ElapsedTime timer = new ElapsedTime();
        while (opModeIsActive() && timer.seconds() < timeout) {
            if (driver.update()) {
                base.stop();
                return true;
            }
        }
        base.stop();
        return false;
    }
}
```

`a && b` in Java looks at `b` only when `a` is true. So the robot does not drive back from a place that it never reached.

## What if a step fails?

| It fails | A good answer |
|---|---|
| Robot does not reach the point | Something is in the way. Do not push. Skip, and park another way |
| No ball after 1.5 s | Go on to the next place |
| Launcher is not up to speed | Launch after the timeout anyway, or keep the balls for TELEOP |
| Camera sees nothing | Drive to the usual place with odometry |
| Position sensor gives a fault | Stop. A blind robot makes fouls |

## Test it by breaking it

Good autos are tested with trouble. In five runs:

1. Hold the robot for two seconds in the first line.
2. Take the balls away.
3. Put a box in the way.
4. Cover the camera.
5. Use a half empty battery.

Each time it must **still try to park** and stop before 30 seconds. Write down what it did.

> The Driver Hub ends your program after 30 seconds only when the auto timer is on. G305 says that it must be on in a match. Practise with it too.

=== auto-to-teleop
title: Take the position from autonomous into TeleOp
level: Intermediate
ver: SDK 12.0
sum: The blackboard remembers alliance, place and heading between two OpModes
tags: blackboard, teleop, autonomous, heading, pose, alliance, field centric
find: how to pass data from autonomous to teleop; what is the blackboard in ftc; field centric is wrong after autonomous; how to keep the heading after auto; how to share variables between opmodes
related: field-centric, auto-point, auto-red-blue, pedro-teleop, heading-hold
src: SDK sample ConceptBlackboard.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/ConceptBlackboard.java
---
TeleOp is a new program. It does not know where autonomous ended. If the driver uses [field centric](#a/field-centric), "forward" is wrong from the first second.

The SDK has a **blackboard** for this. Autonomous writes on it, TeleOp reads it. It came with SDK 10.3.

It is lost when the robot is switched off, when you upload code, or when the robot is restarted. For the 8 seconds between AUTO and TELEOP it is perfect.

## A small class for both programs

```java file=MatchMemory.java with=Alliance.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.eventloop.opmode.OpMode;

import org.firstinspires.ftc.robotcore.external.navigation.AngleUnit;
import org.firstinspires.ftc.robotcore.external.navigation.DistanceUnit;
import org.firstinspires.ftc.robotcore.external.navigation.Pose2D;

/** Saves alliance and position on the SDK blackboard, from autonomous to TeleOp. */
public class MatchMemory {
    private static final String POSE = "pose";           // written once, so no typing mistakes
    private static final String ALLIANCE = "alliance";

    public static void save(Pose2D p, Alliance us) {
        OpMode.blackboard.put(POSE, new double[]{
                p.getX(DistanceUnit.INCH), p.getY(DistanceUnit.INCH), p.getHeading(AngleUnit.DEGREES)});
        OpMode.blackboard.put(ALLIANCE, us);
    }

    /** The last position, or null when there is none. */
    public static Pose2D pose() {
        Object o = OpMode.blackboard.get(POSE);
        if (!(o instanceof double[])) return null;
        double[] a = (double[]) o;
        return new Pose2D(DistanceUnit.INCH, a[0], a[1], AngleUnit.DEGREES, a[2]);
    }

    public static Alliance alliance(Alliance ifNothing) {
        Object o = OpMode.blackboard.get(ALLIANCE);
        return o instanceof Alliance ? (Alliance) o : ifNothing;
    }

    /** Forget everything, so an old match cannot come back. */
    public static void clear() {
        OpMode.blackboard.remove(POSE);
        OpMode.blackboard.remove(ALLIANCE);
    }
}
```

## Write in autonomous

Save in **every** loop, not only at the end. If somebody presses STOP in the middle, the last place is still there.

```java pseudo
while (opModeIsActive() && !driver.update()) {
    MatchMemory.save(odo.getPosition(), alliance);
}
```

## Read in TeleOp

```java file=MemoryTeleOp.java with=MecanumBase.java,OdoSetup.java,MatchMemory.java,Alliance.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.hardware.gobilda.GoBildaPinpointDriver;
import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;

import org.firstinspires.ftc.robotcore.external.navigation.AngleUnit;
import org.firstinspires.ftc.robotcore.external.navigation.DistanceUnit;
import org.firstinspires.ftc.robotcore.external.navigation.Pose2D;

@TeleOp(name = "TeleOp with memory", group = "Match")
public class MemoryTeleOp extends LinearOpMode {
    @Override
    public void runOpMode() {
        MecanumBase base = new MecanumBase(hardwareMap);
        GoBildaPinpointDriver odo = OdoSetup.get(hardwareMap);
        Alliance us = MatchMemory.alliance(Alliance.RED);
        Pose2D saved = MatchMemory.pose();

        if (saved != null) {
            odo.setPosition(saved);           // go on from where autonomous ended
        } else {
            odo.resetPosAndIMU();             // no autonomous before: this place is zero
        }

        telemetry.addData("Alliance", us);
        telemetry.addLine(saved != null ? "Position from autonomous" : "!! No saved position");
        telemetry.update();
        waitForStart();
        MatchMemory.clear();                  // read once, then forget

        while (opModeIsActive()) {
            odo.update();
            double h = odo.getHeading(AngleUnit.RADIANS);

            // Field centric. Zero is the way the robot looked when autonomous began.
            double up = -gamepad1.left_stick_y;
            double side = gamepad1.left_stick_x;
            base.drive(up * Math.cos(h) - side * Math.sin(h),
                    up * Math.sin(h) + side * Math.cos(h), gamepad1.right_stick_x);

            telemetry.addData("X", "%.1f", odo.getPosition().getX(DistanceUnit.INCH));
            telemetry.addData("Y", "%.1f", odo.getPosition().getY(DistanceUnit.INCH));
            telemetry.update();
        }
        base.stop();
    }
}
```

!> `resetPosAndIMU()` in TeleOp throws your position away. Call it only in autonomous, or when there is no saved position.

## Heading zero is not always "away from the driver"

In autonomous, zero is where the robot looked at the start. If it stood sideways, "stick up" would drive it sideways for the driver. Then add a fixed angle to `h`, for example `h - Math.PI / 2`. Try it before the match: push the stick up, and the robot must go away from you.

Keep a button to set the heading again. See [plan B](#a/field-centric).

## Test it

1. Run auto. Press STOP early. Start TeleOp. The numbers go on from there.
2. Switch the robot off and on. Start TeleOp. The warning must show, and driving must still work.
3. Run TeleOp twice. The second time must not use the old place.

## Which data to save

Alliance, position and heading. Perhaps the height of a lift, but it is safer to [find zero again](#a/sensor-homing). Do not save more than you need.

=== auto-log
title: Record a run and look at it later
level: Advanced
ver: SDK 12.0
sum: Save time, place and step in a small file, and see where the auto went wrong
tags: log, csv, data, spreadsheet, testing, autonomous, graph
find: how to save data from the robot; how to log autonomous; how to make a csv file ftc; how to see where my auto goes wrong; how to compare autonomous runs; data logging ftc
related: read-logs, auto-reliable, auto-point, telemetry, pid-tuning
src: SDK sample SensorBNO055IMUCalibration.java, writes a file | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/SensorBNO055IMUCalibration.java
src: Android Studio, Device Explorer | https://developer.android.com/studio/debug/device-file-explorer
src: BIOBUZZ Competition Manual TU15, R704 | https://ftc-resources.firstinspires.org/ftc/game/manual
---
"It turned a bit too much, I think, near the middle." That is a memory. A file with 600 lines is proof. You open it as a table, draw x and y, and see the path.

## The recorder

```java file=RunLog.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.util.ElapsedTime;
import com.qualcomm.robotcore.util.ReadWriteFile;

import org.firstinspires.ftc.robotcore.internal.system.AppUtil;

import java.io.File;
import java.util.Locale;

/** Keeps lines in memory and writes one file at the end. */
public class RunLog {
    private static final int MAX_LINES = 5000;       // so it can never fill the memory

    private final StringBuilder text = new StringBuilder("seconds,x,y,heading,step\n");
    private final ElapsedTime clock = new ElapsedTime();
    private int lines;

    public void add(double x, double y, double heading, String step) {
        if (lines++ >= MAX_LINES) return;
        text.append(String.format(Locale.US, "%.3f,%.2f,%.2f,%.1f,%s\n",
                clock.seconds(), x, y, heading, step));
    }

    /** Writes the file on the Control Hub and gives back where it is. */
    public String save(String name) {
        File file = AppUtil.getInstance().getSettingsFile(name);
        ReadWriteFile.writeFile(file, text.toString());
        return file.getAbsolutePath();
    }
}
```

`Locale.US` makes sure that numbers have a point and not a comma. A comma would break the table.

## Use it

```java pseudo
RunLog log = new RunLog();                      // directly after waitForStart()

while (opModeIsActive() && !driver.update()) {
    Pose2D p = odo.getPosition();
    log.add(p.getX(DistanceUnit.INCH), p.getY(DistanceUnit.INCH),
            p.getHeading(AngleUnit.DEGREES), "to balls");
}

base.stop();
telemetry.addData("Saved", log.save("auto-run.csv"));    // once, when the robot stands still
telemetry.update();
```

!> Never write the file inside the loop. Writing takes time, and your loop would get slow. Collect first, save once at the end.

## Get the file

1. Connect the laptop to the Control Hub, by USB or its Wi-Fi.
2. In Android Studio: **View, Tool Windows, Device Explorer**.
3. Open `sdcard`, then `FIRST`, then `settings`. Your file is there.
4. Right click, **Save As**. Open it in any spreadsheet program.

The same name writes over the last file. Use a new name for each run, or download it each time.

## What to look for

Make a scatter chart from the columns x and y. You see the path from above.

| You see | Think of |
|---|---|
| Path is right in the file, wrong on the floor | [Odometry](#a/odometry): offsets, pods, wheels |
| Path is wrong in the file too | Your points or your tuning |
| A long part where x and y stay the same | The robot was stuck, or it waited for a timeout |
| Waves around the target | Too much P. See [tune a PID](#a/pid-tuning) |
| Gaps between the times | A slow loop. See [loop time](#a/loop-time) |

Lay five runs on top of each other. Where the lines go apart, that is where your problem **begins**. Fix that place first.

## In a match

A file on the hub is saved on the robot and sends nothing. Live graphs are different: R704 forbids extra services such as FTC Dashboard or Panels in a match, and no laptop may be on the robot's Wi-Fi. Use those only at practice.

## Common mistakes

- STOP was pressed before `save()`. No file. Save when the last step is done.
- Everything has the step name "auto". Give each step its own name.
- Files from ten days ago with no notes. Write date, battery and what you changed into your [notebook](#a/engineering-notebook).
