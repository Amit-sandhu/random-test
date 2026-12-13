#!/usr/bin/env python3
"""Generate voice.wav and approximate words.json for the Dandi March short."""

import asyncio
import edge_tts
import json

SCRIPT = """An old man in a loincloth broke the British Empire with a pinch of salt. 1930. India. The Raj taxes the air you breathe — or near enough. Salt. In every tear, every sweat, every meal. Illegal to make your own. Seventy-eight men leave Sabarmati Ashram. White khadi. Walking sticks. No weapons. Twenty-four days. Two hundred forty miles. Villagers line the road. Water. Flowers. The column grows. The world watches. Reporters cable London. New York. Tokyo. Gandhi marches to the sea. The Viceroy smirks. Let him boil seawater. The column becomes a river. Dandi beach. Dawn. Six-thirty AM. Tidal flats glisten. Gandhi bends. Scoops a lump of mud-salt. Holds it up. With this, I shake the foundations of the British Empire. A pinch of salt. A criminal act. The Empire arrests sixty thousand. Luckily, the salt tax was repealed in 1946. Unluckily, it took sixteen more years of prison and protest. Why salt? Your body is electric. Nerves fire on sodium. No salt, no thought, no heartbeat. Taxing salt is taxing life itself. Like charging rent on the air in your lungs. The march taught the world: power yields only to disciplined, nonviolent defiance. King learned it. Mandela learned it. Every tyrant since has feared a man walking. Today, that pinch of salt sits in a glass case in Delhi. Tourists photograph it. The case is made of British glass. The label is in English. The Empire is gone."""

async def generate():
    # Use a steady, calm voice - en-IN-Neerja is Indian English female,
    # en-GB-Ryan is British male (colonial), en-US-Guy is steady American
    # Let's use a steady, neutral voice - en-US-Guy for the narration
    voice = "en-US-GuyNeural"
    communicate = edge_tts.Communicate(SCRIPT, voice, rate="+150%", pitch="+0Hz")

    import os
    output_file = os.path.join(os.path.dirname(__file__), "voice.wav")
    await communicate.save(output_file)
    print(f"Saved voice to {output_file}")

    # Now create approximate word timings
    # The script is ~241 words, target 65s = ~3.7 wps
    # We'll create approximate timings
    words = SCRIPT.split()

    # Approximate: 65s / 241 words = 0.27s per word
    # But we need to account for pauses at punctuation
    word_timings = []
    current_time = 0.0

    for i, word in enumerate(words):
        # Clean word for timing
        clean_word = word.strip('.,!?;:—"')

        # Base duration: ~0.27s per word at 3.7 wps
        # Add extra for punctuation pauses
        duration = 0.27
        if word.endswith('.') or word.endswith('?') or word.endswith('!'):
            duration += 0.3  # sentence pause
        elif word.endswith(',') or word.endswith(';') or word.endswith(':'):
            duration += 0.15  # clause pause
        elif word.endswith('—') or word.startswith('—'):
            duration += 0.1

        word_timings.append({
            "word": clean_word,
            "start": round(current_time, 2),
            "end": round(current_time + duration, 2)
        })
        current_time += duration

    # Adjust to fit exactly ~65s
    total_duration = word_timings[-1]["end"]
    scale = 65.0 / total_duration
    for wt in word_timings:
        wt["start"] = round(wt["start"] * scale, 2)
        wt["end"] = round(wt["end"] * scale, 2)

    words_file = os.path.join(os.path.dirname(__file__), "words.json")
    with open(words_file, "w") as f:
        json.dump(word_timings, f, indent=2)
    print(f"Saved words.json with {len(word_timings)} words, total duration: {word_timings[-1]['end']:.1f}s")

if __name__ == "__main__":
    asyncio.run(generate())