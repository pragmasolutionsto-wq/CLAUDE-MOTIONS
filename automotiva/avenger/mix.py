# mix Avenger: voce in presa diretta + musica Runway in ducking, poi mux sul render grafico
# uso: python3 mix.py <video_muto.mp4> <uscita.mp4>
import json, os, subprocess, sys
R = os.path.dirname(os.path.abspath(__file__))
W = os.path.join(R, '../work/avenger')
dur = json.load(open(os.path.join(R, 'timeline.json')))['dur']
fl = [
    '[0:a]asplit=2[vo][key]',
    f"[1:a]atrim=0:{dur},volume=-8dB,afade=t=out:st={dur - 1.2}:d=1.2[mu0]",
    '[mu0][key]sidechaincompress=threshold=0.02:ratio=8:attack=20:release=350:makeup=1[mu]',
    f'[vo][mu]amix=inputs=2:normalize=0:duration=first,atrim=0:{dur},alimiter=limit=0.95[out]',
]
mix = os.path.join(W, 'mix.wav')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{W}/voice.wav', '-i', f'{W}/music.mp3', '-filter_complex', ';'.join(fl),
                '-map', '[out]', '-ar', '48000', '-ac', '2', mix], check=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', sys.argv[1], '-i', mix, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac',
                '-b:a', '256k', '-shortest', '-movflags', '+faststart', sys.argv[2]], check=True)
print('ok', sys.argv[2])
