# Dandi March timeline — event table for the 65 s short
# Each shot maps to story beats from SCRIPT.md
# Used by audio/mix.py for music levels, ducking, and SFX placement

FPS = 30
DUR = 65.0  # seconds
N = int(DUR * 48000)  # samples at 48 kHz

# Shot timing: (shot_id, start_frame, end_frame, label)
# From story.ts SHOTS
SHOTS = [
    (1, 0, 120, "hook"),           # 0-4s: "An old man in a loincloth broke the British Empire with a pinch of salt"
    (2, 120, 300, "setting"),      # 4-10s: "1930. India. The Raj taxes the air you breathe..."
    (3, 300, 420, "ashram_depart"),# 10-14s: "Seventy-eight men leave Sabarmati Ashram..."
    (4, 420, 540, "march_road"),   # 14-18s: "Villagers line the road. Water. Flowers. The column grows."
    (5, 540, 660, "world_watches"),# 18-22s: "The world watches. Reporters cable London..."
    (6, 660, 1020, "dandi_beach"), # 22-34s: "Dandi beach. Dawn... Gandhi bends. Scoops... holds it up."
    (7, 1020, 1140, "snap"),       # 34-38s: "A pinch of salt. A criminal act. The Empire arrests sixty thousand."
    (8, 1140, 1290, "deadpan"),    # 38-43s: "Luckily... Unluckily..."
    (9, 1290, 1560, "explanation"),# 43-52s: "Why salt? Your body is electric..."
    (10, 1560, 1740, "consequence"),# 52-58s: "The march taught the world..."
    (11, 1740, 1950, "callback"),  # 58-65s: "Today, that pinch of salt sits in a glass case..."
]

def shot_t(i):
    """Return (start_sec, end_sec) for shot i (1-indexed)"""
    for s in SHOTS:
        if s[0] == i:
            return (s[1] / FPS, s[2] / FPS)
    return (0, DUR)

# SFX events: (time_sec, type, params)
# Types: "footstep", "crowd_murmur", "wave", "seagull", "bell", "hammer", "paper_rustle", "camera_shutter"
SFX_EVENTS = [
    # Ashram departure (shot 3)
    (10.5, "footstep", {"count": 78, "intensity": 0.3}),
    (11.0, "crowd_murmur", {"level": 0.2}),
    (12.0, "bell", {"type": "temple", "reverb": 0.4}),

    # March on road (shot 4)
    (14.5, "footstep", {"count": 100, "intensity": 0.4}),
    (15.5, "crowd_murmur", {"level": 0.3}),
    (16.0, "crowd_murmur", {"level": 0.25}),

    # World watches (shot 5)
    (18.5, "paper_rustle", {"count": 3, "intensity": 0.3}),
    (20.0, "crowd_murmur", {"level": 0.2}),

    # Dandi beach (shot 6)
    (22.5, "wave", {"size": "gentle", "loop": True, "duration": 12}),
    (23.0, "seagull", {"count": 5, "spread": 8}),
    (26.0, "footstep", {"count": 1, "intensity": 0.6}),  # Gandhi's steps on sand
    (28.0, "wave", {"size": "gentle"}),
    (30.0, "seagull", {"count": 3}),
    (33.5, "wave", {"size": "gentle"}),  # just before pinch

    # Snap / pinch of salt (shot 7)
    (34.2, "bell", {"type": "singing_bowl", "sustain": 2.0}),  # magical moment
    (35.0, "crowd_murmur", {"level": 0.4}),  # reaction
    (36.0, "hammer", {"count": 3, "reverb": 0.5}),  # arrests

    # Deadpan (shot 8)
    (38.5, "paper_rustle", {"count": 2, "intensity": 0.4}),  # newspapers
    (41.2, "paper_rustle", {"count": 1, "intensity": 0.3}),  # "Unluckily"

    # Explanation (shot 9)
    (43.5, "wave", {"size": "gentle", "loop": True, "duration": 9}),  # body electricity metaphor
    (48.0, "seagull", {"count": 2}),

    # Consequence (shot 10)
    (52.5, "crowd_murmur", {"level": 0.3}),  # historical montage
    (55.0, "bell", {"type": "church", "reverb": 0.6}),  # King/Mandela reference

    # Callback (shot 11)
    (58.5, "camera_shutter", {"count": 3, "interval": 0.5}),  # tourists photographing
    (60.5, "crowd_murmur", {"level": 0.2}),
    (63.0, "paper_rustle", {"count": 1, "intensity": 0.3}),  # label
    (64.5, "wave", {"size": "gentle", "fade_out": 1.0}),  # final fade
]

# Music sections: (label, start_sec, end_sec, target_db_relative_to_voice)
# From mix.py MUSIC_TARGET but adapted for Dandi shots
MUSIC_TARGET = {
    "hook": -9.5,           # shot 1
    "setting": -10.5,       # shot 2
    "ashram_depart": -10.0, # shot 3
    "march_road": -10.0,    # shot 4
    "world_watches": -9.5,  # shot 5
    "dandi_beach": -12.0,   # shot 6 (gentle, like sway)
    "snap": -10.0,          # shot 7
    "deadpan": -11.5,       # shot 8
    "explanation": -11.5,   # shot 9 (like swing - warm, explanatory)
    "consequence": -11.0,   # shot 10
    "callback": -11.0,      # shot 11
}

# Music dips: (start_sec, end_sec, db_change) - music ducks under important words
DIPS = [
    (3.65, 4.30, -3.0),    # hook end: "...pinch of salt."
    (9.80, 10.20, -2.0),   # setting: "...make your own."
    (17.80, 18.20, -2.5),  # march_road: "...column grows."
    (25.80, 26.30, -3.0),  # world_watches: "...boil seawater."
    (33.80, 34.30, -4.0),  # dandi_beach: "...shake the foundations..." -> punch
    (37.80, 38.20, -3.0),  # snap: "...sixty thousand."
    (42.80, 43.20, -2.5),  # deadpan: "...prison and protest."
    (51.80, 52.20, -2.0),  # explanation: "...air in your lungs."
    (57.80, 58.20, -3.0),  # consequence: "...feared a man walking."
    (64.80, 65.00, -3.0),  # callback: "...Empire is gone."
]

# Report sections for loudness analysis
REPORT = [
    ("hook", 0.0, shot_t(1)[1]),
    ("setting", *shot_t(2)),
    ("ashram_depart", *shot_t(3)),
    ("march_road", *shot_t(4)),
    ("world_watches", *shot_t(5)),
    ("dandi_beach", *shot_t(6)),
    ("snap", *shot_t(7)),
    ("deadpan", *shot_t(8)),
    ("explanation", *shot_t(9)),
    ("consequence", *shot_t(10)),
    ("callback", shot_t(11)[0], DUR),
]