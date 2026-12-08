/* Modul bersama OFA Hub & Store Head Kit — satu kode untuk dua aplikasi.
   Perbedaan antar-aplikasi (nama aplikasi di cetakan, tempat penyimpanan, koneksi server,
   PIN, catatan aktivitas) diambil dari objek host H yang disiapkan masing-masing aplikasi. */
/* ====== PROMO: alat bantu bersama (dipakai Produk Promo & Scan barcode) ======
   Database promo v10.8 bisa berisi beberapa promo: diskon per SKU atau bertingkat (mis. beli 1 disc 30%, beli 2 disc 50%).
   Baris promo: [kode, nama, disc, netto, remark, grade, id promo, harga normal]. */
(function(){
 const p2=n=>('0'+n).slice(-2),ymd=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
 const BLN=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
 const parts=k=>String(k||'').slice(0,10).split('-').map(Number);
 const tg=k=>{const p=parts(k);return p.length===3&&p[1]?p[2]+' '+BLN[p[1]-1]+' '+p[0]:''};
 window.SHKPROMO={
  list(m){if(!m)return [];if(Array.isArray(m.list)&&m.list.length)return m.list;return [{id:'p0',judul:m.judul||'Promo',jenis:'disc',tier:[],mulai:m.mulai||'',selesai:m.selesai||'',ket:'',rows:m.rows||0,at:m.at||''}]},
  pid:r=>String(r&&r[6]||'')||'p0',
  // berlaku untuk: semua (toko & bazaar), toko (reguler), bazaar (Bazaar & Factory Store); promo lama ditebak dari nama lembar
  lokasi(p){if(p&&['semua','toko','bazaar'].includes(p.lokasi))return p.lokasi;const t=[p&&p.sheet,p&&p.ket,p&&p.judul].join(' ').toLowerCase();
   return /all\s*store|semua\s*toko/.test(t)?'semua':/baz|bazaar|bazar|factory|\bfs\b/.test(t)?'bazaar':/toko|reguler|regular/.test(t)?'toko':'semua'},
  LOK:{semua:'Semua toko & bazaar',toko:'Toko reguler',bazaar:'Bazaar & Factory Store'},
  today:()=>ymd(new Date()),
  status(p,t){t=t||ymd(new Date());return p&&p.selesai&&p.selesai<t?'end':p&&p.mulai&&p.mulai>t?'soon':'on'},
  periode(p){if(!p)return '';const a=p.mulai,b=p.selesai;if(a&&b){const x=parts(a),y=parts(b);return x[0]===y[0]&&x[1]===y[1]?x[2]+' – '+tg(b):x[0]===y[0]?x[2]+' '+BLN[x[1]-1]+' – '+tg(b):tg(a)+' – '+tg(b)}return a?'mulai '+tg(a):b?'s/d '+tg(b):''},
  tgl:tg,
  // beli 2 (atau lebih) artikel promo bertingkat: SEMUA barang mendapat diskon tingkat itu (mis. beli 2 = kedua barang disc 50%)
  mekanisme:p=>p&&p.jenis==='tier'?(p.tier||[]).map(t=>t[0]>1?'Beli '+t[0]+': '+(t[0]===2?'kedua':'semua '+t[0])+' barang disc '+Math.round(t[1]*100)+'%':'Beli '+t[0]+' disc '+Math.round(t[1]*100)+'%').join(' · '):'',
  info(r,p){
   const harga=Number(r&&r[7])||0,d=Number(r&&r[2])||0,net=Number(r&&r[3])||0;
   if(p&&p.jenis==='tier'){const T=(p.tier||[]).map(t=>({q:t[0],d:t[1],price:harga?Math.round(harga*(1-t[1])):0}));return {tier:T,d:T.length?T[0].d:0,net:T.length?T[0].price:0,normal:harga}}
   const normal=harga||(d>0&&d<1&&net?Math.round(net/(1-d)/100)*100:0);
   return {tier:null,d,net:net||(normal&&d>0&&d<1?Math.round(normal*(1-d)):0),normal};
  }
 };
})();
/* ====== PRODUK PROMO (database promo dari admin × inventory by bin toko) ====== */
(window.SHKMOD=window.SHKMOD||{}).promo=function(ST,BIG,stSave,H){
 const APP=H.app||'Store Head Kit';
 const box=document.getElementById('p5');if(!box)return;
 const $id=i=>document.getElementById(i);
 const PK='bcapp_promo',IK='bcapp_inv',TTL=10*60e3;
 const nf=v=>Math.round(Number(v)||0).toLocaleString('id-ID');
 const rp=v=>'Rp'+nf(v);
 const p2=n=>('0'+n).slice(-2);
 const BLN=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
 const tgl=k=>{const p=String(k||'').slice(0,10).split('-').map(Number);return p.length===3&&p[1]?p[2]+' '+BLN[p[1]-1]+' '+p[0]:''};
 const today=()=>{const d=new Date();return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
 const norm=v=>String(v==null?'':v).toLowerCase().replace(/[^a-z0-9]+/g,'');
 const clean=v=>String(v==null?'':v).replace(/\s+/g,' ').trim();
 const cap=s=>String(s||'').toLowerCase().replace(/(^|\s)\S/g,m=>m.toUpperCase());
 const skuK=v=>typeof v==='number'?String(Math.round(v)):String(v==null?'':v).trim().replace(/^'/,'').replace(/\.0+$/,'');
 const SP=window.SHKPROMO;
 let promo=null,inv=null,busy=false,err='',view={d:'',cat:'',gudang:false,q:'',pid:''};
 try{promo=JSON.parse(BIG.getItem(PK)||'null')}catch(e){promo=null}
 try{inv=JSON.parse(BIG.getItem(IK)||'null')}catch(e){inv=null}
 /* ---------- ambil database promo dari server ---------- */
 async function sync(force){
  if(busy||!H.api||!ST.reg)return render();
  if(!force&&promo&&Date.now()-(promo.cek||0)<TTL)return render();
  busy=true;render();
  try{
   const r=await H.api('bcAppPromo',{id:H.dev(),ver:promo&&promo.meta&&promo.meta.ver||''});
   if(r&&r.blokir)err='Akses perangkat ini dinonaktifkan.';
   else if(r&&r.daftar===false)err='Perangkat belum tercatat di server. Buka ulang aplikasi sebentar lagi.';
   else if(r&&r.meta===null){promo={meta:null,rows:[],cek:Date.now()};err=''}
   else if(r&&r.same){promo.cek=Date.now();promo.meta=r.meta;err=''}
   else if(r&&r.rows){promo={meta:r.meta,rows:r.rows,cek:Date.now()};err=''}
   try{BIG.setItem(PK,JSON.stringify(promo))}catch(e){}
  }catch(e){err=/tidak dikenal/i.test(e.message||'')?'Database promo belum disiapkan pembuat aplikasi.':e.net?(promo?'':'Tidak tersambung. Butuh internet untuk mengambil database promo pertama kali.'):e.message}
  finally{busy=false;render()}
 }
 window.p5Sync=sync;
 /* ---------- inventory by bin (tingkat SKU) ---------- */
 function loadXlsx(){
  if(window.XLSX)return Promise.resolve();
  return new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';s.onload=ok;s.onerror=()=>no(new Error('Pembaca Excel gagal dimuat. Periksa koneksi.'));document.head.appendChild(s)});
 }
 async function parseInv(file){
  await loadXlsx();
  const wb=XLSX.read(await file.arrayBuffer(),{type:'array',cellDates:false});
  for(const sn of wb.SheetNames){
   const rows=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,raw:true,defval:''});
   for(let i=0;i<Math.min(15,rows.length);i++){
    const h=(rows[i]||[]).map(norm);
    if(h.includes('skucode')&&h.includes('zonecode')&&h.includes('totalqty')){
     const ix=k=>h.indexOf(k),c={nm:ix('skuname'),sku:ix('skucode'),gen:ix('genericcode'),bin:ix('bincode'),zone:ix('zonecode'),l3:ix('mclv3'),l4:ix('mclv4'),cat:ix('bincategory'),q:ix('totalqty'),loc:ix('location')};
     const M={};let loc='';
     rows.slice(i+1).forEach(r=>{
      const sku=skuK(r[c.sku]);if(!/^\d{6,}$/.test(sku))return;
      if(!loc&&c.loc>=0)loc=clean(r[c.loc]);
      const q=Number(String(r[c.q]).replace(/[^\d.-]/g,''))||0;if(q<=0)return;
      const rusak=c.cat>=0&&clean(r[c.cat]).toLowerCase().indexOf('saleable')<0;
      const zn=clean(r[c.zone])||'Lainnya',z=zn.toLowerCase(),w=rusak?'r':z==='sales area'?'s':z==='warehouse'?'w':'o';
      const p=String(r[c.nm]||'').split(',').map(clean);
      const it=M[sku]||(M[sku]={k:sku,n:p.length>=3?p.slice(0,-2).join(', '):clean(r[c.nm]),c:p.length>=3?p[p.length-2]:'-',z:p.length>=3?p[p.length-1]:'',g:clean(c.gen>=0?r[c.gen]:'')||sku.slice(0,9),l3:clean(c.l3>=0?r[c.l3]:''),l4:clean(c.l4>=0?r[c.l4]:''),s:0,w:0,o:0,r:0,bs:{},bw:{},bo:{}});
      it[w]+=q;const b=clean(r[c.bin])||'-',m=w==='s'?it.bs:w==='w'?it.bw:it.bo,bk=w==='s'||w==='w'?b:zn+(w==='r'?' rusak':'')+' '+b;m[bk]=(m[bk]||0)+q;
     });
     const bt=m=>Object.keys(m).sort().map(b=>b+' ('+m[b]+')').join(', ');
     const items=Object.values(M).map(x=>[x.k,x.n,x.g,x.c,x.z,x.l3,x.l4,x.s,x.w,bt(x.bs),bt(x.bw),x.o,bt(x.bo),x.r]);
     if(!items.length)throw new Error('Tidak ada stok di file ini.');
     const m=String(file.name).match(/(\d{2})(\d{2})(\d{4})_\d{6}/);
     return {date:m?m[3]+'-'+m[2]+'-'+m[1]:today(),file:file.name,loc,items,at:Date.now()};
    }
   }
  }
  throw new Error('Kolom "SKU Code", "Zone Code" & "Total Qty" tidak ditemukan. Pilih file export inventory by bin.');
 }
 const IF=['k','n','g','c','z','l3','l4','s','w','bs','bw','o','bo','r'];
 const io=a=>{const o={};IF.forEach((f,i)=>o[f]=a[i]);o.o=Number(o.o)||0;o.r=Number(o.r)||0;o.bo=o.bo||'';return o};
 /* ---------- cocokkan ---------- */
 function cocok(){
  if(!promo||!promo.rows||!inv)return null;
  const now=today(),PL=SP.list(promo.meta).filter(p=>SP.lokasi(p)!=='bazaar'),PM=new Map(PL.map(p=>[p.id,p])),rank=p=>SP.status(p,now)==='on'?0:1;
  const P=new Map(),G=new Map();
  // promo yang sudah berakhir tidak dicocokkan; bila satu SKU ada di dua promo, dipakai yang sedang berlaku
  promo.rows.forEach(r=>{const p=PM.get(SP.pid(r));if(!p||SP.status(p,now)==='end')return;const k=String(r[0]),o=P.get(k);if(!o||rank(p)<rank(o.p))P.set(k,{r,p});
   const pp=String(r[1]||'').split(',').map(clean),c=pp.length>=3?pp[pp.length-2].toUpperCase():'-',gk=String(r[0]).slice(0,9)+'|'+c,og=G.get(gk);if(!og||rank(p)<rank(og.p))G.set(gk,{r,p})});
  const L=[];
  inv.items.forEach(a=>{const o=io(a);let m=P.get(o.k),viaArt=false;
   if(!m){m=G.get(String(o.g||o.k.slice(0,9)).slice(0,9)+'|'+String(o.c||'-').toUpperCase());viaArt=!!m}
   if(!m)return;const I=SP.info(m.r,m.p);
   L.push(Object.assign(o,{nm:m.r[1],d:I.d,net:viaArt?0:I.net,normal:viaArt?0:I.normal,rem:m.r[4],gr:m.r[5],viaArt,pid:m.p.id,pj:m.p.judul,tier:I.tier,soon:SP.status(m.p,now)==='soon'}))});
  // per artikel (generic + warna)
  const A={};L.forEach(o=>{const k=o.g+'|'+o.c,x=A[k]||(A[k]={k,g:o.g,c:o.c,n:o.n,l3:o.l3,l4:o.l4,s:0,w:0,o:0,r:0,sz:[],dMin:1,dMax:0,nMin:Infinity,nMax:0,normal:0,bw:[],bs:[],bo:[],rem:o.rem,pid:o.pid,pj:o.pj,tier:o.tier,soon:o.soon});
   x.s+=o.s;x.w+=o.w;x.o+=o.o;x.r+=o.r;if(o.bo)x.bo.push(o.bo);x.sz.push(o);x.dMin=Math.min(x.dMin,o.d);x.dMax=Math.max(x.dMax,o.d);if(o.net){x.nMin=Math.min(x.nMin,o.net);x.nMax=Math.max(x.nMax,o.net)}x.normal=Math.max(x.normal,o.normal);if(o.bw)x.bw.push(o.bw);if(o.bs)x.bs.push(o.bs)});
  const uq=a=>[...new Set(a.join(', ').split(', ').filter(Boolean))].join(', ');
  const arts=Object.values(A).map(x=>Object.assign(x,{bw:uq(x.bw),bs:uq(x.bs),bo:uq(x.bo)}));
  arts.sort((a,b)=>(a.soon-b.soon)||(b.tier?b.tier[b.tier.length-1].d:b.dMax)-(a.tier?a.tier[a.tier.length-1].d:a.dMax)||(a.l3||'').localeCompare(b.l3||'')||a.n.localeCompare(b.n));
  return {L,arts,PL};
 }
 const dLbl=x=>x.tier?x.tier.map(t=>Math.round(t.d*100)).join('/')+'%':x.dMin===x.dMax?Math.round(x.dMax*100)+'%':Math.round(x.dMin*100)+'–'+Math.round(x.dMax*100)+'%';
 const tierP=(T,normal)=>T.map(t=>'Beli '+t.q+(normal?' '+rp(Math.round(normal*(1-t.d)))+(t.q>1?'/pcs':''):' disc '+Math.round(t.d*100)+'%'+(t.q>1?' semua barang':''))).join(' · ');
 const nLbl=x=>x.tier?tierP(x.tier,x.normal):!isFinite(x.nMin)?'-':x.nMin===x.nMax?rp(x.nMin):rp(x.nMin)+' – '+rp(x.nMax);
 function saring(arts){
  const q=view.q.toLowerCase().split(/\s+/).filter(Boolean);
  return arts.filter(x=>(!view.pid||x.pid===view.pid)&&(!view.d||(!x.tier&&x.sz.some(o=>Math.round(o.d*100)===+view.d)))&&(!view.cat||(x.l3||'Lainnya')===view.cat)&&(!view.gudang||(x.s<=0&&x.w>0))&&q.every(w=>(x.n+' '+x.c+' '+x.g+' '+x.bw+' '+x.bs+' '+x.l4).toLowerCase().includes(w)));
 }
 /* ---------- tampilan ---------- */
 function render(){
  const b=$id('p5Body');if(!b)return;if(H.invLive){try{inv=JSON.parse(BIG.getItem(IK)||'null')}catch(e){}}
  const m=promo&&promo.meta,now=today(),PL=SP.list(m).filter(p=>SP.lokasi(p)!=='bazaar'),nBaz=SP.list(m).filter(p=>SP.lokasi(p)==='bazaar'&&SP.status(p,now)!=='end').length;
  const st=p=>{const x=SP.status(p,now);return x==='end'?'<em class="bad">sudah berakhir</em>':x==='soon'?'<em>mulai '+esc(tgl(p.mulai))+'</em>':'<em class="ok">berlaku</em>'};
  $id('p5Sub').textContent=!m?'Produk promo yang ada di toko Anda':PL.length>1?PL.filter(p=>SP.status(p,now)!=='end').length+' promo · '+PL.filter(p=>SP.status(p,now)!=='end').map(p=>p.judul).join(' · '):m.judul;
  const banner=m?`<div class="p5-bans">${PL.map((p,i)=>`<div class="p5-ban${SP.status(p,now)==='end'?' end':''}"><div><b>${esc(p.judul)}</b> ${st(p)}<small>${SP.periode(p)?'<b>Berlaku '+esc(SP.periode(p))+'</b> · ':''}${p.jenis==='tier'?esc(SP.mekanisme(p))+' · ':''}${nf(p.rows)} SKU promo${i===PL.length-1?' · diperbarui '+esc(tgl(m.at)):''}</small>${p.ket?`<small class="p5-ket">${esc(p.ket)}</small>`:''}${SP.status(p,now)==='end'?'<small>Tidak ditampilkan karena sudah berakhir.</small>':''}${i===PL.length-1&&nBaz?`<small class="p5-ket">+ ${nBaz} promo khusus Bazaar & Factory Store: cek di menu <b>Cek Diskon</b> (mode Bazaar).</small>`:''}</div>${i===0?`<button type="button" class="bg-lnk" data-p5="sync">${busy?'Memeriksa…':'Perbarui'}</button>`:''}</div>`).join('')}</div>`
   :`<div class="p5-ban none"><div><b>${busy?'Mengambil database promo…':err?esc(err):'Database promo belum tersedia.'}</b><small>Database promo diupload oleh pembuat aplikasi. Setelah tersedia, upload inventory by bin untuk melihat produk promo di toko Anda.</small></div>${busy?'':'<button type="button" class="bg-lnk" data-p5="sync">Coba lagi</button>'}</div>`;
  const invTxt=inv?`<p class="hint" style="margin:8px 0 0">Inventory ${esc(tgl(inv.date))}${inv.loc?' · '+esc(inv.loc):''} · ${nf(inv.items.length)} SKU · <button type="button" class="bg-lnk" data-p5="up">ganti file</button></p>`:'';
  if(!inv){b.innerHTML=banner+`<p class="dp-empty">Ketuk <b>⇪ Upload</b> lalu pilih file <b>export inventory by bin</b> (file yang sama dengan Kepatuhan Display). Produk di toko Anda yang ada di daftar promo langsung muncul, lengkap dengan diskon, harga promo, stok, dan lokasi bin.</p>`;return}
  const R=cocok();
  if(!R){b.innerHTML=banner+invTxt;return}
  const {L,arts}=R,F=saring(arts);
  const pcs=L.reduce((a,o)=>a+o.s+o.w+o.o+o.r,0),gud=arts.filter(x=>x.s<=0&&x.w>0);
  const D={};L.forEach(o=>{if(o.tier)return;const k=Math.round(o.d*100);D[k]=(D[k]||0)+1});
  const PA=R.PL.filter(p=>SP.status(p,now)!=='end'),PC={};arts.forEach(x=>{PC[x.pid]=(PC[x.pid]||0)+1});
  const cats=[...new Set(arts.map(x=>x.l3||'Lainnya'))].sort();
  if(!arts.length){b.innerHTML=banner+invTxt+'<p class="dp-empty">Tidak ada produk di inventory toko ini yang masuk daftar promo.</p>';return}
  b.innerHTML=banner+invTxt+`
   <div class="bg-sum p5-sum"><div><small>Artikel promo di toko</small><b>${nf(arts.length)}</b></div><div><small>SKU · pcs</small><b>${nf(L.length)} · ${nf(pcs)}</b></div><div class="${gud.length?'over':'ok'}"><small>Belum dipajang</small><b>${nf(gud.length)} artikel</b></div></div>
   ${PA.length>1?`<div class="p5-chips p5-pchips"><button type="button" data-p5p="" class="${view.pid===''?'on':''}">Semua promo</button>${PA.map(p=>`<button type="button" data-p5p="${esc(p.id)}" class="${view.pid===p.id?'on':''}">${esc(p.judul)} <small>${nf(PC[p.id]||0)}</small></button>`).join('')}</div>`:''}
   ${Object.keys(D).length&&!(view.pid&&(PA.find(p=>p.id===view.pid)||{}).jenis==='tier')?`<div class="p5-chips"><button type="button" data-p5d="" class="${view.d===''?'on':''}">Semua</button>${Object.keys(D).map(Number).sort((a,b)=>b-a).map(k=>`<button type="button" data-p5d="${k}" class="${String(view.d)===String(k)?'on':''}">Disc ${k}% <small>${nf(D[k])}</small></button>`).join('')}</div>`:''}
   <div class="kd-tools" style="margin-top:8px"><input class="in" id="p5Q" type="search" placeholder="Cari nama, warna, generic, bin…" value="${esc(view.q)}"><select class="in" id="p5Cat"><option value="">Semua kategori</option>${cats.map(c=>`<option value="${esc(c)}"${view.cat===c?' selected':''}>${esc(cap(c))}</option>`).join('')}</select></div>
   <label class="kd-chk"><input type="checkbox" id="p5G"${view.gudang?' checked':''}> Hanya yang belum dipajang (stok di gudang saja)</label>
   <p class="hint" style="margin:6px 0">${nf(F.length)} artikel ditampilkan</p>
   <div class="p5-list">${F.map(x=>`<div class="p5-a${x.s<=0&&x.w>0?' g':''}${x.tier?' t':''}"><span class="p5-d">${esc(dLbl(x))}</span><div>${PA.length>1||x.soon?`<em class="p5-pg">${PA.length>1?esc(x.pj):''}${x.soon?(PA.length>1?' · ':'')+'mulai '+esc(tgl((R.PL.find(p=>p.id===x.pid)||{}).mulai)):''}</em>`:''}<b>${esc(x.n)}</b><small>${esc(x.c)} · ${esc(x.g)} · ${esc(cap(x.l3))}${x.l4?' / '+esc(cap(x.l4)):''}</small>
     <div class="p5-pr">${x.normal?`<s>${rp(x.normal)}</s>`:''}<b>${esc(nLbl(x))}</b></div>
     <div class="p5-sz">${x.sz.sort((a,b)=>a.k.localeCompare(b.k)).map(o=>`<span title="${esc(o.k)}">${esc(o.z||'-')} <b>${nf(o.s+o.w+o.o+o.r)}</b></span>`).join('')}</div>
     <small>Toko ${nf(x.s)} · gudang ${nf(x.w)}${x.o?' · zona lain '+nf(x.o):''}${x.r?' · rusak '+nf(x.r):''}${x.s<=0&&x.w>0?' · <b class="p5-w">belum dipajang</b>':''}</small>${x.bw?`<small class="kd-bin">📍 Gudang: ${esc(x.bw)}</small>`:''}${x.bs?`<small class="p5-bs">Sales area: ${esc(x.bs)}</small>`:''}${x.bo?`<small class="p5-bs">Lainnya: ${esc(x.bo)}</small>`:''}</div></div>`).join('')}</div>
   <div class="ks-act"><button class="btn" type="button" data-p5="xlsx">⬇ Unduh Excel</button><button class="btn ghost" type="button" data-p5="pdf">🖨 Cetak / Simpan PDF</button><button class="btn ghost" type="button" data-p5="csv">CSV</button></div>
   <p class="hint">Semua stok terdeteksi: sales area, gudang, zona lain (mis. POS/booking), dan barang rusak. Unduhan mengikuti filter yang dipilih. Harga normal dari daftar promo (atau harga promo ÷ (1 − diskon)). Promo bertingkat: beli 1 memakai diskon tingkat pertama; beli 2 artikel bertingkat, kedua barang mendapat diskon tingkat kedua (harga per pcs).</p>`;
 }
 /* ---------- unduhan ---------- */
 function baris(){
  const R=cocok();if(!R)return [];const F=saring(R.arts),keys=new Set(F.map(x=>x.k));
  return R.L.filter(o=>keys.has(o.g+'|'+o.c)).sort((a,b)=>b.d-a.d||(a.l3||'').localeCompare(b.l3||'')||a.n.localeCompare(b.n)||a.k.localeCompare(b.k));
 }
 const fname=ext=>{const m=promo&&promo.meta;return ((m&&SP.list(m).length===1?m.judul:'Produk Promo')+' '+(ST.reg?ST.reg.site:'')+' '+(inv?tgl(inv.date):'')).replace(/[\\/:*?"<>|]+/g,' ').replace(/\s+/g,' ').trim()+'.'+ext};
 function unduh(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);ofaToast('Diunduh: '+name)}
 function head(){return ['No','Kode SKU','Nama Produk','Generic','Warna','Ukuran','Kategori','Sub kategori','Disc','Harga normal','Harga promo','Stok sales area','Stok gudang','Stok zona lain','Stok rusak','Total stok','Lokasi bin gudang','Lokasi bin sales area','Lokasi zona lain','Status','Remark','Promo','Mekanisme promo','Periode promo']}
 function row(o,i){return [i+1,o.k,o.n,o.g,o.c,o.z,cap(o.l3),cap(o.l4),Math.round(o.d*100)/100,o.normal||'',o.net||'',o.s,o.w,o.o,o.r,o.s+o.w+o.o+o.r,o.bw,o.bs,o.bo,o.s>0?'Sudah di sales area':o.w>0?'Belum dipajang (di gudang)':o.o>0?'Di zona lain':'Hanya stok rusak',(o.viaArt?'Ukuran ikut artikel promo · ':'')+(o.rem||''),o.pj||'',o.tier?tierP(o.tier,o.normal):'Diskon '+Math.round(o.d*100)+'%',(()=>{const p=SP.list(promo&&promo.meta).find(z=>z.id===o.pid);return p?SP.periode(p):''})()]}
 function xlsx(){
  const L=baris(),m=promo&&promo.meta;if(!L.length)return ofaToast('Tidak ada data untuk diunduh');
  const R1=[head()].concat(L.map(row));
  const arts=new Set(L.map(o=>o.g+'|'+o.c)),gud=new Set(L.filter(o=>o.s<=0&&o.w>0).map(o=>o.g+'|'+o.c));
  const D={};L.forEach(o=>{const k=Math.round(o.d*100)+'%';D[k]=(D[k]||0)+1});
  const R2=[[m?m.judul:'Produk Promo'],[(inv&&inv.loc||'')+' · inventory '+(inv?tgl(inv.date):'')],[],...SP.list(m).filter(p=>SP.status(p)!=='end').map(p=>[p.judul,(SP.periode(p)?'Berlaku '+SP.periode(p):'')+(p.jenis==='tier'?' · '+SP.mekanisme(p):'')+(p.ket?' · '+p.ket:'')]),['Artikel promo di toko',arts.size],['SKU',L.length],['Total pcs',L.reduce((a,o)=>a+o.s+o.w+o.o+o.r,0)],['Artikel belum dipajang',gud.size],[],['Diskon','Jumlah SKU']].concat(Object.keys(D).sort((a,b)=>parseInt(b)-parseInt(a)).map(k=>[k,D[k]])).concat([[],['Dibuat dengan '+APP+' · Lukian Prayoga']]);
  const pct=[];for(let i=2;i<=R1.length;i++)pct.push([i,9]);
  const blob=xlsxSimple([{name:'Produk Promo',rows:R1,widths:[5,14,40,12,10,9,14,16,8,13,13,10,10,10,9,9,34,34,26,24,22,26,30,20],head:1,pct},{name:'Ringkasan',rows:R2,widths:[26,40],title:1}],m?m.judul:'Produk Promo');
  unduh(blob,fname('xlsx'));H.log('promoxl',m?m.judul:'','excel · '+L.length+' SKU');
 }
 function csv(){
  const L=baris();if(!L.length)return ofaToast('Tidak ada data untuk diunduh');
  const rows=[head()].concat(L.map((o,i)=>{const r=row(o,i);r[8]=Math.round(o.d*100)+'%';return r}));
  const txt=rows.map(r=>r.map(v=>{v=String(v==null?'':v);return /[",;\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}).join(',')).join('\n');
  unduh(new Blob(['﻿'+txt],{type:'text/csv'}),fname('csv'));H.log('promoxl',promo&&promo.meta?promo.meta.judul:'','csv · '+L.length+' SKU');
 }
 function pdf(){
  const R=cocok();if(!R)return;const F=saring(R.arts),m=promo&&promo.meta,E=esc;if(!F.length)return ofaToast('Tidak ada data untuk dicetak');
  const rows=F.map((x,i)=>`<tr${x.s<=0&&x.w>0?' class="g"':''}><td>${i+1}</td><td class="l"><b>${E(x.n)}</b><br><span>${E(x.c)} · ${E(x.g)}</span></td><td>${E(cap(x.l3))}</td><td class="d">${E(dLbl(x))}</td><td class="r">${x.normal?'<s>'+rp(x.normal)+'</s><br>':''}<b>${E(nLbl(x))}</b></td><td class="l">${x.sz.map(o=>E(o.z||'-')+' ('+nf(o.s+o.w+o.o+o.r)+')').join(', ')}</td><td>${nf(x.s)}</td><td>${nf(x.w)}</td><td>${nf(x.o+x.r)}</td><td class="l sm">${E(x.bw||'-')}${x.bo?'<br>'+E(x.bo):''}</td></tr>`).join('');
  const html=`<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>${E(fname('pdf').replace(/\.pdf$/,''))}</title><style>
@page{size:A4 landscape;margin:10mm}@page{@bottom-right{content:"${APP} by Lukian Prayoga";font:6.5pt Arial,Helvetica,sans-serif;color:#888;vertical-align:top;padding-top:1.5mm}}*{box-sizing:border-box}body{margin:0;font:8.5pt Arial,Helvetica,sans-serif;color:#000;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1{font-size:13pt;margin:0}p{margin:2px 0 8px;font-size:8.5pt;color:#333}table{width:100%;border-collapse:collapse}th,td{border:1px solid #777;padding:3px 5px;text-align:center;vertical-align:middle}
th{background:#e8eefc;font-size:8pt}td.l{text-align:left}td.r{text-align:right;white-space:nowrap}td.d{font-weight:700;color:#c2410c;white-space:nowrap}td.sm{font-size:7.5pt}td span{color:#555;font-size:7.5pt}s{color:#777}tr.g td{background:#fff4e8}
thead{display:table-header-group}tr{page-break-inside:avoid}.foot{margin-top:8px;font-size:7pt;color:#888}
</style></head><body><h1>${E(m?m.judul:'Produk Promo')}</h1><p>${E(ST.reg?ST.reg.site+' · '+ST.reg.toko:'')} · inventory ${E(inv?tgl(inv.date):'')}${m&&m.mulai?' · periode '+E(tgl(m.mulai))+(m.selesai?' – '+E(tgl(m.selesai)):''):''} · ${nf(F.length)} artikel${view.d?' · disc '+view.d+'%':''}${view.cat?' · '+E(cap(view.cat)):''}${view.gudang?' · belum dipajang':''}</p>
<table><thead><tr><th style="width:3%">No</th><th style="width:25%">Produk</th><th style="width:9%">Kategori</th><th style="width:6%">Disc</th><th style="width:12%">Harga</th><th style="width:17%">Ukuran (stok)</th><th style="width:5%">Toko</th><th style="width:5%">Gudang</th><th style="width:5%">Lain/ rusak</th><th style="width:15%">Lokasi bin gudang / lainnya</th></tr></thead><tbody>${rows}</tbody></table>
<div class="foot">Baris oranye = stok hanya di gudang (belum dipajang) · ${APP} by Lukian Prayoga</div>
<script>window.onload=()=>setTimeout(()=>{window.focus();window.print()},250)<\/script></body></html>`;
  const fr=document.createElement('iframe');fr.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';fr.setAttribute('aria-hidden','true');document.body.appendChild(fr);fr.srcdoc=html;setTimeout(()=>fr.remove(),120000);
  ofaToast('Pilih "Simpan sebagai PDF" di jendela cetak');H.log('promoxl',m?m.judul:'','pdf · '+F.length+' artikel');
  return html;
 }
 window.p5Pdf=pdf;
 /* ---------- upload ---------- */
 async function pick(file,silent){
  const st=$id('p5Status');st.className='iv-status';st.textContent='Membaca '+file.name+'…';
  try{inv=await parseInv(file);try{BIG.setItem(IK,JSON.stringify(inv))}catch(e){}
   const R=cocok();st.textContent='✓ Inventory '+tgl(inv.date)+' terbaca · '+nf(inv.items.length)+' SKU'+(R?' · '+nf(R.arts.length)+' artikel promo ada di toko':'');
   view={d:'',cat:'',gudang:false,q:'',pid:''};render();if(window.naRender)naRender();
   if(!silent){if(window.kdPick)window.kdPick(file);H.log('promo',promo&&promo.meta?promo.meta.judul:'',R?R.arts.length+' artikel promo':'')}
  }catch(e){st.className='iv-status err';st.textContent='Gagal membaca file: '+(e.message||e)}
 }
 window.p5Pick=pick;
 $id('p5Up').onclick=()=>$id('p5File').click();
 $id('p5File').onchange=e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(f)pick(f)};
 box.addEventListener('click',e=>{
  const d=e.target.closest('[data-p5d]');if(d){view.d=d.dataset.p5d;return render()}
  const pp=e.target.closest('[data-p5p]');if(pp){view.pid=pp.dataset.p5p;if(view.pid&&(SP.list(promo&&promo.meta).find(p=>p.id===view.pid)||{}).jenis==='tier')view.d='';return render()}
  const a=e.target.closest('[data-p5]');if(!a)return;const k=a.dataset.p5;
  if(k==='sync')return sync(true);
  if(k==='up')return $id('p5File').click();
  if(k==='xlsx')return xlsx();
  if(k==='csv')return csv();
  if(k==='pdf')return pdf();
 });
 box.addEventListener('change',e=>{if(e.target.id==='p5Cat'){view.cat=e.target.value;render()}if(e.target.id==='p5G'){view.gudang=e.target.checked;render()}});
 box.addEventListener('input',e=>{if(e.target.id!=='p5Q')return;view.q=e.target.value;const p=e.target.selectionStart;render();const i=$id('p5Q');if(i){i.focus();try{i.setSelectionRange(p,p)}catch(x){}}});
 document.addEventListener('click',e=>{const t=e.target.closest('.app-tabs [data-tab="p5"]');if(t)sync(false)});
 render();setTimeout(()=>sync(false),1200);
};
