=== pid-basics
title: PID in plain words
level: Intermediate
ver: SDK 12.0
sum: What P, I and D do, with a simulator and a class you can use
tags: pid, control, error, proportional, integral, derivative, loop
find: what is pid; what does p i and d mean; how does a pid controller work; write a pid controller in java; why does my motor overshoot
related: pid-tuning, pid-feedforward, motor-modes, imu-turn
tools: pid-sim
src: REV, introduction to PID | https://docs.revrobotics.com/rev-crossover-products/sensors/tbe
---
You want a lift at 1000 ticks. It is at 400. The **error** is 600. A PID controller looks at the error, many times each second, and chooses the motor power.

{{fig:loop}}

## Three parts

| Part | Looks at | Like a driver who... | Too much of it |
|---|---|---|---|
| **P** | How far away am I? | presses the pedal more when far away | swings past and back |
| **I** | How long have I been a little off? | presses harder when the car does not move | overshoots, feels strange |
| **D** | How fast am I getting there? | brakes before the stop sign | shakes and is noisy |

`power = kP x error + kI x sum of errors + kD x speed of the error`

This is the version from the books. The class below writes the last part as **minus kD x speed of the mechanism**. While the target stays the same, that is the same thing: when the lift moves up, the error gets smaller just as fast. But when you choose a new target, the error jumps, and the book version gives the motor a sudden kick. This one does not.

## Play with it

{{tool:pid-sim}}

Try this: only P. Raise it until it swings. Now add D. The swing gets smaller.

## Do you even need your own?

| Job | Use |
|---|---|
| Go to a position, simple lift | `RUN_TO_POSITION`, it is built in |
| Keep a speed | `setVelocity`, it is built in |
| Arm with changing weight, turning with the IMU, two joined motors | Your own PID |
| Driving a path | Road Runner or Pedro, they have their own |

## The class

```java file=Pid.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.util.ElapsedTime;
import com.qualcomm.robotcore.util.Range;

/** A small PID controller. Make one for each mechanism. */
public class Pid {
    private final double kP, kI, kD, maxPower;
    private final ElapsedTime timer = new ElapsedTime();
    private double sum, lastPosition;
    private boolean first = true;

    public Pid(double kP, double kI, double kD, double maxPower) {
        this.kP = kP;
        this.kI = kI;
        this.kD = kD;
        this.maxPower = maxPower;
    }

    /** Call this before you start, and again after a time when update() did not run. */
    public void reset() {
        sum = 0;
        first = true;
    }

    public double update(double target, double position) {
        double error = target - position;
        double dt = timer.seconds();
        timer.reset();
        double speed = 0;
        if (!first && dt > 0) {
            speed = (position - lastPosition) / dt;      // D on position: no kick when the target changes
        }
        double power = kP * error + kI * sum - kD * speed;
        // Only add to I when the motor is not already at its limit.
        if (!first && Math.abs(power) < maxPower) sum += error * dt;
        first = false;
        lastPosition = position;
        return Range.clip(power, -maxPower, maxPower);
    }
}
```

## Use it

```java file=PidLift.java with=Pid.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;
import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorEx;

@TeleOp(name = "PID lift", group = "Test")
public class PidLift extends LinearOpMode {
    @Override
    public void runOpMode() {
        DcMotorEx lift = hardwareMap.get(DcMotorEx.class, "lift");
        lift.setMode(DcMotor.RunMode.STOP_AND_RESET_ENCODER);   // lift must be at the bottom
        lift.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER);      // we do the control ourselves
        Pid pid = new Pid(0.004, 0, 0.0002, 0.7);               // starting numbers
        int target = 0;

        waitForStart();
        pid.reset();
        while (opModeIsActive()) {
            if (gamepad1.yWasPressed()) target = 800;           // measure your own
            if (gamepad1.aWasPressed()) target = 0;

            int now = lift.getCurrentPosition();
            lift.setPower(pid.update(target, now));

            telemetry.addData("Target", target);
            telemetry.addData("Now", now);
            telemetry.addData("Error", target - now);
            telemetry.update();
        }
    }
}
```

`RUN_WITHOUT_ENCODER` does not turn off the encoder. It only turns off the **built-in** control, so that two controllers do not fight.

### Do I need `reset()` for a new target?

Not with this class. D looks at the position, so a new target gives no kick. And if you use I, its sum may be the part that holds the weight of the lift. Setting it to 0 would let the lift drop a little. Call `reset()` before the first loop, and after a pause such as manual driving.

## Common mistakes

- **Runs away at full speed.** The motor and the encoder disagree about which way is plus. Reverse the motor.
- **`sleep()` in the loop.** PID needs to run often and evenly.
- **Huge I.** Start with I = 0. Most FTC mechanisms never need it.
- **A new `Pid` in each loop.** It forgets everything. Make it once.

=== pid-tuning
title: Tune a PID, step by step
level: Intermediate
ver: SDK 12.0
sum: A safe order, live numbers, and a table from "what I see" to "what I change"
tags: tuning, pid, kp, ki, kd, dashboard, panels
find: how to tune pid; how to find kp; what order to tune pid; lift oscillates; lift does not reach the target; how to tune without uploading code
related: pid-basics, pid-feedforward, rr-tuning, pedro-autotune, loop-time
tools: pid-sim
src: FTC Dashboard | https://acmerobotics.github.io/ftc-dashboard/
---
## Before you start

- [ ] The mechanism moves freely by hand
- [ ] Motor and encoder agree: plus power makes the count go up
- [ ] The maximum power is low, about 0.4
- [ ] Battery is above 12.5 V
- [ ] One person has a finger on STOP

## Change numbers without uploading

Use buttons. No extra library needed.

```java frag
double kP = 0.004, step = 0.0005;
int target = 800;
while (opModeIsActive()) {
    if (gamepad1.dpadUpWasPressed()) kP += step;
    if (gamepad1.dpadDownWasPressed()) kP = Math.max(0, kP - step);
    if (gamepad1.aWasPressed()) step = step > 0.0002 ? step / 10 : 0.0005;   // fine or rough

    double error = target - lift.getCurrentPosition();
    lift.setPower(Range.clip(kP * error, -0.4, 0.4));

    telemetry.addData("kP", "%.5f  (step %.5f)", kP, step);
    telemetry.addData("Error", "%.0f", error);
    telemetry.update();
}
```

[FTC Dashboard](https://acmerobotics.github.io/ftc-dashboard/) draws graphs in your browser. A graph shows much more than numbers. It is optional.

## The order

1. **Gravity first.** If weight pulls it down, find the [hold power](#a/pid-feedforward). Many teams skip this and fight it for hours.
2. **P.** Raise it until it gets there fast and swings a little.
3. **D.** Raise it until the swing is gone. Too much makes it buzz.
4. **I.** Only if it always stops a bit short. Try a better hold power first.
5. Slowly raise the maximum power. Check again.
6. Test with a ball, without a ball, and with a low battery.

## What you see, what to change

| You see | Change |
|---|---|
| Slow and stops far away | P up |
| Goes past and swings | P down or D up |
| Buzzes or shakes while standing | D down |
| Always stops a little low | Hold power up |
| Fine at first, then swings more and more | I down to 0 |
| Good going up, hits the bottom | Lower power when going down |
| Good today, bad tomorrow | Friction or battery. Check the mechanism, not the numbers |

## Know when to stop

Choose a goal, such as "within 15 ticks in 0.6 seconds". When you reach it, stop. Write the numbers and the date in your code and your notebook.

=== pid-feedforward
title: Feedforward: give it what it needs before it is wrong
level: Advanced
ver: SDK 12.0
sum: Hold a lift, hold an arm and spin a wheel, with P only fixing the rest
tags: feedforward, kg, kv, ks, pidf, gravity, flywheel
find: what is feedforward; how to hold a lift up; what is kf; what is f in pidf; how to stop an arm from dropping
related: pid-basics, pid-tuning, launcher, arm-basics
tools: pid-sim
src: FTC PIDF tuning guide | https://docs.google.com/document/d/1tyWrXDfMidwYyP_5H4mZyVgaEswhOC35gvdmP-V-5hA/edit
src: Game Manual 0, control loops | https://gm0.org/en/latest/docs/software/concepts/control-loops.html
---
PID only reacts **after** something is wrong. **Feedforward** uses what you already know. "This lift needs 0.1 to stay up" is feedforward.

`power = feedforward + PID`

## Which one?

| Mechanism | Feedforward | Why |
|---|---|---|
| Vertical lift | A constant, `kG` | Weight is the same at each height |
| Arm | `kG x cos(angle)` | Heaviest when straight out |
| Flywheel | `kV x target speed` | More speed needs more power |
| Anything with friction | `kS`, with the sign of the direction | A small push just to start moving |

## Find kG for a lift

1. Put the load in. Lift it to the middle.
2. Give 0.02 power. Go up in steps of 0.01.
3. The power where it **stays** is kG.

```java frag
final double KG = 0.10, KP = 0.005;        // example numbers
int target = 800;
double error = target - lift.getCurrentPosition();
lift.setPower(Range.clip(KP * error + KG, -0.4, 0.9));
```

## Find kV for a flywheel

1. Run full power with a full battery. Read the top speed with `getVelocity()`.
2. `kV = 1 / top speed`. At 2400 ticks a second that is 0.00042.

Using the **built-in** velocity control? Its F has other units: `F = 32767 / top speed`. For 2400 that is 13.7. See [`Launcher.java`](#code/Launcher.java).

## Battery

Power 0.5 means half of the battery voltage. With an empty battery that is less. You can correct your feedforward:

```java frag
double volts = hardwareMap.voltageSensor.iterator().next().getVoltage();
double scale = 12.0 / Math.max(volts, 9);       // 1.0 at 12 V
telemetry.addData("Battery", "%.1f V, scale %.2f", volts, scale);
```

Read it once each second, not in every loop. It costs time.

## Common mistakes

- kG is so high that the lift creeps up. Go down a little.
- Arm cosine with the wrong zero. The angle must be **0 when straight out**.
- Mixing F from the SDK with your own kV. They are different numbers.
