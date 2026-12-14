=== limelight-start
title: Set up the Limelight 3A
level: Beginner
ver: Limelight 3A, SDK 12.0
sum: Mount it, plug it in, open its page and add it to the configuration
tags: limelight, setup, pipeline, usb, configuration, web interface
find: how to set up a limelight; how to connect the limelight to the control hub; how to open the limelight web page; what is a pipeline; limelight not found
related: limelight-java, limelight-neural, vision-choose, fix-limelight
src: Limelight FTC docs | https://docs.limelightvision.io/docs/docs-limelight/apis/ftc-programming
src: Limelight 3A quick start | https://docs.limelightvision.io/docs/docs-limelight/getting-started/limelight-3a
---
The Limelight 3A is a camera with its own computer. It does the hard work and sends the answer to the hub: "ball, 8° to the right". Your Control Hub stays free.

It is the only programmable vision computer allowed this season (R702).

| | |
|---|---|
| Power and data | One USB-C cable |
| Needs | 4.1 to 5.75 V, up to 4 W |
| View | 54.5° wide, 42° high |
| Camera | 640 x 480 at up to 90 frames each second |

## Set it up on a laptop first

1. Plug it into the laptop with USB-C. Wait for the lights.
2. Open `http://limelight.local:5801` in a browser.
3. Check for an update on the Limelight site. **Download your pipelines first.** An update erases them.

!> In a match, no laptop may be on the robot's Wi-Fi, and you may not stream video (R704). Do all setup in the pit.

## Mount it

- High and tilted down, so that balls do not hide behind each other
- Stiff. If it shakes, the angles shake
- Straight. A camera that is rolled 5° gives wrong angles
- Not in the way of balls, robots or the human player

## Connect to the robot

1. USB-C into the Limelight, the other end into the Control Hub's blue **USB 3.0** port.
2. Open the configuration and press **Scan**. An Ethernet device appears.
3. Name it `limelight` and save.

## Pipelines

A **pipeline** is one saved job, with its own exposure and settings. You have 10, numbered 0 to 9. For example:

| Number | Type | Job |
|---|---|---|
| 0 | Fiducial | AprilTags on the HIVE |
| 1 | Color | POLLEN by colour |
| 2 | Neural detector | POLLEN and NECTAR, trained model |

Your Java changes between them with `pipelineSwitch(1)`.

## Make a colour pipeline

1. Choose a free number and set the type to **Color / Retroreflective**.
2. Lower exposure until a moving ball is sharp.
3. Set the colour range. Use the eye dropper tool on a ball, then widen it a little.
4. Set the area and shape filters so that a far ball stays and noise goes.
5. Save. Write the pipeline number on your sheet.

=== limelight-java
title: Read a Limelight in Java
level: Intermediate
ver: Limelight 3A, SDK 12.0
sum: The code, what tx and ty mean, and how to spot old data
tags: limelight, java, tx, ty, ta, llresult, detector
find: limelight java example; what is tx ty ta; how to read limelight detections; limelight result is null; how to switch pipelines
related: limelight-start, pollen-robot, pollen-coordinates, fix-limelight
src: SDK sample SensorLimelight3A.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/SensorLimelight3A.java
src: Limelight FTC programming | https://docs.limelightvision.io/docs/docs-limelight/apis/ftc-programming
---
```java file=LimelightCheck.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.hardware.limelightvision.LLResult;
import com.qualcomm.hardware.limelightvision.LLResultTypes;
import com.qualcomm.hardware.limelightvision.LLStatus;
import com.qualcomm.hardware.limelightvision.Limelight3A;
import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;

@TeleOp(name = "Limelight check", group = "Vision")
public class LimelightCheck extends LinearOpMode {
    @Override
    public void runOpMode() {
        Limelight3A limelight = hardwareMap.get(Limelight3A.class, "limelight");
        limelight.setPollRateHz(100);      // ask 100 times a second
        limelight.pipelineSwitch(1);
        limelight.start();                 // without this you get null

        waitForStart();
        while (opModeIsActive()) {
            if (gamepad1.dpadUpWasPressed()) limelight.pipelineSwitch(2);
            if (gamepad1.dpadDownWasPressed()) limelight.pipelineSwitch(1);

            LLStatus status = limelight.getStatus();
            telemetry.addData("Connected", limelight.isConnected());
            telemetry.addData("Pipeline", status.getPipelineIndex());
            telemetry.addData("FPS and temperature", "%.0f, %.0f C", status.getFps(), status.getTemp());

            LLResult result = limelight.getLatestResult();
            if (result != null && result.isValid() && result.getStaleness() < 100) {
                telemetry.addData("tx", "%.1f", result.getTx());
                telemetry.addData("ty", "%.1f", result.getTy());
                telemetry.addData("ta", "%.2f", result.getTa());

                // Only a neural detector pipeline fills this list.
                for (LLResultTypes.DetectorResult d : result.getDetectorResults()) {
                    telemetry.addLine(String.format("%s  score %.2f  x %.1f  y %.1f",
                            d.getClassName(), d.getConfidence(),
                            d.getTargetXDegrees(), d.getTargetYDegrees()));
                }
                // Only a colour pipeline fills this one.
                telemetry.addData("Colour targets", result.getColorResults().size());
            } else {
                telemetry.addLine("No target, or the data is old");
            }
            telemetry.update();
        }
        limelight.stop();
    }
}
```

## The numbers

| Name | Meaning |
|---|---|
| `tx` | Degrees to the target. Right is positive |
| `ty` | Degrees up or down. Up is positive |
| `ta` | How much of the picture the target fills, in percent |
| `getStaleness()` | How old the result is, in ms |

> `tx` is positive to the **right**. Road Runner, Pedro and the IMU are positive to the **left**. Put a minus there when you join them.

## Always check three things

1. `result != null`: the first answer may not be there yet.
2. `isValid()`: there is a target.
3. `getStaleness()`: it is fresh. If the cable falls out, the last result stays. Your robot would chase a ghost.

## Colour and detector results are different

A colour pipeline tells you there is something yellow. It does **not** give a class name or a confidence. The detector gives both. Do not call `getDetectorResults()` on a colour pipeline and wonder why it is empty.

=== limelight-neural
title: Run your own neural network on a Limelight 3A
level: Advanced
ver: Limelight 3A
sum: From labelled photos to a detector that runs on the camera
tags: limelight, neural network, detector, tflite, roboflow, training, model
find: how to train a limelight model; how to upload a neural network to the limelight; limelight neural network trainer; which model format does the limelight use; limelight detector is slow
related: pollen-train, pollen-export, pollen-dataset, limelight-java
src: Limelight, train your own detector | https://docs.limelightvision.io/docs/docs-limelight/pipeline-neural/training-your-own-detector
src: Limelight neural network trainer | https://tools.limelightvision.io/neural-network-trainer
---
The Limelight 3A can run a detection model on its CPU. It returns boxes with a class name and a score.

```flow
Photos: from this camera -> Labels: a box around each ball -> Trainer: makes a model -> Limelight: upload two files -> Java: read results
```

## What it needs

| Item | This path |
|---|---|
| Labels exported as | TFRecord |
| Model | 8-bit TFLite, made for **Limelight CPU / Google Coral** |
| Second file | `labels.txt`, one class name on each line |
| Runs on | The Limelight's CPU, not on the Control Hub |

!> A Google Coral is a USB stick that makes models faster on other Limelights. The **3A has no place for it**, so choose CPU.

## Steps

1. Make a [dataset](#a/pollen-dataset) with photos **from the Limelight**, then [label it](#a/pollen-annotate). Use small letters in class names: `pollen`, `nectar_red`, `nectar_blue`.
2. Export it as **TFRecord**. Limelight's guide uses Roboflow. Its free plan makes your project public, so never use photos with people in them.
3. Open the Limelight Neural Network Trainer and upload the export.
4. Choose the Limelight CPU target. Train about **4000 steps** for a first try and about **20000** for a better one.
5. Download the `.tflite` file and `labels.txt`.
6. In the Limelight page: new pipeline, type **Neural Detector**. Upload both files. Set the runtime engine to **cpu**.
7. Set the confidence. Start near 0.5 and test.

## Test it before you trust it

- Look at the FPS on the page. A CPU detector is far slower than a colour pipeline. Write the number down.
- Point it at an empty field. Nothing should appear.
- Point it at a red NECTAR. It must not say pollen.
- Drive past a ball. Does the box stay on it?

## When colour is better

A colour pipeline runs at up to 90 FPS and needs no data. Use the network only if colour fails on **your** test photos.

=== limelight-python
title: Custom code on the Limelight with SnapScript
level: Advanced
ver: Limelight 3A
sum: Write OpenCV in Python on the camera and send numbers to Java
tags: limelight, python, snapscript, opencv, custom pipeline
find: how to write python on the limelight; what is snapscript; limelight custom pipeline; how to send data from limelight python to java
related: pollen-opencv, limelight-java, vision-methods
src: Limelight Python SnapScript | https://docs.limelightvision.io/docs/docs-limelight/pipeline-python/snapscript-pipelines
---
A **SnapScript** is Python that runs on the Limelight for each frame. You get OpenCV and NumPy. The result goes to Java as a list of numbers.

```python ll
import cv2
import numpy as np

# Example range. Measure your own.
LOW = np.array([18, 90, 70])
HIGH = np.array([34, 255, 255])

def runPipeline(image, llrobot):
    hsv = cv2.cvtColor(image, cv2.COLOR_BGR2HSV)     # this picture is BGR
    mask = cv2.inRange(hsv, LOW, HIGH)
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    best = np.array([[]])
    out = [0, 0, 0, 0, 0, 0, 0, 0]
    biggest = 0
    for c in contours:
        area = cv2.contourArea(c)
        (x, y), r = cv2.minEnclosingCircle(c)
        if area < 80 or area < 0.6 * np.pi * r * r:  # too small or not round
            continue
        if area > biggest:
            biggest = area
            best = c
            out = [1, x, y, r, 0, 0, 0, 0]           # found, centre x, centre y, radius
            cv2.circle(image, (int(x), int(y)), int(r), (0, 255, 0), 2)

    # contour for the crosshair, picture to show, 8 numbers for Java
    return best, image, out
```

In Java:

```java frag
LLResult result = limelight.getLatestResult();
if (result != null) {
    double[] py = result.getPythonOutput();
    if (py.length >= 4 && py[0] == 1) {
        telemetry.addData("Ball at", "%.0f, %.0f", py[1], py[2]);
    }
}
```

## Send numbers to Python

`limelight.updatePythonInputs(1, 0, 0, 0, 0, 0, 0, 0);` arrives as `llrobot`. Use it to tell the script your alliance colour.

## When is it worth it?

Only when the built-in colour pipeline cannot do it. The built-in one is faster and you tune it with sliders.
