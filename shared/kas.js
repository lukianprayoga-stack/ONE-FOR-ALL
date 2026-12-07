/* Modul bersama OFA Hub & Store Head Kit — satu kode untuk dua aplikasi.
   Perbedaan antar-aplikasi (nama aplikasi di cetakan, tempat penyimpanan, koneksi server,
   PIN, catatan aktivitas) diambil dari objek host H yang disiapkan masing-masing aplikasi. */
/* ====== REKAP KAS (laporan pengeluaran kas bulanan, siap tanda tangan) ====== */
(window.SHKMOD=window.SHKMOD||{}).kas=function(ST,BIG,stSave,H){
 const APP=H.app||'Store Head Kit';
 const box=document.getElementById('kas');if(!box)return;
 const $id=i=>document.getElementById(i);
 const CK=H.key('kas'),KS=H.store('kas');
 const nf=v=>Math.round(Number(v)||0).toLocaleString('id-ID'),rp=v=>'Rp'+nf(v);
 const BULAN=['JANUARI','FEBRUARI','MARET','APRIL','MEI','JUNI','JULI','AGUSTUS','SEPTEMBER','OKTOBER','NOVEMBER','DESEMBER'];
 const cap=s=>String(s||'').toLowerCase().replace(/(^|\s)\S/g,m=>m.toUpperCase());
 const DEF={store:'',holder:'',acct:'',loc:'',t1:'Store Head',n1:'',t2:'Head of Branch',n2:'',file:'REKAP PENGELUARAN KAS'};
 const cfg=()=>Object.assign({},DEF,H.conf('kasCfg')||{});
 let rep=null;try{rep=JSON.parse(KS.getItem(CK)||'null')}catch(e){rep=null}

 /* ---------- baca file PettyCash dari sistem ---------- */
 function loadXlsx(){
  if(window.XLSX)return Promise.resolve();
  return new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';s.onload=ok;s.onerror=()=>no(new Error('Pembaca Excel gagal dimuat. Periksa koneksi.'));document.head.appendChild(s)});
 }
 const norm=v=>String(v==null?'':v).toLowerCase().replace(/[^a-z0-9]/g,'');
 function money(v){
  if(typeof v==='number')return v;
  let s=String(v==null?'':v).trim().replace(/rp|\s/gi,'');if(!s)return 0;
  if(/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s))s=s.replace(/\./g,'').replace(',','.');else s=s.replace(/,/g,'');
  const n=Number(s.replace(/[^\d.-]/g,''));return isFinite(n)?n:0;
 }
 // tanggal -> [y,m,d,h,mi,s]
 function when(v){
  if(v instanceof Date&&!isNaN(v))return [v.getFullYear(),v.getMonth()+1,v.getDate(),v.getHours(),v.getMinutes(),v.getSeconds()];
  if(typeof v==='number'&&v>20000&&v<80000){const d=new Date(Math.round((v-25569)*864e5));return [d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate(),d.getUTCHours(),d.getUTCMinutes(),d.getUTCSeconds()]}
  const s=String(v==null?'':v).trim();let m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  if(m)return [+m[1],+m[2],+m[3],+(m[4]||0),+(m[5]||0),+(m[6]||0)];
  m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  if(m)return [+m[3],+m[2],+m[1],+(m[4]||0),+(m[5]||0),+(m[6]||0)];
  return null;
 }
 const p2=n=>('0'+n).slice(-2);
 const wtxt=w=>w?w[0]+'-'+p2(w[1])+'-'+p2(w[2])+' '+p2(w[3])+':'+p2(w[4])+':'+p2(w[5]):'';
 async function parse(file){
  await loadXlsx();
  const wb=XLSX.read(await file.arrayBuffer(),{type:'array',cellDates:false});
  for(const name of wb.SheetNames){
   const rows=XLSX.utils.sheet_to_json(wb.Sheets[name],{header:1,raw:true,defval:''});
   let hi=-1,h=null;
   for(let i=0;i<Math.min(15,rows.length);i++){const n=(rows[i]||[]).map(norm);if(n.includes('idcode')&&(n.includes('credit')||n.includes('debit'))){hi=i;h=n;break}}
   if(hi<0)continue;
   const ix=k=>h.indexOf(k),c={no:ix('idcode'),loc:ix('locationcode'),dr:ix('debit'),cr:ix('credit'),bal:ix('balance'),gl:h.findIndex(x=>x.startsWith('costitem')),st:ix('status'),rem:ix('remarks'),at:ix('createdat'),from:ix('fromto')};
   const out=[];
   rows.slice(hi+1).forEach(r=>{
    const no=String(r[c.no]==null?'':r[c.no]).trim();if(!no)return;
    out.push({no,loc:String(r[c.loc]==null?'':r[c.loc]).trim(),dr:money(r[c.dr]),cr:money(r[c.cr]),bal:money(r[c.bal]),gl:String(c.gl>=0?r[c.gl]:'').trim(),st:String(c.st>=0?r[c.st]:'').trim(),rem:String(r[c.rem]==null?'':r[c.rem]).replace(/\s+/g,' ').trim(),w:when(r[c.at])});
   });
   if(out.length)return {rows:out,sheet:name};
  }
  throw new Error('Kolom "ID Code", "Debit"/"Credit" tidak ditemukan. Pilih file PettyCash hasil export sistem.');
 }
 function build(parsed,fileName){
  const rows=parsed.rows.slice().sort((a,b)=>wtxt(a.w).localeCompare(wtxt(b.w))||a.no.localeCompare(b.no));
  const months={};rows.forEach(r=>{if(r.w){const k=r.w[0]+'-'+p2(r.w[1]);months[k]=(months[k]||0)+1}});
  const ym=Object.keys(months).sort((a,b)=>months[b]-months[a])[0]||'';
  const warn=[];
  const mk=Object.keys(months);if(mk.length>1)warn.push('File berisi '+mk.length+' bulan ('+mk.sort().join(', ')+'). Laporan memakai semua baris; pastikan rentang tarik datanya satu bulan.');
  const bad=rows.filter(r=>r.st&&!/^complete/i.test(r.st));if(bad.length)warn.push(bad.length+' transaksi belum "Complete": '+bad.slice(0,4).map(r=>r.no+' ('+r.st+')').join(', ')+(bad.length>4?'…':''));
  const locs=[...new Set(rows.map(r=>r.loc).filter(Boolean))];if(locs.length>1)warn.push('Ada '+locs.length+' kode lokasi: '+locs.join(', '));
  const noDate=rows.filter(r=>!r.w).length;if(noDate)warn.push(noDate+' baris tanpa tanggal.');
  const out=rows.reduce((t,r)=>t+r.cr,0),inn=rows.reduce((t,r)=>t+r.dr,0);
  const f=rows[0],l=rows[rows.length-1];
  const open=f?f.bal+f.cr-f.dr:0,close=l?l.bal:0;
  const check=Math.round(open-out+inn-close);
  if(rows.length&&Math.abs(check)>1)warn.push('Saldo tidak runtut (selisih '+rp(check)+'). Cek apakah ada transaksi yang tidak ikut ditarik.');
  const gl={};rows.forEach(r=>{if(r.cr>0){const k=r.gl||'LAINNYA';(gl[k]=gl[k]||{n:0,v:0}).n++;gl[k].v+=r.cr}});
  const y=+ym.slice(0,4),m=+ym.slice(5,7);
  const last=y?new Date(Date.UTC(y,m,0)).getUTCDate():0;
  return {ym,label:y?BULAN[m-1]+' '+y:'',from:y?ym+'-01':'',to:y?ym+'-'+p2(last):'',rows,out,inn,open,close,n:rows.length,nOut:rows.filter(r=>r.cr>0).length,
   gl:Object.keys(gl).map(k=>[k,gl[k].n,gl[k].v]).sort((a,b)=>b[2]-a[2]),warn,file:fileName,at:Date.now()};
 }

 /* ---------- penulis .xlsx (tanpa pustaka luar) ---------- */
 const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
 function crc32(u8){let c=0xFFFFFFFF;for(let i=0;i<u8.length;i++)c=CRC[(c^u8[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0}
 function zip(files){
  const enc=new TextEncoder(),parts=[],central=[];let off=0;
  const u16=v=>[v&255,(v>>>8)&255],u32=v=>[v&255,(v>>>8)&255,(v>>>16)&255,(v>>>24)&255];
  files.forEach(([name,txt])=>{
   const nm=enc.encode(name),data=enc.encode(txt),crc=crc32(data);
   const head=new Uint8Array([0x50,0x4b,3,4,...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(crc),...u32(data.length),...u32(data.length),...u16(nm.length),...u16(0)]);
   parts.push(head,nm,data);
   central.push(new Uint8Array([0x50,0x4b,1,2,...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(crc),...u32(data.length),...u32(data.length),...u16(nm.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(off)]),nm);
   off+=head.length+nm.length+data.length;
  });
  const cl=central.reduce((t,a)=>t+a.length,0);
  const end=new Uint8Array([0x50,0x4b,5,6,...u16(0),...u16(0),...u16(files.length),...u16(files.length),...u32(cl),...u32(off),...u16(0)]);
  return new Blob([...parts,...central,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
 }

 const X=s=>String(s==null?'':s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 const COL=i=>String.fromCharCode(65+i);
 const serial=w=>(Date.UTC(w[0],w[1]-1,w[2],w[3],w[4],w[5])-Date.UTC(1899,11,30))/864e5;
 // gaya sel (indeks cellXfs di styles.xml)
 const S={txt:0,bold:1,th:2,td:3,tdDate:4,tdNum:5,totL:6,totN:7,sigT:8,sigN:9,title:10,note:11,tdC:12};
 const STYLES=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy-mm-dd hh:mm:ss"/></numFmts>
<fonts count="5"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><u/><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="14"/><name val="Calibri"/><family val="2"/></font><font><i/><sz val="9"/><color rgb="FF7F7F7F"/><name val="Calibri"/><family val="2"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD9D9D9"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color auto="1"/></left><right style="thin"><color auto="1"/></right><top style="thin"><color auto="1"/></top><bottom style="thin"><color auto="1"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="13">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="top"/></xf>
<xf numFmtId="3" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"/></xf>
<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
<xf numFmtId="3" fontId="1" fillId="2" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center"/></xf>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center"/></xf>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>
</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
 // lembar kerja dari daftar baris: tiap baris {h:tinggi, c:[[kolom, nilai, gaya, rumus?]]}
 function sheetXml(o){
  const rows=o.rows.map((r,i)=>{
   if(!r)return '';
   const n=i+1,cells=(r.c||[]).map(([ci,v,s,f])=>{
    const ref=COL(ci)+n,st=s?` s="${s}"`:'';
    if(f)return `<c r="${ref}"${st}><f>${X(f)}</f><v>${Number(v)||0}</v></c>`;
    if(v===''||v==null)return `<c r="${ref}"${st}/>`;
    if(typeof v==='number')return `<c r="${ref}"${st}><v>${v}</v></c>`;
    return `<c r="${ref}"${st} t="inlineStr"><is><t xml:space="preserve">${X(v)}</t></is></c>`;
   }).join('');
   return `<row r="${n}"${r.h?` ht="${r.h}" customHeight="1"`:''}>${cells}</row>`;
  }).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${COL(o.widths.length-1)}${o.rows.length}"/><sheetViews><sheetView workbookViewId="0"${o.frozen?'':''}>${o.frozen?`<pane ySplit="${o.frozen}" topLeftCell="A${o.frozen+1}" activePane="bottomLeft" state="frozen"/>`:''}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>
<cols>${o.widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows}</sheetData>${o.merges&&o.merges.length?`<mergeCells count="${o.merges.length}">${o.merges.map(m=>`<mergeCell ref="${m}"/>`).join('')}</mergeCells>`:''}<printOptions horizontalCentered="1"/><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="0"/><headerFooter><oddFooter>&amp;L${X(o.footer||'')}&amp;RHalaman &amp;P dari &amp;N</oddFooter></headerFooter></worksheet>`;
 }
 function workbook(R){
  const c=cfg(),rows=[],merges=[];
  rows.push({c:[[0,'Nama Toko',S.txt],[1,': '+c.store,S.txt]]});
  rows.push({c:[[0,'Nama Pemegang Kas',S.txt],[1,': '+c.holder,S.txt]]});
  rows.push({c:[[0,'No. Rekening Pemegang Kas',S.txt],[1,': '+c.acct,S.txt]]});
  rows.push(null);
  rows.push({c:[[0,'Date range : '+R.from+' – '+R.to,S.txt]]});
  rows.push({c:[[0,'Location : '+c.loc,S.txt]]});
  rows.push({h:20,c:['Transaction date','Transaction no','Remarks','Opening balance','Debit','Credit'].map((t,i)=>[i,t,S.th])});
  const first=rows.length+1;
  R.rows.forEach(r=>{
   const lines=Math.max(1,Math.ceil(r.rem.length/78));
   rows.push({h:lines>1?15*lines:0,c:[[0,r.w?serial(r.w):'',r.w?S.tdDate:S.td],[1,r.no,S.td],[2,r.rem,S.td],[3,r.bal,S.tdNum],[4,r.dr||'',S.tdNum],[5,r.cr||'',S.tdNum]]});
  });
  const lastData=rows.length;
  rows.push({h:20,c:[[0,'TOTAL',S.totL],[1,'',S.totL],[2,'',S.totL],[3,'',S.totL],[4,R.inn,S.totN,`SUM(E${first}:E${lastData})`],[5,R.out,S.totN,`SUM(F${first}:F${lastData})`]]});
  merges.push(`A${rows.length}:D${rows.length}`);
  rows.push(null);rows.push(null);
  rows.push({c:[[0,c.t1,S.sigT],[3,c.t2,S.sigT]]});merges.push(`D${rows.length}:E${rows.length}`);
  const sigTop=rows.length+1;
  for(let i=0;i<4;i++)rows.push({h:22,c:[]});
  merges.push(`D${sigTop}:E${sigTop+3}`,`A${sigTop}:A${sigTop+3}`);
  rows.push({c:[[0,c.n1,S.sigN],[3,c.n2,S.sigN]]});merges.push(`D${rows.length}:E${rows.length}`);
  const title=R.label||'Rekap Kas';
  const s1=sheetXml({rows,widths:[32.43,20.29,75.86,22.14,14,14],merges,footer:'Rekap Pengeluaran Kas '+cap(title)});
  // ringkasan per akun biaya
  const r2=[],m2=[];
  r2.push({h:22,c:[[0,'RINGKASAN PENGELUARAN KAS PER AKUN — '+title,S.title]]});
  r2.push({c:[[0,c.store+' · '+R.from+' – '+R.to,S.note]]});
  r2.push(null);
  r2.push({h:20,c:[[0,'Cost Item / GL Account',S.th],[1,'Jumlah transaksi',S.th],[2,'Total (Rp)',S.th],[3,'Porsi',S.th]]});
  const f2=r2.length+1;
  R.gl.forEach(g=>r2.push({c:[[0,g[0],S.td],[1,g[1],S.tdC],[2,g[2],S.tdNum],[3,R.out?Math.round(g[2]/R.out*1000)/10+'%':'',S.tdC]]}));
  const l2=r2.length;
  r2.push({h:20,c:[[0,'TOTAL PENGELUARAN',S.totL],[1,R.nOut,S.totN,`SUM(B${f2}:B${l2})`],[2,R.out,S.totN,`SUM(C${f2}:C${l2})`],[3,'',S.totL]]});
  r2.push(null);
  r2.push({c:[[0,'Saldo awal bulan',S.td],[2,R.open,S.tdNum]]});m2.push(`A${r2.length}:B${r2.length}`);
  r2.push({c:[[0,'Penggantian / penerimaan kas (Debit)',S.td],[2,R.inn,S.tdNum]]});m2.push(`A${r2.length}:B${r2.length}`);
  r2.push({c:[[0,'Pengeluaran kas (Credit)',S.td],[2,R.out,S.tdNum]]});m2.push(`A${r2.length}:B${r2.length}`);
  r2.push({c:[[0,'Saldo akhir bulan',S.totL],[1,'',S.totL],[2,R.close,S.totN]]});m2.push(`A${r2.length}:B${r2.length}`);
  const s2=sheetXml({rows:r2,widths:[46,18,20,12],merges:m2,footer:'Ringkasan Kas '+cap(title)});
  const sn=(title.slice(0,31)||'REKAP KAS').replace(/[\\/?*\[\]:]/g,' '),q="'"+sn.replace(/'/g,"''")+"'";
  const wbx=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets><sheet name="${X(sn)}" sheetId="1" r:id="rId1"/><sheet name="Ringkasan" sheetId="2" r:id="rId2"/></sheets><definedNames><definedName name="_xlnm.Print_Area" localSheetId="0">${X(q)}!$A$1:$F$${rows.length}</definedName><definedName name="_xlnm.Print_Titles" localSheetId="0">${X(q)}!$7:$7</definedName></definedNames></workbook>`;
  return zip([
   ['[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>'],
   ['_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>'],
   ['docProps/core.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${X('Rekap Pengeluaran Kas '+title)}</dc:title><dc:creator>${APP} - dibuat oleh Lukian Prayoga</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().slice(0,19)}Z</dcterms:created></cp:coreProperties>`],
   ['xl/workbook.xml',wbx],
   ['xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
   ['xl/styles.xml',STYLES],
   ['xl/worksheets/sheet1.xml',s1],
   ['xl/worksheets/sheet2.xml',s2]
  ]);
 }
 function download(R){
  const blob=workbook(R),name=(cfg().file+' - '+(R.label||'KAS')).replace(/[\\/:*?"<>|]+/g,' ')+'.xlsx';
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);
  if(window.ofaToast)window.ofaToast('Excel diunduh: '+name);
  return name;
 }

 /* ---------- PDF rekap kas (siap cetak & tanda tangan) ---------- */
 function pdf(R){
  const c=cfg(),E=esc,title=R.label||'Rekap Kas',BL=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  const tg=w=>w?w[2]+' '+BL[w[1]-1]+' '+String(w[0]).slice(2)+' <span>'+p2(w[3])+':'+p2(w[4])+'</span>':'-';
  const dt=s=>{const p=String(s||'').split('-').map(Number);return p[0]?p[2]+' '+cap(BULAN[p[1]-1])+' '+p[0]:'-'};
  const n0=v=>v?nf(v):'';
  const rows=R.rows.map((r,i)=>`<tr${r.dr?' class="in"':''}><td class="c">${i+1}</td><td class="c nw">${tg(r.w)}</td><td class="c sm">${E(r.no)}</td><td>${E(r.rem||'-')}${r.gl?` <span>· ${E(cap(r.gl))}</span>`:''}${r.st&&!/^complete/i.test(r.st)?` <b class="wr">${E(r.st)}</b>`:''}</td><td class="r">${nf(r.bal)}</td><td class="r">${n0(r.dr)}</td><td class="r">${n0(r.cr)}</td></tr>`).join('');
  const glr=R.gl.map(g=>`<tr><td>${E(cap(g[0]))}</td><td class="c">${g[1]}</td><td class="r">${nf(g[2])}</td><td class="c">${R.out?(Math.round(g[2]/R.out*1000)/10).toLocaleString('id-ID')+'%':''}</td></tr>`).join('');
  const sig=(t,n)=>`<div><p>${E(t||'')}</p><div class="sp"></div><b>${n?'( '+E(n)+' )':'(______________________)'}</b></div>`;
  const html=`<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>${E((c.file+' - '+title).replace(/[\\/:*?"<>|]+/g,' '))}</title><style>
@page{size:A4 portrait;margin:9mm 8mm 10mm}@page{@bottom-right{content:"${APP} by Lukian Prayoga";font:6.5pt Arial,Helvetica,sans-serif;color:#888;vertical-align:top;padding-top:1.5mm}}*{box-sizing:border-box}body{margin:0;font:8.6pt Arial,Helvetica,sans-serif;color:#000;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1{font-size:13pt;margin:0 0 2px;letter-spacing:.2px}h2{font-size:10.5pt;margin:0 0 6px}.sub{color:#444;margin:0 0 8px}
.info{display:grid;grid-template-columns:auto 1fr auto 1fr;gap:2px 10px;margin:0 0 8px;font-size:8.6pt}.info span{color:#444}
.kpi{display:flex;gap:6px;margin:0 0 8px}.kpi div{flex:1;border:1px solid #999;border-radius:4px;padding:4px 7px}.kpi small{display:block;font-size:7pt;color:#555}.kpi b{font-size:10.5pt}
table{width:100%;border-collapse:collapse}th,td{border:1px solid #888;padding:2px 4px;vertical-align:top;line-height:1.3}td.nw{white-space:nowrap}th{background:#e8eefc;font-size:7.8pt;text-align:center;vertical-align:middle}
td.c{text-align:center}td.r{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}td.sm{font-size:7.6pt}td span{color:#555;font-size:7.3pt}
tr.in td{background:#eef8f0}tr.tot td{background:#d9d9d9;font-weight:700}.wr{color:#b91c1c;font-size:7pt}
thead{display:table-header-group}tr{page-break-inside:avoid}
.sig{display:flex;justify-content:space-around;margin-top:10px;page-break-inside:avoid;text-align:center}.sig>div{width:40%}.sig p{margin:0}.sig .sp{height:44px}
.p2{page-break-before:always}.p2 table{width:70%}.foot{margin-top:8px;font-size:7pt;color:#777}
</style></head><body>
<h1>REKAP PENGELUARAN KAS</h1><div class="sub">Periode ${E(cap(title))} (${E(dt(R.from))} – ${E(dt(R.to))})</div>
<div class="info"><span>Nama Toko</span><b>: ${E(c.store)}</b><span>Date range</span><b>: ${E(R.from)} – ${E(R.to)}</b><span>Nama Pemegang Kas</span><b>: ${E(c.holder)}</b><span>Location</span><b>: ${E(c.loc)}</b><span>No. Rekening Pemegang Kas</span><b>: ${E(c.acct)}</b><span></span><b></b></div>
<div class="kpi"><div><small>Saldo awal</small><b>Rp${nf(R.open)}</b></div><div><small>Penggantian kas (Debit)</small><b>Rp${nf(R.inn)}</b></div><div><small>Pengeluaran kas (Credit)</small><b>Rp${nf(R.out)}</b></div><div><small>Saldo akhir</small><b>Rp${nf(R.close)}</b></div></div>
<table><thead><tr><th style="width:3.5%">No</th><th style="width:12%">Transaction date</th><th style="width:12.5%">Transaction no</th><th>Remarks</th><th style="width:9.5%">Opening balance</th><th style="width:8.5%">Debit</th><th style="width:8.5%">Credit</th></tr></thead>
<tbody>${rows}<tr class="tot"><td colspan="5" class="r">TOTAL</td><td class="r">${nf(R.inn)}</td><td class="r">${nf(R.out)}</td></tr></tbody></table>
<div class="sig">${sig(c.t1,c.n1)}${sig(c.t2,c.n2)}</div>
<div class="p2"><h2>RINGKASAN PENGELUARAN KAS PER AKUN — ${E(title)}</h2><div class="sub">${E(c.store)} · ${E(R.from)} – ${E(R.to)}</div>
<table><thead><tr><th>Cost Item / GL Account</th><th style="width:16%">Jumlah transaksi</th><th style="width:22%">Total (Rp)</th><th style="width:12%">Porsi</th></tr></thead><tbody>${glr}<tr class="tot"><td>TOTAL PENGELUARAN</td><td class="c">${R.nOut}</td><td class="r">${nf(R.out)}</td><td></td></tr></tbody></table>
<table style="margin-top:10px"><tbody><tr><td>Saldo awal bulan</td><td class="r" style="width:22%">${nf(R.open)}</td></tr><tr><td>Penggantian / penerimaan kas (Debit)</td><td class="r">${nf(R.inn)}</td></tr><tr><td>Pengeluaran kas (Credit)</td><td class="r">${nf(R.out)}</td></tr><tr class="tot"><td>Saldo akhir bulan</td><td class="r">${nf(R.close)}</td></tr></tbody></table>
<div class="foot">Sumber: ${E(R.file||'')} · ${R.n} transaksi · baris hijau = penggantian/penerimaan kas · ${APP} by Lukian Prayoga</div></div>
<script>window.onload=()=>setTimeout(()=>{window.focus();window.print()},250)<\/script></body></html>`;
  const fr=document.createElement('iframe');fr.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';fr.setAttribute('aria-hidden','true');document.body.appendChild(fr);fr.srcdoc=html;setTimeout(()=>fr.remove(),120000);
  if(window.ofaToast)ofaToast('Pilih "Simpan sebagai PDF" atau printer di jendela cetak');
  return html;
 }
 window.kasPdf=R=>pdf(R||rep);

 /* ---------- tampilan kartu ---------- */
 function render(){
  const b=$id('ksBody');if(!b)return;
  if(!rep){b.innerHTML=`<p class="dp-empty">Upload file <b>PettyCash</b> hasil export sistem (satu bulan). Laporan Excel siap tanda tangan dibuat otomatis, formatnya sama dengan rekap pengeluaran kas toko.</p>`;$id('ksSub').textContent='Laporan pengeluaran kas bulanan siap tanda tangan';return}
  const R=rep,mx=Math.max(1,...R.gl.map(g=>g[2]));
  $id('ksSub').textContent=cap(R.label)+' · '+R.n+' transaksi';
  b.innerHTML=`<div class="wk-hero"><div><span>Pengeluaran kas ${esc(cap(R.label))}</span><b>${rp(R.out)}</b></div><em>${R.nOut} transaksi<small>${R.from.slice(8)}–${R.to.slice(8)} ${esc(cap(R.label))}</small></em></div>
   <div class="ks-tiles"><div class="iv-tile"><small>Saldo awal</small><b>${rp(R.open)}</b></div><div class="iv-tile"><small>Penggantian kas</small><b>${rp(R.inn)}</b></div><div class="iv-tile"><small>Saldo akhir</small><b>${rp(R.close)}</b></div></div>
   ${R.warn.length?`<div class="ks-warn">${R.warn.map(w=>'⚠ '+esc(w)).join('<br>')}</div>`:''}
   <p class="wk-p" style="margin:14px 0 6px"><b>Per akun biaya</b></p>
   <div class="ks-gl">${R.gl.slice(0,6).map(g=>`<div class="ks-g"><span>${esc(cap(g[0]))}<small>${g[1]} transaksi</small></span><em>${rp(g[2])}</em><i style="width:${(g[2]/mx*100).toFixed(1)}%"></i></div>`).join('')}</div>
   ${R.gl.length>6?`<p class="hint" style="margin-top:6px">+${R.gl.length-6} akun lainnya ada di Excel (lembar Ringkasan).</p>`:''}
   <div class="ks-act"><button class="btn" type="button" data-ks="xlsx">⬇ Unduh Excel siap tanda tangan</button><button class="btn ghost" type="button" data-ks="pdf">🖨 Cetak / PDF</button><button class="btn ghost" type="button" data-ks="list">Lihat transaksi</button></div>
   <p class="hint">Sumber: ${esc(R.file||'')} · tanda tangan dikosongkan untuk ${esc([cfg().n1,cfg().n2].filter(Boolean).join(' & ')||'penanda tangan')}.</p>`;
 }
 function showList(){
  const R=rep;if(!R)return;
  openModal('Transaksi kas '+cap(R.label),`<div class="ks-list">${R.rows.map(r=>`<div class="ks-row"><span><b>${esc(r.rem||'-')}</b><small>${r.w?r.w[2]+'/'+r.w[1]+' '+p2(r.w[3])+':'+p2(r.w[4]):''} · ${esc(r.no)} · ${esc(cap(r.gl))}${r.st&&!/^complete/i.test(r.st)?' · <b style="color:#d33a40">'+esc(r.st)+'</b>':''}</small></span><em class="${r.dr?'in':''}">${r.dr?'+'+rp(r.dr):'−'+rp(r.cr)}</em></div>`).join('')}</div>
   <p class="hint">Saldo awal ${rp(R.open)} · masuk ${rp(R.inn)} · keluar ${rp(R.out)} · saldo akhir ${rp(R.close)}</p>`);
 }
 function settings(){
  const c=cfg(),f=(k,l,ph)=>`<label class="ks-f"><span>${l}</span><input class="in" id="ks_${k}" value="${esc(c[k])}" placeholder="${esc(ph||'')}"></label>`;
  openModal('Pengaturan Rekap Kas',`<div class="ks-form">${f('store','Nama toko','mis. ST EG MALIOBORO - 7xxx')}${f('holder','Nama pemegang kas')}${f('acct','No. rekening pemegang kas')}${f('loc','Lokasi','mis. 7xxx - ST EG MALIOBORO')}
   <p class="wk-p" style="margin:10px 0 2px"><b>Tanda tangan kiri</b></p>${f('t1','Jabatan')}${f('n1','Nama')}
   <p class="wk-p" style="margin:10px 0 2px"><b>Tanda tangan kanan</b></p>${f('t2','Jabatan')}${f('n2','Nama')}
   ${f('file','Awalan nama file')}</div>
   <div class="row" style="margin-top:12px"><button class="btn" type="button" id="ksSave">Simpan</button><button class="btn ghost" type="button" id="ksReset">Kembalikan bawaan</button></div>`);
  $id('ksSave').onclick=()=>{const v={};Object.keys(DEF).forEach(k=>{const e=$id('ks_'+k);v[k]=(e?e.value:'').trim()||DEF[k]});H.setConf('kasCfg',v);close();render();if(window.ofaToast)window.ofaToast('Pengaturan rekap kas disimpan')};
  $id('ksReset').onclick=()=>{H.setConf('kasCfg',null);close();render()};
 }
 async function pick(file){
  const st=$id('ksStatus');st.className='iv-status';st.textContent='Membaca '+file.name+'…';
  try{
   const p=await parse(file),R=build(p,file.name);
   if(!R.n)throw new Error('Tidak ada transaksi di file ini.');
   rep=R;try{KS.setItem(CK,JSON.stringify(rep))}catch(e){}
   const h=Object.assign({},H.conf('kasHist')||{});h[R.ym]={out:R.out,inn:R.inn,n:R.n,close:R.close};Object.keys(h).sort().slice(0,-12).forEach(k=>delete h[k]);H.setConf('kasHist',h);
   H.log('kasup',cap(R.label),R.n+' transaksi');
   st.textContent='✓ '+R.n+' transaksi '+cap(R.label)+' terbaca'+(R.warn.length?' · '+R.warn.length+' catatan perlu dicek':'');
   render();
  }catch(e){st.className='iv-status err';st.textContent='Gagal membaca file: '+(e.message||e)}
 }
 $id('ksUp').onclick=()=>$id('ksFile').click();
 $id('ksFile').onchange=e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(f)pick(f)};
 $id('ksCfg').onclick=()=>(window.ofaHeadGate||(g=>g()))(settings);
 box.addEventListener('click',e=>{const a=e.target.closest('[data-ks]');if(!a)return;if(a.dataset.ks==='pdf'&&rep){const c=cfg();if(!c.store||!c.n1){if(window.ofaToast)ofaToast('Isi dulu nama toko & penanda tangan');settings();return}pdf(rep);H.log('kas',cap(rep.label||''),'pdf · '+rep.n+' transaksi');return}
  if(a.dataset.ks==='xlsx'&&rep){const c=cfg();if(!c.store||!c.n1){if(window.ofaToast)ofaToast('Isi dulu nama toko & penanda tangan');settings();return}download(rep);H.log('kas',cap(rep.label||''),rep.n+' transaksi')}if(a.dataset.ks==='list')showList()});
 window.kasRender=render;window.ofaZip=zip;window.ofaKasXlsx=R=>workbook(R||rep);
 render();
};
