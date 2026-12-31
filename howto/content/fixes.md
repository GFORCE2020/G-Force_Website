=== fix-motor
title: A motor does not move
area: Motors and servos
sum: Sort it out in two minutes: code, cable or motor
tags: motor, dead, not moving, stuck, hums
find: motor will not move; motor not working; motor hums but does not turn; motor gets hot; one motor is slow
related: motor-direction, hub-ports, robot-config, fix-config, test-opmode
---
## What you see

You give power and nothing happens, or it only hums.

## Likely causes

- Wrong port or name in the configuration
- A plug that is not fully in
- The code never sends power, or another line sets it to 0 right after
- The mechanism is stuck

## Check

1. Lift the robot. Put `motor.getPower()` and `motor.getCurrentPosition()` in telemetry.
2. Power shows 0? It is the **code**. Look for a second `setPower` in the loop.
3. Power is fine but nothing turns? Put this motor's plug in a port that works.
4. Works there? Then it is the port or the configuration. Still dead? Then it is the cable or the motor.
5. Hums? Stop at once. Turn the mechanism by hand with the power off.

## Fix

Correct the configuration, push the plug in until it clicks, or replace the cable. For a stuck mechanism, find the rubbing part first. Not sure about the motor? [Test it alone](#a/motor-check).

## Stop it happening again

Label both ends of each cable. Hold plugs with a tie. Run a [motor test](#code/MotorTest.java) before each event.

=== fix-encoder
title: An encoder stays at 0 or counts the wrong way
area: Motors and servos
sum: Cable, reset or direction
tags: encoder, ticks, zero, wrong direction
find: encoder does not change; encoder reads 0; encoder counts backwards; encoder jumps; motor runs away in run to position
related: motor-encoder, encoders, pid-basics
---
## What you see

The position does not change, goes down when it should go up, or `RUN_TO_POSITION` runs away.

## Likely causes

- The small encoder cable is loose, or in another motor's port
- The encoder was reset in the middle of the match
- Motor direction and encoder direction do not agree

## Check

1. Set no power. Turn the motor by hand and watch `getCurrentPosition()`.
2. No change? Swap the encoder cable with one that works.
3. It counts? Now give +0.2 power. The number must go **up**.

## Fix

- No count: new cable or the correct port. Motor 1 uses encoder port 1.
- Wrong way with a built-in encoder: use `setDirection`. It turns both around together.
- An **external** encoder, such as an odometry pod: change the sign in your code.

## Stop it happening again

Put encoder values on the first telemetry page. Look at them in INIT.

=== fix-servo
title: A servo does not move, shakes or gets hot
area: Motors and servos
sum: Plug direction, position limits and power
tags: servo, jitter, hot, not moving, claw
find: servo not working; servo shakes; servo is hot; servo moves to the wrong position; servo twitches
related: servo-basics, crservo, hub-ports
---
## What you see

Nothing, a shaking servo, or a very hot one.

## Likely causes

- Plug turned around
- The number you send never changes
- It pushes against something it cannot move
- Too much load on the hub's servo power
- A continuous servo that is configured as a normal one, or the other way round

## Check

1. Take the horn off and run [`ServoFinder.java`](#code/ServoFinder.java). Does it turn freely?
2. Yes? Then the mechanism is too stiff, or your position is too far.
3. No? Check the plug. The signal wire goes on the side marked S.
4. Try another servo in the same port.

## Fix

Change the end position so that it only touches. Straighten the mechanism. For strong servos, look at a legal servo power module in the manual. [Servo power](#a/servo-power) shows how to work it out.

## Stop it happening again

Never send a position past the hard stop. Touch servos after practice. Warm is fine, hot is not.

=== fix-drive
title: The robot drives crooked or the wrong way
area: Motors and servos
sum: Wheel order, directions and a dragging wheel
tags: mecanum, drive, strafe, drift, crooked
find: robot does not drive straight; robot turns when it should strafe; mecanum does not strafe; robot drives backwards; robot drifts to one side
related: mecanum-drive, mecanum-teleop, motor-direction, field-centric
---
## What you see

Forward goes backward, sideways turns the robot, or it slowly drifts.

## Likely causes

- Two motor names are swapped
- One motor has the wrong direction
- Mecanum wheels are in the wrong corner. From above, the rollers must form an **X**
- One wheel does not touch the floor, or one side rubs

## Check

1. Robot on blocks. Run one motor at a time. Right wheel? Right direction?
2. Look from above. Rollers make an X?
3. Push it by hand with the power off. Does it roll straight?
4. Weigh or lift each corner. All about the same?

## Fix

| You see | Fix |
|---|---|
| Forward turns | One side is reversed |
| Sideways turns | Swapped names, or a wheel in the wrong corner |
| Field centric slowly goes wrong | Reset the heading, check the hub's mounting direction |
| Small drift | Friction or weight. Use the IMU to hold the angle |

## Stop it happening again

Keep a one-button wheel test OpMode on the hub. Run it after each repair.

=== fix-sensor
title: A sensor gives nothing or nonsense
area: Sensors
sum: Port type, address, cable and light
tags: sensor, i2c, digital, analog, color sensor, distance
find: sensor not working; color sensor reads 0; distance sensor says 8190; touch sensor always pressed; i2c sensor not found; beam break does not work
related: sensors-digital, sensors-color-distance, sensors-analog, hub-ports
---
## What you see

The value is always the same, jumps around, or the OpMode says the device is not found.

## Likely causes

- Wrong port **type**. I2C, digital and analog plugs fit into each other
- Second channel of a digital port. A REV Touch Sensor uses 1, 3, 5 or 7
- Two I2C sensors with the same address on the same bus
- Sunlight, or a surface that is too shiny or too black

## Check

1. Show the raw value in telemetry. Nothing else in the loop.
2. Move the plug to another port of the same type, and change the configuration too.
3. Distance sensors return a very large number when they see nothing. That is normal.
4. Digital sensors: is it just upside down? Many say `false` when pressed.

## Fix

Put each I2C sensor with the same address on its own bus. Shade colour sensors. Turn the value around with `!`. More on addresses, cables and 5 V sensors: [I2C problems](#a/i2c-problems).

## Stop it happening again

Make one test OpMode that shows **all** sensors. Run it in the pit.

=== fix-imu
title: The heading is wrong or jumps
area: Sensors
sum: Mounting direction, reset and jumps at 180
tags: imu, gyro, heading, yaw, drift
find: imu gives wrong angle; heading jumps from 180 to -180; imu does not change; robot turns the wrong way; field centric is wrong
related: imu-basics, imu-turn, field-centric
---
## What you see

The angle changes when you tilt and not when you turn, goes the wrong way, or the robot makes a full extra turn.

## Likely causes

- `RevHubOrientationOnRobot` does not match how the hub is mounted
- Yaw was not reset, or was reset while the robot was crooked
- The code does not handle the step from 180 to -180

## Check

1. Show yaw. Turn the robot **left** by hand. It must go up.
2. Tilt the robot. Yaw should stay almost still.
3. Read from the hub: which way does the logo look? Which way do the USB ports look?

## Fix

- Correct the two directions in the code.
- Wrap the error: `AngleUnit.normalizeDegrees(target - heading)`.
- Reset yaw once, in INIT, with the robot lined up with the field.

## Stop it happening again

Give the driver a button to reset the heading. Write the hub's mounting direction in your notes.

=== fix-battery
title: Weak robot or low battery warnings
area: Power and connection
sum: Old battery, loose plug or too much load
tags: battery, voltage, brownout, weak, slow
find: battery runs out quickly; robot is slow; robot restarts when driving; low voltage; battery drops when motors start
related: power-wiring, fix-disconnect, pid-feedforward
---
## What you see

The robot gets slow in the last minute, or the hub restarts when all motors start.

## Likely causes

- An old battery
- A loose or burnt plug
- A mechanism that rubs, or a stalled motor
- Many motors that start at the same moment

## Check

1. Show the voltage in telemetry. Drive hard. A healthy battery drops a little and comes back.
2. Does it fall below about 9 V for a moment? Try another battery.
3. Feel the plugs after a match. A hot plug is a bad plug.
4. Show the current of each motor. Is one much higher?

## Fix

Replace the battery or plug. [Test all your batteries](#a/battery-test) to find the weak one. Free the mechanism. Start motors a little after each other.

## Stop it happening again

Number the batteries. Write down the date and the voltage after each match. Change them **before** each match.

=== fix-disconnect
title: The robot disconnects in the middle of a match
area: Power and connection
sum: Power first, then Wi-Fi, then static
tags: disconnect, connection lost, static, esd, restart
find: robot disconnects; driver hub loses connection; robot stopped during the match; control hub restarts; static shock kills the robot
related: power-wiring, fix-battery, fix-wifi, driver-hub
src: FTC Docs, managing static electricity | https://ftc-docs.firstinspires.org/en/latest/hardware_and_software_configuration/configuring/managing_esd/managing-esd.html
---
## What you see

The robot stops. The Driver Hub says the connection is lost.

## Likely causes

- Power was gone for a moment: switch, plug or battery
- Wi-Fi trouble
- Static electricity
- The app crashed

## Check

1. Look at the light on the Control Hub. Did it **restart**? Then it is power.
2. Shake every power cable while it is on. One of them may cut out.
3. It did not restart? Then look at Wi-Fi and the [log](#a/fix-teleop).
4. Did it happen when it touched a wall or another robot? Think of static.

## Fix

New switch or plug, with a tie next to it. Protect the switch from hits. For static: keep the electronics away from the frame with plastic, and use only [approved grounding](#a/static-ground).

## Stop it happening again

Do the shake test before each event. Hold every USB and power cable.

=== fix-wifi
title: The Driver Hub cannot find the robot
area: Power and connection
sum: Network name, channel and pairing
tags: wifi, pairing, driver hub, channel, network
find: driver hub does not connect; cannot find the control hub; robot not found; wrong wifi; cannot connect laptop to control hub
related: driver-hub, hub-ports, fix-disconnect
src: FTC Docs, troubleshooting | https://ftc-docs.firstinspires.org/en/latest/control_system_troubleshooting/index.html
---
## What you see

No connection at all, or a very high ping.

## Likely causes

- The Control Hub is not ready yet. Wait for the green light
- The Driver Hub is on another network
- The same team name on two robots
- A crowded channel
- The internet of your laptop: it has none while it is on the robot's Wi-Fi

## Check

1. Control Hub light is green?
2. Driver Hub, Wi-Fi settings: is it on **your** robot's network?
3. Show the ping. Under about 20 ms is nice. Is it jumping?
4. Move two metres closer. Better?

## Fix

Forget the network and join again. Change the channel in the Robot Controller Console. Restart both, robot first.

## Stop it happening again

Use the correct network name, with your team number. Change the default password. Turn off other networks on the Driver Hub.

=== fix-gamepad
title: The gamepad does nothing
area: Power and connection
sum: Choose the driver, plug it in, check the mode
tags: gamepad, controller, joystick, start a
find: gamepad not working; controller does not work; buttons do nothing; joystick does not respond; wrong driver controls the robot
related: gamepad-buttons, driver-hub, mecanum-teleop
---
## What you see

The OpMode runs but nothing reacts.

## Likely causes

- The gamepad has no driver number yet
- It went to sleep or the cable is loose
- Wrong mode on the back or front switch
- The code reads `gamepad2`

## Check

1. Hold **START + A** for driver 1 or **START + B** for driver 2. On PlayStation pads it is OPTIONS + cross or circle.
2. The gamepad picture on the Driver Hub lights up when you press something.
3. Show `gamepad1.left_stick_y` in telemetry.

## Fix

Choose the driver again. Try another USB port or cable. On a Logitech F310 set the switch to **X**.

## Stop it happening again

Plug in and choose drivers **before** INIT. Bring a spare gamepad that is allowed.

=== fix-config
title: "Unable to find a hardware device with name"
area: Code and configuration
sum: The names in the code and on the robot are not the same
tags: configuration, hardwaremap, name, error, config
find: unable to find a hardware device; hardware device not found; config name error; wrong configuration file
related: robot-config, hardwaremap, hub-ports, java-safe
tools: hwmap
---
## What you see

`Unable to find a hardware device with name "lift" and type DcMotor`

## Likely causes

- A different name. Capital letters and spaces count
- Wrong type, such as Servo instead of CRServo
- Another configuration is active
- The Expansion Hub is not connected

## Check

1. Driver Hub: which configuration is **active**? It is at the top.
2. Read the name letter by letter. `Lift`, `lift` and `lift ` are three names.
3. Is the type the same?

## Fix

Change the code or the configuration, not both. Save and activate it.

## Stop it happening again

Keep all names in one list. Our generator writes the code for you:

{{tool:hwmap}}

=== fix-build
title: The code does not build
area: Code and configuration
sum: Read the first red line, not the last
tags: build, error, gradle, android studio, compile, onbot java
find: code does not compile; cannot find symbol; gradle sync failed; build failed; missing return statement; class not found
related: java-setup, java-first, opmode-first
---
## What you see

"Build failed", red lines, or a long Gradle message.

## Check

1. Scroll **up** to the **first** error. The others often come from it.
2. Click on it. Look at that line and the one above it.

| Message | Meaning |
|---|---|
| `cannot find symbol` | Spelling, or an import is missing. Alt+Enter adds it |
| `';' expected` | Look at the end of the line above |
| `incompatible types` | Such as a double in an int |
| `class X is public, should be declared in a file named` | File name and class name differ |
| `reached end of file while parsing` | A `}` is missing |
| `Could not resolve` | No internet, or a wrong library version |

## Fix

- Gradle cannot download: your laptop is on the robot's Wi-Fi. Change to one with internet.
- After a change in `build.gradle`: press **Sync**.
- Still strange: Build, then Clean Project.

## Stop it happening again

Build after each small change. Save to Git when it works.

=== fix-teleop
title: The OpMode stops or crashes
area: Code and configuration
sum: Find the line in the log, then the usual suspects
tags: crash, null pointer, stuck, opmode, log, exception
find: opmode crashes; null pointer exception; robot app crashed; opmode stuck in loop; opmode is not in the list; user code threw an uncaught exception
related: opmode-first, hardwaremap, telemetry, fix-config
---
## What you see

A red message on the Driver Hub, or the robot stops reacting.

## Likely causes

| Message or sign | Usual reason |
|---|---|
| `NullPointerException` | You used something before `hardwareMap.get`, often as a field at the top of the class |
| `ArrayIndexOutOfBounds` | A list is empty. Common with vision results |
| "Stuck in loop" or "stuck in stop()" | A `while` without `opModeIsActive()` |
| Not in the list | No `@TeleOp`, or `@Disabled` is still there |
| Works once, not twice | A `static` variable kept its old value |

## Check

1. Read the message. It has the file name and a line number.
2. Connect to the robot and open the Robot Controller Console. Under Manage, download the log.
3. Search for your class name.

## Fix

Get hardware **inside** `runOpMode()`. Check lists with `isEmpty()`. Every loop asks `opModeIsActive()`.

## Stop it happening again

Test each new OpMode: INIT, START, STOP, three times in a row.

=== fix-auto
title: Autonomous ends in a different place each time
area: Code and configuration
sum: Start position, battery, slip and waiting
tags: autonomous, not consistent, drift, repeat
find: autonomous is not consistent; auto is different every time; robot misses the position; autonomous stops halfway
related: auto-reliable, auto-state, odometry, rr-tuning
---
## What you see

The same code gives different results, or it stops in the middle.

## Likely causes

- The robot is placed by eye
- It moves by time, so the battery changes it
- Wheels slip because it starts too hard
- It waits forever for something that never happens

## Check

1. Run it five times. Mark the end with tape each time.
2. Marks spread out in **one** line? Distance or slip. Spread in a fan? Start angle.
3. Show the current state in telemetry. Where does it stop?

## Fix

- Make a placing tool, or line up with a tile edge.
- Use encoders, odometry and the IMU instead of `sleep`.
- Start and stop more gently.
- Every wait has a timeout.

## Stop it happening again

Count: 10 runs, how many good? Write it down after every change.

=== fix-camera
title: The camera is not found
area: Camera
sum: USB port, configuration and cable
tags: camera, webcam, usb, not detected, attach
find: fix a camera problem; webcam not detected; camera not found; webcam 1 missing; camera does not show in configuration; unable to find webcam
related: visionportal-start, robot-config, fix-black, fix-camdrop
---
## What you see

It is not in the configuration, or the OpMode says it cannot find "Webcam 1".

## Likely causes

- Cable not fully in, or a cable that is too long
- The camera was plugged in after the scan
- A camera that is not UVC, the normal webcam type
- Too little power through a USB hub

## Check

1. Plug it into a laptop. A picture there? Then the camera is fine.
2. Use the USB 3.0 port, with no hub in between.
3. Configure Robot, then **Scan**. Is it there?
4. The name in the code is the same, with the capital W and the space?

## Fix

New short cable. Scan again, save and activate. With a USB hub, use one with its own power that the rules allow.

## Stop it happening again

Tie the cable next to the plug. Look at the live view in INIT before each match.

=== fix-camdrop
title: The camera disconnects while driving
area: Camera
sum: Nearly always the plug or static
tags: camera, disconnect, usb, drop, stream
find: camera disconnects; webcam stops during the match; camera loses connection; stream freezes when the robot moves
related: fix-camera, pollen-robot, fix-disconnect
---
## What you see

The picture freezes after a hit. The state is no longer `STREAMING`.

## Likely causes

- The plug moves
- The cable is pulled by a moving part
- Static electricity
- The two cameras need more USB bandwidth than there is

## Check

1. Live view on. Wiggle the cable at both ends.
2. Move every mechanism through its full travel. Does it pull?
3. Does it only happen on the field tiles, after driving a lot? Think of static.

## Fix

Hold the plug with a printed clip. Leave a loose loop. Use MJPEG and smaller pictures with two cameras.

In code, check `portal.getCameraState() == VisionPortal.CameraState.STREAMING` and the age of the data. If it is bad, give the driver control.

## Stop it happening again

Pull the plug on purpose during a test. The robot must stay safe.

=== fix-black
title: The picture is black or the portal never starts
area: Camera
sum: Where to look for the picture, and what blocks the camera
tags: black screen, visionportal, live view, stream, opening
find: black screen; camera stream is black; no picture on driver hub; visionportal does not start; stuck in opening camera device; camera stream only shows one picture
related: visionportal-start, visionportal-controls, fix-camera
---
## What you see

Black, grey, or stuck in `OPENING_CAMERA_DEVICE`.

## Likely causes

- You look in the wrong place
- The exposure is so short that everything is black
- Another program already has the camera
- The size is not supported by this camera

## Check

1. On the Driver Hub, the picture works only in **INIT**. Open the menu, choose Camera Stream, and tap to get a new picture.
2. Show `portal.getCameraState()` in telemetry.
3. Comment out your exposure code. Is the picture back?
4. Use 640 x 480. Nearly every webcam has it.

## Fix

Set exposure only **after** the state is `STREAMING`. Make only one VisionPortal for each camera. Call `portal.close()` at the end.

## Stop it happening again

Start from the simple [camera check](#code/CameraCheck.java), then add one thing at a time.

=== fix-vision-image
title: Blurry, too dark or wrong colours
area: Camera
sum: Exposure, focus and white balance
tags: blurry, exposure, white balance, focus, dark, lighting
find: picture is blurry; picture is too dark; picture is too bright; colours change; white balance; works in the lab but not at the event
related: visionportal-controls, pollen-calibrate, hsv-tool
---
## What you see and fix

| You see | Cause | Fix |
|---|---|---|
| Sharp when still, blurry when moving | Exposure too long | Shorter exposure, more gain |
| Always blurry | Focus or a dirty lens | Clean it. Set the focus for your distance |
| White balls with no colour | Too much light | Shorter exposure, less gain |
| Colours move during a match | Auto white balance | Set it by hand |
| Good here, bad at the event | Other lamps | Measure again on that field |
| Bands that move | Lamps that flicker | Try exposures such as 10 or 20 ms for 50 Hz lamps |

## Check

1. Read the settings back in telemetry. Did the camera accept them? Not all cameras have all controls.
2. Save a frame in the lab and one at the event. Compare.

## Stop it happening again

Set exposure, gain and white balance in code, each time. Make a small OpMode to measure them at each event.

=== fix-notfound
title: The ball is there but it is not found
area: Vision detection
sum: Look at the mask. It tells you which step fails
tags: not detected, pollen, hsv, mask, missing, confidence
find: pollen is not detected; nothing is detected; ball is not found; detector misses balls; low confidence; mask is all black
related: pollen-opencv, hsv-tool, visionportal-blobs, pollen-dataset
tools: hsv
---
## Check: colour

1. Save a frame with the ball. Open it in the [colour tool](#a/hsv-tool).
2. Use the steps:

| Mask shows | The problem is |
|---|---|
| Nothing | The range. Or RGB and BGR are swapped: yellow turns into a light blue |
| Only half the ball | Shadow. Lower the V minimum |
| A good ball, but no result | Size or roundness filter is too strict |
| Good near, nothing far | Too few pixels. Bigger picture or smaller minimum area |

## Check: model

1. Does it find the ball in your **training** photos? No? Then the model, labels or input are wrong.
2. Yes? Then this scene is new to it. Take photos like this one and train again.
3. Low confidence in all scenes: too few varied photos, or loose labels.

Do not just lower the confidence limit. You get more balls **and** more ghosts. Check both with the test set.

## Stop it happening again

Keep every frame that failed in a folder. Run the folder again after each change.

=== fix-false
title: It finds things that are not balls
area: Vision detection
sum: Filters for colour, and better photos for a model
tags: false positive, ghost, wrong object, yellow
find: false positives; detects things that are not pollen; detects the floor; detects a yellow shirt; nectar detected as pollen
related: pollen-opencv, pollen-tracking, pollen-dataset, visionportal-blobs
---
## What you see

Circles on tape, wood, shirts or lamps.

## Fix: colour

1. Save the frame. Click the wrong thing in the [colour tool](#a/hsv-tool). Which number is different from a ball? Often saturation.
2. Cut off everything above the field wall.
3. Use roundness and the smallest size.
4. Compare size with distance. A "ball" that is 40 inches away and fills half the picture is not one.
5. Believe it only after 3 frames. [`BallTracker.java`](#code/BallTracker.java) does that.

## Fix: model

Add photos with the wrong thing in them and **no box** on it. These are called background photos. Train again.

## Check

20 frames without any ball. The answer must be 0 in all.

## Stop it happening again

Keep a set of "nasty" frames: posters, shirts, sun. Test with it each time.

=== fix-jump
title: The box flickers or jumps
area: Vision detection
sum: Smooth it and stay on one ball
tags: flicker, jitter, jumping, tracking, boxes
find: boxes jump; detection flickers; target changes all the time; robot shakes when aiming at the ball
related: pollen-tracking, pollen-robot, fix-fps
---
## What you see

The target changes from one ball to another, or the robot shakes.

## Likely causes

- Two balls are equally near
- Noise at the edge of the colour range
- Auto exposure
- The robot reacts too strongly to small errors

## Check

1. Robot still, one ball. Does x change by more than an inch? Then it is the picture.
2. Robot still, two balls. Does the target change? Then it is the choice.
3. Both fine, and it shakes only when driving? Then it is the control.

## Fix

- Picture: fix the exposure, blur a little, use a wider colour range.
- Choice: lock on one ball with [`BallTracker.java`](#code/BallTracker.java).
- Control: lower the turn gain. Do nothing when the error is under 2°.

## Stop it happening again

Never use a detection twice. Only update when there is a **new** picture.

=== fix-fps
title: Vision is slow or FPS is low
area: Vision detection
sum: Make less work, then make the work faster
tags: fps, slow, latency, inference, performance
find: low fps; vision is slow; slow inference; loop time is high; camera has a delay; fps gets lower over time
related: pollen-performance, visionportal-controls, pollen-export
---
## Check

1. Show camera FPS **and** loop time. Which one is bad?
2. Turn off each processor, one by one. Which one costs the most?
3. Dark room? Long exposure alone limits FPS. 50 ms can never be more than 20 FPS.
4. Does it get worse over minutes? That is a memory leak.

## Fix

| Bad | Do |
|---|---|
| Camera FPS | 320 x 240, shorter exposure, MJPEG |
| Processor | Cut the picture, turn off AprilTags when you do not need them, raise decimation |
| Loop time | Bulk reads, fewer I2C reads, less telemetry |
| Limelight neural | Smaller input, or a colour pipeline |
| Leak | Make each `Mat` once, release contours |

## Stop it happening again

Write FPS and loop time on your test sheet. Look again after each new feature.

=== fix-distance
title: The distance or position is wrong
area: Vision detection
sum: Units, tilt and lens numbers
tags: distance, coordinates, wrong, tilt, calibration
find: ball distance is wrong; wrong coordinates; robot drives too far; left and right are swapped; distance is wrong when far away
related: pollen-coordinates, pollen-calibrate, pollen-hardware, fix-apriltag
tools: robot-coords
---
## What you see, what it means

| You see | Cause |
|---|---|
| All numbers about 2.5 times too big or small | cm and inches are mixed |
| Good near, bad far | Tilt is wrong by a degree or two |
| Always the same amount off | Camera offset is missing or has the wrong sign |
| Good in the middle, bad at the sides | fx is wrong, or lens distortion |
| Left and right swapped | Sign of y, or a mirrored picture |
| Everything wrong after a new resolution | Old fx, fy, cx and cy |
| Wrong only in a pile of balls | The ball is not on the floor. The maths needs it there |

## Check

1. Ball 36 inches in front of the lens, in the middle. tx must be about 0.
2. Do the [five point test](#a/pollen-coordinates) with a tape measure.
3. Measure the tilt again. Did something hit the camera?

## Fix

Correct **one** number and do the five points again.

## Stop it happening again

Make the mount so that it fits in only one way. Do one ball check at the start of each event.

=== fix-model
title: The model does not load or works only on the laptop
area: Vision detection
sum: Format, labels and engine must all match
tags: model, tflite, onnx, unsupported, format, labels
find: model does not load; unsupported model format; tflite error; works on laptop but not on robot; wrong class names; model finds nothing on limelight
related: pollen-export, limelight-neural, pollen-train
---
## What you see

An error, no boxes, or the wrong names.

## Likely causes

- The file is for another runtime. See [which file runs where](#a/pollen-export)
- The engine is set to Coral, but the 3A has none
- `labels.txt` is missing or in another order
- The laptop gets big, sharp photos and the robot gets small, blurred ones

## Check

1. Load the example model from Limelight. Works? Then your camera is fine and the file is the problem.
2. Where did the file come from? Limelight's trainer, or somewhere else?
3. Give both the **same** saved picture. Same result? Then it is the picture, not the model.

## Fix

Use the trainer for that camera. Upload the model and the labels from the **same** training. Engine: cpu. Train with pictures from the robot's camera.

## Stop it happening again

Name files with a date: `pollen-2026-12-14.tflite` and the same for the labels.

=== fix-opencv
title: OpenCV error or crash in a processor
area: Vision detection
sum: Empty pictures, wrong types and threads
tags: opencv, cvexception, mat, crash, processor, memory
find: opencv error; cvexception; assertion failed; processor crashes; unsatisfied link error; out of memory in opencv
related: visionportal-custom, pollen-opencv, fix-teleop
---
## What you see

`CvException`, "Assertion failed", or the app closes.

| Message or sign | Cause | Fix |
|---|---|---|
| `!_src.empty()` | The picture is empty | Check `mat.empty()` first |
| `scn == 3 || scn == 4` | Colour was expected, you gave a mask | Look at the order of your steps |
| `roi.x + roi.width <= m.cols` | The cut-out is bigger than the picture | Use the size from `init()` |
| Memory grows | `new Mat()` in each frame | Make it once, as a field |
| Crash after some time | You read a Mat from the OpMode thread | Give out numbers, not Mats |

## Check

1. Read the first line in the log that has **your** file name.
2. Return after each step until it works. The last one you add is the bad one.

## Stop it happening again

Test the steps in Python on saved pictures. Then write them in Java. Remember: the laptop has BGR, the hub has RGB.

=== fix-limelight
title: The Limelight does not connect or has no target
area: Limelight and AprilTags
sum: Configuration, start(), pipeline number and validity
tags: limelight, not connected, no target, pipeline, ethernet
find: limelight not found; limelight does not connect; limelight result is null; limelight has no target; limelight web page does not open
related: limelight-start, limelight-java, limelight-neural
src: Limelight 3A for FTC | https://docs.limelightvision.io/docs/docs-limelight/apis/ftc-programming
---
## What you see

It is not in the configuration, the result is null, or it never has a target.

## Check

1. Light on the camera? If not, check the USB cable and port.
2. Plug it into a laptop. Does its web page open and show a picture?
3. Robot configuration: scan. Is there an Ethernet Device? Rename it `limelight`.
4. In the code: is `limelight.start()` there? Without it, the result is never new.
5. Show `limelight.isConnected()`, the pipeline number and `getStaleness()`.
6. A picture but no target? Open the web page. Does the **same** pipeline number find it there?

## Fix

| You see | Fix |
|---|---|
| Not in the list | Cable, then scan again |
| `null` | Call `start()`. Wait a moment |
| Not valid | Wrong pipeline, or really no target |
| Old data | Look at staleness. Ignore above about 100 ms |

## Stop it happening again

Write the pipeline numbers as names in the code. Download a backup of your pipelines.

=== fix-apriltag
title: An AprilTag is not found or jumps
area: Limelight and AprilTags
sum: Blur, distance, size and the right library
tags: apriltag, not detected, jumps, range, cluster
find: apriltag is not detected; apriltag pose is wrong; apriltag distance is wrong; tag pose jumps; tag only works when the robot stops
related: apriltag-basics, apriltag-biobuzz, visionportal-controls, pollen-calibrate
---
## What you see

No tag, only when the robot stands still, or numbers that jump.

## Likely causes

- Motion blur. The most common one
- Too far away or too much from the side
- Part of the white border is hidden
- No calibration for this size
- A tag that is not in your library

## Check

1. Live view: is there a coloured frame around the tag?
2. Robot still, one metre away. Found? Then it is blur or distance.
3. Is `metadata` null? Then the ID is not in the library, so there is no position.
4. Does the distance differ by a fixed factor? Then it is the tag size or the calibration.

## Fix

Short exposure and more gain. Lower decimation for far tags. Use the BIOBUZZ clusters for the CELLS. Ignore jumps that are larger than the robot could drive.

!> In BIOBUZZ the HIVE moves. Do not use its tags to find your place on the field.

## Stop it happening again

Set the exposure in code. Test at the real distance, with the robot **moving**.

=== fix-pedro
title: Pedro Pathing robot drives wrong
area: Autonomous
ver: Pedro Pathing 3
sum: Wrong place, wrong direction, drifting or shaking: check in this order
tags: pedro pathing, pedro, follower, path wrong, drift, localizer, tuning
find: pedro pathing goes wrong way; pedro robot drifts; pedro path not followed; follower not working; pedro robot shakes
related: pedro-start, pedro-auto, pedro-autotune, fix-auto
---
## What you see

The robot follows a Pedro path, but ends in the wrong place, goes the wrong way, slowly drifts, or shakes.

## Likely causes

- The starting pose in code is not where the robot really stands
- The localizer reports wrong positions (directions, offsets or units)
- `follower.update()` is not called every loop, or something in the loop waits
- Tuning values are missing or old
- Coordinates were copied from Road Runner without converting

## Check, in this order

1. **Localizer alone.** Push the robot by hand with telemetry showing x, y and heading. Forward must increase x, left must increase y, turning left must increase heading. Fix this first. Nothing else works without it.
2. **Start pose.** Is `setPose` exactly where you put the robot on the field?
3. **The loop.** `follower.update()` must run every loop, with no `sleep` in the loop.
4. **Tuning.** Run AutoTune or the tuning OpModes again after any drivetrain change. See [Pedro AutoTune](#a/pedro-autotune).
5. **Coordinates.** Pedro uses 0 to 144 from the corner. Road Runner uses 0 in the middle. Convert, do not copy (see [Pedro autonomous](#a/pedro-auto)).

## Fix

Fix the first check that fails, then test again from check 1.

## Stop it happening again

Run a short localizer check before each event, and keep your Constants file in Git.

=== fix-roadrunner
title: Road Runner 1.0 robot drives wrong
area: Autonomous
ver: Road Runner 1.0
sum: Wrong size, wrong turn, drift or shaking: what each one points to
tags: road runner, roadrunner, spline, drift, tuning, localizer, inpertick, trackwidth
find: road runner robot goes wrong place; road runner turns too much; spline test fails; road runner shakes; road runner 0.5 code does not compile
related: rr-tuning, rr-auto, rr-old, fix-auto
---
## What you see

A Road Runner path ends in the wrong place, turns wrongly, drifts or shakes. Or example code from the internet does not compile.

## Likely causes

| You see | Look at |
|---|---|
| Right shape, wrong size | `inPerTick` |
| Turns too much or too little | `trackWidthTicks`, IMU direction |
| Shakes | Gains too high |
| Good at first, then drifts | The localizer. Test it alone |
| Ends in a shifted spot | The start pose in code is not where the robot stands |
| Code does not compile | The example is for 0.5.x, not 1.0 |

## Check

1. Run **LocalizationTest** and drive around. The robot on the screen must match the real one.
2. Check that the start pose in your code is where the robot really stands.
3. Run **SplineTest**. Compare with the table above.
4. If the code will not compile, read [Old Road Runner (0.5.x)](#a/rr-old). Words like `SampleMecanumDrive` or `trajectoryBuilder` belong to 0.5.x. Do not mix the two versions.

## Fix

Go back to the tuning step that matches the problem in [Tune Road Runner](#a/rr-tuning) and redo it, then all the steps after it.

## Stop it happening again

Re-tune after any change to wheels, weight or odometry. Keep tuned values in Git.
