"""Extract embedded demo reference images/textures without executing the Windows demo."""
import struct,io,json,sys
from pathlib import Path
from PIL import Image
b=Path(sys.argv[1]).read_bytes();base=b.rfind(b'GDPC',0,len(b)-4)
# Embedded pack footer stores its length immediately before the trailing magic.
pack_size=struct.unpack_from('<Q',b,len(b)-12)[0];base=len(b)-12-pack_size
assert b[base:base+4]==b'GDPC'
version=struct.unpack_from('<I',b,base+4)[0];assert version==4
file_base=struct.unpack_from('<Q',b,base+24)[0];pos=base+struct.unpack_from('<Q',b,base+32)[0]
count=struct.unpack_from('<I',b,pos)[0];pos+=4
entries=[]
for _ in range(count):
 n=struct.unpack_from('<I',b,pos)[0];pos+=4;name=b[pos:pos+n].rstrip(b'\0').decode();pos+=n
 off,size=struct.unpack_from('<QQ',b,pos);pos+=36
 entries.append((name,base+file_base+off,size))
for name,off,size in entries:
 if not name.endswith('.ctex'):continue
 label=Path(name).name.split('.png-')[0].split('.jpg-')[0]
 if label.startswith('TT33_') or label.endswith('_ao') or label in ['vfx_muzzle_flash','vfx_smoke_puff','vfx_spark']:continue
 data=b[off:off+size];i=data.find(b'RIFF');assert i>=0,name
 length=struct.unpack_from('<I',data,i+4)[0]+8
 image=Image.open(io.BytesIO(data[i:i+length]));image.thumbnail((1280,720) if label.startswith('0') else (1024,1024))
 output=Path('tmp/range' if label.startswith('0') else 'public/assets/range')/(label+'.webp')
 image.save(output,format='WEBP',quality=88,method=6)
 print(output)
Path('source-assets/range/inventory.json').write_text(json.dumps([e[0] for e in entries],indent=2))
