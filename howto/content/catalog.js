/* The list of categories. Each one is a text file in this folder: <id>.md
   To add a guide, open the right .md file and copy an existing block that starts with "=== ".
   To add a category, add a line here and create its .md file. Nothing else needs to change. */
window.HOWTO_CATS = [
  ["fundamentals",   "FTC Fundamentals",               "How a season, a match and an event day work"],
  ["competition",    "Competitions and FTC Websites",  "Events, advancement, rankings, awards, FTC Scout and FTC Events"],
  ["hardware",       "Robot Hardware",                 "Every common part and sensor, and how to test it"],
  ["control-hub",    "Control Hub and Electronics",    "Ports, wiring, power and the robot configuration"],
  ["java",           "Java Programming",               "From your first line of code to your first OpMode"],
  ["motors",         "Motors and Servos",              "Directions, encoders, velocity, gears and positions"],
  ["chassis",        "Chassis and Drivetrains",        "Tank, mecanum, X-drive, traction and odometry"],
  ["teleop",         "TeleOp Programming",             "Driving, buttons, toggles and driver helpers"],
  ["autonomous",     "Autonomous Programming",         "Making the robot move by itself, the same way each time"],
  ["driving",        "Driving and Drive Team",         "Who does what, practice, the match routine and clean driving"],
  ["roadrunner",     "Road Runner",                    "Version 1.0 in full, with 0.5.x kept separate"],
  ["meepmeep",       "MeepMeep",                       "Preview a Road Runner path on your laptop"],
  ["pedro",          "Pedro Pathing",                  "Version 3: paths, TeleOp and Ivy commands"],
  ["pedro-tools",    "Pedro Visualizer and AutoTune",  "Draw paths in the browser, tune on the robot"],
  ["vision",         "Computer Vision",                "From camera to robot: how a computer sees"],
  ["visionportal",   "FTC VisionPortal",               "The camera system built into the FTC SDK"],
  ["limelight",      "Limelight",                      "Set up and program the Limelight 3A"],
  ["apriltags",      "AprilTags",                      "Find a tag, aim at it and know its limits"],
  ["pollen",         "POLLEN and NECTAR Detection",    "Build a full detection system, zero to robot"],
  ["mechanisms",     "Robot Mechanisms",               "Intakes, lifts, arms, claws and launchers"],
  ["projects",       "Build Projects",                 "From an idea to a tested part: robot, intake, lift, claw, arm, shooter and field"],
  ["pid",            "PID and Tuning",                 "Make a mechanism go where you ask and stay there"],
  ["cad",            "CAD and 3D Printing",            "Design it, print it and have it fit"],
  ["making",         "Making Parts",                   "Cut, bend, drill, join and print parts that last"],
  ["electronics",    "Hands-on Electronics",           "Crimp, solder, measure, find a fault and test batteries"],
  ["strategy",       "Scouting and Strategy",          "Collect the right data and pick the right plan"],
  ["event",          "Event Day",                      "Pack, set up, play and go home with nothing missing"],
  ["judging",        "Awards and Judging",             "The interview, the portfolio and what each award asks for"],
  ["team",           "Running a Team",                 "Start, plan, meet, pay for it and hand it over"],
  ["gforce",         "G-Force Tools",                  "Our Scorer, Scouting app and Simulator"],
  ["fixes",          "Troubleshooting",                "See a problem, find the cause, fix it"]
];
/* The last category is the glossary (glossary.md). It has its own page. */
window.HOWTO_FEATURED = ["pollen-overview", "opmode-first", "motor-direction", "mecanum-teleop", "rr-start", "pedro-start"];
window.HOWTO_POPULAR  = ["hub-ports", "gamepad-buttons", "motor-encoder", "servo-basics", "imu-turn", "pid-basics", "visionportal-start", "apriltag-biobuzz"];
