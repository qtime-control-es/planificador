import sys, json, torch, torchaudio
from chatterbox.mtl_tts import ChatterboxMultilingualTTS
torch.set_num_threads(8)
jobs = json.load(open(sys.argv[1]))
m = ChatterboxMultilingualTTS.from_pretrained(device='cpu')
for j in jobs:
    torch.manual_seed(j.get('seed', 1))
    kw = {'audio_prompt_path': j['ref']} if j.get('ref') else {}
    w = m.generate(j['text'], language_id=j['lang'], exaggeration=j.get('exag', .5),
                   cfg_weight=j.get('cfg', .5), temperature=j.get('temp', .8), **kw)
    torchaudio.save(j['out'], w, m.sr); print('ok', j['out'], flush=True)
