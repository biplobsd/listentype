# Pre-records the guide with Kokoro (Apache 2.0). Run from the folder holding the model files.
import os, soundfile as sf
from kokoro_onnx import Kokoro
k=Kokoro('kokoro-v1.0.onnx','voices-v1.0.bin')
out='ListenTypeApp/app/src/main/assets/voice';os.makedirs(out,exist_ok=True)
T=["Sharper listening! Catch every sound, and every ending.",
"Confident spelling. The words you miss come back, so you can practise them.",
"A daily habit. Small sessions... visible progress!",
"First, choose your daily goal. The clock runs only while you practise. Try it now: pick a time!",
"Now, tap Play, type what you hear, then send it. Go on, try Play!",
"And here's your progress. Every right answer grows your word bank. Watch it climb, day by day!",
"You are ready. Good luck! Every word you practise takes you one step further. Let us begin!"]
for n,t in enumerate(T):
    a,sr=k.create(t,voice='af_heart',speed=0.96,lang='en-us')
    sf.write(f'{out}/g{n}.mp3',a,sr)
