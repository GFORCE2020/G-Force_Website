=== apriltag-basics
title: AprilTags: range, bearing and yaw
level: Beginner
ver: SDK 12.0
sum: What a tag is, how to read one, and the change that broke old code
tags: apriltag, pose, range, bearing, yaw, tag, detection
find: what is an apriltag; how to detect apriltags; what is bearing; how to get the distance to a tag; apriltag code does not compile in sdk 12; what is a tag family
related: apriltag-biobuzz, apriltag-drive, visionportal-start, fix-apriltag
src: FTC AprilTag guide | https://ftc-docs.firstinspires.org/en/latest/apriltag/vision_portal/apriltag_intro/apriltag-intro.html
src: SDK sample ConceptAprilTag.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/ConceptAprilTag.java
---
An AprilTag is a square black and white code, a bit like a QR code. Each one holds a number, its **ID**. Because the camera knows how big the tag really is, it can work out where the tag is in 3D.

{{img:tag-live|A tag in the live view. The coloured lines show which way it faces.}}

## What you get

| Number | Meaning |
|---|---|
| `range` | Straight distance to the tag |
| `bearing` | How far to turn to face it. Left is positive |
| `elevation` | How far up or down |
| `yaw` | How much the tag itself is turned |
| `x`, `y`, `z` | Right, forward, up, from the camera |

## The code

```java file=TagReader.java
package org.firstinspires.ftc.teamcode;

import android.util.Size;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;

import org.firstinspires.ftc.robotcore.external.hardware.camera.WebcamName;
import org.firstinspires.ftc.vision.VisionPortal;
import org.firstinspires.ftc.vision.apriltag.AprilTagClusterDetection;
import org.firstinspires.ftc.vision.apriltag.AprilTagDetection;
import org.firstinspires.ftc.vision.apriltag.AprilTagProcessor;
import org.firstinspires.ftc.vision.apriltag.AprilTagSingleDetection;

@TeleOp(name = "Tag reader", group = "Vision")
public class TagReader extends LinearOpMode {
    @Override
    public void runOpMode() {
        AprilTagProcessor tags = new AprilTagProcessor.Builder().build();
        VisionPortal portal = new VisionPortal.Builder()
                .setCamera(hardwareMap.get(WebcamName.class, "Webcam 1"))
                .setCameraResolution(new Size(640, 480))
                .addProcessor(tags)
                .build();

        while (opModeInInit() || opModeIsActive()) {
            for (AprilTagDetection d : tags.getDetections()) {
                String name;
                if (d instanceof AprilTagClusterDetection) {
                    AprilTagClusterDetection c = (AprilTagClusterDetection) d;
                    name = c.metadata.name + ", " + c.percentClusterFound + "% seen";
                } else {
                    AprilTagSingleDetection s = (AprilTagSingleDetection) d;
                    name = "ID " + s.id + (s.metadata == null ? " (unknown)" : " " + s.metadata.name);
                }
                telemetry.addLine(name);
                if (d.ftcPose != null) {
                    telemetry.addLine(String.format("   range %.1f in, bearing %.1f, yaw %.1f",
                            d.ftcPose.range, d.ftcPose.bearing, d.ftcPose.yaw));
                }
            }
            telemetry.update();
            sleep(50);
        }
        portal.close();
    }
}
```

## Old code does not compile?

Since SDK 12.0, `detection.id` and `detection.metadata` are not on `AprilTagDetection` any more. There are two kinds now:

- **AprilTagSingleDetection**: one tag, with an `id`
- **AprilTagClusterDetection**: a group of tags that act as one, with a `name`

Check the type and cast it, like above.

## Good distances need a calibrated camera

The SDK knows some webcams at some sizes, for example the Logitech C270 at 640 x 480 and the C920 at several sizes. With another camera or size, you can still turn to a tag, but the range is wrong. Then you must [calibrate](#a/pollen-calibrate) and use `setLensIntrinsics`.

## Test it

Put the tag 24 inches from the **lens** and measure with a tape. Range should read about 24. Try 48 and 72 too.

=== apriltag-biobuzz
title: BIOBUZZ tags: aim at the HIVE
level: Intermediate
ver: BIOBUZZ 2026-27, SDK 12.0, TU15
sum: Four clusters that move, and how to know which CELL is up
tags: apriltag, biobuzz, hive, cell, cluster, aiming, 30, 45
find: apriltag ids in biobuzz; how to aim at the hive; which cell is up; what is an apriltag cluster; can I use biobuzz tags for localization
related: apriltag-drive, apriltag-basics, launcher, biobuzz-game
src: AprilTag Clusters tech tip | https://ftc-docs.firstinspires.org/en/latest/tech_tips/tech-tips/tech-tip-apriltag-clusters/tech-tip-apriltag-clusters.html
src: BIOBUZZ Competition Manual, section 9.9 | https://ftc-docs.firstinspires.org/en/latest/manuals/game_manuals/game_manuals.html
---
Every HIVE CELL has four tags underneath, 3.25 inches wide. The SDK joins those four into one **cluster**.

| IDs | Name in the SDK | Where |
|---|---|---|
| 30 to 33 | `RED SCORING` | Red CELL, side away from the audience |
| 34 to 37 | `RED AUDIENCE` | Red CELL, audience side |
| 38 to 41 | `BLUE AUDIENCE` | Blue CELL, audience side |
| 42 to 45 | `BLUE SCORING` | Blue CELL, side away from the audience |

## Two clever things

1. You need to see only **one** of the four tags. More tags make it steadier.
2. The position you get is the middle of the CELL **opening**, not the tag. So you aim where the ball must go in.

{{img:cell-detected|A real BIOBUZZ CELL found by the SDK. The marker sits in the middle of the opening, not on the tags.}}

## Which CELL can I score in?

The HIVE swings, so one CELL is up and the other is down. FTC's tech tip gives two checks:

1. The name starts with your colour: `R` or `B`.
2. The **roll** is between -90 and 90. Then the cluster is the right way up, and that CELL is the one that points up.

```java file=HiveFinder.java with=Alliance.java
package org.firstinspires.ftc.teamcode;

import org.firstinspires.ftc.vision.apriltag.AprilTagClusterDetection;
import org.firstinspires.ftc.vision.apriltag.AprilTagDetection;
import org.firstinspires.ftc.vision.apriltag.AprilTagProcessor;

/** Finds our own HIVE CELL that points up. Returns null if we cannot see one. */
public class HiveFinder {
    public static AprilTagClusterDetection find(AprilTagProcessor tags, Alliance us) {
        String letter = us == Alliance.RED ? "R" : "B";
        AprilTagClusterDetection best = null;

        for (AprilTagDetection d : tags.getDetections()) {
            if (!(d instanceof AprilTagClusterDetection) || d.ftcPose == null) continue;
            AprilTagClusterDetection c = (AprilTagClusterDetection) d;
            if (!c.metadata.name.startsWith(letter)) continue;      // not our colour
            if (Math.abs(c.ftcPose.roll) >= 90) continue;           // this CELL points down
            if (best == null || c.percentClusterFound > best.percentClusterFound) best = c;
        }
        return best;
    }
}
```

The roll check assumes that the camera looks the same way as your launcher shoots.

{{img:cell-telemetry|Two clusters at once. RED SCORING has a roll of 159, so it points down. RED AUDIENCE has a roll near -20, so that is the one to aim at.}}

!> **Do not use these tags to find your place on the field.** They move when the HIVE tips. The SDK release notes say they are not suitable for field localization. Use [odometry](#a/odometry) for that.

## Test it

1. Print a cluster from FTC's playing field resources, or use a real HIVE.
2. Turn it upside down. `find` must return null.
3. Show the other colour. It must return null too.

=== apriltag-drive
title: Turn and drive to a tag
level: Intermediate
ver: SDK 12.0
sum: Hold a button and the robot faces the target at the right distance
tags: apriltag, align, auto aim, teleop, drive to tag
find: how to drive to an apriltag; how to auto aim at the hive; how to align with an apriltag; robot shakes when aiming
related: apriltag-biobuzz, mecanum-teleop, pid-basics, launcher
src: SDK sample RobotAutoDriveToAprilTagOmni.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/RobotAutoDriveToAprilTagOmni.java
---
The driver holds the left bumper. The code turns the robot to the CELL. The driver still controls everything else.

```java file=AimTeleOp.java with=MecanumBase.java,HiveFinder.java,Alliance.java,CameraSettings.java
package org.firstinspires.ftc.teamcode;

import android.util.Size;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;
import com.qualcomm.robotcore.util.Range;

import org.firstinspires.ftc.robotcore.external.hardware.camera.WebcamName;
import org.firstinspires.ftc.vision.VisionPortal;
import org.firstinspires.ftc.vision.apriltag.AprilTagClusterDetection;
import org.firstinspires.ftc.vision.apriltag.AprilTagProcessor;

@TeleOp(name = "Aim at the HIVE", group = "Match")
public class AimTeleOp extends LinearOpMode {
    // Starting numbers. Tune them on your robot.
    static final double TURN_GAIN = 0.015;
    static final double RANGE_GAIN = 0.02;
    static final double WANTED_RANGE = 48;      // inches, from your own launcher tests

    @Override
    public void runOpMode() {
        MecanumBase base = new MecanumBase(hardwareMap);
        AprilTagProcessor tags = new AprilTagProcessor.Builder().build();
        VisionPortal portal = new VisionPortal.Builder()
                .setCamera(hardwareMap.get(WebcamName.class, "Webcam 1"))
                .setCameraResolution(new Size(640, 480))
                .addProcessor(tags)
                .build();
        CameraSettings.apply(this, portal, 6, 250, 4600);   // short exposure, less blur

        Alliance us = Alliance.RED;
        while (opModeInInit()) {
            if (gamepad1.xWasPressed()) us = Alliance.BLUE;
            if (gamepad1.bWasPressed()) us = Alliance.RED;
            telemetry.addData("Alliance (X blue, B red)", us);
            telemetry.update();
        }

        while (opModeIsActive()) {
            double forward = -gamepad1.left_stick_y;
            double right = gamepad1.left_stick_x;
            double turn = gamepad1.right_stick_x;
            AprilTagClusterDetection cell = HiveFinder.find(tags, us);

            if (gamepad1.left_bumper && cell != null) {
                // bearing is positive to the left, turn is positive to the right
                turn = Range.clip(-cell.ftcPose.bearing * TURN_GAIN, -0.3, 0.3);
                // Distance help only when the driver leaves the stick alone
                if (Math.abs(forward) < 0.1) {
                    forward = Range.clip(
                            (cell.ftcPose.range - WANTED_RANGE) * RANGE_GAIN, -0.4, 0.4);
                }
            }
            base.drive(forward, right, turn);

            telemetry.addData("Our CELL", cell == null ? "not seen"
                    : String.format("%.0f in, %.1f deg", cell.ftcPose.range, cell.ftcPose.bearing));
            telemetry.update();
        }
        base.stop();
        portal.close();
    }
}
```

If your camera looks backwards, or your launcher is at the back, change the sign of `forward`.

## Tune it

1. Set `RANGE_GAIN` to 0. Tune the turn first.
2. Raise `TURN_GAIN` until it swings past, then go down by a third.
3. Add the range.

## If it shakes

- Gain is too high.
- The picture comes late. Fewer pixels or a shorter exposure help.
- Aim once and then use the IMU to hold the angle. The IMU is much faster than a camera.

> Aiming at the CELL is not scoring. The ball still needs the right speed and angle. See [launchers](#a/launcher).
