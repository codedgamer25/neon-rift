extends Node

var muted: bool = false

const BANKS := {
	"whoosh_light": [
		"res://assets/audio/whoosh_light_1.mp3",
		"res://assets/audio/whoosh_light_2.mp3",
		"res://assets/audio/whoosh_light_3.mp3",
		"res://assets/audio/whoosh_light_4.mp3",
	],
	"whoosh_heavy": [
		"res://assets/audio/whoosh_heavy_1.mp3",
		"res://assets/audio/whoosh_heavy_2.mp3",
		"res://assets/audio/whoosh_heavy_3.mp3",
	],
	"hit_light": [
		"res://assets/audio/hit_light_1.mp3",
		"res://assets/audio/hit_light_2.mp3",
		"res://assets/audio/hit_light_3.mp3",
		"res://assets/audio/hit_light_4.mp3",
		"res://assets/audio/hit_light_5.mp3",
	],
	"hit_heavy": [
		"res://assets/audio/hit_heavy_1.mp3",
		"res://assets/audio/hit_heavy_2.mp3",
		"res://assets/audio/hit_heavy_3.mp3",
		"res://assets/audio/hit_heavy_4.mp3",
	],
	"hit_finisher": [
		"res://assets/audio/hit_finisher_1.mp3",
		"res://assets/audio/hit_finisher_2.mp3",
	],
	"parry": [
		"res://assets/audio/parry_1.mp3",
		"res://assets/audio/parry_2.mp3",
		"res://assets/audio/parry_3.mp3",
		"res://assets/audio/parry_4.mp3",
	],
	"block": [
		"res://assets/audio/block_1.mp3",
		"res://assets/audio/block_2.mp3",
		"res://assets/audio/block_3.mp3",
	],
	"dash": [
		"res://assets/audio/dash_1.mp3",
		"res://assets/audio/dash_2.mp3",
	],
	"wall_bounce": [
		"res://assets/audio/wall_bounce_1.mp3",
		"res://assets/audio/wall_bounce_2.mp3",
	],
	"blade_draw": ["res://assets/audio/blade_draw.mp3"],
	"explosion": ["res://assets/audio/explosion.mp3"],
}

var _streams: Dictionary = {}
var _last_idx: Dictionary = {}
var _players: Array[AudioStreamPlayer] = []
var _cursor: int = 0


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	for i in range(16):
		var p := AudioStreamPlayer.new()
		p.bus = "Master"
		add_child(p)
		_players.append(p)

	for bank_name in BANKS.keys():
		var loaded: Array[AudioStream] = []
		for path in BANKS[bank_name]:
			if ResourceLoader.exists(path):
				var s := load(path)
				if s != null:
					loaded.append(s)
		_streams[bank_name] = loaded


func play_bank(bank_name: String, volume_db: float = -2.0, pitch_min: float = 0.92, pitch_max: float = 1.10) -> void:
	if muted:
		return
	var pool: Array = _streams.get(bank_name, [])
	if pool.is_empty():
		return
	var last: int = _last_idx.get(bank_name, -1)
	var idx: int = randi() % pool.size()
	if pool.size() > 1 and idx == last:
		idx = (idx + 1) % pool.size()
	_last_idx[bank_name] = idx

	var player: AudioStreamPlayer = _players[_cursor]
	_cursor = (_cursor + 1) % _players.size()
	player.stream = pool[idx]
	player.volume_db = volume_db
	player.pitch_scale = randf_range(pitch_min, pitch_max)
	player.play()
