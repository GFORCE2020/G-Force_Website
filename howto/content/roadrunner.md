=== rr-start
title: Road Runner 1.0: what it is and how to install it
level: Intermediate
ver: Road Runner 1.0
sum: Smooth paths planned before you move, and the quickstart that sets it up
tags: road runner, quickstart, install, path, trajectory
find: how to install road runner; what is road runner; road runner or pedro pathing; which version of road runner should I use; what is a trajectory
related: rr-tuning, rr-auto, rr-old, meepmeep, odometry, pedro-start
src: Road Runner 1.0 docs | https://rr.brott.dev/docs/v1-0/installation/
src: Road Runner quickstart | https://github.com/acmerobotics/road-runner-quickstart
---
Road Runner plans a full path **and** the speed at each point, then follows it. You write "spline to here, then go there". It works out the wheel powers.

## Words

- **Path**: the line on the floor
- **Trajectory**: the path plus the time. Where should I be at 1.3 seconds?
- **Feedforward**: the power we think we need
- **Feedback**: a correction when the robot is not where it should be

## Road Runner or Pedro Pathing?

| | Road Runner 1.0 | Pedro Pathing 3 |
|---|---|---|
| Idea | Follows a plan made in time | Follows the line from where it is now |
| Pushed off the path | Tries to catch up with the clock | Goes back to the path |
| Tuning | Step by step, you read graphs | AutoTune page does most of it |
| Drivetrains | Mecanum and tank | Mecanum and swerve |
| Preview | [MeepMeep](#a/meepmeep) | [Visualizer](#a/pedro-visualizer) |

Both are good and free. Pick one and learn it well. Do not put both in one robot.

## You need

- Android Studio and a mecanum or tank robot
- All motors with encoders, or dead wheels
- Open floor, at least 3 tiles long

## Install the easy way

1. In Android Studio: **File, New, Project from Version Control**.
2. Paste `https://github.com/acmerobotics/road-runner-quickstart.git`
3. Wait for Gradle and build.

## Or add it to your own project

In `build.dependencies.gradle`, inside `repositories`:

```groovy
maven { url = 'https://maven.brott.dev/' }
```

Inside `dependencies`:

```groovy
implementation "com.acmerobotics.roadrunner:ftc:0.1.25"
implementation "com.acmerobotics.roadrunner:core:1.0.1"
implementation "com.acmerobotics.roadrunner:actions:1.0.1"
implementation "com.acmerobotics.dashboard:dashboard:0.5.1"
```

Then copy the quickstart's Java files into your teamcode folder. Check the docs page for newer numbers.

## Set your names

Open `MecanumDrive.java`. The quickstart looks for motors named `leftFront`, `leftBack`, `rightBack`, `rightFront` and an IMU named `imu`. Change the names there, or in your configuration. Then reverse the motors that need it, on the lines marked with TODO.

!> Version 0.5.x is a different library with different code. See [the old version](#a/rr-old). If a video uses `TrajectorySequence`, it is the old one.

Next: [tuning](#a/rr-tuning). A path will not work before that.

=== rr-tuning
title: Tune Road Runner 1.0, step by step
level: Advanced
ver: Road Runner 1.0
sum: The right order, what each step measures, and what a good graph looks like
tags: road runner, tuning, feedforward, dashboard, ks, kv, ka, trackwidth
find: how to tune road runner; what is inpertick; what is trackwidthticks; forwardramplogger; what order do I tune road runner; road runner robot drives too far
related: rr-start, rr-auto, pid-feedforward, fix-drive
src: Road Runner 1.0 tuning | https://rr.brott.dev/docs/v1-0/tuning/
---
Tuning teaches Road Runner about **your** robot. Do the steps in order. Each one uses the number from the step before.

Open the dashboard on a laptop joined to the robot's Wi-Fi: `http://192.168.43.1:8080/dash`

!> Use a charged battery for every step, and the robot at match weight. New wheels, new weight or a new gear ratio mean you tune again. Turn the dashboard off in matches (R704).

```flow
Directions -> inPerTick -> lateralInPerTick -> kS and kV -> trackWidthTicks -> kA -> Gains -> Test
```

## 0. Choose your drive and localizer

In `TuningOpModes.java` set `DRIVE_CLASS`. In `MecanumDrive.java` pick the localizer: drive encoders, two or three dead wheels, Pinpoint or OTOS.

## 1. Directions

Run **MecanumDirectionDebugger**, wheels off the floor. Hold one button at a time:

| Button | Wheel that must go forward |
|---|---|
| X or square | front left |
| Y or triangle | front right |
| B or circle | back right |
| A or cross | back left |

Dead wheels have their own one: **DeadWheelDirectionDebugger**. Push the robot forward and left and check that the numbers go up.

## 2. inPerTick

Run **ForwardPushTest**. Push the robot straight for a distance you measured. `inPerTick = inches / ticks`. Push as far as you can. 96 inches is better than 24.

## 3. lateralInPerTick

Mecanum with **drive encoders**: run **LateralPushTest** and push left. With dead wheels, run **LateralRampLogger** after step 4.

## 4. kS and kV

- `kS`: the power that only beats friction
- `kV`: the power for each unit of speed

Dead wheels: run **ForwardRampLogger**. The robot slowly speeds up, so give it room. Then open the tuning page on the robot that the docs name, press *Latest*, and fit the line. Remove points that are far off the line.

## 5. trackWidthTicks

Run **AngularRampLogger**. The robot spins faster and faster on the spot. The page gives the track width. With dead wheels it also gives their positions.

## 6. kA

Run **ManualFeedforwardTuner** and watch the graph of `vref` and `v0`. Start kA very small and raise it until the two lines lie on each other when the speed changes.

## 7. Gains

Run **ManualFeedbackTuner**. The robot drives back and forth. Raise the position gains until it corrects a push with your hand, without shaking.

- `axialGain`: forward and back
- `lateralGain`: left and right
- `headingGain`: turning

## 8. Test

Run **LocalizationTest** and drive around. The robot on the screen must match the real one. Then run **SplineTest**. It should end at x = 0, y = 60, pointing left.

## If SplineTest fails

| You see | Look at |
|---|---|
| Right shape, wrong size | inPerTick |
| Turns too much or too little | trackWidthTicks, IMU direction |
| Shakes | Gains too high |
| Good at first, then drifts | Localizer. Test it alone |

=== rr-auto
title: Your first Road Runner autonomous
level: Intermediate
ver: Road Runner 1.0
sum: Poses, angles, splines and headings, in one program you can run
tags: road runner, autonomous, spline, pose2d, trajectory, action builder
find: how to make a road runner autonomous; how to use splineto; difference between splineto and splinetolinearheading; how does the road runner coordinate system work; linetox error; what is settangent
related: rr-actions, rr-tuning, meepmeep, auto-reliable
src: Road Runner trajectory builder reference | https://rr.brott.dev/docs/v1-0/builder-ref/
---
## Coordinates first

{{fig:rrfield}}

Zero is the middle of the field. Inches for distance. Angles in **radians**: 0 points along +x and left is positive. Use `Math.toRadians(90)`.

## The program

```java rr file=RoadRunnerAuto.java
package org.firstinspires.ftc.teamcode;

import com.acmerobotics.roadrunner.Action;
import com.acmerobotics.roadrunner.Pose2d;
import com.acmerobotics.roadrunner.Vector2d;
import com.acmerobotics.roadrunner.ftc.Actions;
import com.qualcomm.robotcore.eventloop.opmode.Autonomous;
import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;

@Autonomous(name = "Road Runner auto", group = "Test")
public class RoadRunnerAuto extends LinearOpMode {
    @Override
    public void runOpMode() {
        // Where the robot really is at the start. Example numbers.
        Pose2d start = new Pose2d(0, 0, 0);
        MecanumDrive drive = new MecanumDrive(hardwareMap, start);

        // Build the path during INIT. It takes some time.
        Action path = drive.actionBuilder(start)
                .splineTo(new Vector2d(24, 24), Math.toRadians(90))
                .waitSeconds(0.5)
                .strafeTo(new Vector2d(0, 24))
                .turn(Math.toRadians(-90))
                .build();

        telemetry.addLine("Ready");
        telemetry.update();
        waitForStart();
        if (isStopRequested()) return;

        Actions.runBlocking(path);
    }
}
```

## The words you will use most

| Method | What the robot does |
|---|---|
| `lineToX(24)` | Drives along its current line until x is 24 |
| `strafeTo(v)` | Straight to a point, heading stays the same |
| `strafeToLinearHeading(v, h)` | Straight, and turns on the way |
| `splineTo(v, tangent)` | Smooth curve, robot looks where it drives |
| `splineToConstantHeading(v, tangent)` | Curve, heading stays |
| `splineToLinearHeading(pose, tangent)` | Curve, and turns on the way |
| `turn(angle)`, `turnTo(h)` | Turns on the spot |
| `setTangent(a)` | Choose which way to leave |
| `setReversed(true)` | Leave backwards |

## Tangent is not heading

**Heading** is where the robot looks. **Tangent** is the way it moves. A mecanum robot can look up and move left at the same time.

```java pseudo
// Leave sideways (to the left) but keep looking forward
.setTangent(Math.toRadians(90))
.splineToConstantHeading(new Vector2d(0, 24), Math.toRadians(90))
```

## Errors you will meet

- **lineToX fails when you face 90°.** If you move straight along y, x never changes, so the line never gets there. Use `lineToY` or `strafeTo`.
- **A strange loop in the path.** The end tangent points the wrong way. See it in [MeepMeep](#a/meepmeep).
- **Wrong place on the field.** The start pose in code is not where you put the robot.

=== rr-actions
title: Actions: drive and score at the same time
level: Advanced
ver: Road Runner 1.0
sum: Write your own action and mix it with a path
tags: road runner, action, parallel, sequential, mechanism, after time
find: how to use actions in road runner; how to move the lift while driving; parallelaction; how to write a custom action; aftertime afterdisp stopandadd
related: rr-auto, auto-state, lift-basics
src: Road Runner Actions | https://rr.brott.dev/docs/v1-0/actions/
---
An **Action** is one small job with a `run` method. Road Runner calls it again and again.

- Return **true**: call me again, I am not finished
- Return **false**: I am done

## A lift as an action

```java rr file=LiftActions.java
package org.firstinspires.ftc.teamcode;

import androidx.annotation.NonNull;

import com.acmerobotics.dashboard.telemetry.TelemetryPacket;
import com.acmerobotics.roadrunner.Action;
import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.hardware.HardwareMap;
import com.qualcomm.robotcore.util.ElapsedTime;

public class LiftActions {
    private final DcMotorEx lift;

    public LiftActions(HardwareMap hw) {
        lift = hw.get(DcMotorEx.class, "lift");
        lift.setMode(DcMotor.RunMode.STOP_AND_RESET_ENCODER);
        lift.setTargetPosition(0);
        lift.setMode(DcMotor.RunMode.RUN_TO_POSITION);
    }

    /** Moves to a height. Ends when it is there, or after 2 seconds. */
    public Action goTo(int ticks) {
        return new Action() {
            private ElapsedTime timer;

            @Override
            public boolean run(@NonNull TelemetryPacket packet) {
                if (timer == null) {            // first call only
                    timer = new ElapsedTime();
                    lift.setTargetPosition(ticks);
                    lift.setPower(0.6);
                }
                packet.put("lift", lift.getCurrentPosition());
                boolean there = Math.abs(lift.getCurrentPosition() - ticks) < 15;
                return !there && timer.seconds() < 2.0;
            }
        };
    }
}
```

## Put them together

```java rr file=ScoreAuto.java with=LiftActions.java
package org.firstinspires.ftc.teamcode;

import com.acmerobotics.roadrunner.ParallelAction;
import com.acmerobotics.roadrunner.Pose2d;
import com.acmerobotics.roadrunner.SequentialAction;
import com.acmerobotics.roadrunner.SleepAction;
import com.acmerobotics.roadrunner.Vector2d;
import com.acmerobotics.roadrunner.ftc.Actions;
import com.qualcomm.robotcore.eventloop.opmode.Autonomous;
import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;

@Autonomous(name = "Road Runner with lift", group = "Test")
public class ScoreAuto extends LinearOpMode {
    @Override
    public void runOpMode() {
        Pose2d start = new Pose2d(0, 0, 0);
        Vector2d goal = new Vector2d(30, 0);
        MecanumDrive drive = new MecanumDrive(hardwareMap, start);
        LiftActions lift = new LiftActions(hardwareMap);

        waitForStart();
        if (isStopRequested()) return;

        Actions.runBlocking(new SequentialAction(
                new ParallelAction(                       // both at the same time
                        drive.actionBuilder(start).strafeTo(goal).build(),
                        lift.goTo(800)),
                new SleepAction(0.3),
                new ParallelAction(
                        drive.actionBuilder(new Pose2d(goal, 0)).strafeTo(new Vector2d(0, 0)).build(),
                        lift.goTo(0))));
    }
}
```

## Start something in the middle of a path

```java pseudo
drive.actionBuilder(start)
    .afterDisp(10, lift.goTo(800))     // after 10 inches
    .afterTime(0.5, intake.on())       // after half a second
    .splineTo(new Vector2d(40, 20), 0)
    .stopAndAdd(claw.open())           // stop, do this, then go on
    .build();
```

Put `afterDisp` and `afterTime` **before** the move they belong to.

## Common mistakes

- An action that never returns false. Autonomous stops there. Always add a timeout.
- Using the **same** action object twice. Its timer is already used. Call `lift.goTo(800)` again to get a new one.
- `sleep()` inside `run`. It blocks the drivetrain.

=== rr-codes
title: Road Runner codes: 4 ready programs
level: Intermediate
ver: Road Runner 1.0
sum: A drive test, launcher and intake, a full match auto and a TeleOp that drives for you
tags: road runner, code, example, autonomous, teleop, launcher, intake, red and blue, ready code
find: road runner example code; road runner full autonomous; road runner teleop code; road runner red and blue; how to drive to a point in teleop with road runner; road runner launcher code
related: pedro-codes, rr-auto, rr-actions, rr-tuning, meepmeep
src: Road Runner Actions | https://rr.brott.dev/docs/v1-0/actions/
src: Road Runner trajectory builder reference | https://rr.brott.dev/docs/v1-0/builder-ref/
src: Road Runner quickstart | https://github.com/acmerobotics/road-runner-quickstart
---
Four programs for **Road Runner 1.0**. Using Pedro? The same four jobs are in [Pedro codes](#a/pedro-codes). Never mix the two in one program.

| Code | What it does |
|---|---|
| `RrLineTest` | Drives 48 inches and back, then shows the error |
| `RrScorer` | Launcher, feeder and intake as actions |
| `RrMatchAuto` | Shoots, collects, shoots again, parks. Red and blue |
| `RrTeleOp` | You drive. One button goes to the goal and shoots |

!> These codes compile, but we have not run them on a robot. [Tune](#a/rr-tuning) first. Every position, speed and servo number is an **example**. Change them to yours.

## You need

- The quickstart, with its `MecanumDrive.java`, already tuned
- Motors named `launcher` and `intake`, and a servo named `feeder`

## The spots we use

Road Runner's zero is the **middle** of the field.

| Spot | x | y | Heading |
|---|---|---|---|
| Start | -60 | -36 | 0° |
| Score | -24 | -24 | 45° |
| Balls | 0 | -48 | -90° |
| Park | -12 | -12 | 0° |

They are not real BIOBUZZ spots. Read yours from the field drawing and look at the path in [MeepMeep](#a/meepmeep) first.

## 1. Drive test

Run this first. If the error is more than about an inch, go back to tuning.

```java rr file=RrLineTest.java
package org.firstinspires.ftc.teamcode;

import com.acmerobotics.roadrunner.Pose2d;
import com.acmerobotics.roadrunner.Vector2d;
import com.acmerobotics.roadrunner.ftc.Actions;
import com.qualcomm.robotcore.eventloop.opmode.Autonomous;
import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;

@Autonomous(name = "RR line test", group = "Test")
public class RrLineTest extends LinearOpMode {
    static final double DISTANCE = 48;   // inches, keep this space free

    @Override
    public void runOpMode() {
        Pose2d start = new Pose2d(0, 0, 0);
        MecanumDrive drive = new MecanumDrive(hardwareMap, start);

        waitForStart();
        if (isStopRequested()) return;

        Actions.runBlocking(drive.actionBuilder(start)
                .strafeTo(new Vector2d(DISTANCE, 0))
                .waitSeconds(0.5)
                .strafeTo(new Vector2d(0, 0))
                .build());

        // Keep reading, so you can also push the robot and watch the numbers.
        while (opModeIsActive()) {
            drive.updatePoseEstimate();
            Pose2d now = drive.localizer.getPose();
            telemetry.addData("X error", "%.2f in", now.position.x);
            telemetry.addData("Y error", "%.2f in", now.position.y);
            telemetry.addData("Heading error", "%.1f deg", Math.toDegrees(now.heading.toDouble()));
            telemetry.update();
        }
    }
}
```

The numbers show where the robot **thinks** it is. Measure with a tape too. If the tape and the numbers disagree, the localizer is wrong.

## 2. Launcher, feeder and intake

Every method gives you an action. The next two programs use this file.

```java rr file=RrScorer.java
package org.firstinspires.ftc.teamcode;

import androidx.annotation.NonNull;

import com.acmerobotics.dashboard.telemetry.TelemetryPacket;
import com.acmerobotics.roadrunner.Action;
import com.acmerobotics.roadrunner.InstantAction;
import com.acmerobotics.roadrunner.SequentialAction;
import com.acmerobotics.roadrunner.SleepAction;
import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.hardware.HardwareMap;
import com.qualcomm.robotcore.hardware.Servo;
import com.qualcomm.robotcore.util.ElapsedTime;

import java.util.ArrayList;
import java.util.List;

public class RrScorer {
    // Example numbers. Find your own.
    static final double SPEED = 1200;     // launcher, ticks per second
    static final double TOLERANCE = 50;
    static final double FEED_REST = 0.2;
    static final double FEED_PUSH = 0.5;

    private final DcMotorEx launcher;
    private final DcMotor intake;
    private final Servo feeder;

    public RrScorer(HardwareMap hw) {
        launcher = hw.get(DcMotorEx.class, "launcher");
        intake = hw.get(DcMotor.class, "intake");
        feeder = hw.get(Servo.class, "feeder");
        launcher.setMode(DcMotor.RunMode.RUN_USING_ENCODER);
    }

    public Action spinUp()    { return new InstantAction(() -> launcher.setVelocity(SPEED)); }
    public Action intakeOn()  { return new InstantAction(() -> intake.setPower(0.8)); }
    public Action intakeOff() { return new InstantAction(() -> intake.setPower(0)); }

    /** Waits until the wheel is fast enough, but never more than 2 seconds. */
    private Action waitForSpeed() {
        return new Action() {
            private ElapsedTime timer;

            @Override
            public boolean run(@NonNull TelemetryPacket packet) {
                if (timer == null) timer = new ElapsedTime();
                double speed = launcher.getVelocity();
                packet.put("launcher", speed);
                boolean ready = Math.abs(speed - SPEED) < TOLERANCE;
                return !ready && timer.seconds() < 2.0;   // true = call me again
            }
        };
    }

    /** Shoots this many balls. Waits for the speed before each one. */
    public Action shoot(int balls) {
        List<Action> steps = new ArrayList<>();
        steps.add(spinUp());
        for (int i = 0; i < balls; i++) {
            steps.add(waitForSpeed());
            steps.add(new InstantAction(() -> feeder.setPosition(FEED_PUSH)));
            steps.add(new SleepAction(0.25));
            steps.add(new InstantAction(() -> feeder.setPosition(FEED_REST)));
            steps.add(new SleepAction(0.25));
        }
        return new SequentialAction(steps);
    }

    /** Stops everything at once. */
    public void stop() {
        launcher.setVelocity(0);
        intake.setPower(0);
        feeder.setPosition(FEED_REST);
    }
}
```

## 3. Full match autonomous

Press X for blue or B for red before START. It only starts a new cycle when there is time left to finish it.

```java rr file=RrMatchAuto.java with=RrScorer.java
package org.firstinspires.ftc.teamcode;

import com.acmerobotics.roadrunner.Action;
import com.acmerobotics.roadrunner.Pose2d;
import com.acmerobotics.roadrunner.ftc.Actions;
import com.qualcomm.robotcore.eventloop.opmode.Autonomous;
import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.util.ElapsedTime;

@Autonomous(name = "RR match auto", group = "Match")
public class RrMatchAuto extends LinearOpMode {
    static final int CYCLES = 3;
    static final double LAST_CYCLE_START = 20;   // seconds. Time your own cycle!

    private double side = 1;                     // 1 = red, -1 = blue
    private MecanumDrive drive;
    private RrScorer scorer;

    /** Write every spot for red. This flips y and the heading for blue. */
    private Pose2d spot(double x, double y, double degrees) {
        return new Pose2d(x, y * side, Math.toRadians(degrees) * side);
    }

    private Pose2d startSpot() { return spot(-60, -36, 0); }
    private Pose2d scoreSpot() { return spot(-24, -24, 45); }
    private Pose2d ballsSpot() { return spot(0, -48, -90); }
    private Pose2d parkSpot()  { return spot(-12, -12, 0); }

    private Action first() {
        return drive.actionBuilder(startSpot())
                .afterTime(0, scorer.spinUp())         // speed up while driving
                .strafeToLinearHeading(scoreSpot().position, scoreSpot().heading)
                .stopAndAdd(scorer.shoot(3))
                .build();
    }

    private Action cycle() {
        return drive.actionBuilder(scoreSpot())
                .afterTime(0, scorer.intakeOn())
                .strafeToLinearHeading(ballsSpot().position, ballsSpot().heading)
                .waitSeconds(0.3)
                .afterTime(0.5, scorer.intakeOff())
                .strafeToLinearHeading(scoreSpot().position, scoreSpot().heading)
                .stopAndAdd(scorer.shoot(3))
                .build();
    }

    private Action toPark() {
        return drive.actionBuilder(scoreSpot())
                .strafeToLinearHeading(parkSpot().position, parkSpot().heading)
                .build();
    }

    @Override
    public void runOpMode() {
        drive = new MecanumDrive(hardwareMap, startSpot());
        scorer = new RrScorer(hardwareMap);

        Action first = null, toPark = null;
        Action[] cycles = new Action[CYCLES];
        boolean build = true;

        while (opModeInInit()) {
            if (gamepad1.xWasPressed()) { side = -1; build = true; }
            if (gamepad1.bWasPressed()) { side = 1; build = true; }
            if (build) {                               // paths need time, so build them now
                first = first();
                for (int i = 0; i < CYCLES; i++) cycles[i] = cycle();
                toPark = toPark();
                drive.localizer.setPose(startSpot());
                build = false;
            }
            telemetry.addData("Alliance", side > 0 ? "RED" : "BLUE");
            telemetry.addLine("X = blue, B = red");
            telemetry.update();
        }
        if (isStopRequested() || first == null) return;

        ElapsedTime timer = new ElapsedTime();
        Actions.runBlocking(first);
        for (Action cycle : cycles) {
            if (!opModeIsActive() || timer.seconds() > LAST_CYCLE_START) break;
            Actions.runBlocking(cycle);
        }
        if (opModeIsActive()) Actions.runBlocking(toPark);
        scorer.stop();
    }
}
```

Is your field **turned** by 180° and not mirrored? Then blue is `new Pose2d(-x, -y, heading + Math.PI)`.

## 4. TeleOp that can drive for you

**A** drives to the score spot and shoots three. **X** goes to the balls. **B** stops the launcher and intake. Touch any stick and you are in control again.

```java rr file=RrTeleOp.java with=RrScorer.java
package org.firstinspires.ftc.teamcode;

import com.acmerobotics.dashboard.FtcDashboard;
import com.acmerobotics.dashboard.telemetry.TelemetryPacket;
import com.acmerobotics.roadrunner.Action;
import com.acmerobotics.roadrunner.Pose2d;
import com.acmerobotics.roadrunner.PoseVelocity2d;
import com.acmerobotics.roadrunner.Vector2d;
import com.qualcomm.robotcore.eventloop.opmode.OpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;

@TeleOp(name = "RR TeleOp", group = "Match")
public class RrTeleOp extends OpMode {
    private final Pose2d start = new Pose2d(-12, -12, 0);                      // example
    private final Pose2d score = new Pose2d(-24, -24, Math.toRadians(45));     // example
    private final Pose2d balls = new Pose2d(0, -48, Math.toRadians(-90));      // example

    private MecanumDrive drive;
    private RrScorer scorer;
    private Action automatic;               // null = the driver drives

    @Override
    public void init() {
        drive = new MecanumDrive(hardwareMap, start);
        scorer = new RrScorer(hardwareMap);
    }

    @Override
    public void loop() {
        double forward = -gamepad1.left_stick_y;
        double left = -gamepad1.left_stick_x;
        double turn = -gamepad1.right_stick_x;
        boolean driverMoves = Math.abs(forward) + Math.abs(left) + Math.abs(turn) > 0.15;

        drive.updatePoseEstimate();
        Pose2d now = drive.localizer.getPose();

        if (automatic == null) {
            if (gamepad1.aWasPressed()) {
                automatic = drive.actionBuilder(now)
                        .afterTime(0, scorer.spinUp())
                        .strafeToLinearHeading(score.position, score.heading)
                        .stopAndAdd(scorer.shoot(3))
                        .build();
            } else if (gamepad1.xWasPressed()) {
                automatic = drive.actionBuilder(now)
                        .afterTime(0, scorer.intakeOn())
                        .strafeToLinearHeading(balls.position, balls.heading)
                        .build();
            }
        }

        // The driver always wins. B stops launcher and intake too.
        if (gamepad1.bWasPressed() || (automatic != null && driverMoves)) {
            automatic = null;
            scorer.stop();
        }

        if (automatic != null) {
            TelemetryPacket packet = new TelemetryPacket();
            if (!automatic.run(packet)) automatic = null;   // false = finished
            FtcDashboard.getInstance().sendTelemetryPacket(packet);
        } else {
            drive.setDrivePowers(new PoseVelocity2d(new Vector2d(forward, left), turn));
        }

        telemetry.addData("Automatic", automatic != null);
        telemetry.addData("Position", "%.1f, %.1f", now.position.x, now.position.y);
    }

    @Override
    public void stop() {
        if (scorer != null) scorer.stop();
    }
}
```

Never use `Actions.runBlocking` in this program. It would lock the sticks until the path ends.

!> The robot does not see walls or other robots. Test A and X in an empty space, with a thumb on the stick.

## If it goes wrong

| You see | Look here |
|---|---|
| Robot goes to a wrong place | Is the start spot in the code where the robot really stands? |
| It shoots too soon or too slowly | The launcher never reaches `SPEED`. Read `launcher` in the dashboard |
| Blue goes the wrong way | Mirrored or turned field? See code 3 |
| It skips the last cycle | `LAST_CYCLE_START`. Time one cycle with a stopwatch |

=== rr-old
title: The old Road Runner 0.5.x
level: Advanced
ver: Road Runner 0.5.6, legacy
sum: How to spot old code, and how it maps to 1.0
tags: road runner, 0.5, legacy, trajectorysequence, learnroadrunner
find: trajectorysequencebuilder not found; learn road runner; how to update road runner 0.5 to 1.0; old road runner code does not work
related: rr-start, rr-auto, meepmeep
src: Learn Road Runner, for 0.5.x | https://learnroadrunner.com/
src: What changed in 1.0 | https://rr.brott.dev/docs/v1-0/new-features/
---
!> This page is only for teams with **old code**. New project? Use [1.0](#a/rr-start). Code from the two versions does not mix.

## Which one do I have?

| You see | Version |
|---|---|
| `import com.acmerobotics.roadrunner.geometry.Pose2d;` | 0.5.x |
| `SampleMecanumDrive`, `DriveConstants` | 0.5.x |
| `trajectorySequenceBuilder` | 0.5.x |
| `import com.acmerobotics.roadrunner.Pose2d;` | 1.0 |
| `MecanumDrive`, `actionBuilder`, `Actions.runBlocking` | 1.0 |

## What old code looks like

```java old
SampleMecanumDrive drive = new SampleMecanumDrive(hardwareMap);
Pose2d start = new Pose2d(0, 0, 0);
drive.setPoseEstimate(start);

TrajectorySequence seq = drive.trajectorySequenceBuilder(start)
        .forward(24)
        .turn(Math.toRadians(90))
        .addDisplacementMarker(() -> claw.open())
        .build();

waitForStart();
drive.followTrajectorySequence(seq);
```

## The same ideas in 1.0

| 0.5.x | 1.0 |
|---|---|
| `forward(24)` | `lineToX(...)` or `strafeTo(...)`, using field positions |
| `addDisplacementMarker` | `afterDisp` or `stopAndAdd` |
| `addTemporalMarker` | `afterTime` |
| `followTrajectorySequence` | `Actions.runBlocking(...)` |
| `setPoseEstimate(pose)` | Give the pose when you create `MecanumDrive` |
| `getPoseEstimate()` | `drive.localizer.getPose()` |

Old tuning numbers do not move over. You tune 1.0 again from the start.

The old quickstart is on the `quickstart1` branch of the same GitHub project.
