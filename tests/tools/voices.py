#!/usr/bin/env python3
# Robot phrases (Russian) rendered offline with RHVoice (aleksandr-hq),
# raised to the robots' pitch with a light metallic echo. Output: m/voice-<id>.mp4
# Usage: python3 tests/tools/voices.py   (needs rhvoice rhvoice-russian ffmpeg)
import subprocess,os,tempfile
PHRASES={
 'plan':'Подбираем место для вещей. Крупные вещи — первыми.',
 'start':'Начинаем погрузку!',
 'fitmaster':'Всё влезло! Рено Мастер подходит. Можно бронировать.',
 'fittrafic':'Всё влезло! Рено Трафик подходит. Можно бронировать.',
 'outside':'Не всё влезло. То, что не поместилось, стоит у машины, красным. Уберите часть вещей или возьмите два рейса.',
 'overload':'Перегруз! Уберите что-то тяжёлое или возьмите два рейса.',
 'axle':'Перегружена ось. Уберите часть тяжёлых вещей.',
 'toobig':'Эта вещь не помещается в машину. Проверьте размеры и вес в разделе «Мой груз».',
 'trips':'Всё за один рейс не влезает. Уберите часть вещей или возьмите несколько рейсов.',
 'leave':'Всё загрузили! Садимся в машину и едем.',
 'gone':'Готово! Машина уехала с вашими вещами. Бронируйте, или верните машину, если хотите что-то поменять.',
 'back':'Машина вернулась. Можно поменять вещи.',
 'carry':'Несём!',
 'heavy2':'Это тяжёлое, несём вдвоём.',
 'pile':'Вещи у машины. Сейчас всё загрузим.',
 'sk0':'Мы не ожидали столько вещей!','sk1':'Ого, сколько вещей!','sk2':'Так, дай подумать...',
 'sk3':'Сначала измерим...','sk4':'Сюда... нет, лучше туда...','sk5':'Придумал!','sk6':'Секунду...',
 'sk8':'Диван сюда... нет, лучше туда...',
}
root=os.path.join(os.path.dirname(__file__),'..','..','m')
for key,text in PHRASES.items():
 with tempfile.TemporaryDirectory() as d:
  raw=os.path.join(d,'r.wav')
  subprocess.run(['RHVoice-test','-p','aleksandr-hq','-r','105','-o',raw],input=text.encode(),check=True,capture_output=True)
  out=os.path.join(root,'voice-'+key+'.mp4')
  subprocess.run(['ffmpeg','-loglevel','error','-y','-i',raw,'-af',
   'asetrate=24000*1.14,aresample=48000,atempo=0.93,aecho=0.8:0.5:9:0.22,highpass=f=120,loudnorm=I=-16:TP=-1.5',
   '-ac','1','-c:a','aac','-b:a','96k',out],check=True)
  print(key,os.path.getsize(out))
