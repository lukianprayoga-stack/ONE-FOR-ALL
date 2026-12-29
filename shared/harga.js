/* Modul bersama OFA Hub & Store Head Kit — satu kode untuk dua aplikasi.
   Perbedaan antar-aplikasi (nama aplikasi di cetakan, tempat penyimpanan, catatan aktivitas)
   diambil dari objek host H yang disiapkan masing-masing aplikasi. */
/* ====== CEK KENAIKAN HARGA (file perubahan harga dari email × inventory by bin toko) ======
 * File perubahan harga diupload sendiri di perangkat (berulang tiap tahun, susunan template sama) dan tidak dikirim ke server.
 * Sheet dibaca otomatis bila punya kolom kode artikel (Generic Article / Material), harga lama (SRP SEBELUM NYA)
 * dan harga baru (NAIK HARGA / TURUN HARGA), atau dua kolom HARGA NASIONAL (lama & baru). Sheet lain dilewati. */
(window.SHKMOD=window.SHKMOD||{}).harga=function(ST,BIG,stSave,H){
 const APP=H.app||'Store Head Kit';
 const box=document.getElementById('nh');if(!box)return;
 const $id=i=>document.getElementById(i);
 const DK='bcapp_naik',IK='bcapp_inv',LIM=60;
 const nf=v=>Math.round(Number(v)||0).toLocaleString('id-ID'),rp=v=>'Rp'+nf(v);
 const p2=n=>('0'+n).slice(-2);
 const BLN=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
 const B3={jan:1,feb:2,mar:3,apr:4,mei:5,may:5,jun:6,jul:7,agu:8,ags:8,aug:8,sep:9,okt:10,oct:10,nov:11,des:12,dec:12};
 const tgl=k=>{const p=String(k||'').slice(0,10).split('-').map(Number);return p.length===3&&p[1]?p[2]+' '+BLN[p[1]-1]+' '+p[0]:''};
 const tglTs=ts=>{const d=new Date(ts);return isNaN(d)?'':d.getDate()+' '+BLN[d.getMonth()]+' '+d.getFullYear()};
 const today=()=>{const d=new Date();return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
 const selisihHari=(a,b)=>Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/864e5);
 const clean=v=>String(v==null?'':v).replace(/\s+/g,' ').trim();
 const cap=s=>String(s||'').toLowerCase().replace(/(^|\s)\S/g,m=>m.toUpperCase());
 const norm=s=>clean(s).toLowerCase().replace(/[^a-z0-9]/g,'');
 const E=v=>String(v==null?'':v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 let db=null,view={tab:'naik',mode:'art',q:'',cat:'',lim:LIM,dae:null},invCache=null;
 try{db=JSON.parse(BIG.getItem(DK)||'null')}catch(e){db=null}
 const inv=()=>{const s=BIG.getItem(IK);if(!s)return null;if(invCache&&invCache.s===s)return invCache.v;let v=null;try{v=JSON.parse(s)}catch(e){v=null}invCache={s,v};return v};

 /* ---------- baca file perubahan harga ---------- */
 function loadXlsx(){
  if(window.XLSX)return Promise.resolve();
  return new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';s.onload=ok;s.onerror=()=>no(new Error('Pembaca Excel gagal dimuat. Periksa koneksi.'));document.head.appendChild(s)});
 }
 const RX={kode:/^(genericarticle|genericartikel|generic|genericcode|material|artsap|artikel|article|kodeartikel|skucode|sku)$/,
  nama:/^(articledescription|artikeldescription|description|deskripsi|namaartikel|namaproduk|skuname|nama)$/,
  lama:/^(srpsebelum\w*|hargasebelum\w*|hargalama|srplama|lama)$/,baru:/^(naikharga|turunharga|hargabaru|srpbaru|srpsesudah|hargasesudah|baru)$/,
  nas:/^harganasional/,l3:/^mclv3(desc)?$/,l4:/^mclv4(desc)?$/,tipe:/^producttype$/};
 const ymd=(y,m,d)=>{y=Number(y);if(y<100)y+=2000;m=Number(m);d=Number(d);return y>=2000&&y<2100&&m>=1&&m<=12&&d>=1&&d<=31?y+'-'+p2(m)+'-'+p2(d):''};
 // tanggal berlaku dari judul kolom: "HB 1 JAN 27", "HARGA NASIONAL (1.1.27)"
 function tglJudul(s){s=clean(s).toLowerCase();let m=s.match(/(\d{1,2})\s+([a-z]{3})[a-z]*\.?\s+(\d{2,4})\b/);if(m&&B3[m[2]])return ymd(m[3],B3[m[2]],m[1]);
  m=s.match(/(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})/);return m?ymd(m[3],m[2],m[1]):''}
 function tglFile(n){const m=String(n).toUpperCase().match(/(JAN|FEB|MAR|APR|MEI|MAY|JUN|JUL|AGU|AGS|AUG|SEP|OKT|OCT|NOV|DES|DEC)[A-Z]*[\s_-]*(20\d\d)/);return m?ymd(m[2],B3[m[1].toLowerCase()],1):''}
 const kodeOf=v=>{const s=typeof v==='number'?String(Math.round(v)):clean(v).replace(/\.0+$/,'');return /^\d{6,13}$/.test(s)?s:''};
 // angka harga; teks tanggal (01.01.2027) atau teks lain ditolak
 function harga(v){
  if(typeof v==='number')return isFinite(v)&&v>=1000?Math.round(v):0;
  let s=clean(v).replace(/^rp\.?\s*/i,'').replace(/[.,]00$/,'');
  if(/^\d{1,3}([.,]\d{3})+$/.test(s))s=s.replace(/[.,]/g,'');
  if(!/^\d+$/.test(s))return 0;const n=Number(s);return n>=1000?n:0;
 }
 async function parseDb(file){
  await loadXlsx();
  const wb=XLSX.read(await file.arrayBuffer(),{type:'array',cellDates:false});
  const M=new Map(),K={},sheets=[];let bl='';
  wb.SheetNames.forEach(sn=>{
   const rows=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,raw:true,defval:''});
   for(let i=0;i<Math.min(12,rows.length);i++){
    const h=(rows[i]||[]).map(clean),hn=h.map(norm),ix=re=>hn.findIndex(x=>re.test(x));
    const c={kode:ix(RX.kode),nama:ix(RX.nama),lama:ix(RX.lama),baru:ix(RX.baru),l3:ix(RX.l3),l4:ix(RX.l4),tipe:ix(RX.tipe)};
    let b2='';
    if(c.lama<0||c.baru<0){const n=hn.map((x,j)=>RX.nas.test(x)?j:-1).filter(j=>j>=0);if(n.length>=2){c.lama=n[0];c.baru=n[n.length-1];b2=tglJudul(h[c.baru])}}
    if(c.kode<0||c.lama<0||c.baru<0||c.lama===c.baru)continue;
    if(!b2)h.forEach(x=>{if(!b2&&/^hb\b/i.test(x))b2=tglJudul(x)});
    const si=sheets.length;let n=0;
    rows.slice(i+1).forEach(r=>{
     const k=kodeOf(r[c.kode]),a=harga(r[c.lama]),b=harga(r[c.baru]);if(!k||!a||!b||a===b)return;
     const x=M.get(k);
     if(!x){n++;M.set(k,[k,clean(c.nama>=0?r[c.nama]:''),a,b,clean(c.l3>=0?r[c.l3]:''),clean(c.l4>=0?r[c.l4]:''),clean(c.tipe>=0?r[c.tipe]:''),si]);return}
     if(x[3]!==b&&!(K[k]||[]).some(o=>o.b===b))(K[k]||(K[k]=[{b:x[3],s:x[7]}])).push({b,s:si});
    });
    if(n||Object.values(K).some(a=>a.some(o=>o.s===si))){sheets.push({n:sn,jml:n});if(!bl&&b2)bl=b2}
    break;
   }
  });
  // harga daerah: sheet dengan judul kolom "HARGA JUAL (TIMIKA -2329 )" dan sub-kolom LAMA / BARU
  const RG=/^harga\s*jual\s*\((.+?)\s*-\s*(\d{4})\s*\)$/i,ALL=/^harga\s*jual\s*\(\s*all\s*site\s*\)$/i,daerah=[],dh={},dn={};
  for(const sn of wb.SheetNames){
   const ws=wb.Sheets[sn];Object.keys(ws).forEach(a=>{if(a[0]!=='!'&&ws[a]&&ws[a].t==='e')ws[a]={t:'s',v:'#ERR'}});   // sel galat (#REF!) jangan dibaca kosong
   const rows=XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:''});let got=false;
   for(let i=0;i<Math.min(12,rows.length)&&!got;i++){
    const h=(rows[i]||[]).map(clean),G=h.map((x,j)=>{const m=x.match(RG);return m?{j,n:cap(m[1]),id:m[2]}:null}).filter(Boolean),ka=h.findIndex(x=>RX.kode.test(norm(x))),kn=h.findIndex(x=>RX.nama.test(norm(x))),ja=h.findIndex(x=>ALL.test(x));
    if(!G.length||ka<0)continue;
    let si=-1;for(let k=i+1;k<=i+3&&k<rows.length;k++)if((rows[k]||[]).map(norm).includes('baru')){si=k;break}
    if(si<0)continue;
    const sub=(rows[si]||[]).map(norm),akhir=j=>{for(let x=j+1;x<h.length;x++)if(h[x])return x;return Math.max(h.length,sub.length)};
    const kol=j=>{const e=akhir(j);let l=-1,b=-1;for(let x=j;x<e;x++){if(sub[x]==='lama'&&l<0)l=x;if(sub[x]==='baru'&&b<0)b=x}return {l,b}};
    const A=ja>=0?kol(ja):{l:-1,b:-1},C=G.map(g=>Object.assign(g,kol(g.j))).filter(g=>g.b>=0);if(!C.length)continue;
    C.forEach(g=>{let up='';for(let k=i+1;k<si;k++){const v=clean((rows[k]||[])[g.j]);if(v){up=v;break}}daerah.push({id:g.id,n:g.n,up})});
    rows.slice(si+1).forEach(r=>{const k=kodeOf(r[ka]);if(!k||dh[k])return;
     const v=[A.l>=0?harga(r[A.l]):0,A.b>=0?harga(r[A.b]):0];
     C.forEach(g=>{const raw=g.l>=0?r[g.l]:'',l=harga(raw);v.push(l?l:(raw===0||raw===''||raw==null||raw==='0'?0:-1),harga(r[g.b]))});
     dh[k]=v;if(!M.has(k)&&kn>=0)dn[k]=clean(r[kn])});
    got=true;
   }
   if(got)break;
  }
  if(!M.size){
   const s0=wb.SheetNames[0]?XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true,defval:''}).slice(0,15).map(r=>r.map(norm)):[];
   if(s0.some(r=>r.includes('skucode')&&r.includes('totalqty')))throw new Error('Ini file inventory. Upload lewat tombol ⇪ Inventory; tombol ini untuk file perubahan harga.');
   throw new Error('Daftar perubahan harga tidak ditemukan. Butuh sheet dengan kolom Generic Article, SRP SEBELUM NYA, dan NAIK HARGA atau TURUN HARGA (susunan template email kenaikan harga).');
  }
  const rows=[...M.values()],naik=rows.filter(r=>r[3]>r[2]).length;
  bl=bl||tglFile(file.name);
  const konflik=Object.keys(K).map(k=>({k,n:M.get(k)[1],o:K[k].map(o=>({b:o.b,s:sheets[o.s]?sheets[o.s].n:''}))}));
  return {file:file.name,at:Date.now(),berlaku:bl,judul:bl?'Perubahan harga '+tgl(bl):clean(String(file.name).replace(/\.[a-z]+$/i,'').replace(/_/g,' ')),
   sheets,naik,turun:rows.length-naik,konflik,rows,daerah,dh,dn};
 }

 /* ---------- cocokkan dengan inventory ---------- */
 const IF=['k','n','g','c','z','l3','l4','s','w','bs','bw','o','bo','r'];
 const io=a=>{const o={};IF.forEach((f,i)=>o[f]=a[i]);['s','w','o','r'].forEach(f=>o[f]=Number(o[f])||0);o.bs=o.bs||'';o.bw=o.bw||'';o.bo=o.bo||'';return o};
 // "BIN (3), BIN2 (1)" -> [[BIN,3],[BIN2,1]]
 const binL=s=>String(s||'').split(', ').map(x=>{const m=x.match(/^(.*) \((\d+(?:\.\d+)?)\)$/);return m?[m[1],Number(m[2])]:x?[x,0]:null}).filter(Boolean);
 const binT=list=>{const m=new Map();list.forEach(s=>binL(s).forEach(([b,q])=>m.set(b,(m.get(b)||0)+q)));return [...m.keys()].sort().map(b=>b+' ('+nf(m.get(b))+')').join(', ')};
 const konf=k=>db&&db.konflik?db.konflik.find(x=>x.k===k)||null:null;
 /* ---------- harga daerah ---------- */
 const DAE=()=>db&&db.daerah||[];
 // -1 = harga nasional; selain itu indeks daerah. Awalnya otomatis: toko di daerah harga khusus memakai harga daerahnya
 function dIdx(){if(!DAE().length)return -1;if(view.dae==null){const st=ST.reg?String(ST.reg.site||''):'';view.dae=DAE().findIndex(d=>d.id===st)}return view.dae<DAE().length?view.dae:-1}
 const dNama=i=>i<0?'Nasional (ALL SITE)':DAE()[i].n+' '+DAE()[i].id;
 // harga satu daerah untuk satu kode: lama 0 di file = belum ada harga khusus (pakai harga nasional), -1 = tidak tercantum (#REF!)
 function hDae(k,i,nl){const v=db.dh&&db.dh[k];if(!v)return null;const l=v[2+i*2],b=v[3+i*2];if(!b)return null;nl=nl||v[0];return {lama:l>0?l:nl,baru:b,kira:l<0}}
 function tabel(){
  const di=dIdx(),T=new Map();
  db.rows.forEach(r=>T.set(String(r[0]),{k:String(r[0]),n:r[1],lama:r[2],baru:r[3],kat:r[4],sub:r[5],nl:r[2],nb:r[3]}));
  if(di<0)return T;
  const out=new Map();
  Object.keys(db.dh||{}).forEach(k=>{const r=T.get(k),v=db.dh[k],nl=(r&&r.nl)||v[0],nb=(r&&r.nb)||v[1],h=hDae(k,di,nl);if(!h||!h.lama||h.lama===h.baru)return;
   out.set(k,{k,n:r?r.n:(db.dn&&db.dn[k])||'',lama:h.lama,baru:h.baru,kat:r?r.kat:'',sub:r?r.sub:'',nl,nb,kira:h.kira})});
  T.forEach((x,k)=>{if(!out.has(k)&&!(db.dh&&db.dh[k]))out.set(k,Object.assign({},x,{tanpa:true}))});
  return out;
 }
 // ringkasan harga semua daerah untuk satu artikel (dikelompokkan bila harganya sama)
 function infoDae(k,nl){
  const D=DAE();if(!D.length||!db.dh||!db.dh[k])return '';const G=new Map();
  D.forEach((d,i)=>{const h=hDae(k,i,nl);if(!h)return;const key=(h.kira?'?':h.lama)+'|'+h.baru,g=G.get(key)||(G.set(key,{h,n:[]}),G.get(key));g.n.push(d.n)});
  return [...G.values()].map(({h,n})=>E(n.join(', '))+': '+(h.kira?'<b>'+rp(h.baru)+'</b> (harga lama tidak tercantum)':rp(h.lama)+' → <b>'+rp(h.baru)+'</b> <i class="nh-'+(h.baru>h.lama?'u':h.baru<h.lama?'t':'s')+'">'+(h.baru>h.lama?'naik':h.baru<h.lama?'turun':'tetap')+'</i>')).join(' · ');
 }
 function cocok(){
  const I=inv();if(!db||!db.rows||!I||!I.items)return null;
  const D=tabel(),L=[];
  I.items.forEach(a=>{const o=io(a),r=D.get(String(o.k))||D.get(String(o.g||o.k).slice(0,9));if(!r)return;
   L.push(Object.assign(o,{gk:r.k,dn:r.n||o.n,lama:r.lama,baru:r.baru,d:r.baru-r.lama,nl:r.nl,nb:r.nb,kira:!!r.kira,tanpa:!!r.tanpa,kat:r.kat||o.l3||'',sub:r.sub||o.l4||'',q:o.s+o.w+o.o+o.r}))});
  const A={};
  L.forEach(o=>{const x=A[o.gk]||(A[o.gk]={k:o.gk,n:o.dn,kat:o.kat,sub:o.sub,lama:o.lama,baru:o.baru,d:o.d,nl:o.nl,nb:o.nb,kira:o.kira,tanpa:o.tanpa,s:0,w:0,o:0,r:0,sz:[],bs:[],bw:[],bo:[]});
   x.s+=o.s;x.w+=o.w;x.o+=o.o;x.r+=o.r;x.sz.push(o);x.bs.push(o.bs);x.bw.push(o.bw);x.bo.push(o.bo)});
  const arts=Object.values(A).map(x=>Object.assign(x,{bs:binT(x.bs),bw:binT(x.bw),bo:binT(x.bo),q:x.s+x.w+x.o+x.r,kon:konf(x.k)}));
  arts.sort((a,b)=>(a.kat||'').localeCompare(b.kat||'')||a.n.localeCompare(b.n));
  return {L,naik:arts.filter(x=>x.d>0),turun:arts.filter(x=>x.d<0)};
 }
 const ZN={s:'Sales area',w:'Gudang',o:'Zona lain'};
 // per bin: satu baris per SKU per bin, urut sales area → gudang → zona lain
 function perBin(L){
  const G=new Map();
  L.forEach(o=>[['s',o.bs],['w',o.bw],['o',o.bo]].forEach(([z,s])=>binL(s).forEach(([b,q])=>{const k=z+'|'+b,g=G.get(k)||(G.set(k,{z,b,it:[]}),G.get(k));g.it.push({o,q})})));
  const ord={s:0,w:1,o:2};
  return [...G.values()].sort((a,b)=>ord[a.z]-ord[b.z]||a.b.localeCompare(b.b)).map(g=>(g.it.sort((a,b)=>a.o.dn.localeCompare(b.o.dn)||a.o.k.localeCompare(b.o.k)),g.q=g.it.reduce((t,x)=>t+x.q,0),g));
 }
 function saring(list){
  const q=view.q.toLowerCase().split(/\s+/).filter(Boolean);
  return list.filter(x=>(!view.cat||(x.kat||'Lainnya')===view.cat)&&q.every(w=>(x.n+' '+x.k+' '+(x.sub||'')+' '+x.bs+' '+x.bw+' '+x.bo+' '+x.sz.map(o=>o.k+' '+o.c+' '+o.z).join(' ')).toLowerCase().includes(w)));
 }
 const pct=x=>Math.round(Math.abs(x.d)/x.lama*100);
 const sel=x=>(x.d>0?'+':'−')+rp(Math.abs(x.d));
 const konTxt=x=>x.kon?'⚠ Tercantum dengan dua harga baru: '+x.kon.o.map(o=>rp(o.b)+' ('+o.s+')').join(' · ')+'. Konfirmasi ke atasan sebelum ganti label.':'';
 function berlakuTxt(){
  if(!db||!db.berlaku)return '';const d=selisihHari(today(),db.berlaku);
  return d>1?'berlaku '+tgl(db.berlaku)+' ('+d+' hari lagi)':d===1?'berlaku besok, '+tgl(db.berlaku):d===0?'berlaku hari ini':'berlaku sejak '+tgl(db.berlaku);
 }

 /* ---------- tampilan ---------- */
 function render(){
  const b=$id('nhBody');if(!b)return;
  const I=inv();
  $id('nhSub').textContent=db?db.judul:'Barang di toko Anda yang berubah harga';
  const kon=db&&db.konflik&&db.konflik.length?`<div class="ks-warn">⚠ <b>${nf(db.konflik.length)} artikel tercantum dua kali dengan harga baru berbeda</b> di file ini: ${db.konflik.slice(0,4).map(x=>E(x.n||x.k)+' ('+x.o.map(o=>rp(o.b)+' di '+E(o.s)).join(', ')+')').join('; ')}${db.konflik.length>4?'; …':''}. Aplikasi memakai harga dari sheet pertama; konfirmasi ke atasan sebelum ganti label.</div>`:'';
  const banner=db?`<div class="p5-ban nh-ban"><div><b>${E(db.judul)}</b>${db.berlaku?` <em class="${selisihHari(today(),db.berlaku)>0?'':'ok'}">${E(berlakuTxt())}</em>`:''}<small>${nf(db.naik)} artikel naik · ${nf(db.turun)} artikel turun · dari ${db.sheets.map(s=>E(s.n)+' ('+nf(s.jml)+')').join(', ')}</small>${DAE().length?`<small>Harga daerah: ${(()=>{const G={};DAE().forEach(d=>{(G[d.up]||(G[d.up]=[])).push(d.n+' '+d.id)});return Object.keys(G).map(u=>E(G[u].join(', '))+(u?' ('+E(u)+')':'')).join(' · ')})()}</small>`:''}${dIdx()>=0&&ST.reg&&String(ST.reg.site)===DAE()[dIdx()].id?`<small><b>Toko Anda (site ${E(ST.reg.site)}) memakai harga daerah ${E(DAE()[dIdx()].n)}.</b></small>`:''}<small>${E(db.file)} · diupload ${E(tglTs(db.at))}</small></div><button type="button" class="bg-lnk" data-nh="db">Ganti file</button></div>${kon}`
   :`<div class="p5-ban none"><div><b>File perubahan harga belum diupload.</b><small>Ketuk <b>⇪ File harga</b> lalu pilih file dari email kenaikan harga (mis. KENAIKAN HARGA JAN 2027). Tahun berikutnya cukup upload file baru dengan susunan yang sama; file lama otomatis diganti.</small></div><button type="button" class="bg-lnk" data-nh="db">⇪ Upload</button></div>`;
  const invTxt=I?`<p class="hint" style="margin:8px 0 0">Inventory ${E(tgl(I.date))}${I.loc?' · '+E(I.loc):''} · ${nf(I.items.length)} SKU · <button type="button" class="bg-lnk" data-nh="up">ganti file</button></p>`:'';
  if(!db){b.innerHTML=banner+invTxt;return}
  if(!I){b.innerHTML=banner+`<p class="dp-empty">Ketuk <b>⇪ Inventory</b> lalu pilih file <b>export inventory by bin</b> (file yang sama dengan Kepatuhan Display &amp; Produk Promo). Barang yang naik harga langsung muncul, lengkap dengan harga lama &amp; baru, stok, dan lokasi bin.</p>`;return}
  const R=cocok();if(!R){b.innerHTML=banner+invTxt;return}
  const src=view.tab==='naik'?R.naik:R.turun,F=saring(src),cats=[...new Set(src.map(x=>x.kat||'Lainnya'))].sort();
  const pcs=a=>a.reduce((t,x)=>t+x.q,0),nilai=a=>a.reduce((t,x)=>t+x.q*x.d,0);
  const di=dIdx(),dLbl=di>=0?`<p class="nh-dae">Harga untuk <b>${E(dNama(di))}</b>${DAE()[di].up?' · '+E(DAE()[di].up):''}. Pilih "Nasional" di daftar harga untuk melihat harga ALL SITE.</p>`:'';
  const sum=dLbl+`<div class="bg-sum nh-sum"><div class="over"><small>Naik harga</small><b>${nf(R.naik.length)} artikel</b><small>${nf(pcs(R.naik))} pcs</small></div><div class="ok"><small>Turun harga</small><b>${nf(R.turun.length)} artikel</b><small>${nf(pcs(R.turun))} pcs</small></div><div><small>Label perlu diganti</small><b>${nf(pcs(R.naik)+pcs(R.turun))} pcs</b><small>${nf(R.naik.length+R.turun.length)} artikel</small></div></div>
   <p class="hint" style="margin:6px 0 0">Selisih nilai stok (harga jual): ${[nilai(R.naik)?'+'+rp(nilai(R.naik))+' dari barang naik harga':'',nilai(R.turun)?'−'+rp(-nilai(R.turun))+' dari barang turun harga':''].filter(Boolean).join(' · ')||'-'}</p>`;
  let list='';
  if(view.mode==='art'){
   const item=x=>`<div class="p5-a nh-a ${x.d>0?'up':'dn'}"><span class="p5-d nh-d">${x.d>0?'+':'−'}${pct(x)}%</span><div><b>${E(x.n)}</b><small>${E(x.k)} · ${E(cap(x.kat))}${x.sub?' / '+E(x.sub):''}</small>
     <div class="p5-pr"><s>${rp(x.lama)}</s><b>${rp(x.baru)}</b><small class="nh-sel">${sel(x)}</small></div>${x.kon&&di<0?`<small class="p5-w">${E(konTxt(x))}</small>`:''}
     ${di<0?(infoDae(x.k,x.lama)?`<small class="nh-di">Harga daerah ${infoDae(x.k,x.lama)}</small>`:''):`<small class="nh-di">Nasional: ${rp(x.nl)} → ${rp(x.nb)}${x.kira?' · harga lama daerah tidak tercantum di file, dibandingkan dengan harga lama nasional':''}${x.tanpa?' · <b>harga daerah tidak tercantum di file</b>, memakai harga nasional':''}</small>`}
     <div class="p5-sz">${x.sz.slice().sort((a,b)=>(a.c+a.z).localeCompare(b.c+b.z)).map(o=>`<span title="${E(o.k)}">${E([o.c,o.z].filter(v=>v&&v!=='-').join(' ')||o.k)} <b>${nf(o.q)}</b></span>`).join('')}</div>
     <small>Toko ${nf(x.s)} · gudang ${nf(x.w)}${x.o?' · zona lain '+nf(x.o):''}${x.r?' · rusak '+nf(x.r):''}</small>${x.bs?`<small class="kd-bin">📍 Sales area: ${E(x.bs)}</small>`:''}${x.bw?`<small class="p5-bs">Gudang: ${E(x.bw)}</small>`:''}${x.bo?`<small class="p5-bs">Lainnya: ${E(x.bo)}</small>`:''}</div></div>`;
   list=`<p class="hint" style="margin:6px 0">${nf(F.length)} artikel ditampilkan</p><div class="p5-list">${F.slice(0,view.lim).map(item).join('')||'<p class="dp-empty">Tidak ada yang cocok.</p>'}</div>`+(F.length>view.lim?`<button type="button" class="btn ghost nh-more" data-nh="more">Tampilkan ${nf(Math.min(LIM,F.length-view.lim))} artikel lagi</button>`:'');
  }else{
   const keys=new Set(F.map(x=>x.k)),G=perBin(R.L.filter(o=>keys.has(o.gk)&&(view.tab==='naik'?o.d>0:o.d<0)));
   const grp=g=>`<div class="nh-bin"><div class="nh-bh"><b>📍 ${E(g.b)}</b><small>${ZN[g.z]} · ${nf(g.it.length)} SKU · ${nf(g.q)} pcs</small></div>${g.it.map(({o,q})=>`<div class="nh-r"><div><b>${E(o.dn)}</b><small>${E([o.c,o.z].filter(v=>v&&v!=='-').join(' · '))} · ${E(o.k)}</small></div><div class="nh-p"><s>${rp(o.lama)}</s><b>${rp(o.baru)}</b></div><em>${nf(q)}</em></div>`).join('')}</div>`;
   list=`<p class="hint" style="margin:6px 0">${nf(G.length)} bin · ${nf(G.reduce((t,g)=>t+g.it.length,0))} baris</p><div class="nh-bins">${G.slice(0,view.lim).map(grp).join('')||'<p class="dp-empty">Tidak ada yang cocok.</p>'}</div>`+(G.length>view.lim?`<button type="button" class="btn ghost nh-more" data-nh="more">Tampilkan ${nf(Math.min(LIM,G.length-view.lim))} bin lagi</button>`:'');
  }
  b.innerHTML=banner+invTxt+sum+`
   <div class="kd-tabs nh-tabs" role="tablist"><button type="button" data-nht="naik" class="${view.tab==='naik'?'on':''}">Naik harga (${nf(R.naik.length)})</button><button type="button" data-nht="turun" class="${view.tab==='turun'?'on':''}">Turun harga (${nf(R.turun.length)})</button></div>
   <div class="kd-tools" style="margin-top:8px"><input class="in" id="nhQ" type="search" placeholder="Cari nama, generic, SKU, bin…" value="${E(view.q)}"><select class="in" id="nhCat"><option value="">Semua kategori</option>${cats.map(c=>`<option value="${E(c)}"${view.cat===c?' selected':''}>${E(cap(c))}</option>`).join('')}</select>${DAE().length?`<select class="in" id="nhDae" aria-label="Harga untuk daerah"><option value="-1"${di<0?' selected':''}>Harga nasional (ALL SITE)</option>${DAE().map((d,i)=>`<option value="${i}"${di===i?' selected':''}>Harga ${E(d.n)} ${E(d.id)}${d.up?' · '+E(d.up):''}</option>`).join('')}</select>`:''}</div>
   <div class="p5-chips nh-mode"><button type="button" data-nhm="art" class="${view.mode==='art'?'on':''}">Per artikel</button><button type="button" data-nhm="bin" class="${view.mode==='bin'?'on':''}">Per bin (untuk ganti label)</button></div>
   ${list}
   <div class="ks-act"><button class="btn" type="button" data-nh="xlsx">⬇ Unduh Excel</button><button class="btn ghost" type="button" data-nh="pdf">🖨 Cetak daftar ganti label</button></div>
   <p class="hint">Dicocokkan per generic artikel (9 digit pertama SKU), jadi semua warna &amp; ukuran ikut. Stok dihitung dari sales area, gudang, zona lain, dan barang rusak. Cetakan &amp; Excel mengikuti pencarian dan kategori yang dipilih.</p>`;
 }

 /* ---------- unduhan ---------- */
 const fname=(ext,x)=>((db?db.judul:'Perubahan harga')+(x?' '+x:'')+' '+(ST.reg?ST.reg.site:'')+' '+(inv()?tgl(inv().date):'')).replace(/[\\/:*?"<>|]+/g,' ').replace(/\s+/g,' ').trim()+'.'+ext;
 function unduh(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);ofaToast('Diunduh: '+name)}
 const HS=['No','Kode SKU','Generic','Nama Produk','Warna','Ukuran','Kategori','Sub kategori','Harga lama','Harga baru','Selisih','Perubahan %','Stok sales area','Stok gudang','Stok zona lain','Stok rusak','Total stok','Lokasi bin sales area','Lokasi bin gudang','Lokasi zona lain','Catatan'];
 const hsX=()=>dIdx()<0?HS.concat(DAE().map(d=>'Harga baru '+d.n+' '+d.id)):HS.concat(['Harga lama nasional','Harga baru nasional']);
 const skuRows=arts=>{const keys=new Set(arts.map(x=>x.k)),di=dIdx(),L=cocok().L.filter(o=>keys.has(o.gk)).sort((a,b)=>(a.kat||'').localeCompare(b.kat||'')||a.dn.localeCompare(b.dn)||a.k.localeCompare(b.k));
  return L.map((o,i)=>[i+1,o.k,o.gk,o.dn,o.c,o.z,cap(o.kat),o.sub,o.lama,o.baru,o.d,Math.round(o.d/o.lama*1000)/10+'%',o.s,o.w,o.o,o.r,o.q,o.bs,o.bw,o.bo,
   [di<0?konTxt({kon:konf(o.gk)}):'',o.kira?'Harga lama daerah tidak tercantum di file; dibandingkan dengan harga lama nasional.':'',o.tanpa?'Harga daerah tidak tercantum di file; memakai harga nasional.':''].filter(Boolean).join(' ')]
   .concat(di<0?DAE().map((d,j)=>{const h=hDae(o.gk,j,o.lama);return h?h.baru:''}):[o.nl,o.nb]))};
 // semua artikel di toko × harga tiap daerah
 function daeRows(){
  const R=cocok(),D=DAE();if(!R||!D.length)return null;const seen=new Set(),out=[['Generic','Nama Produk','Kategori','Nasional lama','Nasional baru','Nasional selisih'].concat(...D.map(d=>[d.n+' '+d.id+' lama',d.n+' '+d.id+' baru',d.n+' '+d.id+' selisih']))];
  R.naik.concat(R.turun).filter(x=>!seen.has(x.k)&&seen.add(x.k)).sort((a,b)=>(a.kat||'').localeCompare(b.kat||'')||a.n.localeCompare(b.n)).forEach(x=>{
   out.push([x.k,x.n,cap(x.kat),x.nl,x.nb,x.nb-x.nl].concat(...D.map((d,j)=>{const h=hDae(x.k,j,x.nl);return !h?['','','']:h.kira?['',h.baru,'']:[h.lama,h.baru,h.baru-h.lama]})))});
  return out;
 }
 function xlsx(){
  const R=cocok();if(!R)return ofaToast('Upload file harga & inventory dulu');
  const N=saring(R.naik),T=saring(R.turun);if(!N.length&&!T.length)return ofaToast('Tidak ada data untuk diunduh');
  const keys=new Set(N.concat(T).map(x=>x.k)),G=perBin(R.L.filter(o=>keys.has(o.gk))),I=inv();
  const BR=[['Zona','Bin','Kode SKU','Nama Produk','Warna','Ukuran','Harga lama','Harga baru','Selisih','Naik/Turun','Qty','Label diganti (✓)']];
  G.forEach(g=>g.it.forEach(({o,q})=>BR.push([ZN[g.z],g.b,o.k,o.dn,o.c,o.z,o.lama,o.baru,o.d,o.d>0?'Naik':'Turun',q,''])));
  const pcs=a=>a.reduce((t,x)=>t+x.q,0);
  const sum=[[db.judul],[(ST.reg?ST.reg.site+' · '+(ST.reg.toko||''):'')+' · inventory '+(I?tgl(I.date):'')],[],['File perubahan harga',db.file],['Tanggal berlaku',db.berlaku?tgl(db.berlaku):'-'],['Harga untuk',dNama(dIdx())],
   ['Artikel naik harga di toko',N.length],['Pcs naik harga',pcs(N)],['Artikel turun harga di toko',T.length],['Pcs turun harga',pcs(T)],[],['Dicocokkan per generic artikel (9 digit pertama SKU).'],[APP+' by Lukian Prayoga']];
  const W=[5,14,12,40,10,9,14,18,12,12,11,10,10,10,10,9,9,34,34,26,40];
  const WX=W.concat((dIdx()<0?DAE():[0,0]).map(()=>16)),DR=daeRows();
  const sheets=[{name:'Naik Harga',rows:[hsX()].concat(skuRows(N)),widths:WX,head:1},{name:'Turun Harga',rows:[hsX()].concat(skuRows(T)),widths:WX,head:1},{name:'Per Bin',rows:BR,widths:[12,16,14,40,10,9,12,12,11,10,7,16],head:1}];
  if(DR)sheets.push({name:'Harga Daerah',rows:DR,widths:[12,40,14].concat(DR[0].slice(3).map(()=>14)),head:1});
  sheets.push({name:'Ringkasan',rows:sum.concat(DAE().length?[[],['Harga daerah: lama kosong = tidak tercantum di file (#REF!); lama 0 di file = sebelumnya memakai harga nasional.']]:[]),widths:[30,48],title:1});
  unduh(xlsxSimple(sheets,db.judul),fname('xlsx'));H.log('nhxl',db.judul,'excel · '+(N.length+T.length)+' artikel');
 }
 function pdf(){
  const R=cocok();if(!R)return ofaToast('Upload file harga & inventory dulu');const naik=view.tab==='naik',F=saring(naik?R.naik:R.turun);if(!F.length)return ofaToast('Tidak ada data untuk dicetak');
  const keys=new Set(F.map(x=>x.k)),G=perBin(R.L.filter(o=>keys.has(o.gk)&&(naik?o.d>0:o.d<0))),I=inv();
  const rows=G.map(g=>`<tr class="bh"><td colspan="7"><b>${E(g.b)}</b> · ${ZN[g.z]} · ${nf(g.it.length)} SKU · ${nf(g.q)} pcs</td></tr>`+g.it.map(({o,q})=>`<tr><td class="l"><b>${E(o.dn)}</b></td><td>${E([o.c,o.z].filter(v=>v&&v!=='-').join(' · '))}</td><td>${E(o.k)}</td><td class="r s">${rp(o.lama)}</td><td class="r">${rp(o.baru)}</td><td>${nf(q)}</td><td class="bx"><i></i></td></tr>`).join('')).join('');
  const html=`<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>${E(fname('pdf',naik?'naik':'turun').replace(/\.pdf$/,''))}</title><style>
@page{size:A4;margin:10mm}@page{@bottom-right{content:"${APP} by Lukian Prayoga";font:6.5pt Arial,Helvetica,sans-serif;color:#888;vertical-align:top;padding-top:1.5mm}}*{box-sizing:border-box}body{margin:0;font:8.5pt Arial,Helvetica,sans-serif;color:#000;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1{font-size:13pt;margin:0}p{margin:2px 0 8px;font-size:8.5pt;color:#333}table{width:100%;border-collapse:collapse}th,td{border:1px solid #777;padding:3px 5px;text-align:center;vertical-align:middle}
th{background:#fbe7f0;font-size:8pt}td.l{text-align:left}td.r{text-align:right;white-space:nowrap;font-weight:700}td.s{font-weight:400;color:#555;text-decoration:line-through}tr.bh td{background:#f1f1f1;text-align:left;font-size:8pt}
td.bx i{display:inline-block;width:10px;height:10px;border:1.2px solid #000;border-radius:2px}thead{display:table-header-group}tr{page-break-inside:avoid}.foot{margin-top:8px;font-size:7pt;color:#888}
</style></head><body><h1>Daftar ganti label — ${naik?'naik':'turun'} harga</h1><p>${E(ST.reg?ST.reg.site+' · '+(ST.reg.toko||''):'')} · ${E(db.judul)}${db.berlaku?' · '+E(berlakuTxt()):''}${DAE().length?' · harga '+E(dNama(dIdx())):''} · inventory ${E(I?tgl(I.date):'')} · ${nf(F.length)} artikel${view.cat?' · '+E(cap(view.cat)):''}</p>
<table><thead><tr><th style="width:34%">Produk</th><th style="width:13%">Warna · ukuran</th><th style="width:13%">Kode SKU</th><th style="width:12%">Harga lama</th><th style="width:12%">Harga baru</th><th style="width:7%">Qty</th><th style="width:5%">✓</th></tr></thead><tbody>${rows}</tbody></table>
<div class="foot">Urut per lokasi bin: sales area, gudang, lalu zona lain. Centang setelah label diganti. · ${APP} by Lukian Prayoga</div>
<script>window.onload=()=>setTimeout(()=>{window.focus();window.print()},250)<\/script></body></html>`;
  const fr=document.createElement('iframe');fr.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';fr.setAttribute('aria-hidden','true');document.body.appendChild(fr);fr.srcdoc=html;setTimeout(()=>fr.remove(),120000);
  ofaToast('Pilih "Simpan sebagai PDF" atau printer di jendela cetak');H.log('nhxl',db.judul,'pdf · '+F.length+' artikel');
  return html;
 }
 window.nhPdf=pdf;

 /* ---------- upload ---------- */
 async function pickDb(file){
  const st=$id('nhStatus');st.className='iv-status';st.textContent='Membaca '+file.name+'…';
  try{
   const d=await parseDb(file),lama=db;db=d;try{BIG.setItem(DK,JSON.stringify(d))}catch(e){}
   view=Object.assign(view,{q:'',cat:'',lim:LIM,dae:null});render();const R=cocok();
   st.textContent='✓ '+(lama?'File harga diganti: ':'')+nf(d.naik)+' artikel naik · '+nf(d.turun)+' turun'+(d.berlaku?' · berlaku '+tgl(d.berlaku):'')+(d.daerah.length?' · harga '+d.daerah.length+' daerah':'')+(R?' · '+nf(R.naik.length)+' artikel naik ada di toko':'');
   H.log('nhdb',d.judul,d.naik+' naik · '+d.turun+' turun');
  }catch(e){st.className='iv-status err';st.textContent='Gagal membaca file: '+(e.message||e)}
 }
 async function pickInv(file){
  const st=$id('nhStatus');st.className='iv-status';st.textContent='Membaca '+file.name+'…';
  try{
   if(!window.p5Pick)throw new Error('Pembaca inventory belum siap, coba lagi.');
   await window.p5Pick(file,true);if(window.kdPick)window.kdPick(file);
   const I=inv();if(!I||I.file!==file.name)throw new Error('File bukan export inventory by bin.');
   view=Object.assign(view,{q:'',cat:'',lim:LIM});render();const R=cocok();
   st.textContent='✓ Inventory '+tgl(I.date)+' terbaca · '+nf(I.items.length)+' SKU'+(R?' · '+nf(R.naik.length)+' artikel naik harga ada di toko':' · upload file harga untuk mencocokkan');
   H.log('nh',db?db.judul:'',R?R.naik.length+' artikel naik':'');
  }catch(e){st.className='iv-status err';st.textContent='Gagal membaca file: '+(e.message||e)}
 }
 $id('nhDbUp').onclick=()=>$id('nhDbFile').click();
 $id('nhUp').onclick=()=>$id('nhFile').click();
 $id('nhDbFile').onchange=e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(f)pickDb(f)};
 $id('nhFile').onchange=e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(f)pickInv(f)};
 box.addEventListener('click',e=>{
  const t=e.target.closest('[data-nht]');if(t){view.tab=t.dataset.nht;view.cat='';view.lim=LIM;return render()}
  const m=e.target.closest('[data-nhm]');if(m){view.mode=m.dataset.nhm;view.lim=LIM;return render()}
  const a=e.target.closest('[data-nh]');if(!a)return;const k=a.dataset.nh;
  if(k==='db')return $id('nhDbFile').click();if(k==='up')return $id('nhFile').click();
  if(k==='more'){view.lim+=LIM;return render()}
  if(k==='xlsx')return xlsx();if(k==='pdf')return pdf();
 });
 box.addEventListener('change',e=>{if(e.target.id==='nhCat'){view.cat=e.target.value;view.lim=LIM;render()}if(e.target.id==='nhDae'){view.dae=Number(e.target.value);view.cat='';view.lim=LIM;render()}});
 box.addEventListener('input',e=>{if(e.target.id!=='nhQ')return;view.q=e.target.value;view.lim=LIM;const p=e.target.selectionStart;render();const i=$id('nhQ');if(i){i.focus();try{i.setSelectionRange(p,p)}catch(x){}}});
 document.addEventListener('shk:tab',e=>{if(e.detail==='nh')render()});
 // ringkas untuk Beranda
 window.shkNhRingkas=()=>db?{judul:db.judul,berlaku:db.berlaku,naik:db.naik,turun:db.turun,hari:db.berlaku?selisihHari(today(),db.berlaku):null}:null;
 window.nhRender=render;
 render();
};
