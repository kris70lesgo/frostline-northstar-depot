"""Install both modular packs with shared browser textures and complete inventories."""
import json,shutil,sys
from pathlib import Path
from PIL import Image
source=Path('source-assets/environments');output=Path('public/assets/experimental')
sci=source/'scifi';dst=output/'scifi'
for p in (sci/'glTF').rglob('*'):
 if not p.is_file():continue
 target=dst/p.relative_to(sci/'glTF');target.parent.mkdir(parents=True,exist_ok=True)
 if p.suffix=='.gltf':
  doc=json.loads(p.read_text())
  for buffer in doc.get('buffers',[]):
   if not (p.parent/buffer['uri']).exists():
    candidate=p.with_suffix('.bin')
    if not candidate.exists():raise FileNotFoundError(p)
    buffer['uri']=candidate.name
  for image in doc.get('images',[]):
   name=Path(image['uri']).name
   if not (sci/'Textures'/name).exists():raise FileNotFoundError(name)
   image['uri']='../textures/'+name
  target.write_text(json.dumps(doc,separators=(',',':')))
 else:shutil.copy2(p,target)
(dst/'textures').mkdir(exist_ok=True)
for p in (sci/'Textures').glob('*.png'):
 im=Image.open(p);limit=1024 if 'BaseColor' in p.name else 512;im.thumbnail((limit,limit),Image.Resampling.LANCZOS)
 im.save(dst/'textures'/p.name,optimize=True)
shutil.copy2(sci/'License_Standard.txt',dst/'LICENSE.txt')
for p in (source/'town').glob('*.glb'):shutil.copy2(p,output/'town'/p.name)
print('Installed sci-fi and town packs; shared sci-fi textures optimized to 512/1024px.')
