=== vision-start
title: How a robot sees
level: Beginner
sum: Pixels, frames, resolution, and the path from a camera to a moving wheel
tags: computer vision, pixel, frame, fps, resolution, latency, camera
find: what is computer vision; what is a pixel; what is fps; what is latency; how does a robot see; which resolution should I use
related: vision-color, vision-choose, visionportal-start, pollen-overview
tools: fov
src: FTC computer vision overview | https://ftc-docs.firstinspires.org/en/latest/programming_resources/vision/vision_overview/vision-overview.html
---
You see a yellow ball. A robot sees a table of numbers. **Computer vision** is the work of turning those numbers into "there is a ball, 20° to the left".

```flow
Camera: light to pixels -> Detector: which pixels matter -> Maths: pixels to angle and distance -> Motors: turn and drive
```

## The words

- **Pixel**: one dot of the picture. It has three numbers for its colour.
- **Frame**: one full picture.
- **FPS**: frames per second. How many pictures the robot looks at each second.
- **Resolution**: how many pixels. 640 x 480 is 640 across and 480 down.
- **Latency**: how old the answer is when you get it.

## Where is pixel (0, 0)?

In the **top left** corner. x grows to the right. y grows **down**. New people always get y wrong.

{{tool:pixel}}

## More pixels or more speed?

Twice the width and twice the height is four times the work. That lowers FPS and adds latency. While the robot waits for an answer, it keeps moving: at 40 inches a second and 100 ms latency, it has gone 4 inches.

So start small: **320 x 240** for a colour ball, **640 x 480** for AprilTags. Go higher only if the target is too small to find.

{{tool:fov}}

## What makes a picture bad

| Problem | Looks like | Fix |
|---|---|---|
| Motion blur | Ball is a long smear | Shorter exposure |
| Too bright | White patches | Lower gain or exposure |
| Too dark | Grainy | More light or more gain |
| Out of focus | Soft edges | Turn the lens ring |
| Wrong white balance | Yellow looks orange | Set it by hand |

> Better picture first, better code second. No code can repair a smear.

=== vision-color
title: Colour spaces: RGB, BGR, HSV and YCrCb
level: Beginner
sum: Four ways to write the same colour, and which one finds a ball
tags: hsv, rgb, bgr, ycrcb, colour space, hue
find: what is hsv; difference between rgb and hsv; why are my colours wrong in opencv; what is bgr; what is ycrcb; how to find the hsv value of a ball
related: hsv-tool, pollen-opencv, sensors-color-distance, visionportal-blobs
tools: hsv
src: FTC colour spaces | https://ftc-docs.firstinspires.org/en/latest/color_processing/color-spaces/color-spaces.html
src: OpenCV colour conversions | https://docs.opencv.org/4.x/de/d25/imgproc_color_conversions.html
---
## RGB

Red, green and blue, each 0 to 255. Easy for a screen, hard for a robot. If a shadow falls on a yellow ball, **all three** numbers change.

## BGR

The same three, in the other order. OpenCV on a **laptop** loads pictures as BGR. The FTC SDK gives your code **RGB** frames. Mix them and red becomes blue.

## HSV

- **Hue**: which colour, like a position on a colour wheel
- **Saturation**: how strong the colour is. Grey has almost none
- **Value**: how bright

A shadow mostly changes Value. Hue stays close. That is why people like HSV for finding coloured things.

!> Hue has different scales. OpenCV uses **0 to 179**. Android's `Color.colorToHSV` and most paint apps use **0 to 360**. Divide by 2 to go to OpenCV.

Red is special. It sits at both ends, near 0 and near 179. For red you need two ranges, or YCrCb.

## YCrCb

- **Y**: brightness
- **Cr**: how red
- **Cb**: how blue

The SDK's ready colours `ColorRange.RED`, `BLUE` and `YELLOW` use this one.

## Try it

{{tool:hsv}}

1. Click the biggest yellow ball. See which pixels turn white.
2. Press **Darker light**. The ball loses parts. Lower *Value min* until it comes back.
3. Look at the yellow sign in the back. It is the same colour as a ball. Colour alone cannot tell them apart. **Roundness** can.

=== vision-methods
title: Masks, contours, templates and neural networks
level: Intermediate
sum: The main ways to find something in a picture, in plain words
tags: threshold, mask, contour, erosion, dilation, template matching, machine learning, opencv
find: what is a mask in opencv; what is a contour; what is erosion and dilation; what is template matching; how does machine learning detection work; what is opencv
related: vision-choose, vision-color, pollen-opencv, pollen-train
tools: hsv, bbox
src: OpenCV tutorials for Python | https://docs.opencv.org/4.x/d6/d00/tutorial_py_root.html
---
**OpenCV** is a free library full of vision tools. It is already inside the FTC SDK.

{{img:ball-steps|Real OpenCV output on our own photo. The mask has small gaps, cleaning fills them, then the biggest round shape gets a circle. The ball is from the DECODE season.}}

## Thresholding: make a mask

Ask each pixel: are you in my colour range? Yes is white, no is black. This black and white picture is a **mask**.

## Erosion and dilation: clean it

- **Erosion** peels one layer off every white area. Small dots vanish.
- **Dilation** adds one layer. Small holes close.

Erode then dilate removes noise. This is called **opening**. Dilate then erode fills holes, and is called **closing**.

## Contours: find the shapes

A **contour** is the outline of one white area. From it you get:

- area, centre and bounding box
- **circularity**: 1 is a perfect circle
- **aspect ratio**: long side divided by short side. A ball is close to 1

## Template matching: look for a copy

Slide a small sample picture over the big one and find where it fits best. It is simple, but it fails when the object is nearer, farther or turned. A ball changes size all the time, so this is a poor choice for POLLEN.

## Machine learning: show it examples

You collect hundreds of pictures and draw a box around every ball. A program learns what a ball looks like. Later it returns boxes, each with a **class** and a **confidence** from 0 to 1.

It copes with shadows and odd backgrounds much better. But it needs data, training and stronger hardware.

```flow
Mask: fast and simple -> Contour filters: adds shape -> Neural network: learns from pictures
```

## The same ball, two ways to fail

- **Colour** fails when the light changes or a yellow sign is behind.
- **A network** fails on things it never saw: a new gym, a new angle, a ball half hidden.

Test both on the pictures that went wrong, not on the ones that look nice.

=== vision-choose
title: Which vision method should we use?
level: Beginner
ver: SDK 12.0, manual TU15
sum: Webcam or Limelight, colour or network, and what FTC allows
tags: limelight, webcam, huskylens, choose, compare, neural network, legal
find: webcam or limelight; do we need machine learning; is the limelight legal in ftc; can I use openmv or oak-d; can the control hub run yolo; tensorflow in ftc
related: visionportal-start, limelight-start, pollen-hardware, pollen-export
src: FTC SDK release notes | https://github.com/FIRST-Tech-Challenge/FtcRobotController#release-information
src: BIOBUZZ Competition Manual, R702 and R707 | https://ftc-docs.firstinspires.org/en/latest/manuals/game_manuals/game_manuals.html
---
## Start from the job

| You want to | Use |
|---|---|
| Aim at a HIVE CELL | [AprilTags](#a/apriltag-biobuzz), webcam or Limelight |
| Find a yellow ball on grey tiles | Colour and shape, webcam or Limelight |
| Find balls in hard light, or half hidden | Neural network on a Limelight |
| Know the colour of a ball **inside** the robot | [Colour sensor](#a/sensors-color-distance) |
| Know that a ball is inside | [Beam break](#a/sensors-digital) |

## Compare the hardware

| | Webcam and VisionPortal | Limelight 3A |
|---|---|---|
| Work is done on | The Control Hub | The Limelight itself |
| Price | Low | Higher |
| AprilTags | Yes | Yes |
| Colour | Yes | Yes |
| Neural network | **Not built in** | Yes, runs on its CPU |
| Setup | All in Java | Web page, then a little Java |

## What the rules say

- The **Limelight 3A** is the only programmable vision computer you may use (R702). The Limelight 3G, OpenMV and Luxonis OAK are named as **not** allowed.
- HuskyLens and Pixy2 are named as allowed.
- USB webcams are fine (R707). Stereo cameras are not.

Check the newest manual before you buy.

{{img:webcam-limelight|Webcams and a Limelight 3A next to a robot.}}

## What about neural networks on the Control Hub?

Older guides show **TensorFlow** in the FTC SDK. It was **removed**. In SDK 12.0 there is no built-in way to run a YOLO or TFLite model on the Control Hub. Some teams add their own runtime. FTC does not support that, it is slow on this hub, and it can break other code. We do not teach it as a normal path.

> A model that runs fast on your laptop tells you nothing about the robot. The laptop may be many times faster.

## Our advice

1. **Beam break** in the intake first. Cheap, and it always tells the truth.
2. Webcam with **colour and shape** for POLLEN. One evening of work.
3. Is it good enough in your gym **and** at an event? Then stop here.
4. If not, use a Limelight, first with colour, then with a trained model.

=== hsv-tool
title: Measure the colour of a real ball
level: Beginner
sum: Photos from your own camera, then a colour range you can trust
tags: hsv, calibration, colour range, threshold, measure
find: how to calibrate colour detection; how to find the right hsv range; my colour detection works at home but not at the event; how to take photos with the robot camera
related: vision-color, pollen-calibrate, visionportal-blobs, visionportal-controls
tools: hsv
src: SDK sample UtilityCameraFrameCapture.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/UtilityCameraFrameCapture.java
---
Never copy a colour range from the internet. Your camera, its settings and the light all change the numbers. Measure your own.

## Steps

1. Set exposure and white balance **by hand** first. See [camera controls](#a/visionportal-controls). If you change them later, measure again.
2. Take frames with the robot's own camera. Copy the SDK sample **UtilityCameraFrameCapture** into your code and press X for each photo.
3. Get about 20: near, far, in shadow, in bright light, with red and blue NECTAR next to it.
4. Copy the pictures from the robot to your laptop. They are named `VisionPortal-CameraFrameCapture-000000.png` and so on.
5. Load one in the tool. Click the ball. The sliders jump to a first guess.

{{tool:hsv}}

6. Load the next picture. Widen the range just enough. Repeat until it works on all of them.
7. Now load a picture with **no ball**. Nothing should be found.
8. Copy the `ColorRange` into your Java.

## At an event

Ask if there is time to calibrate on the real field. Keep two or three saved ranges in your code and switch between them with the D-pad during INIT.

> Photos you load here stay on your device. The page does not send them anywhere.
