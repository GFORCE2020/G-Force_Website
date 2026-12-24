=== pollen-overview
title: Build a POLLEN detection system, from zero to robot
level: Beginner
ver: BIOBUZZ 2026-27, TU15, SDK 12.0
sum: The full map: 16 steps from light in a camera to a ball in the intake
tags: pollen, nectar, detection, pipeline, vision, project, biobuzz
find: how to detect pollen; pollen detection; how to make the robot find balls; how to build an object detector for ftc; how to detect nectar; automatic ball pickup
related: pollen-project, pollen-hardware, pollen-opencv, pollen-train, vision-choose
src: BIOBUZZ Competition Manual, section 9.8 | https://ftc-docs.firstinspires.org/en/latest/manuals/game_manuals/game_manuals.html
src: FTC color processing | https://ftc-docs.firstinspires.org/en/latest/color_processing/index.html
---
**Goal:** the driver holds one button. The robot finds the nearest POLLEN, turns to it, drives, picks it up and stops. The driver can take over at any moment.

Here is the whole road. Tap each stage.

{{tool:pipeline}}

{{img:ball-steps|The middle of the pipeline on a real photo: picture, mask, cleaned mask, found ball. This is a DECODE ball. We will add POLLEN photos when we have good ones.}}

## What you are looking for

| | POLLEN | NECTAR |
|---|---|---|
| Colour | Yellow | Red or blue |
| Size | about 2.8 in (7.1 cm) | about 3.6 in (9.1 cm) |
| Can we take it? | Yes | Only **our** colour (G408) |

The manual says they are not perfect spheres and their size varies. So never demand a perfect circle.

## Two ways to detect. Start with the first

| | A. Colour and shape | B. Trained model |
|---|---|---|
| Runs on | Control Hub or Limelight | Limelight 3A |
| Photos needed | About 20, to measure the colour | Many more, all labelled |
| Time to first result | One evening | Several days |
| Strong when | Light is steady | Light and background change |
| Weak when | Something else is yellow and round | It never saw a scene like this |

Everything after detection is **the same** for both: angle, distance, tracking, driving, intake. So build it with way A, and change to B later if you need to.

## Your path

1. [Choose the camera and place it](#a/pollen-hardware)
2. [Calibrate](#a/pollen-calibrate)
3. Way A: [find POLLEN with OpenCV](#a/pollen-opencv)
4. Way B: [photos](#a/pollen-dataset), [labels](#a/pollen-annotate), [training](#a/pollen-train), [putting it on the robot](#a/pollen-export)
5. [Pixels to inches](#a/pollen-coordinates)
6. [Keep following the same ball](#a/pollen-tracking)
7. [Drive, pick up, and check](#a/pollen-robot)
8. [Make it fast](#a/pollen-performance), then [test it](#a/pollen-testing)

Want it as one long checklist? Open the [20 stage project](#a/pollen-project).

!> Be honest about what is tested. The Java here compiles with SDK 12.0. We also ran the position, tracking and collecting code in a small computer simulation. It has **not been run on a robot**. Every number marked "example" must be measured on yours.

=== pollen-hardware
title: Choose the camera and where to put it
level: Beginner
ver: TU15, SDK 12.0
sum: Compare four setups, then get height, angle and light right
tags: pollen, camera, mount, webcam, limelight, height, angle
find: where to put the camera on the robot; how high should the camera be; best camera for ball detection; camera angle for ball detection
related: pollen-overview, vision-choose, limelight-start, visionportal-start, pollen-calibrate
tools: fov
src: BIOBUZZ Competition Manual, R702, R704, R707, R710 | https://ftc-docs.firstinspires.org/en/latest/manuals/game_manuals/game_manuals.html
---
## Four setups

| Setup | Detection runs on | Good | Not so good |
|---|---|---|---|
| Webcam + SDK colour blobs | Control Hub | Cheapest, least code | Colour only |
| Webcam + your OpenCV | Control Hub | You control each step | More code, uses hub time |
| Limelight 3A, colour pipeline | Limelight | Fast, tuned on a web page | Costs more |
| Limelight 3A, neural pipeline | Limelight's CPU | Handles hard scenes | Needs a dataset, slower |

**Custom model on the Control Hub?** SDK 12.0 has nothing built in for this. We do not recommend it. See [which method](#a/vision-choose).

{{img:webcam-limelight|Two webcams and a Limelight 3A.}}

## Where to mount it

{{fig:camera}}

- **High.** With a low camera, a ball behind another ball is hidden, and far distances become a guess.
- **Tilted down** so that the bottom of the picture shows the floor just in front of the intake.
- **In the middle**, over the intake, looking the same way as it.
- **Stiff.** Print a solid mount. Two screws, not one.
- **Safe.** Behind the edge of the robot, away from balls.

Try your own height and angle. Change *lens height* and see what one degree of error does to the distance.

{{tool:robot-coords}}

## The blind spot

Right in front of the robot the camera sees nothing. Measure it: move a ball closer until it leaves the picture. Your code must **remember** the ball for those last inches. `GRAB_AT_IN` has to be **larger** than the blind spot, measured from the robot centre. If it is smaller, the robot loses the ball and never starts the intake. The [collector](#a/pollen-robot) does.

## How big will the ball be?

{{tool:fov}}

A ball that is less than about 10 pixels wide is hard to find. Choose your resolution and your longest distance with this.

## Light

- Do not point the camera at windows or lamps.
- Lasers must be Class I, not visible, and only inside sensors (R710). Read the manual before you add any light.

## Parts list

- [ ] Webcam with adjustable or fixed focus on your distance, or a Limelight 3A
- [ ] Cable long enough to reach the USB 3.0 port, with a tie near each plug
- [ ] Solid mount, and a note of its height and angle
- [ ] A few real POLLEN, and one red and one blue NECTAR
- [ ] Beam break or other sensor for the intake

=== pollen-calibrate
title: Calibrate the camera
level: Intermediate
ver: SDK 12.0
sum: Get the lens numbers and the mounting numbers, so that angles are true
tags: calibration, intrinsics, fx, fy, cx, cy, chessboard, pollen, extrinsics
find: how to calibrate a camera; what is fx fy cx cy; what are camera intrinsics; what are extrinsics; camera calibration chessboard python
related: pollen-coordinates, hsv-tool, apriltag-basics, pollen-hardware
src: FTC camera calibration | https://ftc-docs.firstinspires.org/en/latest/programming_resources/vision/camera_calibration/camera-calibration.html
src: OpenCV calibration tutorial | https://docs.opencv.org/4.x/dc/dbb/tutorial_py_calibration.html
---
There are two sets of numbers.

- **Intrinsics**: about the lens. `fx` and `fy` are the focal length in pixels. `cx` and `cy` are the real centre of the picture.
- **Extrinsics**: about the mount. Height, tilt and position on the robot.

## Do you need to measure the lens?

| Camera | What to do |
|---|---|
| Logitech C270 at 640 x 480 | The SDK knows it for AprilTags |
| Logitech C920, C310 at common sizes | The SDK knows them too |
| Any other camera or size | Measure it |
| Limelight 3A | 54.5° wide and 42° high are on its data page. You can calibrate it on its web page |

!> These numbers belong to **one** resolution. Change the size and you must measure again.

## Quick way: from the field of view

`fx = (width / 2) / tan(horizontal angle / 2)`

For 320 pixels and 55°: 160 / tan(27.5°) = **307**. Good enough to turn to a ball. For distance, do the better way.

## Better way: a chessboard

1. Print a chessboard with **9 x 6 inner corners**. Glue it on something flat. Measure one square.
2. Take 15 to 25 frames with the robot's camera, using the SDK sample *UtilityCameraFrameCapture*. Near, far, tilted, and in every corner of the picture.
3. On a laptop: `pip install opencv-python numpy`
4. Run this in the folder with the pictures:

```python laptop file=calibrate.py
import glob
import sys

import cv2
import numpy as np

COLS, ROWS = 9, 6        # inner corners, not squares
SQUARE_MM = 25.0         # measure your print

grid = np.zeros((COLS * ROWS, 3), np.float32)
grid[:, :2] = np.mgrid[0:COLS, 0:ROWS].T.reshape(-1, 2) * SQUARE_MM

world, image, size = [], [], None
for name in sorted(glob.glob(sys.argv[1] if len(sys.argv) > 1 else "*.png")):
    gray = cv2.imread(name, cv2.IMREAD_GRAYSCALE)
    size = gray.shape[::-1]
    found, corners = cv2.findChessboardCorners(gray, (COLS, ROWS))
    print(name, "ok" if found else "no board found")
    if found:
        stop = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 30, 0.001)
        corners = cv2.cornerSubPix(gray, corners, (5, 5), (-1, -1), stop)
        world.append(grid)
        image.append(corners)

if len(image) < 8:
    sys.exit("Need at least 8 good pictures. Take more, with the whole board in view.")

error, K, dist, _, _ = cv2.calibrateCamera(world, image, size, None, None)
print(f"size {size[0]} x {size[1]}")
print(f"error {error:.2f} pixels (below 1 is fine, below 0.5 is good)")
print(f"fx {K[0, 0]:.1f}  fy {K[1, 1]:.1f}  cx {K[0, 2]:.1f}  cy {K[1, 2]:.1f}")
```

5. Write down fx, fy, cx and cy with the resolution next to them.

## Measure the mount

| Number | How |
|---|---|
| Height | Floor to the middle of the lens, in inches |
| Forward offset | Robot centre to lens. Forward is + |
| Left offset | Robot centre to lens. Left is + |
| Tilt | Phone angle app on the camera. Then correct it with the test below |

## Correct the tilt with a real ball

1. Put a ball on the floor, exactly 36 inches in front of the **lens**, in the middle.
2. Read `ty` in telemetry.
3. The angle down to the middle of the ball must be `atan((height - 1.4) / 36)`. The 1.4 is half a POLLEN.
4. **Tilt = that angle + ty.** Remember, ty is negative below the middle.

Example: height 10. atan(8.6 / 36) = 13.4°. You read ty = +6.4°. Tilt = 19.8°.

=== pollen-opencv
title: Way A: find POLLEN with OpenCV
level: Intermediate
ver: SDK 12.0
sum: Test on your laptop first, then run the same steps on the robot
tags: opencv, pollen, hsv, mask, contour, circle, erosion, dilation, detection
find: how to detect pollen with opencv; opencv ball detection java; how to find a yellow ball with opencv; false yellow detections; two balls detected as one
related: vision-color, vision-methods, visionportal-custom, visionportal-blobs, pollen-coordinates, fix-false
tools: hsv
src: OpenCV, changing colour spaces | https://docs.opencv.org/4.x/df/d9d/tutorial_py_colorspaces.html
src: FTC round blobs guide | https://ftc-docs.firstinspires.org/en/latest/color_processing/color-locator-round-blobs/color-locator-round-blobs.html
---
```flow
Blur: less noise -> HSV: easier colour -> Mask: keep the range -> Clean: open, then close -> Shapes: size and roundness -> List of balls
```

> In a hurry? The SDK's [blob finder](#a/visionportal-blobs) does almost all of this with no OpenCV code. Write your own when you want to add steps or time stamps.

## 1. Find the numbers

Take 20 frames with your own camera and find the range with the [colour tool](#a/hsv-tool). We give no "official" yellow, because there is none. Your camera and your light decide.

## 2. Test on the laptop

It is much faster to try things here. Put your frames in a folder named `frames`. Name the ones with no ball `empty...png`.

```python laptop file=find_pollen.py
import glob
import os
import sys

import cv2
import numpy as np

LOW = (18, 90, 70)       # example numbers: use your own
HIGH = (34, 255, 255)
MIN_AREA = 120           # pixels
MIN_ROUND = 0.60         # 1.0 is a perfect circle


def find(bgr):
    """Returns a list of (x, y, radius) and the mask."""
    blur = cv2.GaussianBlur(bgr, (5, 5), 0)
    hsv = cv2.cvtColor(blur, cv2.COLOR_BGR2HSV)
    mask = cv2.inRange(hsv, LOW, HIGH)
    k = np.ones((3, 3), np.uint8)
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, k)                  # remove dots
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, k, iterations=2)   # fill holes
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    balls = []
    for c in contours:
        area = cv2.contourArea(c)
        edge = cv2.arcLength(c, True)
        if area < MIN_AREA or edge == 0:
            continue
        if 4 * np.pi * area / (edge * edge) < MIN_ROUND:
            continue
        (x, y), r = cv2.minEnclosingCircle(c)
        balls.append((x, y, r))
    return sorted(balls, key=lambda b: -b[2]), mask


if __name__ == "__main__":
    folder = sys.argv[1] if len(sys.argv) > 1 else "frames"
    os.makedirs("out", exist_ok=True)
    for name in sorted(glob.glob(os.path.join(folder, "*.png")) + glob.glob(os.path.join(folder, "*.jpg"))):
        img = cv2.imread(name)
        balls, mask = find(img)
        for x, y, r in balls:
            cv2.circle(img, (int(x), int(y)), int(r), (0, 255, 0), 2)
        base = os.path.basename(name)
        note = "  <-- should be 0" if base.startswith("empty") and balls else ""
        print(f"{base}: {len(balls)}{note}")
        cv2.imwrite(os.path.join("out", base), np.hstack([img, cv2.cvtColor(mask, cv2.COLOR_GRAY2BGR)]))
```

Look at the pictures in `out`. Change the numbers until every ball is found and every empty picture says 0.

## 3. The same steps on the robot

```java file=BallProcessor.java
package org.firstinspires.ftc.teamcode;

import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;

import org.firstinspires.ftc.robotcore.internal.camera.calibration.CameraCalibration;
import org.firstinspires.ftc.vision.VisionProcessor;
import org.opencv.core.Core;
import org.opencv.core.Mat;
import org.opencv.core.MatOfPoint;
import org.opencv.core.MatOfPoint2f;
import org.opencv.core.Point;
import org.opencv.core.Scalar;
import org.opencv.core.Size;
import org.opencv.imgproc.Imgproc;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/** Finds round things of one colour. Results: x, y and radius in pixels, biggest first. */
public class BallProcessor implements VisionProcessor {
    private final Scalar low, high;
    private final double minArea, minRound;

    // Made once. Making a new Mat for every frame would fill the memory.
    private final Mat blur = new Mat(), hsv = new Mat(), mask = new Mat(), tree = new Mat();
    private final Mat kernel = Imgproc.getStructuringElement(Imgproc.MORPH_RECT, new Size(3, 3));
    private final Paint paint = new Paint();

    // Another thread reads these. The list is never changed after we store it.
    private volatile List<double[]> balls = Collections.emptyList();
    private volatile long lastFrame;

    public BallProcessor(Scalar low, Scalar high, double minArea, double minRound) {
        this.low = low;
        this.high = high;
        this.minArea = minArea;
        this.minRound = minRound;
        paint.setColor(Color.rgb(212, 255, 26));
        paint.setStyle(Paint.Style.STROKE);
        paint.setStrokeWidth(5);
    }

    @Override
    public void init(int width, int height, CameraCalibration calibration) {
    }

    @Override
    public Object processFrame(Mat frame, long captureTimeNanos) {
        Imgproc.GaussianBlur(frame, blur, new Size(5, 5), 0);
        Imgproc.cvtColor(blur, hsv, Imgproc.COLOR_RGB2HSV);      // RGB here, BGR on the laptop
        Core.inRange(hsv, low, high, mask);
        Imgproc.morphologyEx(mask, mask, Imgproc.MORPH_OPEN, kernel);
        Imgproc.morphologyEx(mask, mask, Imgproc.MORPH_CLOSE, kernel, new Point(-1, -1), 2);

        List<MatOfPoint> contours = new ArrayList<>();
        Imgproc.findContours(mask, contours, tree, Imgproc.RETR_EXTERNAL, Imgproc.CHAIN_APPROX_SIMPLE);

        List<double[]> found = new ArrayList<>();
        for (MatOfPoint c : contours) {
            double area = Imgproc.contourArea(c);
            if (area >= minArea) {
                MatOfPoint2f points = new MatOfPoint2f(c.toArray());
                double edge = Imgproc.arcLength(points, true);
                double round = edge > 0 ? 4 * Math.PI * area / (edge * edge) : 0;
                if (round >= minRound) {
                    Point center = new Point();
                    float[] radius = new float[1];
                    Imgproc.minEnclosingCircle(points, center, radius);
                    found.add(new double[]{center.x, center.y, radius[0], round});
                }
                points.release();
            }
            c.release();
        }
        Collections.sort(found, (a, b) -> Double.compare(b[2], a[2]));
        balls = found;
        lastFrame = System.nanoTime();
        return found;
    }

    @Override
    @SuppressWarnings("unchecked")
    public void onDrawFrame(Canvas canvas, int w, int h, float scale, float density, Object result) {
        for (double[] b : (List<double[]>) result) {
            canvas.drawCircle((float) b[0] * scale, (float) b[1] * scale, (float) b[2] * scale, paint);
        }
    }

    /** x, y, radius, roundness. Do not change this list. */
    public List<double[]> getBalls() {
        return balls;
    }

    /** How long ago the last frame was finished. */
    public double ageMs() {
        return lastFrame == 0 ? Double.MAX_VALUE : (System.nanoTime() - lastFrame) / 1e6;
    }
}
```

## 4. Try it alone

```java file=BallProcessorTest.java with=BallProcessor.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;

import org.firstinspires.ftc.robotcore.external.hardware.camera.WebcamName;
import org.firstinspires.ftc.vision.VisionPortal;
import org.opencv.core.Scalar;

@TeleOp(name = "Ball processor test", group = "Vision")
public class BallProcessorTest extends LinearOpMode {
    @Override
    public void runOpMode() {
        BallProcessor finder = new BallProcessor(
                new Scalar(18, 90, 70), new Scalar(34, 255, 255),   // example: use your own
                120, 0.60);
        VisionPortal portal = new VisionPortal.Builder()
                .setCamera(hardwareMap.get(WebcamName.class, "Webcam 1"))
                .setCameraResolution(new android.util.Size(320, 240))
                .addProcessor(finder)
                .build();

        while (opModeInInit() || opModeIsActive()) {
            telemetry.addData("FPS", "%.0f", portal.getFps());
            telemetry.addData("Age of data", "%.0f ms", finder.ageMs());
            telemetry.addData("Balls", finder.getBalls().size());
            for (double[] b : finder.getBalls()) {
                telemetry.addLine(String.format("x %.0f  y %.0f  r %.0f  round %.2f", b[0], b[1], b[2], b[3]));
            }
            telemetry.update();
            sleep(50);
        }
        portal.close();
    }
}
```

## Yellow things that are not balls

| Problem | Help |
|---|---|
| Tape, signs, shirts | Roundness, and cut off the picture above the floor |
| A lamp shining on wood | Raise the lowest saturation |
| A ball cut by the edge of the picture | Accept less roundness near the edges |
| Two touching balls | Width is about twice the height. Aim at the nearer half |
| Wrong size for its distance | See the check in [coordinates](#a/pollen-coordinates) |

=== pollen-dataset
title: Way B, step 1: take photos for a model
level: Intermediate
sum: A good set of photos beats a big one. Plan, shoot, split
tags: dataset, photos, training, pollen, machine learning, split
find: how many images do I need to train a model; how to make a dataset; what photos to take for training; what is train validation and test; how to split a dataset
related: pollen-annotate, pollen-train, limelight-neural, pollen-testing
src: Ultralytics, tips for best training results | https://docs.ultralytics.com/guides/model-training-tips/
---
A model learns from your photos. If all photos are from your lab, it learns your lab.

## How many?

There is **no magic number**. It depends on how different the scenes are. Do this instead:

1. Start with a small first set, for example a few hundred varied photos.
2. Train. Look at what it gets wrong.
3. Take more photos of **those** situations.
4. Stop when new photos no longer help on your test set.

## Plan before you shoot

Use the robot's own camera, at its real height and angle. Phone photos look different.

- [ ] Near, middle and far
- [ ] One ball, a few, a pile
- [ ] Half hidden behind a robot, a wall or another ball
- [ ] Cut off by the edge of the picture
- [ ] Bright, dark, warm lamps, sun through a window
- [ ] Blurred, because the robot is moving
- [ ] Red and blue NECTAR, alone and mixed
- [ ] Inside FLOWERS, in the GARDEN, near the HIVE
- [ ] **No balls at all**, with yellow things in view
- [ ] More than one room, and more than one day

!> No people in the photos. Ask before you take pictures at an event. Some websites make free projects public.

## Frames from a video

It is quick to drive around and save frames. But two frames next to each other are almost the same picture. Keep one or two each second.

## Split into three parts

| Part | About | Used for |
|---|---|---|
| Train | 70% | Learning |
| Validation | 20% | Checking during training |
| Test | 10% | One honest exam at the end |

**Split by session, not by photo.** If frame 100 is in train and frame 101 is in test, the exam is a copy of the homework. The score looks great and the robot fails.

This script does it. Put each session in its own folder, for example `raw/lab-monday`, with the label `.txt` next to each picture.

```python laptop file=split_dataset.py
import random
import shutil
import sys
from pathlib import Path

raw = Path(sys.argv[1] if len(sys.argv) > 1 else "raw")
out = Path(sys.argv[2] if len(sys.argv) > 2 else "dataset")
random.seed(19013)                       # same split every time

sessions = sorted(p for p in raw.iterdir() if p.is_dir())
if len(sessions) < 3:
    sys.exit("Make at least 3 session folders, so train, val and test are really different.")
random.shuffle(sessions)

n_test = max(1, round(len(sessions) * 0.1))
n_val = max(1, round(len(sessions) * 0.2))
parts = {
    "test": sessions[:n_test],
    "val": sessions[n_test:n_test + n_val],
    "train": sessions[n_test + n_val:],
}
for part, folders in parts.items():
    count = 0
    for folder in folders:
        for img in sorted(folder.iterdir()):
            if img.suffix.lower() not in (".jpg", ".jpeg", ".png"):
                continue
            name = f"{folder.name}-{img.stem}"
            for kind in ("images", "labels"):
                (out / kind / part).mkdir(parents=True, exist_ok=True)
            shutil.copy(img, out / "images" / part / (name + img.suffix.lower()))
            label = img.with_suffix(".txt")
            if label.exists():           # no label file means: no ball in this picture
                shutil.copy(label, out / "labels" / part / (name + ".txt"))
            count += 1
    print(part, count, "images from", ", ".join(f.name for f in folders))
```

=== pollen-annotate
title: Way B, step 2: label the photos
level: Beginner
sum: Draw boxes the right way, and understand YOLO, COCO and TFRecord
tags: annotation, label, bounding box, yolo, coco, tfrecord, pollen
find: how to label images; how to annotate a dataset; what is yolo format; what is coco format; how tight should a bounding box be; what is a tfrecord
related: pollen-dataset, pollen-train, limelight-neural
tools: annotate
src: Ultralytics detection dataset format | https://docs.ultralytics.com/datasets/detect/
src: COCO data format | https://cocodataset.org/#format-data
---
To **annotate** means to draw a box around every ball and say what it is. It is boring, and it decides how good your model will be.

{{tool:annotate}}

## Rules for the team

Agree on these and write them down. Two people who label in two ways confuse the model.

1. **Tight.** The box touches the ball on all four sides.
2. **Every ball.** If you skip one, you teach the model that it is not a ball.
3. **Half hidden?** Box only the part you can see.
4. **Too small to be sure?** Choose a limit, for example 8 pixels, and never label below it.
5. **Same names:** `pollen`, `nectar_red`, `nectar_blue`. Small letters.
6. A second person checks.

## The formats

| Format | One ball looks like | Used by |
|---|---|---|
| YOLO | `0 0.512500 0.640000 0.125000 0.166667` | YOLO training |
| COCO | `"bbox": [217.6, 170.4, 60, 60]` | Many tools |
| TFRecord | A binary file, you cannot read it | Limelight's trainer |

**YOLO:** class, centre x, centre y, width, height, all from 0 to 1. One text file for each picture, with the same name.

**COCO:** left, top, width, height in pixels. One JSON file for all pictures.

Most bugs come from mixing these. A box that is down and right of the ball means that a **corner** was read as a **centre**.

## Tools

Any label tool that can export the format you need is fine. Free ones exist that run on your own computer, such as **CVAT** and **Label Studio**. Roboflow is easy and exports TFRecord, but its free plan makes your project public.

=== pollen-train
title: Way B, step 3: train a model
level: Advanced
sum: Train a small YOLO on a laptop, and read the results honestly
tags: yolo, training, epochs, batch, map, precision, recall, confusion matrix, pollen
find: how to train yolo; what is an epoch; what is batch size; what is map50; what is precision and recall; what is a confusion matrix; what is overfitting; train a model for free
related: pollen-export, limelight-neural, pollen-dataset, pollen-testing
tools: bbox
src: Ultralytics training docs | https://docs.ultralytics.com/modes/train/
src: Ultralytics licence | https://www.ultralytics.com/license
---
!> For a **Limelight 3A**, train with Limelight's own trainer, because it makes the file the camera needs. See [this guide](#a/limelight-neural). YOLO here is the best way to **learn** how training works, and to check if your photos are good. Its file does not go onto the Control Hub.

## Set up

```bash
pip install ultralytics
```

Ultralytics is free under the AGPL-3.0 licence. Read what that means for your team before you share code.

Make `pollen.yaml`:

```yaml
path: dataset
train: images/train
val: images/val
test: images/test
names:
  0: pollen
  1: nectar_red
  2: nectar_blue
```

## Train

```bash
yolo detect train data=pollen.yaml model=yolo26n.pt epochs=100 imgsz=640
```

`yolo26n.pt` is a small model that already knows everyday objects. You teach it yours. This is called **transfer learning**, and it needs far fewer photos. A graphics card makes it much faster. A free cloud notebook also works.

## The words

| Word | Meaning |
|---|---|
| Epoch | Once through all training photos |
| Batch | How many photos at one time. Out of memory? Make it smaller |
| Learning rate | How big each change is |
| Loss | How wrong it is. Should go down |
| Overfitting | Learned the photos by heart. Train loss goes down while validation gets worse |
| Augmentation | Changes photos a bit, such as light or flip, for more variety |

## Read the results

| Number | Question it answers |
|---|---|
| Precision | When it says "ball", how often is it right? |
| Recall | Of all real balls, how many did it find? |
| mAP50 | One score for both, with loose boxes |
| mAP50-95 | The same, but boxes must be tight |

**Confusion matrix:** a table of what was really there and what the model said. Look at two places: red NECTAR called POLLEN, and *background* called POLLEN.

Try confidence and NMS yourself:

{{tool:bbox}}

## Take the honest exam

```bash
yolo detect val data=pollen.yaml model=runs/detect/train/weights/best.pt split=test
yolo detect predict model=runs/detect/train/weights/best.pt source=dataset/images/test save=True
```

Use the test photos **once**, at the end. Then look at every picture it got wrong. That tells you more than any score.

The folder name can be `train2`, `train3` and so on. The program prints it.

=== pollen-export
title: Way B, step 4: which model file runs where
level: Advanced
ver: SDK 12.0, Limelight 3A
sum: ONNX, TFLite and quantization, and a table that stops you from losing a week
tags: onnx, tflite, quantization, export, compatibility, model, pollen
find: what is onnx; what is tflite; what is quantization; model works on laptop but not on robot; can I run yolo on the limelight 3a; can I run onnx on the control hub
related: limelight-neural, pollen-train, vision-choose, fix-model
src: Limelight, train your own detector | https://docs.limelightvision.io/docs/docs-limelight/pipeline-neural/training-your-own-detector
src: Ultralytics export docs | https://docs.ultralytics.com/modes/export/
---
A model file works only with a program that can read it. That program is called a **runtime**.

| File | Runtime | Runs on | In a match? |
|---|---|---|---|
| `.pt` | PyTorch | Laptop | No |
| `.onnx` | ONNX Runtime | Laptop | No |
| 8-bit `.tflite` from Limelight's trainer | Limelight neural pipeline, CPU engine | **Limelight 3A** | **Yes** |
| `.tflite` on the Control Hub | None in SDK 12.0 | - | Not supported |

Laptops are not allowed to do this job in a match (R704), so "runs on my laptop" is only for learning.

## Why not just copy the YOLO file?

A model has fixed inputs and outputs: picture size, number type, order of the numbers. Limelight's detector pipeline expects the type of model its own trainer makes. Renaming a file to `.tflite` does not change what is inside.

> Limelight updates its software often. Read its docs for the newest list of models before you start.

## Quantization

Normal models use 32-bit numbers. **Quantization** turns them into 8-bit. The file is about four times smaller and faster on a CPU. It can lose a little accuracy, so test again after it.

## Write this on your sheet for each model

- [ ] Model type and version
- [ ] File format and 32 or 8 bit
- [ ] Input size, for example 300 x 300
- [ ] Class order, the same as in `labels.txt`
- [ ] Runtime and its version
- [ ] Where it runs and the FPS you measured there
- [ ] What you know it gets wrong

## Check an ONNX file on a laptop

```bash
yolo export model=runs/detect/train/weights/best.pt format=onnx imgsz=640
pip install onnxruntime
```

```python laptop file=check_onnx.py
import sys
import time

import numpy as np
import onnxruntime as ort

session = ort.InferenceSession(sys.argv[1], providers=["CPUExecutionProvider"])
inp = session.get_inputs()[0]
print("input ", inp.name, inp.shape, inp.type)
for o in session.get_outputs():
    print("output", o.name, o.shape, o.type)

# An empty picture, only to check the shape and measure the time.
shape = [d if isinstance(d, int) else 1 for d in inp.shape]
x = np.zeros(shape, dtype=np.float32)
session.run(None, {inp.name: x})
start = time.perf_counter()
for _ in range(20):
    session.run(None, {inp.name: x})
print(f"{(time.perf_counter() - start) / 20 * 1000:.1f} ms for each picture, on THIS computer only")
```

=== pollen-coordinates
title: From a pixel to inches in front of the robot
level: Advanced
ver: SDK 12.0
sum: The maths, step by step, with Java and a way to check it with a tape measure
tags: coordinates, distance, angle, transform, ground plane, pollen, tx, ty
find: how to get the distance to a ball; how to convert pixels to inches; how to calculate distance with a camera; ball distance is wrong; pixel to robot coordinates
related: pollen-calibrate, pollen-tracking, pollen-robot, fix-distance
tools: pixel, robot-coords
src: Limelight, estimating distance | https://docs.limelightvision.io/docs/docs-limelight/tutorials/tutorial-estimating-distance
src: OpenCV camera model | https://docs.opencv.org/4.x/d9/d0c/group__calib3d.html
---
```flow
Pixel -> Angle: with fx and cx -> Point on the floor: with height and tilt -> Robot: add where the camera sits
```

## 1. Pixel to angle

`tx = atan((x - cx) / fx)` and `ty = atan((cy - y) / fy)`

Right is + and up is +. A Limelight gives you these two directly.

{{tool:pixel}}

## 2. Angle to a place on the floor

The ball lies on flat tiles, so we know how high its middle is: half its diameter. The camera looks down at it. Where that line meets this height is the ball.

{{fig:camera}}

In the middle of the picture it is short: `distance = (camera height - ball radius) / tan(tilt - ty)`

Off to the side you need the full version. It is in the code below.

## 3. Camera to robot

Add the camera's own place on the robot. If the camera is 7 inches in front of the centre, the ball is 7 inches farther from the centre.

We use **x forward, y left**, from the centre of the robot, in inches. Same as Road Runner and Pedro.

{{tool:robot-coords}}

## The code

```java file=Ball.java
package org.firstinspires.ftc.teamcode;

/** One ball that we saw. Angles come from the camera, x and y from BallLocator. */
public class Ball {
    public enum Kind { POLLEN, RED_NECTAR, BLUE_NECTAR }

    public final Kind kind;
    public final double tx, ty;       // degrees. Right is +, up is +
    public final double score;        // 0 to 1
    public double x, y;               // inches from the robot centre. Forward is +, left is +

    public Ball(Kind kind, double tx, double ty, double score) {
        this.kind = kind;
        this.tx = tx;
        this.ty = ty;
        this.score = score;
    }

    public double distance() {
        return Math.hypot(x, y);
    }

    /** Degrees to turn to face it. Left is +. */
    public double bearing() {
        return Math.toDegrees(Math.atan2(y, x));
    }
}
```

```java file=BallLocator.java with=Ball.java
package org.firstinspires.ftc.teamcode;

/**
 * Turns camera angles into a place on the floor.
 * Assumes: flat tiles, the ball is on the floor, the camera is not rolled, little lens distortion.
 */
public class BallLocator {
    private final double height, pitch, forward, left, yaw;

    /**
     * @param heightIn  floor to lens, inches
     * @param pitchDeg  how far the camera looks down
     * @param forwardIn lens in front of the robot centre
     * @param leftIn    lens left of the robot centre
     * @param yawDeg    camera turned to the left
     */
    public BallLocator(double heightIn, double pitchDeg, double forwardIn, double leftIn, double yawDeg) {
        height = heightIn;
        pitch = Math.toRadians(pitchDeg);
        forward = forwardIn;
        left = leftIn;
        yaw = Math.toRadians(yawDeg);
    }

    /** Fills in x and y. Returns false if this ray never meets the floor. */
    public boolean locate(Ball b) {
        // Half of 2.8 in for POLLEN and half of 3.6 in for NECTAR
        double radius = b.kind == Ball.Kind.POLLEN ? 1.4 : 1.8;

        // A ray that goes 1 forward, "right" sideways and "down" down, seen by the camera
        double right = Math.tan(Math.toRadians(b.tx));
        double down = -Math.tan(Math.toRadians(b.ty));

        // Turn the ray by the camera's tilt
        double ahead = Math.cos(pitch) - down * Math.sin(pitch);
        double drop = Math.sin(pitch) + down * Math.cos(pitch);
        if (drop < 1e-3) return false;              // at or above the horizon

        double t = (height - radius) / drop;        // stretch it until it reaches the ball's height
        if (t <= 0) return false;
        double camX = t * ahead, camY = -t * right;

        // Turn by the camera's yaw, then add where it sits on the robot
        b.x = forward + camX * Math.cos(yaw) - camY * Math.sin(yaw);
        b.y = left + camX * Math.sin(yaw) + camY * Math.cos(yaw);
        return true;
    }
}
```

## Check it

Put a ball at these places, measured from the robot **centre** with a tape:

| Forward | Left | Your x | Your y |
|---|---|---|---|
| 24 | 0 | | |
| 36 | 0 | | |
| 48 | 0 | | |
| 36 | 12 | | |
| 36 | -12 | | |

- All too far or all too near: the **tilt** is off.
- Good near, bad far: the tilt is a little off, or the camera is too low.
- Good in the middle, bad at the sides: fx or lens distortion.
- Left and right swapped: a sign.

## A second opinion: size

`distance along the view = fx x real diameter / pixel diameter`

This one does not need the floor. It is less exact, because one pixel of error in a small ball is a lot, and a half hidden ball looks far away. Use it as a **check**: if size and floor disagree by a lot, it is probably not a ball.

=== pollen-tracking
title: Keep following the same ball
level: Advanced
ver: SDK 12.0
sum: Stop the target from jumping between balls, and live through a lost frame
tags: tracking, iou, centroid, kalman, smoothing, flicker, pollen
find: target jumps between balls; how to track an object between frames; what is a kalman filter; what is iou; how to smooth detections; detection flickers
related: pollen-coordinates, pollen-robot, fix-jump
tools: bbox
src: OpenCV, object tracking | https://docs.opencv.org/4.x/d7/d00/tutorial_meanshift.html
---
A detector starts fresh in each frame. It does not know that this ball is the one it saw before. If you always chase "the nearest", the robot wobbles between two balls that are equally far. A **tracker** gives a ball a memory.

## Ways to match balls between frames

| Way | Idea | Good when |
|---|---|---|
| Centroid | The nearest one is the same one | Balls are far apart, high FPS |
| IoU | Boxes that overlap are the same | You have boxes and high FPS |
| Kalman filter | Guess where it goes next, then match | Things move fast, some frames are missing |

**IoU** means intersection over union: shared area divided by total area. 1 is the same box, 0 is no overlap.

A **Kalman filter** mixes a guess with a measurement, and trusts the better one more. For a ball lying still it is more than you need. Start with the simple one.

## Our simple tracker

1. Match each ball to the nearest known one, within 8 inches.
2. Seen **3 times**: believe it. This kills one-frame ghosts.
3. Missing **6 times**: forget it.
4. Mix the old and the new place. This is **smoothing**.

```java file=BallTracker.java with=Ball.java
package org.firstinspires.ftc.teamcode;

import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;

/** Remembers balls from frame to frame. Call update() once for each NEW camera frame. */
public class BallTracker {
    public static class Track {
        public Ball.Kind kind;
        public double x, y;
        int seen, missed;

        public double distance() {
            return Math.hypot(x, y);
        }

        public double bearing() {
            return Math.toDegrees(Math.atan2(y, x));
        }
    }

    private static final double MATCH_IN = 8;      // farther than this is another ball
    private static final int BELIEVE = 3;
    private static final int FORGET = 6;
    private static final double NEW_PART = 0.4;    // 1 is no smoothing, 0.1 is slow

    private final List<Track> tracks = new ArrayList<>();
    private Track locked;

    public void update(List<Ball> balls) {
        List<Ball> left = new ArrayList<>(balls);
        for (Iterator<Track> it = tracks.iterator(); it.hasNext(); ) {
            Track t = it.next();
            Ball best = null;
            double bestDistance = MATCH_IN;
            for (Ball b : left) {
                double d = Math.hypot(b.x - t.x, b.y - t.y);
                if (b.kind == t.kind && d < bestDistance) {
                    best = b;
                    bestDistance = d;
                }
            }
            if (best != null) {
                t.x += NEW_PART * (best.x - t.x);
                t.y += NEW_PART * (best.y - t.y);
                t.seen++;
                t.missed = 0;
                left.remove(best);
            } else if (++t.missed > FORGET) {
                it.remove();
                if (t == locked) locked = null;
            }
        }
        for (Ball b : left) {                       // balls that are new
            Track t = new Track();
            t.kind = b.kind;
            t.x = b.x;
            t.y = b.y;
            t.seen = 1;
            tracks.add(t);
        }
    }

    /** The ball to go for. Stays on the same one until it is gone. */
    public Track target(Ball.Kind kind) {
        if (locked != null && locked.kind == kind) return locked;
        locked = null;
        for (Track t : tracks) {
            if (t.kind == kind && t.seen >= BELIEVE
                    && (locked == null || t.distance() < locked.distance())) locked = t;
        }
        return locked;
    }

    public void clear() {
        tracks.clear();
        locked = null;
    }
}
```

## Tune it

| You see | Change |
|---|---|
| Target jumps to another ball | Smaller `MATCH_IN`, or more FPS |
| Slow to react | Larger `NEW_PART`, smaller `BELIEVE` |
| Robot chases ghosts | Larger `BELIEVE` |
| Gives up when a ball blinks | Larger `FORGET` |

!> Positions are measured from the robot. When the robot turns fast, **all** balls move. If tracks break during turns, turn slower, or use odometry to save balls as field positions.

=== pollen-robot
title: Drive to the ball and pick it up
level: Advanced
ver: SDK 12.0, TU15
sum: One button, a safe state machine, and a sensor that says we really have it
tags: pollen, intake, align, autonomous, teleop assist, beam break, state machine
find: how to make the robot drive to a ball; auto intake; how to align with a ball; automatic pickup in teleop; what if the robot loses the ball; how to count balls in the robot
related: pollen-tracking, pollen-coordinates, mecanum-teleop, intake, sensors-digital, pollen-testing
src: BIOBUZZ Competition Manual, G407 and G408 | https://ftc-docs.firstinspires.org/en/latest/manuals/game_manuals/game_manuals.html
---
```flow
SEARCH -> ALIGN: turn to it -> APPROACH: drive -> GRAB: last inches, blind -> DONE: beam break says yes
```

!> **Seeing a ball is not having a ball.** Only a sensor inside the robot can say that it is in.

## 1. One interface, two cameras

```java file=BallFinder.java with=Ball.java
package org.firstinspires.ftc.teamcode;

import java.util.List;

/** Any camera that can find balls. The rest of the robot does not care which one. */
public interface BallFinder {
    /** Balls from the newest picture, or null if there is no NEW picture since the last call. */
    List<Ball> newBalls();

    /** False if the camera stopped or its data is old. */
    boolean healthy();

    void close();
}
```

### Webcam, with the OpenCV processor

```java file=WebcamBallFinder.java with=Ball.java,BallFinder.java,BallProcessor.java
package org.firstinspires.ftc.teamcode;

import android.util.Size;

import com.qualcomm.robotcore.hardware.HardwareMap;

import org.firstinspires.ftc.robotcore.external.hardware.camera.WebcamName;
import org.firstinspires.ftc.vision.VisionPortal;
import org.opencv.core.Scalar;

import java.util.ArrayList;
import java.util.List;

public class WebcamBallFinder implements BallFinder {
    // Example numbers for 320 x 240. Calibrate your own camera.
    static final double FX = 307, FY = 307, CX = 160, CY = 120;

    private final BallProcessor processor = new BallProcessor(
            new Scalar(18, 90, 70), new Scalar(34, 255, 255), 120, 0.60);   // example colour
    private final VisionPortal portal;
    private List<double[]> last;

    public WebcamBallFinder(HardwareMap hw) {
        portal = new VisionPortal.Builder()
                .setCamera(hw.get(WebcamName.class, "Webcam 1"))
                .setCameraResolution(new Size(320, 240))
                .addProcessor(processor)
                .build();
    }

    @Override
    public List<Ball> newBalls() {
        List<double[]> now = processor.getBalls();
        if (now == last) return null;               // same picture as before
        last = now;
        List<Ball> out = new ArrayList<>();
        for (double[] b : now) {
            double tx = Math.toDegrees(Math.atan((b[0] - CX) / FX));
            double ty = Math.toDegrees(Math.atan((CY - b[1]) / FY));
            out.add(new Ball(Ball.Kind.POLLEN, tx, ty, Math.min(1, b[3])));
        }
        return out;
    }

    @Override
    public boolean healthy() {
        return processor.ageMs() < 250;
    }

    @Override
    public void close() {
        portal.close();
    }

    public VisionPortal getPortal() {
        return portal;
    }
}
```

### Limelight, with a neural pipeline

```java file=LimelightBallFinder.java with=Ball.java,BallFinder.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.hardware.limelightvision.LLResult;
import com.qualcomm.hardware.limelightvision.LLResultTypes;
import com.qualcomm.hardware.limelightvision.Limelight3A;
import com.qualcomm.robotcore.hardware.HardwareMap;

import java.util.ArrayList;
import java.util.List;

public class LimelightBallFinder implements BallFinder {
    private static final double MIN_SCORE = 0.5;     // example: choose it with your test photos

    private final Limelight3A limelight;
    private double lastTime = -1;

    public LimelightBallFinder(HardwareMap hw, int neuralPipeline) {
        limelight = hw.get(Limelight3A.class, "limelight");
        limelight.pipelineSwitch(neuralPipeline);
        limelight.start();
    }

    @Override
    public List<Ball> newBalls() {
        LLResult r = limelight.getLatestResult();
        if (r == null || r.getTimestamp() == lastTime) return null;
        lastTime = r.getTimestamp();
        List<Ball> out = new ArrayList<>();
        if (!r.isValid()) return out;                // new picture, but nothing in it
        for (LLResultTypes.DetectorResult d : r.getDetectorResults()) {
            Ball.Kind kind = kindOf(d.getClassName());
            if (kind != null && d.getConfidence() >= MIN_SCORE) {
                out.add(new Ball(kind, d.getTargetXDegrees(), d.getTargetYDegrees(), d.getConfidence()));
            }
        }
        return out;
    }

    /** The names must be the same as in your labels.txt. */
    private static Ball.Kind kindOf(String name) {
        switch (name) {
            case "pollen": return Ball.Kind.POLLEN;
            case "nectar_red": return Ball.Kind.RED_NECTAR;
            case "nectar_blue": return Ball.Kind.BLUE_NECTAR;
            default: return null;
        }
    }

    @Override
    public boolean healthy() {
        LLResult r = limelight.getLatestResult();
        return limelight.isConnected() && r != null && r.getStaleness() < 250;
    }

    @Override
    public void close() {
        limelight.stop();
    }
}
```

## 2. The collector

It never waits. Each call does a little work and returns, so the driver keeps control.

```java file=BallCollector.java with=Ball.java,BallFinder.java,BallLocator.java,BallTracker.java,MecanumBase.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.hardware.DcMotorEx;
import com.qualcomm.robotcore.hardware.DigitalChannel;
import com.qualcomm.robotcore.hardware.HardwareMap;
import com.qualcomm.robotcore.util.ElapsedTime;
import com.qualcomm.robotcore.util.Range;

import java.util.ArrayList;
import java.util.List;

/** Finds one POLLEN, drives to it and picks it up. Call update() in every loop. */
public class BallCollector {
    public enum State { IDLE, SEARCH, ALIGN, APPROACH, GRAB, DONE, FAILED }

    // Starting numbers. Tune them on your robot.
    static final double TURN_GAIN = 0.015, DRIVE_GAIN = 0.02;
    static final double MAX_TURN = 0.35, MAX_DRIVE = 0.45, GRAB_DRIVE = 0.25;
    static final double ALIGNED_DEG = 5;
    static final double GRAB_AT_IN = 20;             // must be MORE than your blind spot
    static final double MAX_RANGE_IN = 60;
    static final int MAX_BALLS = 4;                  // rule G407

    private final MecanumBase base;
    private final BallFinder finder;
    private final BallLocator locator;
    private final BallTracker tracker = new BallTracker();
    private final DcMotorEx intake;
    private final DigitalChannel beam;

    private final ElapsedTime inState = new ElapsedTime();
    private State state = State.IDLE;
    private boolean wasBlocked;
    private double lastX;                            // how far the ball was when we last saw it
    private int balls;

    public BallCollector(HardwareMap hw, MecanumBase base, BallFinder finder,
                         BallLocator locator, int preloaded) {
        this.base = base;
        this.finder = finder;
        this.locator = locator;
        balls = preloaded;
        intake = hw.get(DcMotorEx.class, "intake");
        beam = hw.get(DigitalChannel.class, "beam");
        beam.setMode(DigitalChannel.Mode.INPUT);
    }

    private void go(State next) {
        state = next;
        inState.reset();
    }

    public void start() {
        tracker.clear();
        go(balls >= MAX_BALLS ? State.FAILED : State.SEARCH);
    }

    public void cancel() {
        if (isBusy()) base.stop();
        intake.setPower(0);
        go(State.IDLE);
    }

    public boolean isBusy() {
        return state != State.IDLE && state != State.DONE && state != State.FAILED;
    }

    private void finish(State end) {
        base.stop();
        intake.setPower(0);
        go(end);
    }

    public void update() {
        // Count balls all the time, also when the driver drives.
        boolean blocked = !beam.getState();          // flip this if your sensor is the other way
        boolean caught = blocked && !wasBlocked;
        wasBlocked = blocked;
        if (caught) balls++;

        // Use each picture only once.
        List<Ball> seen = finder.newBalls();
        if (seen != null) {
            List<Ball> near = new ArrayList<>();
            for (Ball b : seen) {
                if (locator.locate(b) && b.distance() < MAX_RANGE_IN) near.add(b);
            }
            tracker.update(near);
        }
        if (!isBusy()) return;

        if (caught) {
            finish(State.DONE);
            return;
        }
        // GRAB is blind, so it does not need the camera. The others do.
        if (state != State.GRAB && !finder.healthy()) {
            finish(State.FAILED);
            return;
        }

        BallTracker.Track t = tracker.target(Ball.Kind.POLLEN);
        if (t != null) lastX = t.x;
        switch (state) {
            case SEARCH:
                base.stop();
                if (t != null) go(State.ALIGN);
                else if (inState.seconds() > 1.0) finish(State.FAILED);
                break;
            case ALIGN:
                if (t == null) go(State.SEARCH);
                else if (inState.seconds() > 1.5) finish(State.FAILED);
                else if (Math.abs(t.bearing()) < ALIGNED_DEG) go(State.APPROACH);
                else base.drive(0, 0, turnTo(t));
                break;
            case APPROACH:
                // Lost it close to us? Then it is in the blind spot. Go and get it.
                if (t == null) go(lastX < GRAB_AT_IN + 5 ? State.GRAB : State.SEARCH);
                else if (inState.seconds() > 3.0) finish(State.FAILED);
                else if (t.x < GRAB_AT_IN) go(State.GRAB);
                else if (Math.abs(t.bearing()) > 3 * ALIGNED_DEG) go(State.ALIGN);
                else base.drive(Range.clip((t.x - GRAB_AT_IN) * DRIVE_GAIN + 0.12, 0, MAX_DRIVE),
                            0, turnTo(t));
                break;
            case GRAB:
                // The ball is under the camera's view now. Drive slowly, straight on.
                intake.setPower(1);
                base.drive(GRAB_DRIVE, 0, 0);
                if (inState.seconds() > 1.5) finish(State.FAILED);
                break;
            default:
                break;
        }
    }

    /** bearing is + to the left, drive() is + to the right, so there is a minus. */
    private double turnTo(BallTracker.Track t) {
        return Range.clip(-t.bearing() * TURN_GAIN, -MAX_TURN, MAX_TURN);
    }

    public State getState() {
        return state;
    }

    public int getBalls() {
        return balls;
    }

    /** Call this after you launch, or when the driver corrects the count. */
    public void setBalls(int n) {
        balls = Math.max(0, n);
    }
}
```

## 3. One button in TeleOp

```java file=CollectTeleOp.java with=MecanumBase.java,BallCollector.java,WebcamBallFinder.java,BallLocator.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;

@TeleOp(name = "Collect assist", group = "Match")
public class CollectTeleOp extends LinearOpMode {
    @Override
    public void runOpMode() {
        MecanumBase base = new MecanumBase(hardwareMap);
        BallFinder finder = new WebcamBallFinder(hardwareMap);
        // BallFinder finder = new LimelightBallFinder(hardwareMap, 2);
        BallLocator locator = new BallLocator(10, 20, 7, 0, 0);   // example: measure your mount
        BallCollector collector = new BallCollector(hardwareMap, base, finder, locator, 0);

        waitForStart();
        while (opModeIsActive()) {
            // Hold to collect. Let go, and the driver has control at once.
            if (gamepad1.rightBumperWasPressed()) collector.start();
            if (!gamepad1.right_bumper && collector.isBusy()) collector.cancel();
            if (gamepad1.backWasPressed()) collector.setBalls(0);

            BallCollector.State before = collector.getState();
            collector.update();
            if (before != collector.getState()) {
                if (collector.getState() == BallCollector.State.DONE) gamepad1.rumble(250);
                if (collector.getState() == BallCollector.State.FAILED) gamepad1.rumbleBlips(3);
            }

            if (!collector.isBusy()) {
                base.drive(-gamepad1.left_stick_y, gamepad1.left_stick_x, gamepad1.right_stick_x);
            }

            telemetry.addData("Collector", collector.getState());
            telemetry.addData("Balls", "%d of 4", collector.getBalls());
            telemetry.addData("Camera ok", finder.healthy());
            telemetry.update();
        }
        collector.cancel();
        finder.close();
    }
}
```

## In autonomous

```java pseudo
collector.start();
while (opModeIsActive() && collector.isBusy()) {
    collector.update();
}
if (collector.getState() == BallCollector.State.DONE) { /* next step */ }
else { /* plan B: drive on without the ball */ }
```

Every state has a timeout, so this loop always ends.

!> The robot sees balls, not walls or robots. Do not let it collect near your opponents' side, and keep the speed low until you trust it.

## What each safety does

| Risk | Answer in the code |
|---|---|
| Camera unplugged | `healthy()` is false, so it fails and stops |
| Ball disappears | Tracker forgets it, back to SEARCH, then fail |
| Robot stuck | Timeout in each state |
| A fifth ball | `MAX_BALLS` blocks the start. Rule G407 also covers balls you push or trap, so watch your frame |
| Other alliance's NECTAR | It only targets POLLEN. It can still **bump** into others |
| Driver changes their mind | Let go of the button |

=== pollen-performance
title: Make vision fast
level: Advanced
ver: SDK 12.0
sum: Measure first, then fix the slowest part
tags: performance, fps, latency, speed, cpu, bandwidth, pollen
find: how to increase fps; vision is slow; my loop time is slow with a camera; how to reduce latency; camera uses too much cpu
related: visionportal-controls, pollen-testing, fix-fps, expansion-hub
src: FTC, CPU and bandwidth | https://ftc-docs.firstinspires.org/en/latest/apriltag/vision_portal/visionportal_cpu_and_bandwidth/visionportal-cpu-and-bandwidth.html
---
Two numbers matter: **FPS**, how many pictures each second, and **latency**, how old the answer is. A high FPS with old answers is still bad.

## Measure

```java frag
ElapsedTime loop = new ElapsedTime();
while (opModeIsActive()) {
    telemetry.addData("Loop", "%.0f ms", loop.milliseconds());
    loop.reset();
    telemetry.addData("Camera FPS", "%.0f", portal.getFps());
    telemetry.update();
}
```

Latency: film the ball and the Driver Hub together in slow motion with a phone. Take the ball away. Count frames until the screen changes.

## Fixes, from biggest to smallest

1. **Fewer pixels.** 640 x 480 to 320 x 240 is four times less work.
2. **Cut the picture.** Skip everything above the field wall.
3. **Turn off what you do not use.** `portal.setProcessorEnabled(aprilTag, false);`
4. **No live view in a match.** Use `portal.stopLiveView();`. The picture on the hub's own screen output costs time.
5. **MJPEG** saves USB bandwidth when two cameras share a hub.
6. **Do not process a picture twice.** `newBalls()` returns null when nothing is new.
7. AprilTags: a higher `setDecimation` is faster, but sees less far.
8. Read I2C sensors once in each loop, and use [bulk reads](#a/expansion-hub).

## How slow is too slow?

Distance moved before you react = speed x latency. At 30 inches a second and 150 ms, that is 4.5 inches. If it is more than half your intake width, drive slower or make it faster.

## Memory

FPS that gets lower over minutes means a memory leak. Look for `new Mat()` inside `processFrame`, or contours that are not released.

=== pollen-testing
title: Test the detector like an engineer
level: Intermediate
sum: A table of tests, numbers that mean something, and a place to write results
tags: testing, accuracy, checklist, precision, recall, pollen, validation
find: how to test object detection; how do I know if my detector is good; vision test checklist; how to measure accuracy
related: pollen-robot, pollen-performance, judging-portfolio, pollen-project
---
"It works" is not a result. "It found 46 of 50 balls and had 2 false finds" is. It is also a great page for your portfolio.

## The numbers

- **Recall** = balls found / balls that were there
- **Precision** = right finds / all finds
- **Pickup rate** = balls in the robot / tries

A detector with 95% recall and a pickup rate of 40% has a driving problem, not a vision problem.

## Level 1: pictures

- [ ] 20 saved frames with balls: count found and missed
- [ ] 20 frames without balls: must be 0
- [ ] 10 frames with red and blue NECTAR: none called POLLEN

## Level 2: robot stands still

- [ ] Ball at 12, 24, 36, 48 and 60 inches
- [ ] Left edge, middle and right edge
- [ ] Two balls that touch
- [ ] Ball half behind something
- [ ] Yellow paper or a yellow shirt in view
- [ ] Lights on, lights off, window open
- [ ] x and y are within 2 inches of the tape measure, up to 36 inches

## Level 3: robot moves, wheels off the floor first

- [ ] Turns the correct way
- [ ] Stops when you let go of the button
- [ ] Stops when you cover the camera
- [ ] Stops when you pull the camera's USB plug
- [ ] Stops after the timeout when the ball is taken away

## Level 4: on the floor

- [ ] 20 tries from different places. Write down each one
- [ ] 10 tries with a low battery
- [ ] 10 tries next to a wall
- [ ] Never more than 4 balls

## Level 5: match day

- [ ] Camera state is STREAMING in INIT
- [ ] Light checked on the real field, if allowed
- [ ] Driver knows the button and the plan B

## Sheet

| Test | Tries | Good | False finds | Light | Notes |
|---|---|---|---|---|---|
| 24 in, middle | | | | | |
| 48 in, left edge | | | | | |
| Empty field | | | | | |

Change **one** thing, then run the same test again. Otherwise you do not know what helped.

=== pollen-project
title: The 20 stage POLLEN project
level: Intermediate
ver: BIOBUZZ 2026-27, SDK 12.0
sum: One stage at a time, each with a goal, steps, a result to see and a check
tags: project, pollen, checklist, step by step, plan, detection
find: pollen project step by step; where do I start with pollen detection; vision project plan for ftc
related: pollen-overview, pollen-testing, team-roles, judging-portfolio
src: FtcRobotController SDK | https://github.com/FIRST-Tech-Challenge/FtcRobotController
---
Do one stage, tick its box, then go on. Your ticks are saved in this browser. Stages 8 to 12 are only for the trained model. Skip them if colour works well enough.

{{fig:final}}

## Stage 1: Know the game

**Goal:** everyone can say what we pick up and what we must not touch. **You need:** the manual.

1. Read [the game](#a/biobuzz-game) and rules G407, G408 and G410.
2. Write three sentences: what the robot picks up, when, and where it takes it.

**Result:** a page in your notebook. **Mistake to avoid:** starting with code.

- [ ] We wrote down the job

## Stage 2: Choose the method

**Goal:** one clear choice. **You need:** [the comparison](#a/vision-choose).

1. Choose webcam or Limelight.
2. Choose way A, colour, for the first version.
3. Write why. Judges will ask.

- [ ] Method and reasons are written down

## Stage 3: Mount the camera

**Goal:** a stiff mount with known numbers. **You need:** printed mount, tape measure, phone angle app.

1. Follow [camera placement](#a/pollen-hardware).
2. Measure height, tilt and offsets.
3. Shake the robot. Measure again.

**Result:** the same numbers twice. **If not:** the mount bends. Add a second screw.

- [ ] Four mount numbers are on our sheet

## Stage 4: See a picture

**Goal:** a live picture in INIT. **Code:** [`CameraCheck.java`](#code/CameraCheck.java).

1. Plug into USB 3.0 and configure.
2. Press INIT and open the Camera Stream.

**Result:** state is STREAMING and FPS is steady. **If not:** [camera not found](#a/fix-camera).

- [ ] We see a POLLEN on the Driver Hub

## Stage 5: Fix the picture

**Goal:** a sharp ball while the robot turns. **Code:** [`CameraSettings.java`](#code/CameraSettings.java).

1. Set exposure, gain and white balance by hand.
2. Spin the robot. Save frames.

**Result:** the ball stays round. **Mistake to avoid:** leaving auto exposure on.

- [ ] Three camera numbers are on our sheet

## Stage 6: Calibrate

**Goal:** know fx, fy, cx, cy and the true tilt. **Code:** [`calibrate.py`](#code/calibrate.py).

1. Follow [calibration](#a/pollen-calibrate).
2. Do the 36 inch ball check for the tilt.

**Result:** error below 1 pixel. **If not:** the board is bent, or the photos are all alike.

- [ ] Lens numbers are written with their resolution

## Stage 7: Detect by colour

**Goal:** find balls in saved frames, then live. **Code:** [`find_pollen.py`](#code/find_pollen.py) and [`BallProcessor.java`](#code/BallProcessor.java).

1. Find your range with the [colour tool](#a/hsv-tool).
2. Test on the laptop, then on the robot.

**Result:** every near ball has a circle, and the empty field has none. **If not:** [false finds](#a/fix-false) or [nothing found](#a/fix-notfound).

- [ ] 20 of 20 frames are right, or we know why not

## Stage 8: Collect photos (model only)

**Goal:** varied photos from the robot's camera. **Guide:** [dataset](#a/pollen-dataset).

**Result:** at least three sessions in different places. **Mistake to avoid:** 500 photos of one spot.

- [ ] Photos have no people in them

## Stage 9: Label (model only)

**Goal:** a tight box on every ball. **Guide:** [labels](#a/pollen-annotate).

**Result:** a second person checked 50 random photos. **Mistake to avoid:** skipping far balls in some photos but not in others.

- [ ] Our label rules are written down

## Stage 10: Train (model only)

**Goal:** a first model. **Guide:** [Limelight trainer](#a/limelight-neural), or [YOLO](#a/pollen-train) to learn.

1. Do a short training first, to see that everything works.
2. Then the long one.

**Result:** loss goes down, then gets flat. **If not:** check the labels before you change settings.

- [ ] First model is trained

## Stage 11: Judge the model (model only)

**Goal:** honest numbers. **Use:** the test photos, once.

**Result:** precision and recall, and a folder with every mistake. **Next:** take more photos of what failed.

- [ ] We looked at each mistake

## Stage 12: Put it on the Limelight (model only)

**Goal:** boxes on the Limelight page. **Guide:** [which file runs where](#a/pollen-export).

1. Upload the `.tflite` and `labels.txt`. Engine: cpu.
2. Write down the FPS.

**Result:** right names, steady boxes. **If not:** [model does not load](#a/fix-model).

- [ ] FPS on the real camera is written down

## Stage 13: Angles

**Goal:** pixel to degrees. **Guide:** [coordinates](#a/pollen-coordinates).

**Result:** ball in the middle gives 0. Ball to the right gives plus. Ball nearer gives a lower ty.

- [ ] All three signs are right

## Stage 14: Inches

**Goal:** x and y from the robot centre. **Code:** [`BallLocator.java`](#code/BallLocator.java).

**Result:** within 2 inches at 24 and 36 inches. **If not:** [wrong distance](#a/fix-distance).

- [ ] The five point table is filled in

## Stage 15: Track

**Goal:** stay on one ball. **Code:** [`BallTracker.java`](#code/BallTracker.java).

1. Put two balls at the same distance.
2. Cover one for a moment.

**Result:** the target does not jump. **If not:** [jumping target](#a/fix-jump).

- [ ] Target is steady for 10 seconds

## Stage 16: Turn to the ball

**Goal:** the robot faces it. **Code:** the ALIGN state in [`BallCollector.java`](#code/BallCollector.java).

1. Robot on blocks. Check the direction of the wheels.
2. On the floor, ball 20° to the side.

**Result:** stops within 5°, no wobble. **If not:** lower `TURN_GAIN`.

- [ ] It turns the right way from both sides

## Stage 17: Drive and grab

**Goal:** ball goes into the intake. **Guide:** [drive and pick up](#a/pollen-robot).

1. Measure your blind spot. Set `GRAB_AT_IN` a little above it.
2. Start at half speed.

**Result:** the ball is inside. **Mistake to avoid:** switching the intake on too late.

- [ ] 5 in a row at half speed

## Stage 18: Prove it

**Goal:** the beam break counts right. **Guide:** [beam breaks](#a/sensors-digital).

1. Push 4 balls in by hand.
2. Reverse one out. What does the count say?

**Result:** the count is right, or the driver can correct it.

- [ ] It never starts with 4 balls inside

## Stage 19: Break it on purpose

**Goal:** it fails safely. **Guide:** [test list](#a/pollen-testing).

Cover the camera. Pull the plug. Take the ball away. Block the robot.

**Result:** the robot stops each time and the driver gets control.

- [ ] All four tests stop the robot

## Stage 20: Match ready

**Goal:** the drivers trust it. **You need:** the drivers and 20 practice matches.

1. Time the pickup with and without help. Is it really faster?
2. If not, use it only where the driver cannot see well.
3. Write the results in your portfolio.

- [ ] We have numbers for with and without
- [ ] Driver has a plan B
- [ ] Code is saved in two places
