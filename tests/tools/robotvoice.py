#!/usr/bin/env python3
"""Голоса роботов: синтез (RHVoice / Pico / eSpeak, всё офлайн) + эффект ffmpeg.
python3 robotvoice.py <вариант> <язык ru|es|en> "<текст>" <выход.mp4>"""
import subprocess as sp, sys, tempfile, os

def rh(voice, text, out):
    sp.run(['RHVoice-test', '-p', voice, '-o', out], input=text.encode(), check=True)
def pico(lang, text, out):
    sp.run(['pico2wave', '-l', lang, '-w', out, text], check=True)
def esp(voice, text, out, extra=()):
    sp.run(['espeak-ng', '-v', voice, *extra, '-w', out, text], check=True)

MALE = {'ru': lambda t, o: rh('evgeniy-rus', t, o), 'en': lambda t, o: rh('evgeniy-eng', t, o),
        'es': lambda t, o: esp('mb-es4', t, o, ['-s', '150'])}
FEMALE = {'ru': lambda t, o: rh('anna', t, o), 'en': lambda t, o: pico('en-US', t, o),
          'es': lambda t, o: pico('es-ES', t, o)}
RETRO = {'ru': lambda t, o: esp('ru+robosoft', t, o, ['-s', '150', '-p', '55']),
         'en': lambda t, o: esp('en-us+robosoft', t, o, ['-s', '150', '-p', '55']),
         'es': lambda t, o: esp('es+robosoft', t, o, ['-s', '150', '-p', '55'])}

def shift(st):  # высота в полутонах, темп сохраняется
    return f'rubberband=pitch={2 ** (st / 12):.4f}'

V = {
 '1': (MALE,   f'{shift(3)},flanger=delay=1:depth=2:speed=0.5,aecho=0.8:0.5:12:0.35'),
 '2': (MALE,   f"{shift(1)},aeval='0.35*val(0)+0.65*val(0)*sin(2*PI*65*t)',aecho=0.8:0.4:8:0.3"),
 '3': (FEMALE, f'{shift(5)},chorus=0.6:0.9:40|55:0.4|0.3:0.25|0.4:2|1.3'),
 '4': (MALE,   f'{shift(-3)},aecho=0.8:0.6:40|70:0.25|0.15'),
 '5': (RETRO,  'aecho=0.8:0.5:10:0.3'),
 '6': (MALE,   f'{shift(2)},highpass=f=320,lowpass=f=3400,acrusher=bits=8:mix=0.35,aecho=0.8:0.5:25:0.3'),
}

def make(var, lang, text, out):
    base, fx = V[var]
    with tempfile.TemporaryDirectory() as d:
        w = os.path.join(d, 'a.wav'); base[lang](text, w)
        sp.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-af', fx + ',loudnorm=I=-16:TP=-1.5,aresample=48000',
                '-ac', '1', '-c:a', 'aac', '-b:a', '96k', out], check=True)

if __name__ == '__main__':
    make(*sys.argv[1:5])
