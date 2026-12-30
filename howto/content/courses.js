/* The courses. Each chapter is [name, [guide ids], "practice task"]. Add a guide id to put it in a course.
   A lesson counts as done when it was read to the end, so nobody has to tick boxes. */
window.HOWTO_COURSES = [
  { id: "start", name: "FTC Fundamentals", level: "Beginner", pic: "field-robot", sum: "How the competition works, and how a team gets ready for it",
    chapters: [
      ["The competition", ["what-is-ftc", "match-structure", "biobuzz-game", "read-manual"], "Explain the game to someone at home in two minutes, without looking at your notes."],
      ["Your team", ["team-roles", "judging-portfolio", "engineering-notebook"], "Write one notebook page about a decision your team made this week, with the reason."],
      ["Ready for the event", ["inspection", "event-day", "driver-practice"], "Do a full inspection on your own robot with the checklist. Write down everything that fails."],
      ["Strategy", ["strategy-plan", "scouting-basics", "alliance-selection"], "Watch one match video and scout all four robots."]],
    project: "Make a one page season plan: what your robot will do, who does what, and the dates." },
  { id: "mechanical", name: "Mechanical Engineering", level: "Beginner", pic: "gear-mesh", sum: "Chassis, power, mechanisms and parts that do not break",
    chapters: [
      ["The base", ["robot-parts", "drivetrain-types", "mecanum-drive", "swerve-idea", "weight-balance"], "Weigh your robot on four scales, one under each wheel. Compare with the weight calculator."],
      ["Moving power", ["motor-curve", "gear-ratio", "motor-choose", "bearings-shafts", "chain-belt", "motor-sync"], "Work out the top speed of your robot on paper. Then time it over 10 feet."],
      ["Motors and servos that last", ["servo-choose", "servo-linkage", "motor-care", "motor-check"], "Test every old motor in your box and put a label on it: good, practice or bin."],
      ["Mechanisms", ["intake", "transfer", "launcher", "turret", "lift-basics", "arm-basics", "linkages", "claw"], "Pick up a ball 20 times in a row. Count the misses and change one thing."],
      ["Build projects", ["project-week", "project-intake", "project-indexer", "project-shooter", "project-lift", "project-arm", "project-claw", "project-turret", "project-field"], "Choose one project. Fill in every test table in it with your own numbers."],
      ["Learn CAD", ["cad-start", "onshape-first-part", "onshape-assembly", "cad-kit-parts", "cad-fit"], "Draw the example bracket, put a real motor from a kit on it, and export it."],
      ["Design a robot in CAD", ["cad-plate", "cad-power", "cad-drivetrain", "cad-check", "cad-team"], "Draw one side of a drivetrain, mirror it, and prove that it fits in 18 inches and that nothing hits."],
      ["Make the parts", ["workshop-safety", "drill-tap-cut", "screws-rivets", "cut-service", "sheet-bending"], "With a mentor, cut a piece of channel or scrap to length, drill it, and join it with two screws that do not come loose."],
      ["Design and make", ["materials", "print-settings", "strong-prints", "heat-set", "test-mechanism"], "Design one bracket, print it, load it until it bends, and write down what you learned."]],
    project: "Build one mechanism from idea to robot: sketch, sums, CAD, first version, 20 tests, better version." },
  { id: "electronics", name: "Electronics and Hardware", level: "Beginner", pic: "control-hub", sum: "Hubs, wiring, power and every common sensor",
    chapters: [
      ["The hubs", ["hub-ports", "expansion-hub", "robot-config", "driver-hub"], "Draw your robot's wiring with port numbers. Check it against the real robot."],
      ["Power", ["power-wiring", "volts-amps", "servo-power", "wiring-tidy"], "Pull gently on every connector. Fix each one that moves."],
      ["Work with wires", ["wiring-plan", "crimping", "soldering", "static-ground"], "With a mentor, make one cable, pull on it hard, and prove with the beep test that it is good."],
      ["Measure and test", ["multimeter", "broken-wire", "battery-test"], "Run the sag test on all your batteries and give each one a place: match or practice."],
      ["Sensors", ["sensor-choose", "encoders", "imu-basics", "sensors-digital", "sensors-color-distance", "sensors-analog", "i2c-problems"], "Show three sensor values on the Driver Hub at the same time."],
      ["Sensors with a job", ["sensor-homing", "sensor-count", "sensor-sort", "sensor-wall"], "Choose one. Test it 20 times and write down how often it was right."],
      ["When it fails", ["fix-motor", "fix-encoder", "fix-sensor", "fix-battery", "fix-disconnect"], "Let a teammate unplug one cable in secret. Find it using telemetry only."]],
    project: "Wire a test board with one motor, one servo and one sensor, and a program that uses all three." },
  { id: "java", name: "Java and the FTC SDK", level: "Beginner", pic: "as-layout", sum: "From your first variable to a TeleOp your drivers like",
    chapters: [
      ["Set up", ["java-setup", "project-structure", "git-team"], "Put the sample project on the robot and run one OpMode."],
      ["Java basics", ["java-first", "java-decisions", "java-methods", "java-arrays", "java-inheritance"], "Write a class for one mechanism with three methods."],
      ["OpModes", ["opmode-first", "opmode-types", "hardwaremap", "telemetry", "java-debug", "read-logs"], "Turn a LinearOpMode into an iterative OpMode. It must do the same thing."],
      ["Move things", ["motor-direction", "motor-encoder", "motor-modes", "servo-basics", "servo-range", "crservo", "motor-current", "servo-feedback"], "Move a motor to three positions with three buttons."],
      ["Drive", ["gamepad-buttons", "mecanum-teleop", "field-centric", "driver-feel"], "Let your driver try slow mode at three speeds and choose one."]],
    project: "A complete TeleOp: field centric drive, one mechanism with positions, slow mode and useful telemetry." },
  { id: "auto", name: "Autonomous", level: "Intermediate", pic: "double-fourbar", sum: "A robot that does the same thing every time, by itself",
    chapters: [
      ["Simple moves", ["auto-first", "auto-encoder", "imu-turn"], "Drive a square. Measure how far the robot ends from where it began."],
      ["Control", ["pid-basics", "pid-tuning", "pid-feedforward"], "Tune one mechanism and write down the numbers and why."],
      ["Many things at once", ["auto-state", "auto-reliable", "odometry"], "Make the robot drive while a lift moves."]],
    project: "An autonomous that scores once and parks, 9 times out of 10." },
  { id: "pedro", name: "Pedro Pathing", level: "Advanced", pic: "path-pedro", sum: "Version 3, from install to a match autonomous",
    chapters: [
      ["Set up", ["odometry", "pedro-start", "pedro-autotune"], "Push the robot 48 inches by hand. The screen must agree with the tape."],
      ["Paths", ["pedro-visualizer", "pedro-auto"], "Draw one curve and one line, and drive them both."],
      ["Commands and TeleOp", ["ivy", "pedro-teleop", "pedro-codes"], "Add one mechanism command that runs while the robot drives."],
      ["When it fails", ["fix-pedro", "fix-auto"], "Film one bad run. Find the first moment it goes wrong."]],
    project: "A full match autonomous that skips the last trip when time is short." },
  { id: "roadrunner", name: "Road Runner", level: "Advanced", pic: "odo-robot", sum: "Version 1.0 in full. The old 0.5.x has its own page",
    chapters: [
      ["Set up", ["odometry", "rr-start", "rr-tuning"], "Push the robot 48 inches by hand. The screen must agree with the tape."],
      ["Paths", ["meepmeep", "meepmeep-use", "rr-auto"], "See your path in MeepMeep first, then drive it."],
      ["Actions", ["rr-actions", "rr-codes"], "Write one action of your own that waits for a sensor."],
      ["Old code and errors", ["rr-old", "fix-roadrunner", "fix-auto"], "Take a 0.5.x example from the web and list every line that 1.0 does not have."]],
    project: "A full match autonomous with a parallel action in every trip." },
  { id: "vision", name: "Computer Vision", level: "Advanced", pic: "our-limelight", sum: "From your first camera picture to a robot that finds POLLEN",
    chapters: [
      ["How a robot sees", ["vision-start", "vision-color", "vision-methods", "vision-choose"], "Find the same ball in HSV in bright light and in shade."],
      ["The FTC SDK way", ["visionportal-start", "visionportal-blobs", "visionportal-controls", "visionportal-custom"], "Show the number of balls in view on the Driver Hub."],
      ["AprilTags and Limelight", ["apriltag-basics", "apriltag-biobuzz", "apriltag-drive", "limelight-start", "limelight-java"], "Turn to a tag from three different places."],
      ["The full pipeline", ["pollen-overview", "pollen-hardware", "pollen-calibrate", "pollen-opencv", "hsv-tool", "pollen-coordinates", "pollen-tracking", "pollen-robot", "pollen-performance", "pollen-testing"], "Test your detector in three rooms and write down the hits and the misses."]],
    project: "The 20 stage POLLEN project: find a ball, drive to it and pick it up." }
];
