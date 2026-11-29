/* Homebase: a tiny PDF writer for the printable weekly chart (no libraries).
   Draws a landscape US Letter page with Helvetica text, lines and filled boxes. */
function chartPdf({title,sub,days,rows}){
 const W=792,H=612,M=28;const ops=[];
 const n=v=>(+v).toFixed(2);
 const rgb=h=>{const x=parseInt((h||'#111111').slice(1),16);return [(x>>16&255)/255,(x>>8&255)/255,(x&255)/255].map(n).join(' ')};
 // Helvetica takes Latin-1 text; turn curly quotes and dashes into plain ones and drop anything else unusual
 const clean=s=>String(s).replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/[–—]/g,'-').replace(/…/g,'...').replace(/[^\x20-\x7E\xA0-\xFF]/g,'');
 const esc=s=>clean(s).replace(/[\\()]/g,c=>'\\'+c);
 const width=(s,size,bold)=>clean(s).length*size*(bold?0.58:0.52); // close enough for wrapping
 const text=(x,y,s,size,{bold=false,color='#111111'}={})=>ops.push(`BT /${bold?'F2':'F1'} ${n(size)} Tf ${rgb(color)} rg ${n(x)} ${n(y)} Td (${esc(s)}) Tj ET`);
 const rect=(x,y,w,h,{fill,stroke,lw=0.6}={})=>ops.push(`${lw} w ${fill?rgb(fill)+' rg ':''}${stroke?rgb(stroke)+' RG ':''}${n(x)} ${n(y)} ${n(w)} ${n(h)} re ${fill&&stroke?'B':fill?'f':'S'}`);
 const wrap=(s,size,maxW)=>{const words=clean(s).split(/\s+/),lines=[];let cur='';for(const w of words){const t=cur?cur+' '+w:w;if(width(t,size)<=maxW||!cur)cur=t;else{lines.push(cur);cur=w}}if(cur)lines.push(cur);return lines};
 text(M,H-M-14,title,18,{bold:true});text(M,H-M-30,sub,9,{color:'#666666'});
 const top=H-M-44,nameW=92,colW=(W-2*M-nameW)/7,headH=22;
 const bodyH=top-headH-M-14,rowH=Math.max(40,bodyH/Math.max(1,rows.length));
 // pick a font size that fits the busiest cell
 let size=9;
 for(;size>5.5;size-=0.5){const lh=size*1.25;if(rows.every(r=>r.cells.every(c=>c.reduce((t,x)=>t+wrap(x,size,colW-18).length*lh+2,6)<=rowH)))break}
 const lh=size*1.25;
 rect(M,top-headH,W-2*M,headH,{fill:'#F1EFE9'});
 days.forEach((d,i)=>text(M+nameW+i*colW+6,top-headH+7,d,9,{bold:true}));
 rows.forEach((r,ri)=>{const y0=top-headH-(ri+1)*rowH;
  rect(M,y0,4,rowH,{fill:r.color});
  wrap(r.name,10,nameW-14).forEach((l,i)=>text(M+10,y0+rowH-15-i*12,l,10,{bold:true,color:r.color}));
  r.cells.forEach((items,ci)=>{let y=y0+rowH-6-size;const x=M+nameW+ci*colW+6;
   for(const it of items){const ls=wrap(it,size,colW-18);if(y-(ls.length-1)*lh<y0+3)break;
    rect(x,y-1,size*0.85,size*0.85,{stroke:'#555555',lw:0.7});
    ls.forEach((l,i)=>text(x+size*0.85+4,y-i*lh,l,size));y-=ls.length*lh+2}});
 });
 // grid
 for(let i=0;i<=rows.length;i++){const y=top-headH-i*rowH;ops.push(`0.6 w ${rgb('#BBBBBB')} RG ${n(M)} ${n(y)} m ${n(W-M)} ${n(y)} l S`)}
 for(let i=0;i<=7;i++){const x=M+nameW+i*colW;ops.push(`0.6 w ${rgb('#BBBBBB')} RG ${n(x)} ${n(top)} m ${n(x)} ${n(top-headH-rows.length*rowH)} l S`)}
 rect(M,top-headH-rows.length*rowH,W-2*M,headH+rows.length*rowH,{stroke:'#888888',lw:0.8});
 text(M,M-8,'Homebase - tick each chore when it is done',8,{color:'#888888'});
 const stream=ops.join('\n');
 const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>`,
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
  `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`];
 let out='%PDF-1.4\n';const offs=[];
 objs.forEach((o,i)=>{offs.push(out.length);out+=`${i+1} 0 obj\n${o}\nendobj\n`});
 const x=out.length;out+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`+offs.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${objs.length+1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
 const bytes=new Uint8Array(out.length);for(let i=0;i<out.length;i++)bytes[i]=out.charCodeAt(i)&255;
 return new Blob([bytes],{type:'application/pdf'})}
