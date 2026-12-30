=== robot-parts
title: The parts of an FTC robot
level: Beginner
sum: What every box, wire and motor on the robot is for, and how they connect
tags: hardware, overview, parts
find: what parts do I need for an FTC robot; how does an FTC robot work; what is inside an FTC robot
related: hub-ports, robot-config, motor-direction, opmode-first
tools: ports
src: REV Control Hub specifications | https://docs.revrobotics.com/duo-control/control-system-overview/control-hub-basics
src: FTC control system introduction | https://ftc-docs.firstinspires.org/en/latest/programming_resources/shared/control_system_intro/The-FTC-Control-System.html
---
An FTC robot has four jobs: think, get power, move and sense. Once you know which part does which job, finding a problem gets much easier.

{{img:our-robot|Our own robot on the workbench. You can see the mecanum wheels, the Limelight camera, the green intake and the launcher on top.}}

```flow
Gamepad: you press a button -> Driver Hub: sends it by Wi-Fi -> Control Hub: runs your Java -> Motors and servos: move
```

Information also comes back. Sensors tell the Control Hub what happened, and telemetry shows it on the Driver Hub.

## Every part, in one table

| Part | What it does | Plugs into | Learn more |
|---|---|---|---|
| Control Hub | Runs your program | Battery (XT30) | [Ports](#a/hub-ports) |
| Expansion Hub | Adds 4 more motor ports and more sensor ports | Control Hub by RS485, plus its own power cable | [Expansion Hub](#a/expansion-hub) |
| Driver Hub | Shows telemetry, reads gamepads | Wi-Fi to the Control Hub | [Driver Hub](#a/driver-hub) |
| DC motor | Spins wheels, lifts, intakes | Motor port and encoder port | [Motors](#a/motor-direction) |
| Servo | Moves to an angle and holds it | Servo port | [Servos](#a/servo-basics) |
| Sensors | Measure angle, distance, colour, touch | Digital, analog or I2C port | [Sensors](#a/sensors-digital) |
| Camera | Sees tags and game pieces | USB 3.0 port | [VisionPortal](#a/visionportal-start) |
| Battery and switch | Power for everything | Switch first, then the hub | [Power](#a/power-wiring) |

## Limits you must know this season

From the BIOBUZZ manual, TU15:

- **8 motors and 8 servos** at most, counting every mechanism you use at the event (R503).
- **One** Control Hub, and no more than **one** Expansion Hub (R701).
- **One** 12 V NiMH battery from the legal list, and exactly one main power switch (R601, R603).
- The robot starts inside an **18 inch cube** (R102).

!> Only motors on the list in rule R501 are legal. Check the list before you buy a motor.

## Test it

Make a new robot and write down every device, its port and its name. Give the list to a teammate. Can they find each wire without asking you? If yes, your wiring is good enough for a match day.

## Common mistakes

- Buying a ninth motor before counting.
- Wires with no labels. In a 5 minute pit repair, labels win.
- Putting the Control Hub where you cannot reach its ports or see its light.

=== sensors-digital
title: Touch sensors and beam breaks
level: Beginner
sum: The simplest sensors: is something there, yes or no
tags: touch sensor, beam break, limit switch, digital, sensor
find: how to use a touch sensor; how to use a limit switch; how to use a beam break sensor; how do I know if a ball is inside the robot; digital channel java
related: hub-ports, lift-basics, pollen-robot, fix-sensor
src: REV digital sensors | https://docs.revrobotics.com/duo-control/sensors/digital
src: SDK sample SensorTouch.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/SensorTouch.java
---
A digital sensor gives your code one of two answers: **true** or **false**. That is enough for many jobs.

| Sensor | Says | Good for |
|---|---|---|
| Touch sensor | Is it pressed? | Finding the bottom of a lift |
| Limit switch or magnetic switch | Has the part reached this spot? | Stopping an arm before it breaks |
| Beam break | Is something blocking the light? | Counting balls in the intake |

## How it works

The sensor joins the signal wire to ground, or leaves it open. The hub pulls an open wire up to 3.3 V, so **an open wire reads true**. That is why many sensors read `false` when they are active.

## Connect it

1. Plug the sensor into a **digital** port with a 4 pin JST-PH cable.
2. Each connector carries two channels, for example 0 and 1. A REV Touch Sensor uses the **second** one, so configure port 1, 3, 5 or 7.
3. In the [robot configuration](#a/robot-config), add it under Digital Devices. Choose REV Touch Sensor, or Digital Device for a beam break.

{{img:touch-plug|A touch sensor plugged into a digital port. This photo shows an Expansion Hub. The port is the same on a Control Hub.}}

!> The hub's digital pins are made for 3.3 V. A sensor that gives 5 V needs a level shifter. Read the sensor's own page first.

## The code

```java file=IntakeSensors.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;
import com.qualcomm.robotcore.hardware.DigitalChannel;
import com.qualcomm.robotcore.hardware.TouchSensor;

@TeleOp(name = "Intake sensors", group = "Test")
public class IntakeSensors extends LinearOpMode {
    @Override
    public void runOpMode() {
        TouchSensor liftBottom = hardwareMap.get(TouchSensor.class, "lift bottom");
        DigitalChannel beam = hardwareMap.get(DigitalChannel.class, "beam");
        beam.setMode(DigitalChannel.Mode.INPUT);

        int balls = 0;
        boolean wasBlocked = false;

        waitForStart();
        while (opModeIsActive()) {
            // Many beam breaks read false when blocked. Check yours and flip this if needed.
            boolean blocked = !beam.getState();

            // Count only the moment it changes, not every loop.
            if (blocked && !wasBlocked) balls++;
            wasBlocked = blocked;

            telemetry.addData("Lift at bottom", liftBottom.isPressed());
            telemetry.addData("Beam blocked", blocked);
            telemetry.addData("Balls counted", balls);
            telemetry.update();
        }
    }
}
```

### What each part does

- `isPressed()` already handles the true and false flip for a touch sensor.
- `getState()` is the raw signal from a digital device. You decide what it means.
- `wasBlocked` remembers the last loop. Without it, one slow ball would count as fifty.

## Test it

Run it and block the beam by hand, slowly. "Beam blocked" must change straight away, and the count must go up by exactly 1.

## Common mistakes

- Wrong channel number. Port 0-1 holds two channels.
- A beam break that never changes because the two halves do not point at each other.
- Counting inside the loop with no memory of the last state.

=== sensors-color-distance
title: Colour and distance sensors
level: Intermediate
sum: Tell red from blue, and measure how far away something is
tags: color sensor, distance sensor, i2c, sensor
find: how to use a colour sensor; how to detect the colour of a ball; how to measure distance; rev color sensor v3 java; rev 2m distance sensor
related: hub-ports, sensors-digital, vision-color, fix-sensor
src: SDK sample SensorColor.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/SensorColor.java
src: SDK sample SensorREV2mDistance.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/SensorREV2mDistance.java
---
These sensors plug into an **I2C** port and send numbers, not just yes or no.

- A **colour sensor** shines light and measures what comes back. It works only when the object is very close, a few centimetres at most.
- A **distance sensor** times how long light takes to come back. It works over a much longer range.

In BIOBUZZ this matters. Rule G408 says you may not control the other alliance's NECTAR, so a sensor in the intake can tell you what you just picked up.

## Connect it

1. Use a 4 pin cable to any **I2C** port.
2. Two sensors with the same address cannot share one bus. Two REV colour sensors need two different I2C ports.
3. Bus 0 already holds the built-in IMU. It can still take another sensor, but try bus 1 to 3 first.
4. Add it in the configuration under that I2C bus.

## The code

```java file=ColorAndDistance.java
package org.firstinspires.ftc.teamcode;

import android.graphics.Color;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;
import com.qualcomm.robotcore.hardware.DistanceSensor;
import com.qualcomm.robotcore.hardware.NormalizedColorSensor;
import com.qualcomm.robotcore.hardware.NormalizedRGBA;

import org.firstinspires.ftc.robotcore.external.navigation.DistanceUnit;

@TeleOp(name = "Color and distance", group = "Test")
public class ColorAndDistance extends LinearOpMode {
    @Override
    public void runOpMode() {
        NormalizedColorSensor color = hardwareMap.get(NormalizedColorSensor.class, "intake color");
        DistanceSensor front = hardwareMap.get(DistanceSensor.class, "front distance");
        color.setGain(8);   // raise it if the numbers stay close to 0
        float[] hsv = new float[3];

        waitForStart();
        while (opModeIsActive()) {
            NormalizedRGBA c = color.getNormalizedColors();
            Color.colorToHSV(c.toColor(), hsv);

            telemetry.addData("Hue (0 to 360)", "%.0f", hsv[0]);
            telemetry.addData("Saturation", "%.2f", hsv[1]);
            telemetry.addData("Alpha (how much light)", "%.3f", c.alpha);
            telemetry.addData("Front distance (in)", "%.1f", front.getDistance(DistanceUnit.INCH));
            telemetry.update();
        }
    }
}
```

`Color.colorToHSV` is an Android function. Its hue goes from **0 to 360**. OpenCV hue goes from 0 to 179. Do not mix the two.

## Find your own numbers

1. Run the OpMode in the place where the sensor will sit on the robot.
2. Write down the hue for a POLLEN, a red NECTAR, a blue NECTAR and nothing.
3. Repeat with the room lights off and with a lamp near.
4. Pick limits halfway between the groups you measured.

> Check for "nothing there" first. With no object, the hue still shows a number, but it means nothing.

## Common mistakes

- Copying hue limits from another team. Distance, gain and light all change them.
- Reading an I2C sensor many times in one loop. Each read takes time and slows your whole robot. Read once and save the value.
- A cover or tape over the sensor window.

=== sensors-analog
title: Analog sensors and potentiometers
level: Intermediate
sum: Read a voltage and turn it into an angle that survives a restart
tags: potentiometer, analog, sensor, angle
find: how to use a potentiometer; analog input java; absolute angle of an arm; axon servo encoder
related: arm-basics, hub-ports
src: REV analog sensors | https://docs.revrobotics.com/duo-control/sensors/analog
---
An analog sensor gives a **voltage**. A potentiometer is a knob that changes voltage as it turns. Put one on an arm joint and you always know the angle, even right after power on. A motor encoder cannot do that, because it starts at 0 every time.

Some servos also give their real position on a fourth wire. That wire goes to an analog port too.

## Connect it

There are 2 analog connectors with 2 channels each, so 4 channels: 0, 1, 2 and 3. Add an **Analog Input** in the configuration on the right channel. The input reads 0 to 5 V, but the power pin gives 3.3 V, so most sensors give you 0 to 3.3 V.

## Turn voltage into degrees

Measure two positions and draw a straight line between them.

```java file=ArmAngle.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.hardware.AnalogInput;
import com.qualcomm.robotcore.util.Range;

/** Reads an arm angle from a potentiometer. Measure the four numbers on your own arm. */
public class ArmAngle {
    // Example numbers. Replace them.
    static final double VOLTS_LOW = 0.50, DEGREES_LOW = 0;
    static final double VOLTS_HIGH = 2.10, DEGREES_HIGH = 90;

    private final AnalogInput pot;

    public ArmAngle(AnalogInput pot) {
        this.pot = pot;
    }

    public double degrees() {
        return Range.scale(pot.getVoltage(), VOLTS_LOW, VOLTS_HIGH, DEGREES_LOW, DEGREES_HIGH);
    }
}
```

> A REV Potentiometer is not a perfect straight line over its full range. If you need better accuracy, measure more points, or use the formula on REV's page.

## Test it

Move the arm by hand to 0, 45 and 90 degrees. Check with a phone angle app. If the middle is wrong by more than a few degrees, add a third point.

=== imu-basics
title: The IMU: which way am I facing?
level: Beginner
sum: Set up the gyro inside the Control Hub and read the heading
tags: imu, gyro, heading, yaw
find: how to use the imu; how to get the robot heading; how to reset yaw; which way is my control hub facing; gyro java
related: imu-turn, field-centric, fix-imu
src: FTC IMU documentation | https://ftc-docs.firstinspires.org/en/latest/programming_resources/imu/imu.html
src: SDK sample SensorIMUOrthogonal.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/SensorIMUOrthogonal.java
---
IMU means inertial measurement unit. It is a small chip inside the Control Hub that feels rotation. It tells you the **heading**, also called **yaw**: how far the robot has turned.

You use it for exact turns in autonomous and for field centric driving.

## Tell it how the hub is mounted

The IMU cannot know which way you bolted the hub. You must say two things:

1. Which way does the REV **logo** face? Up, down, forward, backward, left or right.
2. Which way do the **USB ports** face?

!> If these are wrong, yaw will change when the robot tips, or not change when it turns.

## The code

```java file=ReadHeading.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.hardware.rev.RevHubOrientationOnRobot;
import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;
import com.qualcomm.robotcore.hardware.IMU;

import org.firstinspires.ftc.robotcore.external.navigation.AngleUnit;
import org.firstinspires.ftc.robotcore.external.navigation.YawPitchRollAngles;

@TeleOp(name = "Read heading", group = "Test")
public class ReadHeading extends LinearOpMode {
    @Override
    public void runOpMode() {
        IMU imu = hardwareMap.get(IMU.class, "imu");
        // Change these two lines to match your robot.
        imu.initialize(new IMU.Parameters(new RevHubOrientationOnRobot(
                RevHubOrientationOnRobot.LogoFacingDirection.UP,
                RevHubOrientationOnRobot.UsbFacingDirection.FORWARD)));

        waitForStart();
        imu.resetYaw();

        while (opModeIsActive()) {
            if (gamepad1.yWasPressed()) imu.resetYaw();
            YawPitchRollAngles a = imu.getRobotYawPitchRollAngles();
            telemetry.addData("Yaw", "%.1f", a.getYaw(AngleUnit.DEGREES));
            telemetry.addData("Pitch", "%.1f", a.getPitch(AngleUnit.DEGREES));
            telemetry.addData("Roll", "%.1f", a.getRoll(AngleUnit.DEGREES));
            telemetry.update();
        }
    }
}
```

## Test it

1. Turn the robot **left** by hand. Yaw must go **up** to about +90 for a quarter turn.
2. Tip the front up. Pitch changes and yaw should stay almost still.
3. Turn one full circle. You should come back near 0.

Yaw goes from -180 to +180. After +180 the next value is -180. Your code must handle that jump. See [IMU turns](#a/imu-turn).

## Common mistakes

- Calling `resetYaw()` in the middle of a match by accident. Field centric driving then points the wrong way.
- Reading the IMU three times in one loop. It sits on I2C, so read once and save it.
- Forgetting that yaw drifts a little over a long match.

=== encoders
title: Encoders: counting how far it moved
level: Beginner
sum: What ticks are, where the cable goes, and how to check it
tags: encoder, ticks, motor, dead wheel
find: what is an encoder; what are encoder ticks; how do I connect an encoder; ticks per revolution; through bore encoder
related: motor-encoder, auto-encoder, odometry, fix-encoder
tools: encoder-calc
src: REV encoder basics | https://docs.revrobotics.com/duo-control/programming/using-encoder-feedback
src: SDK sample ConceptMotorBulkRead.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/ConceptMotorBulkRead.java
---
An encoder counts small steps as a shaft turns. Each step is a **tick**. Count the ticks and you know how far a wheel or lift moved.

Most FTC motors have one inside, at the back. A **dead wheel** is a free-rolling wheel with an encoder and no motor. It only measures.

## How it works

The encoder has two signals, A and B, that switch on and off as the shaft turns. If A changes first, the count goes up. If B changes first, it goes down. This is called a **quadrature** encoder.

It starts at 0 when the hub turns on. It does not know where the shaft really is, only how far it has moved since then.

## Connect it

Every motor port has an encoder port with the same number. Motor 2 and encoder 2 belong together.

!> If you swap two encoder cables, RUN_TO_POSITION never sees its own motor move. It gives more and more power. Check this before you run a lift.

## Ticks to inches

```flow
Ticks -> Wheel turns: divide by ticks per turn -> Inches: multiply by 3.1416 x wheel diameter
```

{{tool:encoder-calc}}

## Read it

```java frag
DcMotorEx left = hardwareMap.get(DcMotorEx.class, "left");
left.setMode(DcMotor.RunMode.STOP_AND_RESET_ENCODER);   // count is now 0, motor is off
left.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER);      // you can still read the count

telemetry.addData("Ticks", left.getCurrentPosition());
telemetry.addData("Ticks per second", left.getVelocity());
```

## Test it

Turn the wheel by hand exactly one full turn. The count should change by about the ticks per turn on the motor's page. If it stays at 0, see [Encoder always reads 0](#a/fix-encoder).

## Good to know

- `RUN_WITHOUT_ENCODER` does **not** turn the encoder off. It only means the hub does not use it to control speed.
- Dead wheel encoders that spin fast should go in encoder ports **0 and 3**. Road Runner's docs say those two are more accurate at high speed.
- Reversing the motor in code also flips the count you read.

=== power-wiring
title: Battery, power and wiring
level: Beginner
sum: Wire the robot so it does not switch off in the middle of a match
tags: battery, wiring, power, fuse, switch, xt30, safety
find: how to connect the battery; why does my robot disconnect; how to wire an ftc robot; what wire size; how to charge the battery; strain relief
related: hub-ports, fix-disconnect, fix-battery, inspection
src: REV 12V battery best practices | https://docs.revrobotics.com/duo-control/troubleshooting-the-control-system/12v-battery-best-practices-and-troubleshooting
src: FTC robot wiring guide and rules, via the game manual page | https://ftc-docs.firstinspires.org/en/latest/manuals/game_manuals/game_manuals.html
---
Loose power wires cause many of the "our robot died" moments. Good wiring is boring, and it wins matches.

```flow
Battery: 12 V NiMH, fused -> Main switch: one only -> Control Hub: XT30 -> Expansion Hub: XT30, if you have one
```

{{img:battery-plug|Battery, then switch, then hub. Nothing goes around the switch.}}

## Rules this season (TU15)

- One legal 12 V NiMH battery (R601), with its 20 A fuse in place.
- One main switch that cuts power to everything (R603).
- The frame must **not** carry current. Nothing electrical touches it on purpose (R605).
- Use wire of the right size (R609) and the right colours for the 12 V and 5 V wires (R610). The tables are in the manual.

## Do this

1. Leave a little slack at every moving joint, then move the part by hand through its full range.
2. Tie each cable to the frame near the plug. This is **strain relief**. The tie takes the pull, not the plug.
3. Tug every connector gently. If it moves, fix it now.
4. Label both ends: "FL motor", "lift enc".
5. Keep wires away from gears, belts and sharp edges.

{{img:switch|A main switch on a small plate. Easy to reach and hard to hit by accident.}}

## Battery care

- Use a charger made for NiMH packs, set to the right current. Never leave it charging alone.
- Never plug a charger into the hub. The hub is for batteries only.
- Number your batteries. Write down the date and any problem.
- A charged pack shows more than 12 V at rest. Under load it drops, and that is normal. A pack that drops much more than your others is tired. [Test your batteries](#a/battery-test) shows how to measure it and keep a log.

## Check the voltage in code

```java frag
VoltageSensor battery = hardwareMap.voltageSensor.iterator().next();
double volts = battery.getVoltage();
telemetry.addData("Battery", "%.1f V", volts);
```

## Safety

- Switch off before you touch wires or gears.
- Wear safety glasses near a powered robot.
- Put the robot on blocks when you test wheels.
- A hot, swollen or damaged battery is finished. Tell an adult and recycle it properly.

## Match day check

- [ ] Fresh battery, strapped in so it cannot move
- [ ] Switch is easy to reach and labelled
- [ ] Tug test on XT30, motor, encoder and USB plugs
- [ ] No wire near a wheel or gear
- [ ] Driver Hub charged

=== wiring-tidy
title: Wiring you can fix in two minutes
level: Beginner
sum: Plan the paths, hold every plug and label both ends
tags: wiring, cable, zip tie, label, strain relief, electronics
find: how to wire a robot neatly; how to do cable management; cables get pulled out; how to label wires; where should the control hub go
related: power-wiring, hub-ports, fix-disconnect, fix-motor
src: Game Manual 0, wiring | https://gm0.org/en/latest/docs/power-and-electronics/wiring.html
---
Loose wires are one of the most common reasons why a robot stops. Good wiring is not about looks. It is about finding the bad plug while the next match is called.

{{gallery:wiring-good,wiring-bad}}

Same parts, same sport. Which one do you want to repair?

## Plan it first

1. Choose the place for the hubs **before** you build the mechanisms.
2. You must reach the switch, the USB ports and every plug without taking the robot apart.
3. Keep hubs away from the bottom and the edges.
4. Draw the paths of the wires on paper or in CAD.

## Build it

{{gallery:wiring-clean,wiring-board,static}}

- **Follow the frame.** Wires go along the metal, not through the air.
- **Hold each plug.** A tie about 3 cm from the plug takes the pull. This is called **strain relief**.
- **Leave a small loop** at each end, so you can plug it in again.
- **Put power and sensor wires apart** where you can.
- **Hubs on plastic or wood**, not right on the metal. It helps against static.
- **Label both ends.** Tape and a pen are enough. The [wiring plan](#a/wiring-plan) guide has a port table to copy.

## Wires that move

A lift or a turret needs wires that move with it. A **cable carrier** or a coiled cord keeps them out of the gears.

{{img:cable-carrier|The wires follow the slides inside a cable carrier.}}

Move the mechanism slowly through its whole range, with the power off. Watch the wire all the time.

## Test it

- [ ] Pull softly on every wire. Nothing moves at the plug
- [ ] Shake the robot while it is on. Nothing restarts
- [ ] Someone else finds "front left motor" in ten seconds
- [ ] Change a motor cable with a stopwatch. Under two minutes?
