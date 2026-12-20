extends Node

const PERFECT_PARRY_WINDOW_SEC: float = 0.18
const COMBO_CHAIN_WINDOW_SEC: float = 1.15
const INPUT_BUFFER_WINDOW_SEC: float = 0.32
const MAX_ENERGY: float = 100.0
const OVERDRIVE_COST: float = 100.0
const SPECIAL_1_COST: float = 35.0
const SPECIAL_2_COST: float = 50.0
const SPECIAL_3_COST: float = 65.0

const MAX_GUARD_METER: float = 100.0
const GUARD_REGEN_PER_SEC: float = 30.0
const GUARD_REGEN_DELAY_SEC: float = 0.68
const GUARD_BREAK_STUN_SEC: float = 1.35
const GUARD_RECOIL_DURATION_SEC: float = 0.22
const PARRY_ANIM_DURATION_SEC: float = 0.38
const MICRO_WEAVE_DURATION: float = 0.22
const MICRO_WEAVE_IFRAME_END: float = 0.18
const MICRO_WEAVE_COOLDOWN: float = 0.24
const COUNTER_CHAIN_WINDOW_SEC: float = 1.45

const WALL_BOUNCE_MIN_SPEED: float = 10.5
const WALL_BOUNCE_RESTITUTION: float = 0.68
const WALL_BOUNCE_MAX_PER_LAUNCH: int = 2
const LAUNCHER_PLAYER_VY: float = 11.2
const AIR_JUGGLE_HANG_VY: float = 3.2
const GROUND_SLAM_DIVE_VY: float = -26.0

const PLAYER_AWAKENING_DURATION_SEC: float = 12.0
const PLAYER_AWAKENING_SPEED_MUL: float = 1.18
const PLAYER_AWAKENING_ATK_SPEED_MUL: float = 1.15
const PLAYER_AWAKENING_DMG_MUL: float = 1.32
const RIVAL_AWAKENING_HP_FRAC: float = 0.62
const RIVAL_AWAKENING_SPEED_MUL: float = 1.20

enum CombatStyle { HAND_TO_HAND, WEAPON }
enum HitstopTier { LIGHT, FLURRY, HEAVY, FINISHER, PARRY, GUARD_BREAK, WALL_BOUNCE }

var operatives: Dictionary = {
	"raikiri": {
		"id": "raikiri", "name": "RAIKIRI-01", "role": "Electro Shogun · Iaido", "stance": "iaido",
		"actor_glb": "res://assets/models/actors/char_raikiri.glb",
		"weapon_glb": "res://assets/models/weapons/mistsplitter.glb",
		"weapon_label": "Raikiri Electro Katana",
		"accent": Color(0.76, 0.33, 1.0),
		"height": 1.92, "speed_mul": 1.06, "damage_mul": 1.04,
		"passive_id": "electro_resonance", "passive_name": "ELECTRO RESONANCE",
		"passive_desc": "+30% Energy Gain & Chain Lightning Arcs on Finishers/Counters",
	},
	"shibu": {
		"id": "shibu", "name": "SHIBU-X", "role": "Shadow Shinobi · Kusanagi", "stance": "phantom",
		"actor_glb": "res://assets/models/actors/char_shibu.glb",
		"weapon_glb": "res://assets/models/weapons/katana_sasuke.glb",
		"weapon_label": "Kusanagi Chokuto",
		"accent": Color(1.0, 0.19, 0.41),
		"height": 1.84, "speed_mul": 1.12, "damage_mul": 1.08,
		"passive_id": "phantom_step", "passive_name": "PHANTOM STEP",
		"passive_desc": "-28% Dash/Slip Cooldown, +1 Air Dash & +25% Backstab Crit",
	},
	"vanguard": {
		"id": "vanguard", "name": "VANGUARD-7", "role": "Sakura Valkyrie · Odachi", "stance": "greatsword",
		"actor_glb": "res://assets/models/actors/char_vanguard.glb",
		"weapon_glb": "res://assets/models/weapons/greatsword.glb",
		"weapon_label": "Sakura Odachi Greatsword",
		"accent": Color(1.0, 0.29, 0.72),
		"height": 1.92, "speed_mul": 0.98, "damage_mul": 1.18,
		"passive_id": "shatter_cleave", "passive_name": "SHATTER CLEAVE",
		"passive_desc": "+40% Guard/Daze Break & Hyper-Armor Poise on Heavy Swings",
	},
	"seraph": {
		"id": "seraph", "name": "FUMIRIYA", "role": "Dawn Valkyrie · Polearm", "stance": "valkyrie",
		"actor_glb": "res://assets/models/actors/char_fumiriya.glb",
		"weapon_glb": "res://assets/models/weapons/halberd.glb",
		"weapon_label": "Seraphic Dawn Halberd",
		"accent": Color(0.13, 0.90, 1.0),
		"height": 1.92, "speed_mul": 1.02, "damage_mul": 1.14,
		"passive_id": "aerial_dominion", "passive_name": "AERIAL DOMINION",
		"passive_desc": "+18% Melee Reach & +30% Launcher / Air Juggle / Slam DMG",
	},
	"automaton": {
		"id": "automaton", "name": "KENSEI-BOT", "role": "Solar Shogun · Breaker", "stance": "colossus",
		"actor_glb": "res://assets/models/actors/char_kensei_mech.glb",
		"weapon_glb": "res://assets/models/weapons/kanabo_mace.glb",
		"weapon_label": "Solar Reactor Kanabo",
		"accent": Color(1.0, 0.82, 0.29),
		"height": 2.08, "speed_mul": 0.95, "damage_mul": 1.24,
		"passive_id": "solar_juggernaut", "passive_name": "SOLAR JUGGERNAUT",
		"passive_desc": "150 Max HP, +35% Guard Regen & Thermal Blast on Finishers",
	},
}

var sword_combo: Array[Dictionary] = [
	{
		"id": "combo_1", "name": "IAI DRAW: FIRST CUT", "damage": 22.0, "reach": 4.1,
		"half_arc": PI * 0.56, "duration": 0.44, "active_start": 0.09, "active_end": 0.25, "cancel_start": 0.27,
		"hitstop": 0.032, "tier": HitstopTier.LIGHT, "lunge": 10.5, "knockback": 2.4,
		"guard_damage": 16.0, "energy_gain": 9.0, "color": Color(0.70, 0.42, 1.0),
		"pose": "sword_draw_cut", "slash_side": 1, "wall_send": false, "is_launcher": false, "is_slam": false,
		"multi_hits": 1, "daze": 12.0, "blade_swing": true,
	},
	{
		"id": "combo_2", "name": "KESA-GYAKU SCISSOR", "damage": 16.0, "reach": 4.2,
		"half_arc": PI * 0.60, "duration": 0.48, "active_start": 0.09, "active_end": 0.30, "cancel_start": 0.32,
		"hitstop": 0.034, "tier": HitstopTier.LIGHT, "lunge": 10.0, "knockback": 2.6,
		"guard_damage": 14.0, "energy_gain": 7.0, "color": Color(0.64, 0.36, 1.0),
		"pose": "sword_horiz_diag", "slash_side": -1, "wall_send": false, "is_launcher": false, "is_slam": false,
		"multi_hits": 2, "daze": 10.0, "blade_swing": true,
	},
	{
		"id": "combo_3", "name": "TWIN FANG CROSS", "damage": 20.0, "reach": 4.4,
		"half_arc": PI * 0.68, "duration": 0.50, "active_start": 0.10, "active_end": 0.32, "cancel_start": 0.34,
		"hitstop": 0.044, "tier": HitstopTier.HEAVY, "lunge": 10.8, "knockback": 3.0,
		"guard_damage": 20.0, "energy_gain": 9.0, "color": Color(0.76, 0.46, 1.0),
		"pose": "sword_cross_cleave", "slash_side": 1, "wall_send": false, "is_launcher": false, "is_slam": false,
		"multi_hits": 2, "daze": 13.0, "blade_swing": true,
	},
	{
		"id": "combo_4", "name": "FLASH LUNGE THRUST", "damage": 36.0, "reach": 4.8,
		"half_arc": PI * 0.42, "duration": 0.46, "active_start": 0.10, "active_end": 0.28, "cancel_start": 0.30,
		"hitstop": 0.048, "tier": HitstopTier.HEAVY, "lunge": 14.5, "knockback": 3.6,
		"guard_damage": 34.0, "energy_gain": 12.0, "color": Color(0.32, 0.90, 1.0),
		"pose": "sword_lunge_thrust", "slash_side": 0, "wall_send": false, "is_launcher": false, "is_slam": false,
		"multi_hits": 1, "daze": 22.0, "blade_swing": true,
	},
	{
		"id": "combo_5", "name": "GALE DRAW CROSS", "damage": 22.0, "reach": 4.6,
		"half_arc": PI * 0.65, "duration": 0.52, "active_start": 0.09, "active_end": 0.33, "cancel_start": 0.35,
		"hitstop": 0.046, "tier": HitstopTier.HEAVY, "lunge": 11.2, "knockback": 3.2,
		"guard_damage": 20.0, "energy_gain": 9.0, "color": Color(0.84, 0.44, 1.0),
		"pose": "sword_iaido_flurry", "slash_side": -1, "wall_send": false, "is_launcher": false, "is_slam": false,
		"multi_hits": 2, "daze": 14.0, "blade_swing": true,
	},
	{
		"id": "combo_6", "name": "SUNDER GUARD BREAKER", "damage": 70.0, "reach": 5.0,
		"half_arc": PI * 0.74, "duration": 0.64, "active_start": 0.17, "active_end": 0.40, "cancel_start": 0.48,
		"hitstop": 0.068, "tier": HitstopTier.FINISHER, "lunge": 13.0, "knockback": 18.5,
		"guard_damage": 100.0, "energy_gain": 22.0, "color": Color(1.0, 0.80, 0.26),
		"pose": "sword_guard_breaker", "slash_side": 0, "wall_send": true, "is_launcher": false, "is_slam": false,
		"multi_hits": 1, "daze": 44.0, "blade_swing": true,
	},
]

var hand_combo: Array[Dictionary] = [
	{
		"id": "combo_1", "name": "SNAP JAB · 1-2", "damage": 14.0, "reach": 2.35,
		"half_arc": PI * 0.48, "duration": 0.40, "active_start": 0.08, "active_end": 0.22, "cancel_start": 0.24,
		"hitstop": 0.030, "tier": HitstopTier.LIGHT, "lunge": 10.0, "knockback": 2.2,
		"guard_damage": 10.0, "energy_gain": 6.0, "color": Color(0.32, 0.90, 1.0),
		"pose": "cg_jab", "slash_side": 1, "wall_send": false, "is_launcher": false, "is_slam": false,
		"multi_hits": 2, "daze": 8.0, "blade_swing": false,
	},
	{
		"id": "combo_2", "name": "TORNADO LIVER HOOK", "damage": 28.0, "reach": 2.45,
		"half_arc": PI * 0.52, "duration": 0.44, "active_start": 0.09, "active_end": 0.26, "cancel_start": 0.28,
		"hitstop": 0.044, "tier": HitstopTier.HEAVY, "lunge": 10.6, "knockback": 2.6,
		"guard_damage": 20.0, "energy_gain": 10.0, "color": Color(0.76, 0.96, 0.28),
		"pose": "cg_hook", "slash_side": -1, "wall_send": false, "is_launcher": false, "is_slam": false,
		"multi_hits": 1, "daze": 16.0, "blade_swing": false,
	},
	{
		"id": "combo_3", "name": "MACH FIST FLURRY", "damage": 12.0, "reach": 2.5,
		"half_arc": PI * 0.50, "duration": 0.50, "active_start": 0.08, "active_end": 0.34, "cancel_start": 0.36,
		"hitstop": 0.026, "tier": HitstopTier.FLURRY, "lunge": 10.2, "knockback": 2.4,
		"guard_damage": 9.0, "energy_gain": 5.0, "color": Color(1.0, 0.90, 0.32),
		"pose": "cg_flurry", "slash_side": 1, "wall_send": false, "is_launcher": false, "is_slam": false,
		"multi_hits": 4, "daze": 7.0, "blade_swing": false,
	},
	{
		"id": "combo_4", "name": "RISING DRAGON KNEE", "damage": 36.0, "reach": 2.35,
		"half_arc": PI * 0.48, "duration": 0.46, "active_start": 0.10, "active_end": 0.28, "cancel_start": 0.30,
		"hitstop": 0.048, "tier": HitstopTier.HEAVY, "lunge": 11.5, "knockback": 3.4,
		"guard_damage": 28.0, "energy_gain": 13.0, "color": Color(1.0, 0.56, 0.24),
		"pose": "cg_knee", "slash_side": 0, "wall_send": false, "is_launcher": false, "is_slam": false,
		"multi_hits": 1, "daze": 22.0, "blade_swing": false,
	},
	{
		"id": "combo_5", "name": "HURRICANE HEEL KICK", "damage": 24.0, "reach": 2.7,
		"half_arc": PI * 0.78, "duration": 0.50, "active_start": 0.11, "active_end": 0.31, "cancel_start": 0.33,
		"hitstop": 0.048, "tier": HitstopTier.HEAVY, "lunge": 11.2, "knockback": 3.8,
		"guard_damage": 22.0, "energy_gain": 10.0, "color": Color(1.0, 0.28, 0.48),
		"pose": "cg_spinkick", "slash_side": -1, "wall_send": false, "is_launcher": false, "is_slam": false,
		"multi_hits": 2, "daze": 15.0, "blade_swing": false,
	},
	{
		"id": "combo_6", "name": "GODS PALM CANNON", "damage": 86.0, "reach": 2.75,
		"half_arc": PI * 0.54, "duration": 0.60, "active_start": 0.15, "active_end": 0.36, "cancel_start": 0.44,
		"hitstop": 0.068, "tier": HitstopTier.FINISHER, "lunge": 13.8, "knockback": 19.5,
		"guard_damage": 100.0, "energy_gain": 24.0, "color": Color(1.0, 0.88, 0.28),
		"pose": "cg_palm_cannon", "slash_side": 0, "wall_send": true, "is_launcher": false, "is_slam": false,
		"multi_hits": 1, "daze": 45.0, "blade_swing": false,
	},
]

var counter_combo: Array[Dictionary] = [
	{
		"id": "counter_1", "name": "COUNTER FLASH: RIP", "damage": 44.0, "reach": 4.2,
		"half_arc": PI * 0.60, "duration": 0.28, "active_start": 0.04, "active_end": 0.20,
		"hitstop": 0.058, "tier": HitstopTier.PARRY, "lunge": 22.0, "knockback": 8.0,
		"guard_damage": 55.0, "energy_gain": 16.0, "color": Color(1.0, 0.92, 0.28),
		"pose": "sword_dodge_rip", "wall_send": false, "is_launcher": false, "is_slam": false,
		"multi_hits": 1, "daze": 28.0, "blade_swing": true, "disarms": true,
	},
	{
		"id": "counter_2", "name": "TWIN FANG SEVER", "damage": 32.0, "reach": 4.4,
		"half_arc": PI * 0.72, "duration": 0.34, "active_start": 0.05, "active_end": 0.26,
		"hitstop": 0.052, "tier": HitstopTier.HEAVY, "lunge": 16.0, "knockback": 9.5,
		"guard_damage": 40.0, "energy_gain": 14.0, "color": Color(0.22, 0.97, 1.0),
		"pose": "sword_cross_cleave", "wall_send": false, "is_launcher": false, "is_slam": false,
		"multi_hits": 2, "daze": 22.0, "blade_swing": true,
	},
	{
		"id": "counter_3", "name": "HEAVEN PIERCE FINISHER", "damage": 78.0, "reach": 5.0,
		"half_arc": PI * 0.65, "duration": 0.44, "active_start": 0.08, "active_end": 0.30,
		"hitstop": 0.072, "tier": HitstopTier.FINISHER, "lunge": 20.0, "knockback": 24.5,
		"guard_damage": 100.0, "energy_gain": 24.0, "color": Color(1.0, 0.82, 0.2),
		"pose": "sword_guard_breaker", "wall_send": true, "is_launcher": false, "is_slam": false,
		"multi_hits": 1, "daze": 48.0, "blade_swing": true, "disarms": true,
	},
]

var air_combo: Array[Dictionary] = [
	{
		"id": "air_1", "name": "SKY FLASH CUT", "damage": 22.0, "reach": 2.9,
		"half_arc": PI * 0.68, "duration": 0.27, "active_start": 0.045, "active_end": 0.19,
		"hitstop": 0.036, "tier": HitstopTier.LIGHT, "lunge": 9.0, "knockback": 3.0,
		"guard_damage": 14.0, "energy_gain": 8.0, "color": Color(0.22, 0.97, 1.0),
		"pose": "sword_draw_cut", "wall_send": false, "is_launcher": false, "is_slam": false,
		"launch_up": 4.6, "multi_hits": 1, "daze": 12.0, "blade_swing": true,
	},
	{
		"id": "air_2", "name": "APEX CROSS SLASH", "damage": 20.0, "reach": 3.2,
		"half_arc": PI * 0.74, "duration": 0.32, "active_start": 0.055, "active_end": 0.24,
		"hitstop": 0.044, "tier": HitstopTier.HEAVY, "lunge": 9.5, "knockback": 3.5,
		"guard_damage": 18.0, "energy_gain": 9.0, "color": Color(0.76, 0.33, 1.0),
		"pose": "sword_cross_cleave", "wall_send": false, "is_launcher": false, "is_slam": false,
		"launch_up": 4.4, "multi_hits": 2, "daze": 14.0, "blade_swing": true,
	},
	{
		"id": "air_3", "name": "METEOR HELM CLEAVE", "damage": 38.0, "reach": 3.3,
		"half_arc": PI * 0.75, "duration": 0.36, "active_start": 0.07, "active_end": 0.26,
		"hitstop": 0.062, "tier": HitstopTier.FINISHER, "lunge": 11.0, "knockback": 18.0,
		"guard_damage": 45.0, "energy_gain": 14.0, "color": Color(1.0, 0.48, 0.16),
		"pose": "sword_helm_dive", "wall_send": true, "is_launcher": false, "is_slam": false,
		"launch_up": 2.5, "multi_hits": 1, "daze": 26.0, "blade_swing": true,
	},
]

var specials: Dictionary = {
	"dash_strike": {
		"id": "dash_strike", "name": "SHUNSHIN FLASH DRAW", "damage": 46.0, "reach": 4.8,
		"half_arc": PI * 0.60, "duration": 0.38, "active_start": 0.06, "active_end": 0.24,
		"hitstop": 0.052, "tier": HitstopTier.HEAVY, "lunge": 22.0, "knockback": 13.0,
		"guard_damage": 42.0, "energy_gain": 14.0, "color": Color(0.22, 0.97, 1.0),
		"pose": "sword_draw_cut", "wall_send": true, "is_launcher": false, "is_slam": false,
		"multi_hits": 1, "daze": 24.0, "blade_swing": true,
	},
	"dodge_counter": {
		"id": "dodge_counter", "name": "SHUNSHIN DODGE COUNTER", "damage": 34.0, "reach": 4.8,
		"half_arc": PI * 0.62, "duration": 0.44, "active_start": 0.07, "active_end": 0.24, "cancel_start": 0.26,
		"hitstop": 0.048, "tier": HitstopTier.HEAVY, "lunge": 16.0, "knockback": 3.2,
		"guard_damage": 32.0, "energy_gain": 16.0, "color": Color(0.24, 0.96, 1.0),
		"pose": "sword_dodge_rip", "slash_side": -1, "wall_send": false, "is_launcher": false, "is_slam": false,
		"multi_hits": 2, "daze": 26.0, "blade_swing": true,
	},
	"launcher": {
		"id": "rising_slash", "name": "TENGU RISING LAUNCH", "damage": 42.0, "reach": 3.8,
		"half_arc": PI * 0.68, "duration": 0.40, "active_start": 0.07, "active_end": 0.26,
		"hitstop": 0.056, "tier": HitstopTier.HEAVY, "lunge": 13.0, "knockback": 4.2,
		"guard_damage": 32.0, "energy_gain": 14.0, "color": Color(0.22, 0.97, 0.70),
		"pose": "sword_rising_uppercut", "wall_send": false, "is_launcher": true, "is_slam": false,
		"launch_up": 12.2, "multi_hits": 1, "daze": 26.0, "blade_swing": true,
	},
	"combo_heavy_finisher": {
		"id": "combo_heavy_finisher", "name": "GALE REND FINISHER", "damage": 58.0, "reach": 4.6,
		"half_arc": PI * 0.74, "duration": 0.46, "active_start": 0.08, "active_end": 0.30, "cancel_start": 0.34,
		"hitstop": 0.062, "tier": HitstopTier.FINISHER, "lunge": 15.5, "knockback": 19.5,
		"guard_damage": 75.0, "energy_gain": 18.0, "color": Color(0.86, 0.44, 1.0),
		"pose": "sword_cross_cleave", "slash_side": 1, "wall_send": true, "is_launcher": false, "is_slam": false,
		"multi_hits": 2, "daze": 34.0, "blade_swing": true,
	},
	"ground_slam": {
		"id": "ground_slam", "name": "METEOR GROUND-SLAM", "damage": 78.0, "reach": 4.6,
		"half_arc": PI, "duration": 0.50, "active_start": 0.06, "active_end": 0.40,
		"hitstop": 0.072, "tier": HitstopTier.FINISHER, "lunge": 14.0, "knockback": 22.5,
		"guard_damage": 100.0, "energy_gain": 16.0, "color": Color(1.0, 0.48, 0.16),
		"pose": "cg_ground_slam", "wall_send": true, "is_launcher": false, "is_slam": true,
		"multi_hits": 1, "daze": 46.0, "blade_swing": false,
	},
	"heavy": {
		"id": "spin_slash", "name": "WALL-BREAKER CLEAVE", "damage": 64.0, "reach": 4.2,
		"half_arc": PI * 0.76, "duration": 0.48, "active_start": 0.105, "active_end": 0.33,
		"hitstop": 0.068, "tier": HitstopTier.FINISHER, "lunge": 14.0, "knockback": 22.5,
		"guard_damage": 90.0, "energy_gain": 16.0, "color": Color(1.0, 0.25, 0.70),
		"pose": "sword_guard_breaker", "wall_send": true, "is_launcher": false, "is_slam": false,
		"multi_hits": 1, "daze": 38.0, "blade_swing": true, "disarms": true,
	},
	"special_flurry": {
		"id": "special_flurry", "name": "GODSPEED 5-BEAT FLURRY", "damage": 18.0, "reach": 4.0,
		"half_arc": PI * 0.62, "duration": 0.48, "active_start": 0.05, "active_end": 0.40,
		"hitstop": 0.032, "tier": HitstopTier.FLURRY, "lunge": 14.5, "knockback": 5.5,
		"guard_damage": 18.0, "energy_gain": 0.0, "energy_cost": SPECIAL_1_COST,
		"color": Color(0.22, 0.97, 1.0), "pose": "sword_iaido_flurry",
		"wall_send": false, "is_launcher": false, "is_slam": false,
		"multi_hits": 5, "daze": 11.0, "blade_swing": true,
	},
	"special_shockwave": {
		"id": "special_shockwave", "name": "GUARD-SHATTER SHOCKWAVE", "damage": 66.0, "reach": 6.2,
		"half_arc": PI, "duration": 0.46, "active_start": 0.08, "active_end": 0.30,
		"hitstop": 0.072, "tier": HitstopTier.GUARD_BREAK, "lunge": 6.0, "knockback": 24.0,
		"guard_damage": 100.0, "energy_gain": 0.0, "energy_cost": SPECIAL_2_COST,
		"color": Color(1.0, 0.78, 0.20), "pose": "cg_shockwave",
		"wall_send": true, "is_launcher": false, "is_slam": false,
		"multi_hits": 1, "daze": 52.0, "blade_swing": false, "disarms": true,
	},
	"special_pierce": {
		"id": "special_pierce", "name": "SHUNSHIN PIERCE-THROUGH", "damage": 74.0, "reach": 6.8,
		"half_arc": PI * 0.65, "duration": 0.44, "active_start": 0.04, "active_end": 0.26,
		"hitstop": 0.068, "tier": HitstopTier.FINISHER, "lunge": 24.0, "knockback": 19.0,
		"guard_damage": 85.0, "energy_gain": 0.0, "energy_cost": SPECIAL_3_COST,
		"color": Color(0.82, 0.38, 1.0), "pose": "sword_lunge_thrust",
		"wall_send": true, "is_launcher": false, "is_slam": false,
		"multi_hits": 1, "daze": 42.0, "blade_swing": true, "is_pierce": true,
	},
	"overdrive": {
		"id": "overdrive", "name": "COMBAT GOD: SEVERING TEMPEST", "damage": 42.0, "reach": 8.4,
		"half_arc": PI, "duration": 0.68, "active_start": 0.08, "active_end": 0.54,
		"hitstop": 0.076, "tier": HitstopTier.FINISHER, "lunge": 16.0, "knockback": 25.0,
		"guard_damage": 100.0, "energy_gain": 0.0, "energy_cost": OVERDRIVE_COST,
		"color": Color(0.27, 1.0, 1.0), "pose": "sword_iaido_flurry",
		"wall_send": true, "is_launcher": false, "is_slam": false,
		"multi_hits": 3, "daze": 32.0, "blade_swing": true, "disarms": true,
	},
	"stance_flash": {
		"id": "stance_flash", "name": "FLASH STANCE SWAP", "damage": 34.0, "reach": 4.2,
		"half_arc": PI * 0.68, "duration": 0.32, "active_start": 0.05, "active_end": 0.20, "cancel_start": 0.22,
		"hitstop": 0.046, "tier": HitstopTier.HEAVY, "lunge": 14.5, "knockback": 5.5,
		"guard_damage": 32.0, "energy_gain": 14.0, "color": Color(0.38, 0.94, 1.0),
		"pose": "sword_draw_cut", "slash_side": 1, "wall_send": false, "is_launcher": false, "is_slam": false,
		"multi_hits": 1, "daze": 22.0, "blade_swing": true,
	},
	"execution": {
		"id": "execution", "name": "RIFT EXECUTION", "damage": 96.0, "reach": 5.0,
		"half_arc": PI * 0.78, "duration": 0.44, "active_start": 0.06, "active_end": 0.28, "cancel_start": 0.34,
		"hitstop": 0.072, "tier": HitstopTier.FINISHER, "lunge": 20.0, "knockback": 23.5,
		"guard_damage": 100.0, "energy_gain": 25.0, "color": Color(1.0, 0.86, 0.26),
		"pose": "sword_execution_sever", "slash_side": 0, "wall_send": true, "is_launcher": false, "is_slam": false,
		"multi_hits": 1, "daze": 55.0, "blade_swing": true, "disarms": true, "is_execution": true,
	},
}

var sectors: Dictionary = {
	"neon_city": {
		"code": "SEC-01", "name": "METRO ARENA", "subtitle": "Misty Twilight Emerald Grove",
		"boss_name": "IRON WARDEN", "arena_radius": 15.5,
		"sky_top": Color(0.04, 0.12, 0.17), "sky_horizon": Color(0.18, 0.39, 0.38),
		"accent": Color(0.133, 0.898, 1.0), "secondary": Color(1.0, 0.247, 0.706),
		"has_barrels": true,
		"waves": [
			[{"type": "enforcer", "count": 2}, {"type": "trooper", "count": 1}],
			[{"type": "enforcer", "count": 2}, {"type": "trooper", "count": 2}, {"type": "drone", "count": 2}],
			[{"type": "boss_sentinel", "count": 1}],
		],
	},
	"reactor": {
		"code": "SEC-02", "name": "REACTOR CORE", "subtitle": "Autumn Sunset Maple Grove",
		"boss_name": "FORGE TITAN", "arena_radius": 15.5,
		"sky_top": Color(0.16, 0.10, 0.18), "sky_horizon": Color(0.78, 0.39, 0.21),
		"accent": Color(1.0, 0.482, 0.161), "secondary": Color(1.0, 0.82, 0.28),
		"has_barrels": true,
		"waves": [
			[{"type": "enforcer", "count": 2}, {"type": "drone", "count": 2}],
			[{"type": "enforcer", "count": 2}, {"type": "trooper", "count": 3}],
			[{"type": "boss_titan", "count": 1}],
		],
	},
	"sky_tower": {
		"code": "SEC-03", "name": "APEX TOWER", "subtitle": "Moonlit Spirit Cedar Grove",
		"boss_name": "APEX OVERLORD", "arena_radius": 16.0,
		"sky_top": Color(0.04, 0.06, 0.17), "sky_horizon": Color(0.18, 0.23, 0.46),
		"accent": Color(0.788, 0.361, 1.0), "secondary": Color(0.133, 0.898, 1.0),
		"has_barrels": true,
		"waves": [
			[{"type": "trooper", "count": 2}, {"type": "drone", "count": 2}],
			[{"type": "enforcer", "count": 2}, {"type": "trooper", "count": 2}, {"type": "drone", "count": 2}],
			[{"type": "boss_overlord", "count": 1}],
		],
	},
	"duel_1v1": {
		"code": "1V1-CG", "name": "1V1 MARTIAL DUEL", "subtitle": "Sunlit Ancient Shrine Glade",
		"boss_name": "KAZE-ZERO · MARTIAL RIVAL", "arena_radius": 14.0,
		"sky_top": Color(0.11, 0.27, 0.49), "sky_horizon": Color(0.84, 0.62, 0.38),
		"accent": Color(1.0, 0.184, 0.427), "secondary": Color(1.0, 0.91, 0.22),
		"has_barrels": false,
		"waves": [[{"type": "martial_rival", "count": 1}]],
	},
	"boss_rush": {
		"code": "RIFT-EX", "name": "RIFT GAUNTLET", "subtitle": "Moonlit Spirit Shrine Pantheon",
		"boss_name": "RIFT PANTHEON", "arena_radius": 16.0,
		"sky_top": Color(0.05, 0.06, 0.16), "sky_horizon": Color(0.24, 0.20, 0.40),
		"accent": Color(1.0, 0.76, 0.22), "secondary": Color(0.76, 0.33, 1.0),
		"has_barrels": true,
		"waves": [
			[{"type": "boss_sentinel", "count": 1}, {"type": "trooper", "count": 2}],
			[{"type": "boss_titan", "count": 1}, {"type": "drone", "count": 2}],
			[{"type": "boss_overlord", "count": 1}, {"type": "enforcer", "count": 2}],
			[{"type": "martial_rival", "count": 1}, {"type": "trooper", "count": 1}],
		],
	},
	"dojo": {
		"code": "DOJO-01", "name": "TRAINING DOJO", "subtitle": "Sunlit Blossom Courtyard",
		"boss_name": "CALIBRATION RIG", "arena_radius": 14.5,
		"sky_top": Color(0.11, 0.27, 0.49), "sky_horizon": Color(0.84, 0.62, 0.38),
		"accent": Color(0.220, 0.973, 0.698), "secondary": Color(0.133, 0.898, 1.0),
		"has_barrels": false,
		"waves": [[{"type": "dojo_dummy", "count": 1}]],
	},
}

var ai_profiles: Dictionary = {
	"rookie": {
		"label": "ROOKIE", "level": 1,
		"parry_chance": 0.16, "weave_chance": 0.14, "dodge_chance": 0.16,
		"dash_cancel_chance": 0.16, "combo_read_threshold": 5,
		"punish_whiff_chance": 0.28, "special_chance": 0.22,
		"decision_cd_scale": 1.28, "aggression": 0.78, "windup_mul": 1.18,
		"max_chain": 2, "breaker_hits": 6, "parry_cd": 1.35, "breaker_cd": 5.5,
	},
	"challenger": {
		"label": "CHALLENGER", "level": 2,
		"parry_chance": 0.42, "weave_chance": 0.34, "dodge_chance": 0.38,
		"dash_cancel_chance": 0.42, "combo_read_threshold": 4,
		"punish_whiff_chance": 0.60, "special_chance": 0.46,
		"decision_cd_scale": 0.78, "aggression": 1.12, "windup_mul": 0.96,
		"max_chain": 3, "breaker_hits": 4, "parry_cd": 0.92, "breaker_cd": 4.4,
	},
	"master": {
		"label": "MASTER", "level": 3,
		"parry_chance": 0.78, "weave_chance": 0.68, "dodge_chance": 0.70,
		"dash_cancel_chance": 0.80, "combo_read_threshold": 2,
		"punish_whiff_chance": 0.94, "special_chance": 0.82,
		"decision_cd_scale": 0.28, "aggression": 1.52, "windup_mul": 0.74,
		"max_chain": 5, "breaker_hits": 3, "parry_cd": 0.48, "breaker_cd": 3.0,
	},
	"combat_god": {
		"label": "COMBAT GOD", "level": 4,
		"parry_chance": 0.96, "weave_chance": 0.92, "dodge_chance": 0.94,
		"dash_cancel_chance": 0.96, "combo_read_threshold": 1,
		"punish_whiff_chance": 0.99, "special_chance": 0.96,
		"decision_cd_scale": 0.08, "aggression": 1.95, "windup_mul": 0.60,
		"max_chain": 6, "breaker_hits": 2, "parry_cd": 0.28, "breaker_cd": 2.0,
	},
}


func compute_rhythmic_hitstop(tier: int) -> Dictionary:
	match tier:
		HitstopTier.FLURRY:
			return {"freeze": 0.020, "release": 0.028, "min_scale": 0.16, "shake": 0.12, "fov": -0.8}
		HitstopTier.LIGHT:
			return {"freeze": 0.026, "release": 0.034, "min_scale": 0.14, "shake": 0.16, "fov": -1.1}
		HitstopTier.HEAVY:
			return {"freeze": 0.050, "release": 0.058, "min_scale": 0.07, "shake": 0.36, "fov": -2.8}
		HitstopTier.FINISHER:
			return {"freeze": 0.068, "release": 0.076, "min_scale": 0.04, "shake": 0.56, "fov": -4.4}
		HitstopTier.PARRY:
			return {"freeze": 0.058, "release": 0.068, "min_scale": 0.05, "shake": 0.48, "fov": -3.8}
		HitstopTier.GUARD_BREAK:
			return {"freeze": 0.072, "release": 0.082, "min_scale": 0.03, "shake": 0.62, "fov": -4.8}
		HitstopTier.WALL_BOUNCE:
			return {"freeze": 0.052, "release": 0.060, "min_scale": 0.06, "shake": 0.50, "fov": -3.4}
	return {"freeze": 0.028, "release": 0.036, "min_scale": 0.12, "shake": 0.16, "fov": -1.2}


func resolve_arena_wall_bounce(pos: Vector3, vel: Vector3, arena_radius: float, bounce_count: int) -> Dictionary:
	var horiz_pos := Vector2(pos.x, pos.z)
	var dist := horiz_pos.length()
	var boundary := arena_radius - 0.85
	if dist <= boundary or dist < 0.001:
		return {"bounced": false, "pos": pos, "vel": vel, "normal": Vector3.ZERO, "damage": 0.0}

	var normal_2d := -horiz_pos.normalized()
	var clamped_pos := Vector3(-normal_2d.x * boundary, pos.y, -normal_2d.y * boundary)
	var horiz_vel := Vector2(vel.x, vel.z)
	var outward_speed := -horiz_vel.dot(normal_2d)

	if outward_speed >= WALL_BOUNCE_MIN_SPEED and bounce_count < WALL_BOUNCE_MAX_PER_LAUNCH:
		var reflected := horiz_vel.bounce(normal_2d) * WALL_BOUNCE_RESTITUTION
		var new_vel := Vector3(reflected.x, maxf(vel.y, 4.6), reflected.y)
		var wall_dmg := clampf(outward_speed * 1.45, 14.0, 38.0)
		return {
			"bounced": true,
			"pos": clamped_pos,
			"vel": new_vel,
			"normal": Vector3(normal_2d.x, 0.0, normal_2d.y),
			"damage": wall_dmg,
			"impact_speed": outward_speed,
		}

	var tangent_vel := horiz_vel - normal_2d * minf(0.0, horiz_vel.dot(normal_2d))
	return {
		"bounced": false,
		"pos": clamped_pos,
		"vel": Vector3(tangent_vel.x, vel.y, tangent_vel.y),
		"normal": Vector3(normal_2d.x, 0.0, normal_2d.y),
		"damage": 0.0,
	}


func compute_arc_hit(attacker_pos: Vector3, attacker_yaw: float, target_pos: Vector3, reach: float, half_arc: float) -> bool:
	var delta := Vector2(target_pos.x - attacker_pos.x, target_pos.z - attacker_pos.z)
	var dist := delta.length()
	if dist > reach:
		return false
	if absf(target_pos.y - attacker_pos.y) > 3.2:
		return false
	if dist < 0.45 or half_arc >= PI * 0.98:
		return true
	var forward := Vector2(sin(attacker_yaw), cos(attacker_yaw))
	var dir := delta / dist
	var dot_val := clampf(forward.dot(dir), -1.0, 1.0)
	return acos(dot_val) <= half_arc


func compute_motion_warp_step(attacker_pos: Vector3, target_pos: Vector3, standoff: float, max_warp_dist: float, dt: float) -> Vector3:
	var diff := Vector3(target_pos.x - attacker_pos.x, 0.0, target_pos.z - attacker_pos.z)
	var dist := diff.length()
	if dist <= standoff or dist > max_warp_dist or dist < 0.01:
		return Vector3.ZERO
	var gap := dist - standoff
	var step_len := minf(gap, minf(4.2, gap * 16.0 * dt))
	return (diff / dist) * step_len


## Computes true physical recoil side (-1 or +1) from incoming blade direction & relative lateral offset
func compute_directional_hit_side(attacker_pos: Vector3, victim_pos: Vector3, victim_yaw: float, slash_side: int = 0) -> int:
	if slash_side != 0:
		return slash_side
	var to_att := attacker_pos - victim_pos
	to_att.y = 0.0
	if to_att.length_squared() < 0.001:
		return -1
	var victim_right := Vector3(cos(victim_yaw), 0.0, -sin(victim_yaw))
	return 1 if to_att.dot(victim_right) >= 0.0 else -1


## Computes clean anti-clip separation vector pushing grounded models apart when closer than min_dist
func compute_actor_separation_push(pos_a: Vector3, pos_b: Vector3, min_dist: float = 1.12) -> Vector3:
	if absf(pos_a.y - pos_b.y) > 1.25:
		return Vector3.ZERO
	var diff := Vector3(pos_a.x - pos_b.x, 0.0, pos_a.z - pos_b.z)
	var dist := diff.length()
	if dist >= min_dist:
		return Vector3.ZERO
	var dir := (diff / dist) if dist > 0.001 else Vector3(0.0, 0.0, 1.0)
	return dir * (min_dist - dist)


func compute_score_rank(score: int, max_combo: int, parries: int, elapsed_sec: float) -> String:
	var rating := score + max_combo * 140 + parries * 320 - int(elapsed_sec * 18.0)
	if rating >= 6500:
		return "S"
	elif rating >= 4200:
		return "A"
	elif rating >= 2200:
		return "B"
	return "C"


const STYLE_RANKS := ["D", "C", "B", "A", "S", "SS", "SSS"]
const STYLE_THRESHOLDS := [0.0, 80.0, 190.0, 340.0, 520.0, 730.0, 950.0]


func compute_style_rank(points: float) -> String:
	if points >= 950.0:
		return "SSS"
	elif points >= 730.0:
		return "SS"
	elif points >= 520.0:
		return "S"
	elif points >= 340.0:
		return "A"
	elif points >= 190.0:
		return "B"
	elif points >= 80.0:
		return "C"
	return "D"


func compute_style_bonuses(points: float) -> Dictionary:
	var idx := 0
	for i in range(STYLE_THRESHOLDS.size() - 1, -1, -1):
		if points >= float(STYLE_THRESHOLDS[i]):
			idx = i
			break
	var next_pct := 1.0
	if idx < STYLE_THRESHOLDS.size() - 1:
		var lo := float(STYLE_THRESHOLDS[idx])
		var hi := float(STYLE_THRESHOLDS[idx + 1])
		next_pct = clampf((points - lo) / maxf(1.0, hi - lo), 0.0, 1.0)
	else:
		next_pct = clampf((points - 950.0) / 250.0, 0.25, 1.0)
	var spd_table := [1.0, 1.02, 1.04, 1.06, 1.08, 1.10, 1.13]
	var atk_table := [1.0, 1.01, 1.02, 1.04, 1.06, 1.08, 1.10]
	var en_table := [1.0, 1.05, 1.10, 1.15, 1.22, 1.30, 1.40]
	var sc_table := [1.0, 1.10, 1.25, 1.40, 1.65, 1.85, 2.20]
	return {
		"rank": STYLE_RANKS[idx],
		"rank_idx": idx,
		"next_pct": next_pct,
		"speed_mul": float(spd_table[idx]),
		"atk_speed_mul": float(atk_table[idx]),
		"energy_mul": float(en_table[idx]),
		"score_mul": float(sc_table[idx]),
	}
