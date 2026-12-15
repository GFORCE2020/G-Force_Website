=== java-setup
title: Install Android Studio and the FTC SDK
level: Beginner
ver: SDK 12.0
sum: From an empty laptop to a project that builds
tags: android studio, sdk, install, setup, onbot java, blocks, gradle
find: how to install android studio for ftc; how to download the ftc sdk; blocks or java; what is onbot java; how to upload code to the control hub; where do I put my code
related: opmode-first, java-first, fix-build
src: FtcRobotController on GitHub | https://github.com/FIRST-Tech-Challenge/FtcRobotController
src: Android Studio guide | https://ftc-docs.firstinspires.org/en/latest/programming_resources/android_studio_java/Android-Studio-Tutorial.html
---
**SDK** means software development kit. It is the official code that talks to the hubs. Your own code sits on top of it.

## Three ways to program

| Tool | Where it runs | Choose it when |
|---|---|---|
| Blocks | Web page on the hub | It is your first week ever |
| OnBot Java | Web page on the hub | You want Java with nothing to install |
| Android Studio | Your laptop | You want Road Runner, Pedro Pathing, Git and good error help |

This site teaches Android Studio. Most basic code also works in OnBot Java.

## Install

1. Install **Android Studio Narwhal 3 Feature Drop** or newer. SDK 12.0 will not build in older ones.
2. Get the project: **File, New, Project from Version Control**, and paste
   `https://github.com/FIRST-Tech-Challenge/FtcRobotController.git`
3. Wait for the first Gradle sync. It downloads a lot. Use good internet, not the robot's Wi-Fi.
4. Press **Build, Make Project**. "Build successful" means you are ready.

> Want Pedro Pathing or Road Runner? Start from their quickstart project instead. It is the same SDK with the library already added. See [Pedro](#a/pedro-start) and [Road Runner](#a/rr-start).

{{gallery:as-layout,as-project,as-newclass}}

## What is in the project

- **FtcRobotController**: the official app and samples. Read it. Do not change it.
- **TeamCode**: yours. Your Java goes in `TeamCode/src/main/java/org/firstinspires/ftc/teamcode`.
- **build.dependencies.gradle**: the list of libraries.

## Put it on the robot

1. Connect the laptop to the Control Hub by USB-C, or join its Wi-Fi.
2. For Wi-Fi, run this in the Android Studio terminal:

```bash
adb connect 192.168.43.1:5555
```

3. The hub shows in the device list at the top. Press the green **Run** button.
4. The robot restarts. Your programs show on the Driver Hub.

## Use the samples

Open `FtcRobotController/.../external/samples`. Copy one into your teamcode folder and delete the `@Disabled` line. Without that, it stays hidden on the Driver Hub.

=== java-first
title: Java basics: variables, types and maths
level: Beginner
sum: Store numbers, do sums and avoid the classic integer trap
tags: java, variables, types, operators, beginner
find: what is a variable; what is a double; difference between int and double; java operators; why is my division zero
related: java-decisions, java-methods, opmode-first
src: Learn Java for FTC, free book | https://github.com/alan412/LearnJavaForFTC
---
A program is a list of instructions. The robot reads them from top to bottom, very fast. Java is the language we write them in.

## Variables

A variable is a box with a name. You also say what kind of thing goes in it.

```java frag
int ticks = 538;               // a whole number
double power = 0.75;           // a number with a decimal point
boolean clawOpen = true;       // true or false
String name = "G-Force";       // text

power = 0.5;                   // put a new value in the box
final double MAX_POWER = 0.9;  // final means it never changes
```

| Type | Use it for |
|---|---|
| `int` | Encoder ticks, counts, team numbers |
| `double` | Power, distance, angles |
| `boolean` | Is a button pressed? Is the claw open? |
| `String` | Names and messages |

## Maths

```java frag
double a = 10, b = 4;
double sum = a + b;        // 14
double half = a / 2;       // 5
double turn = Math.abs(-0.3);           // 0.3, removes the minus
double safe = Math.max(-1, Math.min(1, 1.7));  // 1.0, keeps it between -1 and 1
```

## The trap that gets everyone

```java frag
int good = 7 / 2;          // 3, not 3.5. Two whole numbers give a whole number
double wrong = 1 / 2;      // 0.0
double right = 1.0 / 2;    // 0.5
```

If a gear ratio or a conversion gives you 0, look for two whole numbers being divided. Write `1.0` instead of `1`.

## Comparing

| Write | Means |
|---|---|
| `a == b` | Are they equal? |
| `a != b` | Are they different? |
| `a > b`, `a <= b` | Bigger, smaller or equal |
| `x && y` | Both are true |
| `x || y` | At least one is true |
| `!x` | The opposite |

!> One `=` puts a value in a box. Two `==` asks a question. And never use `==` to compare two decimal numbers from sensors. Ask if they are close: `Math.abs(a - b) < 0.5`.

## Try it

What is in `x` after `int x = 5; x = x * 2 + 1;`? If you said 11, go to the next guide.

=== java-decisions
title: Java basics: if, switch and loops
level: Beginner
sum: Make the robot choose, and make it repeat
tags: java, if, else, switch, loop, while, for
find: how do if statements work; how does a while loop work; what is a for loop; switch statement java; why is my robot stuck in a loop
related: java-first, java-methods, auto-state
---
## if and else

```java frag
if (gamepad1.a) {
    claw.setPosition(0.2);
} else if (gamepad1.b) {
    claw.setPosition(0.8);
} else {
    telemetry.addLine("No button");
}
```

Java checks from the top. It runs the **first** one that is true and skips the rest.

## switch

When one value has many choices, `switch` is easier to read.

```java frag
int level = 2;
switch (level) {
    case 1:
        telemetry.addLine("Low");
        break;                 // leave the switch
    case 2:
        telemetry.addLine("High");
        break;
    default:
        telemetry.addLine("Unknown");
}
```

!> Forget a `break` and Java also runs the next case.

## while

Repeats as long as something is true.

```java frag
while (opModeIsActive()) {
    telemetry.addData("Time", getRuntime());
    telemetry.update();
}
```

Nearly every robot program is one big `while (opModeIsActive())`. It goes round many times a second. Each trip is called a **loop**.

## for

Repeats a known number of times.

```java frag
for (int i = 0; i < 3; i++) {      // i is 0, then 1, then 2
    gamepad1.rumble(200);
    sleep(400);
}
```

## The stuck robot

```java frag
while (opModeIsActive() && lift.isBusy()) {
    telemetry.addData("Lift", lift.getCurrentPosition());
    telemetry.update();
}
```

While this runs, nothing else does. The sticks are dead. In TeleOp, use `if` inside the main loop and never wait. In autonomous, always put `opModeIsActive()` in every loop, or STOP will not work and the app will crash.

=== java-methods
title: Java basics: methods, classes and objects
level: Beginner
sum: Write code once, use it everywhere, and keep it tidy
tags: java, method, class, object, constructor, beginner
find: what is a method in java; what is a class; what is an object; what is a constructor; how to organise robot code; how to make a robot class
related: java-decisions, java-arrays, hardwaremap
---
## Methods

A method is a set of instructions with a name. Give it inputs, get an answer.

```java pseudo
double inchesToTicks(double inches) {
    return inches * TICKS_PER_INCH;
}

int target = (int) inchesToTicks(24);
```

`double` at the front is the kind of answer. `void` means no answer. `(int)` cuts off the decimals.

## Classes and objects

A **class** is a plan. An **object** is a real thing made from that plan. "Motor" is a class. Your four wheel motors are four objects.

Here is a real one. It keeps everything about the claw in one file.

```java file=Claw.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.hardware.HardwareMap;
import com.qualcomm.robotcore.hardware.Servo;

public class Claw {
    // Measure these on your robot.
    private static final double OPEN = 0.30;
    private static final double CLOSED = 0.62;

    private final Servo servo;
    private boolean open;

    // The constructor. It runs once, when you write: new Claw(hardwareMap)
    public Claw(HardwareMap hardwareMap) {
        servo = hardwareMap.get(Servo.class, "claw");
    }

    public void open() {
        servo.setPosition(OPEN);
        open = true;
    }

    public void close() {
        servo.setPosition(CLOSED);
        open = false;
    }

    public void toggle() {
        if (open) close(); else open();
    }

    public boolean isOpen() {
        return open;
    }
}
```

And the program that uses it:

```java file=ClawTeleOp.java with=Claw.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;

@TeleOp(name = "Claw test", group = "Test")
public class ClawTeleOp extends LinearOpMode {
    @Override
    public void runOpMode() {
        Claw claw = new Claw(hardwareMap);

        waitForStart();
        claw.close();
        while (opModeIsActive()) {
            if (gamepad1.aWasPressed()) claw.toggle();
            telemetry.addData("Claw open", claw.isOpen());
            telemetry.update();
        }
    }
}
```

## Why bother?

When the claw servo changes, you fix two numbers in one file. TeleOp and all your autonomous programs are right again. Teams that copy numbers into six programs always miss one.

## New words

- **private**: only this class can touch it
- **public**: anyone can use it
- **static**: belongs to the plan, not to one object
- **constructor**: sets up a new object

=== java-arrays
title: Java basics: lists, arrays and interfaces
level: Intermediate
sum: Handle four motors in one line and swap parts without rewriting code
tags: java, array, list, interface, enum, package
find: what is an array; how to loop over motors; what is an interface in java; what is an enum; java arraylist; what is a package
related: java-methods, auto-state, vision-choose
---
## Arrays and lists

An array is a row of boxes. The first one is number **0**.

```java frag
DcMotorEx[] wheels = { frontLeft, frontRight, backLeft, backRight };
for (DcMotorEx m : wheels) {
    m.setZeroPowerBehavior(DcMotor.ZeroPowerBehavior.BRAKE);
}
double[] heights = { 0, 12.5, 24 };
telemetry.addData("Middle", heights[1]);   // 12.5
```

Asking for `heights[3]` stops your program with *ArrayIndexOutOfBoundsException*, because only 0, 1 and 2 exist.

A `List` can grow. Vision gives you a list, because nobody knows how many balls it will find.

```java frag
List<Double> distances = new ArrayList<>();
distances.add(18.2);
distances.add(30.5);
if (!distances.isEmpty()) telemetry.addData("First", distances.get(0));
```

## enum: a short list of choices

```java file=Alliance.java
package org.firstinspires.ftc.teamcode;

public enum Alliance {
    RED, BLUE;

    public Alliance other() {
        return this == RED ? BLUE : RED;
    }
}
```

Now a mistake like "rde" cannot happen. Android Studio will not let you type it.

## interface: a promise

An interface says **what** something can do, not **how**.

```java pseudo
interface BallFinder {
    Ball findNearest();
}
class WebcamFinder    implements BallFinder { ... }
class LimelightFinder implements BallFinder { ... }
```

Your autonomous only knows `BallFinder`. Change the webcam for a Limelight and the rest stays the same. We use this idea in the [POLLEN project](#a/pollen-robot).

## package and import

The first line, `package org.firstinspires.ftc.teamcode;`, is the folder the file lives in. `import` lets you use a class from another folder. In Android Studio, put the cursor on a red word and press **Alt and Enter**. It adds the import for you.

=== opmode-first
title: Write your first OpMode
level: Beginner
ver: SDK 12.0
sum: A complete program, line by line, that moves one motor with a stick
tags: opmode, linearopmode, teleop, waitforstart, first program
find: how to write an opmode; what is a linearopmode; difference between opmode and linearopmode; what does waitforstart do; what does opmodeisactive do; how to make my first teleop; my opmode does not show on the driver hub
related: java-setup, hardwaremap, motor-direction, telemetry
src: SDK sample BasicOpMode_Linear.java | https://github.com/FIRST-Tech-Challenge/FtcRobotController/blob/master/FtcRobotController/src/main/java/org/firstinspires/ftc/robotcontroller/external/samples/BasicOpMode_Linear.java
---
An **OpMode** is one robot program. It shows up in the list on the Driver Hub. You will have several: one or more for autonomous and one for TeleOp.

## You need

- A [working project](#a/java-setup)
- One motor named `lift` in the [configuration](#a/robot-config)

## The program

Make a new Java class in the teamcode folder, named `FirstOpMode`.

```java file=FirstOpMode.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;
import com.qualcomm.robotcore.hardware.DcMotor;

@TeleOp(name = "My first OpMode", group = "Test")
public class FirstOpMode extends LinearOpMode {

    @Override
    public void runOpMode() {
        // 1. This runs when you press INIT.
        DcMotor lift = hardwareMap.get(DcMotor.class, "lift");
        telemetry.addLine("Ready. Press START.");
        telemetry.update();

        // 2. The program waits here until you press START.
        waitForStart();

        // 3. This repeats until you press STOP.
        while (opModeIsActive()) {
            double power = -gamepad1.left_stick_y;
            lift.setPower(power);

            telemetry.addData("Power", "%.2f", power);
            telemetry.update();
        }
    }
}
```

## Line by line

- `@TeleOp(...)` puts it in the TeleOp list with that name. Use `@Autonomous` for the other list.
- `extends LinearOpMode` means "my program is a kind of LinearOpMode". It gives you `hardwareMap`, `gamepad1` and `telemetry`.
- `hardwareMap.get(...)` finds the motor by its name.
- `waitForStart()` pauses. Nothing may move before START.
- `opModeIsActive()` is true until STOP, so the loop ends by itself.
- The minus sign is there because pushing a stick **up** gives a **negative** number.

## Run it

1. Put the robot on blocks, so the wheels or lift cannot hit anything.
2. Press Run in Android Studio.
3. On the Driver Hub, choose "My first OpMode", press INIT, then START.
4. Push the left stick a little. The motor turns and the number changes.

**It went the wrong way?** See [reverse a motor](#a/motor-direction).

## Two styles

| LinearOpMode | OpMode |
|---|---|
| One method, top to bottom | `init()`, `start()`, `loop()`, `stop()` |
| You write the while loop | The app calls `loop()` again and again |
| Easy to read for autonomous | Cannot get stuck. Pedro's examples use it |

Both are fine. In `OpMode`, never use `sleep()` or a long `while` loop.

## Common mistakes

- `@Disabled` is still there, so the program is hidden.
- You forgot `waitForStart()`. The robot moves on INIT, which is a penalty in a match and dangerous in the pit.
- The name in quotes does not match the configuration.

=== hardwaremap
title: HardwareMap: connect code to parts
level: Beginner
sum: Get motors, servos and sensors into your code, with a class made for you
tags: hardwaremap, dcmotorex, servo, names, code
find: how does hardwaremap work; dcmotor or dcmotorex; how to get a motor in code; hardwaremap null pointer exception
related: robot-config, opmode-first, java-methods, fix-config
tools: hwmap
---
`hardwareMap` is the phone book of your robot. You give it a type and a name. It gives you the part.

```java frag
DcMotorEx intake = hardwareMap.get(DcMotorEx.class, "intake");
Servo wrist = hardwareMap.get(Servo.class, "wrist");
```

## Which type should I ask for?

| Ask for | When |
|---|---|
| `DcMotorEx` | Any motor. It does everything `DcMotor` does, and also velocity, current and PIDF |
| `DcMotor` | Simple programs |
| `Servo` | A servo that goes to an angle |
| `CRServo` | A servo that keeps spinning |
| `IMU` | The gyro |
| `DigitalChannel`, `TouchSensor`, `AnalogInput`, `DistanceSensor` | Sensors |
| `WebcamName`, `Limelight3A` | Cameras |

## Make your class

{{tool:hwmap}}

Then in any OpMode:

```java pseudo
RobotHardware robot = new RobotHardware(hardwareMap);
robot.claw.setPosition(0.5);
```

## The crash everyone gets once

```java pseudo
public class Broken extends LinearOpMode {
    DcMotor lift = hardwareMap.get(DcMotor.class, "lift");   // crashes
```

This line runs before INIT, when `hardwareMap` is still empty. You get a *NullPointerException*. Always call `hardwareMap.get` **inside** `runOpMode()` or `init()`.

=== telemetry
title: Telemetry: make the robot talk
level: Beginner
sum: Show numbers on the Driver Hub, so you stop guessing
tags: telemetry, debug, driver hub, testing
find: how to use telemetry; how to print on the driver hub; telemetry not showing; how to debug ftc code
related: opmode-first, fix-teleop, encoders
---
Telemetry sends text from the robot to the Driver Hub. It is the best debugging tool you have.

```java frag
telemetry.addData("Lift", lift.getCurrentPosition());   // name and value
telemetry.addData("Power", "%.2f", 0.4567);             // shows 0.46
telemetry.addLine("Waiting for START");                 // plain text
telemetry.update();                                     // send it now
```

Nothing shows until `telemetry.update()`. In the `OpMode` style, `loop()` does that for you.

## What to show

- What the **driver asked** for: stick values
- What the **code decided**: power, state, target
- What **really happened**: encoder, sensor

When those three are side by side, you see where it breaks.

> For autonomous, always show the name of the current step. When it stops, the screen tells you where.

## Find a bug in four steps

1. Say what you expected and what you saw.
2. Print the number just before the wrong part.
3. Is the number right? The problem is after it. Is it wrong? The problem is before it.
4. Change **one** thing and try again.

## Common mistakes

- `update()` called many times in one loop. The screen flickers and lines go missing. Call it once, at the end.
- Forgetting it inside a second `while` loop.

=== git-team
title: Save your code with Git
level: Beginner
sum: Never lose working code again, and work on it together
tags: git, github, version control, backup, team, commit
find: how to use git for ftc; how to share code with my team; how to back up robot code; how to go back to old code; what is a commit; what is github
related: java-setup, team-roles, event-day, read-logs
src: GitHub, hello world | https://docs.github.com/en/get-started/start-your-journey/hello-world
src: Android Studio, version control | https://developer.android.com/studio/intro#version_control_basics
---
"It worked yesterday." With **Git** you can go back to yesterday. Git saves steps of your code. **GitHub** is a website that keeps a copy of them.

## Five words

| Word | Meaning |
|---|---|
| Repository | The project with its whole history |
| Commit | One saved step, with a short message |
| Push | Send your steps to GitHub |
| Pull | Get the steps of others |
| Branch | A side copy to try something |

## Set it up once

1. Make a free GitHub account. Let one adult or lead own the team's organisation.
2. On the FTC SDK page, press **Fork**. Now your team has its own copy.
3. In Android Studio: File, New, **Project from Version Control**. Paste the address of **your** copy.
4. Invite your team members on GitHub.

!> Never put passwords or keys in the code. Your copy of a public project is public too.

## Every day

1. **Pull** before you start.
2. Change one thing. Test it on the robot.
3. It works? **Commit** with a message such as "Lift: hold power 0.08 to 0.10".
4. **Push** before you go home.

The same in a terminal:

```bash
git pull
git add TeamCode
git commit -m "Lift: hold power 0.08 to 0.10"
git push
```

## On event day

- Commit before each change, even a small one. It takes ten seconds.
- Note the commit of your best match. That is your safe place.
- No internet? Commits still work. Push later.

## When two people changed the same line

Git asks which one to keep. This is a **merge conflict**. Sit together, choose, build, and test. To have fewer: one person for each file, and push often.

=== read-logs
title: Read the robot's log
level: Intermediate
sum: Logcat and the saved log tell you which line broke
tags: log, logcat, debug, error, stack trace
find: how to read logcat; how to see the robot log; how to find which line crashed; what is a stack trace; how to download logs from the control hub
related: fix-teleop, telemetry, git-team, java-setup
src: FTC Docs, using log files | https://ftc-docs.firstinspires.org/en/latest/control_system_troubleshooting/using_log_files/using-log-files.html
src: Android, Logcat | https://developer.android.com/studio/debug/logcat
---
The Driver Hub shows one line of an error. The **log** has the whole story.

{{img:as-logcat|Logcat in Android Studio. Red lines are errors.}}

## Live, with Android Studio

1. Connect the laptop to the robot with USB, or over its Wi-Fi.
2. Open **Logcat** at the bottom.
3. Type your class name in the filter box.
4. Run the OpMode until it breaks.

## Later, from the saved file

1. Join the robot's Wi-Fi and open the Robot Controller Console.
2. Go to **Manage**, then download the log.
3. Open it in any text editor. Search for your class name, or for `Exception`.

## Read an error

```java pseudo
java.lang.NullPointerException: Attempt to invoke ... setPower on a null object
    at org.firstinspires.ftc.teamcode.Lift.up(Lift.java:42)
    at org.firstinspires.ftc.teamcode.MainTeleOp.runOpMode(MainTeleOp.java:88)
```

- **First line:** what happened. Something was empty (null) when you called `setPower`.
- **Next lines:** where. The first one with **your** file name is the important one: `Lift.java`, line 42.
- Below it: who called it.

## Write your own lines

```java frag
com.qualcomm.robotcore.util.RobotLog.ii("GForce", "lift at %d", lift.getCurrentPosition());
```

Filter for `GForce` and you see only yours. Good for things that are too fast for telemetry. Do not write one in every loop for a whole match.

=== project-structure
title: How an FTC Android Studio project is organised
level: Beginner
ver: FTC SDK (FtcRobotController), Android Studio
sum: Which folders are yours, which belong to the SDK, and where each file goes
tags: android studio, teamcode, ftcrobotcontroller, project, gradle, folders, package
find: where do i put my code; what is teamcode; what is the ftcrobotcontroller folder; can i edit the sdk; where are the samples
related: java-setup, opmode-first, git-team
src: FTC SDK on GitHub (FtcRobotController) | https://github.com/FIRST-Tech-Challenge/FtcRobotController
src: FTC Docs: Android Studio guide | https://ftc-docs.firstinspires.org/en/latest/programming_resources/android_studio_java/Android-Studio-Tutorial.html
---
When you open the FTC SDK project in Android Studio, you see two **modules**:

| Module | What it is | Do you edit it? |
|---|---|---|
| `FtcRobotController` | The SDK app itself, plus the official samples | No. Copy samples out of it |
| `TeamCode` | Your team's code | Yes. Everything you write goes here |

## Where your files go

Your Java files go in:

`TeamCode/src/main/java/org/firstinspires/ftc/teamcode/`

You can make sub-packages (folders) to keep it tidy, for example `teamcode/auto`, `teamcode/teleop`, `teamcode/subsystems`. The first line of each file (`package ...`) must match its folder.

## The samples

The SDK has many example OpModes inside `FtcRobotController`, in the `external/samples` folder. To use one: copy it into `TeamCode`, change the package line, and remove the `@Disabled` line so it shows on the Driver Station.

## Gradle files

`build.gradle` files tell Android Studio how to build the app and which libraries to add (for example Road Runner or Pedro Pathing). Only change them when a library's install guide tells you to, and follow that guide for its exact version.

## Updating the SDK

Because your code is all in `TeamCode`, updating the SDK is easier: get the new SDK version and bring your `TeamCode` folder over. Use [Git](#a/git-team) so you can go back if something breaks.

=== java-inheritance
title: Classes, extends and interfaces in FTC code
level: Intermediate
sum: What "extends LinearOpMode" really means, and how to make your own reusable classes
tags: java, class, inheritance, extends, interface, implements, object, subsystem
find: what does extends mean; what is inheritance in java; what is an interface; how to make a class for my mechanism; what is super
related: java-methods, opmode-types, opmode-first
src: Oracle Java Tutorials: Inheritance | https://docs.oracle.com/javase/tutorial/java/IandI/subclasses.html
src: Oracle Java Tutorials: Interfaces | https://docs.oracle.com/javase/tutorial/java/IandI/createinterface.html
---
## A class is a plan, an object is the thing

A **class** describes something: what it knows (fields) and what it can do (methods). An **object** is one real copy made with `new`.

```java
public class Lift {
    private final DcMotor motor;          // what it knows

    public Lift(HardwareMap hw) {         // runs once when you make it
        motor = hw.get(DcMotor.class, "lift");
    }

    public void up()   { motor.setPower(0.8); }   // what it can do
    public void stop() { motor.setPower(0); }
}
```

In your OpMode: `Lift lift = new Lift(hardwareMap);` then `lift.up();`. (Illustrative snippet; it needs the `DcMotor` and `HardwareMap` imports from `com.qualcomm.robotcore.hardware`.)

## extends: "is a kind of"

`public class MyAuto extends LinearOpMode` means: *my class is a LinearOpMode, with everything it already has, plus my code.* That is why you can use `hardwareMap`, `telemetry`, `waitForStart()` and `opModeIsActive()` without writing them: you **inherit** them.

- A class can extend only **one** class.
- `@Override` marks a method that replaces the parent's version, like `runOpMode()`.
- `super.something()` calls the parent's version.

## implements: "promises to have"

An **interface** is a list of methods without code. A class that `implements` it promises to have all of them. Road Runner's `Action` is an interface: your class must have `run(...)`. Many classes can implement the same interface, and a class can implement several.

## When to use what

- Make **one class per mechanism** (Lift, Intake, Launcher). Your OpModes stay short.
- Use **extends** mostly for OpModes.
- Avoid deep chains of extends in your own code. Small classes that hold other objects are easier to change.

=== opmode-types
title: LinearOpMode or OpMode: the two kinds of OpMode
level: Beginner
ver: FTC SDK
sum: How each kind runs, when to use which, and how to switch between them
tags: opmode, linearopmode, iterative opmode, loop, init_loop, runopmode, waitforstart, annotations
find: linearopmode vs opmode; what is an iterative opmode; when to use loop; what does waitforstart do; teleop and autonomous annotation; disabled annotation
related: opmode-first, java-inheritance, telemetry, hardwaremap
src: FTC SDK on GitHub (samples) | https://github.com/FIRST-Tech-Challenge/FtcRobotController
src: FTC Docs | https://ftc-docs.firstinspires.org/
---
Every program you run from the Driver Station is an **OpMode**. There are two kinds.

## LinearOpMode: top to bottom

You write one method, `runOpMode()`. It runs from top to bottom like a normal program.

```java file=LinearExample.java
package org.firstinspires.ftc.teamcode;

import com.qualcomm.robotcore.eventloop.opmode.LinearOpMode;
import com.qualcomm.robotcore.eventloop.opmode.TeleOp;

@TeleOp(name = "Linear example")
public class LinearExample extends LinearOpMode {
    @Override
    public void runOpMode() {
        // INIT: set up hardware here
        waitForStart();                 // waits until PLAY is pressed
        while (opModeIsActive()) {      // repeats until STOP
            // read gamepads, set powers, telemetry.update()
        }
    }
}
```

Good for: autonomous step lists, and beginners. Never wait in a way that ignores `opModeIsActive()`, or STOP will not work in time.

## OpMode: the SDK calls you

You fill in methods and the SDK calls them at the right time:

| Method | When it runs |
|---|---|
| `init()` | Once, when INIT is pressed |
| `init_loop()` | Again and again, until PLAY |
| `start()` | Once, when PLAY is pressed |
| `loop()` | Again and again, until STOP |
| `stop()` | Once, at STOP |

Each call must be **quick**. Never use `sleep` or long `while` loops inside `loop()`. Good for: TeleOp, and code with many things happening at once (state machines).

## Annotations

- `@TeleOp(name = "...")` or `@Autonomous(name = "...")` puts it in the right list on the Driver Station.
- `@Disabled` hides it.

## Switching from linear to iterative

Code before `waitForStart()` goes to `init()`. Code inside `while (opModeIsActive())` goes to `loop()`. Fields replace local variables, because each method call starts fresh. Any `sleep` must become a timer check (see [state machines](#a/auto-state)).

=== java-debug
title: Find bugs in robot code, step by step
level: Intermediate
sum: Telemetry first, then logs, then a smaller test. A method that finds most bugs fast
tags: debug, debugging, bug, telemetry, logcat, robotlog, exception, null pointer
find: how to debug ftc code; why does my code crash; null pointer exception; how to print values; robot stops with error
related: telemetry, read-logs, java-first, fix-config
src: FTC SDK on GitHub | https://github.com/FIRST-Tech-Challenge/FtcRobotController
---
## 1. Make the problem repeat

Write down exactly what you did: which OpMode, which buttons, what happened. A bug you can repeat is half fixed.

## 2. Look at the values

Most bugs are a number that is not what you think. Show it on the Driver Station:

```java
telemetry.addData("lift ticks", lift.getCurrentPosition());
telemetry.addData("target", target);
telemetry.update();
```

Add one line for each value on the path from **input** (gamepad, sensor) to **output** (motor power). The first value that looks wrong is where the bug is.

## 3. Read the error

If the robot stops with an error, the Driver Station shows a short message. The full story is in the log (see [Read the robot logs](#a/read-logs)). Look for the **first line that names one of your own files** and its line number.

| Error | Usual cause |
|---|---|
| `NullPointerException` | An object was never created, often a `hardwareMap.get` that did not run |
| "unable to find a hardware device" | The name in code and in the configuration do not match |
| Robot does not respond to STOP quickly | A loop or `sleep` that ignores `opModeIsActive()` |

## 4. Make it smaller

Still stuck? Copy the broken part into a tiny new OpMode that does only that one thing. If it works there, the bug is in how it fits with the rest.

## 5. Change one thing, test, repeat

And put each fix into Git with a clear message, so you can undo it.
