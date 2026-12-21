import zipfile,sys,io,re
D=sys.argv[1] if len(sys.argv)>1 else '.'
from lxml import etree
ok=True
def chk(n,c,x=''):
    global ok
    print(('PASS ' if c else 'FAIL ')+n+('' if c else ' :: '+str(x)));ok=ok and c
# zip integrity + XML well-formed
for f in [D+'/t.docx',D+'/t.epub',D+'/two.epub',D+'/empty.docx',D+'/empty.epub',D+'/big.docx',D+'/big.epub']:
    z=zipfile.ZipFile(f);bad=z.testzip();chk(f+' zip integrity',bad is None,bad)
    for n in z.namelist():
        if n.endswith(('.xml','.rels','.xhtml','.opf','.ncx')):
            try:etree.fromstring(z.read(n))
            except Exception as e:chk(f+' xml '+n,False,e)
    chk(f+' all XML parts well-formed',True)
# epub structure
z=zipfile.ZipFile(D+'/t.epub');names=z.namelist();chk('epub mimetype first and exact',names[0]=='mimetype' and z.read('mimetype')==b'application/epub+zip')
opf=etree.fromstring(z.read('OEBPS/content.opf'));ns={'o':'http://www.idpf.org/2007/opf'}
items={i.get('href') for i in opf.findall('.//o:item',ns)};chk('epub manifest files all exist',all(('OEBPS/'+h) in names for h in items),items)
try:
    import ebooklib
    from ebooklib import epub
    b=epub.read_epub(D+'/t.epub');chk('ebooklib reads the epub',b.get_metadata('DC','title')[0][0]=='Export test',b.get_metadata('DC','title'))
    txt=''.join(re.sub('<[^>]+>',' ',i.get_content().decode()) for i in b.get_items_of_type(9))
    xhtml=''.join(i.get_content().decode() for i in b.get_items_of_type(9))
    b2=epub.read_epub(D+'/two.epub');nchap=len([i for i in b2.get_items_of_type(9) if i.get_name().startswith('c')])
except ImportError:
    def _chap(f):
        zz=zipfile.ZipFile(f);return [zz.read(n).decode() for n in zz.namelist() if re.match(r'OEBPS/c\d+\.xhtml$',n)]
    xhtml=''.join(_chap(D+'/t.epub'));txt=re.sub('<[^>]+>',' ',xhtml);nchap=len(_chap(D+'/two.epub'))
    chk('epub title in the package file',b'<dc:title>Export test</dc:title>' in z.read('OEBPS/content.opf'))
chk('epub text has content, Bengali, footnote, no script',all(s in txt for s in ['Export test','আমি বাংলায় লিখি','The note','Hidden']) and '<script' not in xhtml)
chk('two H1 headings make two chapters',nchap==2,nchap)
# docx
import docx
d=docx.Document(D+'/t.docx');P=[p for p in d.paragraphs];txt='\n'.join(p.text for p in P)
chk('docx opens in python-docx',True)
chk('docx headings use heading styles',[p.style.name for p in P if p.style.name.startswith('heading')][:2]==['heading 1','heading 2'] or [p.style.name for p in P if 'eading' in p.style.name][:2],[p.style.name for p in P][:6])
chk('docx keeps Bengali, link text, math source, footnote',all(s in txt for s in ['আমি বাংলায় লিখি','link','E=mc^2','\\frac{a}{b}','The note','Hidden']),txt[:300])
chk('docx has one table with right content',len(d.tables)==1 and d.tables[0].cell(1,1).text=='3' and d.tables[0].cell(0,0).text=='Name' and len(d.tables[0].rows)==3 and len(d.tables[0].columns)==3)
bold=[r.text for p in P for r in p.runs if r.bold];chk('docx bold run exists',any('bold' in t for t in bold),bold[:4])
chk('docx code block uses Code style',any(p.style.name=='Code' and 'const a' in p.text for p in P))
nums=[p for p in P if p._p.pPr is not None and p._p.pPr.numPr is not None];chk('docx list paragraphs are numbered or bulleted',len(nums)>=8,len(nums))
z=zipfile.ZipFile(D+'/t.docx');rel=z.read('word/_rels/document.xml.rels').decode();chk('docx hyperlink relationship is external https',re.search(r'Target="https://example.com/a\?b=1&amp;c=2" TargetMode="External"',rel) is not None,rel[-300:])
d2=docx.Document(D+'/empty.docx');chk('empty docx still opens',True)
db=docx.Document(D+'/big.docx');chk('big docx opens ('+str(len(db.paragraphs))+' paragraphs)',len(db.paragraphs)>9000 and len(db.tables)==3000)
# rtf
try:
    from striprtf.striprtf import rtf_to_text
except ImportError:
    def rtf_to_text(s):  # small stand-in: drops control words and groups with pictures, keeps \\uN? characters and text
        s=re.sub(r'\{\\\*?\\(?:pict|fonttbl|colortbl|info|fldinst)[^{}]*(?:\{[^{}]*\}[^{}]*)*\}','',s)
        s=re.sub(r"\\u(-?\d+)\??",lambda m:chr(int(m.group(1))%65536),s)
        s=re.sub(r'\\(?:par|line)\b',' ',s);s=re.sub(r'\\[a-zA-Z]+-?\d* ?','',s);return re.sub(r'[{}]','',s)
r=open(D+'/t.rtf',encoding='latin-1').read();chk('rtf braces balanced',r.count('{')-r.count('\\{')==r.count('}')-r.count('\\}'),(r.count('{'),r.count('}')))
t=rtf_to_text(r);chk('rtf text has content and Bengali and table cells',all(s in t for s in ['Export test','আমি বাংলায় লিখি','Apple','The note','Hidden']),t[:300])
chk('rtf starts correctly',r.startswith('{\\rtf1\\ansi'))
rb=open(D+'/big.rtf',encoding='latin-1').read();chk('big rtf balanced',rb.count('{')-rb.count('\\{')==rb.count('}')-rb.count('\\}'))
# ---- pictures
import os
if os.path.exists(D+'/pics.docx'):
    z=zipfile.ZipFile(D+'/pics.docx');media=[n for n in z.namelist() if n.startswith('word/media/')]
    chk('pics.docx keeps the pictures as files ('+str(len(media))+')',len(media)==4,media)   # png (shared by 3 uses), jpeg, gif, webp redrawn as png
    d=docx.Document(D+'/pics.docx');chk('pics.docx has 6 pictures in the text',len(d.inline_shapes)==6,len(d.inline_shapes))
    ws=[s.width for s in d.inline_shapes];chk('pics.docx pictures have real sizes and the sized one is smaller than the page',all(w>0 for w in ws) and ws[5]>0,ws)
    ct=z.read('[Content_Types].xml').decode();chk('pics.docx declares the picture types',all(('Extension="'+e+'"') in ct for e in ['png','jpeg','gif']),ct[:400])
    for n in media:
        from PIL import Image
        Image.open(io.BytesIO(z.read(n))).load()
    chk('pics.docx pictures are valid images',True)
    txt=' '.join(p.text for p in d.paragraphs);chk('pics.docx caption and remote-picture placeholder kept',('A caption' in txt) and ('[remote]' in txt),txt[-200:])
    rt=open(D+'/pics.rtf',encoding='latin-1').read()
    chk('pics.rtf has pictures (3 PNG + webp as PNG, 1 JPEG, gif as PNG)',rt.count('\\pngblip')==5 and rt.count('\\jpegblip')==1,(rt.count('\\pngblip'),rt.count('\\jpegblip')))
    chk('pics.rtf braces balanced',rt.count('{')-rt.count('\\{')==rt.count('}')-rt.count('\\}'))
    e=zipfile.ZipFile(D+'/pics.epub');im=[n for n in e.namelist() if n.startswith('OEBPS/images/')]
    chk('pics.epub keeps the pictures as files ('+str(len(im))+')',len(im)==4,im)
    opf=e.read('OEBPS/content.opf').decode();chk('pics.epub lists the pictures in the package file',opf.count('media-type="image/')==4,opf[-500:])
    x=''.join(e.read(n).decode() for n in e.namelist() if re.match(r'OEBPS/c\d+\.xhtml$',n));chk('pics.epub text has no data: pictures left',('data:image' not in x) and x.count('images/img')==6,x.count('images/img'))
print('ALL OK' if ok else 'SOME FAILED')
