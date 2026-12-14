=== gamepad-buttons
title: Gamepad buttons, sticks and triggers
level: Beginner
sum: Read every input, press once for one action, and build a toggle
tags: gamepad, buttons, triggers, sticks, toggle, edge detection, controller
find: how to use gamepad buttons; how to make a toggle; button runs many times; what is edge detection; how to use triggers; stick is upside down; gamepad1 or gamepad2
related: mecanum-teleop, opmode-first, driver-feel, fix-gamepad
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
related: mecanum-drive, field-centric, gamepad-buttons, driver-feel, fix-drive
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
    /** Small stick moves become even smaller. Full stick is still full. */
    private static double curve(double x) {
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

- Too jumpy? Change `curve` to `x * x * x`.
- Drifts when you let go of the stick? Ignore tiny values: `if (Math.abs(x) < 0.05) x = 0;`
- Want "forward" to always mean away from you? Go to [field centric](#a/field-centric).

=== field-centric
title: Field centric driving
level: Intermediate
sum: Push the stick away from you and the robot goes away from you, however it is turned
tags: field centric, mecanum, imu, heading, teleop
find: how to program field centric drive; what is field centric; robot centric or field centric; controls are backwards when the robot turns around
related: mecanum-teleop, imu-basics, driver-feel, fix-imu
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
related: gamepad-buttons, mecanum-teleop, auto-state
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
