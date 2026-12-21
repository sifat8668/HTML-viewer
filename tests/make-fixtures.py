# Makes a Word file and some zip files with independent libraries (python-docx and zipfile) for the import tests.
# Usage: python3 make-fixtures.py [folder]      (needs: pip install python-docx)
import sys,os,zipfile,struct,io,tempfile
D=sys.argv[1] if len(sys.argv)>1 else os.path.join(tempfile.gettempdir(),'hv-fixtures')
os.makedirs(D,exist_ok=True)
import docx
d=docx.Document();d.add_heading('Report title',1);d.add_heading('Part two',2)
p=d.add_paragraph('Plain ');r=p.add_run('bold');r.bold=True;p.add_run(' and ');r=p.add_run('italic');r.italic=True;p.add_run(' text.')
d.add_paragraph('first bullet',style='List Bullet');d.add_paragraph('second bullet',style='List Bullet');d.add_paragraph('step one',style='List Number');d.add_paragraph('step two',style='List Number')
t=d.add_table(rows=2,cols=2);t.cell(0,0).text='Name';t.cell(0,1).text='Qty';t.cell(1,0).text='Apple';t.cell(1,1).text='3'
d.add_paragraph('Bengali: আমি বাংলায় লিখি')
d.save(os.path.join(D,'py.docx'))
z=zipfile.ZipFile(os.path.join(D,'py.zip'),'w',zipfile.ZIP_DEFLATED)
z.writestr('notes/a.md','# A\n'*50);z.writestr('b.html','<p>b</p>');z.writestr('../evil.txt','x');z.writestr('/abs.txt','x');z.writestr('dir/','');z.writestr('stored.txt','hello');z.writestr('c.css','a{}')
z.close()
buf=io.BytesIO();zz=zipfile.ZipFile(buf,'w',zipfile.ZIP_DEFLATED);zz.writestr('bomb.txt',b'\0'*20_000_000);zz.close()
b=bytearray(buf.getvalue());i=b.index(b'PK\x01\x02');struct.pack_into('<I',b,i+24,100)
open(os.path.join(D,'bomb.zip'),'wb').write(b)
print('fixtures in',D)
