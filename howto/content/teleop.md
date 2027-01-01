=== gamepad-buttons
title: Gamepad buttons, sticks and triggers
level: Beginner
sum: Read every input, press once for one action, and build a toggle
tags: gamepad, buttons, triggers, sticks, toggle, edge detection, controller
find: how to use gamepad buttons; how to make a toggle; button runs many times; what is edge detection; how to use triggers; stick is upside down; gamepad1 or gamepad2
related: mecanum-teleop, opmode-first, driver-feel, fix-gamepad, controls-map, java-timers
tools: gamepad
src: SDK sample ConceptGamepadEdgeDetection.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/ConceptGamepadEdgeDetection.java
---
{{tool:gamepad}}

| Input | Type | Values |
|---|---|---|
| Sticks | number | -1 to 1. **Up is negative** |
| Triggers | number | 0 to 1 |
| Buttons, bumpers, D-pad | true or false | - |

`gamepad1` is driver 1, `gamepad2` is driver 2.

## Hold a button

```java frag
intake.setPower(gamepad1.right_bumper ? 1.0 : 0);   // runs while you hold it
double slow = gamepad1.left_trigger;                // 0 to 1
```

`a ? b : c` means: if a is true use b, else use c.

## Press once, do once

Your loop runs many times a second. A quick tap lasts for many loops. So `if (gamepad1.a) count++;` adds a lot, not 1.

You need the **moment** the button goes down. This is called **edge detection**. The SDK does it for you:

```java frag
if (gamepad1.aWasPressed()) count++;       // once for each press
if (gamepad1.aWasReleased()) count--;      // once when you let go
```

Every button has both: `bWasPressed()`, `dpadUpWasPressed()`, `leftBumperWasPressed()` and so on.

!> Ask only **once** in each loop. The first call says true and then forgets. If you ask again in the same loop, you get false. Need it twice? Save it: `boolean a = gamepad1.aWasPressed();`

## A toggle

```java frag
boolean clawOpen = false;
while (opModeIsActive()) {
    if (gamepad1.xWasPressed()) clawOpen = !clawOpen;
    claw.setPosition(clawOpen ? 0.3 : 0.6);
}
```

Press X: open. Press X: closed. The variable must be made **outside** the loop, or it resets every time.

## Triggers as buttons

```java frag
boolean fire = gamepad1.right_trigger > 0.5;
```

## Plan your buttons

1. Write the actions in order of how often you use them.
2. Put the most used ones under the fingers that never leave the sticks: bumpers and triggers.
3. Driver 1 drives. Driver 2 does the mechanisms.
4. Print the map and tape it in the pit.

=== mecanum-teleop
title: Mecanum TeleOp, complete
level: Beginner
sum: A full drive program with smooth sticks, a slow button and clean code
tags: mecanum, teleop, drive, sticks, slow mode, robot centric
find: how to program mecanum drive; mecanum teleop code; how to make slow mode; how to drive the robot with a gamepad
related: mecanum-drive, field-centric, gamepad-buttons, driver-feel, fix-drive, heading-hold
tools: mecanum
src: SDK sample BasicOmniOpMode_Linear.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/BasicOmniOpMode_Linear.java
---
Left stick moves. Right stick turns. Left trigger makes it slow.

## First, a drivetrain class

You will use it in TeleOp, in autonomous and for lining up with a ball.

```java file=MecanumBase.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.hardware.DcMotorSimple;
import com.qualcomm.robotcore.hardware.HardwareMap;

/** Four mecanum wheels. forward, right and clockwise are positive. */
public class MecanumBase {
    private static final double STRAFE_GAIN = 1.1;   // tune on your floor

    private final DcMotorEx fl, fr, bl, br;

    public MecanumBase(HardwareMap hw) {
        fl = hw.get(DcMotorEx.class, "front left");
        fr = hw.get(DcMotorEx.class, "front right");
        bl = hw.get(DcMotorEx.class, "back left");
        br = hw.get(DcMotorEx.class, "back right");

        // Change these until positive power drives every wheel forward.
        fl.setDirection(DcMotorSimple.Direction.REVERSE);
        bl.setDirection(DcMotorSimple.Direction.REVERSE);

        for (DcMotorEx m : new DcMotorEx[]{fl, fr, bl, br}) {
            m.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.BRAKE);
            m.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER);
        }
    }

    public void drive(double forward, double right, double clockwise) {
        right *= STRAFE_GAIN;
        double a = forward + right + clockwise;
        double b = forward - right - clockwise;
        double c = forward - right + clockwise;
        double d = forward + right - clockwise;

        // If one wheel wants more than 1, shrink all four the same.
        double max = Math.max(1.0, Math.max(
                Math.max(Math.abs(a), Math.abs(b)),
                Math.max(Math.abs(c), Math.abs(d))));
        fl.setPower(a / max);
        fr.setPower(b / max);
        bl.setPower(c / max);
        br.setPower(d / max);
    }

    public void stop() {
        drive(0, 0, 0);
    }
}
```

## Then the TeleOp

```java file=MainTeleOp.java with=MecanumBase.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;

@TeleOp(name = "Main TeleOp", group = "Match")
public class MainTeleOp extends LinearOpMode {
    private static final double DEADZONE = 0.05;   // a stick at rest is rarely exactly 0

    /** Ignores tiny values. Small stick moves become even smaller. Full stick is still full. */
    private static double curve(double x) {
        if (Math.abs(x) < DEADZONE) return 0;
        return x * Math.abs(x);
    }

    @Override
    public void runOpMode() {
        MecanumBase base = new MecanumBase(hardwareMap);

        telemetry.addLine("Ready");
        telemetry.update();
        waitForStart();

        while (opModeIsActive()) {
            double speed = 1.0 - 0.7 * gamepad1.left_trigger;   // full press: 30%
            double forward = -curve(gamepad1.left_stick_y) * speed;
            double right = curve(gamepad1.left_stick_x) * speed;
            double turn = curve(gamepad1.right_stick_x) * speed;
            base.drive(forward, right, turn);

            telemetry.addData("Speed limit", "%.0f%%", speed * 100);
            telemetry.update();
        }
        base.stop();
    }
}
```

## Test it

1. On blocks, push the left stick up a little. All four wheels go forward.
2. If one goes back, change its direction in `MecanumBase`.
3. On the floor: forward, right, turn right. Each must match the stick.

## Make it yours

- Too jumpy? Change the last line of `curve` to `return x * x * x;`.
- Still drifts when you let go of the stick? Make `DEADZONE` a little bigger, for example 0.08.
- Want "forward" to always mean away from you? Go to [field centric](#a/field-centric).

=== field-centric
title: Field centric driving
level: Intermediate
sum: Push the stick away from you and the robot goes away from you, however it is turned
tags: field centric, mecanum, imu, heading, teleop
find: how to program field centric drive; what is field centric; robot centric or field centric; controls are backwards when the robot turns around
related: mecanum-teleop, imu-basics, driver-feel, fix-imu, heading-hold, auto-to-teleop
src: SDK sample RobotTeleopMecanumFieldRelativeDrive.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/RobotTeleopMecanumFieldRelativeDrive.java
---
**Robot centric:** stick up means the front of the robot goes forward. **Field centric:** stick up always means away from the driver.

Field centric is easier for many new drivers, because left is always left. The code reads the heading and turns the stick by the same angle back.

```java file=FieldCentricTeleOp.java with=MecanumBase.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.hardware.rev.RevHubOrientationOnRobot;
import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;
import com.qualcomm.robotcore.hardware.IMU;

import org.firstinspires.ftc.robotcore.external.navigation.AngleUnit;

@TeleOp(name = "Field centric", group = "Match")
public class FieldCentricTeleOp extends LinearOpMode {
    @Override
    public void runOpMode() {
        MecanumBase base = new MecanumBase(hardwareMap);
        IMU imu = hardwareMap.get(IMU.class, "imu");
        imu.initialize(new IMU.Parameters(new RevHubOrientationOnRobot(
                RevHubOrientationOnRobot.LogoFacingDirection.UP,        // match your robot
                RevHubOrientationOnRobot.UsbFacingDirection.FORWARD)));

        waitForStart();
        imu.resetYaw();

        while (opModeIsActive()) {
            // Point the robot away from you, then press Options (Start) to set "forward" again.
            if (gamepad1.startWasPressed()) imu.resetYaw();

            double up = -gamepad1.left_stick_y;
            double side = gamepad1.left_stick_x;
            double yaw = imu.getRobotYawPitchRollAngles().getYaw(AngleUnit.RADIANS);

            // Turn the stick by minus the heading. Yaw is positive to the left.
            double forward = up * Math.cos(yaw) - side * Math.sin(yaw);
            double right = up * Math.sin(yaw) + side * Math.cos(yaw);

            base.drive(forward, right, gamepad1.right_stick_x);
            telemetry.addData("Heading", "%.0f", Math.toDegrees(yaw));
            telemetry.update();
        }
        base.stop();
    }
}
```

### Check the maths with one example

The robot has turned left 90°, so yaw = 90°. You push the stick up, away from you. `forward = 0` and `right = 1`. The robot moves to its own right, which is away from you. Correct.

## Test it

1. Robot points away from you. Press the reset button.
2. Push up. It drives away.
3. Turn it left 90°. Push up. It must still drive away.
4. If it goes towards you, the hub direction in the code is wrong. See [IMU](#a/imu-basics).

## Have a plan B

If the IMU stops in a match, the driver is lost. Add a button that switches to robot centric.

```java frag
boolean fieldCentric = true;
while (opModeIsActive()) {
    if (gamepad1.backWasPressed()) fieldCentric = !fieldCentric;
    telemetry.addData("Field centric", fieldCentric);
    telemetry.update();
}
```

=== driver-feel
title: Rumble, lights, slow mode and safe buttons
level: Intermediate
sum: Small code changes that make drivers faster and calmer
tags: rumble, led, slow mode, acceleration, driver, presets
find: how to make the gamepad rumble; how to change the gamepad light colour; how to warn the driver; how to stop the robot from tipping; how to add speed presets
related: gamepad-buttons, mecanum-teleop, auto-state, controls-map, heading-hold
src: SDK samples ConceptGamepadRumble and ConceptGamepadTouchpad | https://github.com/FIRST-Tech-Challenge/FtcRobotController/tree/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples
---
Drivers look at the field, not at the Driver Hub. So tell them with their hands.

## Rumble

```java frag
gamepad1.rumble(300);                 // 300 ms
gamepad1.rumble(1.0, 0.0, 300);       // left side only
gamepad1.rumbleBlips(3);              // three short ones
```

Good uses: you hold 4 balls, the last minute starts, the lift is at the top.

```java frag
ElapsedTime match = new ElapsedTime();
boolean told = false;
while (opModeIsActive()) {
    if (!told && match.seconds() > 55) {   // 5 seconds before the last minute
        gamepad1.rumbleBlips(3);
        gamepad2.rumbleBlips(3);
        told = true;
    }
}
```

Rumble and lights only work on some gamepads, such as the PS4 and PS5 ones. The Logitech F310 cannot do it.

## Light colour

```java frag
gamepad1.setLedColor(1.0, 0.0, 0.0, 120000);   // red for two minutes
```

## Do not tip over

A fast stop with a high lift can tip the robot. Slow the drive when the lift is up:

```java frag
double height = lift.getCurrentPosition() / 800.0;      // 0 is down, 1 is up
double limit = 1.0 - 0.6 * Range.clip(height, 0, 1);    // 100% down to 40%
```

## Limit how fast power changes

```java frag
double power = 0;
ElapsedTime loop = new ElapsedTime();
while (opModeIsActive()) {
    double want = -gamepad1.left_stick_y;
    double step = 4.0 * loop.seconds();       // full power in a quarter of a second
    loop.reset();
    power += Range.clip(want - power, -step, step);
    lift.setPower(power);
}
```

## Make buttons safe

- One button **cancels** everything automatic. Test it often.
- Something dangerous needs two buttons at once.
- If the driver moves a stick, automatic driving stops straight away.

=== controls-map
title: Plan the buttons for two drivers
level: Beginner
ver: SDK 12.0
sum: Who does what, which finger does it, and one class that holds the whole map
tags: controls, button map, gamepad, two drivers, layout, ergonomics
find: how to choose gamepad controls; button layout for two drivers; what should driver 2 do; how to change controls quickly; best controls for ftc teleop
related: gamepad-buttons, driver-feel, teleop-macro, heading-hold, drive-jobs
tools: gamepad
src: Gamepad in the SDK docs | https://javadoc.io/doc/org.firstinspires.ftc/RobotCore/latest/com/qualcomm/robotcore/hardware/Gamepad.html
src: BIOBUZZ Competition Manual TU15, R901 to R904 and G410 | https://ftc-resources.firstinspires.org/ftc/game/manual
---
Bad controls feel like a bad driver. Good ones need no thinking. Plan them with the drivers, not for them.

## 1. List what happens in a match

Write every action. Then two marks: how **often**, and is the driver **moving** at the same time?

| Action | How often | While driving? |
|---|---|---|
| Collect balls | All the time | Yes |
| Launch | Every trip | Often standing |
| Put NECTAR in a FLOWER | Last minute | No |
| Set the heading again | Rarely | No |

## 2. Give it to a finger

- Thumbs on the sticks are **busy** while you drive. So the buttons A, B, X, Y are bad for the driver at that moment.
- Bumpers and triggers can be pressed while driving. Put the most used things there.
- Rare or dangerous things go far away, or need two buttons.

## 3. An example map

| | Driver 1: moves the robot | Driver 2: mechanisms |
|---|---|---|
| Left stick | Drive | Fine height of the lift |
| Right stick | Turn | - |
| Left trigger | Slow | Spin up the launcher |
| Right trigger | - | Launch |
| Right bumper | Intake in | Next height |
| Left bumper | Intake out | Lower height |
| B | - | **Cancel** everything automatic |
| Options | Heading zero | - |

It is only an example. Yours depends on your robot.

> The driver who drives often works the intake too. That hand already knows where the balls are.

## 4. Put the map in one class

Now the rest of your code asks "launch?", not "right trigger?". To change a button, you change one line.

```java file=Controls.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.hardware.Gamepad;

/** The whole button map. Nothing else in the code reads a gamepad. */
public class Controls {
    private static final double DEAD_ZONE = 0.05;

    private final Gamepad driver, helper;

    public Controls(Gamepad driver, Gamepad helper) {
        this.driver = driver;
        this.helper = helper;
    }

    /** Tiny stick values become 0. Small moves become smaller, full stays full. */
    private static double smooth(double x) {
        return Math.abs(x) < DEAD_ZONE ? 0 : x * Math.abs(x);
    }

    // ---- driver 1 ----
    public double speed()   { return 1.0 - 0.65 * driver.left_trigger; }
    public double forward() { return -smooth(driver.left_stick_y) * speed(); }
    public double right()   { return smooth(driver.left_stick_x) * speed(); }
    public double turn()    { return smooth(driver.right_stick_x) * speed(); }

    /** 1 in, -1 out, 0 off. */
    public double intake() {
        if (driver.left_bumper) return -1;
        return driver.right_bumper ? 1 : 0;
    }

    // ---- driver 2 ----
    public boolean launch() { return helper.right_trigger > 0.5; }

    /** Ask the next ones only ONCE in each loop. They say true once for each press. */
    public boolean higher() { return helper.rightBumperWasPressed(); }
    public boolean lower()  { return helper.leftBumperWasPressed(); }
    public boolean cancel() { return helper.bWasPressed(); }
}
```

In the OpMode:

```java pseudo
Controls c = new Controls(gamepad1, gamepad2);
...
robot.base.drive(c.forward(), c.right(), c.turn());
intake.setPower(c.intake());
if (c.cancel()) macro.cancel();
```

## 5. Practise with it, then freeze it

1. Print the map. Tape it next to the practice field.
2. Drive ten matches. Write down every wrong button.
3. Change **one** thing. Drive ten more.
4. Stop changing about two weeks before the event. Fingers need time to learn.

## Rules for the table at the field

- The gamepads need a **cable**. Wireless gamepads and Bluetooth are not allowed in a match (R904).
- Only one Driver Station device may be connected and switched on (R901).
- Everything together must fit in 3 ft by 1 ft 6 in by 2 ft (R903).

## Help the driver not to make a foul

NECTAR may go into a FLOWER only in the last 60 seconds (G410). You can lock that button in code until your own clock says so. But the **field timer** decides, not your robot. Set your lock two or three seconds later, and let the drive coach say "flower open".

=== heading-hold
title: Keep the nose straight while you drive
level: Intermediate
ver: SDK 12.0
sum: Let go of the turn stick and the robot holds its heading. One button turns it to 0, 90 or 180
tags: heading lock, heading hold, imu, snap, teleop, mecanum, strafe
find: robot turns when I strafe; how to hold heading in teleop; heading lock ftc; how to snap to 90 degrees; robot does not drive straight in teleop; auto align button
related: field-centric, imu-turn, auto-heading, fix-drive, apriltag-drive
src: SDK sample RobotAutoDriveByGyro_Linear.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/RobotAutoDriveByGyro_Linear.java
---
Mecanum robots turn a little when they go sideways, because the weight is never quite in the middle. The driver corrects it all the time and does not even notice. The IMU can do that job.

```flow
Turn stick moves: the driver turns -> Stick let go: wait a moment -> Remember the heading and hold it
```

## The class

```java file=HeadingHold.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.util.ElapsedTime;
import com.qualcomm.robotcore.util.Range;

import org.firstinspires.ftc.robotcore.external.navigation.AngleUnit;

/** Holds the heading when the driver does not turn. Degrees, left is plus. */
public class HeadingHold {
    static final double KP = 0.015;            // starting number, tune it
    static final double MAX_TURN = 0.4;
    static final double SETTLE_SECONDS = 0.25;

    private final ElapsedTime sinceStick = new ElapsedTime();
    private boolean holding;
    private double target;

    /** Turn to this heading and stay there. */
    public void face(double degrees) {
        target = degrees;
        holding = true;
    }

    /** Gives the turn power for drive(): plus is clockwise. */
    public double turn(double stick, double heading) {
        if (Math.abs(stick) > 0.05) {          // the driver always wins
            holding = false;
            sinceStick.reset();
            return stick;
        }
        if (!holding) {
            // The robot still swings a little. Wait before we remember the heading.
            if (sinceStick.seconds() < SETTLE_SECONDS) return 0;
            target = heading;
            holding = true;
        }
        double error = AngleUnit.normalizeDegrees(target - heading);
        if (Math.abs(error) < 1) return 0;     // good enough, do not shake
        return Range.clip(-error * KP, -MAX_TURN, MAX_TURN);
    }
}
```

## The TeleOp

```java file=HoldTeleOp.java with=MecanumBase.java,HeadingHold.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.hardware.rev.RevHubOrientationOnRobot;
import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;
import com.qualcomm.robotcore.hardware.IMU;

import org.firstinspires.ftc.robotcore.external.navigation.AngleUnit;

@TeleOp(name = "Heading hold", group = "Test")
public class HoldTeleOp extends LinearOpMode {
    @Override
    public void runOpMode() {
        MecanumBase base = new MecanumBase(hardwareMap);
        HeadingHold hold = new HeadingHold();
        IMU imu = hardwareMap.get(IMU.class, "imu");
        imu.initialize(new IMU.Parameters(new RevHubOrientationOnRobot(
                RevHubOrientationOnRobot.LogoFacingDirection.UP,        // match your robot
                RevHubOrientationOnRobot.UsbFacingDirection.FORWARD)));

        waitForStart();
        imu.resetYaw();
        boolean on = true;

        while (opModeIsActive()) {
            if (gamepad1.backWasPressed()) on = !on;       // plan B if the IMU is wrong
            if (gamepad1.startWasPressed()) {              // new zero
                imu.resetYaw();
                hold.face(0);
            }
            if (gamepad1.yWasPressed()) hold.face(0);      // away from where we started
            if (gamepad1.xWasPressed()) hold.face(90);     // left
            if (gamepad1.bWasPressed()) hold.face(-90);    // right
            if (gamepad1.aWasPressed()) hold.face(180);    // back

            double heading = imu.getRobotYawPitchRollAngles().getYaw(AngleUnit.DEGREES);
            double stick = gamepad1.right_stick_x;
            double turn = on ? hold.turn(stick, heading) : stick;

            base.drive(-gamepad1.left_stick_y, gamepad1.left_stick_x, turn);
            telemetry.addData("Heading hold", on);
            telemetry.addData("Heading", "%.0f", heading);
            telemetry.update();
        }
        base.stop();
    }
}
```

## Test it

1. Robot on blocks. Do not touch the sticks. Turn the robot by hand to the left. The wheels must work to turn it back.
2. On the floor, go sideways for 6 feet along a line. Once with the hold, once without. Compare the angle.
3. Press Y, X, B and A. It must turn the short way each time.

| You see | Do this |
|---|---|
| Swings around the heading | `KP` lower |
| Comes back slowly or never | `KP` higher |
| Turns back a bit when you let go of the stick | `SETTLE_SECONDS` higher |
| Spins without end | The sign is wrong. Check the [hub direction](#a/imu-basics) |

## Good uses

- Drive along a wall
- Face the same way for every launch, then only drive
- Come out of a push and still look the right way

!> Give the driver a button that turns it off. If the IMU stops working in a match, the robot must not fight the driver.

=== teleop-macro
title: One button, many steps
level: Advanced
ver: SDK 12.0
sum: A small state machine in TeleOp: lift up, open, lift down, while you keep driving
tags: macro, automation, state machine, teleop, cancel, sequence
find: how to automate a sequence in teleop; one button to score; how to make a macro in ftc; run a sequence while driving; how to cancel an automatic action
related: auto-state, java-timers, controls-map, motor-sync, ivy, rr-actions
src: SDK sample ConceptGamepadEdgeDetection.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/ConceptGamepadEdgeDetection.java
---
To score, driver 2 presses lift up, waits, opens the claw, waits, and presses lift down. Every time, for two minutes, under stress. A **macro** does it with one press, and always in the right order.

```flow
Y pressed -> UP: until the lift is there -> OPEN: 0.3 s -> DOWN: until it is low -> READY
```

It is the same [state machine](#a/auto-state) as in autonomous. The big difference: a **driver** is there, and must be able to stop it.

## The macro

```java file=ScoreMacro.java with=DualLift.java,Claw.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.util.ElapsedTime;

/** Lift up, open the claw, lift down. Call update() in every loop. */
public class ScoreMacro {
    public enum Step { READY, UP, OPEN, DOWN }

    // Example numbers. Measure your own.
    static final int HIGH = 800;
    static final int CLOSE_ENOUGH = 20;
    static final double OPEN_SECONDS = 0.3;
    static final double MAX_MOVE_SECONDS = 2.0;

    private final DualLift lift;
    private final Claw claw;
    private final ElapsedTime inStep = new ElapsedTime();
    private Step step = Step.READY;

    public ScoreMacro(DualLift lift, Claw claw) {
        this.lift = lift;
        this.claw = claw;
    }

    private void go(Step next) {
        step = next;
        inStep.reset();
    }

    /** Begin, but only when nothing runs. A second press does no harm. */
    public void start() {
        if (step != Step.READY) return;
        lift.setTarget(HIGH);
        go(Step.UP);
    }

    /** Stop at once and stay where we are. */
    public void cancel() {
        if (step == Step.READY) return;
        lift.setTarget(lift.position());
        go(Step.READY);
    }

    public boolean isRunning() {
        return step != Step.READY;
    }

    public Step step() {
        return step;
    }

    public void update() {
        switch (step) {
            case UP:
                if (Math.abs(lift.position() - HIGH) < CLOSE_ENOUGH) {
                    claw.open();
                    go(Step.OPEN);
                } else if (inStep.seconds() > MAX_MOVE_SECONDS) {
                    cancel();                    // stuck: do not open in the wrong place
                }
                break;
            case OPEN:
                if (inStep.seconds() > OPEN_SECONDS) {
                    lift.setTarget(0);
                    go(Step.DOWN);
                }
                break;
            case DOWN:
                if (lift.position() < CLOSE_ENOUGH || inStep.seconds() > MAX_MOVE_SECONDS) {
                    go(Step.READY);
                }
                break;
            default:
                break;
        }
    }
}
```

## The TeleOp

```java file=MacroTeleOp.java with=MecanumBase.java,DualLift.java,Claw.java,ScoreMacro.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;

@TeleOp(name = "Score macro", group = "Test")
public class MacroTeleOp extends LinearOpMode {
    @Override
    public void runOpMode() {
        MecanumBase base = new MecanumBase(hardwareMap);
        DualLift lift = new DualLift(hardwareMap);
        Claw claw = new Claw(hardwareMap);
        ScoreMacro macro = new ScoreMacro(lift, claw);

        waitForStart();
        while (opModeIsActive()) {
            // Driving never waits for the macro.
            base.drive(-gamepad1.left_stick_y, gamepad1.left_stick_x, gamepad1.right_stick_x);

            if (gamepad2.yWasPressed()) macro.start();
            if (gamepad2.bWasPressed()) macro.cancel();

            // By hand, only when the macro does not run. Otherwise two bosses fight.
            if (gamepad2.xWasPressed() && !macro.isRunning()) claw.toggle();

            macro.update();
            lift.update();                       // always, in every step

            telemetry.addData("Macro", macro.step());
            telemetry.addData("Lift", lift.position());
            telemetry.update();
        }
        base.stop();
    }
}
```

## Five rules for macros

1. **Cancel works at every moment.** Test it in each step.
2. **Only one boss.** While the macro runs, hand buttons for the same part do nothing.
3. **Every move has a longest time.** After that, stop safely.
4. **Show the step** in telemetry. A short [rumble](#a/driver-feel) at the end tells the driver "done".
5. **The parts still work by hand.** When a sensor breaks, the driver can score without the macro.

## Is it faster?

Time ten trips by hand and ten with the macro. Keep it if it is faster **or** makes fewer mistakes. If not, take it out. Less code, less trouble.

## Common mistakes

- `sleep()` inside a step. The wheels stop too. See [stopwatches](#a/java-timers).
- The macro begins again because the button is held. Use `yWasPressed()`.
- After a cancel the lift falls. Set the target to where it is now, as in `cancel()`.

A path library has this built in: [Actions](#a/rr-actions) in Road Runner and [Ivy](#a/ivy) for Pedro.
