=== visionportal-start
title: VisionPortal: your first camera program
level: Beginner
ver: SDK 12.0
sum: Plug in a webcam, see the picture, and understand portal and processor
tags: visionportal, webcam, camera, preview, processor, setup
find: how to use a webcam in ftc; how to set up visionportal; how to see the camera on the driver hub; what is a vision processor; which webcam is legal
related: visionportal-blobs, visionportal-controls, apriltag-basics, fix-camera
src: VisionPortal previews | https://ftc-docs.firstinspires.org/en/latest/apriltag/vision_portal/visionportal_previews/visionportal-previews.html
src: VisionPortal guide | https://ftc-docs.firstinspires.org/en/latest/apriltag/vision_portal/visionportal_overview/visionportal-overview.html
---
**VisionPortal** is the camera system in the FTC SDK. It has two parts:

- The **portal** opens the camera and shows the preview.
- A **processor** does the work on each frame: find tags, find colours, or your own code.

```flow
Webcam -> VisionPortal: opens the camera -> Processor: finds things -> Your OpMode: asks for the results
```

One portal can have several processors, and you can turn each one on and off.

## Connect

1. Plug the webcam into the Control Hub's blue **USB 3.0** port.
2. In the configuration, press Scan. "Webcam 1" shows up. Save.
3. Tie the cable near the plug, so it cannot shake loose.

{{img:webcam-hub|A webcam on a Control Hub.}}

## The program

```java file=CameraCheck.java
package org.firstinspires.ftc.teamcode;

import android.util.Size;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;

import org.firstinspires.ftc.robotcore.external.hardware.camera.WebcamName;
import org.firstinspires.ftc.vision.VisionPortal;
import org.firstinspires.ftc.vision.apriltag.AprilTagProcessor;

@TeleOp(name = "Camera check", group = "Vision")
public class CameraCheck extends LinearOpMode {
    @Override
    public void runOpMode() {
        AprilTagProcessor tags = new AprilTagProcessor.Builder().build();

        VisionPortal portal = new VisionPortal.Builder()
                .setCamera(hardwareMap.get(WebcamName.class, "Webcam 1"))
                .setCameraResolution(new Size(640, 480))
                .setStreamFormat(VisionPortal.StreamFormat.MJPEG)
                .addProcessor(tags)
                .build();

        // Camera Stream on the Driver Hub works only during INIT, so this loop runs there too.
        while (opModeInInit() || opModeIsActive()) {
            telemetry.addLine("Three dots, then Camera Stream, to see the picture");
            telemetry.addData("Camera", portal.getCameraState());
            telemetry.addData("FPS", "%.0f", portal.getFps());
            telemetry.addData("Tags seen", tags.getDetections().size());
            telemetry.update();
            sleep(50);
        }
        portal.close();
    }
}
```

## Test it

1. Press INIT. Wait until the state says **STREAMING**. It can take a few seconds.
2. On the Driver Hub: three dots, **Camera Stream**. Tap the picture to get a new one.
3. FPS should stay steady. If it jumps, lower the resolution.

!> **Camera Stream** on the Driver Hub works only **before** START. That is normal.

There is a second picture, called **LiveView**. The Control Hub makes it by itself, and it is separate from Camera Stream. You see it on a screen in the HDMI port of the hub, or on a laptop with the free program scrcpy.

## Common mistakes

- The name is "Webcam 1" with a space and a capital W.
- A resolution the camera does not have. The error message lists the ones it does.
- Asking for results before the state is STREAMING.
- Two portals on the same camera. Use one portal with two processors.

=== visionportal-blobs
title: Find coloured balls with the SDK
level: Intermediate
ver: SDK 12.0
sum: The ready-made blob finder, with size and roundness filters
tags: colorbloblocator, blob, colour, circle, visionportal, filter
find: how to detect a yellow ball; colorbloblocatorprocessor example; how to filter blobs; how to find a ball with a webcam; what is circularity
related: pollen-opencv, vision-color, hsv-tool, pollen-robot
tools: hsv
src: FTC colour locator guide | https://ftc-docs.firstinspires.org/en/latest/color_processing/color-locator-discover/color-locator-discover.html
src: SDK sample ConceptVisionColorLocator_Circle.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/ConceptVisionColorLocator_Circle.java
---
A **blob** is a group of pixels with the right colour. The SDK has a processor that finds them. You do not need to write any OpenCV.

{{img:ball-detected|The SDK finding a real ball, seen on the Driver Station. It is a DECODE ball, and POLLEN works the same way with another colour.}}

```java file=YellowBalls.java
package org.firstinspires.ftc.teamcode;

import android.graphics.Color;
import android.util.Size;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;
import com.qualcomm.robotcore.util.SortOrder;

import org.firstinspires.ftc.robotcore.external.hardware.camera.WebcamName;
import org.firstinspires.ftc.vision.VisionPortal;
import org.firstinspires.ftc.vision.opencv.Circle;
import org.firstinspires.ftc.vision.opencv.ColorBlobLocatorProcessor;
import org.firstinspires.ftc.vision.opencv.ColorRange;
import org.firstinspires.ftc.vision.opencv.ImageRegion;

import java.util.List;

@TeleOp(name = "Yellow balls", group = "Vision")
public class YellowBalls extends LinearOpMode {
    @Override
    public void runOpMode() {
        ColorBlobLocatorProcessor finder = new ColorBlobLocatorProcessor.Builder()
                .setTargetColorRange(ColorRange.YELLOW)     // start here, then measure your own
                .setContourMode(ColorBlobLocatorProcessor.ContourMode.EXTERNAL_ONLY)
                .setRoi(ImageRegion.entireFrame())
                .setBlurSize(5)
                .setDrawContours(true)
                .setBoxFitColor(0)                          // 0 hides the boxes
                .setCircleFitColor(Color.rgb(212, 255, 26))
                .build();

        VisionPortal portal = new VisionPortal.Builder()
                .setCamera(hardwareMap.get(WebcamName.class, "Webcam 1"))
                .setCameraResolution(new Size(320, 240))
                .addProcessor(finder)
                .build();

        while (opModeInInit() || opModeIsActive()) {
            List<ColorBlobLocatorProcessor.Blob> blobs = finder.getBlobs();

            // Throw away small dots and shapes that are not round.
            ColorBlobLocatorProcessor.Util.filterByCriteria(
                    ColorBlobLocatorProcessor.BlobCriteria.BY_CONTOUR_AREA, 80, 20000, blobs);
            ColorBlobLocatorProcessor.Util.filterByCriteria(
                    ColorBlobLocatorProcessor.BlobCriteria.BY_CIRCULARITY, 0.6, 1.0, blobs);
            // Biggest first. The biggest is usually the nearest.
            ColorBlobLocatorProcessor.Util.sortByCriteria(
                    ColorBlobLocatorProcessor.BlobCriteria.BY_CONTOUR_AREA,
                    SortOrder.DESCENDING, blobs);

            telemetry.addData("Balls", blobs.size());
            for (ColorBlobLocatorProcessor.Blob b : blobs) {
                Circle c = b.getCircle();
                telemetry.addLine(String.format("x %.0f  y %.0f  radius %.0f  round %.2f",
                        c.getX(), c.getY(), c.getRadius(), b.getCircularity()));
            }
            telemetry.update();
            sleep(50);
        }
        portal.close();
    }
}
```

## The filters

| Filter | Meaning | A ball |
|---|---|---|
| `BY_CONTOUR_AREA` | Number of pixels | Depends on distance |
| `BY_CIRCULARITY` | 1 is a perfect circle | High, unless half hidden |
| `BY_ASPECT_RATIO` | Long side divided by short side | Near 1 |
| `BY_DENSITY` | How full the shape is | High |

## Make it better

1. Put your own range in, with the [colour tool](#a/hsv-tool):

```java frag
ColorRange mine = new ColorRange(
        ColorSpace.HSV,
        new Scalar(18, 90, 70),       // example numbers
        new Scalar(34, 255, 255));
```

2. Cut off the top of the picture, where no balls can be, with `ImageRegion.asUnityCenterCoordinates(-1, 0.3, 1, -1)`. The corners are left, top, right, bottom, from -1 to 1. Fewer pixels, fewer false finds, more speed.
3. Two balls that touch look like one blob that is not round. Check `BY_ASPECT_RATIO`: near 2 may mean two balls.

## What it does not know

This finds **yellow, round things**. It does not know what POLLEN is. A yellow shirt or sign can fool it. The full [POLLEN project](#a/pollen-overview) shows how to deal with that.

=== visionportal-controls
title: Exposure, gain and white balance
level: Intermediate
ver: SDK 12.0
sum: Set the camera by hand so that the picture is the same in every match
tags: exposure, gain, white balance, camera control, blur, visionportal
find: how to set exposure; picture is blurry when the robot moves; how to set camera gain; how to set white balance; camera too bright; detection changes with light
related: visionportal-start, hsv-tool, fix-vision-image, pollen-performance
src: FTC camera controls | https://ftc-docs.firstinspires.org/en/latest/apriltag/vision_portal/visionportal_camera_controls/visionportal-camera-controls.html
src: SDK sample ConceptAprilTagOptimizeExposure.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/ConceptAprilTagOptimizeExposure.java
---
A webcam changes its settings by itself. Good for a video call, bad for a robot. If the picture changes, your colour numbers are wrong.

- **Exposure**: how long light comes in for one frame. Short is sharp but dark.
- **Gain**: makes a dark picture brighter. It adds grain.
- **White balance**: makes white look white under warm or cold lamps.

```java file=CameraSettings.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.util.ElapsedTime;
import com.qualcomm.robotcore.util.Range;

import org.firstinspires.ftc.robotcore.external.hardware.camera.controls.ExposureControl;
import org.firstinspires.ftc.robotcore.external.hardware.camera.controls.GainControl;
import org.firstinspires.ftc.robotcore.external.hardware.camera.controls.WhiteBalanceControl;
import org.firstinspires.ftc.vision.VisionPortal;

import java.util.concurrent.TimeUnit;

/** Sets a webcam by hand. Not every camera has every control. */
public class CameraSettings {
    public static boolean apply(LinearOpMode op, VisionPortal portal,
                                long exposureMs, int gain, int whiteBalanceK) {
        // Controls only work when the camera is streaming.
        ElapsedTime timer = new ElapsedTime();
        while (portal.getCameraState() != VisionPortal.CameraState.STREAMING) {
            if (op.isStopRequested() || timer.seconds() > 6) return false;
            op.sleep(20);
        }

        ExposureControl exposure = portal.getCameraControl(ExposureControl.class);
        if (exposure.getMode() != ExposureControl.Mode.Manual) {
            exposure.setMode(ExposureControl.Mode.Manual);
            op.sleep(50);
        }
        long min = exposure.getMinExposure(TimeUnit.MILLISECONDS);
        long max = exposure.getMaxExposure(TimeUnit.MILLISECONDS);
        boolean ok = exposure.setExposure(
                Math.max(min, Math.min(max, exposureMs)), TimeUnit.MILLISECONDS);
        op.sleep(20);

        GainControl g = portal.getCameraControl(GainControl.class);
        g.setGain(Range.clip(gain, g.getMinGain(), g.getMaxGain()));
        op.sleep(20);

        WhiteBalanceControl wb = portal.getCameraControl(WhiteBalanceControl.class);
        wb.setMode(WhiteBalanceControl.Mode.MANUAL);
        wb.setWhiteBalanceTemperature(Range.clip(whiteBalanceK,
                wb.getMinWhiteBalanceTemperature(), wb.getMaxWhiteBalanceTemperature()));
        return ok;
    }
}
```

Use it right after you build the portal:

```java pseudo
CameraSettings.apply(this, portal, 6, 100, 4600);
```

## Find good numbers

1. Exposure first. Spin the robot and lower it until the ball is not smeared. For AprilTags, the SDK sample starts at **6 ms**.
2. Raise gain until you can see the colour well.
3. White balance last. Put white paper in front. It should look white.
4. Write the three numbers down. Measure your colour range **after** this.

{{img:exposure|The same object at five exposure settings. Small changes make a big difference.}}

## One warning

Changing one of these at an event means your colour numbers must be measured again. Keep both together in one file.

=== visionportal-custom
title: Write your own vision processor
level: Advanced
ver: SDK 12.0
sum: Run OpenCV on each frame and draw on the preview
tags: visionprocessor, opencv, custom, processframe, mat, canvas
find: how to write a custom vision processor; how to use opencv in ftc; processframe example; how to draw on the camera preview; opencv pipeline ftc
related: pollen-opencv, visionportal-start, vision-methods, pollen-performance
src: VisionPortal processors | https://ftc-docs.firstinspires.org/en/latest/apriltag/vision_portal/vision_processor_init/vision-processor-init.html
src: OpenCV Java docs | https://docs.opencv.org/4.x/javadoc/index.html
---
When the ready-made processors are not enough, write your own. Three methods:

| Method | When it runs | Your job |
|---|---|---|
| `init` | Once | Remember width and height |
| `processFrame` | For every frame | Find things |
| `onDrawFrame` | For every preview | Draw |

Here is a small one. It measures how bright the middle of the picture is.

```java file=BrightnessProcessor.java
package org.firstinspires.ftc.teamcode;

import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;

import org.firstinspires.ftc.robotcore.internal.camera.calibration.CameraCalibration;
import org.firstinspires.ftc.vision.VisionProcessor;
import org.opencv.core.Core;
import org.opencv.core.Mat;
import org.opencv.core.Rect;
import org.opencv.imgproc.Imgproc;

public class BrightnessProcessor implements VisionProcessor {
    private Rect box;
    private final Mat gray = new Mat();          // made once, used for every frame
    private final Paint paint = new Paint();
    private volatile double brightness;          // volatile: another thread reads it

    @Override
    public void init(int width, int height, CameraCalibration calibration) {
        box = new Rect(width / 4, height / 4, width / 2, height / 2);
        paint.setColor(Color.rgb(212, 255, 26));
        paint.setStyle(Paint.Style.STROKE);
        paint.setStrokeWidth(6);
    }

    @Override
    public Object processFrame(Mat frame, long captureTimeNanos) {
        Mat middle = frame.submat(box);
        Imgproc.cvtColor(middle, gray, Imgproc.COLOR_RGB2GRAY);   // frames are RGB here
        middle.release();
        brightness = Core.mean(gray).val[0];
        return brightness;                       // comes back in onDrawFrame
    }

    @Override
    public void onDrawFrame(Canvas canvas, int w, int h, float scale, float density, Object result) {
        canvas.drawRect(box.x * scale, box.y * scale,
                (box.x + box.width) * scale, (box.y + box.height) * scale, paint);
    }

    public double getBrightness() {
        return brightness;
    }
}
```

Add it with `.addProcessor(new BrightnessProcessor())`.

## Four rules

1. **Make a Mat once.** A `Mat` is an OpenCV picture. A new one in every frame fills the memory and the app crashes after some minutes.
2. **Release** what you must create inside the frame, like `submat` and contours.
3. **Never wait** in `processFrame`. No sleep, no hardware calls, no telemetry.
4. `processFrame` runs in **another thread**. Share results with `volatile`, or hand over a new list that you never change again.

A full ball detector built like this is in [Find POLLEN with OpenCV](#a/pollen-opencv).
