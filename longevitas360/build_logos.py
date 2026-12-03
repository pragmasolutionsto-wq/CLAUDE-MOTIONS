"""Genera logoData.ts dai tracciati SVG (LV ridisegnato a mano, Habitat vettorializzato con potrace)."""
import re, os
D = os.path.dirname(os.path.abspath(__file__))
def read(name):
    s = open(os.path.join(D, 'public', name)).read()
    vb = re.search(r'viewBox="([^"]+)"', s).group(1)
    paths = re.findall(r'<path[^>]*\sd="([^"]+)"', s)
    circles = re.findall(r'<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"', s)
    for cx, cy, r in circles:
        cx, cy, r = float(cx), float(cy), float(r)
        paths.append(f'M{cx-r} {cy} a{r} {r} 0 1 0 {2*r} 0 a{r} {r} 0 1 0 {-2*r} 0Z')
    return vb, [re.sub(r'\s+', ' ', p).strip() for p in paths]
lv_vb, lv = read('lv_clean.svg')
hb_vb, hb = read('habitat_mark.svg')
with open(os.path.join(D, 'logoData.ts'), 'w') as f:
    f.write('// generato da build_logos.py\n')
    f.write(f'export const LV_VB = {lv_vb!r};\nexport const LV_PATHS: string[] = {lv!r};\n')
    f.write(f'export const HB_VB = {hb_vb!r};\nexport const HB_PATHS: string[] = {hb!r};\n')
print(len(lv), len(hb))
