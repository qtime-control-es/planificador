import sys, json, torch, torchaudio
from chatterbox.mtl_tts import ChatterboxMultilingualTTS
torch.set_num_threads(8)
ref, jobs = sys.argv[1], json.load(open(sys.argv[2]))
m = ChatterboxMultilingualTTS.from_pretrained(device='cpu')
for j in jobs:
    torch.manual_seed(j.get('seed', 1))
    w = m.generate(j['text'], language_id=j['lang'], audio_prompt_path=ref,
                   exaggeration=j.get('exag', .5), cfg_weight=j.get('cfg', .5), temperature=j.get('temp', .8))
    torchaudio.save(j['out'], w, m.sr); print('ok', j['out'], flush=True)
