/* Modul bersama OFA Hub & Store Head Kit — satu kode untuk dua aplikasi.
   Perbedaan antar-aplikasi (nama aplikasi di cetakan, tempat penyimpanan, koneksi server,
   PIN, catatan aktivitas) diambil dari objek host H yang disiapkan masing-masing aplikasi. */
/* ====== BA BLIND COUNTING (berita acara selisih stock bulanan, barang plus & minus) ====== */
(window.SHKMOD=window.SHKMOD||{}).babc=function(ST,BIG,stSave,H){
 const APP=H.app||'Store Head Kit';
 const box=document.getElementById('bc');if(!box)return;
 const $id=i=>document.getElementById(i);
 const CK=H.key('bc'),NK=H.key('bcNames'),BS=H.store('bc');
 const nf=v=>Math.round(Number(v)||0).toLocaleString('id-ID');
 const rp=v=>(v<0?'-':'')+'Rp'+nf(Math.abs(v));
 const BULAN=['JANUARI','FEBRUARI','MARET','APRIL','MEI','JUNI','JULI','AGUSTUS','SEPTEMBER','OKTOBER','NOVEMBER','DESEMBER'];
 const HARI=['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
 const cap=s=>String(s||'').toLowerCase().replace(/(^|\s)\S/g,m=>m.toUpperCase());
 const p2=n=>('0'+n).slice(-2);
 const DEF={store:'',form:'REG-FRM-35',rev:'0',
  t1:'Store Head',n1:'',t2:'Head of Branch',n2:'',
  t3:'Head of Regional Dept.',n3:'',t4:'Deputy Head of Retail & Sales Div.',n4:'',t5:'Head of Retail & Sales Div.',n5:'',
  file:'BA Blind Counting',suffix:'',balik:''};
 const cfg=()=>Object.assign({},DEF,H.conf('bcCfg')||{});
 let rep=null;try{rep=JSON.parse(BS.getItem(CK)||'null')}catch(e){rep=null}
 const save=()=>{try{BS.setItem(CK,JSON.stringify(rep))}catch(e){}};
 const configured=()=>!!(H.fetchNames||H.api);

 /* ---------- baca file ---------- */
 function loadXlsx(){
  if(window.XLSX)return Promise.resolve();
  return new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';s.onload=ok;s.onerror=()=>no(new Error('Pembaca Excel gagal dimuat. Periksa koneksi.'));document.head.appendChild(s)});
 }
 const norm=v=>String(v==null?'':v).toLowerCase().replace(/[^a-z0-9]/g,'');
 function num(v){
  if(typeof v==='number')return isFinite(v)?v:0;
  let s=String(v==null?'':v).trim().replace(/rp|\s/gi,'');if(!s||s==='-')return 0;
  if(/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s))s=s.replace(/\./g,'').replace(',','.');else s=s.replace(/,/g,'');
  const n=Number(s.replace(/[^\d.-]/g,''));return isFinite(n)?n:0;
 }
 const blank=v=>v==null||String(v).trim()===''||String(v).trim()==='-';
 function skuOf(v){
  if(typeof v==='number')return isFinite(v)?String(Math.round(v)):'';
  const s=String(v==null?'':v).trim();
  if(/^\d+(\.0+)?$/.test(s))return s.replace(/\.0+$/,'');
  if(/^\d(\.\d+)?e\+?\d+$/i.test(s))return String(Math.round(Number(s)));
  return s;
 }
 function day(v){
  if(typeof v==='number'&&v>20000&&v<80000){const d=new Date(Math.round((v-25569)*864e5));return d.getUTCFullYear()+'-'+p2(d.getUTCMonth()+1)+'-'+p2(d.getUTCDate())}
  const s=String(v==null?'':v).trim();let m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);if(m)return m[1]+'-'+p2(m[2])+'-'+p2(m[3]);
  m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);if(m)return m[3]+'-'+p2(m[2])+'-'+p2(m[1]);
  return '';
 }
 const pick=(h,...k)=>{for(const x of k){const i=h.indexOf(x);if(i>=0)return i}return -1};
 async function parse(file){
  await loadXlsx();
  const wb=XLSX.read(await file.arrayBuffer(),{type:'array',cellDates:false});
  let names=null;
  for(const sn of wb.SheetNames){
   const rows=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,raw:true,defval:''});
   for(let i=0;i<Math.min(20,rows.length);i++){
    const h=(rows[i]||[]).map(norm);
    const iE=pick(h,'qtyyangdiharapkan','expectedqty','qtyexpected'),iC=pick(h,'qtyyangdihitung','countedqty','qtycounted'),iS=pick(h,'skucode','sku','kodesku');
    if(pick(h,'blindcountingid')>=0&&pick(h,'totalsku')>=0&&iS<0){const out=parseSesi(rows,i,h);if(out.length)return {kind:'sesi',rows:out}}
    if(iE>=0&&iC>=0&&iS>=0){
     const c={bc:pick(h,'blindcountingid'),per:pick(h,'periodid'),d:pick(h,'tanggal','date'),mc:pick(h,'mclevel4name','mclv4','mclevel4'),pc:pick(h,'totalpricecutoff'),ps:pick(h,'totalpricescan'),
      sel:pick(h,'selisihtotalprice'),bin:pick(h,'bincode'),sst:pick(h,'statusstock'),inv:pick(h,'statusinvestigasi'),iss:pick(h,'statusissue'),sbc:pick(h,'statusblindcounting'),rem:pick(h,'remark','remarks','keterangan')};
     const out=[];
     rows.slice(i+1).forEach(r=>{
      const sku=skuOf(r[iS]);if(!sku)return;
      const g=k=>c[k]>=0?r[c[k]]:'',t=k=>{const v=g(k);return blank(v)?'':String(v).replace(/\s+/g,' ').trim()};
      const exp=num(r[iE]),cnt=num(r[iC]),pc=num(g('pc')),ps=num(g('ps'));
      out.push({bc:t('bc'),per:t('per'),d:day(g('d')),mc:t('mc'),bin:t('bin'),sku,exp,cnt,gap:cnt-exp,pc,ps,
       nom:c.sel>=0&&!blank(g('sel'))?num(g('sel')):ps-pc,sst:t('sst'),inv:t('inv'),iss:t('iss'),sbc:t('sbc'),rem:t('rem')});
     });
     if(out.length)return {kind:'bc',rows:out};
    }
    // file daftar nama SKU (Stock Database / inventory / BA lama)
    const jN=pick(h,'skuname','namaproduk','productname','namasku'),jS=pick(h,'skucode','sku','kodesku');
    if(jN>=0&&jS>=0&&!names){
     names={};rows.slice(i+1).forEach(r=>{const s=skuOf(r[jS]),n=String(r[jN]==null?'':r[jN]).trim();if(/^\d{9,}$/.test(s)&&n)names[s]=n});
     if(!Object.keys(names).length)names=null;
    }
   }
  }
  if(names)return {kind:'names',names};
  throw new Error('Kolom skucode, Bin Code, Qty yang Diharapkan & Qty yang Dihitung tidak ditemukan. Pilih file export blind_counting_details_BCP… dari sistem.');
 }

 /* ---------- nama produk per SKU ---------- */
 // Sumber nama (urutan prioritas naik): database nama produk Hub (diunduh dari server, BcApp v10.6),
 // database new arrival & promo, file inventory by bin di menu Produk Promo/New Arrival, data stok Hub,
 // lalu daftar nama yang diupload sendiri di BA BC / DSR. Kolom nama hanya berisi nama artikel.
 const DBK=['bcapp_namadb','bcapp_na','bcapp_promo','bcapp_inv'],NDB='bcapp_namadb',NDBV='bcapp_namadb_v';
 let nmCache=null;
 function nameMap(){
  const g=k=>{try{return BIG.getItem(k)||''}catch(e){return ''}},sig=DBK.map(k=>g(k).length).join('|')+'|'+(localStorage.getItem('ofa_stok')||'').length+'|'+(BS.getItem(NK)||'').length;
  if(nmCache&&nmCache.sig===sig)return nmCache.m;
  const m={},J=k=>{try{return JSON.parse(g(k)||'null')}catch(e){return null}};
  // database Hub ringkas: [[generic, awalan nama, [[akhiran SKU, sisa nama], ...]], ...]
  const D=J(NDB);if(Array.isArray(D))D.forEach(x=>{if(!Array.isArray(x)||!Array.isArray(x[2]))return;const gn=String(x[0]),pre=String(x[1]||'');x[2].forEach(y=>{if(y&&y[1]!=null)m[gn+String(y[0]||'')]=pre+String(y[1])})});
  ['bcapp_na','bcapp_promo'].forEach(k=>{const o=J(k);((o&&o.rows)||[]).forEach(r=>{if(r&&r[0]!=null&&r[1])m[String(r[0]).trim()]=String(r[1]).trim()})});
  const I=J('bcapp_inv');((I&&I.items)||[]).forEach(a=>{if(a&&a[0]!=null&&a[1])m[String(a[0]).trim()]=String(a[1]).trim()});
  try{const s=JSON.parse(localStorage.getItem('ofa_stok')||'null');(s&&s.items||[]).forEach(a=>(a[8]||[]).forEach(z=>{m[z[1]]=a[2]+(a[1]?', '+a[1]:'')+(z[0]&&z[0]!=='-'?', '+z[0]:'')}))}catch(e){}
  try{Object.assign(m,JSON.parse(BS.getItem(NK)||'{}'))}catch(e){}
  nmCache={sig,m};return m;
 }
 function applyNames(){
  if(!rep||rep.mode==='sesi')return 0;const m=nameMap();let n=0;
  rep.rows.forEach(r=>{if(!r.nm&&m[r.sku]){r.nm=m[r.sku];n++}});
  return n;
 }
 const missing=()=>rep&&rep.mode!=='sesi'?rep.rows.filter(r=>!r.nm).length:0;
 const ndbInfo=()=>{try{return JSON.parse(BIG.getItem(NDBV)||'null')}catch(e){return null}};
 // SH Kit: unduh database nama produk Hub (sekali, lalu hanya cek versi), promo & new arrival dari server
 let pulling=null;
 function pullDb(force){
  if(!H.api||!ST.reg)return Promise.resolve();
  if(pulling)return pulling;
  return pulling=(async()=>{
   try{
    const v=ndbInfo(),has=!!BIG.getItem(NDB);
    if(force||!has||!v||Date.now()-(v.cek||0)>12*36e5){
     try{const r=await H.api('bcAppNamaDb',{id:H.dev(),ver:has&&v?v.ver||'':''});
      if(r&&r.data!=null&&r.ver){BIG.setItem(NDB,typeof r.data==='string'?r.data:JSON.stringify(r.data));BIG.setItem(NDBV,JSON.stringify({ver:r.ver,n:r.n||0,at:r.at||0,cek:Date.now()}))}
      else if(r&&r.same&&v){v.cek=Date.now();v.n=r.n||v.n;BIG.setItem(NDBV,JSON.stringify(v))}}catch(e){}   // server lama: fungsi belum ada
    }
    for(const [fn,k] of [['bcAppPromo','bcapp_promo'],['bcAppNa','bcapp_na']]){
     let cur=null;try{cur=JSON.parse(BIG.getItem(k)||'null')}catch(e){cur=null}
     if(cur&&cur.rows&&Date.now()-(cur.cek||0)<10*60e3)continue;
     try{const r=await H.api(fn,{id:H.dev(),ver:cur&&cur.meta&&cur.meta.ver||''});
      if(r&&r.rows)cur={meta:r.meta,rows:r.rows,cek:Date.now()};else if(r&&r.same&&cur)cur.cek=Date.now();else continue;
      BIG.setItem(k,JSON.stringify(cur))}catch(e){}
    }
   }finally{pulling=null}
  })();
 }
 async function fetchNames(){
  if(H.fetchNames)await H.fetchNames();else if(H.api)await pullDb();else throw new Error('Upload file berisi kolom SKU Name & SKU Code.');
  return applyNames();
 }


 /* ---------- olah data ---------- */
 function build(rows,fileName){
  const months={},per={},bcs=new Set();
  rows.forEach(r=>{if(r.d){const k=r.d.slice(0,7);months[k]=(months[k]||0)+1}if(r.per)per[r.per]=1;if(r.bc)bcs.add(r.bc)});
  let ym='';const pk=Object.keys(per);
  if(pk.length===1){const m=pk[0].match(/(\d{2})(\d{2})$/);if(m)ym='20'+m[1]+'-'+m[2]}
  if(!ym)ym=Object.keys(months).sort((a,b)=>months[b]-months[a])[0]||'';
  const y=+ym.slice(0,4),mo=+ym.slice(5,7);
  const isMis=r=>r.sst?!/^match/i.test(r.sst):(r.gap!==0||r.nom!==0);
  const mis=rows.map((r,i)=>Object.assign({},r,{i})).filter(isMis).sort((a,b)=>a.d.localeCompare(b.d)||a.bc.localeCompare(b.bc)||a.i-b.i);
  const ds=rows.map(r=>r.d).filter(Boolean).sort();
  const warn=[];
  if(pk.length>1)warn.push('File berisi '+pk.length+' periode BC ('+pk.join(', ')+'). Pastikan tarik data satu bulan.');
  const zeroGap=mis.filter(r=>r.gap===0).length;if(zeroGap)warn.push(zeroGap+' baris berstatus Mismatch tetapi qty sama (selisih harga).');
  const mcA={};rows.forEach(r=>{const mc=r.mc||'LAINNYA',k=mc+'\u0001'+(r.d||''),o=mcA[k]||(mcA[k]=[mc,r.d||'',0,0]);o[2]+=r.exp;o[3]+=r.cnt});
  const st={lines:rows.length,match:rows.length-mis.length,sesi:bcs.size,exp:rows.reduce((t,r)=>t+r.exp,0),cnt:rows.reduce((t,r)=>t+r.cnt,0),care:rows.reduce((t,r)=>t+r.pc,0)};
  return {ym,label:y?BULAN[mo-1]+' '+y:'',period:pk.join(', '),from:ds[0]||'',to:ds[ds.length-1]||'',st,
   rows:mis.map((r,k)=>({k,d:r.d,bc:r.bc,bin:r.bin,mc:r.mc,sku:r.sku,exp:r.exp,cnt:r.cnt,gap:r.gap,nom:r.nom,iss:r.iss,inv:r.inv,sbc:r.sbc,rem:r.rem})),
   scope:'all',jenis:'akhir',tgl:today(),edit:{},mcEdit:{},fmt:'sku',mcT:Object.values(mcA),warn,file:fileName,at:Date.now()};
 }
 function today(){const d=new Date();return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())}
 const isSys=r=>/^system/i.test(r.iss||'');
 const inCut=(R,r)=>!(R.jenis==='berjalan'&&R.cut&&r.d&&r.d>R.cut);
 const inScope=(R,r)=>inCut(R,r)&&(R.scope==='sys'?isSys(r):R.scope==='ops'?!isSys(r):true);
 const scopeL=R=>R.scope==='sys'?'issue Sistem':R.scope==='ops'?'issue Operasional':'seluruh selisih';
 const remOf=(R,r)=>R.edit&&R.edit[r.k]!=null?R.edit[r.k]:(r.rem||'');
 function calc(R){
  const L=R.rows.filter(r=>inScope(R,r));
  const minus=L.filter(r=>r.gap<0||(r.gap===0&&r.nom<0)),plus=L.filter(r=>!minus.includes(r));
  const sum=(a,k)=>a.reduce((t,r)=>t+r[k],0);
  const skuP=new Set(plus.map(r=>r.sku)),pair=new Set(minus.filter(r=>skuP.has(r.sku)).map(r=>r.sku));
  return {L,minus,plus,qMinus:sum(minus,'gap'),vMinus:sum(minus,'nom'),qPlus:sum(plus,'gap'),vPlus:sum(plus,'nom'),net:sum(L,'nom'),
   pair,noRem:L.filter(r=>!remOf(R,r).trim()).length,open:L.filter(r=>!/solved|matched/i.test(r.inv||'')).length,sys:R.rows.filter(isSys).length};
 }
 function approvers(v){
  const c=cfg();v=Math.abs(v);
  if(v>=15e6)return [c.t2,c.t3,c.t4,c.t5];
  if(v>=10e6)return [c.t2,c.t3,c.t4];
  if(v>=5e6)return [c.t2,c.t3];
  return [];
 }
 function dateText(iso){const p=String(iso||'').split('-').map(Number);if(p.length<3||!p[0])return {hari:'',tgl:''};const d=new Date(p[0],p[1]-1,p[2]);return {hari:HARI[d.getDay()],tgl:p[2]+' '+cap(BULAN[p[1]-1])+' '+p[0]}}

 /* ---------- penulis .xlsx ---------- */
 const X=s=>String(s==null?'':s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 const COL=i=>i<26?String.fromCharCode(65+i):String.fromCharCode(64+Math.floor(i/26))+String.fromCharCode(65+i%26);
 const serialDay=iso=>{const p=String(iso||'').split('-').map(Number);return p.length===3&&p[0]?(Date.UTC(p[0],p[1]-1,p[2])-Date.UTC(1899,11,30))/864e5:''};
 const S={txt:1,bold:2,title:3,form:4,formD:5,th:6,tdC:7,td:8,tdN:9,secM:10,secP:11,subL:12,subN:13,totL:14,totN:15,para:16,sigT:17,sigN:18,note:19,tdD:20,pct:21,tdQ:22,subQ:23,totQ:24,secZ:25,totP:26,lamp:27};
 const XF=(n,f,fi,b,al,extra)=>`<xf numFmtId="${n}" fontId="${f}" fillId="${fi}" borderId="${b}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${al?`<alignment ${al}/>`:''}</xf>`;
 const XFS=[
  XF(0,0,0,0),XF(0,0,0,0),XF(0,1,0,0),
  XF(0,2,0,1,'horizontal="center" vertical="center" wrapText="1"'),
  XF(0,0,0,1,'vertical="center"'),XF(165,0,0,1,'horizontal="left" vertical="center"'),
  XF(0,1,2,1,'horizontal="center" vertical="center" wrapText="1"'),
  XF(0,0,0,1,'horizontal="center" vertical="top"'),XF(0,0,0,1,'vertical="top" wrapText="1"'),XF(164,0,0,1,'horizontal="right" vertical="top"'),
  XF(0,1,3,1,'vertical="center"'),XF(0,1,4,1,'vertical="center"'),
  XF(0,1,2,1,'horizontal="right" vertical="center"'),XF(164,1,2,1,'horizontal="right" vertical="center"'),
  XF(0,1,5,1,'horizontal="right" vertical="center"'),XF(164,1,5,1,'horizontal="right" vertical="center"'),
  XF(0,0,0,0,'vertical="top" wrapText="1"'),XF(0,0,0,0,'horizontal="center"'),XF(0,1,0,0,'horizontal="center"'),XF(0,3,0,0,'vertical="top"'),
  XF(165,0,0,1,'horizontal="center" vertical="top"'),XF(166,0,0,1,'horizontal="right" vertical="top"'),
  XF(164,0,0,1,'horizontal="center" vertical="top"'),XF(164,1,2,1,'horizontal="center" vertical="center"'),XF(164,1,5,1,'horizontal="center" vertical="center"'),
  XF(0,1,2,1,'vertical="center"'),XF(166,1,5,1,'horizontal="right" vertical="center"'),
  XF(0,0,0,1,'horizontal="center" vertical="center" wrapText="1"')
 ];
 const STYLES=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="3"><numFmt numFmtId="164" formatCode="#,##0;[Red]-#,##0"/><numFmt numFmtId="165" formatCode="d mmm yyyy"/><numFmt numFmtId="166" formatCode="0.0%"/></numFmts>
<fonts count="4"><font><sz val="10"/><name val="Arial Narrow"/><family val="2"/></font><font><b/><sz val="10"/><name val="Arial Narrow"/><family val="2"/></font><font><b/><sz val="14"/><name val="Arial Narrow"/><family val="2"/></font><font><sz val="8"/><name val="Arial Narrow"/><family val="2"/></font></fonts>
<fills count="6"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF2F2F2"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFCE4E4"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE3F4E8"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD9D9D9"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color auto="1"/></left><right style="thin"><color auto="1"/></right><top style="thin"><color auto="1"/></top><bottom style="thin"><color auto="1"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="${XFS.length}">${XFS.join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
 function sheetXml(o){
  const W=o.widths.length,rows=o.rows.map((r,i)=>{
   if(!r)return '';
   const n=i+1,cells=(r.c||[]).slice().sort((a,b)=>a[0]-b[0]).map(([ci,v,s,f])=>{
    const ref=COL(ci)+n,st=s?` s="${s}"`:'';
    if(f)return `<c r="${ref}"${st}><f>${X(f)}</f><v>${Number(v)||0}</v></c>`;
    if(v===''||v==null)return `<c r="${ref}"${st}/>`;
    if(typeof v==='number')return `<c r="${ref}"${st}><v>${v}</v></c>`;
    return `<c r="${ref}"${st} t="inlineStr"><is><t xml:space="preserve">${X(v)}</t></is></c>`;
   }).join('');
   return `<row r="${n}"${r.h?` ht="${r.h}" customHeight="1"`:''}>${cells}</row>`;
  }).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${COL(W-1)}${o.rows.length}"/><sheetViews><sheetView workbookViewId="0"${o.grid===false?' showGridLines="0"':''}>${o.frozen?`<pane ySplit="${o.frozen}" topLeftCell="A${o.frozen+1}" activePane="bottomLeft" state="frozen"/>`:''}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="13.5"/>
<cols>${o.widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows}</sheetData>${o.filter?`<autoFilter ref="${o.filter}"/>`:''}${o.merges&&o.merges.length?`<mergeCells count="${o.merges.length}">${o.merges.map(m=>`<mergeCell ref="${m}"/>`).join('')}</mergeCells>`:''}<printOptions horizontalCentered="1"/><pageMargins left="0.35" right="0.35" top="0.45" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="${o.land?'landscape':'portrait'}" fitToWidth="1" fitToHeight="0"/><headerFooter><oddFooter>&amp;L${X(o.footer||'')}&amp;RHalaman &amp;P dari &amp;N</oddFooter></headerFooter></worksheet>`;
 }
 const lines=(s,w)=>Math.max(1,String(s||'').split('\n').reduce((t,p)=>t+Math.max(1,Math.ceil(p.length/w)),0));
 /* ---------- BA per MC Level 4 (format REG-FRM-35 per kategori) ---------- */
 // Fisik & CARE = total semua baris BC kategori itu (s.d. tanggal potong bila bulan berjalan).
 // Baris yang tidak dihitung (sesi Matched di sistem, di luar cakupan/tanggal) dianggap fisik = CARE,
 // sehingga Gap Qty per kategori = jumlah selisih yang masuk BA.
 const toOf=R=>R.jenis==='berjalan'&&R.cut&&(!R.to||R.cut<R.to)?R.cut:R.to;
 const perTxt=R=>cap(R.label||'')+' ('+(R.from?dateText(R.from).tgl:'')+' – '+(toOf(R)?dateText(toOf(R)).tgl:'')+')'+(R.jenis==='berjalan'?' bulan berjalan':'');
 function calcMc(R){
  const K=calc(R),sg=cfg().balik?-1:1,M={},noT=!(R.mcT&&R.mcT.length),cut=R.jenis==='berjalan'&&R.cut?R.cut:'';
  const get=k=>M[k]||(M[k]={mc:k,exp:0,cnt:0,gap:0,nom:0,n:0,rem:{},ord:[]});
  if(!noT)R.mcT.forEach(([k,d,e])=>{if(cut&&d&&d>cut)return;get(k).exp+=e});
  const all={},allO=[];
  K.L.forEach(r=>{const o=get(r.mc||'LAINNYA');o.gap+=r.gap;o.nom+=r.nom*sg;o.n++;if(noT)o.exp+=r.exp;
   const t=remOf(R,r).trim();if(t){const u=t.toUpperCase();if(!o.rem[u]){o.rem[u]=0;o.ord.push(t)}o.rem[u]++;if(!all[u]){all[u]=0;allO.push(t)}all[u]++}});
  const list=Object.values(M).filter(o=>o.n).map(o=>{o.cnt=o.exp+o.gap;const srt=o.ord.slice().sort((a,b)=>o.rem[b.toUpperCase()]-o.rem[a.toUpperCase()]);o.auto=srt.slice(0,3).join(', ')+(srt.length>3?' (+'+(srt.length-3)+' keterangan lain di Rincian)':'');
   o.ket=R.mcEdit&&R.mcEdit[o.mc]!=null?R.mcEdit[o.mc]:o.auto;return o}).sort((a,b)=>a.mc.localeCompare(b.mc));
  const why=allO.filter(t=>t.length<=45).sort((a,b)=>all[b.toUpperCase()]-all[a.toUpperCase()]).slice(0,3).join(', ').toLowerCase();
  const s=k=>list.reduce((t,o)=>t+o[k],0);
  return {K,list,sg,noT,why,net:s('nom'),exp:s('exp'),cnt:s('cnt'),gap:s('gap')};
 }
 const whyOf=(R,Q)=>String(R.why!=null&&R.why.trim()!==''?R.why:Q.why).trim();
 function mcSheet(R){
  const c=cfg(),Q=calcMc(R),rows=[],mg=[],title=R.label||'BLIND COUNTING',dt=dateText(R.tgl);
  const push=r=>{rows.push(r);return rows.length};
  push({h:20,c:[[0,'EIGERINDO MPI',S.title],[1,'',S.title],[2,'BERITA ACARA SELISIH STOCK BLIND COUNTING',S.title],[3,'',S.title],[4,'',S.title],[5,'',S.title],[6,'',S.title],[7,'Form No',S.form],[8,c.form,S.form]]});
  push({h:20,c:[[0,'',S.title],[1,'',S.title],[2,'',S.title],[3,'',S.title],[4,'',S.title],[5,'',S.title],[6,'',S.title],[7,'Revision',S.form],[8,c.rev,S.form]]});
  push({h:20,c:[[0,'',S.title],[1,'',S.title],[2,'',S.title],[3,'',S.title],[4,'',S.title],[5,'',S.title],[6,'',S.title],[7,'Date',S.form],[8,serialDay(R.tgl),S.formD]]});
  mg.push('A1:B3','C1:G3');
  push(null);
  push({c:[[0,'Perihal berita acara:',S.txt],[2,(R.jenis==='berjalan'?'☑':'☐')+'  Selisih stock di bulan berjalan',S.txt]]});
  push({c:[[2,(R.jenis!=='berjalan'?'☑':'☐')+'  Penyelesaian selisih stock (akhir periode)',S.txt]]});
  push(null);
  const why=whyOf(R,Q);
  const para=`Pada hari ini ${dt.hari}, tanggal ${dt.tgl} terdapat selisih stock pada pelaksanaan blind counting ${c.store} periode ${perTxt(R)} dihitung total selisih ${rp(Q.net)}${why?' dikarenakan '+why:''}${R.scope==='ops'?' (issue Operasional)':R.scope==='sys'?' (issue Sistem)':''}.`;
  let n=push({h:Math.max(28,13.5*lines(para,118)),c:[[0,para,S.para]]});mg.push(`A${n}:I${n}`);
  n=push({c:[[0,'Adapun detail selisih stock tersebut serta keterangan penyebab/penyelesaian selisih stock adalah sebagai berikut:',S.para]]});mg.push(`A${n}:I${n}`);
  push(null);
  const h1=push({h:16,c:[[0,'No',S.th],[1,'SKU',S.th],[2,'Nama Produk',S.th],[3,'Selisih (pcs)',S.th],[4,'',S.th],[5,'',S.th],[6,'Nominal',S.th],[7,'Penyebab/Penyelesaian Selisih*',S.th],[8,'',S.th]]});
  push({h:16,c:[[0,'',S.th],[1,'',S.th],[2,'',S.th],[3,'Fisik',S.th],[4,'CARE',S.th],[5,'Gap Qty',S.th],[6,'',S.th],[7,'',S.th],[8,'',S.th]]});
  mg.push(`A${h1}:A${h1+1}`,`B${h1}:B${h1+1}`,`C${h1}:C${h1+1}`,`D${h1}:F${h1}`,`G${h1}:G${h1+1}`,`H${h1}:I${h1+1}`);
  const f=rows.length+1,lamp=(R.file||'')+'\n(rincian per SKU: sheet "Rincian")';
  if(!Q.list.length){const e=push({c:[[0,'',S.tdC],[1,'',S.lamp],[2,'Tidak ada selisih',S.td],[3,'',S.tdQ],[4,'',S.tdQ],[5,'',S.tdQ],[6,'',S.tdN],[7,'',S.td],[8,'',S.td]]});mg.push(`H${e}:I${e}`)}
  Q.list.forEach((o,i)=>{
   const e=rows.length+1,lh=Math.max(lines(o.ket,46),lines(o.mc,30));
   const b=Q.list.length===1?'Lampiran Selisih\n'+lamp:i===0?'Lampiran Selisih':i===1?lamp:'';
   push({h:lh>1?13.5*lh:0,c:[[0,i+1,S.tdC],[1,b,S.lamp],[2,o.mc,S.td],[3,o.cnt,S.tdQ],[4,o.exp,S.tdQ],[5,o.gap,S.tdQ,`D${e}-E${e}`],[6,o.nom,S.tdN],[7,o.ket,S.td],[8,'',S.td]]});
   mg.push(`H${e}:I${e}`);
  });
  const l=rows.length;
  if(Q.list.length>2)mg.push(`B${f+1}:B${l}`);
  const T=push({h:18,c:[[0,'TOTAL SELISIH',S.totL],[1,'',S.totL],[2,'',S.totL],[3,Q.cnt,S.totQ,`SUM(D${f}:D${l})`],[4,Q.exp,S.totQ,`SUM(E${f}:E${l})`],[5,Q.gap,S.totQ,`D${l+1}-E${l+1}`],
   [6,Q.net,S.totN,`SUM(G${f}:G${l})`],[7,Q.list.length+' kategori MC Level 4 · '+Q.K.L.length+' baris SKU',S.totL],[8,'',S.totL]]});
  mg.push(`A${T}:C${T}`,`H${T}:I${T}`);
  push(null);push(null);
  const five=approvers(Q.net).length>3;
  n=push({c:[[0,'Dibuat oleh',S.sigT],[2,'Diperiksa oleh',S.sigT],[3,'Disetujui oleh**',S.sigT]]});mg.push(`A${n}:B${n}`,`D${n}:I${n}`);
  for(let i=0;i<4;i++)push({h:20,c:[]});
  const nm=v=>'('+(v?String(v).toUpperCase():'____________________')+')';
  n=push({c:[[0,nm(c.n1),S.sigN],[2,nm(c.n2),S.sigN],[3,nm(c.n3),S.sigN],[6,nm(c.n4),S.sigN],...(five?[[8,nm(c.n5),S.sigN]]:[])]});mg.push(`A${n}:B${n}`,`D${n}:F${n}`,`G${n}:H${n}`);
  n=push({c:[[0,c.t1,S.sigT],[2,c.t2,S.sigT],[3,c.t3,S.sigT],[6,c.t4,S.sigT],...(five?[[8,c.t5,S.sigT]]:[])]});mg.push(`A${n}:B${n}`,`D${n}:F${n}`,`G${n}:H${n}`);
  push(null);
  ['* Penyebab selisih diisi untuk Berita Acara selisih stock di bulan berjalan. Penyelesaian selisih diisi untuk Berita Acara penyelesaian selisih stock (akhir periode)',
   '** Persetujuan sesuai dengan nominal selisih:',
   '   - Selisih Rp5.000.000 persetujuan oleh Head of Branch, Head of Regional Dept.',
   '   - Selisih Rp10.000.000 persetujuan oleh Head of Branch, Head of Regional Dept., Deputy Head of R&S Division',
   '   - Selisih Rp15.000.000 persetujuan oleh Head of Branch, Head of Regional Dept., Deputy Head of R&S Division, Head of R&S Division'].forEach(t=>push({h:12,c:[[0,t,S.note]]}));
  return {xml:sheetXml({rows,widths:[5.5,17,30,8,8,8,13,30,16],merges:mg,grid:false,footer:'BA Blind Counting per MC Level 4 '+cap(title)}),n:rows.length,h1};
 }
 function mcBlock(R){
  if(R.fmt!=='mc4')return '';
  const Q=calcMc(R),top=Q.list.slice().sort((a,b)=>Math.abs(b.nom)-Math.abs(a.nom)).slice(0,5);
  return `${Q.noT?`<p class="ks-warn">⚠ File ini diunggah sebelum format MC Level 4 tersedia, jadi Fisik/CARE hanya dari baris selisih. Upload ulang file blind_counting_details supaya total per kategori lengkap.</p>`:''}
   <div class="bc-mc"><p class="wk-p bc-h"><b>Selisih per MC Level 4</b><span>${nf(Q.list.length)} kategori · ${rp(Q.net)}</span></p>
   ${top.map(o=>`<div class="bc-it"><span><b>${esc(o.mc)}</b><small>Fisik ${nf(o.cnt)} · CARE ${nf(o.exp)} · ${esc(o.ket||'belum ada keterangan')}</small></span><em class="${o.gap<0||(o.gap===0&&o.nom*Q.sg<0)?'m':'p'}">${o.gap>0?'+':''}${nf(o.gap)} pcs<small>${rp(o.nom)}</small></em></div>`).join('')||'<p class="hint">Tidak ada selisih.</p>'}
   ${Q.list.length>top.length?`<p class="hint">+ ${Q.list.length-top.length} kategori lain</p>`:''}
   <label class="ks-f"><span>Penyebab selisih di kalimat BA ("… dikarenakan …")</span><input class="in" id="bcWhy" value="${esc(R.why||'')}" placeholder="${esc(Q.why||'mis. double scan, terlewat scan, beda bin')}"></label>
   <div class="ks-act"><button class="btn ghost" type="button" data-bc="mclist">Keterangan per MC Level 4</button></div></div>`;
 }
 function showListMc(){
  const R=rep;if(!R)return;const Q=calcMc(R);
  openModal('Selisih per MC Level 4 · '+cap(R.label),`<p class="hint" style="margin:0 0 8px">Fisik &amp; CARE = total semua baris BC kategori itu${R.jenis==='berjalan'&&R.cut?' s.d. '+esc(dateText(R.cut).tgl):''}. Keterangan otomatis dari remark baris selisih dan boleh diubah — yang diubah di sini ikut masuk ke Excel.</p>
   <div class="ks-list bc-list">${Q.list.map(o=>`<div class="bc-li"><div class="bc-it"><span><b>${esc(o.mc)}</b><small>Fisik ${nf(o.cnt)} · CARE ${nf(o.exp)} · ${o.n} baris SKU selisih</small></span><em class="${o.gap<0||(o.gap===0&&o.nom*Q.sg<0)?'m':'p'}">${o.gap>0?'+':''}${nf(o.gap)} pcs<small>${rp(o.nom)}</small></em></div>
   <input class="in" data-bcm="${esc(o.mc)}" value="${esc(o.ket)}" placeholder="Penyebab / penyelesaian selisih"></div>`).join('')||'<p class="hint">Tidak ada selisih.</p>'}</div>
   <div class="ks-act" style="margin-top:10px"><button class="btn ghost" type="button" id="bcMcRow">Lihat rincian per SKU</button></div>`);
  document.querySelectorAll('[data-bcm]').forEach(inp=>inp.addEventListener('input',()=>{const k=inp.dataset.bcm,o=calcMc(rep).list.find(x=>x.mc===k);rep.mcEdit=rep.mcEdit||{};if(o&&inp.value===o.auto)delete rep.mcEdit[k];else rep.mcEdit[k]=inp.value;save();clearTimeout(showListMc.t);showListMc.t=setTimeout(render,400)}));
  const b=$id('bcMcRow');if(b)b.onclick=()=>showList();
 }
 function workbook(R){
  const c=cfg(),K=calc(R),rows=[],mg=[],title=R.label||'BLIND COUNTING',dt=dateText(R.tgl);
  const push=r=>{rows.push(r);return rows.length};
  // kop formulir REG-FRM-35
  push({h:20,c:[[0,'EIGERINDO MPI',S.title],[1,'',S.title],[2,'BERITA ACARA SELISIH STOCK BLIND COUNTING',S.title],[3,'',S.title],[4,'',S.title],[5,'',S.title],[6,'',S.title],[7,'Form No',S.form],[8,c.form,S.form]]});
  push({h:20,c:[[0,'',S.title],[1,'',S.title],[2,'',S.title],[3,'',S.title],[4,'',S.title],[5,'',S.title],[6,'',S.title],[7,'Revision',S.form],[8,c.rev,S.form]]});
  push({h:20,c:[[0,'',S.title],[1,'',S.title],[2,'',S.title],[3,'',S.title],[4,'',S.title],[5,'',S.title],[6,'',S.title],[7,'Date',S.form],[8,serialDay(R.tgl),S.formD]]});
  mg.push('A1:B3','C1:G3');
  push(null);
  push({c:[[0,'Perihal berita acara:',S.txt],[2,(R.jenis==='berjalan'?'☑':'☐')+'  Selisih stock di bulan berjalan',S.txt]]});
  push({c:[[2,(R.jenis==='akhir'?'☑':'☐')+'  Penyelesaian selisih stock (akhir periode)',S.txt]]});
  push(null);
  const para=`Pada hari ini ${dt.hari}, tanggal ${dt.tgl} terdapat selisih stock pada pelaksanaan blind counting ${c.store} periode ${cap(title)} (${R.from?dateText(R.from).tgl:''} – ${toOf(R)?dateText(toOf(R)).tgl:''})${R.jenis==='berjalan'?' bulan berjalan':''} dengan nominal selisih bersih mencapai ${rp(K.net)}, terdiri dari barang plus ${nf(K.qPlus)} pcs senilai ${rp(K.vPlus)} dan barang minus ${nf(-K.qMinus)} pcs senilai ${rp(K.vMinus)}${R.scope==='ops'?' by Operasional':R.scope==='sys'?' by Sistem':''}.`;
  let n=push({h:Math.max(28,13.5*lines(para,118)),c:[[0,para,S.para]]});mg.push(`A${n}:I${n}`);
  n=push({c:[[0,'Adapun detail selisih stock tersebut serta keterangan penyebab/penyelesaian selisih stock adalah sebagai berikut:',S.para]]});mg.push(`A${n}:I${n}`);
  push(null);
  const h1=push({h:16,c:[[0,'No',S.th],[1,'SKU',S.th],[2,'Nama Produk',S.th],[3,'Selisih (pcs)',S.th],[4,'',S.th],[5,'',S.th],[6,'Nominal',S.th],[7,'Penyebab/Penyelesaian Selisih*',S.th],[8,'',S.th]]});
  push({h:16,c:[[0,'',S.th],[1,'',S.th],[2,'',S.th],[3,'Fisik',S.th],[4,'CARE',S.th],[5,'Gap Qty',S.th],[6,'',S.th],[7,'',S.th],[8,'',S.th]]});
  mg.push(`A${h1}:A${h1+1}`,`B${h1}:B${h1+1}`,`C${h1}:C${h1+1}`,`D${h1}:F${h1}`,`G${h1}:G${h1+1}`,`H${h1}:I${h1+1}`);
  let no=0;const subs=[];
  const section=(lab,st,list)=>{
   const s=push({h:16,c:[[0,lab,st],...[1,2,3,4,5,6,7,8].map(i=>[i,'',st])]});mg.push(`A${s}:I${s}`);
   const f=rows.length+1;
   if(!list.length){const e=push({c:[[0,'',S.tdC],[1,'',S.td],[2,'Tidak ada',S.td],[3,'',S.tdQ],[4,'',S.tdQ],[5,'',S.tdQ],[6,'',S.tdN],[7,'',S.td],[8,'',S.td]]});mg.push(`H${e}:I${e}`)}
   list.forEach(r=>{
    no++;const rem=remOf(R,r),nm=r.nm||'',lh=Math.max(lines(rem,46),lines(nm,42));
    const e=push({h:lh>1?13.5*lh:0,c:[[0,no,S.tdC],[1,r.sku,S.tdC],[2,nm,S.td],[3,r.cnt,S.tdQ],[4,r.exp,S.tdQ],[5,r.gap,S.tdQ],[6,r.nom,S.tdN],[7,rem,S.td],[8,'',S.td]]});
    mg.push(`H${e}:I${e}`);
   });
   const l=rows.length,sum=k=>list.reduce((t,r)=>t+r[k],0);
   const t=push({h:16,c:[[0,'Subtotal '+lab.replace(/^[AB]\.\s*/,'').replace(/\s*\(.*$/,'').toLowerCase(),S.subL],[1,'',S.subL],[2,'',S.subL],
    [3,sum('cnt'),S.subQ,`SUM(D${f}:D${l})`],[4,sum('exp'),S.subQ,`SUM(E${f}:E${l})`],[5,sum('gap'),S.subQ,`SUM(F${f}:F${l})`],[6,sum('nom'),S.subN,`SUM(G${f}:G${l})`],[7,list.length+' baris',S.subL],[8,'',S.subL]]});
   mg.push(`A${t}:C${t}`,`H${t}:I${t}`);subs.push(t);
  };
  section('A. BARANG MINUS (fisik kurang dari CARE)',S.secM,K.minus);
  section('B. BARANG PLUS (fisik lebih dari CARE)',S.secP,K.plus);
  const T=push({h:18,c:[[0,'Total Selisih',S.totL],[1,'',S.totL],[2,'',S.totL],
   ...[3,4,5].map(i=>[i,[K.L.reduce((t,r)=>t+r.cnt,0),K.L.reduce((t,r)=>t+r.exp,0),K.qPlus+K.qMinus][i-3],S.totQ,subs.map(s=>COL(i)+s).join('+')]),
   [6,K.net,S.totN,subs.map(s=>'G'+s).join('+')],[7,K.L.length+' baris',S.totL],[8,'',S.totL]]});
  mg.push(`A${T}:C${T}`,`H${T}:I${T}`);
  const lastTable=T;
  push(null);push(null);
  const five=approvers(K.net).length>3;
  n=push({c:[[0,'Dibuat oleh',S.sigT],[2,'Diperiksa oleh',S.sigT],[3,'Disetujui oleh**',S.sigT]]});mg.push(`A${n}:B${n}`,`D${n}:I${n}`);
  for(let i=0;i<4;i++)push({h:20,c:[]});
  const nm=v=>'('+(v?String(v).toUpperCase():'____________________')+')';
  n=push({c:[[0,nm(c.n1),S.sigN],[2,nm(c.n2),S.sigN],[3,nm(c.n3),S.sigN],[6,nm(c.n4),S.sigN],...(five?[[8,nm(c.n5),S.sigN]]:[])]});mg.push(`A${n}:B${n}`,`D${n}:F${n}`,`G${n}:H${n}`);
  n=push({c:[[0,c.t1,S.sigT],[2,c.t2,S.sigT],[3,c.t3,S.sigT],[6,c.t4,S.sigT],...(five?[[8,c.t5,S.sigT]]:[])]});mg.push(`A${n}:B${n}`,`D${n}:F${n}`,`G${n}:H${n}`);
  push(null);
  ['* Penyebab selisih diisi untuk Berita Acara selisih stock di bulan berjalan. Penyelesaian selisih diisi untuk Berita Acara penyelesaian selisih stock (akhir periode)',
   '** Persetujuan sesuai dengan nominal selisih:',
   '   - Selisih Rp5.000.000 persetujuan oleh Head of Branch, Head of Regional Dept.',
   '   - Selisih Rp10.000.000 persetujuan oleh Head of Branch, Head of Regional Dept., Deputy Head of R&S Division',
   '   - Selisih Rp15.000.000 persetujuan oleh Head of Branch, Head of Regional Dept., Deputy Head of R&S Division, Head of R&S Division'].forEach(t=>push({h:12,c:[[0,t,S.note]]}));
  let s1=sheetXml({rows,widths:[5.5,13.5,38,6.5,6.5,7.5,12,30,16],merges:mg,grid:false,footer:'BA Blind Counting '+cap(title)}),p1=rows.length,ph=h1;
  if(R.fmt==='mc4'){const o=mcSheet(R);s1=o.xml;p1=o.n;ph=o.h1}

  // Rincian semua baris selisih (termasuk System)
  const r2=[],m2=[];
  r2.push({h:20,c:[[0,'RINCIAN SELISIH BLIND COUNTING — '+title,S.title]]});m2.push('A1:P1');
  r2.push({c:[[0,c.store+' · periode '+(R.period||'-')+' · '+(R.from?dateText(R.from).tgl:'')+' – '+(R.to?dateText(R.to).tgl:'')+' · sumber '+(R.file||''),S.note]]});m2.push('A2:P2');
  const HD=['No','Tanggal BC','Blind Counting ID','Bin','Kategori','SKU','Nama Produk','CARE','Fisik','Gap Qty','Nominal','Jenis','Status Issue','Investigasi','Masuk BA','Keterangan'];
  r2.push({h:28,c:HD.map((t,i)=>[i,t,S.th])});
  R.rows.forEach((r,i)=>{const rem=remOf(R,r);r2.push({h:Math.max(lines(rem,40),lines(r.nm,34))>1?13.5*Math.max(lines(rem,40),lines(r.nm,34)):0,c:[[0,i+1,S.tdC],[1,serialDay(r.d),S.tdD],[2,r.bc,S.tdC],[3,r.bin,S.tdC],[4,r.mc,S.td],[5,r.sku,S.tdC],[6,r.nm||'',S.td],
   [7,r.exp,S.tdQ],[8,r.cnt,S.tdQ],[9,r.gap,S.tdQ],[10,r.nom,S.tdN],[11,(r.gap<0||(r.gap===0&&r.nom<0))?'Minus':'Plus',S.tdC],[12,r.iss||'-',S.tdC],[13,r.inv||'-',S.tdC],[14,inScope(R,r)?'Ya':'Tidak',S.tdC],[15,rem,S.td]]})});
  const e2=r2.length;
  const tt=k=>R.rows.reduce((t,r)=>t+r[k],0);
  r2.push({h:18,c:[[0,'TOTAL',S.totL],...[1,2,3,4,5,6].map(i=>[i,'',S.totL]),[7,tt('exp'),S.totQ,`SUM(H4:H${e2})`],[8,tt('cnt'),S.totQ,`SUM(I4:I${e2})`],[9,tt('gap'),S.totQ,`SUM(J4:J${e2})`],[10,tt('nom'),S.totN,`SUM(K4:K${e2})`],...[11,12,13,14,15].map(i=>[i,'',S.totL])]});m2.push(`A${r2.length}:G${r2.length}`);
  const s2=sheetXml({rows:r2,widths:[5,12,17,13,13,13.5,34,6,6,7,11,7,11,10,7.5,36],merges:m2,land:true,frozen:3,filter:`A3:P${e2}`,footer:'Rincian Selisih BC '+cap(title)});

  // Ringkasan
  const r3=[],m3=[],st=R.st||{};
  r3.push({h:20,c:[[0,'RINGKASAN BLIND COUNTING — '+title,S.title]]});m3.push('A1:G1');
  r3.push({c:[[0,c.store+' · '+(R.from?dateText(R.from).tgl:'')+' – '+(R.to?dateText(R.to).tgl:''),S.note]]});m3.push('A2:G2');
  r3.push(null);
  r3.push({h:18,c:[[0,'Indikator',S.th],[1,'',S.th],[2,'Nilai',S.th]]});m3.push(`A${r3.length}:B${r3.length}`);
  const allP=R.rows.filter(r=>r.gap>0||(r.gap===0&&r.nom>0)),allM=R.rows.filter(r=>!allP.includes(r)),sm=(a,k)=>a.reduce((t,r)=>t+r[k],0);
  const absAll=sm(allP,'nom')-sm(allM,'nom');
  [['Sesi blind counting',st.sesi,S.tdN],['Baris SKU-bin dihitung',st.lines,S.tdN],['Baris sesuai (matched)',st.match,S.tdN],['Baris selisih (mismatch)',R.rows.length,S.tdN],
   ['Akurasi baris',st.lines?st.match/st.lines:0,S.pct],['Qty CARE (sistem)',st.exp,S.tdN],['Qty fisik terhitung',st.cnt,S.tdN],['Nilai stok CARE (Rp)',st.care,S.tdN],
   ['Barang plus — semua (Rp)',sm(allP,'nom'),S.tdN],['Barang minus — semua (Rp)',sm(allM,'nom'),S.tdN],['Selisih bersih — semua (Rp)',sm(R.rows,'nom'),S.tdN],
   ['Akurasi nilai (1 − |plus|+|minus| ÷ nilai CARE)',st.care?Math.max(0,1-absAll/st.care):0,S.pct],
   ['Selisih bersih masuk BA'+(R.scope==='ops'?' (issue Operasional)':R.scope==='sys'?' (issue Sistem)':' (seluruh selisih)'),K.net,S.tdN]].forEach(([a,v,s])=>{r3.push({c:[[0,a,S.td],[1,'',S.td],[2,v,s]]});m3.push(`A${r3.length}:B${r3.length}`)});
  r3.push(null);
  r3.push({h:28,c:['Kategori (MC Lv 4)','Baris selisih','Plus (pcs)','Plus (Rp)','Minus (pcs)','Minus (Rp)','Bersih (Rp)'].map((t,i)=>[i,t,S.th])});
  const cf=r3.length+1,cat={};
  R.rows.forEach(r=>{const k=r.mc||'LAINNYA',o=cat[k]||(cat[k]={n:0,qp:0,vp:0,qm:0,vm:0});o.n++;if(allP.includes(r)){o.qp+=r.gap;o.vp+=r.nom}else{o.qm+=r.gap;o.vm+=r.nom}});
  Object.keys(cat).sort((a,b)=>(cat[a].vp+cat[a].vm)-(cat[b].vp+cat[b].vm)).forEach(k=>{const o=cat[k];r3.push({c:[[0,k,S.td],[1,o.n,S.tdQ],[2,o.qp,S.tdQ],[3,o.vp,S.tdN],[4,o.qm,S.tdQ],[5,o.vm,S.tdN],[6,o.vp+o.vm,S.tdN,`D${r3.length+1}+F${r3.length+1}`]]})});
  const cl=r3.length;
  const cv=Object.values(cat),ct3=[0,cv.reduce((t,o)=>t+o.n,0),cv.reduce((t,o)=>t+o.qp,0),cv.reduce((t,o)=>t+o.vp,0),cv.reduce((t,o)=>t+o.qm,0),cv.reduce((t,o)=>t+o.vm,0),cv.reduce((t,o)=>t+o.vp+o.vm,0)];
  r3.push({h:18,c:[[0,'TOTAL',S.totL],...[1,2,3,4,5,6].map(i=>[i,ct3[i],i===1||i===2||i===4?S.totQ:S.totN,`SUM(${COL(i)}${cf}:${COL(i)}${cl})`])]});
  r3.push(null);
  r3.push({h:18,c:['Status Issue','Baris','Plus (Rp)','Minus (Rp)','Bersih (Rp)','Masuk BA'].map((t,i)=>[i,t,S.th])});
  const iss={};R.rows.forEach(r=>{const k=r.iss||'Belum ada status',o=iss[k]||(iss[k]={n:0,p:0,m:0,ba:inScope(R,r)});o.n++;if(allP.includes(r))o.p+=r.nom;else o.m+=r.nom});
  Object.keys(iss).forEach(k=>{const o=iss[k];r3.push({c:[[0,k,S.td],[1,o.n,S.tdQ],[2,o.p,S.tdN],[3,o.m,S.tdN],[4,o.p+o.m,S.tdN],[5,o.ba?'Ya':'Tidak',S.tdC]]})});
  const s3=sheetXml({rows:r3,widths:[30,12,16,14,12,14,14],merges:m3,footer:'Ringkasan BC '+cap(title)});

  return pack(R,[[(R.fmt==='mc4'?'BA MC L4 ':'BA BC ')+title,s1,`$A$1:$I$${p1}`,`$${ph}:$${ph+1}`],['Rincian',s2,'',`$3:$3`,`$A$3:$P$${e2}`],['Ringkasan',s3]]);
 }
 // sheets: [[nama, xml, area cetak, judul cetak, filter]]
 function pack(R,sheets){
  const title=R.label||'BLIND COUNTING',q=n=>"'"+n.replace(/'/g,"''")+"'";
  const nm=sheets.map(x=>x[0].slice(0,31).replace(/[\\/?*\[\]:]/g,' '));
  const dn=sheets.map((x,i)=>(x[4]?`<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">${X(q(nm[i]))}!${x[4]}</definedName>`:'')+(x[2]?`<definedName name="_xlnm.Print_Area" localSheetId="${i}">${X(q(nm[i]))}!${x[2]}</definedName>`:'')+(x[3]?`<definedName name="_xlnm.Print_Titles" localSheetId="${i}">${X(q(nm[i]))}!${x[3]}</definedName>`:'')).join('');
  const wbx=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>${nm.map((n,i)=>`<sheet name="${X(n)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets>${dn?`<definedNames>${dn}</definedNames>`:''}<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`;
  const WS='application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml',REL='http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
  return (typeof zip==='function'?zip:window.ofaZip)([
   ['[Content_Types].xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets.map((x,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="${WS}"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`],
   ['_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>'],
   ['docProps/core.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${X('BA Blind Counting '+title)}</dc:title><dc:creator>${APP} - dibuat oleh Lukian Prayoga</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().slice(0,19)}Z</dcterms:created></cp:coreProperties>`],
   ['xl/workbook.xml',wbx],
   ['xl/_rels/workbook.xml.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((x,i)=>`<Relationship Id="rId${i+1}" Type="${REL}worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length+1}" Type="${REL}styles" Target="styles.xml"/></Relationships>`],
   ['xl/styles.xml',STYLES],
   ...sheets.map((x,i)=>['xl/worksheets/sheet'+(i+1)+'.xml',x[1]])
  ]);
 }
 /* ---------- mode rekap per sesi (file blind_counting_YYYY-MM-DD.xlsx) ---------- */
 // Selisih Total Price = jumlah selisih mutlak per SKU; bersih = Scan − Cutoff.
 // Maka plus = (mutlak + bersih)/2 dan minus = (mutlak − bersih)/2, tepat sama dengan rincian per SKU.
 function parseSesi(rows,i,h){
  const c={bc:pick(h,'blindcountingid'),per:pick(h,'periodid'),smp:pick(h,'samplingid'),d:pick(h,'tanggal','date'),mcc:pick(h,'mclevel4code'),mc:pick(h,'mclevel4name','mclevel4'),
   pc:pick(h,'totalpricecutoff'),ps:pick(h,'totalpricescan'),sel:pick(h,'selisihtotalprice'),exp:pick(h,'qtyyangdiharapkan'),cnt:pick(h,'qtyyangdihitung'),
   sku:pick(h,'totalsku'),skuc:pick(h,'totalskudihitung'),pt:pick(h,'namapetugas'),st:pick(h,'status'),sst:pick(h,'statusstock'),inv:pick(h,'statusinvestigasi'),iss:pick(h,'statusissue'),done:pick(h,'selesaipada'),upd:pick(h,'diperbaruipada')};
  const out=[];
  rows.slice(i+1).forEach(r=>{
   const g=k=>c[k]>=0?r[c[k]]:'',t=k=>{const v=g(k);return blank(v)?'':String(v).replace(/\s+/g,' ').trim()};
   const bc=t('bc');if(!bc)return;
   const pc=num(g('pc')),ps=num(g('ps')),net=ps-pc,gross=Math.max(Math.abs(net),num(g('sel')));
   out.push({bc,per:t('per'),smp:t('smp'),d:day(g('d')),mcc:t('mcc'),mc:t('mc'),pc,ps,net,plus:(gross+net)/2,minus:-(gross-net)/2,gross,
    exp:num(g('exp')),cnt:num(g('cnt')),sku:num(g('sku')),skuc:num(g('skuc')),pt:cap(t('pt')),st:t('st'),sst:t('sst'),inv:t('inv'),iss:t('iss'),done:t('done')||t('upd')});
  });
  return out;
 }
 function buildSesi(rows,fileName){
  const per={},months={};rows.forEach(r=>{if(r.per)per[r.per]=1;if(r.d){const k=r.d.slice(0,7);months[k]=(months[k]||0)+1}});
  let ym='';const pk=Object.keys(per);
  if(pk.length===1){const m=pk[0].match(/(\d{2})(\d{2})$/);if(m)ym='20'+m[1]+'-'+m[2]}
  if(!ym)ym=Object.keys(months).sort((a,b)=>months[b]-months[a])[0]||'';
  const y=+ym.slice(0,4),mo=+ym.slice(5,7);
  const L=rows.slice().sort((a,b)=>a.d.localeCompare(b.d)||a.bc.localeCompare(b.bc)).map((r,k)=>Object.assign(r,{k,gap:r.cnt-r.exp,mis:r.gross!==0||r.cnt!==r.exp||/mismatch/i.test(r.sst)}));
  const ds=L.map(r=>r.d).filter(Boolean).sort(),sum=k=>L.reduce((t,r)=>t+r[k],0);
  const warn=[];
  if(pk.length>1)warn.push('File berisi '+pk.length+' periode BC ('+pk.join(', ')+'). Pastikan tarik data satu bulan.');
  const notClosed=L.filter(r=>r.st&&!/closed/i.test(r.st));if(notClosed.length)warn.push(notClosed.length+' sesi belum Closed: '+notClosed.slice(0,4).map(r=>r.bc.slice(-3)+' '+cap(r.mc)+' ('+r.st+')').join(', ')+(notClosed.length>4?'…':''));
  const unsolved=L.filter(r=>r.mis&&!/solved|matched/i.test(r.inv));if(unsolved.length)warn.push(unsolved.length+' sesi selisih investigasinya belum "Solved".');
  const skuGap=sum('sku')-sum('skuc');if(skuGap>0)warn.push(nf(skuGap)+' SKU dari '+nf(sum('sku'))+' tidak terhitung saat BC (Total SKU − Total SKU Dihitung).');
  return {mode:'sesi',ym,label:y?BULAN[mo-1]+' '+y:'',period:pk.join(', '),from:ds[0]||'',to:ds[ds.length-1]||'',
   st:{sesi:L.length,match:L.filter(r=>!r.mis).length,sku:sum('sku'),skuc:sum('skuc'),exp:sum('exp'),cnt:sum('cnt'),care:sum('pc'),scan:sum('ps'),gross:sum('gross')},
   rows:L,jenis:'akhir',tgl:today(),edit:{},warn,file:fileName,at:Date.now()};
 }
 function calcSesi(R){
  const L=R.rows.filter(r=>r.mis),sum=(a,k)=>a.reduce((t,r)=>t+r[k],0);
  const minus=L.filter(r=>r.net<0),plus=L.filter(r=>r.net>0),zero=L.filter(r=>r.net===0);
  return {L,minus,plus,zero,vPlus:sum(L,'plus'),vMinus:sum(L,'minus'),net:sum(L,'net'),gap:sum(L,'gap'),
   noRem:L.filter(r=>!remOf(R,r).trim()).length,open:L.filter(r=>!/solved|matched/i.test(r.inv||'')).length};
 }
 function workbookSesi(R){
  const c=cfg(),K=calcSesi(R),st=R.st,rows=[],mg=[],title=R.label||'BLIND COUNTING',dt=dateText(R.tgl),W=11;
  const push=r=>{rows.push(r);return rows.length};
  const all=(st0,list)=>[...Array(W).keys()].map(i=>[i,'',st0]).map(x=>{const f=list.find(y=>y[0]===x[0]);return f||x});
  const accV=st.care?Math.max(0,1-st.gross/st.care):0,accS=st.sesi?st.match/st.sesi:0;
  push({h:20,c:all(S.title,[[0,'EIGERINDO MPI',S.title],[3,'BERITA ACARA HASIL BLIND COUNTING',S.title],[9,'Periode',S.form],[10,R.period||'-',S.form]])});
  push({h:20,c:all(S.title,[[9,'Toko',S.form],[10,c.suffix||c.store,S.form]])});
  push({h:20,c:all(S.title,[[9,'Tanggal',S.form],[10,serialDay(R.tgl),S.formD]])});
  mg.push('A1:C3','D1:I3');
  push(null);
  push({c:[[0,'Perihal berita acara:',S.txt],[3,(R.jenis==='berjalan'?'☑':'☐')+'  Selisih stock di bulan berjalan',S.txt]]});
  push({c:[[3,(R.jenis==='akhir'?'☑':'☐')+'  Penyelesaian selisih stock (akhir periode)',S.txt]]});
  push(null);
  const para=`Pada hari ini ${dt.hari}, tanggal ${dt.tgl} telah direkap hasil blind counting ${c.store} periode ${cap(title)} (${R.from?dateText(R.from).tgl:''} – ${R.to?dateText(R.to).tgl:''}) sebanyak ${nf(st.sesi)} sesi dengan ${nf(st.skuc)} SKU terhitung. Sebanyak ${nf(st.match)} sesi sesuai dan ${nf(K.L.length)} sesi terdapat selisih stock dengan barang plus senilai ${rp(K.vPlus)} dan barang minus senilai ${rp(K.vMinus)}, sehingga nominal selisih bersih mencapai ${rp(K.net)}.`;
  let n=push({h:Math.max(28,13.5*lines(para,170)),c:[[0,para,S.para]]});mg.push(`A${n}:K${n}`);
  n=push({c:[[0,'Adapun ringkasan hasil serta rincian selisih per sesi blind counting adalah sebagai berikut:',S.para]]});mg.push(`A${n}:K${n}`);
  push(null);
  // ringkasan dua kolom
  n=push({h:16,c:all(S.th,[[0,'RINGKASAN HASIL',S.th]])});mg.push(`A${n}:K${n}`);
  const kvL=[['Sesi blind counting (sesuai · selisih)',nf(st.sesi)+' ('+nf(st.match)+' · '+nf(K.L.length)+')'],['SKU terhitung / total SKU',nf(st.skuc)+' / '+nf(st.sku)],['Qty CARE (sistem)',st.exp],['Qty fisik terhitung',st.cnt],['Selisih qty bersih',st.cnt-st.exp],['Akurasi sesi',accS]];
  const kvR=[['Nilai stok CARE (Rp)',st.care],['Nilai fisik / scan (Rp)',st.scan],['Barang plus (Rp)',K.vPlus],['Barang minus (Rp)',K.vMinus],['Selisih bersih (Rp)',K.net],['Akurasi nilai',accV]];
  const fmt=v=>typeof v==='string'?S.td:(v>0&&v<1&&v!==Math.round(v))?S.pct:S.tdN;
  kvL.forEach((l,i)=>{const r=kvR[i];n=push({c:all(S.td,[[0,l[0],S.td],[4,l[1],fmt(l[1])],[7,r[0],S.td],[10,r[1],fmt(r[1])]])});mg.push(`A${n}:D${n}`,`E${n}:G${n}`,`H${n}:J${n}`)});
  push(null);
  const h1=push({h:28,c:['No','Tanggal','Blind Counting ID','Kategori (MC Lv 4)','Qty CARE','Qty Fisik','Selisih Qty','Plus (Rp)','Minus (Rp)','Bersih (Rp)','Keterangan*'].map((t,i)=>[i,t,S.th])});
  let no=0;const subs=[];
  const section=(lab,st0,list,sub)=>{
   if(!list.length)return;
   const s=push({h:16,c:all(st0,[[0,lab,st0]])});mg.push(`A${s}:K${s}`);
   const f=rows.length+1;
   list.forEach(r=>{no++;const rem=remOf(R,r);push({h:lines(rem,30)>1?13.5*lines(rem,30):0,c:[[0,no,S.tdC],[1,serialDay(r.d),S.tdD],[2,r.bc,S.tdC],[3,r.mc,S.td],[4,r.exp,S.tdQ],[5,r.cnt,S.tdQ],[6,r.gap,S.tdQ],[7,r.plus,S.tdN],[8,r.minus,S.tdN],[9,r.net,S.tdN],[10,rem,S.td]]})});
   const l=rows.length,sm=k=>list.reduce((t,r)=>t+r[k],0);
   const t=push({h:16,c:[[0,'Subtotal '+sub,S.subL],[1,'',S.subL],[2,'',S.subL],[3,list.length+' sesi',S.subL],
    ...['exp','cnt','gap'].map((k,j)=>[4+j,sm(k),S.subQ,`SUM(${COL(4+j)}${f}:${COL(4+j)}${l})`]),...['plus','minus','net'].map((k,j)=>[7+j,sm(k),S.subN,`SUM(${COL(7+j)}${f}:${COL(7+j)}${l})`]),[10,'',S.subL]]});
   mg.push(`A${t}:C${t}`);subs.push(t);
  };
  section('A. SESI DENGAN SELISIH BERSIH MINUS',S.secM,K.minus,'minus');
  section('B. SESI DENGAN SELISIH BERSIH PLUS',S.secP,K.plus,'plus');
  section('C. SESI PLUS & MINUS SALING MENUTUP (bersih 0)',S.secZ,K.zero,'saling menutup');
  if(!subs.length){const e=push({c:all(S.td,[[0,'Tidak ada selisih stock pada periode ini.',S.td]])});mg.push(`A${e}:K${e}`)}
  const tf=k=>subs.length?subs.map(s=>k+s).join('+'):'0';
  const T=push({h:18,c:[[0,'Total Selisih',S.totL],[1,'',S.totL],[2,'',S.totL],[3,K.L.length+' sesi',S.totL],
   ...['exp','cnt','gap'].map((k,j)=>[4+j,K.L.reduce((t,r)=>t+r[k],0),S.totQ,tf(COL(4+j))]),[7,K.vPlus,S.totN,tf('H')],[8,K.vMinus,S.totN,tf('I')],[9,K.net,S.totN,tf('J')],[10,'',S.totL]]});
  mg.push(`A${T}:C${T}`);
  push(null);
  const five=approvers(K.net).length>3,nm=v=>'('+(v?String(v).toUpperCase():'____________________')+')';
  n=push({c:[[0,'Dibuat oleh',S.sigT],[3,'Diperiksa oleh',S.sigT],[4,'Disetujui oleh**',S.sigT]]});mg.push(`A${n}:C${n}`,`E${n}:K${n}`);
  for(let i=0;i<4;i++)push({h:20,c:[]});
  n=push({c:[[0,nm(c.n1),S.sigN],[3,nm(c.n2),S.sigN],[4,nm(c.n3),S.sigN],[7,nm(c.n4),S.sigN],...(five?[[10,nm(c.n5),S.sigN]]:[])]});mg.push(`A${n}:C${n}`,`E${n}:G${n}`,`H${n}:J${n}`);
  n=push({c:[[0,c.t1,S.sigT],[3,c.t2,S.sigT],[4,c.t3,S.sigT],[7,c.t4,S.sigT],...(five?[[10,c.t5,S.sigT]]:[])]});mg.push(`A${n}:C${n}`,`E${n}:G${n}`,`H${n}:J${n}`);
  push(null);
  ['* Keterangan diisi penyebab/penyelesaian selisih per sesi. Plus = nilai barang yang fisiknya lebih dari CARE, minus = nilai barang yang fisiknya kurang dari CARE (dari kolom Selisih Total Price & Total Price Cutoff/Scan).',
   '** Persetujuan sesuai nominal selisih: Rp5.000.000 oleh Head of Branch, Head of Regional Dept. · Rp10.000.000 ditambah Deputy Head of R&S Division · Rp15.000.000 ditambah Head of R&S Division'].forEach(t=>push({h:12,c:[[0,t,S.note]]}));
  const s1=sheetXml({rows,widths:[5,11.5,17,28,8,8,8,13,13,13,28],merges:mg,grid:false,land:true,footer:'BA Blind Counting '+cap(title)});

  // Rincian semua sesi
  const r2=[],m2=[];
  r2.push({h:20,c:[[0,'RINCIAN SESI BLIND COUNTING — '+title,S.title]]});m2.push('A1:T1');
  r2.push({c:[[0,c.store+' · periode '+(R.period||'-')+' · '+(R.from?dateText(R.from).tgl:'')+' – '+(R.to?dateText(R.to).tgl:'')+' · sumber '+(R.file||''),S.note]]});m2.push('A2:T2');
  const HD=['No','Tanggal','Blind Counting ID','Sampling ID','Kategori','Petugas','Total SKU','SKU Dihitung','Qty CARE','Qty Fisik','Selisih Qty','Nilai CARE (Rp)','Nilai Fisik (Rp)','Plus (Rp)','Minus (Rp)','Bersih (Rp)','Status','Status Stock','Investigasi','Keterangan'];
  r2.push({h:28,c:HD.map((t,i)=>[i,t,S.th])});
  R.rows.forEach((r,i)=>{const rem=remOf(R,r);r2.push({h:lines(rem,32)>1?13.5*lines(rem,32):0,c:[[0,i+1,S.tdC],[1,serialDay(r.d),S.tdD],[2,r.bc,S.tdC],[3,r.smp,S.tdC],[4,r.mc,S.td],[5,r.pt,S.td],[6,r.sku,S.tdQ],[7,r.skuc,S.tdQ],[8,r.exp,S.tdQ],[9,r.cnt,S.tdQ],[10,r.gap,S.tdQ],
   [11,r.pc,S.tdN],[12,r.ps,S.tdN],[13,r.plus,S.tdN],[14,r.minus,S.tdN],[15,r.net,S.tdN],[16,r.st||'-',S.tdC],[17,r.sst||'-',S.tdC],[18,r.inv||'-',S.tdC],[19,rem,S.td]]})});
  const e2=r2.length,tt=k=>R.rows.reduce((t,r)=>t+r[k],0);
  r2.push({h:18,c:[[0,'TOTAL',S.totL],...[1,2,3,4,5].map(i=>[i,'',S.totL]),...['sku','skuc','exp','cnt','gap'].map((k,j)=>[6+j,tt(k),S.totQ,`SUM(${COL(6+j)}4:${COL(6+j)}${e2})`]),...['pc','ps','plus','minus','net'].map((k,j)=>[11+j,tt(k),S.totN,`SUM(${COL(11+j)}4:${COL(11+j)}${e2})`]),...[16,17,18,19].map(i=>[i,'',S.totL])]});m2.push(`A${r2.length}:F${r2.length}`);
  const s2=sheetXml({rows:r2,widths:[5,11.5,17,16,24,22,7,8,7,7,7,15,15,12,12,12,9,9,9,30],merges:m2,land:true,frozen:3,filter:`A3:T${e2}`,footer:'Rincian Sesi BC '+cap(title)});

  // Ringkasan per petugas & per minggu
  const r3=[],m3=[];
  r3.push({h:20,c:[[0,'RINGKASAN BLIND COUNTING — '+title,S.title]]});m3.push('A1:H1');
  r3.push({c:[[0,c.store+' · '+(R.from?dateText(R.from).tgl:'')+' – '+(R.to?dateText(R.to).tgl:''),S.note]]});m3.push('A2:H2');
  r3.push(null);
  const grp=(label,keyOf)=>{
   r3.push({h:28,c:[label,'Sesi','Sesi selisih','SKU dihitung','Akurasi sesi','Plus (Rp)','Minus (Rp)','Bersih (Rp)'].map((t,i)=>[i,t,S.th])});
   const f=r3.length+1,G={};
   R.rows.forEach(r=>{const k=keyOf(r)||'-',o=G[k]||(G[k]={n:0,m:0,s:0,p:0,mi:0,ne:0});o.n++;if(r.mis)o.m++;o.s+=r.skuc;o.p+=r.plus;o.mi+=r.minus;o.ne+=r.net});
   Object.keys(G).sort().forEach(k=>{const o=G[k],i=r3.length+1;r3.push({c:[[0,k,S.td],[1,o.n,S.tdQ],[2,o.m,S.tdQ],[3,o.s,S.tdN],[4,o.n?(o.n-o.m)/o.n:0,S.pct,`IF(B${i}=0,0,(B${i}-C${i})/B${i})`],[5,o.p,S.tdN],[6,o.mi,S.tdN],[7,o.ne,S.tdN]]})});
   const l=r3.length,V=Object.values(G),sm=k=>V.reduce((t,o)=>t+o[k],0),i=r3.length+1;
   r3.push({h:18,c:[[0,'TOTAL',S.totL],[1,sm('n'),S.totQ,`SUM(B${f}:B${l})`],[2,sm('m'),S.totQ,`SUM(C${f}:C${l})`],[3,sm('s'),S.totN,`SUM(D${f}:D${l})`],[4,sm('n')?(sm('n')-sm('m'))/sm('n'):0,S.totP,`IF(B${i}=0,0,(B${i}-C${i})/B${i})`],[5,sm('p'),S.totN,`SUM(F${f}:F${l})`],[6,sm('mi'),S.totN,`SUM(G${f}:G${l})`],[7,sm('ne'),S.totN,`SUM(H${f}:H${l})`]]});
   r3.push(null);
  };
  grp('Petugas',r=>r.pt);
  grp('Minggu (Senin)',r=>{if(!r.d)return '';const p=r.d.split('-').map(Number),d=new Date(Date.UTC(p[0],p[1]-1,p[2]));d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return dateText(d.toISOString().slice(0,10)).tgl});
  const s3=sheetXml({rows:r3,widths:[30,8,10,12,11,14,14,14],merges:m3,footer:'Ringkasan BC '+cap(title)});
  return pack(R,[['BA BC '+title,s1,`$A$1:$K$${rows.length}`,`$${h1}:$${h1}`],['Rincian Sesi',s2,'',`$3:$3`,`$A$3:$T$${e2}`],['Ringkasan',s3]]);
 }
 const rowSesi=(r,k)=>`<div class="bc-it"><span><b>${esc(cap(r.mc)||r.bc)}</b><small>${esc(r.bc)} · ${r.d?esc(r.d.slice(8)+'/'+r.d.slice(5,7)):''}${r.pt?' · '+esc(r.pt):''} · CARE ${nf(r.exp)} → fisik ${nf(r.cnt)}</small></span><em class="${k==='minus'||(!k&&r.net<0)?'m':'p'}">${rp(k?r[k]:r.net)}<small>${k?'bersih '+rp(r.net):(r.gap>0?'+':'')+nf(r.gap)+' pcs'}</small></em></div>`;
 const rpj=v=>Math.abs(v)>=1e6?(v<0?'-':'')+'Rp'+(Math.abs(v)/1e6).toFixed(1).replace('.',',')+' jt':rp(v);
 function renderSesi(b){
  const R=rep,K=calcSesi(R),st=R.st,ap=approvers(K.net),c=cfg(),accS=st.sesi?st.match/st.sesi:0,accV=st.care?Math.max(0,1-st.gross/st.care):0;
  $id('bcSub').textContent=cap(R.label)+' · '+nf(st.sesi)+' sesi BC · '+nf(st.skuc)+' SKU dihitung';
  const top=k=>K.L.filter(r=>r[k]!==0).sort((x,y)=>Math.abs(y[k])-Math.abs(x[k])).slice(0,4).map(r=>rowSesi(r,k)).join('');
  const hist=Object.entries(H.conf('bcHist')||{}).sort((a,b)=>a[0].localeCompare(b[0])).slice(-6);
  b.innerHTML=`<div class="wk-hero"><div><span>Selisih bersih</span><b class="${K.net<0?'bc-neg':''}">${rp(K.net)}</b></div><em>${nf(K.L.length)} dari ${nf(st.sesi)} sesi selisih<small>${R.from?R.from.slice(8)+'/'+R.from.slice(5,7):''}–${R.to?R.to.slice(8)+'/'+R.to.slice(5,7):''} · ${esc(R.period||'')}</small></em></div>
   <div class="ks-tiles"><div class="iv-tile bc-t m"><small>Barang minus</small><b title="${rp(K.vMinus)}">${rpj(K.vMinus)}</b><span>${nf(K.L.filter(r=>r.minus).length)} sesi</span></div><div class="iv-tile bc-t p"><small>Barang plus</small><b title="${rp(K.vPlus)}">${rpj(K.vPlus)}</b><span>${nf(K.L.filter(r=>r.plus).length)} sesi</span></div><div class="iv-tile bc-t"><small>Akurasi nilai</small><b>${(accV*100).toFixed(1).replace('.',',')}%</b><span>${nf(st.match)}/${nf(st.sesi)} sesi</span></div></div>
   ${R.warn.length?`<div class="ks-warn">${R.warn.map(w=>'⚠ '+esc(w)).join('<br>')}</div>`:''}
   <div class="bc-cols"><div><p class="wk-p bc-h m"><b>Minus terbesar</b><span>per sesi</span></p>${top('minus')||'<p class="hint">Tidak ada barang minus.</p>'}</div>
   <div><p class="wk-p bc-h p"><b>Plus terbesar</b><span>per sesi</span></p>${top('plus')||'<p class="hint">Tidak ada barang plus.</p>'}</div></div>
   <p class="hint">Qty CARE ${nf(st.exp)} → fisik ${nf(st.cnt)} pcs (${st.cnt-st.exp>0?'+':''}${nf(st.cnt-st.exp)}) · nilai CARE ${rp(st.care)}${K.noRem?` · ${K.noRem} sesi selisih belum ada keterangan (<button type="button" class="bc-lnk" data-bc="list">isi</button>, opsional)`:''}</p>
   <div class="bc-form"><label class="ks-f"><span>Tanggal BA</span><input class="in" type="date" id="bcTgl" value="${esc(R.tgl||today())}"></label>
    <label class="ks-f"><span>Perihal</span><select class="in" id="bcJenis"><option value="akhir"${R.jenis==='akhir'?' selected':''}>Penyelesaian selisih (akhir periode)</option><option value="berjalan"${R.jenis==='berjalan'?' selected':''}>Selisih di bulan berjalan</option></select></label></div>
   <p class="hint bc-ap">Nominal ${rp(Math.abs(K.net))} → ${ap.length?'persetujuan: '+esc(ap.join(', ')):'di bawah Rp5.000.000, cukup dibuat '+esc(c.t1)+' &amp; diperiksa '+esc(c.t2)}.</p>
   <div class="ks-act"><button class="btn" type="button" data-bc="xlsx">⬇ Unduh BA Excel siap tanda tangan</button><button class="btn ghost" type="button" data-bc="list">Rincian &amp; keterangan</button></div>
   ${hist.length>1?`<div class="bc-hist">${hist.map(([k,v])=>`<span><small>${esc(cap(BULAN[+k.slice(5,7)-1]).slice(0,3))} ${k.slice(2,4)}</small><b class="${v.net<0?'bc-neg':''}">${rp(v.net)}</b></span>`).join('')}</div>`:''}
   <p class="hint">Sumber: ${esc(R.file||'')} · tanda tangan dikosongkan untuk ${esc(c.n1||c.t1)} &amp; ${esc(c.n2||c.t2)}.</p>`;
  $id('bcTgl').onchange=e=>{rep.tgl=e.target.value||today();save()};
  $id('bcJenis').onchange=e=>{rep.jenis=e.target.value;save()};
 }
 function showListSesi(){
  const R=rep,K=calcSesi(R);
  const item=r=>`<div class="bc-li"><div class="bc-it"><span><b>${esc(cap(r.mc)||r.bc)}</b><small>${esc(r.bc)} · ${r.d?esc(r.d.slice(8)+'/'+r.d.slice(5,7)):''}${r.pt?' · '+esc(r.pt):''} · CARE ${nf(r.exp)} → fisik ${nf(r.cnt)}${/solved|matched/i.test(r.inv||'')?'':' · <b style="color:#d33a40">belum solved</b>'}</small><small>${r.plus?'<span style="color:#1a8a49">plus '+rp(r.plus)+'</span>':''}${r.plus&&r.minus?' · ':''}${r.minus?'<span style="color:#d33a40">minus '+rp(r.minus)+'</span>':''}</small></span><em class="${r.net<0?'m':'p'}">${rp(r.net)}<small>${r.gap>0?'+':''}${nf(r.gap)} pcs</small></em></div>
   <input class="in" data-bck="${r.k}" value="${esc(remOf(R,r))}" placeholder="Keterangan penyebab / penyelesaian (opsional)"></div>`;
  const sec=(lab,cls,list,v)=>list.length?`<p class="wk-p bc-h ${cls}"><b>${lab}</b><span>${list.length} sesi · ${rp(v)}</span></p>${list.map(item).join('')}`:'';
  const sm=(a,k)=>a.reduce((t,r)=>t+r[k],0);
  openModal('Sesi selisih '+cap(R.label),`<p class="hint" style="margin:0 0 8px">Satu baris = satu sesi blind counting. Keterangan yang diisi di sini ikut masuk ke Excel.</p>
   <div class="ks-list bc-list">${sec('A. Selisih bersih minus','m',K.minus,sm(K.minus,'net'))}${sec('B. Selisih bersih plus','p',K.plus,sm(K.plus,'net'))}${sec('C. Plus & minus saling menutup','',K.zero,0)}${K.L.length?'':'<p class="hint">Semua sesi sesuai, tidak ada selisih.</p>'}</div>`);
  document.querySelectorAll('[data-bck]').forEach(inp=>inp.addEventListener('input',()=>{const r=rep.rows[+inp.dataset.bck];rep.edit=rep.edit||{};if(!inp.value.trim())delete rep.edit[r.k];else rep.edit[r.k]=inp.value;save();clearTimeout(showListSesi.t);showListSesi.t=setTimeout(render,400)}));
 }

 const book=R=>R.mode==='sesi'?workbookSesi(R):workbook(R);
 const fileName=R=>{const c=cfg();return (c.file+(R.mode!=='sesi'&&R.fmt==='mc4'?' per MC L4':'')+(R.mode!=='sesi'&&R.jenis==='berjalan'?' (berjalan s.d. '+dateText(toOf(R)).tgl+')':'')+' '+cap(R.label||'')+(c.suffix?' - '+c.suffix:'')).replace(/[\\/:*?"<>|]+/g,' ').replace(/\s+/g,' ').trim()+'.xlsx'};
 function download(R){
  const blob=book(R),name=fileName(R);
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);
  if(window.ofaToast)window.ofaToast('Excel diunduh: '+name);
  return name;
 }

 /* ---------- tampilan kartu ---------- */
 const rowHtml=r=>`<div class="bc-it"><span><b>${esc(r.nm||'SKU '+r.sku)}</b><small>${esc(r.sku)} · ${esc(r.bin||'-')} · ${r.d?esc(r.d.slice(8)+'/'+r.d.slice(5,7)):''} · CARE ${nf(r.exp)} → fisik ${nf(r.cnt)}</small></span><em class="${r.nom<0?'m':'p'}">${r.gap>0?'+':''}${nf(r.gap)} pcs<small>${rp(r.nom)}</small></em></div>`;
 function render(){
  const b=$id('bcBody');if(!b)return;
  if(rep&&rep.mode!=='sesi'&&missing()&&applyNames())save();
  if(!rep){b.innerHTML=`<p class="dp-empty">Upload file <b>blind_counting_details_BCP…xlsx</b> hasil export sistem setelah BC sebulan selesai. Barang <b>plus</b> dan <b>minus</b> per SKU dipisah otomatis, ${configured()?'nama produk diambil dari data stok':'nama produk diisi dari file daftar SKU (opsional)'}, lalu Berita Acara (REG-FRM-35) siap diunduh dan ditandatangani.</p>`;$id('bcSub').textContent='Berita acara blind counting bulanan · barang plus & minus';return}
  if(rep.mode==='sesi')return renderSesi(b);
  const R=rep,K=calc(R),st=R.st||{},acc=st.lines?st.match/st.lines:0,ap=approvers(K.net),miss=missing(),c=cfg();
  $id('bcSub').textContent=cap(R.label)+' · '+nf(st.sesi||0)+' sesi BC · '+nf(st.lines||0)+' baris dihitung';
  const top=(a,asc)=>a.slice().sort((x,y)=>asc?x.nom-y.nom:y.nom-x.nom).slice(0,4).map(rowHtml).join('');
  const hist=Object.entries(H.conf('bcHist')||{}).sort((a,b)=>a[0].localeCompare(b[0])).slice(-6);
  b.innerHTML=`<div class="wk-hero"><div><span>Selisih bersih (plus − minus) · ${scopeL(R)}</span><b class="${K.net<0?'bc-neg':''}">${rp(K.net)}</b></div><em>${nf(K.L.length)} baris selisih<small>${R.from?R.from.slice(8)+'/'+R.from.slice(5,7):''}–${toOf(R)?toOf(R).slice(8)+'/'+toOf(R).slice(5,7):''} ${esc(cap(R.label))}${R.jenis==='berjalan'?' · berjalan':''}</small></em></div>
   <div class="ks-tiles"><div class="iv-tile bc-t m"><small>Barang minus</small><b>${nf(-K.qMinus)} pcs</b><span>${rp(K.vMinus)}</span></div><div class="iv-tile bc-t p"><small>Barang plus</small><b>${nf(K.qPlus)} pcs</b><span>${rp(K.vPlus)}</span></div><div class="iv-tile bc-t"><small>Akurasi baris</small><b>${(acc*100).toFixed(1).replace('.',',')}%</b><span>${nf(st.match||0)}/${nf(st.lines||0)} sesuai</span></div></div>
   ${R.sesiM?`<p class="hint" style="margin:8px 0 0">✓ ${R.sesiM.n} sesi Matched di sistem (${R.sesiM.ids.map(esc).join(', ')}) tidak dimasukkan ke selisih.</p>`:''}<div class="bc-seg bc-seg3" role="group" aria-label="Cakupan berita acara"><button type="button" data-bcs="all" class="${R.scope!=='ops'&&R.scope!=='sys'?'on':''}">Seluruh selisih<small>${nf(R.rows.length)} baris</small></button><button type="button" data-bcs="ops" class="${R.scope==='ops'?'on':''}">Operasional<small>${nf(R.rows.length-K.sys)} baris</small></button><button type="button" data-bcs="sys" class="${R.scope==='sys'?'on':''}">Sistem<small>${nf(K.sys)} baris</small></button></div>
   ${(miss||K.noRem||K.open||R.warn.length)?`<div class="ks-warn">${miss?`⚠ ${miss} SKU belum ada di database nama produk. ${configured()?'<button type="button" class="bc-lnk" data-bc="names">Ambil nama dari database</button> atau u':'U'}pload file berisi kolom <b>SKU Name</b> &amp; <b>SKU Code</b> (mis. export inventory by bin / inventory by SKU) lewat tombol ⇪ Upload untuk mengisi nama.<br>`:''}${K.noRem?`⚠ ${K.noRem} baris belum ada keterangan penyebab/penyelesaian. <button type="button" class="bc-lnk" data-bc="list">Isi sekarang</button><br>`:''}${K.open?(()=>{const O=K.L.filter(r=>!/solved/i.test(r.inv||'')),S={};O.forEach(r=>{const k=r.bc||'-';S[k]=S[k]||{n:0,st:r.sbc||''};S[k].n++});const ks=Object.keys(S),cp=ks.filter(k=>/complete/i.test(S[k].st));return `⚠ ${K.open} baris investigasinya belum "Solved" di file sistem${cp.length===ks.length?`: ${ks.length} sesi masih berstatus <b>Completed</b> (belum <b>Closed</b>)`:''} — ${ks.map(k=>esc(k)+(S[k].st?' ('+esc(S[k].st)+')':'')).join(', ')}. Selesaikan investigasi sesi ini di sistem sampai Closed/Solved, lalu export &amp; upload ulang.<br>`})():''}${R.warn.map(w=>'⚠ '+esc(w)).join('<br>')}</div>`:''}
   <div class="bc-cols"><div><p class="wk-p bc-h m"><b>Minus terbesar</b><span>${nf(K.minus.length)} baris</span></p>${top(K.minus,true)||'<p class="hint">Tidak ada barang minus.</p>'}</div>
   <div><p class="wk-p bc-h p"><b>Plus terbesar</b><span>${nf(K.plus.length)} baris</span></p>${top(K.plus,false)||'<p class="hint">Tidak ada barang plus.</p>'}</div></div>
   ${K.pair.size?`<p class="hint">${K.pair.size} SKU tercatat plus di satu bin dan minus di bin lain (kemungkinan salah bin/scan) — cek di rincian.</p>`:''}
   <div class="bc-form"><label class="ks-f"><span>Tanggal BA</span><input class="in" type="date" id="bcTgl" value="${esc(R.tgl||today())}"></label>
    <label class="ks-f"><span>Perihal</span><select class="in" id="bcJenis"><option value="akhir"${R.jenis==='akhir'?' selected':''}>Penyelesaian selisih (akhir periode)</option><option value="berjalan"${R.jenis==='berjalan'?' selected':''}>Selisih di bulan berjalan</option></select></label>${R.jenis==='berjalan'?`<label class="ks-f"><span>Ambil data s.d. tanggal</span><input class="in" type="date" id="bcCut" value="${esc(R.cut||R.to||'')}" min="${esc(R.from||'')}" max="${esc(R.to||'')}"></label>`:''}</div>${R.jenis==='berjalan'?`<p class="hint" style="margin:6px 0 0">Bulan berjalan: data BC ${esc(R.from?dateText(R.from).tgl:'')} s.d. ${esc(toOf(R)?dateText(toOf(R)).tgl:'')} — sesi setelah tanggal itu tidak dihitung. Investigasi yang belum Solved wajar di bulan berjalan; isi kolom penyebab.</p>`:''}<p class="wk-p" style="margin:14px 0 6px"><b>Format berita acara</b></p><div class="bc-seg" role="group" aria-label="Format berita acara"><button type="button" data-bcf="sku" class="${R.fmt!=='mc4'?'on':''}">Per SKU<small>barang minus &amp; plus per SKU</small></button><button type="button" data-bcf="mc4" class="${R.fmt==='mc4'?'on':''}">Per MC Level 4<small>Fisik/CARE per kategori</small></button></div>${mcBlock(R)}
   <p class="hint bc-ap">Nominal ${rp(Math.abs(K.net))} → ${ap.length?'persetujuan: '+esc(ap.join(', ')):'di bawah Rp5.000.000, cukup dibuat '+esc(c.t1)+' &amp; diperiksa '+esc(c.t2)}.</p>
   <div class="ks-act"><button class="btn" type="button" data-bc="xlsx">⬇ Unduh BA Excel siap tanda tangan</button><button class="btn ghost" type="button" data-bc="list">Rincian &amp; keterangan</button></div>
   ${hist.length>1?`<div class="bc-hist">${hist.map(([k,v])=>`<span><small>${esc(cap(BULAN[+k.slice(5,7)-1]).slice(0,3))} ${k.slice(2,4)}</small><b class="${v.net<0?'bc-neg':''}">${rp(v.net)}</b></span>`).join('')}</div>`:''}
   <p class="hint">Sumber: ${esc(R.file||'')} · tanda tangan dikosongkan untuk ${esc(c.n1||c.t1)} &amp; ${esc(c.n2||c.t2)}.</p>`;
  $id('bcTgl').onchange=e=>{rep.tgl=e.target.value||today();save()};
  $id('bcJenis').onchange=e=>{rep.jenis=e.target.value;if(rep.jenis==='berjalan'&&!rep.cut)rep.cut=rep.to;save();render()};
  if($id('bcCut'))$id('bcCut').onchange=e=>{let v=e.target.value||rep.to;if(rep.from&&v<rep.from)v=rep.from;if(rep.to&&v>rep.to)v=rep.to;rep.cut=v;save();render()};
  if($id('bcWhy'))$id('bcWhy').oninput=e=>{rep.why=e.target.value;save()};
 }
 function remember(){
  const sesi=rep.mode==='sesi',K=sesi?calcSesi(rep):calc(rep),h=Object.assign({},H.conf('bcHist')||{});
  h[rep.ym]={net:K.net,plus:K.vPlus,minus:K.vMinus,n:K.L.length,acc:sesi?(rep.st.sesi?rep.st.match/rep.st.sesi:0):(rep.st&&rep.st.lines?rep.st.match/rep.st.lines:0)};
  Object.keys(h).sort().slice(0,-12).forEach(k=>delete h[k]);H.setConf('bcHist',h);
 }
 function showList(){
  const R=rep;if(!R)return;if(R.mode==='sesi')return showListSesi();const K=calc(R);
  const item=r=>`<div class="bc-li${inScope(R,r)?'':' off'}"><div class="bc-it"><span><b>${esc(r.nm||'SKU '+r.sku)}</b><small>${esc(r.sku)} · ${esc(r.bin||'-')} · ${esc(r.mc||'')} · ${r.d?esc(r.d.slice(8)+'/'+r.d.slice(5,7)):''} · ${esc(r.iss||'belum ada status')}${/solved|matched/i.test(r.inv||'')?'':' · <b style="color:#d33a40">belum solved</b>'}${K.pair.has(r.sku)?' · plus/minus antar bin':''}</small></span><em class="${r.nom<0?'m':'p'}">${r.gap>0?'+':''}${nf(r.gap)} pcs<small>${rp(r.nom)}</small></em></div>
   <input class="in" data-bck="${r.k}" value="${esc(remOf(R,r))}" placeholder="Penyebab / penyelesaian selisih"></div>`;
  const rest=R.rows.filter(r=>!inScope(R,r));
  openModal('Rincian selisih '+cap(R.label),`<p class="hint" style="margin:0 0 8px">Keterangan diambil dari kolom Remark sistem dan boleh diubah. Yang diubah di sini ikut masuk ke Excel.</p>
   <div class="ks-list bc-list"><p class="wk-p bc-h m"><b>A. Barang minus</b><span>${nf(-K.qMinus)} pcs · ${rp(K.vMinus)}</span></p>${K.minus.map(item).join('')||'<p class="hint">Tidak ada.</p>'}
   <p class="wk-p bc-h p"><b>B. Barang plus</b><span>${nf(K.qPlus)} pcs · ${rp(K.vPlus)}</span></p>${K.plus.map(item).join('')||'<p class="hint">Tidak ada.</p>'}
   ${rest.length?`<p class="wk-p bc-h"><b>Tidak masuk BA (di luar cakupan${R.jenis==='berjalan'&&R.cut?' / setelah '+esc(dateText(R.cut).tgl):''})</b><span>${rest.length} baris</span></p>${rest.map(item).join('')}`:''}</div>`);
  document.querySelectorAll('[data-bck]').forEach(inp=>inp.addEventListener('input',()=>{const r=rep.rows[+inp.dataset.bck];rep.edit=rep.edit||{};if(inp.value===(r.rem||''))delete rep.edit[r.k];else rep.edit[r.k]=inp.value;save();clearTimeout(showList.t);showList.t=setTimeout(render,400)}));
 }
 function settings(){
  const c=cfg(),f=(k,l,ph)=>`<label class="ks-f"><span>${l}</span><input class="in" id="bc_${k}" value="${esc(c[k])}" placeholder="${esc(ph||'')}"></label>`;
  openModal('Pengaturan BA Blind Counting',`<div class="ks-form">${f('store','Nama toko di kalimat BA','mis. Eiger Store Malioboro (7xxx)')}${f('form','Nomor formulir')}${f('rev','Revisi')}
   <p class="wk-p" style="margin:10px 0 2px"><b>Dibuat oleh</b></p>${f('t1','Jabatan')}${f('n1','Nama','Nama Store Head')}
   <p class="wk-p" style="margin:10px 0 2px"><b>Diperiksa oleh</b></p>${f('t2','Jabatan')}${f('n2','Nama','Nama atasan pemeriksa')}
   <p class="wk-p" style="margin:10px 0 2px"><b>Disetujui oleh</b> (kosongkan nama bila belum tahu)</p>${f('t3','Jabatan 1')}${f('n3','Nama 1')}${f('t4','Jabatan 2')}${f('n4','Nama 2')}${f('t5','Jabatan 3 (selisih ≥ Rp15 juta)')}${f('n5','Nama 3')}
   <label class="ks-f"><span>Tanda nominal (format MC Level 4)</span><select class="in" id="bc_balik"><option value="">Ikuti gap: barang plus = +, minus = −</option><option value="1"${c.balik?' selected':''}>Dibalik: barang minus = +, plus = −</option></select></label>${f('file','Awalan nama file')}${f('suffix','Akhiran nama file','mis. 7xxx - NAMA TOKO')}</div>
   <div class="row" style="margin-top:12px"><button class="btn" type="button" id="bcSave">Simpan</button><button class="btn ghost" type="button" id="bcReset">Kembalikan bawaan</button></div>`);
  $id('bcSave').onclick=()=>{const v={};Object.keys(DEF).forEach(k=>{const e=$id('bc_'+k);v[k]=e?e.value.trim():DEF[k]});['store','form','t1','t2','t3','t4','t5','file'].forEach(k=>{if(!v[k])v[k]=DEF[k]});H.setConf('bcCfg',v);close();render();if(window.ofaToast)window.ofaToast('Pengaturan BA disimpan')};
  $id('bcReset').onclick=()=>{H.setConf('bcCfg',null);close();render()};
 }
 async function names(){
  const s=$id('bcStatus');s.className='iv-status';s.textContent='Mengambil nama produk dari database…';
  try{const m0=missing();await fetchNames();save();render();const m=missing(),n=Math.max(m0-m,0);const tot=rep&&rep.rows?rep.rows.length:0;s.textContent=(m?'✓ '+nf(tot-m)+' dari '+nf(tot)+' SKU sudah ada nama'+(n?' ('+n+' baru dari database)':''):'✓ Semua SKU sudah ada nama')+(m?' · '+m+' SKU masih kosong — upload file inventory by bin / berisi SKU Name & SKU Code':'');}
  catch(e){s.className='iv-status err';s.textContent='Gagal: '+(e.message||e)+' Upload file berisi kolom SKU Name & SKU Code (mis. Stock Database).'}
 }
 function sesiMatched(R){
  const S={},ids=[];(R.rows||[]).forEach(r=>{const k=r.bc||'';(S[k]=S[k]||[]).push(r)});
  Object.keys(S).forEach(k=>{const L=S[k];if(!k||L.length<2)return;
   if(L.some(r=>/solved/i.test(r.inv||''))||!L.every(r=>!r.sbc||/complete/i.test(r.sbc)))return;
   if(L.reduce((a,r)=>a+(Number(r.gap)||0),0)!==0)return;
   ids.push(k);L.forEach(r=>{r.auto=1})});
  const out=(R.rows||[]).filter(r=>r.auto);
  if(out.length){R.rows=R.rows.filter(r=>!r.auto).map((r,i)=>Object.assign(r,{k:i}));if(R.st)R.st.match+=out.length}
  R.sesiM=ids.length?{n:ids.length,rows:out.length,ids}:null;return R;
 }
 async function pickFile(file){
  const s=$id('bcStatus');s.className='iv-status';s.textContent='Membaca '+file.name+'…';
  try{
   const p=await parse(file);
   if(p.kind==='names'){
    let m={};try{m=JSON.parse(BS.getItem(NK)||'{}')}catch(e){}
    Object.assign(m,p.names);try{BS.setItem(NK,JSON.stringify(m))}catch(e){}H.log('nama','',Object.keys(p.names).length+' SKU');
    const n=applyNames();if(rep)save();render();
    s.textContent='✓ Daftar nama '+nf(Object.keys(p.names).length)+' SKU disimpan'+(rep?' · '+n+' nama terisi'+(missing()?' · '+missing()+' masih kosong':''):'. Sekarang upload file blind_counting_details.');
    return;
   }
   if(p.kind==='sesi'){
    const R=buildSesi(p.rows,file.name),old=rep&&rep.ym===R.ym?rep:null;
    if(old){R.jenis=old.jenis;R.tgl=old.tgl;if(old.mode==='sesi'){const o={};old.rows.forEach(r=>{if(old.edit&&old.edit[r.k]!=null)o[r.bc]=old.edit[r.k]});R.rows.forEach(r=>{if(o[r.bc]!=null)R.edit[r.k]=o[r.bc]})}}
    rep=R;save();remember();render();
    s.textContent='✓ '+nf(R.st.sesi)+' sesi BC '+cap(R.label)+' terbaca · '+calcSesi(R).L.length+' sesi ada selisih';H.log('upload',cap(R.label),'rekap sesi · '+R.st.sesi+' sesi');
    return;
   }
   const R=sesiMatched(build(p.rows,file.name));
   const old=rep&&rep.ym===R.ym&&rep.mode!=='sesi'?rep:null;
   if(rep&&rep.fmt)R.fmt=rep.fmt;
   if(old){R.cut=old.cut&&old.cut!==old.to?old.cut:R.to;R.why=old.why;R.mcEdit=old.mcEdit||{}}
   if(old){R.scope=old.scope;R.jenis=old.jenis;R.tgl=old.tgl;const o={};old.rows.forEach(r=>{if(old.edit&&old.edit[r.k]!=null)o[r.sku+'|'+r.bin+'|'+r.d]=old.edit[r.k]});R.rows.forEach(r=>{const v=o[r.sku+'|'+r.bin+'|'+r.d];if(v!=null)R.edit[r.k]=v})}
   rep=R;applyNames();save();remember();render();
   s.textContent='✓ '+nf(R.st.lines)+' baris BC '+cap(R.label)+' terbaca · '+R.rows.length+' baris selisih';H.log('upload',cap(R.label),'rincian · '+R.st.lines+' baris · '+R.rows.length+' selisih');
   if(missing()&&configured()&&(H.fetchNames?localStorage.getItem('salesTrackingPin'):true))names();
  }catch(e){s.className='iv-status err';s.textContent='Gagal membaca file: '+(e.message||e)}
 }
 $id('bcUp').onclick=()=>$id('bcFile').click();
 $id('bcFile').onchange=e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(f)pickFile(f)};
 $id('bcCfg').onclick=()=>(window.ofaHeadGate||(g=>g()))(settings);
 box.addEventListener('click',e=>{
  const s=e.target.closest('[data-bcs]');if(s&&rep){rep.scope=s.dataset.bcs;save();remember();render();return}
  const fm=e.target.closest('[data-bcf]');if(fm&&rep){rep.fmt=fm.dataset.bcf;save();render();return}
  const a=e.target.closest('[data-bc]');if(!a||!rep)return;
  if(a.dataset.bc==='xlsx'){const c=cfg();if(!c.store||!c.n1){if(window.ofaToast)window.ofaToast('Isi dulu nama toko & nama Store Head');settings();return}download(rep);H.log('unduh',cap(rep.label||''),rep.mode==='sesi'?'rekap sesi':'rincian');try{document.dispatchEvent(new CustomEvent('shk:rayakan',{detail:{k:'bc',teks:'BA '+cap(rep.label||'')+' siap dicetak dan ditandatangani'}}))}catch(x){}}
  if(a.dataset.bc==='list')showList();
  if(a.dataset.bc==='mclist')showListMc();
  if(a.dataset.bc==='names')names();
 });
 if(rep&&missing()&&applyNames())save();
 // SH Kit: database nama produk Hub diunduh/diperbarui otomatis di latar belakang; BA yang masih ada SKU tanpa nama ikut dilengkapi
 if(!H.fetchNames&&H.api&&ST.reg)setTimeout(()=>{if(rep&&missing())names();else pullDb().then(()=>{if(rep&&missing()&&applyNames()){save();render()}})},2500);
 window.bcRender=render;window.ofaBcXlsx=R=>book(R||rep);
 window.shkNamaSku=k=>{try{return nameMap()[String(k==null?'':k).trim()]||''}catch(e){return ''}};
 render();
};
