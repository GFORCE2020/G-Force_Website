=== meepmeep
title: Set up MeepMeep for Road Runner 1.0
level: Intermediate
ver: MeepMeep 0.1.7 with Road Runner 1.0
sum: Watch your path on the laptop before the robot drives it
tags: meepmeep, road runner, preview, visualizer, simulator
find: how to install meepmeep; how to preview a road runner path; meepmeep not working; which meepmeep for road runner 1.0; meepmeep package does not exist
related: rr-auto, meepmeep-use, rr-old, gforce-simulator
src: MeepMeep for Road Runner 1.0 | https://github.com/acmerobotics/MeepMeep
src: MeepMeep by RH Robotics, for 0.5 style code | https://github.com/rh-robotics/MeepMeep
---
MeepMeep draws a robot on a field and plays your path. It runs on your **laptop only**. It never goes on the robot.

## Pick the right one

| Your code | Use | Library |
|---|---|---|
| Road Runner **1.0** | acmerobotics/MeepMeep | `com.acmerobotics.roadrunner:MeepMeep:0.1.7` |
| Old **0.5.x** | rh-robotics/MeepMeep | `com.github.rh-robotics:MeepMeep:v1.1.0` |

The first MeepMeep, by NoahBres, is no longer updated. The rh-robotics page replaces it. Most install trouble comes from mixing these.

## Install, for 1.0

1. In Android Studio, right click **FtcRobotController**, then **New, Module**.
2. Choose **Java or Kotlin Library**. Name it `MeepMeepTesting` and name the class the same.
3. Open `build.gradle` of the **new** module. If it says `VERSION_1_7`, change it to `VERSION_1_8`. At the bottom add:

```groovy
repositories {
    maven { url = 'https://maven.brott.dev/' }
}

dependencies {
    implementation 'com.acmerobotics.roadrunner:MeepMeep:0.1.7'
}
```

4. Sync Gradle.

## The program

```java meep file=MeepMeepTesting.java
package com.example.meepmeeptesting;

import com.acmerobotics.roadrunner.Pose2d;
import com.acmerobotics.roadrunner.Vector2d;
import com.noahbres.meepmeep.MeepMeep;
import com.noahbres.meepmeep.roadrunner.DefaultBotBuilder;
import com.noahbres.meepmeep.roadrunner.entity.RoadRunnerBotEntity;

public class MeepMeepTesting {
    public static void main(String[] args) {
        MeepMeep meepMeep = new MeepMeep(800);

        RoadRunnerBotEntity bot = new DefaultBotBuilder(meepMeep)
                // max speed, max acceleration, max turn speed, max turn acceleration, track width
                .setConstraints(50, 50, Math.PI, Math.PI, 15)
                .setDimensions(18, 18)
                .build();

        bot.runAction(bot.getDrive().actionBuilder(new Pose2d(0, 0, 0))
                .splineTo(new Vector2d(24, 24), Math.toRadians(90))
                .waitSeconds(0.5)
                .strafeTo(new Vector2d(0, 24))
                .turn(Math.toRadians(-90))
                .build());

        meepMeep.setBackground(MeepMeep.Background.FIELD_DECODE_OFFICIAL)
                .setDarkMode(true)
                .setBackgroundAlpha(0.95f)
                .addEntity(bot)
                .start();
    }
}
```

## Run it

1. Open the run menu at the top, then **Edit Configurations**.
2. Press **+** and choose **Application**. Not Android App.
3. Choose your JRE, the `MeepMeepTesting.main` classpath and the `MeepMeepTesting` class.
4. Press Run. A window opens and the robot moves.

> To send code to the robot again, change the run menu back to **TeamCode**.

## If it fails

| Problem | Fix |
|---|---|
| `package com.noahbres... does not exist` | The library line is in the wrong `build.gradle`. It goes in the MeepMeepTesting one |
| `Pose2d cannot be converted` | You mixed 0.5 and 1.0. Check the table above |
| Slow or black window | Add `System.setProperty("sun.java2d.opengl", "true");` as the first line of `main` |

=== meepmeep-use
title: Use MeepMeep well
level: Intermediate
ver: MeepMeep 0.1.7 with Road Runner 1.0
sum: Move a path to the robot, use your own field picture, and show two robots
tags: meepmeep, background, two robots, export, field image
find: how to copy a meepmeep path to my robot; how to add a biobuzz field to meepmeep; how to show two robots in meepmeep; meepmeep custom background
related: meepmeep, rr-auto, gforce-scouting
src: MeepMeep for Road Runner 1.0 | https://github.com/acmerobotics/MeepMeep
---
## Same path, two places

Only the first words change.

```java pseudo
// MeepMeep
bot.runAction(bot.getDrive().actionBuilder(start) ...path... .build());

// Robot
Actions.runBlocking(drive.actionBuilder(start) ...path... .build());
```

Copy the middle part. Motors and servos do not exist in MeepMeep, so replace them with `.waitSeconds(1)` while you draw.

## This season's field

Version 0.1.7 has fields up to DECODE. It has no BIOBUZZ picture. Download the field drawing from the FTC site, crop it to the outer walls, and load it:

```java meep file=CustomField.java
package com.example.meepmeeptesting;

import com.acmerobotics.roadrunner.Pose2d;
import com.noahbres.meepmeep.MeepMeep;
import com.noahbres.meepmeep.roadrunner.DefaultBotBuilder;
import com.noahbres.meepmeep.roadrunner.entity.RoadRunnerBotEntity;

import java.awt.Image;
import java.io.File;
import java.io.IOException;

import javax.imageio.ImageIO;

public class CustomField {
    public static void main(String[] args) throws IOException {
        // A square picture of the field, seen from above. Use your own path.
        Image field = ImageIO.read(new File("C:/ftc/biobuzz-field.png"));

        MeepMeep meepMeep = new MeepMeep(800);
        RoadRunnerBotEntity bot = new DefaultBotBuilder(meepMeep).build();
        bot.runAction(bot.getDrive().actionBuilder(new Pose2d(0, 0, 0)).lineToX(30).build());

        meepMeep.setBackground(field).setBackgroundAlpha(0.95f).addEntity(bot).start();
    }
}
```

Check it: a robot at (0, 0) must sit in the middle. Check which way +x points in your picture too. Turn the picture if needed.

## Show your partner as well

Make a second `RoadRunnerBotEntity` with its own path and call `addEntity` twice. You will see if two autos hit each other. Our [scouting app](#a/gforce-scouting) does this in a browser.

## What it cannot tell you

MeepMeep shows the **plan**. It does not know about slipping wheels, weight, battery or balls. If it looks right here and wrong on the floor, the problem is [tuning](#a/rr-tuning), not the path.
