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
lift.setDirection(DcMotor.Direction.REVERSE);
```

Put this line once, after `hardwareMap.get`. From now on, positive power turns it the other way, and the encoder count flips too. It needs only the import that you already have for the motor: `com.qualcomm.robotcore.hardware.DcMotor`. In other code you may see `DcMotorSimple.Direction.REVERSE`. That is the same thing, but it needs its own import.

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
- Pushing against a hard stop. Power goes in, nothing moves, and the motor gets hot. Watch the [current](#a/motor-current).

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

How to choose, step by step, with real numbers: [which motor for which job](#a/motor-choose). What the numbers mean: [the motor curve](#a/motor-curve).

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

How far is that in degrees? It depends on the servo. Many turn 270° or 300° over the full range. Look it up, or measure it. If yours turns less than its page says, read [servo range](#a/servo-range).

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

`servo.getPosition()` gives back the last number you **sent**. It is not where the servo is. If you need the real position, use a [servo with a feedback wire](#a/servo-feedback) or add a [potentiometer](#a/sensors-analog). Otherwise wait a short time.

## Common mistakes

- A claw that closes past the ball. The servo pushes forever, gets hot and burns out. Close to where it just grips.
- `setPosition(90)`. It wants 0 to 1, not degrees. Anything above 1 becomes 1.
- Too many strong servos on one hub. They share 5 A. See [servo power](#a/servo-power).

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
=== motor-curve
title: Read a motor curve
level: Intermediate
ver: TU15
sum: Free speed, stall torque and the point in between where a motor works best
tags: motor curve, stall, free speed, torque, current, power, load
find: how to read a motor curve; what is stall torque; what is stall current; what is free speed; how fast will the motor turn with a load; how much current does a motor use
related: motor-choose, gear-ratio, motor-current, volts-amps
tools: gear-calc
src: REV, motor basics and key numbers | https://docs.revrobotics.com/duo-build/motion/motors
src: Game Manual 0, motor power | https://gm0.org/en/latest/docs/power-and-electronics/motor-guide/motor-power.html
src: goBILDA 5203 motor, 312 RPM | https://www.gobilda.com/5203-series-yellow-jacket-planetary-gear-motor-19-2-1-ratio-24mm-length-8mm-rex-shaft-312-rpm-3-3-5v-encoder/
---
Every motor page gives a few numbers. They describe the two ends of a line. Your robot lives somewhere in the middle.

## The words

| Word | Means |
|---|---|
| Free speed | Speed with nothing on the shaft. The fastest it can go |
| Stall torque | The turning force when it is held still. The strongest it can be |
| Stall current | The current at that moment. The most it can draw |
| No-load current | The small current it needs to spin itself |

!> Stall torque is not a target. A stalled motor turns all its power into heat. REV says that it will overheat and fail if this goes on.

## The curve

{{fig:mo-curve}}

- More load means **less speed** and **more current**.
- The output power is highest at about **half** of the stall torque.
- Less load than that wastes less battery and makes less heat.

## Work out one point

Example: goBILDA lists its 312 RPM motor with 24.3 kg·cm stall torque, 9.2 A stall current and 0.25 A with no load, all at 12 V. The lift needs 4 kg·cm.

1. **Load share** = 4 / 24.3 = about 0.16.
2. **Speed** = 312 x (1 - 0.16) = about 260 RPM.
3. **Current** = 0.25 + 0.16 x (9.2 - 0.25) = about 1.7 A.

This draws straight lines. Real curves bend a little, and friction adds load, so use it as a first guess and then measure.

## What share is good?

| Load share | What it is like |
|---|---|
| Up to about a quarter | Cool, quick, room for a low battery. Plan for this |
| About half | Most power, but a lot of heat. Fine for a moment |
| Close to all | It hardly turns. Change the gears |

## Four motors, one battery

The robot has one 20 A main fuse (R601). Four drive motors that stall together ask for far more than that. The voltage falls first, and then everything gets slow. See [volts and amps](#a/volts-amps).

## Test it

1. Run your mechanism with [`MotorTest.java`](#code/MotorTest.java) and read the current.
2. Compare it with your sum.
3. Much higher? Something rubs. Find it before you buy a stronger motor.

## Common mistakes

- Comparing two motors only by RPM. Look at the torque too.
- Mixing units. 1 N·m is about 10.2 kg·cm.
- Using numbers from a shop that is not the maker.

=== motor-choose
title: Which motor for which job
level: Beginner
ver: TU15
sum: The motors are nearly the same. You are really choosing the gearbox
tags: motor choice, gearbox, planetary, spur, legal motors, rpm, core hex
find: which motor should I use; best motor for a lift; best motor for an intake; which motors are legal in ftc; difference between planetary and spur gearbox; 312 or 435 rpm
related: motor-curve, gear-ratio, drivetrain-types, motor-care
tools: gear-calc, rpm-calc
src: BIOBUZZ Competition Manual TU15, R501 and R503 | https://ftc-resources.firstinspires.org/ftc/game/manual
src: Game Manual 0, choosing a motor | https://gm0.org/en/latest/docs/power-and-electronics/motor-guide/choosing-motor.html
src: goBILDA Yellow Jacket motors | https://www.gobilda.com/yellow-jacket-planetary-gear-motors
src: REV Core Hex Motor | https://docs.revrobotics.com/duo-build/motion/motors/core-hex-motor
---
Most legal motors have nearly the same bare motor inside. It spins at about 6000 RPM and is weak. The **gearbox** on the front makes it slower and stronger. So you are really choosing a gearbox.

## Is it legal?

Only the motors in Table 12-1 of the manual (R501). In TU15 that includes these:

- goBILDA Yellow Jacket 5201 to 5204 and the 5000 series
- REV HD Hex and Core Hex
- AndyMark NeveRest and NeveRest Hex
- Studica Maverick, SWYFT Spike, WATTOS Stingray, NFR Yuksel
- TETRIX MAX, TorqueNADO and the Modern Robotics / MATRIX motor

You may use **8 motors** in all, and also 8 servos (R503). Motors that you swap in between matches count too. You may use another gearbox, but do not open the motor (R504).

> Check the table again before you buy. FIRST can add motors in a Team Update.

## One maker, four gearboxes

These are goBILDA's own numbers for its 5203 series at 12 V:

| Free speed | Gearbox | Stall torque | Often used for |
|---|---|---|---|
| 6000 RPM | none | 1.47 kg·cm | Launcher wheel, or with your own gears |
| 435 RPM | 13.7:1 | 18.7 kg·cm | Fast drivetrain, intake |
| 312 RPM | 19.2:1 | 24.3 kg·cm | Drivetrain, light lift |
| 117 RPM | 50.9:1 | 68.4 kg·cm | Heavy lift, arm with more gears |

The last column is general advice, not a rule.

## Four steps

```flow
Job: how heavy, how fast -> Torque: weight x radius -> Quarter: load is at most 1/4 of stall -> Speed: fast enough?
```

**Example.** A lift must raise 2 kg. The string winds on a spool with a radius of 2 cm.

1. Torque = 2 x 2 = **4 kg·cm**.
2. Times four, so that the load is a quarter: **16 kg·cm** or more.
3. 435 RPM has 18.7. That is enough.
4. With this load it turns at about 340 RPM. One turn pulls 12.6 cm of string, so about 70 cm each second. Fast enough. Slow it down in code if you need to.

Friction is not in this sum. If your slides are stiff, take the next stronger gearbox.

## Planetary or spur?

| | Planetary | Spur |
|---|---|---|
| Inside | Several gears share the load | One tooth pair carries it all |
| Hits and crashes | Takes them well | Teeth can break |
| Use | Drivetrain, arm, lift | Light jobs only |

Game Manual 0 advises against spur gearboxes on drivetrains and arms.

## The odd one: Core Hex

REV's Core Hex is short, with the shaft at a right angle. It lists 125 RPM, 3.2 N·m and only 4.4 A at stall. It is slow. It fits where other motors are too long.

## Test it

Before you fix the design, clamp the motor to a board with the real spool and the real weight. Run it at full power and look at the current.

## Common mistakes

- "The strongest one, to be safe." Then the lift is too slow to use.
- Two different gearboxes on one drivetrain. The robot pulls to one side.
- No plan for all 8 motors. Write the list down before you buy.

=== motor-current
title: Feel a jam or a hard stop with current
level: Advanced
ver: TU15, SDK 12.0
sum: Use the current of a motor as a sensor, and home a mechanism without a switch
tags: current, stall detection, homing, jam, hard stop, amps, overcurrent
find: how to detect a motor stall; how to detect a jam with current; how to home a lift without a limit switch; sensorless homing; getCurrent java; isOverCurrent
related: intake, lift-basics, motor-curve, motor-care
src: DcMotorEx in the SDK docs | https://javadoc.io/doc/org.firstinspires.ftc/RobotCore/latest/com/qualcomm/robotcore/hardware/DcMotorEx.html
src: Game Manual 0, bulk reads | https://gm0.org/en/latest/docs/software/tutorials/bulk-reads.html
---
A motor that pushes against something draws more current. The hub can measure it. So the motor itself becomes a sensor.

{{fig:mo-current}}

## Two ways to read it

| Method | Gives you | Cost |
|---|---|---|
| `getCurrent(CurrentUnit.AMPS)` | The number | One extra message to the hub for each call |
| `isOverCurrent()` | True or false, above your limit | Comes with the normal bulk read |

If you only need yes or no, use the second way. It keeps your loop quick.

```java frag
DcMotorEx intake = hardwareMap.get(DcMotorEx.class, "intake");
intake.setCurrentAlert(5.0, CurrentUnit.AMPS);   // your own limit, measured
boolean tooHigh = intake.isOverCurrent();
```

## One high number is not a jam

A motor draws a lot for a moment every time it starts. Ask three questions:

1. Is the current high?
2. Is it **still** high after about 0.2 seconds?
3. Is the encoder standing still?

Three times yes means that it is stuck.

## Clear a jam

The class [`Intake.java`](#code/Intake.java) does this. It sees the high current, waits, turns back for a moment and tries again. The guide is [intakes](#a/intake).

## Find zero without a switch

Drive slowly down to a hard stop. When the motor is stuck, you are at zero.

!> Low power only, and the stop must be strong. Keep hands away. A [limit switch](#a/sensor-homing) is safer and more exact, so use this only when there is no room for one.

```java file=HardStopHoming.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.util.ElapsedTime;

import org.firstinspires.ftc.robotcore.external.navigation.CurrentUnit;

/** Finds zero by driving slowly against a hard stop. Call update() in every loop. */
public class HardStopHoming {
    // Example numbers. Measure your own with MotorTest.
    static final double POWER = -0.25;       // toward the stop, slow
    static final double STUCK_AMPS = 1.5;    // between "moving" and "pushing" at this power
    static final double STILL = 20;          // ticks per second
    static final double HOLD_SECONDS = 0.20; // longer than the peak at the start
    static final double TIMEOUT = 2.5;

    public enum Result { MOVING, HOME, FAILED }

    private final DcMotorEx motor;
    private final ElapsedTime total = new ElapsedTime();
    private final ElapsedTime stuck = new ElapsedTime();
    private Result result = Result.FAILED;

    public HardStopHoming(DcMotorEx motor) {
        this.motor = motor;
        motor.setCurrentAlert(STUCK_AMPS, CurrentUnit.AMPS);
    }

    /** Call once, after START. */
    public void start() {
        motor.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER);
        motor.setPower(POWER);
        total.reset();
        stuck.reset();
        result = Result.MOVING;
    }

    public Result update() {
        if (result != Result.MOVING) return result;

        boolean pushing = motor.isOverCurrent() && Math.abs(motor.getVelocity()) < STILL;
        if (!pushing) stuck.reset();         // the timer only runs while it pushes

        if (stuck.seconds() > HOLD_SECONDS) {
            motor.setPower(0);
            motor.setMode(DcMotor.RunMode.STOP_AND_RESET_ENCODER);  // set the next mode yourself
            result = Result.HOME;
        } else if (total.seconds() > TIMEOUT) {
            motor.setPower(0);               // never reached the stop: do not trust the zero
            result = Result.FAILED;
        }
        return result;
    }
}
```

## Find your limit

1. Run toward the stop at your homing power. Write down the current while it **moves**.
2. Let it touch the stop for one second. Write down the current while it **pushes**.
3. Put the limit in the middle.

At a quarter of the power, the stall current is also only about a quarter. So do not copy the stall current from the shop page.

## Test it

- [ ] It finds zero ten times. The height must be the same each time
- [ ] It fails safely: hold the lift halfway with a block of wood, not with a hand. What does your code do?
- [ ] Low battery and full battery

## Common mistakes

- No timeout. A broken string means that it turns forever.
- The limit was measured at a different power.
- Starting on the stop already. It must still work.

=== motor-care
title: Keep motors and gearboxes alive
level: Beginner
ver: TU15
sum: Why motors get hot, what breaks gearboxes, and a five minute check
tags: motor, overheating, hot, gearbox, maintenance, grease, backlash
find: why does my motor get hot; how hot can an ftc motor get; how to look after a gearbox; gearbox makes noise; should I grease the gearbox; motor smells burnt
related: motor-check, motor-curve, fix-motor, bearings-shafts
src: REV, motor basics | https://docs.revrobotics.com/duo-build/motion/motors
src: REV UltraPlanetary, greasing guide | https://docs.revrobotics.com/rev-crossover-products/ultraplanetary/assembly-instructions
src: Game Manual 0, gearbox internals | https://gm0.org/en/latest/docs/power-and-electronics/motor-guide/gearbox-anatomy.html
---
Motors rarely die by accident. Heat and hits kill them, and you can prevent both.

## Heat

A motor with too much load turns power into heat faster than it can lose it. REV warns that it then wears out early or fails suddenly.

| Cause | What to do |
|---|---|
| Pushing against a hard stop | Limits in code, or [detect it](#a/motor-current) |
| Holding a heavy lift with power | More gear ratio, a spring or a counterweight |
| Too much load | [Choose again](#a/motor-choose) |
| Something rubs | Turn it by hand with the power off |
| No break between matches | Let it cool. A small fan helps |

!> Power off before you touch a motor. First hold your hand near it, not on it. If you feel strong heat, wait.

**A burnt smell?** Stop. Let it cool, then [test it](#a/motor-check). The coating inside may be damaged, and it can fail later in a match.

## Hits

A sudden hit goes through the gears. REV names three things that shorten the life of a gearbox:

- **Sudden load.** Use a hard stop made of metal, not the motor, to catch the end of a move.
- **Fast changes of direction.** Slow the power down over a few loops.
- **A shaft without support.** The shaft of a motor is not made to carry a load from the side. Put a [bearing](#a/bearings-shafts) on the far side.

## Grease

Most gearboxes arrive ready to use. REV says that its UltraPlanetary cartridges are greased and closed. If one needs more, REV recommends a molybdenum grease. Read the page of **your** maker before you open anything.

Never spray oil into a motor. It carries dirt inside.

> Looking after a motor as its maker says is allowed. Changing the motor inside is not (R504).

## The five minute check

Do this after each event, with the battery **out**:

- [ ] Screws of the motor mount are tight
- [ ] Set screws and clamps on the shaft are tight
- [ ] The shaft turns smoothly by hand, with no click
- [ ] The shaft does not move from side to side
- [ ] The play between the two motors of a pair feels the same
- [ ] No cut in the cable, and the plug holds

## Test it

Drive for two minutes. Then switch off and compare the drive motors. One is much hotter? Its wheel drags or its gears are too tight.

## Common mistakes

- Screws that are too long for the front of the motor. They press on the gears. Use the length on the maker's page.
- Mixing old and new motors on one drivetrain.
- Hitting a gear onto the shaft with a hammer.

=== motor-check
title: Test a used motor
level: Beginner
ver: SDK 12.0
sum: Ten minutes to sort a box of old motors into good, practice and bin
tags: motor test, used motor, old motor, rpm, no load, encoder check
find: how to test a used motor; is this motor still good; how to check a motor; motor is weaker than the others; how to measure motor rpm
related: motor-care, motor-encoder, multimeter, fix-motor
src: goBILDA 5203 motor, 435 RPM | https://www.gobilda.com/5203-series-yellow-jacket-planetary-gear-motor-13-7-1-ratio-24mm-length-8mm-rex-shaft-435-rpm-3-3-5v-encoder/
src: DcMotorEx in the SDK docs | https://javadoc.io/doc/org.firstinspires.ftc/RobotCore/latest/com/qualcomm/robotcore/hardware/DcMotorEx.html
---
Every team has a box of old motors. Test them once and write the answer on them. Then nobody puts a bad one on the robot the night before an event.

## What you need

- A hub, a charged battery and the motor cables
- A clamp or a mount, so that the motor cannot roll away
- Tape and a marker
- One motor of the same type that you know is good

## 1. By hand, no power

- [ ] The shaft turns with an even feeling. No click, no hard spot
- [ ] It does not move from side to side
- [ ] No burnt smell
- [ ] The cable and the plugs look whole

## 2. With power, no load

!> Nothing on the shaft: no wheel, no gear. Clamp the motor. Keep hair, sleeves and fingers away.

```java file=MotorCheck.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;
import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.hardware.VoltageSensor;
import com.qualcomm.robotcore.util.ElapsedTime;

import org.firstinspires.ftc.robotcore.external.navigation.CurrentUnit;

/** Runs a clamped motor with NO load both ways and shows speed and current. */
@TeleOp(name = "Motor check", group = "Test")
public class MotorCheck extends LinearOpMode {
    static final String NAME = "test motor";
    static final double TICKS_PER_TURN = 384.5;   // from the page of YOUR motor

    @Override
    public void runOpMode() {
        DcMotorEx m = hardwareMap.get(DcMotorEx.class, NAME);
        VoltageSensor battery = hardwareMap.voltageSensor.iterator().next();
        m.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER);

        telemetry.setAutoClear(false);            // keep both results on the screen
        telemetry.addLine("Clamp the motor. Nothing on the shaft. Hands away.");
        telemetry.update();
        waitForStart();

        for (int way : new int[]{1, -1}) {
            m.setPower(way);
            sleepWhileActive(1.5);                // let the speed settle

            double rpm = 0, amps = 0, volts = 0;
            int n = 0;
            ElapsedTime t = new ElapsedTime();
            while (opModeIsActive() && t.seconds() < 1.0) {
                rpm += m.getVelocity() / TICKS_PER_TURN * 60;
                amps += m.getCurrent(CurrentUnit.AMPS);
                volts += battery.getVoltage();
                n++;
            }
            m.setPower(0);
            if (n > 0) {
                telemetry.addData(way > 0 ? "Forward" : "Backward",
                        "%.0f RPM, %.2f A, at %.1f V", rpm / n, amps / n, volts / n);
                telemetry.update();
            }
            sleepWhileActive(1.0);
        }
        while (opModeIsActive()) idle();          // keep the numbers on the screen
    }

    private void sleepWhileActive(double seconds) {
        ElapsedTime t = new ElapsedTime();
        while (opModeIsActive() && t.seconds() < seconds) idle();
    }
}
```

## 3. Read the result

| You see | It means |
|---|---|
| Speed close to the page, same both ways | Good |
| Speed is 0, but the shaft turns | Encoder or its cable. Still useful as a motor |
| Clearly slower than the good motor | Worn or damaged. Practice only |
| More current than the good motor | Friction in the gearbox |
| It starts only after a push | Bin |

The page gives the speed at 12 V. A full battery is higher, so the motor is a bit faster. That is why the good motor matters: test both with the same battery.

## 4. Write it on the motor

A small label: date, RPM, amps and good, practice or bin. A label is allowed if the maker's own markings stay readable (R504).

## Common mistakes

- Testing with a wheel on. The number then says nothing.
- The wrong ticks for one turn. Every result is wrong in the same way.
- Testing one motor with a full battery and the next with an empty one.

=== servo-choose
title: Pick a servo: speed against strength
level: Beginner
ver: TU15
sum: Read a servo page, check the rule, and match the servo to the job
tags: servo choice, torque, speed, spline, steel gears, legal servo, axon, gobilda, rev
find: which servo should I buy; best servo for a claw; what does 0.09 sec/60 mean; is this servo legal; servo torque kg cm; what is a spline
related: servo-basics, servo-power, servo-linkage, claw
src: BIOBUZZ Competition Manual TU15, R502 and R503 | https://ftc-resources.firstinspires.org/ftc/game/manual
src: Game Manual 0, choosing a servo | https://gm0.org/en/latest/docs/power-and-electronics/servo-guide/choosing-servo.html
src: goBILDA 25-2 Torque servo | https://www.gobilda.com/2000-series-dual-mode-servo-25-2-torque/
src: goBILDA 25-3 Speed servo | https://www.gobilda.com/2000-series-dual-mode-servo-25-3-speed/
src: goBILDA 25-4 Super Speed servo | https://www.gobilda.com/2000-series-dual-mode-servo-25-4-super-speed/
src: REV Smart Robot Servo V2 specifications | https://docs.revrobotics.com/rev-crossover-products/servo/smart-robot-servo-v2/srs-v2-specifications
src: Axon MINI MK2 | https://docs.axon-robotics.com/servos/mini
src: Axon MAX MK2 | https://docs.axon-robotics.com/servos/max
---
A servo is a small motor with gears and its own controller. As with motors, you trade speed for strength.

## Read the page

| On the page | Means |
|---|---|
| 0.09 sec/60° | It needs 0.09 s to turn 60°. **Smaller is faster** |
| 9.3 kg·cm | At 1 cm from the middle it can hold 9.3 kg. At 10 cm only 0.93 kg |
| Stall current | What it draws when it pushes and cannot move |
| 300° | How far it can turn |
| 25T | Teeth on the shaft. The horn must have the same |

## Is it legal?

R502 has two limits at 6 V: at most **8 W** of output and at most **4 A** stall current. You may have 8 servos (R503).

`watts = 0.25 x stall torque (N·m) x free speed (rad/s)`

Quick way: `watts = 0.0257 x kg·cm / (seconds for 60°)`.

Example: 21.6 kg·cm and 0.20 s gives about 2.8 W. Legal. Bring the maker's page to inspection if your servo is not on FIRST's list.

## Makers' numbers at 6 V

| Servo | Speed for 60° | Stall torque | Stall current |
|---|---|---|---|
| goBILDA 25-2 Torque | 0.20 s | 21.6 kg·cm | 2.5 A |
| goBILDA 25-3 Speed | 0.09 s | 9.3 kg·cm | 2.5 A |
| goBILDA 25-4 Super Speed | 0.043 s | 4.7 kg·cm | 2.5 A |
| REV SRS V2 Balanced | 0.14 s | 13.5 kg·cm | 2.1 A |
| REV SRS V2 UltraSpeed | 0.043 s | 5.6 kg·cm | 2.9 A |
| Axon MINI MK2 | 0.09 s | 25 kg·cm | 3.8 A |
| Axon MAX MK2 | 0.115 s | 34 kg·cm | 4.0 A |

The hub gives only **5 V**, so a servo plugged into it is weaker and slower than this table. See [servo power](#a/servo-power).

## Match the job

| Job | You want |
|---|---|
| Claw, gate, feeder | Fast, light load |
| Wrist near the end of an arm | Light in weight |
| Arm or bucket that carries | Strong, with a support |
| Pulls a linkage | Strong. The force changes on the way |
| Roller | [Continuous](#a/crservo), fast |

**Example.** A wrist holds 0.2 kg at 8 cm. That is 1.6 kg·cm. Plan for four times that: 6.4 kg·cm. The Speed servo is enough.

## Gears

Steel lasts longest in a crash. Brass is weaker. Plastic is only for light jobs that never touch the field.

## Compare before you buy

- Torque and speed **at the same voltage**
- Stall current, and what will power it
- Spline: 25T is the most common one in FTC
- Can it change between angle and continuous? Do you need a programmer?
- Can you buy new gears?

Game Manual 0 warns that unknown brands on big marketplaces often promise more than they give.

## Common mistakes

- Looking only at the torque. A strong, slow claw loses seconds.
- Comparing one servo at 7.4 V with another at 6 V.
- Different splines in one team. Horns do not fit when it matters.

=== servo-range
title: Set the range and direction of a servo
level: Intermediate
ver: SDK 12.0
sum: Get the full angle, turn it around, and make limits that code cannot pass
tags: servo range, scaleRange, pwm, direction, reverse, limits, programmer, full range servo
find: servo does not turn far enough; how to reverse a servo; scaleRange java; full range servo; how to limit a servo; how to program a servo; servo pwm range 500 2500
related: servo-basics, servo-choose, robot-config, fix-servo
src: Servo in the SDK docs | https://javadoc.io/doc/org.firstinspires.ftc/RobotCore/latest/com/qualcomm/robotcore/hardware/Servo.html
src: Game Manual 0, servo usage tips | https://gm0.org/en/latest/docs/power-and-electronics/servo-guide/usage-tips.html
src: REV SRS Programmer | https://docs.revrobotics.com/rev-crossover-products/servo/srs-programmer
src: Axon Programmer MK2 | https://docs.axon-robotics.com/servos/programmer
---
"My servo should turn 300°, but it only turns 270°." The servo is fine. The hub does not send the whole range.

## Why it happens

The hub sends a short pulse to the servo. The **length** of the pulse is the position.

{{fig:sv-range}}

| In the configuration | Pulse | A 300° servo turns |
|---|---|---|
| **Servo** | 600 to 2400 µs | About 270° |
| **Full Range Servo** | 500 to 2500 µs | 300° |

This is for servos that use 500 to 2500 µs for their whole angle. Many FTC servos do. Look at the page of yours.

!> When you change the type, every position in your code means a new angle. Take the horn off and find your positions again.

## Reverse it

```java frag
Servo right = hardwareMap.get(Servo.class, "claw right");
right.setDirection(Servo.Direction.REVERSE);   // now 0 and 1 change places
```

## Limits that code cannot pass

`scaleRange` makes a smaller range out of the big one. After this, 0 and 1 are **your** two ends.

```java frag
Servo claw = hardwareMap.get(Servo.class, "claw");
claw.scaleRange(0.35, 0.62);    // open and closed, found with ServoFinder
claw.setPosition(0);            // goes to 0.35
claw.setPosition(1);            // goes to 0.62
claw.setPosition(0.5);          // goes to the middle
```

- The first number must be the smaller one, or the program stops with an error.
- With REVERSE, position 0 goes to the **bigger** number.
- `scaleRange(0, 1)` gives the whole range back.

Now nobody can push the claw into the frame with a wrong number in another file.

## Degrees

```java frag
Servo wrist = hardwareMap.get(Servo.class, "wrist");
final double FULL_DEGREES = 300;               // measure: from position 0 to position 1
double degrees = 90;
wrist.setPosition(degrees / FULL_DEGREES);
```

## Limits inside the servo

Some servos can also store limits, power and mode. You need the programmer of the same maker:

| Servo | Programmer | Can change |
|---|---|---|
| REV Smart Robot Servo | REV SRS Programmer | Left and right limit, continuous mode |
| goBILDA dual mode | goBILDA's programmer | Angle or continuous mode |
| Axon MK2 | Programmer MK2 and its software | Limits, power, direction, mode and more |
| Axon MAX+, MINI+ | The older Axon programmer, **not** MK2 | Limits, power, direction, mode |

Setting limits this way is allowed (R504). Write on the servo what you changed. A spare from the box will not have it.

## Test it

1. Horn off. Send 0, then 1. Measure the angle.
2. Horn on. Send 0, then 1 again, slowly. Nothing may touch.

## Common mistakes

- Reversed in the code **and** in the servo.
- A new spare that still has the factory settings.
- Changing `scaleRange` in the middle of a match.

=== servo-power
title: How many servos can one hub drive?
level: Intermediate
ver: TU15
sum: Add up the current, spread the servos, and know when you need a power module
tags: servo power, servo hub, power injector, stall current, 5 amps, brownout
find: how many servos can a control hub run; servos stop working when many move; do I need a servo power module; servo hub or power injector; servo weak on control hub; robot restarts when servos move
related: servo-choose, volts-amps, hub-ports, fix-servo
src: REV, servos with the Control Hub and Expansion Hub | https://docs.revrobotics.com/duo-build/motion/servos
src: REV Control Hub specifications | https://docs.revrobotics.com/duo-control/control-system-overview/control-hub-basics
src: REV Servo Hub | https://docs.revrobotics.com/rev-crossover-products/servo/servo-hub
src: REV Servo Power Module | https://docs.revrobotics.com/rev-crossover-products/servo/spm
src: goBILDA 6V Servo Power Injector | https://www.gobilda.com/6v-servo-power-injector-6-channel-8-15v-input/
src: Axon servo quickstart | https://docs.axon-robotics.com/servos/quickstart
src: BIOBUZZ Competition Manual TU15, R505 | https://ftc-resources.firstinspires.org/ftc/game/manual
---
Six ports do not mean six strong servos. All the ports share one small power supply.

## What the hub gives

| | REV's limit |
|---|---|
| Voltage | 5 V |
| Two ports together (0 and 1, 2 and 3, 4 and 5) | 2 A |
| All servo ports **and** the +5V ports | 5 A |

A servo draws its **stall current** when it pushes and cannot move. For many servos that is 2 to 4 A. Two of them can be too much for the whole hub.

REV's own careful advice: if you do not know what can happen in a match, use only **2 servos on each hub**.

## Do the sum

{{fig:sv-power}}

1. List your servos and the stall current of each one.
2. Mark the ones that can really stall: claws, arms, linkages.
3. Add the servos that can stall **at the same time**.
4. More than 5 A on one hub, or more than 2 A on one pair? Change something.

## Fix it for free

- Spread the servos over **both** hubs, and over different pairs of ports.
- Do not move all of them at the same moment.
- Stop before the hard stop. A servo that only holds needs much less.
- Lower the power limit in the servo if its programmer can do that. Axon asks you to do this for its servos on a hub.

## Or give them more

These boxes take 12 V from the battery side and give the servos their own supply:

| | goBILDA 6V Servo Power Injector | REV Servo Hub | REV Servo Power Module |
|---|---|---|---|
| Servo voltage | 6 V | 6 V | 6 V |
| All ports together | 24 A | 15 A | 15 A |
| Signal comes from | The hub's servo ports | RS485 cable, like an Expansion Hub | The hub's servo ports |

- The voltage for the Servo Hub is from the manual (R502).
- REV says that the pins of one port are made for about **3 A**. Push every plug fully in.
- All three are legal, with at most 2 servos on a port (R505). They must get their power through the main switch (R603).

> 6 V also makes a servo faster and stronger than 5 V. Check that yours allows it.

## Test it

1. Wheels off the ground. Hands away from claws and arms.
2. Move all servos at once, with a real load, 20 times.
3. Watch the lights of the hub and the servos. Nothing may restart, shake or go slack.

## Common mistakes

- A splitter cable to connect more servos. The current does not get bigger.
- Power for a servo from a separate battery. That is not legal (R602).
- Thin wire to the power box. 12 V power needs at least 18 AWG for up to 20 A. See [wire sizes](#a/crimping/wire-size).

=== servo-linkage
title: Servo savers, linkages and two servos together
level: Intermediate
ver: TU15, SDK 12.0
sum: Protect the gears, push with a link, and make two servos agree
tags: servo saver, linkage, servo block, two servos, dual servo, shock, support
find: how to stop servos breaking; what is a servo saver; how to use two servos on one arm; two servos fight each other; how to connect a servo to an arm; servo gears stripped
related: linkages, servo-range, servo-power, claw
src: Game Manual 0, servo usage tips | https://gm0.org/en/latest/docs/power-and-electronics/servo-guide/usage-tips.html
src: Game Manual 0, linkages | https://gm0.org/en/latest/docs/common-mechanisms/linkages.html
src: goBILDA ServoBlocks | https://www.gobilda.com/servoblocks
---
Servos do not like two things: a force from the side, and a sudden hit. If the arm is screwed right onto the horn, the servo gets both.

## Three ways to protect it

{{fig:sv-link}}

| Way | What it does |
|---|---|
| **Support** | A bearing carries the weight. The servo only turns. Kits sell this as a servo block |
| **Link** | The arm has its own pivot. The servo pushes it with a short bar |
| **Servo saver** | A spring or something soft between servo and arm. In a crash it gives way, and the teeth do not |

You can make a simple saver yourself: a rubber band that pulls the arm against a stop on the horn, or a flexible printed part.

!> Never turn a servo by force when it has power. It can break the teeth inside.

## A link changes the force

Push the link when it is at a right angle to the horn, and you get the normal force. When horn and link are **in one line**, two things happen:

- The servo can push very hard, but the part hardly moves.
- A hit on the arm does not turn the servo. This is good for holding something shut.

So plan the end of the move close to that line. Do not go past it, or it may lock.

**Force at the link** = torque / length of the horn. A servo with 9 kg·cm on a 3 cm horn pushes with 3 kg at most. Plan for a quarter of that.

## Two servos on one part

Two servos can be twice as strong. They must want exactly the same angle, or they fight, get hot and drain the hub.

1. Use the **same model** with the same settings.
2. They face each other, so one of them turns the other way. Reverse it in code.
3. Horns off. Run the code. Send both to the middle.
4. Put both horns on so that they line up. The teeth of the spline rarely fit exactly.
5. Fix the small rest in code with `OFFSET`.

```java file=TwinServos.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.hardware.HardwareMap;
import com.qualcomm.robotcore.hardware.Servo;
import com.qualcomm.robotcore.util.Range;

/** Two servos that face each other and move one arm. */
public class TwinServos {
    // Example numbers. Find your own with the arm taken off.
    static final double LOW = 0.20, HIGH = 0.75;   // the ends that are safe for the arm
    static final double OFFSET = 0.012;            // small correction for the right side

    private final Servo left, right;

    public TwinServos(HardwareMap hw) {
        left = hw.get(Servo.class, "arm left");
        right = hw.get(Servo.class, "arm right");
        right.setDirection(Servo.Direction.REVERSE);
    }

    /** 0 is one end of the arm, 1 is the other end. */
    public void setArm(double part) {
        double p = Range.scale(Range.clip(part, 0, 1), 0, 1, LOW, HIGH);
        left.setPosition(p);
        right.setPosition(Range.clip(p + OFFSET, 0, 1));
    }
}
```

## Test it

- [ ] Horns off: both servos turn the **same way** when you look at the arm from one side
- [ ] Arm on, one servo unplugged: the other one moves it easily
- [ ] Both plugged in: no humming when the arm stands still
- [ ] After two minutes both servos have the same warmth

Humming at rest means that they fight. Change `OFFSET` in steps of 0.005.

## Common mistakes

- One splitter cable for both. Then you cannot reverse or correct one side.
- Both on the same pair of ports. A pair shares 2 A. See [servo power](#a/servo-power).
- Screws that go too deep into the spline. REV allows 6 mm in its Smart Robot Servo V2.

=== servo-feedback
title: Servos that tell you where they are
level: Advanced
ver: TU15, SDK 12.0
sum: Use the fourth wire of a servo like the Axon to know that it arrived
tags: axon, servo feedback, absolute encoder, analog, fourth wire, position
find: axon servo encoder java; how to read servo position; servo with position feedback; what is the fourth wire on a servo; how to know when a servo is finished moving
related: sensors-analog, servo-basics, servo-choose, multimeter
src: Axon, analog output | https://docs.axon-robotics.com/servos/analog-output
src: REV analog sensors | https://docs.revrobotics.com/duo-control/sensors/analog
src: AnalogInput in the SDK docs | https://javadoc.io/doc/org.firstinspires.ftc/RobotCore/latest/com/qualcomm/robotcore/hardware/AnalogInput.html
src: BIOBUZZ Competition Manual TU15, R502 | https://ftc-resources.firstinspires.org/ftc/game/manual
---
A normal servo never answers. `getPosition()` only repeats what you sent. Some servos, such as the Axon MAX and MINI, have one more wire. It gives a voltage that shows the **real** angle.

What can you do with it?

- Go on as soon as the claw is really closed, not after a guess of 0.4 s.
- See that something is stuck.
- Know the angle at power on, before anything moves.

Servos with such a wire are allowed (R502).

## Connect it

1. The normal 3-wire plug goes to a **servo** port.
2. The extra wire goes to the signal pin of an **analog** port. The ground is already shared through the hub.
3. In the configuration add the servo, and an **Analog Input** on the right channel.

!> An analog plug has a power pin next to the signal pins. A wrong pin can damage the hub. Check the pins on REV's page and with a [multimeter](#a/multimeter), with a mentor.

Axon's page about this wire is still short, so do not trust a formula from the internet. Measure two points and let the code draw the line.

## The code

```java file=FeedbackServo.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.hardware.AnalogInput;
import com.qualcomm.robotcore.hardware.HardwareMap;
import com.qualcomm.robotcore.hardware.Servo;
import com.qualcomm.robotcore.util.ElapsedTime;
import com.qualcomm.robotcore.util.Range;

/** A servo that knows its real position from an analog wire. */
public class FeedbackServo {
    // Example numbers. Send 0.2, wait, write down the volts. Then do the same with 0.8.
    static final double POS_A = 0.2, VOLTS_A = 0.71;
    static final double POS_B = 0.8, VOLTS_B = 2.58;
    static final double CLOSE_ENOUGH = 0.03;
    static final double TIMEOUT = 0.8;             // longer than the slowest normal move

    private final Servo servo;
    private final AnalogInput wire;
    private final ElapsedTime moving = new ElapsedTime();
    private double target;

    public FeedbackServo(HardwareMap hw, String servoName, String analogName) {
        servo = hw.get(Servo.class, servoName);
        wire = hw.get(AnalogInput.class, analogName);
        target = real();                           // the place where it is now
    }

    public void goTo(double position) {
        double next = Range.clip(position, 0, 1);
        if (next != target) moving.reset();
        target = next;
        servo.setPosition(target);
    }

    /** The real position, in the same 0 to 1 numbers as setPosition. */
    public double real() {
        return Range.scale(wire.getVoltage(), VOLTS_A, VOLTS_B, POS_A, POS_B);
    }

    public boolean hasArrived() {
        return Math.abs(real() - target) < CLOSE_ENOUGH;
    }

    /** True when it had enough time and is still not there. */
    public boolean isStuck() {
        return !hasArrived() && moving.seconds() > TIMEOUT;
    }
}
```

## Use it

```java pseudo
claw.goTo(CLOSED);
if (claw.hasArrived()) lift.goTo(HIGH);            // the claw is empty or fully closed
else if (claw.isStuck()) lift.goTo(HIGH);          // a piece stops the fingers: we hold something
```

For a claw, "stuck" can be good news. The fingers stop early because a piece is between them.

## Test it

1. Send 0.2, 0.5 and 0.8. Compare `real()` with the number that you sent.
2. The middle is wrong by more than 0.03? Check the wire and measure again.
3. Block the claw with something soft. `isStuck()` must become true.

## Common mistakes

- Using the voltage at the very end of the turn. There it can jump from high to low.
- A servo in **continuous** mode with this class. It has no positions.
- Forgetting to measure again after you change the horn, the range or the servo.
