=== auto-first
title: Your first autonomous, by time
level: Beginner
sum: Drive forward and stop. The simplest auto there is, and why it is not enough
tags: autonomous, timed, beginner, leave
find: how to write an autonomous; how to make the robot move by itself; timed autonomous; my first auto; how to score leave points
related: auto-encoder, imu-turn, match-structure, opmode-first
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
related: encoders, imu-turn, auto-first, odometry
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
related: java-decisions, auto-reliable, ivy, rr-actions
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
related: odometry, auto-state, rr-tuning, pedro-auto, fix-auto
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

        double side = alliance == Alliance.RED ? 1 : -1;   // flips left and right
        telemetry.addData("Running", "%s, side %.0f", alliance, side);
        telemetry.update();
        sleep(2000);
    }
}
```

> Read the BIOBUZZ field drawing before you mirror a path. Some fields are mirrored and some are turned by 180 degrees. Test blue and red. Never assume.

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
