Alliance :: Two teams that play together in a match. Red or blue.
Alliance captain :: The student who speaks for an alliance in the playoffs.
Alliance lead :: A top ranked team that picks a partner.
Analog :: A signal that can have any value between low and high, like a dimmer.
Android Studio :: The big program for writing FTC Java on a laptop.
Annotation (code) :: A line with @ that tells the robot app something, such as `@TeleOp`.
Annotation (vision) :: Drawing a box on a photo and saying what is inside.
AprilTag :: A square black and white code that a camera can find and measure.
Augmentation :: Small changes to training photos, so a model sees more variety.
AUTO :: The first 30 seconds. The robot runs by itself.
Autonomous :: The program that runs in AUTO.
Beam break :: A light beam between two parts. When something blocks it, the sensor tells you.
Bearing :: The angle you must turn to face something.
BGR :: Colour order blue, green, red. OpenCV on a laptop uses it.
Blob :: A group of touching pixels with the same kind of colour.
Blocks :: A way to program by dragging pieces instead of typing.
Bounding box :: The rectangle around an object in a picture.
Brownout :: The voltage falls so low that the hub restarts.
Bulk read :: Reading all encoders of a hub at once, which is faster.
CAD :: Computer-aided design. Building the robot on a screen first.
Calibration :: Measuring something once so that later numbers are true.
CELL :: The open part of the BIOBUZZ HIVE that robots launch into.
Centroid :: The middle point of a shape.
Class (Java) :: A file with code for one thing, such as `Intake`.
Class (vision) :: The name of a kind of object, such as pollen.
Closed loop :: The robot measures and corrects. PID is one example.
Clearance :: Extra space so that two parts fit.
COCO :: A JSON format for labels. The box starts at its top left corner.
Compression :: How much an intake or launcher squeezes the ball.
Confidence :: How sure a model is, from 0 to 1.
Configuration :: The list on the robot that says which device is in which port.
Confusion matrix :: A table of what was really there and what the model said.
Contour :: The outline of a shape in a picture.
Control Hub :: The orange and black computer that runs your robot.
CRServo :: A servo that keeps turning like a small motor.
Cycle :: Collect, score and come back, one time.
Dataset :: A collection of photos with labels, used for training.
Dead wheel :: A free wheel with an encoder that measures how the robot moved.
Decimation :: AprilTag setting. Higher is faster but sees less far.
Digital :: A signal that is only on or off.
Dilation :: Growing the white parts of a mask. It fills holes.
Driver Hub :: The touch screen that the drivers use.
Encoder :: A sensor that counts how far something turned.
Epoch :: Training once with all photos.
Erosion :: Shrinking the white parts of a mask. It removes dots.
Error (control) :: Target minus where you are now.
ESD :: Electrostatic discharge, a static shock. It can stop a robot.
Expansion Hub :: A second hub with more ports.
Exposure :: How long the camera collects light for one picture.
Extrinsics :: Where the camera sits on the robot and how it is turned.
Feedforward :: Power you give because you know it is needed, before any error.
Field centric :: Forward on the stick is always away from the driver.
FLOWER :: A BIOBUZZ goal that holds a stack of balls.
Flywheel :: A heavy, fast wheel that launches balls.
Focal length :: A lens number. In pixels it turns a pixel into an angle.
FOV :: Field of view. How wide the camera sees, in degrees.
FPS :: Frames per second. How many pictures each second.
FTC :: FIRST Tech Challenge, a robot competition for students.
FTC Dashboard :: A free web page for live graphs and settings from the robot.
Gain (camera) :: Makes the picture brighter, and adds noise.
Gain (control) :: A number that says how strongly to react, such as kP.
GARDEN :: A BIOBUZZ scoring area on the floor.
Gear ratio :: Driven teeth divided by driving teeth.
Gradle :: The tool that builds your app and downloads libraries.
Gracious Professionalism :: A FIRST idea: play hard and be kind.
HardwareMap :: The object in code that finds devices by name.
Heading :: The direction that the robot looks, in degrees or radians.
HIVE :: The tipping structure in BIOBUZZ with CELLS on it.
Homing :: Moving to a switch to find zero.
Hood :: The curved part above a flywheel that sets the angle.
HSV :: Hue, saturation, value. A good way to describe colour for vision.
I2C :: A two-wire connection for sensors. Each one has an address.
IMU :: The sensor that knows how the robot is turned.
Inference :: Using a trained model on a new picture.
INIT :: The time after you press INIT and before START.
Intake :: The mechanism that picks up game pieces.
Intrinsics :: Lens numbers: fx, fy, cx and cy.
IoU :: Intersection over union. How much two boxes overlap, from 0 to 1.
Iterative OpMode :: An OpMode with `init()` and `loop()`.
Java :: The programming language of most FTC teams.
Kalman filter :: Maths that mixes a guess with a measurement.
Latency :: How old the information is when you use it.
LEAVE :: Points for leaving the start in AUTO.
Limelight 3A :: A camera with its own computer for vision.
Limit switch :: A button that a mechanism presses at its end.
LinearOpMode :: An OpMode that runs from top to bottom.
Localization :: Knowing where the robot is on the field.
mAP :: A score for a detector that mixes precision and recall.
Mask :: A black and white picture. White means "this colour".
Mat :: The OpenCV object that holds a picture.
Mecanum wheel :: A wheel with slanted rollers, so the robot can go sideways.
MeepMeep :: A program that shows Road Runner paths on a laptop.
Method :: A named piece of code that you can call.
NECTAR :: The larger red and blue balls of BIOBUZZ.
NiMH :: The type of battery that FTC robots use.
NMS :: Non-maximum suppression. It keeps one box when many overlap.
Odometry :: Finding your position by measuring your own movement.
OnBot Java :: Writing Java in a browser, right on the robot.
ONNX :: A file format for models that many programs can read.
OpenCV :: A free library for working with pictures.
OpMode :: One program that you can start on the Driver Hub.
Overfitting :: A model that learned its photos by heart and fails on new ones.
PARK :: Points for ending at least partly inside your own alliance's LOADING ZONE.
Pedro Pathing :: A library that drives the robot along curved paths.
PID :: Control with three parts: proportional, integral and derivative.
PIDF :: PID plus feedforward.
Pipeline :: Steps that run one after the other on each picture.
Pit :: The table where a team works at an event.
POLLEN :: The small yellow balls of BIOBUZZ.
Pose :: Position and direction together: x, y and heading.
Precision :: When it says "ball", how often it is right.
Pseudocode :: Steps written like code, but it will not run.
PWM :: Fast on and off pulses. It controls servos and motor power.
Quantization :: Making a model smaller with 8-bit numbers.
Radian :: Another unit for angles. 180 degrees is 3.14 radians.
Ranking point :: RP. Points that decide your place in the ranking.
Recall :: Of all the real balls, how many it found.
RGB :: Red, green, blue. The colour order on the Control Hub.
Road Runner :: A library for planned, smooth robot movement.
ROI :: Region of interest. The part of the picture that you look at.
RPM :: Turns per minute.
RS485 :: The data cable between two hubs.
Runtime :: The program that runs a model file.
RUN_TO_POSITION :: A motor mode that goes to a tick count and holds it.
Scouting :: Collecting facts about other teams.
SDK :: The official FTC code that your program builds on.
Servo :: A small motor that turns to an angle and holds it.
Slew rate :: A limit for how fast power may change.
Stall :: A motor has power but cannot turn. It gets hot.
State machine :: Code that knows which step it is in and when to go on.
Strafe :: Driving sideways.
Telemetry :: Text that the robot sends to the Driver Hub.
TeleOp :: The part where drivers control the robot.
TFLite :: A small model format. Limelight 3A uses an 8-bit one.
Threshold :: A limit. Above it is yes, below it is no.
Tick :: One count of an encoder.
TIP :: When the HIVE swings to its other side.
Torque :: Turning force.
Tracking :: Knowing that this ball is the same one as in the last picture.
Training :: Letting a model learn from labelled photos.
TU :: Team Update. A change to the official rules.
tx :: Angle to the target, left or right.
ty :: Angle to the target, up or down.
Validation set :: Photos that check a model while it learns.
VisionPortal :: The camera system in the FTC SDK.
White balance :: The camera setting that makes white look white.
XT30 :: The yellow power plug on the hubs.
Yaw :: Turning left or right, seen from above.
YOLO :: A popular family of object detectors.
