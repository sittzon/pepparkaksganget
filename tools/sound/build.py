#   python3 tools/sound/build.py            (numpy and ffmpeg; the takes from ~/audio-studio-mcp/outputs)
# Cuts, levels and encodes the chosen generated takes into the game's sounds (public/sounds): mono one-shots levelled
# by the RMS of their audible part, and the music as seamless loops; Opus (.ogg) and AAC (.m4a) each.
import sys, os, json, wave, subprocess, tempfile, shutil, numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from analyze import read
SRC = os.path.expanduser('~/audio-studio-mcp/outputs')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'sounds')
TMP = tempfile.mkdtemp()
os.makedirs(OUT, exist_ok=True)
db = lambda v: 10 * np.log10(v + 1e-12)
def write(path, x, sr):
    x = np.clip(x, -1, 1); w = wave.open(path, 'wb'); w.setnchannels(x.shape[1] if x.ndim > 1 else 1); w.setsampwidth(2); w.setframerate(sr)
    w.writeframes((x * 32767).astype('<i2').tobytes()); w.close()
def encode(wav, stem, kbps):
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-ar', '48000', '-c:a', 'libopus', '-b:a', f'{kbps}k', f'{OUT}/{stem}.ogg'], check=True)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-ar', '48000', '-c:a', 'aac', '-b:a', f'{kbps + 32}k', f'{OUT}/{stem}.m4a'], check=True)
# id: (take, start s, end s or None, target RMS dBFS of the audible part)
SFX = {
  'jump': ('pk_jump_v1', 0.0, 0.45, -18), 'land': ('pk_land_v2', 0.0, 0.35, -22), 'pick': ('pk_pick_v1', 0.0, 0.8, -22),
  'boing': ('pk_boing_v1', 0.0, 1.15, -16), 'pop': ('pk_pop_v2', 0.2, 0.45, -18), 'float': ('pk_float_v2', 0.0, 1.4, -24),
  'press': ('pk_press_v2', 0.0, 1.4, -20), 'lit': ('pk_lit_v1', 0.0, 1.45, -22), 'oink': ('pk_oink_v1', 0.0, 1.15, -18),
  'whee': ('pk_whee_v2', 0.17, 1.15, -18), 'purr': ('pk_purr_v2', 0.0, 1.65, -22), 'star': ('pk_star_v2', 0.0, 2.4, -20),
  'climb': ('pk_climb_v1', 0.0, 0.12, -22), 'tap': ('pk_tap_v1', 0.0, 0.3, -24), 'carry': ('pk_carry_v1', 0.0, 0.3, -20),
  'joined': ('pk_joined_v2', 0.0, 1.05, -22), 'fanfare': ('pk_fanfare_v3', 0.0, 6.2, -16),
}
manifest = {'formats': ['ogg', 'm4a'], 'note': 'generated with Stable Audio 3 (audio-studio MCP); takes and seeds in the .json sidecars of ~/audio-studio-mcp/outputs', 'sounds': {}}
for sid, (take, a, b, target) in SFX.items():
    x, sr = read(f'{SRC}/{take}.wav')
    x = x[int(a * sr): int(b * sr) if b else None].copy()
    fi, fo = int(0.003 * sr), int((0.06 if sid != 'fanfare' else 0.5) * sr)
    x[:fi] *= np.linspace(0, 1, fi); x[-fo:] *= np.linspace(1, 0, fo)
    fr = int(sr * 0.01); env = np.array([np.mean(x[i:i + fr] ** 2) for i in range(0, len(x) - fr, fr)])
    loud = env[env > env.max() * 10 ** (-3)]   # the audible part: within 30 dB of the loudest
    g = 10 ** ((target - db(loud.mean())) / 20); g = min(g, 10 ** (-1 / 20) / (np.abs(x).max() + 1e-9))
    write(f'{TMP}/{sid}.wav', x * g, sr); encode(f'{TMP}/{sid}.wav', sid, 64)
    manifest['sounds'][sid] = {'files': [sid], 'gain': 1, 'rate': 0.05 if sid not in ('fanfare', 'purr', 'oink') else 0.0, 'spread': 0.08}
    print(f'{sid:8s} {len(x) / sr:4.2f}s gain {db(g * g):+5.1f} dB')
# music: (take, start, end, crossfade s): the end blended into the start, equal power, so it loops without a seam
MUSIC = {'music_play': ('pk_music_fun_v1', 0.0, 89.5, 1.5), 'music_lobby': ('pk_music_fun_v3', 0.0, 89.0, 1.5), 'music_finale': ('pk_music_finale_v2', 0.0, 42.0, 2.0)}
for mid, (take, a, b, xf) in MUSIC.items():
    w = wave.open(f'{SRC}/{take}.wav'); sr = w.getframerate(); ch = w.getnchannels(); n = w.getnframes(); raw = w.readframes(n); w.close()
    u = np.frombuffer(raw, dtype=np.uint8).reshape(-1, 3); v = (u[:, 0].astype(np.int32) | (u[:, 1].astype(np.int32) << 8) | (u[:, 2].astype(np.int32) << 16))
    v = np.where(v >= 1 << 23, v - (1 << 24), v) / float(1 << 23); x = v.reshape(-1, ch)[int(a * sr): int(b * sr)]
    k = int(xf * sr); t = np.linspace(0, np.pi / 2, k)[:, None]
    head = x[:k] * np.sin(t) + x[-k:] * np.cos(t)                    # the tail fading into the head
    loop = np.concatenate([head, x[k:-k]])
    rms = db(np.mean(loop ** 2)); g = 10 ** ((-20 - rms) / 20); g = min(g, 10 ** (-1 / 20) / np.abs(loop).max())
    write(f'{TMP}/{mid}.wav', loop * g, sr); encode(f'{TMP}/{mid}.wav', mid, 96)
    manifest[mid] = {'file': mid, 'loopStart': 0, 'loopEnd': round(len(loop) / sr, 4), 'samples': int(round(len(loop) / sr * 48000)), 'gain': 1}
    print(f'{mid:12s} {len(loop) / sr:5.2f}s loop, gain {db(g * g):+5.1f} dB')
json.dump(manifest, open(f'{OUT}/sounds.json', 'w'), indent=1)
shutil.rmtree(TMP)
