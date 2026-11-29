import zipfile,re,sys,xml.etree.ElementTree as ET,json
ns='{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
def rows(fn):
  z=zipfile.ZipFile(fn);ss=[]
  if 'xl/sharedStrings.xml' in z.namelist():
    for si in ET.fromstring(z.read('xl/sharedStrings.xml')): ss.append(''.join(t.text or '' for t in si.iter(ns+'t')))
  for sh in sorted(n for n in z.namelist() if re.match('xl/worksheets/sheet',n)):
    for r in ET.fromstring(z.read(sh)).iter(ns+'row'):
      o={}
      for c in r.iter(ns+'c'):
        v=c.find(ns+'v');t=c.get('t');x=''.join(q.text or '' for q in c.iter(ns+'t')) if t=='inlineStr' else (ss[int(v.text)] if t=='s' and v is not None else (v.text if v is not None else ''))
        o[re.match('[A-Z]+',c.get('r')).group()]=x
      yield sh,o
if __name__=='__main__':
  for y in (2000,2005,2010,2016,2020,2025):
    n=0
    for sh,o in rows(f'xl/{y}.xlsx'):
      n+=1
      if n<=6: print(y,sh,list(o.items())[:34])
    print(y,'radku',n)
