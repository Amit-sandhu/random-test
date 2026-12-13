#!/usr/bin/env python3
# Simplified mix for Dandi March short: voice + basic music bed + SFX
# Based on the bridge short mix.py but simplified

import os
import sys
import time
import json
import numpy as np
from scipy import signal
from scipy.io import wavfile

# Import our timeline
import timeline as T
from dsp import (SR, ns, st, dbg, read_wav, write_wav, integrated, momentary, momentary_max, short_term, lra, true_peak, fades)

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
CACHE = os.path.join(HERE, "_cache")
N = ns(T.DUR)  # total samples at 48 kHz
TARGET_LUFS = -15.0
CEIL_DBTP = -1.2
DUCK_DB = -3.0

os.makedirs(CACHE, exist_ok=True)

def log(*a):
    print(f"[{time.strftime('%H:%M:%S')}]", *a, flush=True)

def cached(name, fn):
    p = os.path.join(CACHE, name + ".npy")
    if os.path.exists(p):
        log("cache hit", name)
        return np.load(p).astype(np.float64)
    x = fn()
    np.save(p, np.asarray(x, np.float32))
    return x

# ================================================================ voice
def load_voice():
    # Use the converted 48kHz WAV
    x, sr = read_wav(os.path.join(ROOT, "voice", "voice_48k.wav"))
    assert sr == SR, sr
    # Mix to mono
    v = x[0] if x.shape[0] == 1 else x.mean(0)
    out = np.zeros(N)
    out[: min(N, len(v))] = v[:N]
    return out

def speech_spans(words, merge=0.3):
    sp = []
    for w in words:
        s, e = float(w["start"]), float(w["end"])
        if sp and s - sp[-1][1] < merge:
            sp[-1][1] = max(sp[-1][1], e)
        else:
            sp.append([s, e])
    return sp

def duck_db(spans, depth=DUCK_DB, pre=0.08, post=0.12, att=0.07, rel=0.45):
    env = np.ones(N)
    for s, e in spans:
        s = max(0, s - pre)
        e = min(T.DUR, e + post)
        a0 = int(s * SR)
        a1 = int(e * SR)
        # attack
        att_s = int(att * SR)
        for i in range(min(att_s, a1 - a0)):
            env[a0 + i] = 1 + depth / 20 * (i / att_s)
        # sustain
        for i in range(a0 + att_s, min(a1, a0 + att_s + int(0.1 * SR))):
            env[i] = 1 + depth / 20
        # release
        rel_s = int(rel * SR)
        for i in range(min(a1, a0 + att_s + int(0.1 * SR)), a1):
            t = (i - (a0 + att_s + int(0.1 * SR))) / rel_s
            env[i] = 1 + depth / 20 * (1 - t)
    return env

# ================================================================ music (simple synthesized march)
def make_music():
    """Generate a simple march-like music bed"""
    log("generating music...")
    t = np.arange(N) / SR
    music = np.zeros(N)

    # Simple march rhythm: 120 BPM = 2 Hz, with brass-like harmonics
    fundamental = 110  # A2
    for section_name, target_db in T.MUSIC_TARGET.items():
        start_sec, end_sec = T.shot_t(list(T.MUSIC_TARGET.keys()).index(section_name) + 1)
        if start_sec >= end_sec:
            continue
        start = int(start_sec * SR)
        end = int(end_sec * SR)
        dur = end - start
        if dur <= 0:
            continue

        # Generate a simple harmonic tone with march rhythm
        section_t = np.arange(dur) / SR
        # March rhythm: strong-weak-strong-weak at 2 Hz
        rhythm = 0.5 + 0.5 * np.sin(2 * np.pi * 2 * section_t)  # 2 Hz
        rhythm = rhythm ** 2  # emphasize downbeats

        # Simple harmonic series for "brass" sound
        tone = np.zeros(dur)
        for h in [1, 2, 3, 4, 5]:
            amp = 1.0 / h
            tone += amp * np.sin(2 * np.pi * fundamental * h * section_t)
        tone = tone / 5.0

        # Apply rhythm and envelope
        env = np.ones(dur)
        attack = int(0.5 * SR)
        release = int(0.5 * SR)
        env[:attack] = np.linspace(0, 1, attack)
        env[-release:] = np.linspace(1, 0, release)

        music[start:end] += tone * rhythm * env * (10 ** (target_db / 20))

    return music

# ================================================================ SFX (simple)
def make_sfx():
    """Generate simple SFX"""
    log("generating SFX...")
    sfx = np.zeros(N)

    for ev in T.SFX_EVENTS:
        t_sec, ev_type, params = ev
        start = int(t_sec * SR)

        if ev_type == "footstep":
            count = params.get("count", 1)
            intensity = params.get("intensity", 0.3)
            for i in range(count):
                pos = start + int(i * 0.5 * SR)  # 2 steps/sec
                if pos < N:
                    dur = int(0.15 * SR)
                    end = min(N, pos + dur)
                    actual_dur = end - pos
                    t_env = np.linspace(1, 0, actual_dur) ** 2
                    # Low frequency thump
                    sfx[pos:end] += intensity * 0.5 * t_env * np.sin(2 * np.pi * 80 * np.arange(actual_dur) / SR)

        elif ev_type == "crowd_murmur":
            level = params.get("level", 0.2)
            dur = int(2.0 * SR)  # 2 seconds
            end = min(N, start + dur)
            actual_dur = end - start
            # Band-limited noise
            noise = np.random.randn(actual_dur) * level
            # Bandpass 200-2000 Hz
            sos = signal.butter(4, [200, 2000], btype='bandpass', fs=SR, output='sos')
            noise = signal.sosfilt(sos, noise)
            # Envelope
            env = np.ones(actual_dur)
            attack = int(0.5 * SR)
            release = int(1.0 * SR)
            env[:min(attack, actual_dur)] = np.linspace(0, 1, min(attack, actual_dur))
            if actual_dur > release:
                env[-release:] = np.linspace(1, 0, release)
            sfx[start:end] += noise * env

        elif ev_type == "wave":
            level = params.get("level", 0.15)
            dur_sec = params.get("duration", 4.0) if params.get("loop") else 3.0
            dur = int(dur_sec * SR)
            end = min(N, start + dur)
            actual_dur = end - start
            # Low frequency rumble
            noise = np.random.randn(actual_dur) * level
            sos = signal.butter(4, [20, 200], btype='bandpass', fs=SR, output='sos')
            noise = signal.sosfilt(sos, noise)
            if params.get("fade_out"):
                fade = int(params["fade_out"] * SR)
                if fade < actual_dur:
                    noise[-fade:] *= np.linspace(1, 0, fade)
            sfx[start:end] += noise

        elif ev_type == "seagull":
            count = params.get("count", 3)
            spread = params.get("spread", 5)
            for i in range(count):
                pos = start + int(np.random.uniform(0, spread) * SR)
                if pos < N:
                    dur = int(0.8 * SR)
                    end = min(N, pos + dur)
                    actual_dur = end - pos
                    t_env = np.linspace(0, 1, actual_dur)
                    # Seagull-like call (frequency sweep)
                    freq = np.linspace(1500, 800, actual_dur)
                    sfx[pos:end] += 0.2 * t_env * np.sin(2 * np.pi * np.cumsum(freq) / SR)

        elif ev_type == "bell":
            btype = params.get("type", "temple")
            sustain = params.get("sustain", 3.0)
            dur = int(sustain * SR)
            end = min(N, start + dur)
            actual_dur = end - start
            if btype == "singing_bowl":
                # Singing bowl - harmonic
                base = 440
                tone = np.zeros(actual_dur)
                for h in [1, 2, 3, 4]:
                    tone += (1.0/h) * np.sin(2 * np.pi * base * h * np.arange(actual_dur) / SR)
                env = np.exp(-np.arange(actual_dur) / (0.5 * SR))
            elif btype == "church":
                base = 220
                tone = np.zeros(actual_dur)
                for h in [1, 2, 3]:
                    tone += (1.0/h) * np.sin(2 * np.pi * base * h * np.arange(actual_dur) / SR)
                env = np.exp(-np.arange(actual_dur) / (1.0 * SR))
            else:
                base = 500
                tone = np.sin(2 * np.pi * base * np.arange(actual_dur) / SR)
                env = np.exp(-np.arange(actual_dur) / (0.3 * SR))
            sfx[start:end] += 0.3 * tone * env

        elif ev_type == "hammer":
            count = params.get("count", 1)
            for i in range(count):
                pos = start + int(i * 1.0 * SR)
                if pos < N:
                    dur = int(0.1 * SR)
                    end = min(N, pos + dur)
                    actual_dur = end - pos
                    # Sharp impact
                    env = np.exp(-np.arange(actual_dur) / (0.01 * SR))
                    sfx[pos:end] += 0.5 * env * np.sin(2 * np.pi * 150 * np.arange(actual_dur) / SR)

        elif ev_type == "paper_rustle":
            count = params.get("count", 1)
            intensity = params.get("intensity", 0.2)
            for i in range(count):
                pos = start + int(i * 0.3 * SR)
                if pos < N:
                    dur = int(0.5 * SR)
                    end = min(N, pos + dur)
                    actual_dur = end - pos
                    noise = np.random.randn(actual_dur) * intensity
                    sos = signal.butter(4, [2000, 8000], btype='bandpass', fs=SR, output='sos')
                    noise = signal.sosfilt(sos, noise)
                    env = np.exp(-np.arange(actual_dur) / (0.1 * SR))
                    sfx[pos:end] += noise * env

        elif ev_type == "camera_shutter":
            count = params.get("count", 1)
            interval = params.get("interval", 0.5)
            for i in range(count):
                pos = start + int(i * interval * SR)
                if pos < N:
                    dur = int(0.05 * SR)
                    end = min(N, pos + dur)
                    actual_dur = end - pos
                    # Click + whir
                    env = np.exp(-np.arange(actual_dur) / (0.005 * SR))
                    sfx[pos:end] += 0.4 * env * np.sin(2 * np.pi * 2000 * np.arange(actual_dur) / SR)

    return sfx

# ================================================================ limiter
def limiter(x, ceil_db=CEIL_DBTP, look=0.003, rel=0.08):
    ceil = 10 ** (ceil_db / 20)
    look_s = int(look * SR)
    rel_s = int(rel * SR)
    env = np.abs(x)
    # look-ahead peak
    peak = np.maximum.accumulate(env)
    peak = np.concatenate([peak[look_s:], peak[-look_s:]])
    gain = np.where(peak > ceil, ceil / np.maximum(peak, 1e-10), 1.0)
    # smooth gain
    for i in range(1, len(gain)):
        if gain[i] < gain[i-1]:
            gain[i] = gain[i-1] - (gain[i-1] - gain[i]) * (1 - np.exp(-1/rel_s))
    return x * gain

def lufs(x):
    # EBU R128 approximation
    # K-weighted filter (simple approximation)
    sos = signal.butter(2, 1680, btype='highpass', fs=SR, output='sos')
    x_f = signal.sosfilt(sos, x)
    mean_sq = np.mean(x_f ** 2)
    return -0.691 + 10 * np.log10(mean_sq + 1e-10)

# ================================================================ main
def main():
    log("=== Dandi March Mix ===")
    log(f"Duration: {T.DUR}s, Samples: {N}, SR: {SR}Hz")

    # Load voice
    log("Loading voice...")
    words_path = os.path.join(ROOT, "voice", "words.json")
    with open(words_path) as f:
        words = json.load(f)
    voice = load_voice()
    spans = speech_spans(words)
    duck_env = duck_db(spans)
    voice_ducked = voice * duck_env
    log(f"Voice RMS: {np.sqrt(np.mean(voice**2)):.6f}, LUFS: {lufs(voice):.1f}")

    # Generate music
    music = cached("music", make_music)
    log(f"Music RMS: {np.sqrt(np.mean(music**2)):.6f}, LUFS: {lufs(music):.1f}")

    # Generate SFX
    sfx = cached("sfx", make_sfx)
    log(f"SFX RMS: {np.sqrt(np.mean(sfx**2)):.6f}, LUFS: {lufs(sfx):.1f}")

    # Apply music dips
    for s, e, db in T.DIPS:
        start = int(s * SR)
        end = int(e * SR)
        if start < end and end <= N:
            music[start:end] *= 10 ** (db / 20)

    # Mix: voice + music (at target) + SFX (-6 dB per standard)
    # Standard mix: music +3 dB, SFX -6 dB, voice unchanged
    # Our MUSIC_TARGET is already relative to voice, so music is at correct level
    # SFX at -6 dB
    mix = voice_ducked + music + sfx * (10 ** (-6 / 20))

    # Normalize to target LUFS
    current_lufs = lufs(mix)
    gain = 10 ** ((TARGET_LUFS - current_lufs) / 20)
    mix = mix * gain
    log(f"Pre-limiter LUFS: {current_lufs:.1f}, gain: {gain:.3f}")

    # Limit
    mix = limiter(mix)
    final_lufs = lufs(mix)
    true_pk = true_peak(mix)
    log(f"Post-limiter LUFS: {final_lufs:.1f}, True Peak: {true_pk:.1f} dBTP")

    # Write outputs
    write_wav(os.path.join(HERE, "mix.wav"), mix, SR)
    write_wav(os.path.join(HERE, "stem_voice.wav"), voice * gain, SR)
    write_wav(os.path.join(HERE, "stem_music.wav"), music * gain, SR)
    write_wav(os.path.join(HERE, "stem_sfx.wav"), sfx * gain * (10 ** (-6 / 20)), SR)

    # Cues report
    with open(os.path.join(HERE, "cues.md"), "w") as f:
        f.write(f"# Dandi March - Audio Cues\n")
        f.write(f"Duration: {T.DUR:.3f}s\n")
        f.write(f"Target LUFS: {TARGET_LUFS}\n")
        f.write(f"Final LUFS: {final_lufs:.1f}\n")
        f.write(f"True Peak: {true_pk:.1f} dBTP\n\n")
        f.write("## SFX Events\n")
        for ev in T.SFX_EVENTS:
            f.write(f"- {ev[0]:.2f}s: {ev[1]} {ev[2]}\n")
        f.write("\n## Music Sections\n")
        for section, db in T.MUSIC_TARGET.items():
            st, et = T.shot_t(list(T.MUSIC_TARGET.keys()).index(section) + 1)
            f.write(f"- {section} ({st:.1f}-{et:.1f}s): {db} dB\n")
        f.write("\n## Music Dips\n")
        for s, e, db in T.DIPS:
            f.write(f"- {s:.2f}-{e:.2f}s: {db} dB\n")

    log("Mix complete!")

if __name__ == "__main__":
    main()