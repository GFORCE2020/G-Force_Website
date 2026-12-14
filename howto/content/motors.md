=== motor-direction
title: Run a motor and reverse its direction
level: Beginner
sum: Power, direction, brake or coast, and the safe way to test a new motor
tags: motor, direction, reverse, power, brake, float, dcmotor
find: how to reverse a motor; motor spins the wrong way; how to set motor power; how to stop a motor; what is zero power behavior; how to make a motor brake
related: motor-encoder, opmode-first, motor-modes, fix-motor
src: SDK sample BasicOpMode_Linear.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/BasicOpMode_Linear.java
src: DcMotorSimple.Direction in the SDK docs | https://javadoc.io/doc/org.firstinspires.ftc/RobotCore/latest/com/qualcomm/robotcore/hardware/DcMotorSimple.html
---
Motor power is a number from **-1 to 1**. 1 is full speed one way, -1 is full speed the other way, 0 is stop.

## Reverse a motor

```java frag
lift.setDirection(DcMotorSimple.Direction.REVERSE);
```

Put this line once, after `hardwareMap.get`. From now on, positive power turns it the other way, and the encoder count flips too.

Why do we need it? Left and right motors face each other. If both turn the same way, the robot spins instead of driving. So one side is nearly always reversed.

!> Reverse it in code, not by swapping the wires. If you swap the power wires, the motor and its encoder disagree, and RUN_TO_POSITION runs away at full speed.

{{tool:motor-sim}}

## Brake or coast

```java frag
lift.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.BRAKE);   // stops fast, pushes back when you turn it
intake.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.FLOAT); // rolls to a stop
```

BRAKE does not hold a heavy lift in place. It only slows the fall. To hold, you need [position control](#a/motor-encoder).

## Test a new motor safely

```java file=MotorTest.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;
import com.qualcomm.robotcore.hardware.DcMotorEx;

import org.firstinspires.ftc.robotcore.external.navigation.CurrentUnit;

/** Runs one motor slowly while you hold a button. Change NAME to test another one. */
@TeleOp(name = "Motor test", group = "Test")
public class MotorTest extends LinearOpMode {
    static final String NAME = "lift";

    @Override
    public void runOpMode() {
        DcMotorEx m = hardwareMap.get(DcMotorEx.class, NAME);

        waitForStart();
        while (opModeIsActive()) {
            double power = 0;
            if (gamepad1.dpad_up) power = 0.25;
            if (gamepad1.dpad_down) power = -0.25;
            m.setPower(power);

            telemetry.addData("Motor", NAME);
            telemetry.addData("Power", power);
            telemetry.addData("Encoder", m.getCurrentPosition());
            telemetry.addData("Current (A)", "%.1f", m.getCurrent(CurrentUnit.AMPS));
            telemetry.update();
        }
    }
}
```

**What you should see:** D-pad up turns the motor the way you call forward, and the encoder goes **up**. Let go and it stops.

## Common mistakes

- Reversing a motor in two places, so it ends up where it started.
- Pushing against a hard stop. Power goes in, nothing moves, and the motor gets hot. Watch the current.

=== motor-encoder
title: Move a motor to an exact position
level: Beginner
sum: Use the encoder and RUN_TO_POSITION, in the right order, with a safe way out
tags: encoder, run_to_position, motor, position, target, busy
find: how to use run to position; how to move a motor to a position; motor encoder java; targetpositionnotsetexception; how to hold a lift up
related: encoders, motor-modes, lift-basics, pid-basics, fix-encoder
tools: encoder-calc
src: SDK sample RobotAutoDriveByEncoder_Linear.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/RobotAutoDriveByEncoder_Linear.java
---
With an [encoder](#a/encoders) a motor can go to a number and stay there. The hub does the hard part.

## The four steps, in this order

```flow
Reset: count is 0 -> Target: say where -> Mode: RUN_TO_POSITION -> Power: say how fast
```

!> Set the target **before** the mode. The other way round stops your program with *TargetPositionNotSetException*.

```java file=LiftToPosition.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;
import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorEx;

@TeleOp(name = "Lift to position", group = "Test")
public class LiftToPosition extends LinearOpMode {
    static final int DOWN = 0;
    static final int UP = 800;      // measure this on your robot
    static final double POWER = 0.4;

    @Override
    public void runOpMode() {
        DcMotorEx lift = hardwareMap.get(DcMotorEx.class, "lift");
        lift.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.BRAKE);

        // The lift must be at the bottom when you press INIT.
        lift.setMode(DcMotor.RunMode.STOP_AND_RESET_ENCODER);
        lift.setTargetPosition(DOWN);
        lift.setTargetPositionTolerance(10);
        lift.setMode(DcMotor.RunMode.RUN_TO_POSITION);

        waitForStart();
        lift.setPower(POWER);       // always positive in this mode

        while (opModeIsActive()) {
            if (gamepad1.yWasPressed()) lift.setTargetPosition(UP);
            if (gamepad1.aWasPressed()) lift.setTargetPosition(DOWN);

            telemetry.addData("Target", lift.getTargetPosition());
            telemetry.addData("Now", lift.getCurrentPosition());
            telemetry.addData("Busy", lift.isBusy());
            telemetry.update();
        }
    }
}
```

Notice there is no waiting in TeleOp. The hub keeps moving the lift while your loop keeps reading the gamepad.

## Find your own numbers

1. Run it with `POWER = 0` and lift the arm by hand.
2. Read "Now" at each height you want.
3. Write those numbers in the code. Start with low power.

## In autonomous, wait with a timeout

```java frag
ElapsedTime timer = new ElapsedTime();
while (opModeIsActive() && lift.isBusy() && timer.seconds() < 2.0) {
    telemetry.addData("Lift", lift.getCurrentPosition());
    telemetry.update();
}
```

Without the timeout, a jammed lift ends your whole autonomous.

## Common mistakes

- The encoder counts **down** when you give positive power. RUN_TO_POSITION then runs away. Fix the wiring or the direction first, with [Motor test](#a/motor-direction).
- The lift was not at the bottom at INIT, so every height is wrong. A touch sensor at the bottom solves it. See [Lifts](#a/lift-basics).

=== motor-modes
title: Run modes and motor velocity
level: Intermediate
sum: Which of the four modes to use, and how to hold an exact speed
tags: run mode, velocity, run_using_encoder, flywheel, pidf, speed
find: difference between run using encoder and run without encoder; how to set motor velocity; how to keep a flywheel at the same speed; what is run_using_encoder; what is f in pidf
related: motor-encoder, launcher, pid-feedforward, gear-ratio
tools: rpm-calc
src: SDK sample ConceptMotorBulkRead and DcMotorEx docs | https://javadoc.io/doc/org.firstinspires.ftc/RobotCore/latest/com/qualcomm/robotcore/hardware/DcMotorEx.html
src: FTC PIDF tuning guide | https://docs.google.com/document/d/1tyWrXDfMidwYyP_5H4mZyVgaEswhOC35gvdmP-V-5hA/edit
---
| Mode | What power means | Use it for |
|---|---|---|
| `RUN_WITHOUT_ENCODER` | Share of battery voltage | Drivetrains with Road Runner or Pedro, intakes, your own PID |
| `RUN_USING_ENCODER` | Share of top speed, held by the hub | Launchers, simple encoder driving |
| `RUN_TO_POSITION` | Highest speed allowed on the way | Lifts and arms |
| `STOP_AND_RESET_ENCODER` | Motor off, count back to 0 | Once, at INIT |

**Battery is low?** In `RUN_WITHOUT_ENCODER` the motor gets slower. In `RUN_USING_ENCODER` the hub adds power to keep the speed, as long as there is some power left to add.

## Hold a speed

```java frag
DcMotorEx flywheel = hardwareMap.get(DcMotorEx.class, "flywheel");
flywheel.setMode(DcMotor.RunMode.RUN_USING_ENCODER);
flywheel.setVelocity(1400);                 // ticks per second
double now = flywheel.getVelocity();
telemetry.addData("Speed", "%.0f of 1400", now);
```

{{tool:rpm-calc}}

## Tune the F number

F does most of the work: it is the power the hub gives before it looks at any error. The FTC tuning guide suggests this start:

1. Run the motor at full power with nothing blocking it. Write down the highest `getVelocity()`.
2. **F = 32767 / that number.**
3. P = 0.1 x F, I = 0.1 x P, D = 0.

```java frag
double maxTicksPerSecond = 2200;            // measured on your robot
double F = 32767.0 / maxTicksPerSecond;
double P = 0.1 * F;
flywheel.setVelocityPIDFCoefficients(P, 0.1 * P, 0, F);
```

Then adjust while you watch the real speed. 32767 is the biggest number the hub uses inside for power.

> Do not ask for more than about 85% of the top speed. The hub needs some power left to fix errors when a ball goes through.

=== gear-ratio
title: Gear ratios, RPM and torque
level: Intermediate
sum: Pick the right motor so your lift does not stall and your wheels are not slow
tags: gear ratio, rpm, torque, motor choice, sprocket, pulley
find: how do gear ratios work; which motor rpm should I use; how to calculate rpm; what is torque; how to make a motor stronger; how fast will my robot go
related: motor-modes, drivetrain-types, lift-basics
tools: gear-calc, rpm-calc
src: REV, advanced gears | https://docs.revrobotics.com/ion-build/motion/gears/advanced-gears
---
**RPM** is how fast something turns. **Torque** is how hard it turns. With gears you trade one for the other. You never get both.

{{tool:gear-calc}}

## The rule

Ratio = **driven teeth / driving teeth**. The driving gear is the one on the motor.

- 20 teeth driving 60 teeth: ratio 3. Speed is divided by 3, torque is times 3.
- 60 driving 20: ratio 0.33. Three times faster, three times weaker.
- Two stages? Multiply them. 3 x 2 = 6.

Sprockets and belts work the same way. Use the same size chain or belt on both, or count the teeth.

## What to choose

| Job | You want | Why |
|---|---|---|
| Drivetrain | middle | Fast enough, but still strong enough to push |
| Lift with weight | strong | It must not fall or stall |
| Arm | very strong | The weight is far from the joint |
| Flywheel launcher | fast | Little force, a lot of speed |
| Intake | fast, light load | Touch it, own it |

A good guide: the surface of the intake should move faster than the robot drives, or you push the ball away.

## Check a lift

1. Torque needed = weight x spool radius. 2 kg on a 2 cm spool is 4 kg·cm.
2. Compare with the motor's **stall torque**. Plan to use less than about a quarter of it.
3. If it is too much, use a smaller spool or a bigger ratio.

## Real life loses some

The calculators show perfect numbers. Gears, bearings and weight take a share. A real robot often reaches around 80 to 85% of the perfect speed. Measure yours.

=== servo-basics
title: Servos: move to an angle and stay there
level: Beginner
sum: Positions, limits, setup by hand, and slow, smooth movement
tags: servo, position, claw, calibration, range
find: how to use a servo; which port does a servo use; how to set servo position; servo moves the wrong way; how to make a servo move slowly; how to find servo positions; servo goes to the wrong position
related: crservo, claw, hub-ports, fix-servo
src: SDK sample ConceptScanServo.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/ConceptScanServo.java
src: REV, programming servos | https://docs.revrobotics.com/duo-control/hello-robot-java/part-1/programming-servos/programming-servo-basics
---
A servo turns to an angle and holds it. You send a number from **0 to 1**. 0 is one end, 1 is the other end.

How far is that in degrees? It depends on the servo. Many turn 270° or 300° over the full range. Look it up, or measure it.

{{tool:servo-sim}}

## Connect it

Use a servo port (0 to 5) on the hub. The black or brown wire is ground. Add it in the configuration as **Servo**.

{{img:servo-plug|A servo in port 0. Match the wires to the symbols printed next to the word SERVO. S is the signal wire.}}

## Find positions before you screw the horn on

```java file=ServoFinder.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;
import com.qualcomm.robotcore.hardware.Servo;
import com.qualcomm.robotcore.util.Range;

/** D-pad moves the servo in small steps. Write down the numbers you like. */
@TeleOp(name = "Servo finder", group = "Test")
public class ServoFinder extends LinearOpMode {
    @Override
    public void runOpMode() {
        Servo s = hardwareMap.get(Servo.class, "claw");
        double pos = 0.5;

        telemetry.addLine("The servo moves to 0.5 on START. Keep fingers away.");
        telemetry.update();
        waitForStart();

        while (opModeIsActive()) {
            if (gamepad1.dpadUpWasPressed()) pos += 0.05;
            if (gamepad1.dpadDownWasPressed()) pos -= 0.05;
            if (gamepad1.dpadRightWasPressed()) pos += 0.01;
            if (gamepad1.dpadLeftWasPressed()) pos -= 0.01;
            pos = Range.clip(pos, 0, 1);
            s.setPosition(pos);

            telemetry.addData("Position", "%.2f", pos);
            telemetry.update();
        }
    }
}
```

1. Take the horn off. Run this and stay at 0.5.
2. Put the horn on in the middle of its travel.
3. Step slowly to each end. Stop **before** it touches something.
4. Write those two numbers in your code.

## Move slowly

A servo always goes as fast as it can. To go slower, send many small steps.

```java pseudo
double step = 0.5 * secondsSinceLastLoop;     // half of the range each second
now += Range.clip(target - now, -step, step);
servo.setPosition(now);
```

## The trap

`servo.getPosition()` gives back the last number you **sent**. It is not where the servo is. If you need the real position, use a servo with a feedback wire or add a [potentiometer](#a/sensors-analog). Otherwise wait a short time.

## Common mistakes

- A claw that closes past the ball. The servo pushes forever, gets hot and burns out. Close to where it just grips.
- `setPosition(90)`. It wants 0 to 1, not degrees. Anything above 1 becomes 1.
- Too many strong servos on one hub. They share 5 A.

=== crservo
title: Continuous rotation servos
level: Beginner
sum: A servo that spins like a small motor
tags: crservo, servo, continuous, intake
find: how to use a continuous rotation servo; how to spin a servo forever; crservo java; servo keeps spinning and does not stop
related: servo-basics, intake, fix-servo
src: CRServo in the SDK docs | https://javadoc.io/doc/org.firstinspires.ftc/RobotCore/latest/com/qualcomm/robotcore/hardware/CRServo.html
---
A continuous rotation servo, or **CR servo**, has no angle. It only has speed and direction. Teams use them for small rollers.

Set it as **Continuous Rotation Servo** in the configuration. Many servos can do both jobs, but the servo itself must be switched with its programmer. The configuration does not change the servo.

```java frag
CRServo roller = hardwareMap.get(CRServo.class, "roller");
roller.setPower(1.0);     // full speed one way
roller.setPower(0);       // stop
roller.setPower(-0.5);    // half speed the other way
```

## Two on one roller

```java frag
CRServo left = hardwareMap.get(CRServo.class, "left roller");
CRServo right = hardwareMap.get(CRServo.class, "right roller");
right.setDirection(DcMotorSimple.Direction.REVERSE);  // they face each other
left.setPower(1);
right.setPower(1);
```

## If it creeps at 0

The middle point of the servo is a little off. Some servos have a small screw or a programmer to fix it. In code you can try a power like 0.03 until it stays still.

> Each CR servo still counts as one of your 8 servos.

=== motor-sync
title: Two motors on one mechanism
level: Intermediate
sum: Make two lift motors move together and not fight each other
tags: synchronise, two motors, lift, dual motor
find: how to synchronise two motors; how to use two motors on one lift; my two lift motors fight each other; lift goes up crooked
related: motor-encoder, lift-basics, pid-basics
---
Two motors can lift twice the weight. But if they disagree, they fight each other, get hot and waste battery.

## Joined by metal: one brain

If one shaft or chain connects both motors, they **must** move together. Read **one** encoder and send the **same power** to both.

```java file=DualLift.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.hardware.DcMotorSimple;
import com.qualcomm.robotcore.hardware.HardwareMap;
import com.qualcomm.robotcore.util.Range;

/** Two motors on one shaft. One encoder decides, both motors get the same power. */
public class DualLift {
    // Start small and tune. These are only starting numbers.
    static final double KP = 0.005;
    static final double HOLD = 0.08;     // power that just holds the lift up

    private final DcMotorEx left, right;
    private int target;

    public DualLift(HardwareMap hw) {
        left = hw.get(DcMotorEx.class, "lift left");
        right = hw.get(DcMotorEx.class, "lift right");
        right.setDirection(DcMotorSimple.Direction.REVERSE);
        left.setMode(DcMotor.RunMode.STOP_AND_RESET_ENCODER);
        for (DcMotorEx m : new DcMotorEx[]{left, right}) {
            m.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER);
            m.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.BRAKE);
        }
    }

    public void setTarget(int ticks) {
        target = ticks;
    }

    /** Call this once in every loop. */
    public void update() {
        double power = (target - left.getCurrentPosition()) * KP + HOLD;
        power = Range.clip(power, -0.5, 1.0);
        left.setPower(power);
        right.setPower(power);
    }

    public int position() {
        return left.getCurrentPosition();
    }
}
```

!> Do not put RUN_TO_POSITION on both motors when metal joins them. Each hub controller tries to fix its own tiny error, and they push against each other.

## Not joined: two brains

If the left and right side are separate, each one needs its own encoder and its own control. A small extra correction keeps them level: the side that is ahead gets a little less power.

## Test it

1. Unplug one motor. Run the other very slowly. Note the direction.
2. Swap. Both must move the lift the **same way**.
3. Plug in both. Watch the current of each. They should be close to each other.
