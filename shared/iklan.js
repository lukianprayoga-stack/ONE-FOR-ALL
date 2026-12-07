/* Modul bersama OFA Hub & Store Head Kit — satu kode untuk dua aplikasi.
   Perbedaan antar-aplikasi (nama aplikasi di cetakan, tempat penyimpanan, koneksi server,
   PIN, catatan aktivitas) diambil dari objek host H yang disiapkan masing-masing aplikasi. */
/* ====== BUKTI IKLAN & PAID PROMOTE: realisasi budget / petty cash iklan ADS (Meta/TikTok) & paid promote lokal ======
   Data ringkas di localStorage, foto bukti di IndexedDB (nama sesuai aplikasi) — semuanya tetap di perangkat ini. */
(window.SHKMOD=window.SHKMOD||{}).iklan=function(ST,BIG,stSave,H){
 const APP=H.app||'Store Head Kit';
 const box=document.getElementById('ikl');if(!box)return;
 const $id=i=>document.getElementById(i),body=$id('iklBody'),sub=$id('iklSub');
 const K=H.key('iklan'),BULAN=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
 const BLS=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
 const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const nf=v=>Math.round(Number(v)||0).toLocaleString('id-ID'),rp=v=>'Rp'+nf(v);
 const num=v=>Number(String(v==null?'':v).replace(/[^\d]/g,''))||0;
 const p2=n=>('0'+n).slice(-2),today=()=>{const d=new Date();return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
 const perL=k=>BULAN[+k.slice(5,7)-1]+' '+k.slice(0,4);
 const tglL=s=>{const p=String(s||'').split('-').map(Number);return p[2]?p[2]+' '+BULAN[p[1]-1]+' '+p[0]:''};
 const tglS=s=>{const p=String(s||'').split('-').map(Number);return p[2]?p[2]+' '+BLS[p[1]-1]+' '+p[0]:''};
 function periode(a,b){
  if(!a)return '';if(!b||b===a)return tglL(a);
  const x=a.split('-').map(Number),y=b.split('-').map(Number);
  if(x[0]===y[0]&&x[1]===y[1])return x[2]+'–'+y[2]+' '+BULAN[x[1]-1]+' '+x[0];
  if(x[0]===y[0])return x[2]+' '+BLS[x[1]-1]+' – '+y[2]+' '+BLS[y[1]-1]+' '+x[0];
  return tglS(a)+' – '+tglS(b);
 }
 function terbilang(n){
  const s=['','satu','dua','tiga','empat','lima','enam','tujuh','delapan','sembilan','sepuluh','sebelas'];
  const f=x=>x<12?s[x]:x<20?f(x-10)+' belas':x<100?f(Math.floor(x/10))+' puluh '+f(x%10):x<200?'seratus '+f(x-100):x<1000?f(Math.floor(x/100))+' ratus '+f(x%100):
   x<2000?'seribu '+f(x-1000):x<1e6?f(Math.floor(x/1000))+' ribu '+f(x%1000):x<1e9?f(Math.floor(x/1e6))+' juta '+f(x%1e6):x<1e12?f(Math.floor(x/1e9))+' miliar '+f(x%1e9):f(Math.floor(x/1e12))+' triliun '+f(x%1e12);
  const t=(f(Math.floor(Math.abs(Number(n)||0))).replace(/\s+/g,' ').trim()||'nol')+' rupiah';
  return t.replace(/\b\w/g,c=>c.toUpperCase());
 }
 const toast=t=>window.ofaToast&&window.ofaToast(t);
 const gate=fn=>H.gate?H.gate(fn):fn();
 const log=(p,x)=>{try{H.log('iklan',p,x)}catch(e){}};
 const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);

 /* ---------- jenis, platform, slot foto ---------- */
 const JENIS={ads:{l:'Iklan ADS',judul:'BUKTI PEMBAYARAN IKLAN',plat:['Facebook Ads Manager','Instagram Ads (Meta)','TikTok Promote','TikTok Ads Manager','Google Ads']},
  lok:{l:'Paid promote lokal',judul:'BUKTI PEMBAYARAN PAID PROMOTE',plat:['Instagram','TikTok','Facebook','YouTube','WhatsApp grup','Radio / media lokal']}};
 const SLOT={ads:[['iklan','Pratinjau iklan',1],['trf','Bukti transfer',1],['aktif','Bukti iklan aktif',0],['inv','Invoice pembayaran',1]],
  lok:[['iklan','Hasil pekerjaan (postingan)',1],['aktif','Hasil pekerjaan 2 / insight',0],['inv','Invoice / kuitansi',0],['ktp','KTP vendor',2],['npwp','NPWP vendor',2],['trf','Bukti transfer',1],['po','Purchase order',0]]};
 const ALLK=[...new Set([...SLOT.ads,...SLOT.lok].map(s=>s[0]))];
 const HARI=['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
 const chip=x=>/tiktok/i.test(x.plat)?'TikTok':/facebook|instagram|meta/i.test(x.plat)&&x.jenis==='ads'?'Meta':/google/i.test(x.plat)?'Google':x.jenis==='lok'?'Lokal':'Iklan';
 const kurang=x=>{const g=x.img||{},k=SLOT[x.jenis].filter(s=>s[2]===1&&!g[s[0]]).map(s=>s[1].toLowerCase());if(x.jenis==='lok'&&!g.ktp&&!g.npwp)k.push('KTP/NPWP vendor');return k};

 /* ---------- data ---------- */
 let db;try{db=JSON.parse(localStorage.getItem(K)||'null')}catch(e){}
 if(!db||!Array.isArray(db.items))db={items:[],budget:{},cfg:{}};
 db.budget=db.budget||{};db.cfg=db.cfg||{};
 const save=()=>{try{localStorage.setItem(K,JSON.stringify(db))}catch(e){toast('Penyimpanan perangkat penuh')}};
 const reg=()=>(H.reg&&H.reg())||{};
 const cfg=()=>{const k=db.cfg,r=reg(),toko=k.toko||r.toko||'';return {site:k.site||r.site||'',toko,kota:k.kota||'',nama:k.nama||String(r.nama||'').toUpperCase(),jab:k.jab||r.jabatan||'Store Head',nik:k.nik||'',lokasi:k.lokasi||toko.toUpperCase(),form:k.form||'GPU-FRM-12',rev:k.rev==null||k.rev===''?'0':k.rev}};
 let cur=today().slice(0,7);
 const ym=x=>String(x.bayar||x.mulai||'').slice(0,7);
 const bulanIni=()=>db.items.filter(x=>ym(x)===cur).sort((a,b)=>(a.bayar||'').localeCompare(b.bayar||'')||(a.at||0)-(b.at||0));

 const IDB=(()=>{let p;
  const open=()=>p||(p=new Promise((ok,no)=>{const r=indexedDB.open(H.key('iklanDb'),1);r.onupgradeneeded=()=>r.result.createObjectStore('img');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}));
  const tx=(m,f)=>open().then(d=>new Promise((ok,no)=>{const t=d.transaction('img',m),q=f(t.objectStore('img'));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error||new Error('Gagal menyimpan foto'))}));
  return {get:k=>tx('readonly',s=>s.get(k)),put:(k,v)=>tx('readwrite',s=>s.put(v,k)),del:k=>tx('readwrite',s=>s.delete(k))};
 })();

 /* ---------- olah gambar: PDF halaman 1 / foto → potong tepi polos → JPEG ≤1600px ---------- */
 function loadJs(src,ok){return ok()?Promise.resolve():new Promise((res,no)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>no(new Error('Pembaca PDF gagal dimuat. Periksa koneksi, atau kirim screenshot invoice.'));document.head.appendChild(s)})}
 async function pdfCanvas(f){
  const V='https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/';
  await loadJs(V+'pdf.min.js',()=>window.pdfjsLib);
  pdfjsLib.GlobalWorkerOptions.workerSrc=V+'pdf.worker.min.js';
  const doc=await pdfjsLib.getDocument({data:new Uint8Array(await f.arrayBuffer())}).promise,pg=await doc.getPage(1);
  const v0=pg.getViewport({scale:1}),v=pg.getViewport({scale:1500/v0.width});
  const c=document.createElement('canvas');c.width=Math.round(v.width);c.height=Math.round(v.height);
  const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
  await pg.render({canvasContext:x,viewport:v}).promise;c._hal=doc.numPages;return c;
 }
 async function imgCanvas(f){
  const u=URL.createObjectURL(f);
  try{const im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('File ini bukan gambar yang bisa dibaca'));i.src=u});
   const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0);return c}
  finally{URL.revokeObjectURL(u)}
 }
 function trim(c){
  const s=Math.min(1,700/Math.max(c.width,c.height)),w=Math.max(1,Math.round(c.width*s)),h=Math.max(1,Math.round(c.height*s));
  const t=document.createElement('canvas');t.width=w;t.height=h;const x=t.getContext('2d');x.drawImage(c,0,0,w,h);
  const d=x.getImageData(0,0,w,h).data,bg=[d[0],d[1],d[2]];
  const beda=(i,j)=>{const k=(j*w+i)*4;return Math.abs(d[k]-bg[0])+Math.abs(d[k+1]-bg[1])+Math.abs(d[k+2]-bg[2])>42};
  const baris=j=>{let n=0;for(let i=0;i<w;i++)if(beda(i,j)&&++n>2)return true;return false};
  let a=0,b=h-1;while(a<b&&!baris(a))a++;while(b>a&&!baris(b))b--;
  const kol=i=>{let n=0;for(let j=a;j<=b;j++)if(beda(i,j)&&++n>2)return true;return false};
  let l=0,r=w-1;while(l<r&&!kol(l))l++;while(r>l&&!kol(r))r--;
  if((r-l)<w*.2||(b-a)<h*.15)return c;
  const pd=6,X=Math.max(0,Math.floor((l-pd)/s)),Y=Math.max(0,Math.floor((a-pd)/s)),W=Math.min(c.width,Math.ceil((r+pd)/s))-X,H=Math.min(c.height,Math.ceil((b+pd)/s))-Y;
  if(W>=c.width*.98&&H>=c.height*.98)return c;
  const o=document.createElement('canvas');o.width=W;o.height=H;o.getContext('2d').drawImage(c,X,Y,W,H,0,0,W,H);return o;
 }
 async function olah(f){
  const pdf=/pdf/i.test(f.type)||/\.pdf$/i.test(f.name||'');
  let c=pdf?await pdfCanvas(f):await imgCanvas(f);const hal=c._hal||1;c=trim(c);
  const s=Math.min(1,1600/Math.max(c.width,c.height));
  if(s<1){const o=document.createElement('canvas');o.width=Math.round(c.width*s);o.height=Math.round(c.height*s);const x=o.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(c,0,0,o.width,o.height);c=o}
  const blob=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.86));
  if(!blob)throw new Error('Gambar gagal diproses');
  blob._hal=hal;return blob;
 }

 /* ---------- kartu ---------- */
 function render(){
  const it=bulanIni(),tot=it.reduce((a,x)=>a+(Number(x.nom)||0),0),bud=Number(db.budget[cur])||0;
  const ads=it.filter(x=>x.jenis==='ads').reduce((a,x)=>a+(+x.nom||0),0),lok=tot-ads;
  const c=cfg();sub.textContent='Realisasi budget iklan '+perL(cur)+' · site '+c.site;
  const pct=bud?tot/bud:0,cls=!bud?'':pct>1?'bad':pct>=.9?'warn':'ok';
  const now=today().slice(0,7);
  const kpi=`<div class="ik-kpi">
   <div class="${cls}"><small>Terpakai</small><b>${rp(tot)}</b><span>${it.length} bukti · ADS ${rp(ads)} · lokal ${rp(lok)}</span>${bud?`<i class="ik-bar"><i style="width:${Math.min(100,pct*100).toFixed(1)}%"></i></i>`:''}</div>
   <div><small>Budget bulan ini</small><b>${bud?rp(bud):'–'}</b><button type="button" class="ik-lnk" data-ik="budget">${bud?'Ubah budget':'Isi budget'}</button></div>
   <div class="${cls==='bad'?'bad':''}"><small>${bud&&tot>bud?'Lebih dari budget':'Sisa budget'}</small><b>${bud?rp(Math.abs(bud-tot)):'–'}</b><span>${bud?Math.round(pct*100)+'% terpakai':'Isi budget untuk melihat sisa'}</span></div></div>`;
  const list=it.length?`<div class="ik-list">${it.map(x=>{const k=kurang(x);return `<div class="ik-row">
    <span class="ik-chip c-${chip(x).toLowerCase()}">${chip(x)}</span>
    <div class="ik-main"><b>${E(x.tema)}</b><small>${E(x.plat)}${x.akun?' · '+E(x.akun):''} · tayang ${E(periode(x.mulai,x.selesai))}</small>
     <small>Dibayar ${E(tglS(x.bayar))}${x.pe?' · '+E(x.pe):''}${k.length?` · <em class="ik-k">Belum ada ${E(k.join(', '))}</em>`:' · <span class="ik-ok">Lengkap</span>'}</small></div>
    <strong>${rp(x.nom)}</strong>
    <span class="ik-act"><button type="button" class="btn ghost" data-ik="pdf:${x.id}">Cetak</button><button type="button" class="btn ghost ik-w" data-ik="doc:${x.id}" aria-label="Unduh Word ${E(x.tema)}">Word</button><button type="button" data-ik="ubah:${x.id}" aria-label="Ubah bukti ${E(x.tema)}">✎</button><button type="button" data-ik="hapus:${x.id}" aria-label="Hapus bukti ${E(x.tema)}">✕</button></span></div>`}).join('')}</div>`
   :`<div class="ik-empty"><b>Belum ada bukti iklan di ${perL(cur)}</b><p>Tambahkan setiap pembayaran iklan Meta/TikTok atau paid promote lokal. Lampirkan screenshot iklan, bukti transfer, dan invoice. Aplikasi menyusunnya jadi satu halaman A4 siap cetak untuk pertanggungjawaban petty cash.</p></div>`;
  body.innerHTML=`<div class="ik-top"><div class="ik-mon"><button type="button" data-ik="prev" aria-label="Bulan sebelumnya">‹</button><b>${perL(cur)}</b><button type="button" data-ik="next" aria-label="Bulan berikutnya" ${cur>=now?'disabled':''}>›</button></div>
   <button type="button" class="btn" data-ik="baru">+ Bukti baru</button></div>${kpi}${list}
   ${it.length?`<div class="ik-acts"><button type="button" class="btn ghost" data-ik="semua">Cetak semua + rekap (PDF)</button><button type="button" class="btn ghost" data-ik="docall">Word semua + rekap</button><button type="button" class="btn ghost" data-ik="xlsx">Excel rekap</button><button type="button" class="ik-lnk" data-ik="cfg">Kop &amp; data BAST</button></div>`:`<div class="ik-acts"><button type="button" class="ik-lnk" data-ik="cfg">Kop &amp; data BAST</button></div>`}
   ${it.some(x=>x.jenis==='lok')&&(!db.cfg.nama||!db.cfg.kota)?`<p class="ik-warn">Periksa data Pihak Pertama (nama, NIK) dan kota untuk BAST paid promote. <button type="button" class="ik-lnk" data-ik="cfg">Isi sekarang</button></p>`:''}
   <p class="ik-note">Foto bukti, KTP, dan NPWP vendor disimpan di perangkat ini saja.</p>`;
 }
 const geser=d=>{const [y,m]=cur.split('-').map(Number),t=new Date(y,m-1+d,1);cur=t.getFullYear()+'-'+p2(t.getMonth()+1);render()};

 /* ---------- form bukti ---------- */
 let F=null;
 function urlOf(b){if(!b)return '';if(!b._u)b._u=URL.createObjectURL(b);return b._u}
 function form(id){
  const x0=id?db.items.find(x=>x.id===id):null;
  F={id:id||null,x:Object.assign({jenis:'ads',plat:'',akun:'',penerima:'',vjab:'',valamat:'',rinci:'',tglbast:'',tema:'',mulai:'',selesai:'',bayar:today(),nom:0,pe:'',cat:''},x0||{}),img:{},hapus:{},busy:{}};
  if(!x0&&cur!==today().slice(0,7))F.x.bayar=cur+'-01';
  openModal(id?'Ubah bukti iklan':'Bukti iklan baru','<div id="ikF"></div>');
  const pn=document.querySelector('#ov .panel');if(pn){pn.classList.add('wide');cleanup=()=>{pn.classList.remove('wide');F=null}}
  drawForm();
  if(x0)Object.keys(x0.img||{}).forEach(k=>IDB.get(x0.id+':'+k).then(b=>{if(b&&F&&F.id===x0.id&&!F.img[k]){F.img[k]=b;drawSlots()}}).catch(()=>{}));
 }
 function baca(){
  if(!F||!$id('ikTema'))return;const v=i=>($id(i)||{}).value||'';
  Object.assign(F.x,{plat:v('ikPlat').trim(),akun:v('ikAkun').trim(),penerima:v('ikPen').trim(),vjab:v('ikVj').trim(),valamat:v('ikVa').trim(),rinci:v('ikRc').trim(),tglbast:($id('ikTb')&&$id('ikTb').dataset.auto)?'':v('ikTb'),tema:v('ikTema').trim(),mulai:v('ikMul'),selesai:v('ikSel'),bayar:v('ikBay'),nom:num(v('ikNom')),pe:v('ikPe').trim(),cat:v('ikCat').trim()});
 }
 function drawForm(){
  const x=F.x,J=JENIS[x.jenis],lok=x.jenis==='lok',f=$id('ikF');if(!f)return;
  f.innerHTML=`<div class="seg ik-seg" role="group" aria-label="Jenis pembayaran">${Object.keys(JENIS).map(k=>`<button type="button" data-ikj="${k}" class="${x.jenis===k?'on':''}">${JENIS[k].l}</button>`).join('')}</div>
  <div class="ik-grid">
   <label class="ik-f span2"><span>Tema / nama kampanye</span><input class="in" id="ikTema" value="${E(x.tema)}" placeholder="mis. PROMO BUY 1 DISC 5% BUY 2 DISC 10%" maxlength="120"></label>
   <label class="ik-f"><span>Platform</span><input class="in" id="ikPlat" list="ikPlL" value="${E(x.plat)}" placeholder="${lok?'mis. Instagram':'mis. Facebook Ads Manager'}" maxlength="60"><datalist id="ikPlL">${J.plat.map(p=>`<option value="${E(p)}">`).join('')}</datalist></label>
   <label class="ik-f"><span>${lok?'Akun / media promote':'Akun iklan (opsional)'}</span><input class="in" id="ikAkun" value="${E(x.akun)}" placeholder="${lok?'mis. @infokotaanda':'mis. akun iklan toko'}" maxlength="60"></label>
   <label class="ik-f"><span>Mulai tayang</span><input class="in" type="date" id="ikMul" value="${E(x.mulai)}"></label>
   <label class="ik-f"><span>Selesai tayang</span><input class="in" type="date" id="ikSel" value="${E(x.selesai)}"></label>
   <label class="ik-f"><span>Tanggal bayar</span><input class="in" type="date" id="ikBay" value="${E(x.bayar)}"></label>
   <label class="ik-f"><span>Total dibayar (termasuk PPN)</span><input class="in" id="ikNom" inputmode="numeric" value="${x.nom?nf(x.nom):''}" placeholder="mis. 100.000"></label>
   <label class="ik-f"><span>No. PE / voucher (opsional)</span><input class="in" id="ikPe" value="${E(x.pe)}" placeholder="mis. PE-232" maxlength="30"></label>
   <p class="ik-sec span2 ${lok?'':'ik-hide'}">Data BAST · Pihak Kedua (vendor)</p>
   <label class="ik-f ${lok?'':'ik-hide'}"><span>Nama vendor</span><input class="in" id="ikPen" value="${E(x.penerima)}" placeholder="nama sesuai KTP" maxlength="60"></label>
   <label class="ik-f ${lok?'':'ik-hide'}"><span>Jabatan / vendor</span><input class="in" id="ikVj" value="${E(x.vjab)}" placeholder="mis. Founder / pemilik akun" maxlength="60"></label>
   <label class="ik-f ${lok?'':'ik-hide'}"><span>Alamat vendor</span><input class="in" id="ikVa" value="${E(x.valamat)}" placeholder="mis. kecamatan, kota" maxlength="100"></label>
   <label class="ik-f ${lok?'':'ik-hide'}"><span>Tanggal BAST</span><input class="in" type="date" id="ikTb" value="${E(x.tglbast||x.bayar)}" ${!x.tglbast||x.tglbast===x.bayar?'data-auto="1"':''}></label>
   <label class="ik-f span2 ${lok?'':'ik-hide'}"><span>Rincian pekerjaan (satu baris satu pekerjaan)</span><textarea class="in" id="ikRc" rows="2" maxlength="400" placeholder="mis. Paid promote story akun lokal @infokotaanda">${E(x.rinci)}</textarea></label>
   <label class="ik-f span2"><span>Catatan (opsional)</span><input class="in" id="ikCat" value="${E(x.cat)}" maxlength="140" placeholder="mis. target area sekitar toko, 4 hari"></label>
  </div>
  <p class="ik-h">Lampiran <small>Ketuk kotak untuk memilih foto atau PDF. Di komputer, screenshot juga bisa langsung ditempel (Ctrl+V).</small></p>
  <div class="ik-slots" id="ikSlots"></div>
  <p class="ik-err" id="ikErr" role="alert"></p>
  <div class="ik-fbtn"><button type="button" class="btn ghost" data-ikf="batal">Batal</button><button type="button" class="btn" data-ikf="simpan">Simpan</button><button type="button" class="btn ghost" data-ikf="simpanpdf">Simpan &amp; cetak</button></div>
  <input type="file" id="ikFile" accept="image/*,application/pdf" hidden>`;
  drawSlots();
 }
 function drawSlots(){
  const el=$id('ikSlots');if(!el||!F)return;const lok=F.x.jenis==='lok';
  el.innerHTML=SLOT[F.x.jenis].map(([k,l,w])=>{const b=F.img[k];return `<div class="ik-slot ${b?'has':''}" data-iks="${k}" tabindex="0" role="button" aria-label="${E(l)}${b?' (sudah ada, ketuk untuk ganti)':''}">
   ${b?`<img src="${urlOf(b)}" alt="">`:F.busy[k]?'<span class="ik-sp">Memproses…</span>':`<span class="ik-plus">+</span>`}
   <b>${E(l)}</b><small>${w===1?'Wajib':w===2?'Wajib salah satu':k==='inv'&&lok?'Kosong = kuitansi otomatis':'Opsional'}</small>
   ${b?`<button type="button" class="ik-x" data-ikx="${k}" aria-label="Hapus ${E(l)}">✕</button>`:''}</div>`}).join('');
 }
 let slotAktif='';
 async function pasang(k,f){
  if(!F||!f)return;F.busy[k]=1;drawSlots();
  try{const b=await olah(f);if(!F)return;if(F.img[k]&&F.img[k]._u)URL.revokeObjectURL(F.img[k]._u);F.img[k]=b;delete F.hapus[k];
   if(b._hal>1)toast('PDF '+b._hal+' halaman: yang dipakai halaman pertama')}
  catch(e){const er=$id('ikErr');if(er)er.textContent=e.message||'File gagal dibaca'}
  finally{if(F){delete F.busy[k];drawSlots()}}
 }
 async function simpan(cetakJuga){
  baca();const x=F.x,er=$id('ikErr');
  const salah=!x.tema?'Isi tema / nama kampanye.':!x.plat?'Isi platform.':!x.bayar?'Isi tanggal bayar.':!(x.nom>0)?'Isi total yang dibayar.':x.mulai&&x.selesai&&x.selesai<x.mulai?'Tanggal selesai tayang lebih awal dari mulai.':x.jenis==='lok'&&!x.akun?'Isi akun / media promote.':x.jenis==='lok'&&!x.penerima?'Isi nama vendor untuk BAST.':'';
  if(salah){er.textContent=salah;return}
  if(Object.keys(F.busy).length){er.textContent='Tunggu lampiran selesai diproses.';return}
  if(x.jenis==='lok'){if(!x.tglbast)x.tglbast=x.bayar;if(!x.rinci)x.rinci=rinciAuto(x)}
  const id=F.id||uid(),it=Object.assign({},x,{id,at:x.at||Date.now(),img:{}});
  try{
   for(const k of ALLK){
    if(F.img[k]){if(!F.img[k]._disimpan){await IDB.put(id+':'+k,F.img[k]);F.img[k]._disimpan=1}it.img[k]=1}
    else if(F.id)await IDB.del(id+':'+k).catch(()=>{});
   }
  }catch(e){er.textContent='Foto gagal disimpan di perangkat: '+(e.message||e);return}
  const i=db.items.findIndex(z=>z.id===id);if(i>=0)db.items[i]=it;else db.items.push(it);
  save();cur=ym(it)||cur;F=null;close();render();
  log(perL(cur),(it.jenis==='ads'?'Iklan ADS':'Paid promote'));
  const k=kurang(it);toast(k.length?'Tersimpan. Belum ada '+k.join(', '):'Bukti iklan tersimpan');
  if(cetakJuga)cetak([it]);
 }

 const rinciAuto=x=>'Paid promote '+(x.plat?x.plat+' ':'')+'akun lokal '+(x.akun||'');
 /* ---------- cetak PDF ---------- */
 async function blobs(items){const m={};if(items.some(x=>x.jenis==='lok')){try{const b=await IDB.get('cfg:logo');if(b)m['cfg:logo']=URL.createObjectURL(b)}catch(e){}}for(const x of items)for(const k of Object.keys(x.img||{})){try{const b=await IDB.get(x.id+':'+k);if(b)m[x.id+':'+k]=URL.createObjectURL(b)}catch(e){}}return m}
 const CSS=`@page{size:A4;margin:8mm}*{box-sizing:border-box}html,body{margin:0;font:10pt/1.35 Arial,Helvetica,sans-serif;color:#1a1a1a;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.pg{height:280mm;display:flex;flex-direction:column;border:1.2px solid #2b2b2b;page-break-after:always;break-after:page;overflow:hidden}.pg:last-child{page-break-after:auto;break-after:auto}
.ttl{background:#8fb5a7;text-align:center;font-weight:700;font-size:13pt;letter-spacing:.4px;padding:2.2mm 0;border-bottom:1.2px solid #2b2b2b}
.hd{display:flex;border-bottom:1.2px solid #2b2b2b}.hd table{flex:1;border-collapse:collapse}.hd th,.hd td{border-bottom:.6px solid #9a9a9a;padding:1.2mm 2.5mm;text-align:left;font-size:9.5pt;vertical-align:top}
.hd tr:last-child th,.hd tr:last-child td{border-bottom:0}.hd th{width:34mm;font-weight:700;border-right:.6px solid #9a9a9a;background:#f1f5f3}.hd td{font-weight:600}
.pe{width:44mm;border-left:1.2px solid #2b2b2b;display:flex;flex-direction:column}.pe small{font-size:7.5pt;color:#555;padding:1.2mm 2mm 0}.pe b{font-size:12pt;padding:0 2mm 1.2mm;min-height:7mm;border-bottom:.6px solid #9a9a9a}.pe span{flex:1;font-size:7.5pt;color:#555;padding:1.2mm 2mm}
.bar{background:#8fb5a7;text-align:center;font-weight:700;font-size:9.5pt;padding:1.2mm 0;border-bottom:1.2px solid #2b2b2b;border-top:1.2px solid #2b2b2b}
.r2{display:flex;flex:1 1 0;min-height:0}.r2.b>.c{border-top:1.2px solid #2b2b2b}.r2.b .bar{border-top:0}.r2>.c{flex:1;display:flex;flex-direction:column}.r2>.c+.c{border-left:1.2px solid #2b2b2b}.r2 .bar{border-top:0}
.c{display:flex;flex-direction:column;min-height:0}.im{flex:1;display:flex;align-items:center;justify-content:center;padding:2mm;min-height:0;overflow:hidden}.im img{max-width:100%;max-height:100%;object-fit:contain}

.kosong{color:#999;font-size:9pt;border:1px dashed #bbb;border-radius:2mm;padding:6mm 8mm;text-align:center}
.ft{display:flex;justify-content:space-between;gap:4mm;border-top:1.2px solid #2b2b2b;padding:1.5mm 2.5mm;font-size:8pt;color:#444}.ft b{color:#111}
.kw{width:100%;max-width:168mm;border:1px solid #444;padding:4mm 5mm;font-size:10pt;align-self:flex-start;margin:0 auto}.kw h4{margin:0 0 3mm;text-align:center;letter-spacing:3px;font-size:13pt}
.kw table{width:100%;border-collapse:collapse}.kw td{padding:1.2mm 0;vertical-align:top}.kw td:first-child{width:38mm;color:#333}.kw td:nth-child(2){width:4mm}.kw .tb{font-style:italic;background:#f1f5f3;padding:1.2mm 2mm}
.kw .bw{display:flex;justify-content:space-between;align-items:flex-end;margin-top:4mm}.kw .nom{font-size:13pt;font-weight:700;border:1.2px solid #222;padding:2mm 4mm}.kw .tt{text-align:center;min-width:58mm}.kw .tt .ln{height:20mm;position:relative}.kw .mat{position:absolute;left:4mm;top:3mm;width:18mm;height:14mm;border:1px dashed #999;font-size:7pt;color:#999;display:flex;align-items:center;justify-content:center}.kw .tt b{display:block;border-top:1px solid #222;padding-top:1mm;font-weight:600}
.rk h2{margin:0 0 1mm;font-size:14pt;text-align:center}.rk .sb{text-align:center;color:#444;margin-bottom:5mm}.rk table.t{width:100%;border-collapse:collapse;font-size:9pt}.rk .t th,.rk .t td{border:.6px solid #555;padding:1.6mm 2mm;text-align:left;vertical-align:top}.rk .t th{background:#8fb5a7}.rk .t td.n,.rk .t th.n{text-align:right;white-space:nowrap}.rk .t tfoot td{font-weight:700;background:#f1f5f3}
.bs.pg,.dk.pg{border:0}.bs{padding:4mm 9mm 2mm;font-size:10.5pt;line-height:1.42}
.bs .kop{display:flex;border:1px solid #222;margin-bottom:4mm}.bs .kop .lg{width:25mm;border-right:1px solid #222;display:flex;align-items:center;justify-content:center;padding:1.5mm}.bs .kop .lg img{max-width:100%;max-height:19mm}
.bs .kop h1{flex:1;margin:0;display:flex;align-items:center;justify-content:center;text-align:center;font-size:12pt;line-height:1.3;padding:2mm}
.bs .kop table{border-collapse:collapse;width:64mm;border-left:1px solid #222;font-size:8.5pt}.bs .kop td{border-bottom:1px solid #222;padding:.9mm 1.6mm;vertical-align:middle}.bs .kop td:first-child{font-weight:700;border-right:1px solid #222;width:27mm}.bs .kop tr:last-child td{border-bottom:0}
.bs p{margin:2.6mm 0}.bs .id{margin:2mm 0 1mm 8mm;border-collapse:collapse}.bs .id td{padding:.2mm 0;vertical-align:top}.bs .id td:first-child{width:31mm}.bs .id td:nth-child(2){width:4mm}
.bs ol,.bs ul{margin:1mm 0;padding-left:6mm}.bs ol.rc{padding-left:13mm}.bs ul{list-style:none;padding-left:5mm}.bs ul li:before{content:'−';display:inline-block;width:5mm;margin-left:-5mm}.bs .in1{text-indent:10mm}
.bs .ttd{display:flex;justify-content:space-around;text-align:center;margin-top:3mm}.bs .ttd>div{width:72mm}.bs .ttd .ln{height:21mm}.bs .ttd table{margin:0 auto;text-align:left;font-weight:700;font-size:9.5pt;border-top:1px solid #222;padding-top:1mm;min-width:56mm}.bs .ttd td{padding:0 1mm 0 0;vertical-align:top}
.bs .nt{margin-top:auto;font-size:8.5pt;font-style:italic;line-height:1.35}.bs .nt b{text-decoration:underline}
.dk{padding:4mm 9mm}.dk .dt{font-size:9.5pt;margin:0 0 3mm}.dk .g{display:grid;grid-template-columns:1fr 1fr;border:1px solid #222}.dk .g>div{border:.5px solid #222;height:128mm;display:flex;flex-direction:column;min-height:0;overflow:hidden}
.dk .g .im{padding:1.5mm}.dk .g small{text-align:center;font-size:7.5pt;color:#666;padding:0 0 1mm}.dk .kq{padding-top:2mm}
.rk{padding:8mm 8mm 6mm}.rk.pg{border:0}.rk .sg{display:flex;justify-content:space-around;margin-top:14mm;text-align:center}.rk .sg div{min-width:52mm}.rk .sg .ln{height:22mm}.rk .sg b{display:block;border-top:1px solid #222;padding-top:1mm;font-weight:600}`;
 function kuitansi(x,c){
  return `<div class="kw"><h4>KUITANSI</h4><table>
   <tr><td>No.</td><td>:</td><td>${E(x.pe||'-')}</td></tr>
   <tr><td>Sudah terima dari</td><td>:</td><td><b>${E(c.toko)} (${E(c.site)})</b></td></tr>
   <tr><td>Uang sejumlah</td><td>:</td><td class="tb">${E(terbilang(x.nom))}</td></tr>
   <tr><td>Untuk pembayaran</td><td>:</td><td>${E((x.rinci||rinciAuto(x)).split(/\n+/).join('; '))} — ${E(x.tema)}${x.mulai?', tayang '+E(periode(x.mulai,x.selesai)):''}</td></tr></table>
   <div class="bw"><div class="nom">${rp(x.nom)}</div><div class="tt">${c.kota?E(c.kota)+', ':''}${E(tglL(x.tglbast||x.bayar))}<br>Penerima,<div class="ln">${x.nom>=5e6?'<span class="mat">Meterai</span>':''}</div><b>${E(x.penerima||'(.................................)')}</b></div></div></div>`;
 }
 function bast(x,U){
  const c=cfg(),tb=x.tglbast||x.bayar,d=String(tb).split('-').map(Number),hari=d[2]?HARI[new Date(d[0],d[1]-1,d[2]).getDay()]:'';
  const dot='..............................',rc=(x.rinci||rinciAuto(x)).split(/\n+/).map(t=>t.trim()).filter(Boolean);
  const pg1=`<section class="pg bs"><div class="kop">${U['cfg:logo']?`<div class="lg"><img src="${U['cfg:logo']}" alt=""></div>`:''}<h1>BERITA ACARA SERAH TERIMA (BAST)<br>HASIL PEKERJAAN</h1>
   <table><tr><td>Form No.</td><td>${E(c.form)}</td></tr><tr><td>Revision No.</td><td>${E(c.rev)}</td></tr><tr><td>Effective Date</td><td>${E(tglL(tb).toUpperCase())}</td></tr></table></div>
   <p>Pada hari ini ${E(hari)}, tanggal ${E(tglL(tb))} telah dilakukan serah terima hasil pekerjaan oleh :</p>
   <table class="id"><tr><td>Nama</td><td>:</td><td>${E(c.nama||dot)}</td></tr><tr><td>Jabatan &amp; NIK</td><td>:</td><td>${E(c.jab)}${c.nik?' ('+E(c.nik)+')':''}</td></tr><tr><td>Lokasi</td><td>:</td><td>${E(c.lokasi)}</td></tr></table>
   <div>Sebagai pemberi pekerjaan, selanjutnya disebut <b>PIHAK PERTAMA</b></div>
   <table class="id"><tr><td>Nama</td><td>:</td><td>${E(x.penerima||dot)}</td></tr><tr><td>Jabatan/vendor</td><td>:</td><td>${E(x.vjab||dot)}</td></tr><tr><td>Alamat</td><td>:</td><td>${E(x.valamat||dot)}</td></tr></table>
   <div>Sebagai pelaksana pekerjaan, selanjutnya disebut <b>PIHAK KEDUA</b></div>
   <p><b>PIHAK PERTAMA</b> memberi pekerjaan kepada <b>PIHAK KEDUA</b> dengan rincian sbb :</p>
   <ol class="rc">${rc.map(t=>`<li>${E(t)}</li>`).join('')}</ol>
   <p class="in1">Menyatakan bahwa <b>PIHAK KEDUA</b> telah menyelesaikan seluruh pekerjaan <b>SESUAI</b> dengan kesepakatan dan telah diterima oleh <b>PIHAK PERTAMA</b>.</p>
   <div>Terlampir bukti hasil pekerjaan dan dokumen untuk melengkapi pembayaran berupa :</div>
   <ol><li>Foto hasil pekerjaan (sebelum &amp; sesudah)</li><li>Faktur penjualan dengan mencantumkan nama &amp; nomor rekening, pada :<ul><li><i>Invoice</i> asli bertandatangan basah, atau</li><li>Kuitansi asli bertandatangan basah (diatas Rp5.000.000,- bermaterai)</li></ul></li>
   <li>Jika pekerjaan berupa jasa, maka nilai yang tercantum pada faktur penjualan adalah nilai yang belum dipotong PPh</li><li><i>Copy</i> NPWP atau KTP</li><li><i>Purchase Order</i> bertanda tangan <i>vendor</i> (<i>digital</i> atau basah), jika ada.</li></ol>
   <p class="in1">Demikian berita acara serah terima hasil pekerjaan ini dibuat dengan sebenarnya untuk digunakan sebagaimana mestinya.</p>
   <div class="ttd"><div><b>PIHAK PERTAMA</b><div class="ln"></div><table><tr><td>Nama</td><td>:</td><td>${E(c.nama||dot)}</td></tr><tr><td>Tgl</td><td>:</td><td>${E(tglL(tb))}</td></tr></table></div>
    <div><b>PIHAK KEDUA</b><div class="ln"></div><table><tr><td>Nama</td><td>:</td><td>${E(x.penerima||dot)}</td></tr><tr><td>Tgl</td><td>:</td><td>${E(tglL(tb))}</td></tr></table></div></div>
   <p class="nt"><b>Notes</b> : BAST hasil pekerjaan harus ditandatangan basah kedua belah pihak dan dicap toko (khusus penerima di toko), kecuali untuk jasa entertainment ditandatangani oleh Manager/GM sesuai batas kewenangan.</p></section>`;
  const URUT=['ktp','inv','iklan','npwp','trf','aktif','po'],lab=k=>(SLOT.lok.find(s=>s[0]===k)||[])[1]||'';
  const sel=URUT.filter(k=>U[x.id+':'+k]),pages=[];
  for(let i=0;i<sel.length;i+=4)pages.push(sel.slice(i,i+4));
  const dok=pages.map((g,i)=>`<section class="pg dk">${i?'':'<p class="dt">DOKUMENTASI</p>'}<div class="g">${g.map(k=>`<div><div class="im"><img src="${U[x.id+':'+k]}" alt=""></div><small>${E(lab(k))}</small></div>`).join('')}${g.length%2?'<div></div>':''}</div></section>`).join('');
  const kq=U[x.id+':inv']?'':`<section class="pg dk"><p class="dt">KUITANSI${sel.length?'':' &amp; DOKUMENTASI'}</p><div class="kq">${kuitansi(x,c)}</div></section>`;
  return pg1+(dok||'')+kq;
 }
 function halaman(x,U){
  if(x.jenis==='lok')return bast(x,U);
  const c=cfg(),J=JENIS[x.jenis],S=SLOT[x.jenis],lok=x.jenis==='lok';
  const img=k=>U[x.id+':'+k]?`<img src="${U[x.id+':'+k]}" alt="">`:`<div class="kosong">${E((S.find(s=>s[0]===k)||[])[1]||'')} belum dilampirkan</div>`;
  const rows=[['SITE',c.site],['STORE NAME',c.toko],['TEMA',x.tema],['PLATFORM',x.plat+(x.akun?' · '+x.akun:'')],['PERIODE',periode(x.mulai,x.selesai)||'-'],['TOTAL DIBAYAR',rp(x.nom)+' · dibayar '+tglL(x.bayar)]];
  return `<section class="pg"><div class="ttl">${J.judul}</div>
  <div class="hd"><table>${rows.map(r=>`<tr><th>${r[0]}</th><td>${E(r[1])}</td></tr>`).join('')}</table><div class="pe"><small>No. PE / voucher</small><b>${E(x.pe)}</b><span>Paraf</span></div></div>
  <div class="r2"><div class="c"><div class="bar">PRATINJAU IKLAN</div><div class="im">${img('iklan')}</div></div><div class="c"><div class="bar">BUKTI TRANSFER</div><div class="im">${img('trf')}</div></div></div>
  <div class="r2 b">${U[x.id+':aktif']?`<div class="c"><div class="bar">BUKTI IKLAN AKTIF</div><div class="im">${img('aktif')}</div></div>`:''}<div class="c inv"><div class="bar">INVOICE PEMBAYARAN</div><div class="im">${img('inv')}</div></div></div>
  <div class="ft"><span>${x.cat?E(x.cat):'Terbilang: '+E(terbilang(x.nom))}</span><span>Dicetak ${E(tglL(today()))}</span></div></section>`;
 }
 function rekap(items){
  const c=cfg(),tot=items.reduce((a,x)=>a+(+x.nom||0),0),bud=Number(db.budget[cur])||0;
  return `<section class="pg rk"><h2>REALISASI BUDGET IKLAN &amp; PAID PROMOTE</h2><div class="sb">${E(c.toko)} · site ${E(c.site)} · periode ${E(perL(cur))}</div>
  <table class="t"><thead><tr><th>No</th><th>Tgl bayar</th><th>Jenis</th><th>Platform / akun</th><th>Tema</th><th>Periode tayang</th><th>No. PE</th><th class="n">Nominal</th></tr></thead>
  <tbody>${items.map((x,i)=>`<tr><td>${i+1}</td><td>${E(tglS(x.bayar))}</td><td>${x.jenis==='ads'?'ADS':'Paid promote'}</td><td>${E(x.plat)}${x.akun?'<br>'+E(x.akun):''}</td><td>${E(x.tema)}</td><td>${E(periode(x.mulai,x.selesai)||'-')}</td><td>${E(x.pe||'-')}</td><td class="n">${rp(x.nom)}</td></tr>`).join('')}</tbody>
  <tfoot><tr><td colspan="7">Total realisasi</td><td class="n">${rp(tot)}</td></tr>${bud?`<tr><td colspan="7">Budget ${E(perL(cur))}</td><td class="n">${rp(bud)}</td></tr><tr><td colspan="7">${tot>bud?'Lebih dari budget':'Sisa budget'}</td><td class="n">${rp(Math.abs(bud-tot))}</td></tr>`:''}</tfoot></table>
  <p style="margin:3mm 0 0;font-size:9pt">Terbilang: <i>${E(terbilang(tot))}</i>. Bukti pembayaran, BAST, dan dokumentasi terlampir.</p>
  <div class="sg"><div>Dibuat oleh,<div class="ln"></div><b>Store Head</b></div><div>Diperiksa oleh,<div class="ln"></div><b>&nbsp;</b></div><div>Disetujui oleh,<div class="ln"></div><b>&nbsp;</b></div></div></section>`;
 }
 async function cetak(items,denganRekap){
  if(!items.length)return toast('Tidak ada bukti untuk dicetak');
  toast('Menyiapkan PDF…');log(perL(cur),'Cetak '+(items.length>1?items.length+' bukti + rekap':'1 bukti'));
  const U=await blobs(items);
  const html=`<!doctype html><html lang="id"><head><meta charset="utf-8"><title>${E(items.length>1?'Realisasi Iklan '+perL(cur)+' '+cfg().site:'Bukti Iklan '+items[0].tema)}</title><style>${CSS}</style></head><body>
${denganRekap?rekap(items):''}${items.map(x=>halaman(x,U)).join('')}
<script>window.onload=()=>Promise.all([...document.images].map(i=>i.complete?1:new Promise(r=>{i.onload=i.onerror=r}))).then(()=>setTimeout(()=>{window.focus();window.print()},250))<\/script></body></html>`;
  const fr=document.createElement('iframe');fr.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';fr.setAttribute('aria-hidden','true');
  document.body.appendChild(fr);fr.srcdoc=html;window.__ikPdf=html;
  setTimeout(()=>{fr.remove();Object.values(U).forEach(u=>URL.revokeObjectURL(u))},180000);
  toast('Pilih "Simpan sebagai PDF" atau printer di jendela cetak');
 }
 /* ---------- unduh Word (.docx), tata letak sama dengan cetak PDF, bisa diedit ---------- */
 const WX=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'');
 const TW=cm=>Math.round(cm*567),EMU=cm=>Math.round(cm*360000);
 function wZip(files){   // files: [nama, Uint8Array|string]
  const enc=new TextEncoder(),parts=[],central=[];let off=0;
  const u16=v=>[v&255,(v>>>8)&255],u32=v=>[v&255,(v>>>8)&255,(v>>>16)&255,(v>>>24)&255];
  const T=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
  const crc=u8=>{let c=0xFFFFFFFF;for(let i=0;i<u8.length;i++)c=T[(c^u8[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0};
  files.forEach(([name,d])=>{const data=typeof d==='string'?enc.encode(d):d,nm=enc.encode(name),cr=crc(data);
   const head=new Uint8Array([0x50,0x4b,3,4,...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(cr),...u32(data.length),...u32(data.length),...u16(nm.length),...u16(0)]);
   parts.push(head,nm,data);
   central.push(new Uint8Array([0x50,0x4b,1,2,...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(cr),...u32(data.length),...u32(data.length),...u16(nm.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(off)]),nm);
   off+=head.length+nm.length+data.length});
  const cl=central.reduce((t,a)=>t+a.length,0),n=files.length;
  return new Blob([...parts,...central,new Uint8Array([0x50,0x4b,5,6,...u16(0),...u16(0),...u16(n),...u16(n),...u32(cl),...u32(off),...u16(0)])],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
 }
 function wordBuilder(){
  const media=[];let pid=0;
  // run: string atau {t,b,i,u,sz,c}
  const run=r=>{if(typeof r==='string')r={t:r};const pr=(r.b?'<w:b/>':'')+(r.i?'<w:i/>':'')+(r.u?'<w:u w:val="single"/>':'')+(r.c?'<w:color w:val="'+r.c+'"/>':'')+(r.sz?'<w:sz w:val="'+Math.round(r.sz*2)+'"/><w:szCs w:val="'+Math.round(r.sz*2)+'"/>':'');
   return String(r.t==null?'':r.t).split('\n').map((s,i)=>(i?'<w:r>'+(pr?'<w:rPr>'+pr+'</w:rPr>':'')+'<w:br/></w:r>':'')+'<w:r>'+(pr?'<w:rPr>'+pr+'</w:rPr>':'')+'<w:t xml:space="preserve">'+s.split('\t').map(WX).join('</w:t><w:tab/><w:t xml:space="preserve">')+'</w:t></w:r>').join('')};
  // paragraf: isi = string | run | array; o: {al,b,i,sz,before,after,ind,hang,first,keep,brk}
  const P=(isi,o={})=>{const rs=(Array.isArray(isi)?isi:[isi]).map(r=>typeof r==='string'?{t:r,b:o.b,i:o.i,sz:o.sz,c:o.c}:Object.assign({b:o.b,i:o.i,sz:o.sz,c:o.c},r));
   const ppr='<w:pPr>'+(o.keep?'<w:keepNext/>':'')+(o.brk?'<w:pageBreakBefore/>':'')+'<w:spacing w:before="'+(o.before||0)+'" w:after="'+(o.after==null?60:o.after)+'"'+(o.line?' w:line="'+o.line+'" w:lineRule="auto"':'')+'/>'+
    (o.ind||o.hang||o.first?'<w:ind w:left="'+(o.ind||0)+'"'+(o.hang?' w:hanging="'+o.hang+'"':'')+(o.first?' w:firstLine="'+o.first+'"':'')+'/>':'')+(o.al?'<w:jc w:val="'+o.al+'"/>':'')+'</w:pPr>';
   return '<w:p>'+ppr+rs.map(r=>r.raw||run(r)).join('')+'</w:p>'};
  const IMG=(m,maxW,maxH)=>{const s=Math.min(maxW/m.w,maxH/m.h),cx=Math.max(1,Math.round(m.w*s)),cy=Math.max(1,Math.round(m.h*s));pid++;
   return {raw:'<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="'+cx+'" cy="'+cy+'"/><wp:docPr id="'+pid+'" name="Gambar '+pid+'"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="'+pid+'" name="Gambar '+pid+'"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="'+m.rid+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+cx+'" cy="'+cy+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>'}};
  // sel: {p:[paragraf xml], w:twip, fill, span, vm:'restart'|'cont', va, h}
  const B=(sz,c)=>'w:val="single" w:sz="'+(sz||6)+'" w:space="0" w:color="'+(c||'2B2B2B')+'"';
  const TBL=(rows,widths,o={})=>{const bd=o.border===false?'<w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders>'
    :'<w:tblBorders><w:top '+B(o.bsz)+'/><w:left '+B(o.bsz)+'/><w:bottom '+B(o.bsz)+'/><w:right '+B(o.bsz)+'/><w:insideH '+B(o.isz||4,o.ic||'8A8A8A')+'/><w:insideV '+B(o.isz||4,o.ic||'8A8A8A')+'/></w:tblBorders>';
   const tw=widths.reduce((a,b)=>a+b,0);
   return '<w:tbl><w:tblPr><w:tblW w:w="'+tw+'" w:type="dxa"/>'+(o.al?'<w:jc w:val="'+o.al+'"/>':'')+(o.ind?'<w:tblInd w:w="'+o.ind+'" w:type="dxa"/>':'')+bd+'<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="'+(o.pad==null?40:o.pad)+'" w:type="dxa"/><w:left w:w="'+(o.padx==null?100:o.padx)+'" w:type="dxa"/><w:bottom w:w="'+(o.pad==null?40:o.pad)+'" w:type="dxa"/><w:right w:w="'+(o.padx==null?100:o.padx)+'" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>'+widths.map(w=>'<w:gridCol w:w="'+w+'"/>').join('')+'</w:tblGrid>'+
    rows.map(r=>{const cells=r.cells||r;let ci=0;
     return '<w:tr>'+(r.h?'<w:trPr><w:trHeight w:val="'+r.h+'" w:hRule="'+(r.exact?'exact':'atLeast')+'"/><w:cantSplit/></w:trPr>':'<w:trPr><w:cantSplit/></w:trPr>')+cells.map(c=>{const span=c.span||1,w=widths.slice(ci,ci+span).reduce((a,b)=>a+b,0);ci+=span;
      return '<w:tc><w:tcPr><w:tcW w:w="'+w+'" w:type="dxa"/>'+(span>1?'<w:gridSpan w:val="'+span+'"/>':'')+(c.vm?'<w:vMerge'+(c.vm==='restart'?' w:val="restart"':'')+'/>':'')+(c.bd?'<w:tcBorders>'+c.bd+'</w:tcBorders>':'')+(c.fill?'<w:shd w:val="clear" w:color="auto" w:fill="'+c.fill+'"/>':'')+'<w:vAlign w:val="'+(c.va||'top')+'"/></w:tcPr>'+(()=>{const x=(c.p&&c.p.length?c.p:[P('')]).join('');return /<\/w:tbl>$/.test(x)?x+P('',{after:0}):x})()+'</w:tc>'}).join('')+'</w:tr>'}).join('')+'</w:tbl>'};
  async function img(blob){if(!blob)return null;try{const bm=await createImageBitmap(blob),png=/png/i.test(blob.type),i=media.length+1,m={w:bm.width,h:bm.height,rid:'rIdImg'+i,file:'image'+i+(png?'.png':'.jpg'),data:new Uint8Array(await blob.arrayBuffer())};bm.close&&bm.close();media.push(m);return m}catch(e){return null}}
  function build(body,margin){const mg=TW(margin||1);
   const doc='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>'+body+
    '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="'+mg+'" w:right="'+mg+'" w:bottom="'+mg+'" w:left="'+mg+'" w:header="300" w:footer="300" w:gutter="0"/></w:sectPr></w:body></w:document>';
   const styles='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/><w:sz w:val="20"/><w:szCs w:val="20"/><w:lang w:val="id-ID"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="60" w:line="252" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblCellMar><w:left w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>';
   const rels='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdSt" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'+media.map(m=>'<Relationship Id="'+m.rid+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/'+m.file+'"/>').join('')+'</Relationships>';
   const ct='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>';
   const root='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>';
   return wZip([['[Content_Types].xml',ct],['_rels/.rels',root],['word/document.xml',doc],['word/styles.xml',styles],['word/_rels/document.xml.rels',rels]].concat(media.map(m=>['word/media/'+m.file,m.data])));
  }
  return {P,TBL,IMG,img,build,B};
 }
 async function word(items,denganRekap){
  if(!items.length)return toast('Tidak ada bukti untuk diunduh');
  toast('Menyiapkan file Word…');
  try{
   const W=wordBuilder(),{P,TBL,IMG}=W,c=cfg(),HIJ='8FB5A7',ABU='F1F5F3',PG='<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
   const FW=TW(19),dot='..............................';
   const im={};const ambil=async k=>{if(!(k in im)){let b=null;try{b=await IDB.get(k)}catch(e){}im[k]=await W.img(b)}return im[k]};
   const sel=async(k,maxW,maxH,label)=>{const m=await ambil(k);return m?[P([IMG(m,maxW,maxH)],{al:'center',after:0})]:[P(label+' belum dilampirkan',{al:'center',i:true,c:'999999',sz:9,after:0})]};
   const bar=(t,span)=>({p:[P(t,{b:true,al:'center',sz:9.5,after:0})],fill:HIJ,span});
   const pages=[];
   /* rekap */
   if(denganRekap){
    const tot=items.reduce((a,x)=>a+(+x.nom||0),0),bud=Number(db.budget[cur])||0,ws=[500,1100,1050,1950,2250,1700,1000,1222];
    const hd=['No','Tgl bayar','Jenis','Platform / akun','Tema','Periode tayang','No. PE','Nominal'].map((t,i)=>({p:[P(t,{b:true,sz:9,al:i===7?'right':'left',after:0})],fill:HIJ}));
    const rows=[hd].concat(items.map((x,i)=>[i+1,tglS(x.bayar),x.jenis==='ads'?'ADS':'Paid promote',x.plat+(x.akun?'\n'+x.akun:''),x.tema,periode(x.mulai,x.selesai)||'-',x.pe||'-',rp(x.nom)].map((t,j)=>({p:[P(String(t),{sz:9,al:j===7?'right':'left',after:0})]}))));
    const ft=(l,v)=>[{p:[P(l,{b:true,sz:9,after:0})],span:7,fill:ABU},{p:[P(v,{b:true,sz:9,al:'right',after:0})],fill:ABU}];
    rows.push(ft('Total realisasi',rp(tot)));if(bud){rows.push(ft('Budget '+perL(cur),rp(bud)));rows.push(ft(tot>bud?'Lebih dari budget':'Sisa budget',rp(Math.abs(bud-tot))))}
    pages.push(P('REALISASI BUDGET IKLAN & PAID PROMOTE',{b:true,sz:14,al:'center',after:40})+P(c.toko+' · site '+c.site+' · periode '+perL(cur),{al:'center',c:'444444',after:240})+
     TBL(rows,ws,{isz:4,ic:'555555',bsz:6})+P([{t:'Terbilang: '},{t:terbilang(tot),i:true},{t:'. Bukti pembayaran, BAST, dan dokumentasi terlampir.'}],{sz:9,before:120,after:600})+
     TBL([['Dibuat oleh,','','Diperiksa oleh,','','Disetujui oleh,'].map(t=>({p:[P(t,{al:'center',after:t?1100:0})]})),['Store Head',null,' ',null,' '].map(t=>t===null?{p:[P('')]}:{p:[P(t,{al:'center',b:true,after:0})],bd:'<w:top '+W.B(6,'222222')+'/>'})],[3200,586,3200,586,3200],{border:false,al:'center'}));
   }
   for(const x of items){
    if(x.jenis!=='lok'){
     /* halaman ADS */
     const J=JENIS[x.jenis],S=SLOT[x.jenis],lab=k=>(S.find(s=>s[0]===k)||[])[1]||k;
     const info=[['SITE',c.site],['STORE NAME',c.toko],['TEMA',x.tema],['PLATFORM',x.plat+(x.akun?' · '+x.akun:'')],['PERIODE',periode(x.mulai,x.selesai)||'-'],['TOTAL DIBAYAR',rp(x.nom)+' · dibayar '+tglL(x.bayar)]];
     const pe=[P('No. PE / voucher',{sz:7.5,c:'555555',after:0}),P(x.pe||' ',{b:true,sz:12,after:200}),P('Paraf',{sz:7.5,c:'555555',after:0})];
     const hdr=TBL(info.map((r,i)=>[{p:[P(r[0],{b:true,sz:9.5,after:0})],fill:ABU},{p:[P(String(r[1]),{b:true,sz:9.5,after:0})]},i?{vm:'cont'}:{vm:'restart',p:pe}]),[TW(3.4),TW(13.1),TW(2.5)],{bsz:10});
     const BW=EMU(9.0),BH=EMU(8.6),wide=EMU(18.2);
     const adaAktif=!!(x.img||{}).aktif;
     const g=[[bar('PRATINJAU IKLAN'),bar('BUKTI TRANSFER')],{h:TW(8.9),cells:[{p:await sel(x.id+':iklan',BW,BH,lab('iklan')),va:'center'},{p:await sel(x.id+':trf',BW,BH,lab('trf')),va:'center'}]}];
     if(adaAktif){g.push([bar('BUKTI IKLAN AKTIF'),bar('INVOICE PEMBAYARAN')]);g.push({h:TW(8.9),cells:[{p:await sel(x.id+':aktif',BW,BH,lab('aktif')),va:'center'},{p:await sel(x.id+':inv',BW,BH,lab('inv')),va:'center'}]})}
     else{g.push([bar('INVOICE PEMBAYARAN',2)]);g.push({h:TW(8.9),cells:[{p:await sel(x.id+':inv',wide,BH,lab('inv')),va:'center',span:2}]})}
     pages.push(TBL([[{p:[P(J.judul,{b:true,sz:13,al:'center',after:0})],fill:HIJ}]],[FW],{bsz:10})+hdr+TBL(g,[FW/2,FW/2],{bsz:10,isz:10,ic:'2B2B2B'})+
      TBL([[{p:[P(x.cat?x.cat:'Terbilang: '+terbilang(x.nom),{sz:8,after:0})]},{p:[P('Dicetak '+tglL(today()),{sz:8,al:'right',after:0})]}]],[TW(13),TW(6)],{bsz:10,isz:0}));
    }else{
     /* BAST hasil pekerjaan GPU-FRM-12 */
     const tb=x.tglbast||x.bayar,d=String(tb).split('-').map(Number),hari=d[2]?HARI[new Date(d[0],d[1]-1,d[2]).getDay()]:'';
     const rc=(x.rinci||rinciAuto(x)).split(/\n+/).map(t=>t.trim()).filter(Boolean),logo=await ambil('cfg:logo');
     const kopKanan=[['Form No.',c.form],['Revision No.',c.rev],['Effective Date',tglL(tb).toUpperCase()]];
     const judul={p:[P('BERITA ACARA SERAH TERIMA (BAST)\nHASIL PEKERJAAN',{b:true,sz:12,al:'center',after:0})],va:'center'};
     const kop=TBL(kopKanan.map((r,i)=>(logo?[i?{vm:'cont'}:{vm:'restart',va:'center',p:[P([IMG(logo,EMU(2.3),EMU(1.8))],{al:'center',after:0})]}]:[]).concat([i?{vm:'cont'}:Object.assign({vm:'restart'},judul),{p:[P(r[0],{b:true,sz:8.5,after:0})]},{p:[P(String(r[1]),{sz:8.5,after:0})]}])),
      logo?[TW(2.6),TW(9.4),TW(2.9),TW(3.1)]:[TW(12),TW(2.9),TW(3.1)],{isz:6,ic:'222222',bsz:8});
     const idT=rows=>TBL(rows.map(r=>[{p:[P(r[0],{after:0})]},{p:[P(':',{after:0})]},{p:[P(String(r[1]),{after:0})]}]),[TW(3.1),TW(0.4),TW(12)],{border:false,ind:TW(0.8),pad:10,padx:40});
     const li=(n,t,ind)=>P(typeof t==='string'?[{t:n+'\t'},{t}]:[{t:n+'\t'}].concat(t),{ind:ind||TW(1),hang:TW(0.6),after:30});
     const B1={b:true};
     const ttd=(judul,nama)=>({p:[P(judul,{b:true,al:'center',after:1150}),TBL([[{p:[P('Nama',{b:true,sz:9.5,after:0})]},{p:[P(':',{b:true,sz:9.5,after:0})]},{p:[P(nama,{b:true,sz:9.5,after:0})]}],[{p:[P('Tgl',{b:true,sz:9.5,after:0})]},{p:[P(':',{b:true,sz:9.5,after:0})]},{p:[P(tglL(tb),{b:true,sz:9.5,after:0})]}]].map((r,i)=>i?r:r.map(z=>Object.assign(z,{bd:'<w:top '+W.B(6,'222222')+'/>'}))),[TW(1.2),TW(0.4),TW(4.6)],{border:false,al:'center',pad:10,padx:40}),P('',{after:0})]});
     let h=kop+P('',{after:80})+
      P('Pada hari ini '+hari+', tanggal '+tglL(tb)+' telah dilakukan serah terima hasil pekerjaan oleh :',{after:60})+
      idT([['Nama',c.nama||dot],['Jabatan & NIK',c.jab+(c.nik?' ('+c.nik+')':'')],['Lokasi',c.lokasi]])+
      P(['Sebagai pemberi pekerjaan, selanjutnya disebut ',{t:'PIHAK PERTAMA',b:true}],{before:40})+
      idT([['Nama',x.penerima||dot],['Jabatan/vendor',x.vjab||dot],['Alamat',x.valamat||dot]])+
      P(['Sebagai pelaksana pekerjaan, selanjutnya disebut ',{t:'PIHAK KEDUA',b:true}],{before:40})+
      P([{t:'PIHAK PERTAMA',b:true},' memberi pekerjaan kepada ',{t:'PIHAK KEDUA',b:true},' dengan rincian sbb :'],{before:100})+
      rc.map((t,i)=>li((i+1)+'.',t,TW(1.3))).join('')+
      P(['Menyatakan bahwa ',{t:'PIHAK KEDUA',b:true},' telah menyelesaikan seluruh pekerjaan ',{t:'SESUAI',b:true},' dengan kesepakatan dan telah diterima oleh ',{t:'PIHAK PERTAMA',b:true},'.'],{first:TW(1),before:100,al:'both'})+
      P('Terlampir bukti hasil pekerjaan dan dokumen untuk melengkapi pembayaran berupa :',{before:60})+
      li('1.','Foto hasil pekerjaan (sebelum & sesudah)')+li('2.','Faktur penjualan dengan mencantumkan nama & nomor rekening, pada :')+
      li('−',[{t:'Invoice',i:true},' asli bertandatangan basah, atau'],TW(1.6))+li('−','Kuitansi asli bertandatangan basah (diatas Rp5.000.000,- bermaterai)',TW(1.6))+
      li('3.','Jika pekerjaan berupa jasa, maka nilai yang tercantum pada faktur penjualan adalah nilai yang belum dipotong PPh')+
      li('4.',[{t:'Copy',i:true},' NPWP atau KTP'])+li('5.',[{t:'Purchase Order',i:true},' bertanda tangan ',{t:'vendor',i:true},' (',{t:'digital',i:true},' atau basah), jika ada.'])+
      P('Demikian berita acara serah terima hasil pekerjaan ini dibuat dengan sebenarnya untuk digunakan sebagaimana mestinya.',{first:TW(1),before:100,after:160,al:'both'})+
      TBL([[ttd('PIHAK PERTAMA',c.nama||dot),ttd('PIHAK KEDUA',x.penerima||dot)]],[TW(9.5),TW(9.5)],{border:false})+
      P([{t:'Notes',b:true,u:true,i:true},{t:' : BAST hasil pekerjaan harus ditandatangan basah kedua belah pihak dan dicap toko (khusus penerima di toko), kecuali untuk jasa entertainment ditandatangani oleh Manager/GM sesuai batas kewenangan.',i:true}],{sz:8.5,before:240});
     pages.push(h);
     /* dokumentasi 2x2 */
     const URUT=['ktp','inv','iklan','npwp','trf','aktif','po'],labL=k=>(SLOT.lok.find(s=>s[0]===k)||[])[1]||'';
     const ada=URUT.filter(k=>(x.img||{})[k]);
     for(let i=0;i<ada.length;i+=4){const g=ada.slice(i,i+4),rows=[];
      for(let j=0;j<g.length;j+=2){const pair=g.slice(j,j+2);rows.push({h:TW(11.6),cells:await Promise.all([0,1].map(async q=>{const k=pair[q];if(!k)return {p:[P('')]};return {va:'center',p:(await sel(x.id+':'+k,EMU(8.8),EMU(10.6),labL(k))).concat([P(labL(k),{al:'center',sz:7.5,c:'666666',before:40,after:0})])}}))})}
      pages.push((i?'':P('DOKUMENTASI',{sz:9.5,after:120}))+TBL(rows,[TW(9.5),TW(9.5)],{isz:6,ic:'222222',bsz:8}))}
     /* kuitansi otomatis bila invoice kosong */
     if(!(x.img||{}).inv){
      const kr=[['No.',x.pe||'-'],['Sudah terima dari',{t:c.toko+' ('+c.site+')',b:true}],['Uang sejumlah',{t:terbilang(x.nom),i:true}],['Untuk pembayaran',(x.rinci||rinciAuto(x)).split(/\n+/).join('; ')+' — '+x.tema+(x.mulai?', tayang '+periode(x.mulai,x.selesai):'')]];
      const kw=TBL([[{p:[P('KUITANSI',{b:true,sz:13,al:'center',after:120})].concat([TBL(kr.map(r=>[{p:[P(r[0],{after:0})]},{p:[P(':',{after:0})]},{p:[P([r[1]],{after:0})],fill:r[0]==='Uang sejumlah'?ABU:undefined}]),[TW(3.6),TW(0.4),TW(11.8)],{border:false,pad:30,padx:40}),
        P('',{after:120}),TBL([[{p:[P(rp(x.nom),{b:true,sz:13,after:0})],va:'bottom',bd:'<w:top '+W.B(10,'222222')+'/><w:left '+W.B(10,'222222')+'/><w:bottom '+W.B(10,'222222')+'/><w:right '+W.B(10,'222222')+'/>'},{p:[]},{p:[P((c.kota?c.kota+', ':'')+tglL(x.tglbast||x.bayar)+'\nPenerima,',{al:'center',after:x.nom>=5e6?200:900}),...(x.nom>=5e6?[P('Meterai',{sz:7,c:'999999',al:'left',after:500})]:[]),P(x.penerima||'(.................................)',{b:true,al:'center',after:0})],bd:'<w:bottom w:val="nil"/>'}]],[TW(4.8),TW(4.2),TW(6.2)],{border:false}),P('',{after:0})])}]],[TW(16.6)],{bsz:8,isz:0,pad:200,padx:260,al:'center'});
      pages.push(P('KUITANSI'+(ada.length?'':' & DOKUMENTASI'),{sz:9.5,after:120})+kw);
     }
    }
   }
   const blob=W.build(pages.join(PG),1);
   const nama=(items.length>1?'Realisasi Iklan '+perL(cur)+' '+c.site:'Bukti Iklan '+items[0].tema).replace(/[\\/:*?"<>|]+/g,' ').trim()+'.docx';
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=nama;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);
   window.__ikDocx=blob;
   toast('File Word diunduh: '+nama);
   if(typeof log==='function')log(perL(cur),'Unduh Word '+(items.length>1?items.length+' bukti + rekap':'1 bukti'));
  }catch(e){toast('Gagal membuat file Word: '+(e.message||e))}
 }
 function excel(){
  const it=bulanIni();if(!it.length||!window.xlsxSimple)return;const c=cfg(),tot=it.reduce((a,x)=>a+(+x.nom||0),0),bud=Number(db.budget[cur])||0;
  const rows=[['Realisasi Budget Iklan & Paid Promote · '+c.toko+' ('+c.site+') · '+perL(cur)],['No','Tanggal bayar','Jenis','Platform','Akun / media','Vendor','Tema','Mulai tayang','Selesai tayang','No. PE','Nominal (Rp)','Lampiran kurang','Catatan']];
  it.forEach((x,i)=>rows.push([i+1,x.bayar,x.jenis==='ads'?'ADS':'Paid promote lokal',x.plat,x.akun||'',x.jenis==='lok'?x.penerima||'':'',x.tema,x.mulai||'',x.selesai||'',x.pe||'',Number(x.nom)||0,kurang(x).join(', '),x.cat||'']));
  const P=['','','','','','','','',''];rows.push([...P,'Total',tot]);if(bud){rows.push([...P,'Budget',bud]);rows.push([...P,tot>bud?'Lebih':'Sisa',Math.abs(bud-tot)])}
  const blob=xlsxSimple([{name:'Realisasi Iklan',head:2,title:1,widths:[5,13,17,22,18,20,40,13,13,11,14,26,30],rows}],'Realisasi Iklan');
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Realisasi Iklan '+c.site+' '+perL(cur)+'.xlsx';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);toast('Excel rekap diunduh');
 }
 function aturBudget(){
  openModal('Budget iklan '+perL(cur),`<label class="ik-f"><span>Budget iklan &amp; paid promote bulan ini</span><input class="in" id="ikBud" inputmode="numeric" value="${db.budget[cur]?nf(db.budget[cur]):''}" placeholder="mis. 500.000"></label>
   <p class="hint">Dipakai untuk menghitung sisa budget. Kosongkan untuk menghapus.</p><div class="ik-fbtn"><button type="button" class="btn" id="ikBudOk">Simpan</button></div>`);
  const i=$id('ikBud');i.focus();i.oninput=()=>{const n=num(i.value);i.value=n?nf(n):''};
  $id('ikBudOk').onclick=()=>{const n=num(i.value);if(n)db.budget[cur]=n;else delete db.budget[cur];save();close();render()};
 }
 function aturKop(){
  const c=cfg();let logo=null,hapusLogo=false;
  openModal('Kop & data BAST',`<div class="ik-grid">
   <label class="ik-f"><span>Site</span><input class="in" id="ikCs" value="${E(c.site)}" maxlength="10"></label>
   <label class="ik-f"><span>Kota (tanggal kuitansi)</span><input class="in" id="ikCk" value="${E(c.kota)}" maxlength="40"></label>
   <label class="ik-f span2"><span>Nama toko</span><input class="in" id="ikCt" value="${E(c.toko)}" maxlength="80"></label>
   <p class="ik-sec span2">Pihak Pertama di BAST paid promote</p>
   <label class="ik-f"><span>Nama</span><input class="in" id="ikCn" value="${E(db.cfg.nama||'')}" maxlength="60" placeholder="nama Store Leader"></label>
   <label class="ik-f"><span>Jabatan</span><input class="in" id="ikCj" value="${E(c.jab)}" maxlength="40"></label>
   <label class="ik-f"><span>NIK karyawan</span><input class="in" id="ikCi" value="${E(c.nik)}" maxlength="20" inputmode="numeric"></label>
   <label class="ik-f"><span>Lokasi</span><input class="in" id="ikCl" value="${E(c.lokasi)}" maxlength="80"></label>
   <label class="ik-f"><span>Form No.</span><input class="in" id="ikCf" value="${E(c.form)}" maxlength="20"></label>
   <label class="ik-f"><span>Revision No.</span><input class="in" id="ikCr" value="${E(c.rev)}" maxlength="6"></label>
   <div class="ik-f span2"><span>Logo di kop BAST (opsional, pakai file logo resmi toko)</span><div class="ik-logo"><span id="ikLg">Memuat…</span><button type="button" class="btn ghost" id="ikLgP">Pilih logo</button><button type="button" class="ik-lnk" id="ikLgX" hidden>Hapus logo</button><input type="file" id="ikLgF" accept="image/*" hidden></div></div>
  </div><p class="hint">Data ini hanya tersimpan di perangkat ini.</p><div class="ik-fbtn"><button type="button" class="btn" id="ikCOk">Simpan</button></div>`);
  const pn=document.querySelector('#ov .panel');if(pn){pn.classList.add('wide');cleanup=()=>pn.classList.remove('wide')}
  const show=b=>{const el=$id('ikLg');if(!el)return;el.innerHTML=b?`<img src="${urlOf(b)}" alt="Logo kop">`:'Belum ada logo';$id('ikLgX').hidden=!b};
  IDB.get('cfg:logo').then(b=>show(b||null)).catch(()=>show(null));
  $id('ikLgP').onclick=()=>$id('ikLgF').click();
  $id('ikLgF').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{logo=await olah(f);hapusLogo=false;show(logo)}catch(er){toast(er.message||'Logo gagal dibaca')}};
  $id('ikLgX').onclick=()=>{logo=null;hapusLogo=true;show(null)};
  $id('ikCOk').onclick=async()=>{const v=i=>$id(i).value.trim();
   db.cfg={site:v('ikCs'),toko:v('ikCt'),kota:v('ikCk'),nama:v('ikCn'),jab:v('ikCj'),nik:v('ikCi'),lokasi:v('ikCl'),form:v('ikCf'),rev:v('ikCr')};save();
   try{if(logo)await IDB.put('cfg:logo',logo);else if(hapusLogo)await IDB.del('cfg:logo')}catch(e){toast('Logo gagal disimpan')}
   close();render()};
 }
 /* ---------- event ---------- */
 body.addEventListener('click',e=>{
  const b=e.target.closest('[data-ik]');if(!b)return;const [k,id]=b.dataset.ik.split(':');
  if(k==='prev')return geser(-1);if(k==='next')return geser(1);
  if(k==='baru')return form();if(k==='ubah')return form(id);
  if(k==='budget')return aturBudget();if(k==='cfg')return aturKop();
  if(k==='pdf'){const x=db.items.find(z=>z.id===id);return x&&cetak([x])}
  if(k==='semua')return cetak(bulanIni(),true);
  if(k==='docall')return word(bulanIni(),true);
  if(k==='doc'){const x=db.items.find(z=>z.id===id);return x&&word([x])}
  if(k==='xlsx')return excel();
  if(k==='hapus'){const x=db.items.find(z=>z.id===id);if(!x)return;
   return gate(()=>{
    openModal('Hapus bukti iklan?',`<p style="margin:0 0 6px"><b>${E(x.tema)}</b> · ${rp(x.nom)} · dibayar ${E(tglS(x.bayar))}</p><p class="hint">Data dan foto lampirannya dihapus dari perangkat ini dan tidak bisa dikembalikan.</p><div class="ik-fbtn"><button type="button" class="btn ghost" id="ikNo">Batal</button><button type="button" class="btn ik-del" id="ikYa">Hapus</button></div>`);
    $id('ikNo').onclick=()=>close();
    $id('ikYa').onclick=()=>{Object.keys(x.img||{}).forEach(s=>IDB.del(x.id+':'+s).catch(()=>{}));db.items=db.items.filter(z=>z.id!==x.id);save();close();render();toast('Bukti iklan dihapus')};
   })}
 });
 const ov=document.getElementById('ov');
 ov.addEventListener('click',e=>{
  if(!F||!$id('ikF'))return;
  const j=e.target.closest('[data-ikj]');if(j){baca();F.x.jenis=j.dataset.ikj;drawForm();return}
  const x=e.target.closest('[data-ikx]');if(x){e.stopPropagation();const k=x.dataset.ikx;if(F.img[k]&&F.img[k]._u)URL.revokeObjectURL(F.img[k]._u);delete F.img[k];F.hapus[k]=1;drawSlots();return}
  const s=e.target.closest('[data-iks]');if(s){slotAktif=s.dataset.iks;const fi=$id('ikFile');fi.value='';fi.click();return}
  const f=e.target.closest('[data-ikf]');if(f){const a=f.dataset.ikf;if(a==='batal'){F=null;close();return}simpan(a==='simpanpdf')}
 });
 ov.addEventListener('keydown',e=>{const s=e.target.closest&&e.target.closest('[data-iks]');if(s&&(e.key==='Enter'||e.key===' ')){e.preventDefault();s.click()}});
 ov.addEventListener('change',e=>{if(e.target.id==='ikFile'&&e.target.files[0]&&slotAktif)pasang(slotAktif,e.target.files[0])});
 ov.addEventListener('input',e=>{const t=e.target;if(t.id==='ikNom'){const n=num(t.value);t.value=n?nf(n):''}
  if(t.id==='ikTb')delete t.dataset.auto;
  if(t.id==='ikBay'){const b=$id('ikTb');if(b&&b.dataset.auto)b.value=t.value}});
 ov.addEventListener('change',e=>{if(e.target.id==='ikBay'){const b=$id('ikTb');if(b&&b.dataset.auto)b.value=e.target.value}});
 ov.addEventListener('dragover',e=>{if(e.target.closest&&e.target.closest('[data-iks]'))e.preventDefault()});
 ov.addEventListener('drop',e=>{const s=e.target.closest&&e.target.closest('[data-iks]');if(!s||!F)return;e.preventDefault();const f=e.dataTransfer.files[0];if(f)pasang(s.dataset.iks,f)});
 document.addEventListener('paste',e=>{
  if(!F||!$id('ikF'))return;const f=[...(e.clipboardData&&e.clipboardData.files||[])].find(x=>/^image\//.test(x.type)||/pdf/.test(x.type));if(!f)return;
  e.preventDefault();const ak=document.activeElement&&document.activeElement.closest&&document.activeElement.closest('[data-iks]');
  const k=ak?ak.dataset.iks:(SLOT[F.x.jenis].find(s=>!F.img[s[0]])||SLOT[F.x.jenis][3])[0];pasang(k,f);
 });
 window.shkIklan=window.ofaIklan={db:()=>db,render,cetak:id=>cetak(id?db.items.filter(x=>x.id===id):bulanIni(),!id)};
 render();
};
