=== drivetrain-types
title: Choose a drivetrain
level: Beginner
sum: Tank, mecanum, X-drive and more: what each is good at
tags: chassis, drivetrain, tank, mecanum, x drive, wheels, traction
find: which drivetrain is best; tank or mecanum; what is a holonomic drive; what is an x drive; what wheels should I use; where should the heavy parts go
related: mecanum-drive, gear-ratio, odometry, mecanum-teleop
src: Game Manual 0, drivetrains | https://gm0.org/en/latest/docs/common-mechanisms/drivetrains/index.html
---
The drivetrain is the part you use in every second of every match. A simple one that never breaks beats a clever one that does.

| Type | Sideways? | Pushing | Build | Choose it when |
|---|---|---|---|---|
| Tank, 4 or 6 wheels | No | Strong | Easy | First robot, or you need to push |
| Mecanum | Yes | Medium | Easy | Most teams. Good all-rounder |
| X-drive | Yes | Weak | Medium | Small, quick robots |
| Swerve | Yes | Strong | Very hard | You have time, skill and spare motors |

**Holonomic** means it can move sideways without turning. Mecanum and X-drive are holonomic. Road Runner and Pedro Pathing work best with these.

Swerve uses a lot of your 8 motors and 8 servos. Count before you dream.

{{gallery:tank-drive,mecanum-wheel,xdrive,hdrive}}

## Wheels and grip

- **Traction wheels** have rubber. They grip and push well.
- **Omni wheels** have small rollers that let them slide sideways.
- **Mecanum wheels** have rollers at 45°. They slide, so they push less.

More grip does not come from wider wheels. It comes from soft material and from weight on the wheel.

## Where the weight goes

**Centre of gravity** is the point where the robot would balance. Keep it:

1. **Low.** Battery and motors near the floor. High weight tips the robot when a lift goes up.
2. **In the middle.** On mecanum, a heavy corner makes the robot drift when it strafes.

To find it, balance the robot on a round bar front to back, then left to right.

## Build checks

- [ ] All four wheels touch a flat floor. Put paper under each one and pull
- [ ] Frame is square: both diagonals are equal
- [ ] Wheels spin freely by hand and stop by themselves slowly
- [ ] Wheels cannot slide along the shaft
- [ ] Space left for dead wheels, if you plan odometry

=== mecanum-drive
title: How mecanum wheels work
level: Beginner
sum: Why the robot goes sideways, how to mount the wheels, and the maths
tags: mecanum, strafe, wheels, holonomic, x pattern
find: how does mecanum drive work; how to mount mecanum wheels; robot strafes the wrong way; why does my mecanum robot drift; mecanum formula
related: mecanum-teleop, drivetrain-types, fix-drive
tools: mecanum
src: Game Manual 0, mecanum drive | https://gm0.org/en/latest/docs/software/tutorials/mecanum-drive.html
---
Each mecanum wheel has rollers at 45 degrees, so it pushes **diagonally**. Use four wheels together and the sideways or forward parts cancel. What is left is the way the robot goes.

{{tool:mecanum}}

## Mount them right

{{fig:mecanum}}

Two wheels are left-handed and two are right-handed. Same type goes on opposite corners. From above, the rollers make an **X** that points to the middle of the robot.

## The maths

```java pseudo
frontLeft  = forward + strafe + turn
backLeft   = forward - strafe + turn
frontRight = forward - strafe - turn
backRight  = forward + strafe - turn
```

- **forward**: all four the same
- **strafe right**: front left and back right go forward, the other two go back
- **turn right**: left side forward, right side back

Add them all and a wheel can get more than 1. So divide all four by the biggest one. If you do not, the robot drives in a direction you did not ask for.

## Why does it strafe slower?

The rollers slip a little. Most robots multiply strafe by about **1.1** to feel even. Tune it: drive a square with the sticks and change the number until it looks square.

## Test each wheel alone

1. Put the robot on blocks.
2. Run one wheel at a time at 0.25. Each must turn forward when you say forward.
3. Check names too. Is "front left" really the front left wheel?
4. On the floor: forward, then right, then turn. Fix one thing at a time.

| What you see | Reason |
|---|---|
| Turns when you strafe | One wheel is reversed, or the weight is off centre |
| Strafe goes the wrong way | Wheels make a diamond, not an X |
| Forward is fine, strafe does nothing | Two names are swapped |

=== odometry
title: Odometry: knowing where the robot is
level: Intermediate
sum: Dead wheels, Pinpoint and OTOS, and how small counts become a position
tags: odometry, dead wheels, localization, pinpoint, otos, pose, position
find: what is odometry; what are dead wheels; how does localization work; do I need dead wheels; gobilda pinpoint setup; what is a pose; sparkfun otos
related: encoders, rr-start, pedro-start, auto-reliable, auto-point
tools: odometry
src: SDK sample SensorGoBildaPinpoint.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/SensorGoBildaPinpoint.java
src: SDK sample SensorSparkFunOTOS.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/SensorSparkFunOTOS.java
---
A **pose** is x, y and the heading. **Localization** means working out the pose. **Odometry** is one way: add up many small movements.

{{tool:odometry}}

## Why not use the drive wheels?

They slip when you speed up, stop or get pushed. The encoder still counts, so the position goes wrong. A **dead wheel** has no motor and is pressed on the floor by a spring. It hardly slips.

{{gallery:odo-pods,odo-robot,odo-offsets}}

## Four ways to do it

| Way | Parts | Good | Watch out |
|---|---|---|---|
| Drive encoders and IMU | Nothing extra | Free | Wheels slip, strafe is worst |
| 2 dead wheels and IMU | 2 pods | Good | Needs a clean heading |
| 3 dead wheels | 3 pods | Heading from wheels too | More space, more tuning |
| goBILDA Pinpoint | 2 pods and a small board | The board does the maths | Costs money |
| SparkFun OTOS | One optical sensor | No wheels at all | Height above the floor matters a lot |

Two pods are enough: one points **forward**, one points **sideways**.

## Pinpoint in plain code

```java file=PinpointTest.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.hardware.gobilda.GoBildaPinpointDriver;
import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;

import org.firstinspires.ftc.robotcore.external.navigation.AngleUnit;
import org.firstinspires.ftc.robotcore.external.navigation.DistanceUnit;
import org.firstinspires.ftc.robotcore.external.navigation.Pose2D;

@TeleOp(name = "Pinpoint test", group = "Test")
public class PinpointTest extends LinearOpMode {
    @Override
    public void runOpMode() {
        GoBildaPinpointDriver odo = hardwareMap.get(GoBildaPinpointDriver.class, "pinpoint");

        // Example offsets. Measure yours from the centre of the robot.
        // First: how far LEFT the forward pod is. Second: how far FORWARD the strafe pod is.
        odo.setOffsets(-3.3, -6.6, DistanceUnit.INCH);
        odo.setEncoderResolution(GoBildaPinpointDriver.GoBildaOdometryPods.goBILDA_4_BAR_POD);
        odo.setEncoderDirections(GoBildaPinpointDriver.EncoderDirection.FORWARD,
                GoBildaPinpointDriver.EncoderDirection.FORWARD);
        odo.resetPosAndIMU();       // the robot must stand still here

        waitForStart();
        while (opModeIsActive()) {
            odo.update();
            Pose2D p = odo.getPosition();
            telemetry.addData("X (in)", "%.1f", p.getX(DistanceUnit.INCH));
            telemetry.addData("Y (in)", "%.1f", p.getY(DistanceUnit.INCH));
            telemetry.addData("Heading", "%.1f", p.getHeading(AngleUnit.DEGREES));
            telemetry.addData("Status", odo.getDeviceStatus());
            telemetry.update();
        }
    }
}
```

Plug the Pinpoint into I2C port 1, 2 or 3. Pedro's docs say not to use port 0, because the hub's own IMU is there.

## Test it

1. Push the robot **forward** 48 inches by hand. X must go up to about 48.
2. Push it **left** 48 inches. Y must go up to about 48.
3. Turn left one full turn. Heading comes back to 0, and x and y hardly change.

If step 3 moves x or y a lot, the offsets are wrong.

## It always drifts

Every small mistake stays in the sum. After 30 seconds you may be an inch off, and after two minutes more. Fix it with something that does not drift, like touching a wall or seeing an [AprilTag](#a/apriltag-basics) that does not move.

=== chain-belt
title: Chains, belts and gears
level: Intermediate
sum: Move power from the motor to the wheel without slipping
tags: chain, belt, gear, sprocket, pulley, tension, drivetrain
find: chain or belt; how tight should a chain be; my chain keeps falling off; how to connect a motor to a wheel; gears skip
related: gear-ratio, drivetrain-types, lift-basics, fix-drive
tools: gear-calc
src: Game Manual 0, power transmission | https://gm0.org/en/latest/docs/common-mechanisms/power-transmission/chain.html
---
The motor is here and the wheel is there. Something must carry the turning force.

{{gallery:mecanum-wheel,chain-drive,belt-rig,gear-mesh}}

## Choose one

| | Good | Watch out |
|---|---|---|
| Direct | Simple, nothing to adjust | A hit on the wheel hits the motor. Hold the shaft on **both** sides |
| Chain | Strong, any length | Gets longer with use. Needs tension |
| Belt | Quiet, light, no oil | Only fixed lengths. Choose the distance first |
| Gears | Small, exact | The distance must be right |

## Three rules

1. **In line.** Look along the chain or belt. Both wheels must be in one plane. If not, it walks off.
2. **Enough teeth.** At least a third of the small sprocket should touch the chain. More is better.
3. **Tension.** Not tight like a guitar string. A chain should move a little when you push it in the middle.

## Adjust the tension

Use slots for the motor, a small extra wheel that pushes on the chain, or a cam that you turn. Check it after the first practice. New chain gets longer.

## Check your gears

Push the two gears together, then back off a tiny bit. They should turn freely with almost no play.

- Grinding noise: too close.
- Skipping: too far, or the shaft bends. Hold it on both sides.

!> Fingers, hair and cables away from anything that turns. Put a cover on chains near the battery or wires.

## Test it

- [ ] Turn it by hand. The same feeling all the way round
- [ ] Run it slowly, then fast. Watch from the side
- [ ] Hold the wheel and give short power. Nothing skips
- [ ] After 10 minutes, check the screws of every sprocket

=== swerve-idea
title: Swerve drive: what it is and why few FTC teams use it
level: Advanced
sum: How swerve works, what it costs in motors and time, and what to check in the rules
tags: swerve, swerve drive, drivetrain, holonomic, module
find: what is swerve drive; is swerve legal in ftc; should we build swerve; swerve vs mecanum
related: drivetrain-types, mecanum-drive, odometry
src: BIOBUZZ Competition Manual TU15, R303 and R503 | https://ftc-resources.firstinspires.org/ftc/game/manual
---
In a **swerve drive**, each wheel sits in a module that can **turn**. Every module has one actuator that drives the wheel and one that steers it. The robot can drive in any direction and turn at the same time, like mecanum, but with normal wheels that grip well.

## Swerve compared with mecanum

| | Mecanum | Swerve |
|---|---|---|
| Moves in any direction | Yes | Yes |
| Pushing power and grip | Lower, rollers slip | Higher, full wheels |
| Actuators for the drive | 4 motors | 4 drive + 4 steering |
| Code | Simple formula | Module angles, sensor on each module |
| Build time | Days | Weeks |

## What the rules mean for swerve

- **8 motors and 8 servos in total** (R503). Swerve uses 4 motors to drive, plus 4 servos or motors to steer. That leaves few for scoring.
- **Bought parts may only have one degree of freedom** (R303). A module that drives **and** steers moves in two ways. As we read it, a bought, ready-made swerve module would not fit this rule. Building your own from single-movement parts is different. Check R303 yourself and ask the [official Q&A](https://ftc-qa.firstinspires.org/) before you buy anything.
- Steering servos must meet the servo limits (R502).

## Should you build it?

Probably not in your first seasons. Swerve only pays off if your team is already very good at mecanum, has strong CAD and machining, and has a programmer who has time for it. A well-driven mecanum robot with good odometry wins far more matches than a half-finished swerve.

If you want to learn it, build one module first, off-season, and make it steer to an angle accurately.
