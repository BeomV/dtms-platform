"""
Blender 3D Model Generator — DTMS Platform (v3 High-Detail)
Bevel, Subdivision, Smooth Shading 적용된 산업용 모델 생성
"""
import bpy, sys, os, math, json

def clear_scene():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete()
    for block in [bpy.data.meshes, bpy.data.materials, bpy.data.curves]:
        for item in list(block):
            block.remove(item)

def mat(name, color, metallic=0.0, roughness=0.5, emission=None):
    m = bpy.data.materials.new(name=name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*[c/255 for c in color], 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission:
        bsdf.inputs["Emission Color"].default_value = (*[c/255 for c in emission], 1.0)
        bsdf.inputs["Emission Strength"].default_value = 1.0
    return m

def obj_add_cube(loc, scale, material, name="P", bevel=0.005):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.active_object; o.name = name; o.scale = scale
    o.data.materials.append(material)
    if bevel > 0:
        mod = o.modifiers.new('Bevel', 'BEVEL')
        mod.width = bevel; mod.segments = 2; mod.limit_method = 'ANGLE'
    bpy.ops.object.shade_smooth()
    return o

def obj_add_cyl(loc, r, h, material, name="C", rot=(0,0,0), seg=32, bevel=0.003):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=loc, rotation=rot, vertices=seg)
    o = bpy.context.active_object; o.name = name
    o.data.materials.append(material)
    if bevel > 0:
        mod = o.modifiers.new('Bevel', 'BEVEL')
        mod.width = bevel; mod.segments = 1; mod.limit_method = 'ANGLE'
    bpy.ops.object.shade_smooth()
    return o

def obj_add_sphere(loc, r, material, name="S"):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=24, ring_count=16)
    o = bpy.context.active_object; o.name = name
    o.data.materials.append(material)
    bpy.ops.object.shade_smooth()
    return o

def obj_add_cone(loc, r1, r2, h, material, name="Cn", seg=24):
    bpy.ops.mesh.primitive_cone_add(radius1=r1, radius2=r2, depth=h, location=loc, vertices=seg)
    o = bpy.context.active_object; o.name = name
    o.data.materials.append(material)
    bpy.ops.object.shade_smooth()
    return o

def obj_add_torus(loc, major_r, minor_r, material, name="T", rot=(0,0,0)):
    bpy.ops.mesh.primitive_torus_add(location=loc, rotation=rot, major_radius=major_r, minor_radius=minor_r, major_segments=32, minor_segments=12)
    o = bpy.context.active_object; o.name = name
    o.data.materials.append(material)
    bpy.ops.object.shade_smooth()
    return o

# ── Materials ──
S = lambda: mat("Steel", (165,170,180), 0.75, 0.3)
DS = lambda: mat("DarkSteel", (55,60,68), 0.85, 0.25)
AL = lambda: mat("Aluminum", (195,200,210), 0.9, 0.2)
RB = lambda: mat("Rubber", (20,20,25), 0.0, 0.92)
YW = lambda: mat("Yellow", (230,190,30), 0.15, 0.55)
RD = lambda: mat("Red", (210,35,35), 0.1, 0.55)
BL = lambda: mat("Blue", (35,75,190), 0.1, 0.55)
GN = lambda: mat("Green", (30,180,60), 0.0, 0.4, (0,255,80))
OG = lambda: mat("Orange", (255,140,0), 0.0, 0.55)
WH = lambda: mat("White", (235,237,240), 0.15, 0.45)
WD = lambda: mat("Wood", (155,115,65), 0.0, 0.72)
GL = lambda: mat("Glass", (210,225,245), 0.0, 0.1)
SC = lambda: mat("Screen", (8,15,40), 0.0, 0.08, (15,50,100))
CB = lambda: mat("Cardboard", (185,160,115), 0.0, 0.88)

# ── High-Detail Generators ──

def gen_conveyor(name="컨베이어 벨트"):
    s, ds, al, rb = S(), DS(), AL(), RB()
    # Frame side rails with I-beam profile (approximated)
    for y in [-0.3, 0.3]:
        obj_add_cube((0, y, 0.44), (3.2, 0.035, 0.1), s, f"{name}_TopRail", 0.008)
        obj_add_cube((0, y, 0.32), (3.2, 0.035, 0.1), s, f"{name}_BotRail", 0.008)
        obj_add_cube((0, y, 0.38), (3.2, 0.015, 0.12), s, f"{name}_Web", 0.003)
    # Cross braces (angled)
    for x in [-1.3, -0.65, 0, 0.65, 1.3]:
        obj_add_cube((x, 0, 0.35), (0.03, 0.6, 0.025), s, f"{name}_CrossBrace", 0.005)
    # Legs — tubular steel
    for x in [-1.3, 1.3]:
        for y in [-0.26, 0.26]:
            obj_add_cyl((x, y, 0.16), 0.025, 0.32, ds, f"{name}_Leg", seg=16, bevel=0)
            obj_add_cube((x, y, 0.002), (0.07, 0.07, 0.005), ds, f"{name}_Foot", 0.003)
            # Adjustable foot bolt
            obj_add_cyl((x, y, 0.005), 0.012, 0.01, al, f"{name}_Bolt", seg=6, bevel=0)
    # Belt with slight sag
    obj_add_cube((0, 0, 0.475), (3.0, 0.55, 0.012), rb, f"{name}_Belt", 0.002)
    # End rollers (crowned shape)
    for x in [-1.52, 1.52]:
        obj_add_cyl((x, 0, 0.44), 0.09, 0.58, al, f"{name}_EndRoller", (math.pi/2,0,0), 24, 0.002)
        # Bearing housings
        for y in [-0.31, 0.31]:
            obj_add_cube((x, y, 0.44), (0.06, 0.04, 0.06), ds, f"{name}_Bearing", 0.005)
    # Idler rollers
    for x in [-1.1, -0.7, -0.3, 0.1, 0.5, 0.9]:
        obj_add_cyl((x, 0, 0.41), 0.03, 0.54, al, f"{name}_Idler", (math.pi/2,0,0), 16, 0)
    # Side guards with slots
    for y in [-0.32, 0.32]:
        obj_add_cube((0, y, 0.53), (2.8, 0.012, 0.08), al, f"{name}_Guard", 0.004)
    # Drive motor assembly
    obj_add_cube((1.6, 0.15, 0.35), (0.18, 0.14, 0.14), ds, f"{name}_MotorBody", 0.01)
    obj_add_cyl((1.6, 0.0, 0.35), 0.025, 0.12, al, f"{name}_MotorShaft", (math.pi/2,0,0), 12, 0)
    obj_add_cube((1.6, 0.25, 0.35), (0.06, 0.04, 0.08), ds, f"{name}_Junction", 0.005)
    # Gearbox
    obj_add_cube((1.6, 0.05, 0.35), (0.1, 0.08, 0.1), ds, f"{name}_Gearbox", 0.008)
    # Control box
    obj_add_cube((-1.4, -0.38, 0.52), (0.12, 0.08, 0.1), WH(), f"{name}_CtrlBox", 0.006)
    obj_add_cube((-1.4, -0.42, 0.55), (0.04, 0.005, 0.02), SC(), f"{name}_Display", 0.001)
    obj_add_sphere((-1.44, -0.42, 0.50), 0.008, GN(), f"{name}_StatusLED")
    obj_add_sphere((-1.38, -0.42, 0.50), 0.008, RD(), f"{name}_AlarmLED")
    # E-stop
    obj_add_cyl((-1.35, -0.42, 0.46), 0.015, 0.012, RD(), f"{name}_EStop", (math.pi/2,0,0), 16, 0)
    # Cable tray
    obj_add_cube((0, -0.36, 0.28), (2.4, 0.06, 0.02), ds, f"{name}_CableTray", 0.003)
    # Safety label
    obj_add_cube((0, -0.32, 0.55), (0.06, 0.002, 0.03), OG(), f"{name}_Label", 0.001)

def gen_tank(name="산업용 탱크"):
    s, ds, al = S(), DS(), AL()
    # Main vessel — higher poly for smooth look
    obj_add_cyl((0,0,0.8), 0.5, 1.3, s, f"{name}_Vessel", seg=48, bevel=0)
    # Dished heads (top/bottom)
    obj_add_sphere((0,0,1.45), 0.5, s, f"{name}_TopHead")
    bpy.context.active_object.scale = (1, 1, 0.25)
    obj_add_sphere((0,0,0.15), 0.5, s, f"{name}_BotHead")
    bpy.context.active_object.scale = (1, 1, 0.2)
    # Weld seams
    for z in [0.4, 0.8, 1.2]:
        obj_add_torus((0,0,z), 0.505, 0.005, ds, f"{name}_Weld", (0,0,0))
    # Manhole with flange
    obj_add_cyl((0,0,1.55), 0.12, 0.08, ds, f"{name}_Manhole", seg=24)
    obj_add_cyl((0,0,1.59), 0.14, 0.015, ds, f"{name}_ManholeFlange", seg=24)
    # Bolt circle on manhole
    for i in range(8):
        a = i/8 * math.pi * 2
        obj_add_cyl((math.cos(a)*0.12, math.sin(a)*0.12, 1.6), 0.008, 0.015, al, f"{name}_Bolt{i}", seg=6, bevel=0)
    # Nozzles with flanges
    nozzles = [
        ((0.52,0,1.0), (0,math.pi/2,0), 0.04, "Inlet"),
        ((0.52,0,0.4), (0,math.pi/2,0), 0.05, "Outlet"),
        ((0,0.52,0.7), (math.pi/2,0,0), 0.03, "Drain"),
    ]
    for pos, rot, r, label in nozzles:
        obj_add_cyl(pos, r, 0.15, ds, f"{name}_{label}Pipe", rot, 16)
        fx = [pos[0]+0.08*math.cos(rot[1]) if rot[1] else pos[0],
              pos[1]+0.08*math.cos(rot[0]) if rot[0] else pos[1],
              pos[2]]
        obj_add_cyl(fx, r+0.02, 0.02, ds, f"{name}_{label}Flange", rot, 16)
    # Valve on outlet
    obj_add_cyl((0.65, 0, 0.4), 0.06, 0.04, RD(), f"{name}_Valve", (0,math.pi/2,0), 16)
    obj_add_cyl((0.65, 0, 0.48), 0.008, 0.12, ds, f"{name}_ValveStem")
    obj_add_cyl((0.65, 0, 0.54), 0.04, 0.01, RD(), f"{name}_ValveWheel", seg=24, bevel=0)
    # Pressure gauge
    obj_add_cyl((0.52, 0, 1.0+0.12), 0.04, 0.015, WH(), f"{name}_GaugeFace", (0,math.pi/2,0), 24)
    obj_add_cyl((0.515, 0, 1.0+0.12), 0.032, 0.005, GL(), f"{name}_GaugeGlass", (0,math.pi/2,0), 24)
    # Level sight glass
    obj_add_cube((-0.505,0,0.8), (0.008, 0.025, 0.5), GL(), f"{name}_SightGlass", 0.002)
    obj_add_cube((-0.51,0,1.06), (0.012, 0.035, 0.02), ds, f"{name}_SightTop", 0.003)
    obj_add_cube((-0.51,0,0.54), (0.012, 0.035, 0.02), ds, f"{name}_SightBot", 0.003)
    # Support legs — channel steel
    for i in range(4):
        a = (i/4)*math.pi*2 + math.pi/4
        x, y = math.cos(a)*0.38, math.sin(a)*0.38
        obj_add_cube((x,y,0.07), (0.06,0.06,0.14), ds, f"{name}_Leg{i}", 0.005)
        obj_add_cube((x,y,0.002), (0.1,0.1,0.005), ds, f"{name}_BasePlate{i}", 0.003)
    # Ladder
    lx = 0.55
    for side_y in [-0.07, 0.07]:
        obj_add_cube((lx, side_y, 0.7), (0.015, 0.015, 1.1), ds, f"{name}_LadderRail", 0.002)
    for z_step in range(6):
        obj_add_cube((lx, 0, 0.25+z_step*0.22), (0.015, 0.14, 0.01), ds, f"{name}_Rung{z_step}", 0.003)
    # Nameplate
    obj_add_cube((0, -0.505, 1.1), (0.12, 0.002, 0.06), al, f"{name}_Nameplate", 0.001)

def gen_robot_arm(name="로봇 암"):
    ds, yw, al = DS(), YW(), AL()
    # Heavy base with anchor bolts
    obj_add_cyl((0,0,0.04), 0.28, 0.08, ds, f"{name}_Base", seg=48, bevel=0.005)
    for i in range(6):
        a = i/6*math.pi*2
        obj_add_cyl((math.cos(a)*0.24, math.sin(a)*0.24, 0.005), 0.01, 0.01, al, f"{name}_AnchorBolt{i}", seg=6, bevel=0)
    # Turntable with gear ring
    obj_add_cyl((0,0,0.1), 0.2, 0.03, yw, f"{name}_Turntable", seg=48, bevel=0.003)
    obj_add_torus((0,0,0.09), 0.21, 0.008, ds, f"{name}_GearRing")
    # J1 housing
    obj_add_cyl((0,0,0.17), 0.12, 0.08, yw, f"{name}_J1Housing", seg=32, bevel=0.005)
    # Lower arm (tapered)
    obj_add_cube((0,0,0.48), (0.1, 0.08, 0.54), yw, f"{name}_LowerArm", 0.01)
    obj_add_cube((0,0,0.48), (0.06, 0.09, 0.5), ds, f"{name}_LowerArmInner", 0.005)
    # J2 elbow — dual cylinder
    obj_add_cyl((0,0,0.76), 0.065, 0.12, ds, f"{name}_J2Elbow", (math.pi/2,0,0), 24, 0.003)
    obj_add_cyl((0,0.065,0.76), 0.035, 0.02, al, f"{name}_J2Cap", (math.pi/2,0,0), 16, 0)
    # Upper arm
    obj_add_cube((0.18, 0, 0.88), (0.4, 0.065, 0.065), yw, f"{name}_UpperArm", 0.008)
    # J3 wrist pitch
    obj_add_cyl((0.38, 0, 0.88), 0.04, 0.09, ds, f"{name}_J3Wrist", (math.pi/2,0,0), 20, 0.002)
    # J4 wrist roll
    obj_add_cyl((0.43, 0, 0.88), 0.03, 0.04, ds, f"{name}_J4Roll", (0,math.pi/2,0), 16, 0)
    # End effector — parallel gripper
    obj_add_cube((0.47, 0, 0.88), (0.05, 0.06, 0.05), ds, f"{name}_EffectorBody", 0.005)
    for y_off in [-0.025, 0.025]:
        obj_add_cube((0.52, y_off, 0.88), (0.06, 0.008, 0.035), al, f"{name}_Finger", 0.003)
        obj_add_cube((0.55, y_off, 0.87), (0.01, 0.006, 0.02), RB(), f"{name}_FingerTip", 0.001)
    # Cable harness
    cable_pts = [(0,0.05,0.2), (0.02,0.06,0.4), (0.05,0.06,0.6), (0.1,0.05,0.76), (0.25,0.04,0.88)]
    for i, (cx,cy,cz) in enumerate(cable_pts):
        obj_add_cyl((cx,cy,cz), 0.012, 0.06, DS(), f"{name}_Cable{i}", seg=8, bevel=0)
    # Controller box on base
    obj_add_cube((-0.15, 0.15, 0.12), (0.08, 0.06, 0.06), ds, f"{name}_Controller", 0.005)
    obj_add_sphere((-0.15, 0.12, 0.16), 0.006, GN(), f"{name}_StatusLED")
    # Safety zone marking
    obj_add_cyl((0, 0, 0.003), 0.6, 0.002, OG(), f"{name}_SafetyZone", seg=48, bevel=0)
    obj_add_cyl((0, 0, 0.003), 0.58, 0.003, YW(), f"{name}_SafetyInner", seg=48, bevel=0)

def gen_control_panel(name="제어 패널"):
    ds, wh = DS(), WH()
    # Cabinet body — sheet metal with bevel
    obj_add_cube((0, 0, 0.7), (0.55, 0.22, 1.2), mat("CabinetRAL", (200,200,205), 0.25, 0.45), f"{name}_Body", 0.01)
    # Door with piano hinge line
    obj_add_cube((0, -0.115, 0.7), (0.5, 0.003, 1.1), ds, f"{name}_DoorLine", 0.001)
    obj_add_cube((-0.25, -0.115, 0.7), (0.003, 0.003, 1.08), ds, f"{name}_Hinge", 0.001)
    # Handle — D-type
    obj_add_cube((0.2, -0.12, 0.7), (0.012, 0.025, 0.1), ds, f"{name}_Handle", 0.004)
    obj_add_cube((0.2, -0.13, 0.65), (0.012, 0.01, 0.01), ds, f"{name}_HandleMount", 0.002)
    obj_add_cube((0.2, -0.13, 0.75), (0.012, 0.01, 0.01), ds, f"{name}_HandleMount2", 0.002)
    # Lock
    obj_add_cyl((0.2, -0.12, 0.58), 0.01, 0.008, ds, f"{name}_Lock", (math.pi/2,0,0), 12, 0)
    # Main HMI screen
    obj_add_cube((0, -0.115, 0.95), (0.32, 0.006, 0.22), SC(), f"{name}_Screen", 0.003)
    obj_add_cube((0, -0.113, 0.95), (0.34, 0.003, 0.24), ds, f"{name}_ScreenBezel", 0.005)
    # Indicator lights row
    colors = [GN(), OG(), RD()]
    labels = ["Run", "Warn", "Fault"]
    for i, (c, lbl) in enumerate(zip(colors, labels)):
        obj_add_cyl((-0.12+i*0.06, -0.115, 1.15), 0.012, 0.008, c, f"{name}_{lbl}Light", (math.pi/2,0,0), 12, 0)
        obj_add_cyl((-0.12+i*0.06, -0.118, 1.15), 0.014, 0.003, ds, f"{name}_{lbl}Ring", (math.pi/2,0,0), 12, 0)
    # Pushbuttons
    btn_colors = [GN(), RD(), BL(), WH()]
    for i, bc in enumerate(btn_colors):
        x = -0.12 + i * 0.07
        obj_add_cyl((x, -0.115, 0.78), 0.018, 0.01, bc, f"{name}_Btn{i}", (math.pi/2,0,0), 16, 0)
        obj_add_cyl((x, -0.118, 0.78), 0.022, 0.003, ds, f"{name}_BtnGuard{i}", (math.pi/2,0,0), 16, 0)
    # E-stop (mushroom head)
    obj_add_cyl((0.18, -0.115, 0.78), 0.025, 0.015, RD(), f"{name}_EStop", (math.pi/2,0,0), 16, 0)
    obj_add_cyl((0.18, -0.12, 0.78), 0.018, 0.008, YW(), f"{name}_EStopBase", (math.pi/2,0,0), 16, 0)
    # Ventilation louvers
    for z in range(8):
        obj_add_cube((0, -0.115, 0.18+z*0.035), (0.4, 0.004, 0.008), ds, f"{name}_Louver{z}", 0.001)
    # Cable glands (bottom)
    for i in range(5):
        obj_add_cyl((-0.15+i*0.075, 0, 0.02), 0.015, 0.03, ds, f"{name}_Gland{i}", seg=12)
    # Grounding symbol
    obj_add_sphere((0.22, -0.115, 0.15), 0.008, YW(), f"{name}_GndSymbol")
    # Base with mounting feet
    obj_add_cube((0, 0, 0.05), (0.58, 0.25, 0.1), ds, f"{name}_Base", 0.008)
    # Warning label
    obj_add_cube((0, -0.115, 1.22), (0.1, 0.002, 0.05), OG(), f"{name}_WarnLabel", 0.001)

def gen_pipe_rack(name="배관 랙"):
    ds, al = DS(), AL()
    # H-beam columns
    for x in [-1.0, 1.0]:
        for y in [-0.18, 0.18]:
            obj_add_cube((x, y, 0.65), (0.06, 0.06, 1.3), ds, f"{name}_Col", 0.005)
            obj_add_cube((x, y, 0.002), (0.1, 0.1, 0.005), ds, f"{name}_ColFoot", 0.003)
    # Horizontal beams
    for z in [0.3, 0.6, 0.9]:
        for x in [-1.0, 1.0]:
            obj_add_cube((x, 0, z), (0.05, 0.36, 0.03), ds, f"{name}_HBeam", 0.004)
    # Diagonal braces
    obj_add_cube((0, -0.18, 0.5), (1.8, 0.02, 0.02), ds, f"{name}_DiagBrace", 0.003)
    bpy.context.active_object.rotation_euler = (0, 0.15, 0)
    # Pipes with realistic details
    pipe_specs = [
        (0.35, 0.065, RD(), "Steam", 10),
        (0.6, 0.05, BL(), "CoolingWater", 8),
        (0.85, 0.04, YW(), "NaturalGas", 6),
        (0.5, 0.03, S(), "CompressedAir", 4),
        (0.75, 0.025, mat("Gray", (130,135,140), 0.6, 0.4), "Nitrogen", 3),
    ]
    for z, r, material, label, flange_bolts in pipe_specs:
        obj_add_cyl((0, 0, z), r, 2.2, material, f"{name}_{label}", (0,math.pi/2,0), 24, 0)
        # Flanges
        for x in [-0.95, 0.95]:
            obj_add_cyl((x, 0, z), r+0.02, 0.025, ds, f"{name}_{label}Flange", (0,math.pi/2,0), 24, 0.003)
        # Pipe supports (U-bolts)
        for x in [-0.5, 0, 0.5]:
            obj_add_cube((x, 0, z-r-0.015), (0.03, 0.04, 0.008), al, f"{name}_{label}Sup", 0.002)
    # Valve on steam line
    obj_add_cyl((0.4, 0, 0.35), 0.08, 0.05, DS(), f"{name}_GateValve", (0,math.pi/2,0), 16)
    obj_add_cyl((0.4, 0, 0.43), 0.006, 0.12, DS(), f"{name}_ValveStem")
    obj_add_cyl((0.4, 0, 0.49), 0.035, 0.008, RD(), f"{name}_HandWheel", seg=24, bevel=0)
    # Tag labels
    for i, (z, label) in enumerate([(0.35, "STM"), (0.6, "CW"), (0.85, "NG")]):
        obj_add_cube((0.7, -0.07, z+0.02), (0.04, 0.001, 0.015), WH(), f"{name}_Tag{i}", 0.001)

def gen_safety_cone(name="안전 콘"):
    obj_add_cone((0, 0, 0.25), 0.14, 0.012, 0.5, OG(), f"{name}_Body", 24)
    for z in [0.1, 0.2, 0.3]:
        r = 0.14 * (1 - z/0.5) * 0.95
        obj_add_cyl((0, 0, z), r+0.002, 0.02, WH(), f"{name}_Band{z}", seg=24, bevel=0)
    obj_add_cube((0, 0, 0.008), (0.24, 0.24, 0.016), RB(), f"{name}_Base", 0.005)
    # Weight holes
    for x in [-0.08, 0.08]:
        for y in [-0.08, 0.08]:
            obj_add_cyl((x, y, 0.01), 0.015, 0.02, DS(), f"{name}_Hole", seg=8, bevel=0)

def gen_workbench(name="작업대"):
    s, ds, wd, al, wh = S(), DS(), WD(), AL(), WH()
    obj_add_cube((0, 0, 0.88), (1.25, 0.62, 0.05), wd, f"{name}_Top", 0.008)
    for y in [-0.31, 0.31]:
        obj_add_cube((0, y, 0.88), (1.27, 0.012, 0.06), al, f"{name}_EdgeBand", 0.003)
    for x, y in [(-0.58,-0.27),(-0.58,0.27),(0.58,-0.27),(0.58,0.27)]:
        obj_add_cyl((x, y, 0.43), 0.02, 0.86, s, f"{name}_Leg", seg=12, bevel=0)
        obj_add_cube((x, y, 0.002), (0.05, 0.05, 0.005), ds, f"{name}_Foot", 0.003)
    obj_add_cube((0, 0, 0.25), (1.05, 0.52, 0.018), s, f"{name}_Shelf", 0.005)
    obj_add_cube((0, 0.3, 1.25), (1.15, 0.015, 0.65), wh, f"{name}_BackPanel", 0.006)
    # Pegboard pattern (simplified)
    for ix in range(-4, 5):
        for iz in range(-2, 3):
            obj_add_cyl((ix*0.1, 0.305, 1.15+iz*0.1), 0.006, 0.005, ds, f"{name}_Peg", (math.pi/2,0,0), 6, 0)
    # Drawer
    obj_add_cube((-0.3, -0.31, 0.68), (0.35, 0.01, 0.15), ds, f"{name}_DrawerFront", 0.005)
    obj_add_cube((-0.3, -0.31, 0.68), (0.1, 0.012, 0.005), al, f"{name}_DrawerHandle", 0.003)
    # Power strip
    obj_add_cube((0.45, 0.29, 0.98), (0.18, 0.03, 0.035), wh, f"{name}_PowerStrip", 0.004)
    # Lamp arm
    obj_add_cyl((0.5, 0.25, 1.4), 0.008, 0.4, ds, f"{name}_LampArm", seg=8, bevel=0)
    obj_add_cone((0.5, 0.1, 1.4), 0.06, 0.02, 0.05, al, f"{name}_LampShade")

def gen_electric_cabinet(name="전기 캐비닛"):
    ds = DS()
    cab = mat("CabinetRAL7035", (185,190,195), 0.3, 0.42)
    obj_add_cube((0, 0, 0.9), (0.65, 0.32, 1.6), cab, f"{name}_Body", 0.012)
    obj_add_cube((0, -0.165, 0.9), (0.6, 0.003, 1.5), ds, f"{name}_DoorLine", 0.001)
    obj_add_cube((0.22, -0.17, 0.9), (0.015, 0.025, 0.12), ds, f"{name}_Handle", 0.005)
    obj_add_cyl((0.22, -0.17, 0.75), 0.01, 0.008, ds, f"{name}_Lock", (math.pi/2,0,0), 12, 0)
    obj_add_cube((0, -0.165, 1.5), (0.12, 0.003, 0.08), OG(), f"{name}_Warning", 0.002)
    for i in range(10):
        obj_add_cube((-0.22+i*0.05, -0.165, 0.22), (0.032, 0.004, 0.01), ds, f"{name}_Vent{i}", 0.001)
    for i in range(5):
        obj_add_cyl((-0.2+i*0.1, 0, 0.02), 0.018, 0.04, ds, f"{name}_Gland{i}", seg=12)
    obj_add_cube((0, 0, 0.05), (0.68, 0.35, 0.1), ds, f"{name}_Base", 0.008)
    obj_add_sphere((0.27, -0.165, 0.18), 0.01, YW(), f"{name}_Ground")
    # DIN rail visible through vent
    obj_add_cube((0, -0.12, 0.35), (0.5, 0.015, 0.02), al, f"{name}_DINRail", 0.002)

def gen_pallet_stack(name="적재 팔레트"):
    wd, ds, cb = WD(), DS(), CB()
    for i in range(2):
        z_base = i * 0.15
        for x in [-0.22, 0, 0.22]:
            obj_add_cube((x, 0, z_base+0.065), (0.14, 0.4, 0.015), wd, f"{name}_TopBoard{i}", 0.003)
            obj_add_cube((x, 0, z_base+0.005), (0.14, 0.4, 0.01), wd, f"{name}_BotBoard{i}", 0.002)
        for x in [-0.2, 0, 0.2]:
            for y in [-0.15, 0, 0.15]:
                obj_add_cube((x, y, z_base+0.035), (0.04, 0.04, 0.055), wd, f"{name}_Block{i}", 0.003)
    # Boxes
    obj_add_cube((0, 0, 0.5), (0.38, 0.32, 0.28), cb, f"{name}_Box1", 0.006)
    obj_add_cube((0, 0, 0.42), (0.39, 0.33, 0.005), mat("Tape", (160,140,90), 0.0, 0.5), f"{name}_Tape1", 0.001)
    obj_add_cube((0, 0.05, 0.78), (0.3, 0.25, 0.22), cb, f"{name}_Box2", 0.005)
    # Shrink wrap
    obj_add_cube((0, 0, 0.45), (0.42, 0.36, 0.005), mat("Wrap", (220,225,235), 0.0, 0.15), f"{name}_Wrap", 0.002)
    # Shipping label
    obj_add_cube((0, -0.165, 0.55), (0.08, 0.001, 0.05), WH(), f"{name}_Label", 0.001)

def gen_machine(name="산업 기계"):
    ds, s, yw, wh = DS(), S(), YW(), WH()
    obj_add_cube((0, 0, 0.12), (1.0, 0.75, 0.24), ds, f"{name}_Base", 0.01)
    obj_add_cube((0, 0, 0.6), (0.9, 0.65, 0.72), s, f"{name}_Body", 0.012)
    obj_add_cube((0, 0, 1.0), (0.8, 0.55, 0.08), ds, f"{name}_TopCover", 0.008)
    obj_add_cube((0, -0.34, 0.6), (0.92, 0.015, 0.74), yw, f"{name}_SafetyGuard", 0.006)
    # Window in guard
    obj_add_cube((0.1, -0.345, 0.7), (0.3, 0.003, 0.25), GL(), f"{name}_Window", 0.003)
    # HMI panel
    obj_add_cube((-0.38, -0.34, 0.75), (0.16, 0.03, 0.12), wh, f"{name}_HMI", 0.006)
    obj_add_cube((-0.38, -0.355, 0.77), (0.12, 0.005, 0.08), SC(), f"{name}_HMIScreen", 0.002)
    # E-stop
    obj_add_cyl((-0.2, -0.35, 0.65), 0.022, 0.015, RD(), f"{name}_EStop", (math.pi/2,0,0), 16, 0)
    # Status tower light
    light_stack = [(0.88, GN()), (0.92, OG()), (0.96, RD())]
    for z, c in light_stack:
        obj_add_cyl((0.42, -0.25, z), 0.02, 0.035, c, f"{name}_TowerLight", seg=16, bevel=0)
    obj_add_cyl((0.42, -0.25, 0.98+0.02), 0.015, 0.01, ds, f"{name}_TowerCap", seg=12, bevel=0)
    # Motor/spindle
    obj_add_cyl((0.35, 0, 0.28), 0.12, 0.22, ds, f"{name}_Motor", seg=24)
    obj_add_cyl((0.35, 0, 0.4), 0.02, 0.06, AL(), f"{name}_Shaft", seg=12, bevel=0)
    # Warning stripes
    for x in [-0.4, 0, 0.4]:
        obj_add_cube((x, -0.38, 0.02), (0.08, 0.005, 0.2), OG(), f"{name}_WarnStripe", 0.001)
    # Chip conveyor
    obj_add_cube((0.5, 0, 0.15), (0.05, 0.3, 0.06), ds, f"{name}_ChipConv", 0.004)

# ── 일반 오브젝트 생성기 ──

def gen_shoe(name="신발"):
    accent = get_accent_or(WH)
    rubber = RB()
    obj_add_cube((0, 0, 0.025), (0.32, 0.12, 0.05), rubber, f"{name}_Sole", 0.008)       # sole
    obj_add_cube((-0.02, 0, 0.1), (0.26, 0.11, 0.09), accent, f"{name}_Upper", 0.012)   # upper
    obj_add_cube((0.12, 0, 0.085), (0.1, 0.11, 0.09), accent, f"{name}_Toe", 0.015)     # toe cap
    obj_add_cube((-0.13, 0, 0.1), (0.09, 0.11, 0.12), accent, f"{name}_Heel", 0.01)    # heel
    obj_add_cube((0, 0, 0.055), (0.32, 0.12, 0.015), WH(), f"{name}_Midsole", 0.004)   # midsole stripe

def gen_chair(name="의자"):
    accent = get_accent_or(WD)
    obj_add_cube((0, 0, 0.45), (0.44, 0.44, 0.04), accent, f"{name}_Seat", 0.01)
    for x, y in [(-0.19,-0.19),(-0.19,0.19),(0.19,-0.19),(0.19,0.19)]:
        obj_add_cube((x, y, 0.225), (0.04, 0.04, 0.45), accent, f"{name}_Leg", 0.005)
    obj_add_cube((0, -0.2, 0.72), (0.44, 0.04, 0.52), accent, f"{name}_Back", 0.01)

def gen_desk(name="책상"):
    accent = get_accent_or(WD)
    obj_add_cube((0, 0, 0.74), (1.2, 0.6, 0.04), accent, f"{name}_Top", 0.008)
    for x, y in [(-0.56,-0.26),(-0.56,0.26),(0.56,-0.26),(0.56,0.26)]:
        obj_add_cube((x, y, 0.36), (0.04, 0.04, 0.72), accent, f"{name}_Leg", 0.005)

def gen_bottle(name="병"):
    accent = get_accent_or(lambda: mat("Cyan",(40,190,200),0.05,0.3))
    obj_add_cyl((0, 0, 0.12), 0.055, 0.24, accent, f"{name}_Body", seg=24, bevel=0.006)
    obj_add_cyl((0, 0, 0.265), 0.032, 0.06, accent, f"{name}_Neck", seg=16, bevel=0.003)
    obj_add_cyl((0, 0, 0.298), 0.035, 0.022, DS(), f"{name}_Cap", seg=16, bevel=0)

def gen_tree(name="나무"):
    accent = get_accent_or(GN)
    obj_add_cyl((0, 0, 0.4), 0.065, 0.8, WD(), f"{name}_Trunk", seg=12)
    obj_add_cone((0, 0, 1.0), 0.38, 0.02, 0.55, accent, f"{name}_Crown1", seg=16)
    obj_add_cone((0, 0, 1.35), 0.28, 0.02, 0.45, accent, f"{name}_Crown2", seg=16)
    obj_add_cone((0, 0, 1.65), 0.18, 0.02, 0.35, accent, f"{name}_Crown3", seg=16)

def gen_car(name="자동차"):
    accent = get_accent_or(RD)
    obj_add_cube((0, 0, 0.3), (1.8, 0.82, 0.32), accent, f"{name}_Body", 0.02)
    obj_add_cube((0, 0, 0.66), (1.1, 0.78, 0.35), accent, f"{name}_Cabin", 0.025)
    for x, y in [(-0.62,-0.35),(-0.62,0.35),(0.62,-0.35),(0.62,0.35)]:
        obj_add_cyl((x, y, 0.2), 0.22, 0.16, RB(), f"{name}_Wheel", (math.pi/2,0,0), 24, 0)
        obj_add_cyl((x, y, 0.2), 0.14, 0.165, AL(), f"{name}_Rim", (math.pi/2,0,0), 16, 0)
    obj_add_cube((0, 0, 0.66), (1.0, 0.72, 0.28), GL(), f"{name}_Glass", 0.01)

def gen_person(name="사람"):
    accent = get_accent_or(lambda: mat("Skin",(200,160,120),0,0.8))
    shirt = get_accent_or(BL)
    obj_add_cyl((0, 0, 0.12), 0.13, 0.24, mat("Pants",(40,40,100),0,0.8), f"{name}_Legs", seg=8)
    obj_add_cube((0, 0, 0.52), (0.3, 0.2, 0.38), shirt, f"{name}_Torso", 0.01)
    obj_add_cube((-0.24, 0, 0.46), (0.08, 0.12, 0.3), shirt, f"{name}_LAarm", 0.008)
    obj_add_cube((0.24, 0, 0.46), (0.08, 0.12, 0.3), shirt, f"{name}_RAarm", 0.008)
    obj_add_cyl((0, 0, 0.88), 0.115, 0.22, accent, f"{name}_Head", seg=16)

def gen_lamp(name="조명"):
    accent = get_accent_or(S)
    obj_add_cyl((0, 0, 1.25), 0.04, 2.5, accent, f"{name}_Pole", seg=12)
    obj_add_cube((0.22, 0, 2.53), (0.62, 0.08, 0.06), accent, f"{name}_Arm", 0.006)
    obj_add_cube((0.52, 0, 2.49), (0.22, 0.14, 0.1), DS(), f"{name}_Head", 0.01)
    obj_add_cyl((0.52, 0, 2.49), 0.06, 0.02, YW(), f"{name}_Bulb", seg=16, bevel=0)
    obj_add_cyl((0, 0, 0.005), 0.12, 0.01, DS(), f"{name}_Base", seg=16, bevel=0)

def gen_monitor(name="모니터"):
    obj_add_cube((0, 0, 0.48), (0.58, 0.04, 0.38), DS(), f"{name}_Body", 0.012)
    obj_add_cube((0, 0, 0.48), (0.52, 0.005, 0.32), SC(), f"{name}_Screen", 0.002)
    obj_add_cyl((0, 0.04, 0.27), 0.022, 0.24, DS(), f"{name}_Stand", seg=10)
    obj_add_cube((0, 0.1, 0.16), (0.2, 0.14, 0.02), DS(), f"{name}_Base", 0.008)

def gen_box_generic(name="박스"):
    accent = get_accent_or(lambda: mat("Box",(185,160,115),0,0.88))
    s = 0.5
    obj_add_cube((0, 0, s/2), (s, s, s), accent, f"{name}_Box", 0.008)

def gen_generic(name="오브젝트"):
    """매칭 없을 때 accent 색상의 단순 박스"""
    accent = get_accent_or(lambda: mat("Obj",(150,150,160),0.1,0.65))
    obj_add_cube((0, 0, 0.25), (0.5, 0.5, 0.5), accent, f"{name}_Body", 0.015)

# ── Prompt mapping ──
GENS = {}
for kw, fn, lbl in [
    # 산업용
    ('conveyor',gen_conveyor,'컨베이어 벨트'),('belt',gen_conveyor,'컨베이어 벨트'),('컨베이어',gen_conveyor,'컨베이어 벨트'),
    ('tank',gen_tank,'산업용 탱크'),('vessel',gen_tank,'산업용 탱크'),('탱크',gen_tank,'산업용 탱크'),
    ('robot',gen_robot_arm,'로봇 암'),('arm',gen_robot_arm,'로봇 암'),('로봇',gen_robot_arm,'로봇 암'),
    ('panel',gen_control_panel,'제어 패널'),('hmi',gen_control_panel,'제어 패널'),('패널',gen_control_panel,'제어 패널'),
    ('pipe',gen_pipe_rack,'배관 랙'),('rack',gen_pipe_rack,'배관 랙'),('배관',gen_pipe_rack,'배관 랙'),
    ('cone',gen_safety_cone,'안전 콘'),('safety',gen_safety_cone,'안전 콘'),('콘',gen_safety_cone,'안전 콘'),('안전',gen_safety_cone,'안전 콘'),
    ('bench',gen_workbench,'작업대'),('workstation',gen_workbench,'작업대'),('작업대',gen_workbench,'작업대'),
    ('cabinet',gen_electric_cabinet,'전기 캐비닛'),('electric',gen_electric_cabinet,'전기 캐비닛'),('캐비닛',gen_electric_cabinet,'전기 캐비닛'),
    ('pallet',gen_pallet_stack,'적재 팔레트'),('stack',gen_pallet_stack,'적재 팔레트'),('팔레트',gen_pallet_stack,'적재 팔레트'),
    ('machine',gen_machine,'산업 기계'),('equipment',gen_machine,'산업 기계'),('기계',gen_machine,'산업 기계'),
    # 일반 오브젝트
    ('shoe',gen_shoe,'신발'),('신발',gen_shoe,'신발'),('운동화',gen_shoe,'신발'),('구두',gen_shoe,'신발'),('슬리퍼',gen_shoe,'신발'),('boots',gen_shoe,'신발'),('부츠',gen_shoe,'신발'),
    ('chair',gen_chair,'의자'),('의자',gen_chair,'의자'),
    ('desk',gen_desk,'책상'),('책상',gen_desk,'책상'),('table',gen_desk,'테이블'),('테이블',gen_desk,'테이블'),
    ('bottle',gen_bottle,'병'),('병',gen_bottle,'병'),('물병',gen_bottle,'물병'),
    ('tree',gen_tree,'나무'),('나무',gen_tree,'나무'),('식물',gen_tree,'식물'),
    ('car',gen_car,'자동차'),('자동차',gen_car,'자동차'),('차',gen_car,'자동차'),('vehicle',gen_car,'자동차'),
    ('person',gen_person,'사람'),('사람',gen_person,'사람'),('human',gen_person,'사람'),('캐릭터',gen_person,'캐릭터'),
    ('lamp',gen_lamp,'조명'),('조명',gen_lamp,'조명'),('가로등',gen_lamp,'가로등'),('light',gen_lamp,'조명'),
    ('monitor',gen_monitor,'모니터'),('모니터',gen_monitor,'모니터'),('screen',gen_monitor,'모니터'),
    ('box',gen_box_generic,'박스'),('박스',gen_box_generic,'박스'),('상자',gen_box_generic,'상자'),('cube',gen_box_generic,'박스'),
]:
    GENS[kw] = (fn, lbl)

# ── Color parser ──
COLOR_MAP = {
    '빨간': (210,35,35), '빨간색': (210,35,35), 'red': (210,35,35), '레드': (210,35,35),
    '파란': (35,75,190), '파란색': (35,75,190), 'blue': (35,75,190), '블루': (35,75,190),
    '노란': (230,190,30), '노란색': (230,190,30), 'yellow': (230,190,30), '옐로': (230,190,30),
    '초록': (30,180,60), '초록색': (30,180,60), 'green': (30,180,60), '그린': (30,180,60),
    '주황': (255,140,0), '주황색': (255,140,0), 'orange': (255,140,0), '오렌지': (255,140,0),
    '흰': (235,237,240), '흰색': (235,237,240), 'white': (235,237,240), '화이트': (235,237,240),
    '검정': (30,30,35), '검은': (30,30,35), '검은색': (30,30,35), 'black': (30,30,35), '블랙': (30,30,35),
    '회색': (130,135,140), 'gray': (130,135,140), '그레이': (130,135,140),
    '분홍': (230,100,150), '분홍색': (230,100,150), 'pink': (230,100,150), '핑크': (230,100,150),
    '보라': (130,60,180), '보라색': (130,60,180), 'purple': (130,60,180), '퍼플': (130,60,180),
    '갈색': (140,90,50), 'brown': (140,90,50), '브라운': (140,90,50),
    '하늘': (40,190,200), '하늘색': (40,190,200), 'cyan': (40,190,200), '시안': (40,190,200),
}

ACCENT_MAT = [None]  # mutable container for accent material

def parse_color(prompt):
    lower = prompt.lower()
    for kw, color in COLOR_MAP.items():
        if kw in lower:
            ACCENT_MAT[0] = mat("AccentColor", color, 0.15, 0.5)
            return color
    ACCENT_MAT[0] = None
    return None

def get_accent_or(default_fn):
    """Returns accent material if color specified in prompt, else default"""
    return ACCENT_MAT[0] if ACCENT_MAT[0] else default_fn()

def find_gen(prompt):
    lower = prompt.lower()
    for kw, (fn, lbl) in GENS.items():
        if kw in lower:
            return fn, lbl
    # 매칭 없음 → 프롬프트 텍스트로 이름 지정한 단순 오브젝트
    label = prompt.strip()[:20] or '오브젝트'
    return gen_generic, label

def main():
    argv = sys.argv
    sep = argv.index('--') if '--' in argv else len(argv)
    args = argv[sep+1:]
    prompt, output = "machine", "output.glb"
    i = 0
    while i < len(args):
        if args[i] == '--prompt' and i+1 < len(args): prompt = args[i+1]; i += 2
        elif args[i] == '--prompt-file' and i+1 < len(args):
            with open(args[i+1], 'r', encoding='utf-8') as f: prompt = f.read().strip()
            i += 2
        elif args[i] == '--output' and i+1 < len(args): output = args[i+1]; i += 2
        else: i += 1

    clear_scene()
    parse_color(prompt)  # Extract color from prompt
    fn, label = find_gen(prompt)
    fn(label)

    # Apply accent color to main body parts if color was specified
    if ACCENT_MAT[0]:
        accent = ACCENT_MAT[0]
        for obj in bpy.data.objects:
            name_lower = obj.name.lower()
            # Apply to main body parts (Rails, Body, Guard, Arm, etc.)
            if any(kw in name_lower for kw in ['rail', 'body', 'guard', 'arm', 'housing', 'turntable', 'upperarm', 'lowerarm']):
                if obj.data and hasattr(obj.data, 'materials'):
                    if len(obj.data.materials) > 0:
                        obj.data.materials[0] = accent
                    else:
                        obj.data.materials.append(accent)

    # Apply all modifiers before export
    bpy.ops.object.select_all(action='SELECT')
    for obj in bpy.context.selected_objects:
        bpy.context.view_layer.objects.active = obj
        for mod in list(obj.modifiers):
            try:
                bpy.ops.object.modifier_apply(modifier=mod.name)
            except:
                pass

    bpy.ops.object.select_all(action='SELECT')
    os.makedirs(os.path.dirname(os.path.abspath(output)), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=output, export_format='GLB', use_selection=True, export_apply=True)
    print(f"DTMS_RESULT:{json.dumps({'name': label, 'prompt': prompt, 'file': os.path.basename(output), 'generator': fn.__name__})}")

if __name__ == '__main__':
    main()
