"""Pack the supplied GLB for the web, retaining rigs, clips and PBR maps."""
import io, json, struct, sys
from pathlib import Path
from PIL import Image
source=Path(sys.argv[1]);output=Path('public/assets/tt33/view.glb')
b=source.read_bytes();length=struct.unpack_from('<I',b,12)[0]
doc=json.loads(b[20:20+length]);binary=b[28+length:]
images={image['bufferView']:image for image in doc['images']}
packed=bytearray()
for index,view in enumerate(doc['bufferViews']):
 data=binary[view.get('byteOffset',0):view.get('byteOffset',0)+view['byteLength']]
 if index in images:
  im=Image.open(io.BytesIO(data));name=images[index].get('name','').lower();size=1024 if 'albedo' in name or 'basecolor' in name else 512;im.thumbnail((size,size),Image.Resampling.LANCZOS)
  out=io.BytesIO()
  # Keep normal/roughness maps lossless; compress color maps as JPEG.
  if 'albedo' in images[index].get('name','').lower() or 'basecolor' in images[index].get('name','').lower():
   im.convert('RGB').save(out,format='JPEG',quality=85,optimize=True);images[index]['mimeType']='image/jpeg'
  else: im.save(out,format='PNG',optimize=True)
  data=out.getvalue()
 view['byteOffset']=len(packed);view['byteLength']=len(data)
 packed.extend(data);packed.extend(b'\0'*(-len(packed)%4))
doc['buffers'][0]['byteLength']=len(packed)
js=json.dumps(doc,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
output.write_bytes(struct.pack('<4sII',b'glTF',2,28+len(js)+len(packed))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(packed),b'BIN\0')+packed)
print(f'{len(b)/1e6:.1f} MB -> {output.stat().st_size/1e6:.1f} MB')
