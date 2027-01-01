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

A full counter for balls in and out, which stops at four: [count the balls](#a/sensor-count).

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
2. Two sensors with the same address cannot share one bus. Two REV colour sensors need two different I2C ports. The REV Color Sensor V3 and the REV 2m Distance Sensor also have the same address.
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

Ready for the next step? [Sort balls by colour](#a/sensor-sort) and [line up with a wall](#a/sensor-wall).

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
src: REV 12V Slim Battery, charge rate | https://www.revrobotics.com/rev-31-1302/
src: BIOBUZZ Competition Manual TU16, section 12.6 and E511 | https://ftc-resources.firstinspires.org/ftc/game/manual
src: FTC robot wiring guide and rules, via the game manual page | https://ftc-docs.firstinspires.org/en/latest/manuals/game_manuals/game_manuals.html
---
Loose power wires cause many of the "our robot died" moments. Good wiring is boring, and it wins matches.

```flow
Battery: 12 V NiMH, fused -> Main switch: one only -> Control Hub: XT30 -> Expansion Hub: XT30, if you have one
```

{{img:battery-plug|Battery, then switch, then hub. Nothing goes around the switch.}}

## Rules this season (TU16)

- One legal 12 V NiMH battery (R601), with its 20 A fuse in place.
- One main switch that cuts power to everything (R603).
- The frame must **not** carry current. Nothing electrical touches it on purpose (R605).
- Use wire of the right size (R609) and the right colours (R610), see below.

### Wire size (R609, table 12-8)

A **smaller** AWG number is a **thicker** wire. Thicker than the minimum is fine.

| Wire for | At least |
|---|---|
| Main battery power, motors, anything on an 11 to 20 A fuse | **18 AWG** (1 mm²) |
| REV Core Hex and TETRIX MAX motors, servos, LEDs, anything on a fuse of 10 A or less | **22 AWG** (0.5 mm²) |
| Signals of 1 A or less: encoders, I2C, digital, analog, RS485 | **28 AWG** (0.08 mm²) |

Wires that came with a legal part are fine as they are. Two thin wires side by side do **not** count as one thick wire.

### Wire colours (R610)

These are for the 12 V main power and the 5 V auxiliary power, over the full length of the wire:

| Wire | Allowed colours |
|---|---|
| Plus | Red, yellow, white, brown, or black **with a stripe** |
| Minus | Black or blue |

Motor wires, sensor wires, servo cables and the original wires of a legal part may have other colours.

## Do this

1. Leave a little slack at every moving joint, then move the part by hand through its full range.
2. Tie each cable to the frame near the plug. This is **strain relief**. The tie takes the pull, not the plug.
3. Tug every connector gently. If it moves, fix it now.
4. Label both ends: "FL motor", "lift enc".
5. Keep wires away from gears, belts and sharp edges.

{{img:switch|A main switch on a small plate. Easy to reach and hard to hit by accident.}}

## Battery care

- Use a charger made for NiMH packs. Never leave it charging alone.
- **REV 12 V Slim Battery:** REV recommends 1.8 A or 2.0 A, and never more than **3.0 A**. On the REV charger, set the switch to **1.8 A**. It may come set to 0.9 A.
- Another battery: use the number on its label or from its maker. At an event, no charger may give more than 3 A for each channel (E511).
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
=== sensor-choose
title: Choose the right sensor
level: Beginner
ver: TU15
sum: Start with the question your robot must answer, then pick the simplest sensor
tags: sensor, choose, distance, touch, beam break, color, encoder, ports
find: which sensor should I use; best sensor for ftc; what sensors do we need; touch sensor or magnetic switch; distance sensor or beam break; how many sensors can I connect
related: sensors-digital, sensors-color-distance, sensors-analog, encoders, i2c-problems
src: REV Touch Sensor specifications | https://docs.revrobotics.com/rev-crossover-products/sensors/touch-sensor/specs
src: REV Magnetic Limit Switch specifications | https://docs.revrobotics.com/rev-crossover-products/sensors/magnetic-limit-switch/specs
src: REV Color Sensor V3, application examples | https://docs.revrobotics.com/rev-crossover-products/sensors/color-sensor/application-examples
src: REV 2m Distance Sensor specifications | https://docs.revrobotics.com/rev-crossover-products/sensors/2m-distance/specs
src: goBILDA Laser Distance Sensor | https://www.gobilda.com/laser-distance-sensor-1m-range-3-3-5v-digital-or-analog-output/
src: Adafruit IR break beam sensor | https://www.adafruit.com/product/2168
---
Do not start with "we want a sensor". Start with a **question** that the robot must answer.

## From question to sensor

| The robot asks | Simplest sensor | Port |
|---|---|---|
| How far did this motor turn? | [Encoder](#a/encoders), already in the motor | Encoder |
| Is the lift at the bottom? | [Touch or magnetic switch](#a/sensor-homing) | Digital |
| What is the arm's angle at power on? | [Potentiometer](#a/sensors-analog) | Analog |
| Did a ball go past? | [Beam break](#a/sensor-count) | Digital |
| What colour is this ball? | [Colour sensor](#a/sensor-sort), very close | I2C |
| How far is the wall? | [Distance sensor](#a/sensor-wall) | I2C or analog |
| Which way do we face? | [IMU](#a/imu-basics), already in the Control Hub | Built in |
| Where are we on the field? | [Dead wheels](#a/odometry) or [AprilTags](#a/apriltag-basics) | Encoder, I2C or camera |
| Where is the next ball? | [Camera](#a/pollen-overview) | USB |

Look at the top first. An encoder and a switch solve more problems than a camera, and they fail less.

## What the makers say

| Sensor | Range | Good to know |
|---|---|---|
| REV Touch Sensor | Contact | Only works on the odd channels: 1, 3, 5, 7 |
| REV Magnetic Limit Switch | About 10 mm from the top, 5 mm from the side | No contact. Switches off 5 mm later than on |
| Adafruit break beam, 5 mm | About 50 cm | Two halves that must face each other |
| goBILDA laser, digital mode | 25 to 264 mm, set with a screw | One side only, no second half |
| goBILDA laser, analog mode | Up to 1 m | Voltage grows with the distance |
| REV Color Sensor V3 | Colour best within 2 cm | Also sees "something is near", 1 to 10 cm |
| REV 2m Distance Sensor | 5 to 200 cm | Sees a wide cone of 25° |

!> The REV Color Sensor V3 and the REV 2m Distance Sensor have the **same I2C address**. Put them on two different I2C ports. More: [I2C problems](#a/i2c-problems).

## Do you have a port?

One hub has 8 digital channels, 4 analog channels and 4 I2C ports. An Expansion Hub gives you the same again. Write them into your [wiring plan](#a/wiring-plan).

## Three questions before you add one

1. **What will the code do with it?** No answer means no sensor.
2. **What happens when it breaks?** The robot must still drive and score. Add a timeout or a button for the driver.
3. **Can it be hit, get dirty or see bright light?** Put it inside, behind a plate.

Digital and analog values come with the normal read of the hub. Each I2C read costs extra time in your loop, so read such a sensor only when you need it.

## Test it

Show the value on the Driver Hub for a whole practice match. If nobody can say what the number should be, you do not need this sensor yet.

## Common mistakes

- A camera for a job that a switch can do.
- Two sensors for one answer, and no rule for when they disagree.
- A sensor added the week before the event.

=== sensor-homing
title: Limit switches and homing, step by step
level: Intermediate
ver: TU15, SDK 12.0
sum: Mount the switch, check it by hand, and touch it twice for an exact zero
tags: limit switch, homing, zero, touch sensor, magnetic limit switch, lift, arm
find: how to home a lift; how to use a limit switch on a lift; how to home a mechanism; how to reset the encoder at the bottom; where to put a limit switch; magnetic limit switch java; lift height is wrong every match
related: lift-basics, sensors-digital, motor-current, motor-encoder
src: REV Touch Sensor, application examples | https://docs.revrobotics.com/rev-crossover-products/sensors/touch-sensor/application-examples
src: REV Magnetic Limit Switch, application examples | https://docs.revrobotics.com/rev-crossover-products/sensors/magnetic-limit-switch/application-examples
src: BIOBUZZ Competition Manual TU15, R102 and R105 | https://ftc-resources.firstinspires.org/ftc/game/manual
---
An encoder only knows how far it moved, not where it is. **Homing** means: drive to a place that you know, and call it zero.

## What you need

- A touch sensor or a magnetic limit switch, and a 4-pin sensor cable
- A bracket that does not bend
- A strong **hard stop** next to the switch

## 1. Mount it

{{fig:se-home}}

- The metal hard stop takes the force. The switch only looks. Set it so that it switches a few millimetres **before** the stop.
- The part must come straight at the button. If it can twist, it may miss.
- Magnetic: glue the magnet to the moving part. REV gives about 10 mm of distance from the top and 5 mm from the side. Test yours.

!> A switch and code do not replace a hard stop. R105 says that the robot must fit its size limits **without the help of software**.

## 2. Connect it

Digital port, configured as **REV Touch Sensor**. REV says to use this type for the magnetic switch too. The touch sensor works only on channels 1, 3, 5 and 7.

## 3. Check it by hand, motor off

Run [`IntakeSensors.java`](#code/IntakeSensors.java) and press the switch with a finger.

- [ ] It changes at once
- [ ] The light on the REV Touch Sensor turns on
- [ ] Unplug the cable. What does it show?

The last one is important. With no cable, it says **not pressed**. So a broken cable looks the same as "not there yet". That is why the code needs a timeout.

## 4. Touch it twice

If the lift hits the switch fast, it stops a bit late, and zero is a bit different each time. So go down fast, move up a little, and come back slowly.

```java file=TwoTouchHoming.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.hardware.DcMotor;
import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.hardware.TouchSensor;
import com.qualcomm.robotcore.util.ElapsedTime;

/** Fast to the switch, back off, slowly to the switch again. Call update() in every loop. */
public class TwoTouchHoming {
    // Example numbers. Minus is toward the switch here. Check yours first.
    static final double FAST = -0.35, SLOW = -0.12, BACK = 0.25;
    static final double BACK_SECONDS = 0.25;
    static final double TIMEOUT = 3.0;

    public enum State { FAST_IN, BACK_OFF, SLOW_IN, HOME, FAILED }

    private final DcMotorEx motor;
    private final TouchSensor bottom;
    private final ElapsedTime total = new ElapsedTime();
    private final ElapsedTime step = new ElapsedTime();
    private State state = State.FAILED;

    public TwoTouchHoming(DcMotorEx motor, TouchSensor bottom) {
        this.motor = motor;
        this.bottom = bottom;
    }

    /** Call once, after START. */
    public void start() {
        motor.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.BRAKE);
        motor.setMode(DcMotor.RunMode.RUN_WITHOUT_ENCODER);
        total.reset();
        go(bottom.isPressed() ? State.BACK_OFF : State.FAST_IN);
    }

    private void go(State next) {
        state = next;
        step.reset();
    }

    public State update() {
        if (state == State.HOME || state == State.FAILED) return state;
        if (total.seconds() > TIMEOUT) {       // cable off, string broken, stuck
            motor.setPower(0);
            go(State.FAILED);
            return state;
        }
        switch (state) {
            case FAST_IN:
                motor.setPower(FAST);
                if (bottom.isPressed()) go(State.BACK_OFF);
                break;
            case BACK_OFF:
                motor.setPower(BACK);
                if (step.seconds() > BACK_SECONDS) {
                    // still pressed after moving away: the switch is stuck
                    if (bottom.isPressed()) { motor.setPower(0); go(State.FAILED); }
                    else go(State.SLOW_IN);
                }
                break;
            case SLOW_IN:
                motor.setPower(SLOW);
                if (bottom.isPressed()) {
                    motor.setPower(0);
                    motor.setMode(DcMotor.RunMode.STOP_AND_RESET_ENCODER);  // set the next mode yourself
                    go(State.HOME);
                }
                break;
            default:
                break;
        }
        return state;
    }
}
```

After `HOME`, your lift class can go to heights, like [`HomingLift.java`](#code/HomingLift.java) in the [lift guide](#a/lift-basics).

## 5. Use it in a match

- The robot may not move before START. Home at the **start** of AUTO, or start with the lift down.
- Reset again each time the lift comes down and touches the switch. Small errors then never add up.
- `FAILED`? Let the driver move the lift slowly with a stick, and show a clear message.

## Test it

!> Wheels off the ground, hands away from the lift. One person holds the STOP button.

- [ ] Home ten times from different heights. Measure the height each time
- [ ] Start with the switch already pressed
- [ ] Pull the cable of the switch: the motor must stop by itself
- [ ] Full battery and low battery

## Common mistakes

- The switch **is** the hard stop. It breaks in the first week.
- Wrong direction. The lift drives up at full speed and never finds the switch. Test at low power.
- Even channel for the touch sensor. It never changes.

=== sensor-wall
title: Line up with a wall using two distance sensors
level: Advanced
ver: SDK 12.0
sum: Two sensors give you the distance and the angle to the wall
tags: distance sensor, wall, alignment, align, angle, 2m distance sensor
find: how to align with the wall; how to drive to a distance from the wall; distance sensor java example; how to square up to a wall; how to use two distance sensors
related: sensors-color-distance, i2c-problems, mecanum-drive, pid-basics
src: REV 2m Distance Sensor specifications | https://docs.revrobotics.com/rev-crossover-products/sensors/2m-distance/specs
src: REV 2m Distance Sensor, application examples | https://docs.revrobotics.com/rev-crossover-products/sensors/2m-distance/application-examples
src: SDK sample SensorREV2mDistance.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/SensorREV2mDistance.java
---
One distance sensor tells you how far the wall is. Two of them, side by side, also tell you if you stand **straight**.

{{fig:se-wall}}

## Is it the right tool?

- Good for the last bit: stop 6 inches from a wall, or drive along it.
- Not good for the whole field. Other robots stand in the way. Use [odometry](#a/odometry) or [AprilTags](#a/apriltag-basics) there.
- The cheapest way of all: drive softly against the wall. The wall makes you straight. No sensor needed.

## What the sensor can do

REV gives 5 to 200 cm, and the FTC app uses the normal profile, which REV rates for 120 cm. Dark things are seen from less far. It looks in a cone of 25°, so at 1 m it sees a spot of about 44 cm. It then also sees the floor, a ball or a robot next to the target.

!> Many field walls are clear plastic. Light can go through it. Test on a **real** wall before you trust any number.

## Mount and connect

1. Both sensors on the same side, at the same height, as far apart as you can. Measure the distance between them.
2. Look straight ahead. High enough that they do not see the floor or balls.
3. Not closer than 5 cm to the front edge of the robot. Put them a bit back.
4. Two sensors with one address: use **two different I2C ports**.

## The two sums

- `angle = atan2(right - left, distance between the sensors)`
- `distance = middle of both x cos(angle)`

Example: left 20 cm, right 24 cm, sensors 25 cm apart. Angle = atan2(4, 25) = about 9°. Distance = 22 x 0.99 = about 21.7 cm.

## The code

```java file=WallAlign.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.hardware.DistanceSensor;
import com.qualcomm.robotcore.hardware.HardwareMap;
import com.qualcomm.robotcore.util.Range;

import org.firstinspires.ftc.robotcore.external.navigation.DistanceUnit;

/** Distance and angle to a wall from two sensors. Call update() in every loop. */
public class WallAlign {
    static final double BETWEEN = 25.0;             // cm between the two sensors, measured
    static final double MIN = 5, MAX = 100;         // cm that we trust
    static final double KP_DRIVE = 0.02;            // power for each cm, tune it
    static final double KP_TURN = 0.015;            // power for each degree, tune it
    static final double MAX_POWER = 0.35;

    private final DistanceSensor left, right;
    private double l = Double.NaN, r = Double.NaN;  // no reading yet
    private boolean readLeft;

    public WallAlign(HardwareMap hw) {
        left = hw.get(DistanceSensor.class, "wall left");
        right = hw.get(DistanceSensor.class, "wall right");
    }

    /** Reads one sensor in each loop, because each I2C read takes time. */
    public void update() {
        readLeft = !readLeft;
        if (readLeft) l = check(left.getDistance(DistanceUnit.CM));
        else r = check(right.getDistance(DistanceUnit.CM));
    }

    private static double check(double cm) {
        return cm >= MIN && cm <= MAX ? cm : Double.NaN;
    }

    /** False when one of them sees nothing useful. Then do not use the numbers. */
    public boolean isValid() {
        return !Double.isNaN(l) && !Double.isNaN(r);
    }

    /** Degrees. Plus means that the robot is turned to the right. */
    public double angle() {
        return Math.toDegrees(Math.atan2(r - l, BETWEEN));
    }

    public double distance() {
        return (l + r) / 2 * Math.cos(Math.toRadians(angle()));
    }

    /** Power to drive forward (plus) or back. */
    public double drivePower(double targetCm) {
        if (!isValid()) return 0;
        return Range.clip((distance() - targetCm) * KP_DRIVE, -MAX_POWER, MAX_POWER);
    }

    /** Power to turn. Plus is to the right. */
    public double turnPower() {
        if (!isValid()) return 0;
        return Range.clip(-angle() * KP_TURN, -MAX_POWER, MAX_POWER);
    }
}
```

Give the two powers to your [mecanum code](#a/mecanum-teleop) as forward and turn, and let the driver keep the sideways stick:

```java pseudo
wall.update();
if (gamepad1.right_bumper && wall.isValid()) drive(wall.drivePower(15), gamepad1.left_stick_x, wall.turnPower());
else drive(stickForward, stickSide, stickTurn);
```

## Test it

!> First with the wheels off the ground, then slowly with a hand on STOP.

1. Do not drive. Push the robot to 20, 40 and 60 cm and compare with a tape measure.
2. Turn it 10° by hand. The angle must be about 10, with a plus to the right.
3. Hold a piece of card at the left of the robot. Which wheels move? It must turn the right way.
4. Now let it drive, at low power.

## Common mistakes

- Wrong sign. The robot turns away from the wall faster and faster.
- No check for bad numbers. A sensor that sees nothing gives a very big distance, and the robot drives off.
- Both sensors on one bus. You get nonsense from both.

=== sensor-sort
title: Know the colour of a ball and sort it
level: Advanced
ver: TU15, SDK 12.0
sum: Check distance first, compare the hue with your own numbers, and ask three times
tags: color sensor, sort, hue, nectar, pollen, indexer, colour
find: how to sort balls by colour; how to detect red or blue ball; color sensor sorting java; how to know which ball is in the intake; reject the wrong colour
related: sensors-color-distance, sensor-count, transfer, i2c-problems
src: BIOBUZZ Competition Manual TU15, G408 and section 9.8 | https://ftc-resources.firstinspires.org/ftc/game/manual
src: REV Color Sensor V3, application examples | https://docs.revrobotics.com/rev-crossover-products/sensors/color-sensor/application-examples
src: SDK sample SensorColor.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/SensorColor.java
---
In BIOBUZZ there are three kinds of balls: yellow POLLEN, red NECTAR and blue NECTAR. A colour sensor in the robot can tell them apart.

## Read the rule first

You may not control the other alliance's NECTAR (G408). The manual says that doing it again and again can count as **on purpose**, even if your robot sorts such a ball out and gives it back by itself.

So a sorter is the second line of defence. The first line is to not pick it up: a good driver, and a [camera](#a/pollen-overview) if you have one.

## Three steps to a safe answer

```flow
Near: is something there? -> Hue: which group is closest? -> Again: three times the same?
```

1. **Near.** With no ball, the sensor still gives a hue, but it means nothing. So check the distance first.
2. **Hue.** Compare with the hues that **you** measured.
3. **Again.** A ball that rolls gives a wrong value now and then. Wait for three in a row.

## Mount it

- REV says that colour works best within **2 cm** of the target. Put it where the ball is pressed against a wall.
- Turn the small light on the sensor **on**. Keep daylight away with a dark cover.
- Leave the window free. A scratched clear plate in front changes the colour.
- NECTAR is bigger than POLLEN (3.6 in and 2.8 in), so the distance is not the same for both.

## Measure your own hues

There are no official numbers. Use [`ColorAndDistance.java`](#code/ColorAndDistance.java) and write down 10 values for each ball, at the place where the sensor sits.

| Ball | Hue 1 | Hue 2 | ... | Middle |
|---|---|---|---|---|
| POLLEN | | | | |
| Red NECTAR | | | | |
| Blue NECTAR | | | | |

> Red sits at **both** ends of the hue circle, near 0 and near 360. A simple "less than 20" misses half of it. The code below measures around the circle.

## The code

```java file=BallColor.java
package org.firstinspires.ftc.teamcode;

import android.graphics.Color;

import com.qualcomm.robotcore.hardware.DistanceSensor;
import com.qualcomm.robotcore.hardware.HardwareMap;
import com.qualcomm.robotcore.hardware.NormalizedColorSensor;

import org.firstinspires.ftc.robotcore.external.navigation.DistanceUnit;

/** Says which ball is in front of the sensor. Call update() in every loop while the intake runs. */
public class BallColor {
    public enum Ball { NONE, POLLEN, RED, BLUE, UNSURE }

    // Example numbers. Replace all of them with the ones you measured on your robot.
    static final double POLLEN_HUE = 70, RED_HUE = 15, BLUE_HUE = 215;
    static final double MAX_DIFFERENCE = 25;   // further away than this: we are not sure
    static final double NEAR_CM = 4.0;
    static final int SAME_IN_A_ROW = 3;

    private final NormalizedColorSensor color;
    private final DistanceSensor near;
    private final float[] hsv = new float[3];
    private Ball last = Ball.NONE, sure = Ball.NONE;
    private int count;

    public BallColor(HardwareMap hw) {
        color = hw.get(NormalizedColorSensor.class, "ball color");
        near = (DistanceSensor) color;         // works with the REV Color Sensor V3
        color.setGain(8);                      // the same gain as when you measured
    }

    public Ball update() {
        Ball now = look();
        count = now == last ? count + 1 : 1;
        last = now;
        if (count >= SAME_IN_A_ROW) sure = now;
        return sure;
    }

    private Ball look() {
        // "not smaller" also catches a reading that is not a number
        if (!(near.getDistance(DistanceUnit.CM) < NEAR_CM)) return Ball.NONE;

        Color.colorToHSV(color.getNormalizedColors().toColor(), hsv);
        double p = around(hsv[0], POLLEN_HUE);
        double r = around(hsv[0], RED_HUE);
        double b = around(hsv[0], BLUE_HUE);
        double best = Math.min(p, Math.min(r, b));

        if (best > MAX_DIFFERENCE) return Ball.UNSURE;
        if (best == p) return Ball.POLLEN;
        return best == r ? Ball.RED : Ball.BLUE;
    }

    /** Distance between two hues on a circle of 360 degrees. 350 and 10 are 20 apart. */
    static double around(double a, double b) {
        double d = Math.abs(a - b) % 360;
        return d > 180 ? 360 - d : d;
    }
}
```

## Send it the right way

A small gate with a fast [servo](#a/servo-choose) can guide the ball left or right. The gate must be there **before** the ball.

`time you have = way from sensor to gate / speed of the ball`

Example: 10 cm at 50 cm each second is 0.2 s. The three readings and the servo must fit into that. Too short? Move the sensor further forward, or slow the belt.

What if it says `UNSURE`? Choose now, not in the match. For most robots, treating it like POLLEN is fine. Tell the driver with a light or a rumble.

## Test it

- [ ] 20 of each kind, one at a time. Write a table: what it was, and what the robot said
- [ ] The same with the hall lights on and off
- [ ] Balls with scratches and dirt
- [ ] At full intake speed, not by hand
- [ ] No ball at all for one minute: it must stay at NONE

## Common mistakes

- Numbers copied from this page. They are made up as an example.
- Gain changed after you measured.
- The colour sensor on the same I2C port as a REV 2m Distance Sensor. They have the same address.

=== sensor-count
title: Count the balls in the robot
level: Intermediate
ver: TU15, SDK 12.0
sum: One sensor in, one sensor out, and an intake that stops at four
tags: count, beam break, counter, limit, four, pollen, intake
find: how to count balls in the robot; how to stop the intake at 4 balls; ball counter java; beam break counting; how to not hold more than 4; counter is wrong
related: sensors-digital, intake, transfer, sensor-sort
src: BIOBUZZ Competition Manual TU15, G407 | https://ftc-resources.firstinspires.org/ftc/game/manual
src: Adafruit IR break beam sensor | https://www.adafruit.com/product/2168
src: goBILDA Laser Distance Sensor | https://www.gobilda.com/laser-distance-sensor-1m-range-3-3-5v-digital-or-analog-output/
---
You may control at most **4** balls at a time (G407). In a loud match the driver cannot count. The robot can.

## Two ways

| Way | Good | Hard |
|---|---|---|
| **In and out**: one sensor at each end | Two sensors for any path | One missed ball makes it wrong until you reset |
| **One for each place**: four places, four sensors | Always right, also after a crash | Needs balls that stop in fixed places |

Does your robot hold balls in a row, with fixed places? Take the second way. If not, take the first.

## Where to put the beam

{{fig:se-count}}

Two balls that touch look like **one long ball** if the beam goes through their middle. Near the edge there is always a gap between round balls. So put the beam a bit above or below the middle, and test it with POLLEN and with NECTAR.

Better still: let the second roller run faster than the first. Then the balls pull apart.

## Connect it

- An Adafruit beam works from 3.3 V. The hub's digital port already pulls the wire up, so you do not need the extra resistor. It reads **false** when blocked.
- The goBILDA laser in digital mode needs no second half. Its signal goes **high** when it sees something, so it reads **true**.
- Check what yours does before you write code.

## The code

```java file=BallCounter.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.hardware.DigitalChannel;
import com.qualcomm.robotcore.hardware.HardwareMap;
import com.qualcomm.robotcore.util.ElapsedTime;
import com.qualcomm.robotcore.util.Range;

/** Counts balls that go in and out. Call update() in every loop. */
public class BallCounter {
    static final int MAX = 4;                       // G407
    static final boolean BLOCKED = false;           // what getState() gives with a ball there
    static final double MIN_GAP = 0.05;             // seconds, shorter changes are noise

    /** One beam. ballPassed() is true once for each ball, when its end has gone past. */
    private static class Beam {
        final DigitalChannel sensor;
        final ElapsedTime sinceChange = new ElapsedTime();
        boolean was;

        Beam(DigitalChannel sensor) {
            this.sensor = sensor;
            sensor.setMode(DigitalChannel.Mode.INPUT);
            was = isBlocked();
        }

        boolean isBlocked() {
            return sensor.getState() == BLOCKED;
        }

        boolean ballPassed() {
            boolean now = isBlocked();
            if (now == was || sinceChange.seconds() < MIN_GAP) return false;
            was = now;
            sinceChange.reset();
            return !now;                            // it was blocked and is free again
        }
    }

    private final Beam in, out;
    private int count;

    public BallCounter(HardwareMap hw, int preload) {
        in = new Beam(hw.get(DigitalChannel.class, "beam in"));
        out = new Beam(hw.get(DigitalChannel.class, "beam out"));
        count = Range.clip(preload, 0, MAX);
    }

    /** intakeForward: false while you spit balls out through the front. */
    public void update(boolean intakeForward) {
        if (in.ballPassed()) count += intakeForward ? 1 : -1;
        if (out.ballPassed()) count--;
        count = Math.max(count, 0);
    }

    public int count() {
        return count;
    }

    public boolean isFull() {
        return count >= MAX;
    }

    /** For a button: the driver looks into the robot and corrects the number. */
    public void set(int balls) {
        count = Range.clip(balls, 0, MAX);
    }
}
```

The count can go to 5 on purpose. Then you know that you took one too many and must let it out.

## Use it

```java pseudo
balls.update(intakePower >= 0);
if (balls.isFull() && intakePower > 0) intakePower = 0;   // stop at four
if (balls.count() > 4) intakePower = -0.5;                // one too many: out again
if (gamepad2.backWasPressed()) balls.set(0);              // the driver sees an empty robot
```

A ball may already be halfway in when the intake stops. A small gate, or turning out slowly when you are full, keeps number five outside.

## Tell the driver

- `gamepad1.rumble(300)` when the count reaches 4
- The number in large text on the Driver Hub
- A light on the robot, if you have one

## Test it

- [ ] 4 in, 4 out, ten times. Is it 0 at the end each time?
- [ ] Two balls that touch
- [ ] A ball that goes half in and comes out again
- [ ] Both sizes of ball
- [ ] Drive hard with 3 balls inside: the number must not change

## Common mistakes

- Counting while it is blocked, and not when it changes. One ball counts as fifty.
- No reset button. One mistake and the rest of the match is wrong.
- Forgetting the balls that you start with.
