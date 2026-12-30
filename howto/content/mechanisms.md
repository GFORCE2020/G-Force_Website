=== intake
title: Intakes: touch it, own it
level: Intermediate
ver: TU15, SDK 12.0
sum: Pull balls in fast, know how many you have, and clear a jam
tags: intake, roller, compression, jam, pollen, collect
find: how to build an intake; what is compression; how much compression should an intake have; my intake jams; how to make an intake faster
related: launcher, sensors-digital, pollen-robot, motor-direction, fix-motor
src: BIOBUZZ Competition Manual, G407 and R105 | https://ftc-docs.firstinspires.org/en/latest/manuals/game_manuals/game_manuals.html
---
An **intake** picks up game pieces. A good one needs no aiming: if it touches the ball, the ball goes in.

{{img:tpu|An intake with printed flexible rollers, driven by chain. From another season, but the idea is the same.}}

{{gallery:intake-wheels,intake-8680,intake-9971,intake-bands,intake-flap,intake-own}}

## Parts

| Part | Job |
|---|---|
| Rollers or wheels | Grab the ball. Soft rubber, silicone or flexible print |
| Ramp or floor | The ball is squeezed between it and the roller |
| Funnel | Guides balls to the middle |
| Motor | Fast, because the load is small |

## Compression

**Compression** is how much you squeeze the ball. The gap must be a little **smaller** than the ball.

`compression = ball size - gap`

- Too little: the roller slips and the ball just spins.
- Too much: the motor slows down, or the ball gets stuck.

There is no magic number. It depends on how soft your roller is. Make the gap adjustable: use slots, not holes. BIOBUZZ balls vary in size, so test the smallest and the biggest one you can find.

!> NECTAR is bigger than POLLEN (about 3.6 in and 2.8 in). An intake that is perfect for one can jam on the other. Soft, long flaps forgive more than hard rollers.

## Speed

The roller's surface should move faster than the robot drives. Otherwise you push the ball away.

`surface speed = wheel size x 3.14 x RPM / 60`

Example: 3 inch roller at 300 RPM is 47 inches each second.

## Code: in, out and clearing a jam

A jammed motor uses a lot of current. This class sees that, reverses for a moment and tries again.

```java file=Intake.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.hardware.HardwareMap;
import com.qualcomm.robotcore.util.ElapsedTime;

import org.firstinspires.ftc.robotcore.external.navigation.CurrentUnit;

/** Runs the intake and clears jams by itself. Call update() in every loop. */
public class Intake {
    // Measure these: look at the current with a ball going in, and with a jam.
    static final double JAM_AMPS = 6.0;
    static final double JAM_SECONDS = 0.25;
    static final double REVERSE_SECONDS = 0.30;

    private final DcMotorEx motor;
    private final ElapsedTime highCurrent = new ElapsedTime();
    private final ElapsedTime reversing = new ElapsedTime();
    private double wanted;
    private boolean clearing;

    public Intake(HardwareMap hw) {
        motor = hw.get(DcMotorEx.class, "intake");
    }

    /** 1 is in, -1 is out, 0 is off. */
    public void setPower(double power) {
        wanted = power;
    }

    public void update() {
        if (clearing) {
            motor.setPower(-0.6);
            if (reversing.seconds() > REVERSE_SECONDS) {
                clearing = false;
                highCurrent.reset();
            }
            return;
        }
        motor.setPower(wanted);
        boolean high = wanted > 0 && motor.getCurrent(CurrentUnit.AMPS) > JAM_AMPS;
        if (!high) highCurrent.reset();
        else if (highCurrent.seconds() > JAM_SECONDS) {
            clearing = true;
            reversing.reset();
        }
    }
}
```

The short wait matters. Every motor uses high current for a moment when it starts. More about this: [feel a jam with current](#a/motor-current).

## Know your count

You may control 4 at most (G407). Put a beam break where every ball passes. The code is in [count the balls](#a/sensor-count).

## Test it

- [ ] 20 balls, robot standing still, different angles
- [ ] 20 balls at full driving speed
- [ ] A ball against the wall
- [ ] A ball in a corner
- [ ] Two balls at once
- [ ] The smallest and the biggest ball

Write down the misses. Change one thing. Test again.

## Common mistakes

- Intake inside the frame. The bumper touches the ball first.
- It sticks out during a crash and bends. Make it flexible or able to fold.
- It is longer than the size limit. Check R102 and R105 when it is open.

## Build one

Parts, CAD, wires, code and tests in one place: [Build an intake](#a/project-intake).

=== lift-basics
title: Lifts: linear slides that stay straight
level: Intermediate
ver: SDK 12.0
sum: Choose the slides, string them, hold the height and find zero
tags: lift, slides, linear slide, string, cascade, continuous, limit switch, homing
find: how do linear slides work; cascade or continuous rigging; my lift falls down; how to stop a lift at the right height; how to zero a lift
related: motor-encoder, motor-sync, gear-ratio, pid-feedforward, sensors-digital
src: Game Manual 0, linear motion | https://gm0.org/en/latest/docs/common-mechanisms/linear-motion-guide/index.html
---
A lift moves something up in a straight line. Most FTC lifts are sets of sliding rails pulled by string or belt.

!> Do you need one? BIOBUZZ scoring into a CELL is done by launching. A lift costs weight, time and a motor. Choose the mechanism after the [strategy](#a/strategy-plan).

## Two ways to string slides

| | Continuous | Cascade |
|---|---|---|
| String | One long piece through all stages | Each stage pulls the next |
| Order | Loosest stage moves first | All stages move together |
| Speed at the top | Same as the string | String speed x number of stages |
| Force needed | Lower | Higher |

{{gallery:rig-continuous,rig-cascade}}

You also need a way to pull it **down**. A return string is safer than gravity, because slides can stick.

{{gallery:slides-up,slides-flat,slides-box}}

## Find zero by itself

An encoder counts from 0 when you reset it. If the lift was not at the bottom then, every height is wrong. A **limit switch** at the bottom fixes that. Finding zero with a switch is called **homing**.

```java file=HomingLift.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.hardware.HardwareMap;
import com.qualcomm.robotcore.hardware.TouchSensor;
import com.qualcomm.robotcore.util.ElapsedTime;
import com.qualcomm.robotcore.util.Range;

/** A lift that finds its own zero and then goes to heights. Call update() in every loop. */
public class HomingLift {
    static final int MAX_TICKS = 2000;        // measure your own top, then stay a bit below
    static final double HOME_POWER = -0.25;
    static final double HOME_TIMEOUT = 2.0;

    private final DcMotorEx motor;
    private final TouchSensor bottom;
    private final ElapsedTime homing = new ElapsedTime();
    private boolean homed, failed;

    public HomingLift(HardwareMap hw) {
        motor = hw.get(DcMotorEx.class, "lift");
        bottom = hw.get(TouchSensor.class, "lift bottom");
        motor.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.BRAKE);
        motor.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER);
    }

    /** Call once after START. */
    public void startHoming() {
        homed = false;
        failed = false;
        homing.reset();
        motor.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER);
    }

    public void update() {
        if (homed || failed) return;
        if (bottom.isPressed()) {
            motor.setPower(0);
            motor.setMode(DcMotor.RunMode.STOP_AND_RESET_ENCODER);
            motor.setTargetPosition(0);
            motor.setMode(DcMotor.RunMode.RUN_TO_POSITION);
            homed = true;
        } else if (homing.seconds() > HOME_TIMEOUT) {
            motor.setPower(0);                // switch broken or lift stuck: stop, do not push on
            failed = true;
        } else {
            motor.setPower(HOME_POWER);
        }
    }

    /** Does nothing until zero is known. */
    public void goTo(int ticks) {
        if (!homed) return;
        motor.setTargetPosition(Range.clip(ticks, 0, MAX_TICKS));
        motor.setPower(0.8);
    }

    public boolean isReady() {
        return homed;
    }

    public boolean hasFailed() {
        return failed;
    }
}
```

Robots may not move before AUTO starts, so call `startHoming()` **after** START.

How to mount the switch, and how to get a more exact zero: [homing step by step](#a/sensor-homing).

## Build tips

- Two sides of slides? Join them with a stiff bar, or they twist.
- The string must leave the spool straight. If not, it jumps off.
- Leave a way to tighten the string.
- A spool with a small diameter is stronger. A big one is faster.

## Test it

- [ ] Power off: slides move up and down by hand, with no tight spots
- [ ] It holds its height for 30 seconds with a load
- [ ] It stops at the top by itself
- [ ] 30 times up and down, then look at the string

## Build one

Parts, CAD, wires, code and tests in one place: [Build a lift](#a/project-lift).

=== arm-basics
title: Arms: the weight is never the same
level: Intermediate
ver: SDK 12.0
sum: Why an arm drops, how to hold it, and how to move it smoothly
tags: arm, pivot, torque, gravity, gear, counterweight
find: how to make an arm hold its position; my arm falls down; how to calculate torque for an arm; arm moves too fast
related: gear-ratio, pid-feedforward, motor-encoder, sensors-analog
tools: gear-calc
---
An arm turns around one point. Straight out it is heavy for the motor. Straight up it weighs almost nothing. That is the difficult part.

{{gallery:arm-robot,pivot-arm,arm-claw}}

## How strong?

`torque = weight x distance from the joint to the middle of the weight`

Example: 0.5 kg at 30 cm is 15 kg·cm. Plan for about four times that stall torque at the joint, so the motor stays cool.

## Make it easier

- Put the motor and heavy parts near the joint.
- Use a big last gear. It removes most of the loose play.
- Help with a spring, rubber or a counterweight.

## Angle from ticks

```java frag
// Set these for your arm. START_DEG is the angle at encoder zero. 0 is straight out.
final double TICKS_PER_REV = 537.7, GEARS = 4.0, START_DEG = -30;
double degrees = START_DEG + lift.getCurrentPosition() / (TICKS_PER_REV * GEARS) * 360;
double hold = 0.15 * Math.cos(Math.toRadians(degrees));   // most power when straight out
telemetry.addData("Angle", "%.0f", degrees);
telemetry.addData("Hold power", "%.2f", hold);
```

The cosine part is called **gravity feedforward**. It gives the arm what it needs at each angle. A normal controller only fixes the small rest. See [feedforward](#a/pid-feedforward).

## Find the hold number

1. Arm straight out, hands clear.
2. Give a little power. Add 0.01 until it just stays.
3. That number replaces 0.15.

## Common mistakes

- Encoder reset with the arm in a different place each time. Use a hard stop, a switch or an [absolute sensor](#a/sensors-analog).
- No limits in code. The arm wraps its own wires.
- The arm swings out past the size limit. R105 applies during the whole match.

## Build one

Parts, CAD, wires, code and tests in one place: [Build an arm](#a/project-arm).

=== claw
title: Claws and grippers
level: Beginner
sum: Hold one thing well without burning a servo
tags: claw, gripper, servo, linkage, grip
find: how to build a claw; my claw drops things; how to make a claw grip better; claw servo gets hot
related: servo-basics, crservo, intake, cad-start
---
A claw holds one piece. It is easy to build and great for exact placing. For many balls, an [intake](#a/intake) is faster.

{{gallery:printed-claw,claw-relic,arm-claw}}

## Good shape

- **Match the shape.** A curved finger holds a ball better than a flat one.
- **Soft skin.** Rubber, silicone tape or flexible print. Grip matters more than force.
- **Wide open.** The drivers need room for error.
- **Gears or a link** between the fingers, so that one servo moves both.

## Code

```java frag
Servo claw = hardwareMap.get(Servo.class, "claw");
final double OPEN = 0.35, CLOSED = 0.62;      // find yours with ServoFinder
boolean holding = false;

while (opModeIsActive()) {
    if (gamepad1.aWasPressed()) holding = !holding;
    claw.setPosition(holding ? CLOSED : OPEN);
}
```

Find the numbers with [`ServoFinder.java`](#code/ServoFinder.java).

## Keep the servo alive

How to hold the horn, use a link and add a servo saver: [servo linkages](#a/servo-linkage).

A servo that cannot reach its position pushes with full force until it burns.

1. Close only until it grips, then 0.01 more. Not until it stops.
2. Add a bit of spring: a rubber pad or a flexible finger.
3. Touch the servo after five minutes. Too hot to hold means you close too far.

## In autonomous

A servo needs time. After you send "close", wait about 0.3 s before you lift. Measure yours.

## Build one

Parts, CAD, wires, code and tests in one place: [Build a claw](#a/project-claw).

=== launcher
title: Launchers: the same shot each time
level: Advanced
ver: TU15, SDK 12.0
sum: Flywheels, velocity control, waiting for speed and a distance table
tags: launcher, flywheel, shooter, velocity, hood, pidf, pollen, hive
find: how to build a flywheel; how to control flywheel speed; my shots are not consistent; why does the second shot fall short; how to shoot from different distances
related: motor-modes, pid-feedforward, apriltag-biobuzz, gear-ratio, intake
tools: rpm-calc
src: SDK sample ConceptMotorBulkRead and DcMotorEx | https://github.com/FIRST-Tech-Challenge/FtcRobotController
src: BIOBUZZ Competition Manual, G417 | https://ftc-docs.firstinspires.org/en/latest/manuals/game_manuals/game_manuals.html
---
A **flywheel** is a heavy wheel that spins fast. The ball touches it and flies. If wheel speed, squeeze and angle are always the same, the shot is always the same.

## What changes a shot

| Thing | Keep it the same by |
|---|---|
| Wheel speed | Velocity control, not power |
| Battery | Velocity control fixes most of it |
| Squeeze | Stiff side plates |
| Angle | A fixed hood, or a servo with a few set positions |
| Feeding | One ball at a time, always with the same speed |

**Never use only `setPower`.** The same power gives a slower wheel with an empty battery.

## Code

```java file=Launcher.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.hardware.HardwareMap;
import com.qualcomm.robotcore.hardware.PIDFCoefficients;
import com.qualcomm.robotcore.hardware.Servo;
import com.qualcomm.robotcore.util.ElapsedTime;

/** Spins up, waits until the speed is steady, then feeds one ball. Call update() in every loop. */
public class Launcher {
    // Example numbers. Measure distance (inches) and the speed that scores (ticks per second).
    static final double[][] TABLE = {{30, 1250}, {45, 1400}, {60, 1580}, {75, 1780}};
    static final double TOLERANCE = 40;          // ticks per second
    static final double STEADY = 0.10;           // seconds at the right speed
    static final double FEED = 0.25, RETURN = 0.25;
    static final double FEED_OUT = 0.60, FEED_IN = 0.20;

    private enum State { IDLE, SPIN_UP, FEEDING, RETURNING }

    private final DcMotorEx wheel;
    private final Servo feeder;
    private final ElapsedTime timer = new ElapsedTime();
    private State state = State.IDLE;
    private double target;
    private int shotsLeft;

    public Launcher(HardwareMap hw) {
        wheel = hw.get(DcMotorEx.class, "launcher");
        feeder = hw.get(Servo.class, "feeder");
        wheel.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.FLOAT);
        wheel.setMode(DcMotor.RunMode.RUN_USING_ENCODER);
        // Example: F = 32767 / your fastest speed. Then raise P until it recovers quickly.
        wheel.setPIDFCoefficients(DcMotor.RunMode.RUN_USING_ENCODER,
                new PIDFCoefficients(20, 0, 0, 13));
    }

    /** Speed for a distance. Between two lines of the table it draws a straight line. */
    public static double speedFor(double inches) {
        if (inches <= TABLE[0][0]) return TABLE[0][1];
        for (int i = 1; i < TABLE.length; i++) {
            if (inches <= TABLE[i][0]) {
                double part = (inches - TABLE[i - 1][0]) / (TABLE[i][0] - TABLE[i - 1][0]);
                return TABLE[i - 1][1] + part * (TABLE[i][1] - TABLE[i - 1][1]);
            }
        }
        return TABLE[TABLE.length - 1][1];
    }

    public void shoot(double inches, int balls) {
        target = speedFor(inches);
        shotsLeft = balls;
        if (state == State.IDLE) go(State.SPIN_UP);
    }

    public void stop() {
        shotsLeft = 0;
        feeder.setPosition(FEED_IN);
        wheel.setPower(0);
        go(State.IDLE);
    }

    private void go(State next) {
        state = next;
        timer.reset();
    }

    public void update() {
        if (state == State.IDLE) return;
        wheel.setVelocity(target);
        switch (state) {
            case SPIN_UP:
                // The timer only counts while the speed is right.
                if (Math.abs(wheel.getVelocity() - target) > TOLERANCE) timer.reset();
                else if (timer.seconds() > STEADY) {
                    feeder.setPosition(FEED_OUT);
                    go(State.FEEDING);
                }
                break;
            case FEEDING:
                if (timer.seconds() > FEED) {
                    feeder.setPosition(FEED_IN);
                    shotsLeft--;
                    go(State.RETURNING);
                }
                break;
            case RETURNING:
                if (timer.seconds() > RETURN) {
                    if (shotsLeft > 0) go(State.SPIN_UP);
                    else stop();
                }
                break;
            default:
                break;
        }
    }

    public boolean isBusy() {
        return state != State.IDLE;
    }

    public double speed() {
        return wheel.getVelocity();
    }
}
```

## Why the second shot falls short

The first ball takes energy from the wheel, so it slows down. The code goes back to SPIN_UP and waits. To wait less: a heavier wheel, two motors, or a higher P.

## Make the table

1. Full battery. Put the robot at 30 inches. Change the speed until 9 of 10 go in.
2. Write down distance and speed. Do it again every 15 inches.
3. Test a distance **between** two lines.

Where does the distance come from? [AprilTags](#a/apriltag-biobuzz) or [odometry](#a/odometry).

## BIOBUZZ: shoot only at the CELL that looks up

The HIVE tips and the CELLS swap. Only the CELL that looks **up** counts, and shooting on purpose at the outside or bottom of a CELL is a foul (G417). Check the roll of the [tag cluster](#a/apriltag-biobuzz) before each shot.

!> A flywheel stores a lot of energy. Eyes protected, hands away, and never look into it. Let it stop before you reach in.

## Test it

- [ ] 10 shots from one place: how many go in?
- [ ] 4 in a row, as fast as possible
- [ ] Same test with a battery at about 12 V
- [ ] 10 shots after a fast drive

## Build one

Parts, CAD, wires, code and tests in one place: [Build a shooter](#a/project-shooter).

=== transfer
title: Transfer: from the intake to the launcher
level: Intermediate
ver: TU15
sum: Move balls inside the robot, one at a time, and know where they are
tags: transfer, conveyor, belt, indexer, roller, pollen, feed
find: how to move balls inside the robot; what is a transfer; what is an indexer; balls get stuck inside the robot; how to feed a launcher one ball at a time
related: intake, launcher, sensors-digital, chain-belt
src: Game Manual 0, transfer mechanisms | https://gm0.org/en/latest/docs/common-mechanisms/transfers/transfer-types.html
---
The ball is in. Now it must get to the launcher. This part is called the **transfer**. Many teams build it last, and then it jams.

{{gallery:transfer-belt,transfer-roller,transfer-direct}}

## Ways to do it

| Way | How | Good when |
|---|---|---|
| Direct | The intake throws it right into the bucket | There is space behind the intake |
| Belts or bands | Moving bands squeeze the ball against a wall | Balls, long way up |
| Rollers | One wheel hands it to the next | Steep and short |
| Flip | An arm takes it over | One piece at a time |

## Make it smooth

- Balls must always touch something that **moves**. One dead spot is enough for a jam.
- Each stage is a little faster than the one before. Then balls pull apart and do not push.
- Smooth walls. Cover screw heads with tape.
- Soft touch: the two BIOBUZZ ball sizes do not fit in one hard channel.

## One at a time

A launcher wants exactly one ball. Stop the others with a small gate, or stop the belt when a sensor sees a ball at the top. This is called an **indexer**.

```java pseudo
if (ballAtTop && !launcherReady) belt.setPower(0);
else belt.setPower(0.6);
```

## Test it

- [ ] 4 balls in, 4 balls out, ten times
- [ ] Robot tilted and shaking
- [ ] A jam: can the driver clear it with one button?

## Build one

Parts, CAD, wires, code and tests in one place: [Build an indexer](#a/project-indexer).

=== turret
title: Turrets: aim without turning the robot
level: Advanced
ver: SDK 12.0
sum: Three ways to build one, and how to keep the wires alive
tags: turret, aim, bearing, launcher, rotate
find: how to build a turret; do we need a turret; how to aim without turning the robot; turret wires get twisted; lazy susan
related: launcher, apriltag-biobuzz, gear-ratio, wiring-tidy, pid-basics
src: Game Manual 0, turrets | https://gm0.org/en/latest/docs/common-mechanisms/turrets/index.html
---
A **turret** turns the top of the robot while the wheels do something else. You can drive and aim at the same time.

{{gallery:turret-bearing,turret-center,turret-slides,our-launcher}}

## Do you need one?

A mecanum robot can already turn to the goal. Build that first. A turret is worth it when you want to aim **while** you drive, and when the rest of the robot already works.

## Three ways

| Way | Good | Hard |
|---|---|---|
| Ring on small bearings | Big hole in the middle for balls and wires | Many parts to line up |
| One big bearing | Stiff and neat | Costs more |
| Lazy Susan plate | Cheap, quick | Can have play |

## Code: never past the limits

```java frag
final double TICKS_PER_DEGREE = 12.0;        // measure: turn it 90 degrees by hand and divide
final double LIMIT = 150;                    // degrees to each side, before a wire pulls
double wanted = 200;                         // for example from a camera
double degrees = Range.clip(AngleUnit.normalizeDegrees(wanted), -LIMIT, LIMIT);
double now = lift.getCurrentPosition() / TICKS_PER_DEGREE;
lift.setPower(Range.clip((degrees - now) * 0.02, -0.5, 0.5));
```

## The wires

A turret that keeps turning rips its cables off. Use limits in the code **and** a hard stop. Lead the wires through the middle, with a loose loop.

## Find zero

An encoder starts at 0 wherever the turret is. Use a mark and a switch, or an absolute sensor. Check it before each match.

## Build one

Parts, CAD, wires, code and tests in one place: [Build a turret](#a/project-turret).

=== linkages
title: Four bars and linkages
level: Intermediate
sum: Keep a piece level while it moves, and reach far with a small motor
tags: four bar, linkage, double reverse, virtual four bar, arm, reach
find: what is a four bar; what is a virtual four bar; how to keep the claw level; what is a linkage; dr4b
related: arm-basics, lift-basics, claw, chain-belt
src: Game Manual 0, four bars | https://gm0.org/en/latest/docs/common-mechanisms/arms/index.html
---
When a simple arm goes up, the claw at its end tips over. A **four bar** fixes that: two equal, parallel arms keep the end level.

{{gallery:fourbar,double-fourbar,linkage-slides,servo-link}}

## The types

| Type | Idea |
|---|---|
| Four bar | Two arms side by side. The end stays level |
| Virtual four bar | One arm, and a belt or chain does the job of the second |
| Double reverse four bar | Two four bars on top of each other. Goes high and nearly straight |
| Linkage slide | Links push a slide out. Very fast, strong at the end |

## Try it with cardboard

1. Cut four strips. Two long ones with the same length, two short ones with the same length.
2. Join them with pins into a long box shape.
3. Hold one short side still and swing. The other short side stays level.
4. Make one long strip a bit shorter. Now it tips. That is how you can tip a piece **on purpose**.

## Good to know

- All four holes must be exact. Drill pairs of parts together.
- Play adds up. Use bearings or bushings, not bare screws.
- Do not let it become completely straight. At that point it can lock or flip to the wrong side.

## Test it

- [ ] Moves by hand over the whole way, with no tight place
- [ ] The end stays level with a load on it
- [ ] It stops before it hits the frame

=== weight-balance
title: Weight and balance: keep the robot planted
level: Intermediate
sum: Where the weight sits changes grip, speed and tipping. How to measure it with bathroom scales
tags: weight, centre of mass, center of gravity, balance, tipping, traction
find: how heavy should our robot be; why does our robot tip; centre of mass; weight distribution on wheels; robot wheelies
related: drivetrain-types, mecanum-drive, lift-basics
src: BIOBUZZ Competition Manual TU15, R104 | https://ftc-resources.firstinspires.org/ftc/game/manual
---
BIOBUZZ has **no weight limit** (R104). That does not mean heavy is good. Weight costs speed, battery and tiles, and a high, heavy robot tips over.

## The centre of mass

Every robot has one point where it would balance: its **centre of mass** (CoM). Two things matter:

- **Height.** The lower, the harder to tip. Put the battery and hubs low.
- **Position.** If it is far to one side, the wheels on the other side carry little weight and slip.

A lift or arm moves the CoM up and forward when it extends. Test fast stops **with the lift up**.

## Measure it with four scales

1. Put one bathroom or kitchen scale under each wheel. Make them all the same height.
2. Read the four numbers. Add them: that is the robot's weight.
3. Front share = (front left + front right) / total. Left share = (front left + back left) / total.
4. Aim for close to 50 % front and 50 % left. Mecanum wheels especially drive badly when one wheel is light.

## Signs your weight is wrong

- The robot drifts when strafing: one wheel is too light.
- It lifts its back wheels when it stops: CoM too high or too far forward.
- The battery runs low halfway through practice: probably too heavy, or something rubs.

## Fixes

- Move heavy parts (battery, hubs, motors) low and to the middle.
- Cut weight from high parts first: lighter arm, plates with holes.
- Limit speed in code when the lift is up.

=== bearings-shafts
title: Bearings and shafts: make things spin freely
level: Beginner
sum: Why shafts need two supports, which bearing to use and how to stop wobble
tags: bearing, shaft, hex shaft, d shaft, axle, flange bearing, friction, collar
find: why does my shaft wobble; how many bearings per shaft; hex shaft vs round shaft; what is a flanged bearing; shaft spacing
related: gear-ratio, chain-belt, intake, mecanum-drive
---
Anything that spins in your robot sits on a **shaft**, and the shaft sits in **bearings**. Most "my mechanism is slow" problems are really bearing problems.

## Two supports, always

A shaft held at one point only acts like a lever: it bends and wobbles. Hold every shaft in **two bearings**, as far apart as you can, with the load between them. A wheel or gear hanging far out past the last bearing ("cantilever") bends the shaft and wears the hole.

## Shaft shapes

| Shape | Good for | Watch out |
|---|---|---|
| Hex | Gears, wheels and sprockets turn with the shaft, no set screws | Needs hex-bore parts |
| D-shaft | Many kit motors and servos | Set screws loosen, use thread-lock where allowed |
| Round, smooth | Idlers that spin free | Parts need bearings or clamps |

## Bearing types

- **Flanged ball bearings** press into a hole in a plate. The flange stops them from falling through. The usual choice.
- **Plain bushings** (plastic) are cheap and light, fine for slow parts.
- **Thrust bearings** take load along the shaft, for example under a turret.

## Stop sideways sliding

Hold the shaft with **shaft collars** or spacers on both sides, so it cannot slide. Leave a tiny gap, so nothing is squeezed.

## Test it

With motors unplugged, spin the mechanism by hand. It should keep turning a little after you let go. If it stops at once, something rubs, is squeezed or is not lined up. Fix that before adding more power.

=== materials
title: Choose the right material for each part
level: Beginner
sum: Aluminium, polycarbonate, 3D printed plastic, wood: what each is good at
tags: materials, aluminium, aluminum, polycarbonate, pla, petg, nylon, wood, carbon fibre
find: what material should we use; aluminium or 3d print; is polycarbonate good; what filament is strongest; what can we use to build the robot
related: cad-start, print-settings, test-mechanism, drivetrain-types
src: BIOBUZZ Competition Manual TU15, R302 (raw materials) | https://ftc-resources.firstinspires.org/ftc/game/manual
---
The rules let you use raw materials such as sheet, extrusions, metal, plastic, rubber and wood, and you may cut, drill and paint them (R302). Here is when to use which, in general terms. Exact strength depends on the product and how you make the part, so always test.

| Material | Good at | Weak at | Typical use |
|---|---|---|---|
| Aluminium (kit channel, sheet) | Stiff and strong for its weight | Needs tools to cut, bends permanently | Chassis, lift, structure |
| Polycarbonate sheet | Tough, bends back instead of breaking | Flexible, scratches | Guards, ramps, intake shields |
| PLA (3D print) | Easy to print, stiff | Brittle, soft in heat (a hot car can warp it) | Test parts, brackets with low load |
| PETG (3D print) | Tougher than PLA | A bit harder to print | Brackets, mounts |
| Nylon or reinforced filaments | Tough, wear resistant | Need a good printer, absorb moisture | Gears, high-load parts |
| Wood, plywood | Cheap, quick | Breaks along the grain, swells | Prototypes, field elements for practice |
| Rubber, foam, surgical tubing | Grip, springiness | Wears out | Intake rollers, bumpers |

## Rules of thumb

- **Prototype cheap, compete strong.** Wood and PLA to test an idea, then aluminium or a tougher print.
- **Stiff where precision matters** (lifts, shooters), **tough where hits happen** (bumpers, intakes).
- Print direction matters: a printed part is weakest **between layers**. Turn it so the load does not pull layers apart.
- Do not use this season's balls as robot parts (R305).
- How to make the part: [get a plate cut](#a/cut-service), [bend sheet metal](#a/sheet-bending), [cut and drill by hand](#a/drill-tap-cut).

=== test-mechanism
title: Test a mechanism properly before it goes on the robot
level: Intermediate
sum: A simple test plan with numbers, so you know if a change really helped
tags: testing, prototype, reliability, mechanism test, data, iteration
find: how to test an intake; how to know if our design is better; reliability testing; how many tests should we do
related: materials, intake, engineering-notebook, driver-practice
---
"It worked once" is not a test. A good test gives a **number** you can compare.

## 1. Decide what success means

Write one sentence before you start, with a number. For example: "The intake picks up a ball from the floor in under 1 second, 19 times out of 20."

## 2. Change one thing at a time

If you change roller height **and** speed together, you will not know which one helped.

## 3. Repeat it

| Tries | What it tells you |
|---|---|
| 1 to 3 | Does it work at all? |
| 10 | A first success rate |
| 20 or more | Enough to compare two designs |

Write every try in a table: try number, result, time, notes. A phone stopwatch or slow-motion video is enough.

## 4. Test like a match

- Balls in different spots and at different angles, not only the perfect one.
- A robot driving, not standing still.
- A battery that is not fully charged.
- After 50 runs: anything loose, cracked or hot?

## 5. Decide and record

Compare the numbers, choose, and write the decision and the numbers into your [notebook](#a/engineering-notebook). This is exactly what judges like to see in a portfolio.
