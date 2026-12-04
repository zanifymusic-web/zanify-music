const $ = (id) => document.getElementById(id);
const audio = $('audio');
const state = { tracks: [], liked: new Set(), currentIndex: -1, playing: false, shuffle: false, repeat: false, view: 'home', libraryFilter: 'all', history: [] };
const palette = ['#235d38','#254b65','#63406b','#6b5430','#345c5b'];
let toastTimer;
function toast(message){const el=$('toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2300)}
function fmt(seconds){if(!Number.isFinite(seconds))return '0:00';const m=Math.floor(seconds/60),s=Math.floor(seconds%60);return `${m}:${String(s).padStart(2,'0')}`}
function coverFor(track){return track.artwork || ''}
function current(){return state.tracks[state.currentIndex] || null}
function escapeHtml(value=''){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function showView(view){state.view=view;document.querySelectorAll('.content').forEach(el=>el.classList.add('hidden'));const target=$(view+'View');if(target)target.classList.remove('hidden');document.querySelectorAll('.nav-link').forEach(b=>b.classList.toggle('active',b.dataset.view===view));$('sidebar').classList.remove('open');if(view==='library')renderLibrary();if(view==='liked')renderLiked();if(view==='home')renderRecent()}
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.view)));
$('menuToggle').addEventListener('click',()=>$('sidebar').classList.toggle('open'));
$('backButton').addEventListener('click',()=>showView('home'));$('forwardButton').addEventListener('click',()=>showView('library'));
function addTrack(track){const exists=state.tracks.some(t=>t.id===track.id);if(exists)return;state.tracks.push(track);renderLibrary();renderRecent()}
function addLocalFiles(files){const list=[...files].filter(f=>f.type.startsWith('audio/')||/\.(mp3|wav|ogg|m4a|aac|flac)$/i.test(f.name));if(!list.length){toast('Pilih file audio yang didukung.');return}list.forEach(file=>addTrack({id:'local-'+crypto.randomUUID(),title:file.name.replace(/\.[^.]+$/,''),artist:'File lokal',album:'Musik Saya',url:URL.createObjectURL(file),artwork:'',source:'upload',fileName:file.name}));toast(`${list.length} lagu berhasil ditambahkan.`);showView('library')}
function openPicker(){$('fileInput').click()}
$('fileInput').addEventListener('change',e=>{addLocalFiles(e.target.files);e.target.value=''});
$('uploadShortcut').addEventListener('click',openPicker);$('quickUpload').addEventListener('click',openPicker);$('createPlaylist').addEventListener('click',()=>toast('Playlist khusus: gunakan Lagu Disukai untuk mengumpulkan lagu favorit.'));
function trackRow(track,index){const liked=state.liked.has(track.id),playing=current()?.id===track.id&&!audio.paused;const cover=coverFor(track);return `<div class="track-row ${playing?'playing':''}"><img class="track-cover" src="${cover||''}" onerror="this.style.background='${palette[index%palette.length]}';this.style.display='block';this.removeAttribute('src')" alt=""><div class="track-info"><strong>${escapeHtml(track.title)}</strong><span>${escapeHtml(track.artist||'Unknown artist')} · ${track.source==='upload'?'File saya':'Streaming Jamendo'}</span></div><button class="row-like ${liked?'liked':''}" data-like="${escapeHtml(track.id)}" aria-label="Sukai">${liked?'♥':'♡'}</button><button class="row-play" data-play="${escapeHtml(track.id)}" aria-label="Putar">${playing?'Ⅱ':'▶'}</button></div>`}
function bindTrackButtons(container){container.querySelectorAll('[data-play]').forEach(b=>b.addEventListener('click',()=>playById(b.dataset.play)));container.querySelectorAll('[data-like]').forEach(b=>b.addEventListener('click',()=>toggleLike(b.dataset.like)))}
function renderRecent(){const recent=state.history.slice(0,5).map(id=>state.tracks.find(t=>t.id===id)).filter(Boolean);$('recentList').innerHTML=recent.length?recent.map(track=>trackRow(track,state.tracks.indexOf(track))).join(''):'<div class="empty-state compact">Belum ada lagu diputar. Pilih musik untuk memulai.</div>';bindTrackButtons($('recentList'))}
function renderLibrary(){let tracks=state.tracks;if(state.libraryFilter==='uploads')tracks=tracks.filter(t=>t.source==='upload');if(state.libraryFilter==='api')tracks=tracks.filter(t=>t.source==='api');$('libraryList').innerHTML=tracks.length?tracks.map(t=>trackRow(t,state.tracks.indexOf(t))).join(''):'<div class="empty-state">Belum ada musik di kategori ini. Tambahkan file audio atau cari musik online.</div>';bindTrackButtons($('libraryList'))}
function renderLiked(){const tracks=state.tracks.filter(t=>state.liked.has(t.id));$('likedCount').textContent=`${tracks.length} lagu tersimpan`;$('likedList').innerHTML=tracks.length?tracks.map(t=>trackRow(t,state.tracks.indexOf(t))).join(''):'<div class="empty-state">Tekan ikon hati pada lagu untuk menyimpannya di sini.</div>';bindTrackButtons($('likedList'))}
function toggleLike(id){if(state.liked.has(id))state.liked.delete(id);else state.liked.add(id);updatePlayer();renderLibrary();renderRecent();renderLiked();if(state.view==='search')renderSearchResults(lastResults)}
function updatePlayer(){const t=current();$('playerTitle').textContent=t?.title||'Belum ada lagu';$('playerArtist').textContent=t?.artist||'Pilih lagu untuk diputar';$('playerCover').style.background=t?.artwork?'#111':`linear-gradient(135deg,${palette[Math.max(0,state.currentIndex)%palette.length]},#101710)`;$('playerCover').textContent=t?.artwork?'':'♫';if(t?.artwork){$('playerCover').style.backgroundImage=`url("${t.artwork}")`;$('playerCover').style.backgroundSize='cover'}else $('playerCover').style.backgroundImage='none';$('playerLike').textContent=t&&state.liked.has(t.id)?'♥':'♡';$('playerLike').classList.toggle('liked',!!t&&state.liked.has(t.id));$('playButton').textContent=audio.paused?'▶':'Ⅱ'}
function playById(id){const index=state.tracks.findIndex(t=>t.id===id);if(index<0)return;if(state.currentIndex===index){if(audio.paused)audio.play().catch(()=>toast('Audio tidak dapat diputar.'));else audio.pause();updatePlayer();return}state.currentIndex=index;const t=current();audio.src=t.url;audio.load();audio.play().then(()=>{state.history=[t.id,...state.history.filter(x=>x!==t.id)];updatePlayer();renderRecent();renderLibrary()}).catch(()=>{updatePlayer();toast('Tidak dapat memutar audio. Coba lagu lain.')});updatePlayer()}
function nextTrack(){if(!state.tracks.length)return;if(state.shuffle&&state.tracks.length>1){let n;do{n=Math.floor(Math.random()*state.tracks.length)}while(n===state.currentIndex);state.currentIndex=n}else state.currentIndex=(state.currentIndex+1)%state.tracks.length;const t=current();audio.src=t.url;audio.play().catch(()=>{});updatePlayer()}
function previousTrack(){if(audio.currentTime>3){audio.currentTime=0;return}if(!state.tracks.length)return;state.currentIndex=(state.currentIndex-1+state.tracks.length)%state.tracks.length;const t=current();audio.src=t.url;audio.play().catch(()=>{});updatePlayer()}
$('playButton').addEventListener('click',()=>{if(!current()){toast('Tambahkan atau cari lagu terlebih dahulu.');return}if(audio.paused)audio.play().catch(()=>toast('Audio tidak dapat diputar.'));else audio.pause()});
$('nextButton').addEventListener('click',nextTrack);$('prevButton').addEventListener('click',previousTrack);$('playerLike').addEventListener('click',()=>{if(current())toggleLike(current().id)});
$('shuffleButton').addEventListener('click',()=>{state.shuffle=!state.shuffle;$('shuffleButton').classList.toggle('active',state.shuffle);toast(state.shuffle?'Mode acak aktif':'Mode acak nonaktif')});
$('repeatButton').addEventListener('click',()=>{state.repeat=!state.repeat;audio.loop=state.repeat;$('repeatButton').classList.toggle('active',state.repeat);toast(state.repeat?'Ulangi lagu aktif':'Ulangi lagu nonaktif')});
$('volume').addEventListener('input',e=>audio.volume=Number(e.target.value));audio.volume=.8;
$('muteButton').addEventListener('click',()=>{audio.muted=!audio.muted;$('muteButton').style.color=audio.muted?'var(--green)':''});
audio.addEventListener('play',updatePlayer);audio.addEventListener('pause',updatePlayer);audio.addEventListener('ended',()=>{if(!state.repeat)nextTrack()});
audio.addEventListener('timeupdate',()=>{if(audio.duration){$('progress').value=audio.currentTime/audio.duration*1000;$('currentTime').textContent=fmt(audio.currentTime);$('duration').textContent=fmt(audio.duration)}});
$('progress').addEventListener('input',e=>{if(audio.duration)audio.currentTime=Number(e.target.value)/1000*audio.duration});
document.querySelectorAll('[data-library]').forEach(b=>b.addEventListener('click',()=>{state.libraryFilter=b.dataset.library;document.querySelectorAll('[data-library]').forEach(x=>x.classList.toggle('active',x===b));renderLibrary()}));
let lastResults=[];
const JAMENDO_TEST_CLIENT_ID = '709fa152';
function getJamendoClientId(){
  const input = $('jamendoClientId')?.value?.trim();
  const saved = localStorage.getItem('zanify_jamendo_client_id')?.trim();
  return input || saved || JAMENDO_TEST_CLIENT_ID;
}
function initJamendoSettings(){
  const saved=localStorage.getItem('zanify_jamendo_client_id');
  if($('jamendoClientId')) $('jamendoClientId').value=saved || JAMENDO_TEST_CLIENT_ID;
  $('saveClientId')?.addEventListener('click',()=>{
    const value=$('jamendoClientId').value.trim();
    if(!value){toast('Masukkan Client ID terlebih dahulu.');return}
    localStorage.setItem('zanify_jamendo_client_id',value);
    toast('Client ID tersimpan di perangkat ini.');
  });
}
function jamendoJsonp(url, timeoutMs=12000){
  return new Promise((resolve,reject)=>{
    const callbackName='zanifyJamendo_'+Date.now()+'_'+Math.random().toString(36).slice(2);
    const script=document.createElement('script');
    let finished=false;
    const timer=setTimeout(()=>finish(new Error('Waktu koneksi Jamendo habis.')),timeoutMs);
    function finish(error,data){
      if(finished)return;
      finished=true;clearTimeout(timer);
      try{delete window[callbackName]}catch(_){window[callbackName]=undefined}
      script.remove();
      if(error)reject(error);else resolve(data);
    }
    window[callbackName]=(data)=>finish(null,data);
    script.onerror=()=>finish(new Error('Koneksi ke API Jamendo ditolak atau gagal.'));
    script.src=url+'&callback='+encodeURIComponent(callbackName);
    document.head.appendChild(script);
  });
}
async function requestJamendo(url){
  // Try normal fetch first. JSONP is a fallback for browsers/networks that block CORS.
  try{
    const response=await fetch(url,{method:'GET',mode:'cors',cache:'no-store'});
    if(!response.ok)throw new Error('Server Jamendo merespons HTTP '+response.status+'.');
    return await response.json();
  }catch(fetchError){
    try{return await jamendoJsonp(url)}
    catch(jsonpError){
      if(fetchError instanceof TypeError)throw new Error('Browser tidak dapat terhubung ke Jamendo. Periksa internet atau coba lagi beberapa saat.');
      throw jsonpError;
    }
  }
}
async function searchMusic(term){
  const query=String(term||'').trim();
  if(!query)return;
  showView('search');
  $('searchTitle').textContent=`Hasil untuk “${query}”`;
  $('searchResults').innerHTML='<div class="empty-state">Sedang mencari katalog Jamendo…</div>';
  const clientId=getJamendoClientId();
  try{
    const params=new URLSearchParams({
      client_id:clientId,
      format:'json',
      limit:'30',
      search:query,
      audioformat:'mp32',
      imagesize:'300',
      include:'licenses'
    });
    const apiUrl='https://api.jamendo.com/v3.0/tracks/?'+params.toString();
    const data=await requestJamendo(apiUrl);
    if(data?.headers?.status==='failed'){
      const apiMessage=data.headers.error_message||'Jamendo menolak permintaan.';
      throw new Error(apiMessage);
    }
    if(!Array.isArray(data?.results))throw new Error('Format jawaban Jamendo tidak dikenali.');
    lastResults=data.results.filter(x=>x.audio).map(x=>({
      id:'jamendo-'+x.id,
      jamendoId:x.id,
      title:x.name||'Tanpa judul',
      artist:x.artist_name||'Artis tidak diketahui',
      album:x.album_name||'Single',
      url:x.audio,
      artwork:x.album_image||x.image||'',
      source:'api',
      duration:x.duration?fmt(Number(x.duration)):'0:00',
      license:x.license_ccurl||'',
      provider:'Jamendo'
    }));
    lastResults.forEach(addTrack);
    renderSearchResults(lastResults);
    if(!lastResults.length)toast('Tidak ada trek yang cocok. Coba kata kunci lain.');
  }catch(err){
    console.error('Zanify Jamendo search error:',err);
    const detail=err?.message||'Kesalahan tidak diketahui.';
    $('searchResults').innerHTML=`<div class="empty-state">Pencarian Jamendo gagal: ${escapeHtml(detail)}<br><small>Periksa Client ID, koneksi internet, lalu coba lagi.</small></div>`;
    toast('Pencarian musik gagal: '+detail);
  }
}
function renderSearchResults(results){
  $('searchResults').innerHTML=results.length?results.map((t,i)=>trackRow(t,i)).join(''):'<div class="empty-state">Belum ada hasil streaming. Coba kata kunci lain.</div>';
  bindTrackButtons($('searchResults'));
}
$('searchForm').addEventListener('submit',e=>{e.preventDefault();searchMusic($('searchInput').value)});
$('searchInput').addEventListener('keydown',e=>{if(e.key==='Escape')e.target.blur()});
initJamendoSettings();
renderRecent();renderLibrary();updatePlayer();