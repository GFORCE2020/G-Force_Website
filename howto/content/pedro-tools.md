=== pedro-visualizer
title: Pedro Visualizer: draw paths in the browser
level: Beginner
ver: Pedro Pathing 3
sum: Draw a path, check it for crashes and copy the Java
tags: pedro visualizer, path, draw, export, curve, obstacles
find: how to use the pedro visualizer; how to draw a pedro path; how to export code from the visualizer; check if my path hits something; pedro path generator
related: pedro-auto, pedro-autotune, gforce-simulator, meepmeep
src: Pedro Pathing Visualizer | https://visualizer.pedropathing.com/
src: Visualizer source code | https://github.com/Pedro-Pathing/Visualizer
---
The Visualizer is a web page where you draw paths. It needs no robot and no install. Use a laptop, because it is not made for phones.

```flow
Visualizer: plan on a laptop -> Java: copy the path -> Robot: run it -> AutoTune: only for tuning
```

## Three things people mix up

| Name | What it is | Where it runs |
|---|---|---|
| Visualizer | Draws paths | Web page on a laptop |
| AutoTune | Measures your robot | Web page **on the robot** |
| Pedro Pathing | The Java library | In your code |

Drawing a path does not tune the robot. Tuning does not make a path.

## Draw your first path

1. Open the page and set the **robot size** to your real one.
2. Put the start point where your robot starts.
3. Add a path (key `W`) and drag its end point.
4. Add a **control point** (key `A`) to bend it into a curve.
5. Choose the heading type. It is the same list as in [the Java](#a/pedro-auto).
6. Press play and look at the robot's corners, not only its middle.

Other keys: `P` pen, `R` ruler, `C` pick a coordinate.

## Check for crashes

Add obstacles where walls and field parts are. The page marks where the robot touches them. Leave a few inches of space. Real robots do not follow the line perfectly.

## Take it to the robot

1. Open the code export and copy the Java.
2. Paste it in your autonomous. Compare the names with your own.
3. Check that the code is for **Pedro 3**.
4. Run the first test at low speed: `.with(Constants.foresightConfig.maxPathSpeed.at(0.4))`

> You can also paste your code in our [Simulator](#a/gforce-simulator) to see it on a 3D field.

## It looks right here but not on the robot

The Visualizer assumes a perfect robot. Check your start pose, then the [localizer](#a/odometry), then your tuning. In that order.

=== pedro-autotune
title: AutoTune: tune Pedro in the right order
level: Intermediate
ver: Pedro Pathing 3, AutoTune 1.0
sum: Drivetrain, localizer, Foresight, tests. The robot writes the numbers
tags: autotune, tuning, pedro pathing, foresight, pinpoint, localizer
find: how to tune pedro pathing; how to open autotune; what is foresight; pedro robot overshoots; pedro localizer test; autotune page does not open
related: pedro-start, pedro-auto, odometry, pid-basics
src: Pedro tuning docs | https://pedropathing.com/docs/pathing/tuning
---
AutoTune is a page on the robot. You press a button, the robot moves, and the page gives you Java to paste.

## Open it

1. Join the robot's Wi-Fi with a laptop.
2. Open `http://192.168.43.1:10158`

!> The robot drives by itself. Clear a lane of at least 4 tiles, put one hand near STOP and wear safety glasses.

## Add the tuners

The quickstart has an empty `Tuning.java` and the tuners themselves in the `pedro/procedures` folder. Fill the class like this. Change the localizer and drivetrain if yours are different.

```java pedro file=Tuning.java with=Constants.java
package org.firstinspires.ftc.teamcode.pedro;

import com.pedropathing.algorithm.Foresight;
import com.pedropathing.revhub.drivetrains.Mecanum;
import com.pedropathing.revhub.localizers.PinpointLocalizer;
import com.pedropathing.tuning.autotune.Procedure;
import com.pedropathing.tuning.autotune.Tuner;

import org.firstinspires.ftc.teamcode.pedro.procedures.ForesightTuner;
import org.firstinspires.ftc.teamcode.pedro.procedures.MecanumTuner;
import org.firstinspires.ftc.teamcode.pedro.procedures.PinpointTuner;
import org.firstinspires.ftc.teamcode.pedro.procedures.Tests;

public class Tuning {
    @Tuner
    public static Procedure mecanumTuner() {
        return new MecanumTuner();
    }

    @Tuner
    public static Procedure pinpointTuner() {
        return new PinpointTuner();
    }

    @Tuner
    public static Procedure foresightTuner() {
        return new ForesightTuner(
                hw -> new PinpointLocalizer(hw, Constants.localizerConfig),
                hw -> new Mecanum(hw, Constants.drivetrainConfig));
    }

    @Tuner
    public static Procedure tests() {
        return new Tests(
                hw -> new Mecanum(hw, Constants.drivetrainConfig),
                hw -> new PinpointLocalizer(hw, Constants.localizerConfig),
                () -> new Foresight(Constants.foresightConfig));
    }
}
```

## The order

```flow
Drivetrain -> Localizer -> Foresight -> Tests
```

After **each** one: open the Java tab, copy, paste into `Constants.java`, and build again. If you skip that, the next step uses old numbers.

### 1. Drivetrain

Finds motor names and directions. Wheels should be off the floor for the first try.

### 2. Localizer

For a Pinpoint: type its name and choose your pods. Then follow the page:

1. Push straight **forward**.
2. Push to the **left**.
3. Turn **180° to the left** on the spot. This finds the offsets.

Before you start: Pinpoint is **not** on I2C port 0, the sticker side is up, the forward pod is in the X port and the sideways pod is in the Y port.

### 3. Foresight

The robot measures top speed, slowing down and braking, forward and sideways, and then tunes the corrections. It can drift past the distance you typed. That is normal.

### 4. Tests

| Test | Good result |
|---|---|
| Odometry | Drives forward, left and turns. Says pass |
| Localization | Numbers match where you push it |
| Hold | Push the robot. It comes back and does not shake |
| Line | 48 inches, there and back, same spot every time |
| Curved | Smooth, no jump at the ends |

## Trouble

| You see | Do this |
|---|---|
| Page does not open | Is the laptop on the robot's Wi-Fi? Is the tuning library in Gradle? |
| `ForceStopException` | You pressed stop before the robot moved. Start that step again |
| FTC Dashboard stopped working | AutoTune includes Sloth. Use Pedro's Slothboard guide |
| Good yesterday, bad today | Weight, wheels or battery changed. Run the tests, then tune again |
