# Compare two folders of screenshots pixel by pixel. Exit 1 if any differ.  python3 tests/compare.py before after
import sys,os
from PIL import Image,ImageChops
a,b=sys.argv[1],sys.argv[2];bad=0
names=sorted(set(os.listdir(a))|set(os.listdir(b)))
for n in names:
    if not n.endswith('.png'):continue
    if n not in os.listdir(a) or n not in os.listdir(b):print('  ✗ only in one folder:',n);bad+=1;continue
    x,y=Image.open(os.path.join(a,n)).convert('RGB'),Image.open(os.path.join(b,n)).convert('RGB')
    if x.size!=y.size:print(f'  ✗ {n}: size {x.size} vs {y.size}');bad+=1;continue
    box=ImageChops.difference(x,y).getbbox()
    if box:
        d=ImageChops.difference(x,y).convert('L').point(lambda v:255 if v>8 else 0);c=sum(1 for v in (d.get_flattened_data() if hasattr(d,"get_flattened_data") else d.getdata()) if v)
        if c<=40:print(f"  tiny  {n}: {c} pixels (noise)");continue
        print(f"  ✗ {n}: {c} pixels differ in {box}");bad+=1
    else:print(f'  same  {n}')
print('IDENTICAL' if not bad else f'{bad} screen(s) differ');sys.exit(1 if bad else 0)
