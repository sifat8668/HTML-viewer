const fs=require('fs');const {JSDOM}=require('jsdom');const w=new JSDOM().window;global.DOMParser=w.DOMParser;global.XMLSerializer=w.XMLSerializer;
const _html=require('fs').readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');const _sl=(a,b)=>_html.slice(_html.indexOf(a),_html.indexOf(b));const MD_SRC=_sl('const MD=(()=>{','/*exp*/'),EXP_SRC=_sl('/*exp*/','/*end-exp*/'),COL_SRC=_sl('/*col*/','/*end-col*/');const MD=eval(MD_SRC+';MD');const EXP=eval(MD_SRC+EXP_SRC+';EXP');const OUT=require('path').join(require('os').tmpdir(),'hv-export-test');fs.mkdirSync(OUT,{recursive:true});
const sample=`---
title: Export test
---
# Export test

A paragraph with **bold**, _italic_, ~~strike~~, \`code\`, a [link](https://example.com/a?b=1&c=2) and Bengali: আমি বাংলায় লিখি। Emoji :rocket:.

## Lists

- one
  - nested **bold**
  - nested two
- two

3. third
4. fourth

- [x] done
- [ ] todo

> A quote
> over two lines

> [!WARNING]
> Careful here

| Name | Qty | Note |
|:-----|----:|:----:|
| Apple | 3 | ok |
| Pear | 12 | fine |

\`\`\`js
const a = 1 < 2 && "x";
\`\`\`

---

Math $E=mc^2$ inline and

$$\\frac{a}{b}$$

\`\`\`mermaid
graph TD
 A-->B
\`\`\`

Footnote[^1] here.

[^1]: The note.

Term
: Definition text

<details><summary>More</summary>

Hidden **text**

</details>
`;
(async()=>{
 const t=Date.now();const d=await (await EXP.docx(sample,'Export test')).arrayBuffer();fs.writeFileSync(OUT+'/t.docx',Buffer.from(d));
 fs.writeFileSync(OUT+'/t.epub',Buffer.from(await (await EXP.epub(sample,'Export test')).arrayBuffer()));
 fs.writeFileSync(OUT+'/t.rtf',Buffer.from(await (await EXP.rtf(sample,'Export test')).arrayBuffer()));
 fs.writeFileSync(OUT+'/empty.docx',Buffer.from(await (await EXP.docx('','')).arrayBuffer()));fs.writeFileSync(OUT+'/empty.epub',Buffer.from(await (await EXP.epub('','x')).arrayBuffer()));fs.writeFileSync(OUT+'/empty.rtf',Buffer.from(await (await EXP.rtf('','')).arrayBuffer()));

 // pictures kept inside the text: PNG, JPEG, GIF, WebP (redrawn as PNG by the browser), a repeated picture, a sized picture and a remote one
 const PIC={png:'iVBORw0KGgoAAAANSUhEUgAAADAAAAAYCAIAAAAzn+mLAAAAPklEQVR4nO3OQREAIBDDQEBIZSESJcg6Cfn0mRWQyf7Jarh5lc6pVIocIg4Rh4hDxCHiEHGIOEQcIg4Rh8gA/10CUh8BgJQAAAAASUVORK5CYII=',jpeg:'/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAoHBwgHBgoICAgLCgoLDhgQDg0NDh0VFhEYIx8lJCIfIiEmKzcvJik0KSEiMEExNDk7Pj4+JS5ESUM8SDc9Pjv/2wBDAQoLCw4NDhwQEBw7KCIoOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozv/wAARCAAoACgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDFooorzz5UKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigD/2Q==',gif:'R0lGODdhEAAQAIAAAAAAAAAAACwAAAAAEAAQAEAIHQABCBxIsKDBgwgTKlzIsKHDhxAjSpxIsaLFgQEBADs=',webp:'UklGRkYAAABXRUJQVlA4IDoAAADQAgCdASogABAAPm0skUWkIqGYBABABsSgB2AAEiiAAP7xcg//+7zf/bzf/bzf8NH/+drYYgngAAAA'};
 const pm='# Pictures\n\nA PNG ![red and blue](data:image/png;base64,'+PIC.png+') and a JPEG ![green square](data:image/jpeg;base64,'+PIC.jpeg+') in a line.\n\n![a gif](data:image/gif;base64,'+PIC.gif+')\n\n![a webp](data:image/webp;base64,'+PIC.webp+')\n\nThe PNG again: ![red and blue](data:image/png;base64,'+PIC.png+')\n\n<div align=\"center\"><figure><img src=\"data:image/png;base64,'+PIC.png+'\" alt=\"sized\" width=\"50%\"><figcaption>A caption</figcaption></figure></div>\n\n![remote](https://example.com/not-fetched.png)\n\nEnd.\n';
 fs.writeFileSync(OUT+'/pics.md',pm);
 fs.writeFileSync(OUT+'/pics.docx',Buffer.from(await (await EXP.docx(pm,'Pictures')).arrayBuffer()));
 fs.writeFileSync(OUT+'/pics.epub',Buffer.from(await (await EXP.epub(pm,'Pictures')).arrayBuffer()));
 fs.writeFileSync(OUT+'/pics.rtf',Buffer.from(await (await EXP.rtf(pm,'Pictures')).arrayBuffer()));
 // two H1 chapters
 fs.writeFileSync(OUT+'/two.epub',Buffer.from(await (await EXP.epub('# One\n\ntext\n\n## Sub\n\nmore\n\n# Two\n\nend\n','Two chapters')).arrayBuffer()));
 let big='';for(let i=0;i<3000;i++)big+='## H'+i+'\n\nText **b** [l](https://x.y) `c`\n\n- a\n- b\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n';
 const t2=Date.now();fs.writeFileSync(OUT+'/big.docx',Buffer.from(await (await EXP.docx(big,'big')).arrayBuffer()));const a=Date.now()-t2;
 const t3=Date.now();fs.writeFileSync(OUT+'/big.epub',Buffer.from(await (await EXP.epub(big,'big')).arrayBuffer()));const b=Date.now()-t3;
 const t4=Date.now();fs.writeFileSync(OUT+'/big.rtf',Buffer.from(await (await EXP.rtf(big,'big')).arrayBuffer()));const c=Date.now()-t4;
 console.log('files written to '+OUT+'; run: python3 validate-exports.py '+OUT);console.log('generated; big (0.4 MB md) docx',a,'ms, epub',b,'ms, rtf',c,'ms');
})().catch(e=>console.log('ERR',e.stack))
