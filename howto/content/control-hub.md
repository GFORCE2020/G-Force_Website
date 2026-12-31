=== hub-ports
title: Control Hub ports, explained
level: Beginner
sum: Which plug goes where, the limits of each port, and the traps
tags: control hub, ports, connector, servo port, i2c, usb
find: which port does a servo use; where does the motor plug in; what is the i2c port; which usb port for the camera; control hub pinout; how many motors can a control hub run
related: robot-config, expansion-hub, power-wiring, robot-parts
src: REV Control Hub specifications | https://docs.revrobotics.com/duo-control/control-system-overview/control-hub-basics
src: FTC port guide | https://ftc-docs.firstinspires.org/en/latest/hardware_and_software_configuration/index.html
---
The Control Hub is the brain of the robot. It runs your Java, powers the motors and reads the sensors.

{{tool:ports}}

## Three ports people mix up

**Encoder, digital, analog and I2C** all use the same small 4 pin plug. They fit in each other's sockets, but they do not work there. Read the label on the hub, not the shape.

**Servo** plugs have no click. The ground wire, black or brown, must face the ground mark.

**XT30** is the only kind of plug for the battery. Never put a charger in it.

## The short names

| Name | In plain words |
|---|---|
| **JST-VH** | The 2 pin plug for motor power. It clicks in |
| **XT30** | The strong 2 pin plug for the battery. The hub has two: one for the battery, one to pass power on to an Expansion Hub |
| **I2C** | A way for smart sensors to talk to the hub. Several can share one port if each has its own address |
| **RS485** | The 3 pin data port for the cable to an Expansion Hub |
| **UART** | A 3 pin port only for finding faults inside the hub. Leave it empty |

## Camera: use USB 3.0

FTC's docs warn that a static shock on the USB 2.0 port can disturb the hub's Wi-Fi. Put the camera on the blue USB 3.0 port.

## Power limits in real life

- One motor port gives 10 A for a long time and 20 A at the very most.
- All servos and the +5V ports share **5 A**. Each pair of servo ports shares 2 A.
- Four strong servos that push at the same time can pass that. The voltage drops and the servos shake. A servo power module on the legal list fixes it.

## Test it

Plug in **one** device, configure it, run it, then add the next. If you add ten at once and one fails, you have ten suspects.

## Common mistakes

- Encoder 1 plugged in next to motor 0.
- A REV Touch Sensor configured on an even channel. It uses the odd one.
- Two of the same I2C sensor on one bus.

=== expansion-hub
title: Add an Expansion Hub
level: Intermediate
sum: Four more motors and more sensors: two cables and one setting
tags: expansion hub, rs485, ports, motors
find: how to connect an expansion hub; I need more than 4 motors; expansion hub not found; rs485 cable; change expansion hub address
related: hub-ports, robot-config, fix-config, power-wiring
src: REV Expansion Hub specifications | https://docs.revrobotics.com/duo-control/control-system-overview/expansion-hub-basics
---
The Control Hub runs 4 motors. You may have 8, so most big robots add one Expansion Hub. The rules allow **one** at most (R701).

```flow
Battery and switch -> Control Hub -> Expansion Hub
```

{{img:two-hubs|Two hubs joined by power and by RS485. The photo uses two Expansion Hubs, and the cables are the same with a Control Hub.}}

## Connect it

1. Robot off.
2. Run an XT30 cable from the Control Hub's second battery port to the Expansion Hub.
3. Run a 3 pin **RS485** cable between the two RS485 ports. Both hubs have two of these. Either one works.
4. Power on. Both lights should settle.
5. In the Driver Hub, open the configuration and press **Scan**. "Expansion Hub" should show under the Control Hub Portal.

{{img:rs485|The RS485 port, close up.}}

!> RS485 and UART use the same 3 pin plug. If the hub is not found, check that first.

## Addresses

Each hub has a number called an address. A new Expansion Hub is usually 2. The Control Hub's inner hub has its own. If you ever see two with the same number, change one under Settings, Advanced Settings.

## What to put where

- **Drivetrain motors on one hub.** Commands to one hub travel together, so the wheels react at the same time.
- **Drive encoders on that same hub**, or your odometry on the Control Hub itself. Reading the Expansion Hub is slower because the data goes through RS485.

## Read faster with bulk reads

```java frag
for (LynxModule hub : hardwareMap.getAll(LynxModule.class)) {
    hub.setBulkCachingMode(LynxModule.BulkCachingMode.AUTO);
}
```

One bulk read fetches all encoder, digital and analog values of a hub together. In AUTO mode, reading the **same** thing twice in one loop sends a new request. So save values in variables.

=== robot-config
title: Robot configuration: give everything a name
level: Beginner
sum: Tell the hub what is plugged in, so your Java can find it
tags: configuration, hardwaremap, names, setup
find: how to configure the robot; how to make a robot configuration; unable to find a hardware device; hardwaremap name; how do I name my motors
related: hub-ports, hardwaremap, fix-config
tools: hwmap
src: FTC hardware configuration guide | https://ftc-docs.firstinspires.org/en/latest/hardware_and_software_configuration/configuring/index.html
---
Your code asks for a motor by name. The **configuration** is the list that links each name to a port. It lives on the Control Hub, not in your code.

## Make one

1. On the Driver Hub, connect to the robot.
2. Tap the three dots, then **Configure Robot**.
3. Tap **New**, then **Scan** if nothing shows.
4. Tap **Control Hub Portal**, then **Control Hub**.
5. Tap Motors, Servos, Digital, Analog or the I2C bus. Pick the type and type the name.
6. Tap **Done** until you are back at the top.
7. Tap **Save**, give it a name, and check that it is **active**.

## Choose the right motor type

Pick your real motor, for example "goBILDA 5202/3/4 series". The hub uses the type to know how fast the motor can go and how many ticks it has. With a wrong type, speed control is wrong.

## Names that never hurt you

- Small letters and spaces, or one style everywhere: `front left`, `lift`, `claw`
- Never two names that differ only by a capital letter
- Write them in **one** Java file. The tool below makes it

{{tool:hwmap}}

## Test it

Run any OpMode that uses every device. If one name is wrong, the app stops and says: *Unable to find a hardware device with name "lift"*. Now check the spelling, the capitals, and that the right configuration is active.

## Common mistakes

- You made a new configuration but the old one is still active.
- You changed a port after configuring and did not update it.
- A space at the end of a name. You cannot see it, but Java can.

=== driver-hub
title: Set up the Driver Hub and gamepads
level: Beginner
sum: Pair it, name it, update it and connect two gamepads
tags: driver hub, driver station, gamepad, wi-fi, update, setup
find: how to connect the driver hub to the control hub; how to connect a gamepad; start a start b gamepad; how to update the control hub; change the wifi password; how to change the robot name
related: gamepad-buttons, fix-wifi, fix-gamepad, inspection
src: FTC Driver Station gamepad help | https://ftc-docs.firstinspires.org/en/latest/control_system_troubleshooting/index.html
src: REV Hardware Client | https://docs.revrobotics.com/rev-hardware-client
---
The Driver Hub is the small tablet your drivers use. It picks the program, starts it and shows telemetry.

## Pair it

1. Power the robot on. Wait until the Control Hub light is **green**.
2. On the Driver Hub, open the Driver Station app, then the three dots, **Settings**, **Pairing Method**, **Control Hub**.
3. Tap **Wifi Settings** and join the hub's network. It is usually named `FTC-` and some letters until you rename it.
4. Go back. You should see a ping time at the top.

## Name it and lock it (needed for inspection)

- Control Hub: `19013-RC`. Driver Hub: `19013-DS`. Use your own team number (R705).
- Change the Wi-Fi password from the default one (R711). You do this on the **Program and Manage** page, under Manage.

## Connect gamepads

1. Plug the gamepad into the Driver Hub. Do not touch the sticks while you plug it in.
2. Press **Start and A** together for driver 1. Press **Start and B** for driver 2.
3. The gamepad icon in the top corner lights up when you press a button.

> Touching a stick while plugging in makes the hub think that is the middle. The robot then drives by itself. Unplug, let go, and plug in again.

## Keep it updated

Connect the hub to a computer by USB-C and use the **REV Hardware Client**. Three things have versions: the hub's system, the hub's firmware and the apps. All of them should be current before an event. Do it weeks before, not the same morning.

SDK 12.0 needs **Android Studio Narwhal 3 Feature Drop** or newer to build.

## Match day

- [ ] Both batteries charged
- [ ] Gamepads chosen as driver 1 and driver 2
- [ ] Right configuration is active
- [ ] Laptop is **disconnected** from the robot's Wi-Fi (R704)

=== volts-amps
title: Volts, amps and watts for robot builders
level: Beginner
ver: BIOBUZZ 2026-27, TU15
sum: The electricity you need to understand fuses, wires, brownouts and stalled motors
tags: voltage, current, amps, watts, ohm's law, fuse, brownout, stall, battery
find: what is voltage; what is current; why did my fuse blow; why does the robot reset when motors stall; what wire size; ohm's law
related: power-wiring, wiring-tidy, hub-ports
src: BIOBUZZ Competition Manual TU15, R601, R604, R609 | https://ftc-resources.firstinspires.org/ftc/game/manual
---
## Three words

- **Voltage (V, volts)** is the "push". The robot battery is 12 V (R601).
- **Current (A, amps)** is how much electricity flows. Motors that work hard draw more current.
- **Power (W, watts)** = volts × amps. 12 V × 5 A = 60 W.

Water picture: voltage is the water pressure, current is how much water flows through the pipe.

## Ohm's law

`V = I × R`: voltage = current × resistance. A thin or long wire has more resistance, so some voltage is lost in the wire and it gets warm. That is why the manual sets **minimum wire sizes** (R609).

## Why stalled motors cause trouble

A motor that is blocked (stalled) draws its **highest** current. Several stalled motors at once can:

1. pull the battery voltage down, so the hub may reset or lose connection (a **brownout**),
2. heat up and damage the motor,
3. blow the main fuse.

So: never push against a wall at full power for long, add current or time limits to lifts and arms, and fix rubbing parts.

## Fuses

A fuse is a safety part that breaks the circuit when too much current flows for too long, before wires get hot. The main battery fuse may only be replaced with the same type: a 20 A ATM mini blade fuse (R601). Never use a bigger one or bridge it (R604).

## The battery

- A full 12 V NiMH battery measures a bit **above** 12 V; voltage drops as it empties and when motors pull hard.
- Mark each battery, charge them in turns, and test old ones. A weak battery makes autonomous less repeatable.
