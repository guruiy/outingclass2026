(() => {
  'use strict';
  const rooms = window.OUTING_ROOMS || [];
  const hotelRooms = window.OUTING_HOTEL_ROOMS || {};
  const hotelMeta = window.OUTING_HOTEL_META || {};
  const buses = window.OUTING_BUSES || [];
  const meta = window.OUTING_META || {};
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const normalize = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
  const escapeHTML = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const classSort = (a,b) => Number(a.split('.')[1])-Number(b.split('.')[1]);
  const getHotelRoom = room => String(room?.hotelRoom ?? hotelRooms[room?.id] ?? '').trim();
  const allStudents = [];
  const roomIndex = new Map();
  const busIndex = new Map();
  rooms.forEach(room => room.people.forEach(person => {
    const item = {...person, roomId:room.id, roomLabel:room.label, roomNumber:room.number, hotelRoom:getHotelRoom(room)};
    allStudents.push(item); roomIndex.set(normalize(item.name), item);
  }));
  buses.forEach(bus => bus.seats.forEach(seat => {
    if (seat.type !== 'student') return;
    const key = normalize(seat.name); const item = busIndex.get(key) || [];
    item.push({bus:bus.number,seat:seat.number,person:seat}); busIndex.set(key,item);
  }));

  let activeTab = 'beranda';
  let currentBus = 1;
  let currentQuery = '';
  let selectedStudent = '';
  let roomGender = 'all', roomClass = 'all', roomCount = 'all';

  function tabInfo(tab) {
    const map = {
      beranda:['Selamat datang','Temukan seluruh informasi peserta Outing Class 2026.'],
      kamar:['Daftar Penghuni Kamar','Cari kelompok kamar berdasarkan jenis kelamin, kelas, atau jumlah penghuni.'],
      bus:['Denah Tempat Duduk Bus','Pilih armada dan temukan posisi kursi setiap peserta.'],
      statistik:['Statistik Peserta','Ringkasan jumlah peserta berdasarkan kelas dan jenis kelamin.']
    };
    return map[tab] || map.beranda;
  }
  function openTab(tab) {
    activeTab = tab;
    $$('.nav-link,[data-tab]').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    ['beranda','kamar','bus','statistik'].forEach(t => {
      const panel = $('#panel-'+t);
      if (panel) { panel.hidden = t !== tab; panel.classList.toggle('active', t === tab); }
    });
    const info = tabInfo(tab); $('#sectionTitle').textContent=info[0]; $('#sectionDescription').textContent=info[1];
    $('#mobileNav').classList.remove('open');
    if (tab==='bus') renderBus();
    if (tab==='kamar') renderRooms();
    window.scrollTo({top:$('#contentShell').offsetTop-80,behavior:'smooth'});
  }

  function renderStats() {
    $('#statStudents').textContent=meta.students; $('#statGirls').textContent=meta.female; $('#statBoys').textContent=meta.male;
    $('#statRooms').textContent=meta.rooms; $('#statBuses').textContent=buses.length;
    $('#homeGirlsCount').textContent=meta.female; $('#homeBoysCount').textContent=meta.male;
    $('#homeGirlsBar').style.width=(meta.female/meta.students*100)+'%'; $('#homeBoysBar').style.width=(meta.male/meta.students*100)+'%';
    $('#homeClassList').innerHTML=Object.entries(meta.classes).sort((a,b)=>classSort(a[0],b[0])).map(([c,v])=>`<div class="mini-class"><b>${c}</b><small>${v.total} siswa</small></div>`).join('');
    $('#statsOverview').innerHTML=[[meta.students,'Total siswa'],[meta.female,'Putri'],[meta.male,'Putra'],[meta.rooms,'Kelompok kamar']].map(([n,l])=>`<div class="stats-overview-card"><small>${l}</small><strong>${n}</strong></div>`).join('');
    $('#classStatsList').innerHTML=Object.entries(meta.classes).sort((a,b)=>classSort(a[0],b[0])).map(([c,v])=>`<div class="class-stat-row"><strong>${c}</strong><div class="class-stat-bar"><span class="class-stat-f" style="width:${v.female/v.total*100}%"></span><span class="class-stat-m" style="width:${v.male/v.total*100}%"></span></div><span class="class-stat-total">${v.total}</span></div>`).join('')+`<div class="class-stat-legend"><span>● Putri</span><span>● Putra</span><span>Angka kanan = total</span></div>`;
  }

  function renderRooms() {
    const assignedHotelCount = rooms.filter(r => getHotelRoom(r)).length;
    const banner = $('#hotelRoomBanner');
    if (banner) {
      banner.classList.toggle('is-ready', assignedHotelCount > 0);
      if (assignedHotelCount > 0) {
        const hotelLabel = hotelMeta.hotelName ? ` · <strong>${escapeHTML(hotelMeta.hotelName)}</strong>` : '';
        banner.innerHTML = `<span><strong>Nomor Kamar Hotel</strong>${hotelLabel}: ${assignedHotelCount} dari ${rooms.length} kelompok kamar sudah terisi.</span><span class="hotel-room-pill">Data terbarui</span>`;
      } else {
        banner.innerHTML = `<span><strong>Nomor Kamar Hotel:</strong> Kolom nomor kamar telah disiapkan dan akan terisi setelah daftar resmi dari pihak biro diunggah.</span><span class="hotel-room-pill">Menunggu data biro</span>`;
      }
    }
    let list=rooms.filter(r => (roomGender==='all'||r.gender===roomGender) && (roomCount==='all'||r.count===Number(roomCount)) && (roomClass==='all'||r.people.some(p=>p.class===roomClass)));
    const q=normalize(currentQuery);
    if(q) list=list.filter(r=>normalize(r.label).includes(q)||normalize(getHotelRoom(r)).includes(q)||r.people.some(p=>normalize(p.name).includes(q)||normalize(p.class).includes(q)));
    $('#roomResultCount').textContent=`${list.length} kelompok kamar ditemukan`;
    $('#roomsGrid').innerHTML=list.map(r=>{
      const highlighted = selectedStudent && r.people.some(p=>normalize(p.name)===selectedStudent);
      const hotelRoom = getHotelRoom(r);
      return `<article class="room-card ${highlighted?'is-highlight':''}" id="room-${r.id}">
        <div class="room-card-header"><div class="room-title"><span class="room-symbol ${r.gender}">${r.gender==='P'?'♀':'♂'}</span><div><b>${escapeHTML(r.label.toUpperCase())}</b><small>${r.gender==='P'?'Kamar putri':'Kamar putra'}</small></div></div><span class="count-pill ${r.count>4?'extra':r.count<4?'partial':''}">${r.count} penghuni</span></div>
        <div class="room-hotel-row ${hotelRoom?'is-assigned':'is-pending'}"><span class="hotel-label">No. Kamar Hotel</span><strong class="hotel-value">${hotelRoom?escapeHTML(hotelRoom):'Belum ditentukan'}</strong></div>
        <ol class="room-students">${r.people.map((p,i)=>`<li class="${selectedStudent===normalize(p.name)?'is-hit':''}"><span class="person-no">${i+1}</span><span class="person-name">${escapeHTML(p.name)}</span><span class="class-tag">${escapeHTML(p.class)}</span></li>`).join('')}</ol>
      </article>`;
    }).join('');
    $('#roomsEmpty').hidden=list.length!==0;
  }

  function seatHTML(seat) {
    if (!seat) return '';
    const isStaff=seat.type==='staff';
    const isAisle=String(seat.number).startsWith('T');
    let label=seat.name;
    if(isStaff){
      label=label.replace('PEMBINA PUTRI - ','').replace('PEMBINA PUTRA - ','').replace('NON WALI KELAS','NON WALI');
    }
    const key=normalize(seat.name);
    const queryKey=normalize(currentQuery);
    const highlight=(selectedStudent && key===selectedStudent) || (queryKey.length>=3 && seat.type==='student' && key.includes(queryKey));
    const dim=selectedStudent && !highlight && seat.type==='student';
    return `<div class="seat gender-${seat.gender} ${isStaff?'staff-seat':''} ${isAisle?'aisle-seat':''} ${highlight?'is-highlight':''} ${dim?'is-dim':''}" data-seat="${seat.number}" data-name="${escapeHTML(seat.name)}" title="Kursi ${seat.number} · ${escapeHTML(seat.name)} · ${escapeHTML(seat.class)}">
      <span class="seat-number">${seat.number}</span><span class="seat-name">${escapeHTML(label)}</span><span class="seat-class">${escapeHTML(seat.class)}</span></div>`;
  }
  function renderBus() {
    const bus=buses.find(b=>b.number===currentBus); if(!bus)return;
    $('#busSelect').innerHTML=buses.map(b=>`<button class="bus-choice ${b.number===currentBus?'active':''}" data-bus="${b.number}" type="button">BUS ${b.number}</button>`).join('');
    const girls=bus.seats.filter(s=>s.type==='student'&&s.gender==='P').length;
    const boys=bus.seats.filter(s=>s.type==='student'&&s.gender==='L').length;
    const staffF=bus.seats.filter(s=>s.type==='staff'&&s.gender==='P').length;
    const staffM=bus.seats.filter(s=>s.type==='staff'&&s.gender==='L').length;
    $('#busDetailTop').innerHTML=`<div class="bus-detail-title"><b>BUS ${bus.number} · ${bus.seats.length} KURSI</b><small>${escapeHTML(bus.classes)}${bus.lead?` · ${escapeHTML(bus.lead)}`:''}</small></div><div class="bus-totals"><span>Putri: <b>${girls}</b></span><span>Putra: <b>${boys}</b></span><span>Pembina: <b>${staffF+staffM}</b> (${staffM} L, ${staffF} P)</span></div>`;
    $('#busSummary').innerHTML=`<strong>ISI BUS ${bus.number}</strong><br>${escapeHTML(bus.classes)}<br><span style="color:#b45d87">Putri ${girls+staffF}</span> · <span style="color:#4c70ad">Putra ${boys+staffM}</span>`;
    const map=new Map(bus.seats.map(s=>[s.number,s]));
    let rows='';
    for(let i=0;i<8;i++){
      const n=1+i*4;
      rows+=`<div class="bus-row"><div class="seat-side">${seatHTML(map.get(n))}${seatHTML(map.get(n+1))}</div><div class="bus-aisle"></div><div class="seat-side">${seatHTML(map.get(n+2))}${seatHTML(map.get(n+3))}</div></div>`;
    }
    rows+=`<div class="bus-row"><div class="seat-side">${seatHTML(map.get(33))}${seatHTML(map.get(34))}</div><div class="bus-aisle">${seatHTML(map.get('T1'))}</div><div class="seat-side">${seatHTML(map.get(35))}${seatHTML(map.get(36))}</div></div>`;
    rows+=`<div class="bus-row"><div class="seat-side">${seatHTML(map.get(37))}${seatHTML(map.get(38))}</div><div class="bus-aisle">${seatHTML(map.get('T2'))}</div><div class="seat-side">${seatHTML(map.get(39))}${seatHTML(map.get(40))}</div></div>`;
    $('#regularSeatGrid').innerHTML=rows;
    $('#rearStepGrid').innerHTML=`<div class="rear-door"><span class="door-marker"></span><b>PINTU BELAKANG</b></div><div class="bus-aisle">${seatHTML(map.get('T3'))}</div><div class="rear-pair">${seatHTML(map.get(41))}${seatHTML(map.get(42))}</div><div class="rear-pair rear-pair-43">${seatHTML(map.get(43))}${seatHTML(map.get(44))}</div><div class="bus-aisle"></div><div></div>`;
    $('#benchGrid').innerHTML=Array.from({length:6},(_,i)=>seatHTML(map.get(45+i))).join('');
    $('#busFooterInfo').innerHTML=`<span>Jumlah siswa <strong>${bus.students}</strong> · Pembina <strong>${staffF+staffM}</strong> · Total penumpang <strong>${bus.seats.length}</strong></span><span>T1–T3: kursi lorong tengah · Kursi 45–50: bangku paling belakang (6 kursi khusus siswa putra).</span>`;
    if(selectedStudent){
      const seat=bus.seats.find(s=>s.type==='student'&&normalize(s.name)===selectedStudent);
      if(seat){const el=$(`[data-seat="${seat.number}"]`); if(el) setTimeout(()=>el.scrollIntoView({behavior:'smooth',block:'center',inline:'center'}),90);}
    }
  }

  function buildSearchResults(query) {
    const q=normalize(query); const panel=$('#searchResultsSection');
    if(!q){panel.hidden=true;return;}
    const matches=allStudents.map(p=>{
      const room=p; const key=normalize(p.name); const bs=busIndex.get(key)||[]; const b=bs[0];
      const hotelText=p.hotelRoom?`kamar hotel ${p.hotelRoom}`:'';
      const hay=[p.name,p.class,p.roomLabel,hotelText,p.gender==='P'?'putri':'putra',`bus ${b?.bus||''}`,`kursi ${b?.seat||''}`].map(normalize).join('|');
      let score=0;if(normalize(p.name)===q)score=100;else if(normalize(p.name).startsWith(q))score=80;else if(normalize(p.name).includes(q))score=60;else if(normalize(p.class).includes(q)||normalize(p.roomLabel).includes(q)||(p.hotelRoom&&normalize(p.hotelRoom).includes(q))||normalize(`bus ${b?.bus||''}`).includes(q)||normalize(`kursi ${b?.seat||''}`).includes(q))score=35;
      return {p,b,score,hay};
    }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.p.name.localeCompare(b.p.name,'id'));
    $('#searchResultCount').textContent=matches.length?`${matches.length} siswa cocok dengan pencarian “${query}”.`:`Tidak ditemukan hasil untuk “${query}”.`;
    if(!matches.length){$('#searchResults').innerHTML='<div class="empty-results">Nama atau informasi tidak ditemukan. Periksa kembali ejaan atau coba kata kunci lain.</div>';panel.hidden=false;return;}
    $('#searchResults').innerHTML=matches.slice(0,30).map(x=>{
      const g=x.p.gender==='P'?'Putri':'Putra';
      const hotelInfo=x.p.hotelRoom?` · No. Kamar ${escapeHTML(x.p.hotelRoom)}`:'';
      return `<article class="result-card"><span class="result-avatar">${escapeHTML(x.p.name.trim().split(/\s+/).slice(0,2).map(w=>w[0]).join(''))}</span><div class="result-main"><b>${escapeHTML(x.p.name)}</b><small>${escapeHTML(x.p.class)} · ${g} · ${escapeHTML(x.p.roomLabel)}${hotelInfo} · Bus ${x.b?.bus||'-'} kursi ${x.b?.seat||'-'}</small></div><div class="result-actions"><button class="tiny-action" data-result-room="${escapeHTML(x.p.name)}">Lihat kamar</button><button class="tiny-action" data-result-bus="${escapeHTML(x.p.name)}">Lihat bus</button></div></article>`;
    }).join('')+(matches.length>30?`<div class="empty-results">Menampilkan 30 dari ${matches.length} hasil. Tambahkan kata kunci untuk mempersempit pencarian.</div>`:'');
    panel.hidden=false;
  }

  function searchChange(value) {
    currentQuery=value; $('#clearSearch').hidden=!value; buildSearchResults(value);
    if(activeTab==='kamar')renderRooms();
    if(activeTab==='bus')renderBus();
  }
  function goToStudent(name, target) {
    const key=normalize(name); const p=roomIndex.get(key); const busHit=(busIndex.get(key)||[])[0]; selectedStudent=key;
    if(target==='room'&&p){roomGender=p.gender;roomClass='all';roomCount='all';$('#roomGenderFilter').value=roomGender;$('#roomClassFilter').value='all';$('#roomCountFilter').value='all';openTab('kamar');setTimeout(()=>{const el=$('#room-'+p.roomId);el?.scrollIntoView({behavior:'smooth',block:'center'});},160);}
    else if(busHit){currentBus=busHit.bus;openTab('bus');}
    buildSearchResults(currentQuery);
  }

  // Event wiring
  $$('.nav-link,.mobile-nav button').forEach(b=>b.addEventListener('click',()=>openTab(b.dataset.tab)));
  $$('[data-open-tab]').forEach(b=>b.addEventListener('click',()=>openTab(b.dataset.openTab)));
  $('#mobileMenu').addEventListener('click',()=>$('#mobileNav').classList.toggle('open'));
  $('#globalSearch').addEventListener('input',e=>searchChange(e.target.value));
  $('#clearSearch').addEventListener('click',()=>{ $('#globalSearch').value='';searchChange('');$('#globalSearch').focus(); });
  $('#closeResults').addEventListener('click',()=>{ $('#searchResultsSection').hidden=true; });
  $('#searchResults').addEventListener('click',e=>{
    const roomBtn=e.target.closest('[data-result-room]'); const busBtn=e.target.closest('[data-result-bus]');
    if(roomBtn)goToStudent(roomBtn.dataset.resultRoom,'room'); if(busBtn)goToStudent(busBtn.dataset.resultBus,'bus');
  });
  ['roomGenderFilter','roomClassFilter','roomCountFilter'].forEach(id=>$('#'+id).addEventListener('change',()=>{
    roomGender=$('#roomGenderFilter').value;roomClass=$('#roomClassFilter').value;roomCount=$('#roomCountFilter').value;renderRooms();
  }));
  $('#resetRoomFilters').addEventListener('click',()=>{roomGender=roomClass=roomCount='all';$('#roomGenderFilter').value='all';$('#roomClassFilter').value='all';$('#roomCountFilter').value='all';currentQuery='';$('#globalSearch').value='';searchChange('');renderRooms();});
  $('#busSelect').addEventListener('click',e=>{const b=e.target.closest('[data-bus]');if(b){currentBus=Number(b.dataset.bus);renderBus();}});
  $('#printRooms').addEventListener('click',()=>window.print());
  $('#printBus').addEventListener('click',()=>window.print());
  $('#themeToggle').addEventListener('click',()=>{
    const next=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=next;localStorage.setItem('outing-theme',next);$('#themeIcon').textContent=next==='dark'?'☀':'☾';
  });
  const savedTheme=localStorage.getItem('outing-theme');if(savedTheme){document.documentElement.dataset.theme=savedTheme;$('#themeIcon').textContent=savedTheme==='dark'?'☀':'☾';}
  $('#fullscreenToggle').addEventListener('click',async()=>{
    try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();else await document.exitFullscreen();}catch(e){alert('Mode layar penuh tidak didukung pada browser ini.');}
  });
  document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('#globalSearch').focus();}if(e.key==='Escape'&&document.fullscreenElement)document.exitFullscreen();});
  $('#backTop').addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));
  window.addEventListener('scroll',()=>$('#backTop').classList.toggle('show',window.scrollY>500));

  // Initial render + consistency warning in console for future data edits.
  renderStats();renderRooms();renderBus();
  const seatStudentCount=buses.reduce((n,b)=>n+b.seats.filter(s=>s.type==='student').length,0);
  console.info(`Outing Class 2026: ${rooms.length} kamar, ${allStudents.length} siswa, ${seatStudentCount} siswa pada denah bus.`);
  if(allStudents.length!==248||seatStudentCount!==248)console.warn('Periksa ulang konsistensi jumlah peserta dan denah bus.');
})();
