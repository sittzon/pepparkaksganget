# Measures generated takes to choose between them without listening: onset, peak, audible end, RMS, spectral centroid,
# and for music the loudness per 2 s (quiet stretches) and how busy it is.
#   python3 tools/sound/analyze.py ~/audio-studio-mcp/outputs/pk_jump_v*.wav
import sys, wave, numpy as np, glob, os
def read(p):
    w = wave.open(p); n=w.getnframes(); ch=w.getnchannels(); sw=w.getsampwidth(); sr=w.getframerate()
    b = w.readframes(n)
    if sw == 3:
        a = np.frombuffer(b, dtype=np.uint8).reshape(-1,3)
        x = (a[:,0].astype(np.int32) | (a[:,1].astype(np.int32)<<8) | (a[:,2].astype(np.int32)<<16))
        x = np.where(x >= 1<<23, x - (1<<24), x) / float(1<<23)
    else:
        x = np.frombuffer(b, dtype=np.int16)/32768.0
    x = x.reshape(-1, ch).mean(axis=1)
    return x, sr
def db(v): return 10*np.log10(v+1e-12)
def main(paths):
  for p in paths:
      x, sr = read(p); fr = int(sr*0.01)
      env = np.array([db(np.mean(x[i:i+fr]**2)) for i in range(0, len(x)-fr, fr)])
      top = env.max(); pk = env.argmax()
      on = np.argmax(env > top-30)*0.01
      aud = np.where(env > top-40)[0]; end = aud[-1]*0.01 if len(aud) else 0
      rms = db(np.mean(x**2))
      # spectral centroid of the loudest 200 ms
      s = max(0, pk*fr - sr//10); seg = x[s:s+sr//5]
      sp = np.abs(np.fft.rfft(seg*np.hanning(len(seg)))); f = np.fft.rfftfreq(len(seg), 1/sr); cen = (sp*f).sum()/(sp.sum()+1e-9)
      out = f"{os.path.basename(p):28s} dur {len(x)/sr:5.2f} onset {on:4.2f} peak@{pk*0.01:4.2f} end {end:5.2f} rms {rms:6.1f} centroid {cen:6.0f}"
      if len(x)/sr > 5:   # music: loudness per 2 s, quiet spots, tempo-ish (onset density)
          blocks = [db(np.mean(x[i:i+2*sr]**2)) for i in range(0, len(x)-2*sr, 2*sr)]
          flux = np.maximum(0, np.diff(env)); dens = np.mean(flux > 6)
          out += f"\n    2s-blocks min {min(blocks):5.1f} max {max(blocks):5.1f} spread {np.std(blocks):4.1f}  onset-density {dens:.3f}  last2s {blocks[-1]:5.1f}"
      print(out)

if __name__ == '__main__':
  main(sys.argv[1:])
