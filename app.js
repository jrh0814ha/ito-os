import { initTheme } from "./js/theme.js?v=3";
import { attachEdgeSwipeBack } from "./js/nav.js?v=3";
import { initPet } from "./js/pet.js?v=3";
import { formatBadgeCount } from "./js/lib/badge-format.js?v=3";
initTheme();
(() => {
  const $ = id => document.getElementById(id);
  const config = window.ITO_CONFIG;
  const configured = config && config.SUPABASE_URL && config.SUPABASE_PUBLISHABLE_KEY &&
    !config.SUPABASE_URL.includes("YOUR_PROJECT") && !config.SUPABASE_PUBLISHABLE_KEY.includes("your_key");
  let currentApp = null, musicIndex = 0;
  let supabase, currentSession = null, busy = false, homePage = 0, touchX = 0, touchY = 0, calendarOffset = 0, selectedCalendarDate = null;
  const VIEW_KEY_PREFIX = "ito-os:view:";
  function viewKey(){return VIEW_KEY_PREFIX+(currentSession?.user?.id||"guest");}
  function saveView(app=null){try{localStorage.setItem(viewKey(),JSON.stringify({page:homePage,app,updatedAt:Date.now()}));}catch(e){console.warn("view state storage",e);}}
  function readView(){try{return JSON.parse(localStorage.getItem(viewKey())||"{}");}catch{return {};}}
  const names = {calendar:"行事曆",messages:"訊息",journal:"日記",photos:"相簿",contacts:"通訊錄",timeline:"時間線",work:"工作",notes:"備忘錄",health:"健康",collection:"收藏",places:"足跡",settings:"設定",social:"朋友圈",wallet:"錢包",phone:"通話",music:"音樂",search:"全機搜尋",thread:"絲線"};
  const canon = {established_canon:"既定設定",confirmed_in_chat:"共同經歷",fictional_extension:"生活補完",draft:"草稿"};
  const data = {messages:[],contacts:[],social:[],journal:[],calendar:[],work:[],notes:[],health:[],collection:[],places:[],wallet:[],phone:[],music:[],thread:[]};
  const timeline = [];
  const apiTables=new Set(["ito_contacts","ito_events","ito_messages","ito_journal","ito_media","ito_records","ito_projects","ito_notes","ito_social_posts","ito_transactions","ito_call_logs","ito_playlists","ito_tracks","ito_collections","ito_places","ito_health_logs","ito_relationships","ito_sync_logs"]);
  function attachDataApi(){
    window.itoApi=Object.freeze({
      async list(table,{orderBy="created_at",ascending=false,limit=50,filters={}}={}){
        if(!apiTables.has(table))throw new Error("Unsupported ITO table");
        if(!currentSession?.user?.id)throw new Error("Sign in required");
        let q=supabase.from(table).select("*").eq("owner_id",currentSession.user.id).order(orderBy,{ascending}).limit(Math.min(Math.max(Number(limit)||50,1),100));
        for(const [key,value] of Object.entries(filters))q=q.eq(key,value);
        const {data,error}=await q;if(error)throw error;return data||[];
      },
      async create(table,payload){
        if(!apiTables.has(table))throw new Error("Unsupported ITO table");
        if(!currentSession?.user?.id)throw new Error("Sign in required");
        const row={...payload,owner_id:currentSession.user.id};
        if(!("source" in row))row.source="ito_authored";
        if(!("canon_status" in row))row.canon_status="fictional_extension";
        const {data,error}=await supabase.from(table).insert(row).select().single();
        if(error)throw error;return data;
      },
      async update(table,id,patch){
        if(!apiTables.has(table))throw new Error("Unsupported ITO table");
        if(!currentSession?.user?.id)throw new Error("Sign in required");
        const safe={...patch};delete safe.id;delete safe.owner_id;
        const {data,error}=await supabase.from(table).update(safe).eq("id",id).eq("owner_id",currentSession.user.id).select().single();
        if(error)throw error;return data;
      },
      async remove(table,id){
        if(!apiTables.has(table))throw new Error("Unsupported ITO table");
        if(!currentSession?.user?.id)throw new Error("Sign in required");
        const {error}=await supabase.from(table).delete().eq("id",id).eq("owner_id",currentSession.user.id);
        if(error)throw error;return true;
      },
      async recordSyncItem({sourceKey,contentHash,itemType,targetTable=null,targetId=null,status="written",summary="",metadata={}}={}){
        if(!currentSession?.user?.id)throw new Error("Sign in required");
        if(!sourceKey||!contentHash||!itemType)throw new Error("sourceKey, contentHash and itemType are required");
        const row={owner_id:currentSession.user.id,source_key:sourceKey,content_hash:contentHash,item_type:itemType,target_table:targetTable,target_id:targetId,sync_status:status,summary,metadata};
        const {data,error}=await supabase.from("ito_sync_logs").upsert(row,{onConflict:"owner_id,content_hash",ignoreDuplicates:true}).select().maybeSingle();
        if(error)throw error;
        if(data)return {inserted:true,record:data};
        const {data:existing,error:readError}=await supabase.from("ito_sync_logs").select("*").eq("owner_id",currentSession.user.id).eq("content_hash",contentHash).maybeSingle();
        if(readError)throw readError;
        return {inserted:false,duplicate:true,record:existing};
      },
      async saveGeneratedImage({base64,mimeType="image/png",fileName,album="ITO / Generated",caption="",takenAt=new Date().toISOString()}={}){
        if(!currentSession?.user?.id)throw new Error("Sign in required");
        if(typeof base64!=="string"||!base64.trim())throw new Error("Image base64 is required");
        let clean=base64.trim(),type=mimeType;
        if(clean.startsWith("data:")){
          const comma=clean.indexOf(",");
          if(comma<0)throw new Error("Invalid image data URL");
          const header=clean.slice(5,comma);
          if(!header.endsWith(";base64"))throw new Error("Image data URL must be Base64 encoded");
          type=header.slice(0,header.indexOf(";"));
          clean=clean.slice(comma+1);
        }
        clean=clean.replace(/\s/g,"");
        if(!type.startsWith("image/")||!new RegExp("^[A-Za-z0-9+/]*={0,2}$").test(clean))throw new Error("Invalid image data");
        if(clean.length>8000000)throw new Error("Image is too large for Base64 storage; use object storage");
        const stamp=new Date().toISOString().replace(/[:.]/g,"-");
        const row={owner_id:currentSession.user.id,data_base64:clean,mime_type:type,file_name:fileName||("ito-generated-"+stamp+".png"),album,caption,taken_at:takenAt,storage_backend:"base64",is_private:true,canon_status:"fictional_extension",source:"image_gen",metadata:{generated:true,archive_origin:"ChatGPT image generation"}};
        const {data,error}=await supabase.from("ito_media").insert(row).select().single();
        if(error)throw error;return data;
      }
    });
  }
  function renderLucide(){ if(window.lucide && typeof window.lucide.createIcons === "function"){ window.lucide.createIcons({attrs:{"stroke-width":1.6,"stroke-linecap":"round","stroke-linejoin":"round"}}); } }
  function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function updateClock(){
    const n=new Date(), t=n.toLocaleTimeString("zh-TW",{hour:"2-digit",minute:"2-digit",hour12:false}), d=n.toLocaleDateString("zh-TW",{month:"long",day:"numeric",weekday:"long"});
    $("clock").innerHTML=t+" <small>"+d+"</small>"; $("homeClock").textContent=t; $("homeDay").textContent=d; $("phoneDate").textContent=d;if($("widgetDate"))$("widgetDate").textContent=String(n.getDate()).padStart(2,"0");
  }
  function showView(view){$("authView").classList.toggle("hidden",view!=="auth");$("appView").classList.toggle("hidden",view!=="app");}
  function notice(t){$("authMessage").textContent=t;$("authMessage").classList.toggle("hidden",!t);}
  function authMode(mode){$("signinTab").classList.toggle("selected",mode==="signin");$("signupTab").classList.toggle("selected",mode==="signup");$("authSubmit").textContent=mode==="signup"?"建立帳號":"登入 ITO OS";$("authSubmit").dataset.mode=mode;$("password").autocomplete=mode==="signup"?"new-password":"current-password";notice(mode==="signup"?"建立新帳號：請輸入 Email 與至少 8 個字元的密碼。":"");}
  async function handleAuth(e){
    e.preventDefault();if(busy)return;if(!supabase){notice("登入服務尚未就緒，請重新整理頁面。");return;}
    busy=true;$("authSubmit").disabled=true;const email=$("email").value.trim(),password=$("password").value,mode=$("authSubmit").dataset.mode||"signin";
    try{
      const {data,error}=mode==="signup"?await supabase.auth.signUp({email,password,options:{emailRedirectTo:location.href.split("#")[0].split("?")[0]}}):await supabase.auth.signInWithPassword({email,password});
      if(error){notice(error.message);return;}
      if(mode==="signup"&&!data.session){authMode("signin");notice("帳號已建立。請先到信箱完成驗證，再回來登入。");return;}
      if(!data.session){notice("登入未建立有效 Session，請確認 Email 已驗證。");return;}
      await enterApp(data.session);
    }catch(err){showView("auth");notice("登入流程發生錯誤："+(err?.message||"請稍後重試。"));}
    finally{busy=false;$("authSubmit").disabled=false;}
  }
  async function enterApp(session){currentSession=session;if(!session){clearAllBadges();showView("auth");return;}showView("app");refreshBadges();const emailLabel=$("userEmail");if(emailLabel)emailLabel.textContent=session.user.email||"";const saved=readView();setPage(Number.isInteger(saved.page)?saved.page:0);if(saved.app){openApp(saved.app);}else{showHome();}}
  const BADGE_SOURCES={
    work:{table:"ito_projects"},notes:{table:"ito_notes"},journal:{table:"ito_journal"},social:{table:"ito_social_posts"},thread:{table:"ito_relationships"},
    wallet:{table:"ito_transactions"},collection:{table:"ito_collections"},places:{table:"ito_places"},music:{table:"ito_tracks"},health:{table:"ito_health_logs"},
    phone:{table:"ito_call_logs"},messages:{table:"ito_messages"},photos:{table:"ito_media"},
    calendar:{table:"ito_events",filter:q=>q.in("event_type",["appointment","reminder","schedule"])},
    timeline:{table:"ito_events",filter:q=>q.not("event_type","in",'("project_update","project_maintenance","design_decision","system_constraint","appointment","reminder","schedule")')}
  };
  const openedSince=new Set();
  const MIGRATED_APPS=new Set();
  function setBadge(key,count){
    const text=formatBadgeCount(count);
    document.querySelectorAll('.ios-app[data-app="'+key+'"] .ios-glyph').forEach(glyph=>{
      let badge=glyph.querySelector(".app-badge");
      if(!text){badge?.remove();return;}
      if(!badge){badge=document.createElement("i");badge.className="app-badge";badge.setAttribute("aria-hidden","true");glyph.appendChild(badge);}
      badge.textContent=text;
    });
  }
  function clearAllBadges(){document.querySelectorAll(".app-badge").forEach(b=>b.remove());openedSince.clear();}
  async function refreshBadges(){
    if(!supabase||!currentSession)return;
    const userId=currentSession.user.id;
    openedSince.clear();
    try{
      const {data:seenRows,error}=await supabase.from("ito_app_seen").select("app_key,last_seen_at");
      if(error){console.warn("ito_app_seen",error);return;}
      const seen=new Map(seenRows.map(r=>[r.app_key,r.last_seen_at]));
      const missing=Object.keys(BADGE_SOURCES).filter(k=>!seen.has(k));
      if(missing.length){
        const {error:initError}=await supabase.from("ito_app_seen").upsert(missing.map(k=>({owner_id:userId,app_key:k})),{onConflict:"owner_id,app_key",ignoreDuplicates:true});
        if(initError)console.warn("ito_app_seen init",initError);
      }
      await Promise.all(Object.entries(BADGE_SOURCES).filter(([key])=>seen.has(key)).map(async([key,src])=>{
        let query=supabase.from(src.table).select("id",{count:"exact",head:true}).gt("created_at",seen.get(key));
        if(src.filter)query=src.filter(query);
        const {count,error:countError}=await query;
        if(countError){console.warn("badge count",key,countError);return;}
        setBadge(key,!openedSince.has(key)&&currentSession?.user.id===userId?count:0);
      }));
    }catch(err){console.warn("badge refresh",err);}
  }
  async function markAppSeen(key){
    if(!BADGE_SOURCES[key]||!supabase||!currentSession)return;
    openedSince.add(key);setBadge(key,0);
    try{const {error}=await supabase.rpc("ito_mark_app_seen",{p_app_key:key});if(error)console.warn("mark app seen",key,error);}
    catch(err){console.warn("mark app seen",key,err);}
  }
  function showHome(){$("appWindow").classList.add("hidden");$("homeScreen").classList.remove("hidden");saveView(null);refreshBadges();}
  function setPage(n){homePage=Math.max(0,Math.min(1,Number(n)||0));$("appPages").dataset.active=String(homePage);document.querySelectorAll(".ios-dots span").forEach((x,i)=>x.classList.toggle("active",i===homePage));saveView(readView().app||null);}
  function card(item){return '<article class="app-data-row"><div class="record-meta"><span>'+esc(item.date||"")+'</span><span class="record-tag">'+esc(item.tag||"")+'</span></div><strong>'+esc(item.title)+'</strong><p>'+esc(item.body||"").replace(/\n/g,"<br>")+'</p></article>';}
  function panel(title,sub,items){return '<div class="app-intro"><p class="eyebrow">PERSONAL ARCHIVE</p><h3>'+esc(title)+'</h3><p>'+esc(sub)+'</p></div><div class="record-list">'+items.map(card).join("")+'</div>';}
  function openApp(key){
    currentApp=key;saveView(key);markAppSeen(key);const win=$("appWindow");win.dataset.app=key;win.dataset.legacy=MIGRATED_APPS.has(key)?"":"1";resetFilters();$("homeScreen").classList.add("hidden");$("appWindow").classList.remove("hidden");$("appWindowTitle").textContent=names[key]||"APP";const target=$("appWindowContent");
    const rows=data[key]||[];
    const intro=(eyebrow,title,desc)=>'<div class="app-intro"><p class="eyebrow">'+eyebrow+'</p><p>'+desc+'</p></div>';
    const list=items=>'<div class="record-list">'+items.map(card).join("")+'</div>';
    if(key==="settings"){target.innerHTML='<div class="settings-card"><p class="eyebrow">DEVICE INFORMATION</p><h3>ITO · PRIVATE DEVICE</h3><p>帳號：'+esc(currentSession?.user?.email||"")+'</p><p>資料來源：Supabase 私人資料庫</p><p>顯示模式：唯讀</p><p>版本：ITO OS 0.6</p><p class="subtle">既定設定、共同經歷與生活補完分開保存。</p></div>';return;}
    if(key==="photos"){target.innerHTML=intro("VISUAL ARCHIVE","相簿","以影像而不是文字整理生活。");loadPhotos(target);return;}
    if(key==="timeline"){
      target.innerHTML=intro("CHRONOLOGY","生活時間線","只記錄事件發生的時間、地點與參與者。");loadRemote("timeline",target);return;
    }
    if(key==="journal"){
      target.innerHTML=intro("PRIVATE WRITING / ONLY ME","私人日記","不整理事件，只留下當時的想法。")+'<div class="journal-stack">'+rows.map((r,i)=>'<article class="journal-sheet"><div class="journal-date">'+esc(r.date)+' <span>ENTRY 0'+(i+1)+'</span></div><h4>'+esc(r.title)+'</h4><p>'+esc(r.body)+'</p><small>'+esc(r.tag||"PRIVATE")+'</small></article>').join("")+'</div>';loadRemote(key,target);return;
    }
    if(key==="messages"){
      target.innerHTML=intro("INBOX / PRIVATE CHAT","訊息","私人對話與群組，按最近活動排列。")+'<div class="chat-list">'+rows.map((r,i)=>'<article class="chat-preview"><div class="chat-avatar">'+(i===0?"I":i===1?"A":i===2?"知":"她")+'</div><div class="chat-preview-main"><div><strong>'+esc(r.title)+'</strong><time>'+esc(r.date)+'</time></div><p>'+esc(r.body)+'</p><small>'+esc(r.tag)+'</small></div></article>').join("")+'</div>';loadRemote(key,target);return;
    }
    if(key==="contacts"){
      target.innerHTML=intro("PEOPLE / ADDRESS BOOK","通訊錄","依關係整理，不只是電話號碼。")+'<div class="contact-list">'+rows.map((r,i)=>'<article class="contact-row"><div class="contact-avatar contact-tone-'+i+'">'+esc((r.title||"?").slice(0,1))+'</div><div><strong>'+esc(r.title)+'</strong><p>'+esc(r.body)+'</p><small>'+esc(r.tag)+'</small></div><span class="contact-arrow">›</span></article>').join("")+'</div>';loadRemote(key,target);return;
    }
    if(key==="social"){
      target.innerHTML=intro("CIRCLE / PHOTO FEED","朋友圈","朋友最近分享的片段。")+'<div class="social-profile-strip"><div class="social-profile-avatar">ITO</div><div><strong>ITO</strong><small>城市、底片與生活的邊角</small></div><span>3 POSTS THIS WEEK</span></div><div class="social-feed">'+rows.map((r,i)=>'<article class="social-post"><div class="social-author"><div class="social-avatar">'+esc((r.title.split("｜")[0]||"I").slice(0,1))+'</div><div><strong>'+esc(r.title.split("｜")[0])+'</strong><small>'+esc(r.date)+' · '+esc(r.tag)+'</small></div><span>•••</span></div><div class="social-photo social-photo-'+(i%4)+'"><span>'+esc(r.title.split("｜").slice(-1)[0])+'</span></div><div class="social-post-actions"><span>♡</span><span>◯</span><span>↗</span><b>'+Number(r.like_count||0)+' 個讚</b></div><p>'+esc(r.body)+'</p><small class="social-comment-count">查看 '+Number(r.comment_count||0)+' 則留言</small></article>').join("")+'</div>';loadRemote(key,target);return;
    }
    if(key==="calendar"){renderCalendar(target);loadRemote(key,target);return;}
    if(key==="work"){
      renderWorkList(target);loadRemote(key,target);return;
    }
    if(key==="wallet"){
      target.innerHTML=intro("FINANCE / PERSONAL","錢包","日常支出紀錄。")+'<div class="wallet-ledger"></div>';loadRemote(key,target);return;
    }
    if(key==="phone"){
      target.innerHTML=intro("CALL HISTORY / RECENT","通話紀錄","最近聯絡過的人。")+'<div class="call-list"></div>';loadRemote(key,target);return;
    }
    if(key==="music"){musicIndex=0;target.innerHTML=intro("LISTENING / LIBRARY","音樂","ITO 的播放清單與收藏曲目。")+"<div class=\"music-loading\">正在載入音樂…</div>";loadRemote(key,target);return;}
    if(key==="collection"){
      target.innerHTML=intro("PERSONAL CABINET / SAVED","私人收藏","留下喜歡的書、電影、物件與聲音。")+'<div class="collection-shelf">'+rows.map((r,i)=>'<article class="collection-item"><div class="collection-index">0'+(i+1)+'</div><div><small>'+esc(r.tag)+'</small><h4>'+esc(r.title)+'</h4><p>'+esc(r.body)+'</p></div><span>↗</span></article>').join("")+'</div>';loadRemote(key,target);return;
    }
    if(key==="notes"){
      target.innerHTML=intro("QUICK NOTES / PINNED","備忘錄","短句、清單與待查事項，不是長篇日記。")+'<div class="note-paper">'+rows.map((r,i)=>'<article><span>'+esc(r.date)+'</span><h4>'+esc(r.title)+'</h4><p>'+esc(r.body)+'</p></article>').join("")+'</div>';loadRemote(key,target);return;
    }
    if(key==="health"){
      target.innerHTML=intro("WELLBEING / CHECK-IN","狀態紀錄","ITO 的身體與精神狀態，留下日常節奏，不做醫療判斷。")+'<div class="health-overview"><div class="health-hero"><span>DAILY CHECK-IN</span><strong>今天的狀態</strong><p>睡眠、活動、飲水與心情的日常快照。</p></div><div class="health-metrics" id="healthMetrics"></div><div class="health-log" id="healthLog"></div></div>';loadRemote(key,target);return;
    }
    if(key==="places"){
      target.innerHTML=intro("PLACES / FOOTPRINTS","足跡","去過的地方與當時留下的片段。")+'<div class="place-map"><div class="map-road road-a"></div><div class="map-road road-b"></div><div class="map-river"></div><span class="map-label label-a">KAOHSIUNG</span><span class="map-label label-b">CITY NOTES</span><i class="map-pin pin-a"></i><i class="map-pin pin-b"></i><i class="map-pin pin-c"></i></div>'+list(rows);loadRemote(key,target);return;
    }

    if(key==="thread"){
      target.innerHTML=intro("CONNECTION MAP","絲線","選擇節點，查看實際關聯資料。")+'<div class="thread-map"><svg class="thread-links" viewBox="0 0 320 220" aria-hidden="true"><path d="M160 108 L72 55 M160 108 L248 55 M160 108 L72 165 M160 108 L248 165 M160 108 L160 24"/></svg><button class="thread-node node-center selected" data-thread-node="ito">ITO</button><button class="thread-node node-one" data-thread-node="people">人物</button><button class="thread-node node-two" data-thread-node="events">事件</button><button class="thread-node node-three" data-thread-node="world">世界觀</button><button class="thread-node node-four" data-thread-node="life">日常</button><button class="thread-node node-five" data-thread-node="thoughts">想法</button></div><div id="threadDetail" class="thread-detail" aria-live="polite"></div>';loadRemote(key,target);loadThreadNode("ito");return;
    }
    if(key==="search"){target.innerHTML=intro("LOCAL INDEX","全機搜尋","搜尋訊息、日記、工作、地點與私人收藏。")+'<input id="deviceSearch" class="search-input" placeholder="輸入關鍵字，例如：白色、阿澤、工作"><div id="searchResults" class="record-list"><p class="subtle">輸入關鍵字開始搜尋。</p></div>';const input=$("deviceSearch");input.addEventListener("input",()=>renderSearch(input.value));return;}
    target.innerHTML=intro("PERSONAL ARCHIVE",names[key]||"私人紀錄","ITO 的私人生活資料。")+list(rows);loadRemote(key,target);
  }
  function renderMusic(target){
    const tracks=data.music;if(!tracks.length){target.innerHTML='<div class="empty-state"><span>NO TRACKS</span><p>目前沒有音樂紀錄。</p></div>';return;}const track=tracks[musicIndex%tracks.length];
    target.innerHTML='<div class="music-player"><div class="music-art"><div class="vinyl"></div><span>ITO / AFTER HOURS</span></div><p class="eyebrow">NOW PLAYING · '+String(musicIndex+1).padStart(2,"0")+' / '+tracks.length+'</p><h3>'+esc(track.title)+'</h3><p class="music-subtitle">'+esc(track.body)+'</p><div class="music-progress"><i></i></div><div class="music-times"><span>01:42</span><span>04:18</span></div><div class="music-controls"><button type="button" class="music-prev" aria-label="上一首"><i data-lucide="skip-back"></i></button><button class="play-button" type="button" aria-label="播放暫停"><i data-lucide="pause"></i></button><button type="button" class="music-next" aria-label="下一首"><i data-lucide="skip-forward"></i></button></div></div><h4 class="section-kicker">PLAYLIST</h4><div class="music-tracklist">'+tracks.map((t,i)=>'<button type="button" class="music-track '+(i===musicIndex?"active":"")+'" data-music-index="'+i+'"><span>'+String(i+1).padStart(2,"0")+'</span><strong>'+esc(t.title)+'</strong><small>'+esc(t.body)+'</small></button>').join("")+'</div>';
    renderLucide();
  }
  function quickDate(kind){const d=new Date();if(kind==="yesterday")d.setDate(d.getDate()-1);return calendarDateKey(d);}
  function applyFilters(){
    const root=$("appWindowContent");if(!root||currentApp==="calendar")return;
    const keyword=($("fsKeyword").value||"").trim().toLowerCase(),value=$("appDateFilter").value||"",q=value?value.split("-"):[];
    const dates=q.length?[value,q[1]+"/"+q[2],q[1]+"/"+Number(q[2]),q[1]+"月"+Number(q[2])+"日",q[1]+"-"+q[2]]:[];
    let shown=0;
    root.querySelectorAll("article").forEach(el=>{const text=el.textContent||"";el.hidden=!((!keyword||text.toLowerCase().includes(keyword))&&(!dates.length||dates.some(x=>text.includes(x))));if(!el.hidden)shown++;});
    const active=!!keyword||!!value;
    $("clearAppDate").hidden=!value;
    document.querySelectorAll("[data-df]").forEach(b=>b.classList.toggle("is-on",!!value&&quickDate(b.dataset.df)===value));
    $("openFilter").classList.toggle("has-filter",active);
    $("fsResult").textContent=active?(shown?"符合 "+shown+" 筆":"沒有符合的紀錄"):"顯示全部紀錄";
    $("fsResult").dataset.empty=active&&!shown?"1":"";
  }
  function resetFilters(){$("fsKeyword").value="";$("appDateFilter").value="";closeFilterSheet();applyFilters();}
  function openFilterSheet(){const sheet=$("filterSheet");sheet.dataset.open="true";sheet.setAttribute("aria-hidden","false");setTimeout(()=>$("fsKeyword").focus(),360);}
  function closeFilterSheet(){const sheet=$("filterSheet");if(sheet.dataset.open!=="true")return;sheet.dataset.open="false";sheet.setAttribute("aria-hidden","true");if(sheet.contains(document.activeElement))document.activeElement.blur();}
  function calendarDateKey(date){return date.getFullYear()+"-"+String(date.getMonth()+1).padStart(2,"0")+"-"+String(date.getDate()).padStart(2,"0");}
  function calendarEntries(dateKey){
    const match=dateKey.match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!match)return [];
    const month=Number(match[2]),day=Number(match[3]);
    return data.calendar.filter(item=>{const m=(item.date||"").match(/(\d{1,2})\/(\d{1,2})/);return m&&Number(m[1])===month&&Number(m[2])===day;});
  }
  function renderCalendar(target){
    const today=new Date();if(!selectedCalendarDate){const base=new Date(today.getFullYear(),today.getMonth()+calendarOffset,1);selectedCalendarDate=calendarDateKey(new Date(base.getFullYear(),base.getMonth(),Math.min(today.getDate(),new Date(base.getFullYear(),base.getMonth()+1,0).getDate())));}
    const selected=new Date(selectedCalendarDate+"T12:00:00"),year=selected.getFullYear(),month=selected.getMonth(),first=new Date(year,month,1).getDay(),days=new Date(year,month+1,0).getDate();
    const monthNames=["JANUARY","FEBRUARY","MARCH","APRIL","MAY","JUNE","JULY","AUGUST","SEPTEMBER","OCTOBER","NOVEMBER","DECEMBER"];
    const marks={};data.calendar.forEach(item=>{const m=(item.date||"").match(/(\d{1,2})\/(\d{1,2})/);if(m){const key=year+"-"+String(Number(m[1])).padStart(2,"0")+"-"+String(Number(m[2])).padStart(2,"0");marks[key]=true;}});
    const cells=Array.from({length:Math.ceil((first+days)/7)*7},(_,i)=>{const d=i-first+1;if(d<1||d>days)return '<span class="empty"></span>';const key=year+"-"+String(month+1).padStart(2,"0")+"-"+String(d).padStart(2,"0");return '<button type="button" class="calendar-day '+(selectedCalendarDate===key?"selected":"")+'" data-calendar-date="'+key+'">'+d+(marks[key]?'<i></i>':"")+'</button>';}).join("");
    const entries=calendarEntries(selectedCalendarDate);
    const weekday=["週日","週一","週二","週三","週四","週五","週六"][selected.getDay()];
    const agenda=entries.length?entries.map(item=>'<article class="calendar-agenda-item"><div class="calendar-agenda-meta"><time>'+esc(item.date.split("·")[1]?.trim()||"全天")+'</time><span>'+esc(item.tag||"")+'</span></div><h4>'+esc(item.title)+'</h4><p>'+esc(item.body)+'</p></article>').join(""):'<p class="calendar-agenda-empty">這一天沒有安排。</p>';
    target.innerHTML='<div class="calendar-month"><div class="calendar-month-head"><button type="button" data-calendar-month="-1" aria-label="上一個月">‹</button><strong>'+monthNames[month]+' <small>'+year+'</small></strong><button type="button" data-calendar-month="1" aria-label="下一個月">›</button></div><div class="calendar-week">'+["日","一","二","三","四","五","六"].map(x=>"<span>"+x+"</span>").join("")+'</div><div class="calendar-days">'+cells+'</div></div><section class="calendar-agenda"><div class="calendar-agenda-heading"><span>DAILY AGENDA</span><strong>'+String(selected.getMonth()+1).padStart(2,"0")+'/'+String(selected.getDate()).padStart(2,"0")+' · '+weekday+'</strong></div>'+agenda+'</section>';
  }
  function runSystemSearch(q){
    const out=$("systemSearchResults");if(!out)return;const term=(q||"").trim().toLowerCase();
    if(!term){out.innerHTML="<p>搜尋訊息、日記、行程與收藏</p>";return;}
    const found=[];
    Object.entries(data).forEach(([key,items])=>items.forEach(item=>{if((item.title+" "+item.body+" "+(item.tag||"")+" "+(item.date||"")).toLowerCase().includes(term))found.push({key,item});}));
    timeline.forEach(item=>{if(item.join(" ").toLowerCase().includes(term))found.push({key:"timeline",item:{date:item[0],title:item[1],body:item[2],tag:item[3]}});});
    out.innerHTML=found.length?found.slice(0,30).map(({key,item})=>'<button type="button" class="system-result" data-result-app="'+key+'"><small>'+esc(names[key]||key)+' · '+esc(item.date||"")+'</small><strong>'+esc(item.title)+'</strong><p>'+esc(item.body||"")+'</p></button>').join(""):'<p>沒有找到相關內容。</p>';
  }
  function showSystemSearch(){
    const overlay=$("searchOverlay");if(!overlay)return;overlay.classList.remove("hidden");overlay.setAttribute("aria-hidden","false");$("systemSearchInput").value="";runSystemSearch("");setTimeout(()=>$("systemSearchInput").focus(),80);
  }
  function hideSystemSearch(){const overlay=$("searchOverlay");if(!overlay)return;overlay.classList.add("hidden");overlay.setAttribute("aria-hidden","true");}
  function setScreenBrightness(value){
    const v=Math.max(35,Math.min(100,Number(value)||100));
    document.documentElement.style.setProperty("--ito-screen-dim",String((100-v)/100*.58));
    try{localStorage.setItem("ito-os:brightness",String(v));}catch(e){}
    const slider=$("brightnessSlider");if(slider)slider.value=String(v);
  }
  function showBrightness(){const panel=$("brightnessPanel");if(panel){panel.classList.remove("hidden");panel.setAttribute("aria-hidden","false");}}
  function hideBrightness(){const panel=$("brightnessPanel");if(panel){panel.classList.add("hidden");panel.setAttribute("aria-hidden","true");}}

  function renderSearch(q){
    const out=$("searchResults");if(!out)return;const term=q.trim().toLowerCase();if(!term){out.innerHTML='<p class="subtle">輸入關鍵字開始搜尋。</p>';return;}
    const found=[];Object.entries(data).forEach(([k,rows])=>rows.forEach(row=>{if((row.title+" "+row.body+" "+(row.tag||"")).toLowerCase().includes(term))found.push({date:row.date,title:row.title,body:row.body,tag:names[k]||k});}));
    timeline.forEach(row=>{if(row.join(" ").toLowerCase().includes(term))found.push({date:row[0],title:row[1],body:row[2],tag:row[3]});});
    out.innerHTML=found.length?found.map(card).join(""):'<p class="subtle">沒有找到相關紀錄。</p>';
  }
  function showEmptyState(target,label="目前沒有紀錄"){if(!target||target.querySelector(".empty-state"))return;target.insertAdjacentHTML("beforeend",'<div class="empty-state"><span>NO RECORDS</span><p>'+esc(label)+'</p></div>');}
  function renderRemoteItem(key,r){
    if(key==="messages")return '<article class="chat-preview"><div class="chat-avatar">'+esc((r.title||"?").slice(0,1))+'</div><div class="chat-preview-main"><div><strong>'+esc(r.title)+'</strong><time>'+esc(r.date)+'</time></div><p>'+esc(r.body)+'</p></div></article>';
    if(key==="contacts")return '<article class="contact-row"><div class="contact-avatar">'+esc((r.title||"?").slice(0,1))+'</div><div><strong>'+esc(r.title)+'</strong><p>'+esc(r.body)+'</p></div></article>';
    if(key==="social")return '<article class="social-post"><div class="social-author"><div class="social-avatar">'+esc((r.title.split("｜")[0]||"I").slice(0,1))+'</div><div><strong>'+esc(r.title.split("｜")[0])+'</strong><small>'+esc(r.date)+' · '+esc(r.tag)+'</small></div><span>•••</span></div><div class="social-photo social-photo-'+(Number(r.like_count||0)%4)+'"><span>'+esc(r.title.split("｜").slice(-1)[0])+'</span></div><div class="social-post-actions"><span>♡</span><span>◯</span><span>↗</span><b>'+Number(r.like_count||0)+' 個讚</b></div><p>'+esc(r.body)+'</p><small class="social-comment-count">查看 '+Number(r.comment_count||0)+' 則留言</small></article>';
    if(key==="work")return '<button type="button" class="project-card project-open" data-work-project="'+esc(r.id)+'"><div><span>PROJECT</span><small>'+esc(r.status||"")+'</small></div><h4>'+esc(r.title)+'</h4><p>'+esc(r.body)+'</p><div class="project-progress"><i style="width:'+Math.max(0,Math.min(100,Number(r.progress)||0))+'%"></i></div><span class="project-open-hint">OPEN PROJECT ↗</span></button>';
    if(key==="wallet"){const amount=Number(r.amount||0);const sign=r.transaction_type==="expense"?"−":r.transaction_type==="income"?"+":"";return '<article><div class="ledger-icon">'+(r.transaction_type==="income"?"＋":r.transaction_type==="expense"?"－":"↔")+'</div><div><strong>'+esc(r.title)+'</strong><small>'+esc(r.date)+' · '+esc(r.category||"")+'</small></div><b>'+sign+esc(r.currency||"TWD")+' '+amount.toLocaleString("zh-TW")+'</b></article>';}
    if(key==="phone")return '<article><div class="call-symbol">'+(r.direction==="missed"?"!":r.direction==="incoming"?"↙":"↗")+'</div><div><strong>'+esc(r.title)+'</strong><small>'+esc(r.date)+' · '+esc(r.direction==="missed"?"未接":r.direction==="incoming"?"來電":"撥出")+'</small></div><span>'+Math.floor((r.duration_seconds||0)/60)+' 分</span></article>';
    if(key==="notes")return '<article><span>'+esc(r.date)+'</span><h4>'+esc(r.title)+'</h4><p>'+esc(r.body)+'</p></article>';
    if(key==="collection")return '<article class="collection-item collection-item-remote"><div><small>'+esc(r.category||"")+'</small><h4>'+esc(r.title)+'</h4><p>'+esc(r.body)+'</p></div></article>';
    return card(r);
  }
  async function loadRemote(key,target){
    if(!supabase||!currentSession){showEmptyState(target,"尚未連接資料庫。");return;}
    const map={messages:["ito_messages","*","sent_at"],journal:["ito_journal","*","entry_date"],contacts:["ito_contacts","*","created_at"],calendar:["ito_events","*","occurred_at"],timeline:["ito_events","*","occurred_at"],work:["ito_projects","*","updated_at"],notes:["ito_notes","*","updated_at"],health:["ito_health_logs","*","measured_at"],collection:["ito_collections","*","created_at"],places:["ito_places","*","visited_at"],social:["ito_social_posts","*","posted_at"],wallet:["ito_transactions","*","occurred_at"],phone:["ito_call_logs","*","started_at"],music:["ito_tracks","*,playlist:ito_playlists(title)","track_order"],thread:["ito_relationships","*","created_at"]};
    const spec=map[key];if(!spec)return;
    try{
      let query=supabase.from(spec[0]).select(spec[1]).order(spec[2],{ascending:false,nullsFirst:false}).limit(50);
      if(key==="calendar")query=query.in("event_type",["appointment","reminder","schedule"]);
      if(key==="timeline")query=query.not("event_type","in",'("project_update","project_maintenance","design_decision","system_constraint","appointment","reminder","schedule")');
      if(key==="music")query=query.order("track_order",{ascending:true});
      if(key==="thread")query=query.order("created_at",{ascending:false});
      const {data:rows,error}=await query;
      if(error){console.warn("ITO data API",key,error);showEmptyState(target,"資料讀取失敗，請稍後重試。");return;}
      if(!rows?.length){showEmptyState(target);return;}
      const dateText=v=>{if(!v)return "";const d=new Date(v);return Number.isNaN(d.getTime())?String(v):d.toLocaleString("zh-TW",{month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hour12:false});};
      const remote=rows.map(r=>{
        let title=r.title||r.name||r.metric||r.contact_name||r.author_name||r.relationship_type||"未命名";
        let body="";
        if(key==="messages")body=(r.sender_name||"")+(r.recipient_name?" → "+r.recipient_name:"")+": "+r.content;
        else if(key==="journal")body=r.content||"";
        else if(key==="contacts")body=[r.relationship,r.profile?.description,(r.profile?.interests||[]).join(" · ")].filter(Boolean).join(" · ");
        else if(key==="calendar"||key==="timeline")body=r.body||"";
        else if(key==="work")body=(r.description||"")+(r.progress!=null?" · "+r.progress+"%":"");
        else if(key==="notes")body=r.content||"";
        else if(key==="health")body=[r.value_numeric??r.value_text,r.unit,r.note].filter(Boolean).join(" ");
        else if(key==="collection")body=[r.creator,r.category,r.description].filter(Boolean).join(" · ");
        else if(key==="places")body=[r.address,r.note].filter(Boolean).join(" · ");
        else if(key==="social")body=r.content||"";
        else if(key==="wallet")body=(r.transaction_type==="expense"?"支出":r.transaction_type==="income"?"收入":"轉帳")+" · "+r.currency+" "+Number(r.amount).toLocaleString("zh-TW")+(r.merchant?" · "+r.merchant:"")+(r.note?" · "+r.note:"");
        else if(key==="phone")body=(r.direction==="missed"?"未接":r.direction==="incoming"?"來電":"撥出")+" · "+Math.floor((r.duration_seconds||0)/60)+" 分鐘";
        else if(key==="music")body=[r.artist,r.album,r.playlist?.title].filter(Boolean).join(" · ");
        else if(key==="thread")body=r.description||r.relationship_type||"";
        else body=typeof r.content==="string"?r.content:JSON.stringify(r.content||"");
        const date= r.sent_at||r.entry_date||r.occurred_at||r.started_at||r.measured_at||r.visited_at||r.posted_at||r.created_at||r.updated_at||"";
        return {id:r.id,date:dateText(date),rawDate:date,title,body,tag:r.canon_status||r.status||r.category||r.event_type||r.source||"" ,...r};
      });
      if(key==="health"){
        const labels={sleep_duration:"睡眠",mood:"心情",energy_level:"精神",steps:"步數",water_intake:"飲水"};
        const value=r=>r.value_numeric!=null?Number(r.value_numeric).toLocaleString("zh-TW")+(r.unit==="hours"?" 小時":r.unit==="ml"?" ml":r.unit==="/10"?" /10":r.unit==="steps"?" 步":""):r.value_text||"—";
        target.querySelector("#healthMetrics").innerHTML=remote.slice(0,5).map(r=>'<article class="health-metric"><span>'+esc(labels[r.title]||r.title)+'</span><strong>'+esc(value(r))+'</strong><small>'+esc(r.note||"")+'</small></article>').join("");
        target.querySelector("#healthLog").innerHTML='<h4 class="section-kicker">RECENT CHECK-INS</h4>'+remote.map(r=>'<article class="health-log-row"><time>'+esc(r.date)+'</time><div><strong>'+esc(labels[r.title]||r.title)+'</strong><p>'+esc(value(r))+' · '+esc(r.note||"")+'</p></div></article>').join("");
        target.querySelector(".empty-state")?.remove();return;
      }
      if(key==="calendar"){data.calendar=remote.map(r=>{const d=new Date(r.rawDate);return {...r,date:String(d.getMonth()+1).padStart(2,"0")+"/"+String(d.getDate()).padStart(2,"0")+" · "+d.toLocaleTimeString("zh-TW",{hour:"2-digit",minute:"2-digit",hour12:false})};});renderCalendar(target);return;}
      if(key==="work"){
        data.work=remote;
        const board=target.querySelector(".project-board");
        if(board)board.innerHTML=remote.map((r,i)=>'<button type="button" class="project-card project-open" data-work-project="'+esc(r.id)+'"><div><span>'+String(i+1).padStart(2,"0")+' / PROJECT</span><small>'+esc(r.status||"")+'</small></div><h4>'+esc(r.title)+'</h4><p>'+esc(r.description||"")+'</p><div class="project-progress"><i style="width:'+Math.max(0,Math.min(100,Number(r.progress)||0))+'%"></i></div><span class="project-open-hint">OPEN PROJECT ↗</span></button>').join("");
        target.querySelector(".empty-state")?.remove();return;
      }
      if(key==="messages"){
        const groups=new Map();
        rows.forEach((r,index)=>{
          const k=r.conversation_key||[r.sender_name,r.recipient_name].sort().join("-");
          if(!groups.has(k))groups.set(k,[]);
          groups.get(k).push(r);
        });
        const chats=[...groups.entries()].map(([key,items])=>{
          items.sort((a,b)=>new Date(a.sent_at)-new Date(b.sent_at));
          const last=items[items.length-1];
          const people=[...new Set(items.flatMap(m=>[m.sender_name,m.recipient_name]).filter(Boolean).filter(n=>n!=="ITO"))];
          return {key,title:people.join("、")||(last.is_group?"群組對話":"私人對話"),last,count:items.length,isGroup:!!last.is_group};
        }).sort((a,b)=>new Date(b.last.sent_at)-new Date(a.last.sent_at));
        target.querySelector(".chat-list").innerHTML=chats.map(c=>'<button type="button" class="chat-preview chat-room-open" data-chat-key="'+esc(c.key)+'"><div class="chat-avatar">'+esc(c.title.slice(0,1))+'</div><div class="chat-preview-main"><div><strong>'+esc(c.title)+'</strong><time>'+esc(dateText(c.last.sent_at))+'</time></div><p>'+esc(c.last.sender_name==="ITO"?"我：":"")+esc(c.last.content||"")+'</p><small>'+c.count+' 則訊息 · '+(c.isGroup?"群組":"私人聊天")+'</small></div><span class="contact-arrow">›</span></button>').join("");
        target.querySelector(".empty-state")?.remove();return;
      }
      if(key==="music"){data.music=remote;musicIndex=0;renderMusic(target);return;}
      if(key==="timeline"){const html=remote.map(r=>{const d=r.rawDate?new Date(r.rawDate):null;const stamp=d&&!Number.isNaN(d.getTime())?d.toLocaleDateString("zh-TW",{month:"2-digit",day:"2-digit"}):esc(r.date||"");return '<article class="timeline-event"><time class="timeline-date">'+stamp+'</time><span class="timeline-pin"></span><div class="timeline-copy"><span>'+esc(canon[r.canon_status]||r.tag||"EVENT")+'</span><h4>'+esc(r.title)+'</h4><p>'+esc(r.body||"")+(r.location_label?" · "+esc(r.location_label):"")+'</p></div></article>';}).join("");target.insertAdjacentHTML("beforeend",'<div class="timeline-track">'+html+'</div>');target.querySelector(".empty-state")?.remove();return;}if(key==="thread"){target.querySelector(".empty-state")?.remove();return;}
      const list=target.querySelector(".record-list,.chat-list,.contact-list,.social-feed,.project-board,.wallet-ledger,.call-list,.collection-shelf,.note-paper");
      const markup=remote.map(r=>renderRemoteItem(key,r)).join("");
      if(list){list.insertAdjacentHTML("beforeend",markup);target.querySelector(".empty-state")?.remove();}
      else{target.insertAdjacentHTML("beforeend",'<div class="record-list">'+markup+'</div>');target.querySelector(".empty-state")?.remove();}
    }catch(e){console.warn("remote records",e);showEmptyState(target,"資料讀取失敗，請稍後重試。");}
  }
  function targetChatListVisible(){const list=$("appWindowContent")?.querySelector(".chat-list");list?.classList.remove("hidden");}
  async function openChatConversation(key){
    const target=$("appWindowContent");if(!target||!supabase||!key)return;
    const {data:items,error}=await supabase.from("ito_messages").select("*").eq("conversation_key",key).order("sent_at",{ascending:true});
    if(error){console.warn("chat conversation",error);return;}
    const room=target.querySelector(".chat-room-view");
    const rows=items||[];
    const people=[...new Set(rows.flatMap(m=>[m.sender_name,m.recipient_name]).filter(Boolean).filter(n=>n!=="ITO"))];
    const title=people.join("、")||"私人對話";
    target.querySelector(".chat-list")?.classList.add("hidden");
    if(room)room.remove();
    target.insertAdjacentHTML("beforeend",'<section class="chat-room-view"><button type="button" class="project-back chat-room-back">← 所有聊天室</button><div class="chat-room-heading"><span class="chat-avatar">'+esc(title.slice(0,1))+'</span><div><h3>'+esc(title)+'</h3><small>'+rows.length+' 則訊息</small></div></div><div class="chat-bubbles">'+rows.map(m=>'<div class="chat-message '+(m.sender_name==="ITO"?"sent":"received")+'"><small>'+esc(m.sender_name||"")+'</small><p>'+esc(m.content||"")+'</p><time>'+esc(m.sent_at?new Date(m.sent_at).toLocaleString("zh-TW",{month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"}):"")+'</time></div>').join("")+'</div></section>');
  }
  function renderWorkList(target){
    target.innerHTML='<div class="app-intro"><p class="eyebrow">STUDIO / PROJECTS</p><h3>工作台</h3><p>依專案整理工作，點開後查看各自的任務、決策與更新。</p></div><h4 class="section-kicker">PROJECTS</h4><div class="project-board">'+data.work.map((r,i)=>'<button type="button" class="project-card project-open" data-work-project="'+esc(r.id)+'"><div><span>'+String(i+1).padStart(2,"0")+' / PROJECT</span><small>'+esc(r.status||"")+'</small></div><h4>'+esc(r.title)+'</h4><p>'+esc(r.description||"")+'</p><div class="project-progress"><i style="width:'+Math.max(0,Math.min(100,Number(r.progress)||0))+'%"></i></div><span class="project-open-hint">OPEN PROJECT ↗</span></button>').join("")+'</div>';
    if(!data.work.length)showEmptyState(target,"目前沒有專案。");
  }
  async function openProjectDetail(projectId){
    const target=$("appWindowContent");if(!target||!supabase)return;
    const project=data.work.find(x=>x.id===projectId);if(!project)return;
    target.innerHTML='<section class="project-page"><button type="button" class="project-back" id="projectBack">← 所有專案</button><div class="project-page-heading"><p class="eyebrow">PROJECT DETAIL</p><h3>'+esc(project.title)+'</h3><p>'+esc(project.description||"")+'</p><div class="project-page-meta"><span>'+esc(project.status||"active")+'</span><span>'+Number(project.progress||0)+'% 完成</span><span>'+esc(project.priority||"")+'</span></div><div class="project-progress"><i style="width:'+Math.max(0,Math.min(100,Number(project.progress)||0))+'%"></i></div></div><h4 class="section-kicker">RECENT ACTIVITY / DECISIONS</h4><div class="project-activity">載入專案明細…</div></section>';
    $("projectBack").addEventListener("click",()=>renderWorkList(target));
    const {data:events,error}=await supabase.from("ito_events").select("*").order("occurred_at",{ascending:false}).limit(100);
    const items=(events||[]).filter(e=>{
      const m=e.metadata||{};
      const linked=m.project_id===project.id||m.projectId===project.id||m.project_title===project.title||m.project===project.title;
      const global=!m.project_id&&!m.projectId&&!m.project_title&&!m.project&&m.scope==="ITO OS project decisions"&&project.title==="ITO OS";
      return linked||global;
    });
    const activity=target.querySelector(".project-activity");
    if(activity)activity.innerHTML=error?"無法讀取專案明細。":items.length?items.map(e=>'<article class="project-activity-item"><small>'+esc(e.occurred_at?new Date(e.occurred_at).toLocaleString("zh-TW"): "")+' · '+esc(e.event_type)+'</small><strong>'+esc(e.title)+'</strong><p>'+esc(e.body||"")+'</p></article>').join(""):'<p class="subtle">這個專案目前還沒有任務、決策或更新紀錄。</p>';
  }
  async function loadPhotos(target){
    if(!supabase||!currentSession){showEmptyState(target,"尚未連接資料庫。");return;}try{const {data:rows,error}=await supabase.from("ito_media").select("id,caption,taken_at,album,data_base64,mime_type,file_name,metadata").order("taken_at",{ascending:false}).limit(30);if(error||!rows?.length)return;
      const html=rows.map(r=>'<div class="photo-record">'+(r.data_base64&&r.mime_type?'<img src="data:'+esc(r.mime_type)+';base64,'+r.data_base64+'" alt="">':'<div class="photo-empty photo-concept"><span>'+esc(r.album||"PHOTO")+'</span><strong>'+esc(r.metadata?.visual_note||"影像紀錄")+'</strong><small>VISUAL NOTE · NO IMAGE FILE</small></div>')+'<strong>'+esc(r.caption||r.file_name||r.album||"未命名")+'</strong><small>'+esc(r.album||"")+'</small></div>').join("");target.insertAdjacentHTML("beforeend",'<div class="album-grid remote-photos">'+html+'</div>');target.querySelector(".empty-state")?.remove();
    }catch(e){console.warn("photos",e);}
  }
  async function loadThreadNode(nodeKey){
    const target=$("threadDetail");if(!target||!supabase||!currentSession)return;
    const configs={
      ito:{label:"ROOT / ITO",title:"生活的中心",desc:"從人物、工作、事件到私人想法，沿著實際資料探索。",tables:[]},
      people:{label:"PEOPLE / CONNECTIONS",title:"人物與關係",desc:"聯絡人與彼此之間的關係。",tables:[["ito_contacts","created_at"],["ito_relationships","created_at"]]},
      events:{label:"EVENTS / HISTORY",title:"事件與共同經歷",desc:"已記錄的事件、參與者與發生脈絡。",tables:[["ito_events","occurred_at"]]},
      world:{label:"WORLD / CANON",title:"世界觀設定",desc:"依資料來源與設定狀態查看世界內容。",tables:[["ito_events","occurred_at"],["ito_contacts","created_at"],["ito_places","visited_at"]]},
      life:{label:"DAILY / ROUTINE",title:"生活與足跡",desc:"地點、朋友圈、收藏與日常紀錄。",tables:[["ito_places","visited_at"],["ito_social_posts","posted_at"],["ito_collections","created_at"],["ito_transactions","occurred_at"]]},
      thoughts:{label:"PRIVATE / INNER VOICE",title:"私人想法",desc:"日記與備忘錄中的私人紀錄。",tables:[["ito_journal","entry_date"],["ito_notes","updated_at"]]}
    };
    const cfg=configs[nodeKey]||configs.ito;
    target.innerHTML="<span>"+cfg.label+"</span><h4>"+cfg.title+"</h4><p>"+cfg.desc+"</p><div class='thread-dynamic-list'><span class='subtle'>正在整理關聯資料…</span></div>";
    if(!cfg.tables.length)return;
    const results=await Promise.all(cfg.tables.map(async ([table,order])=>{
      const {data,error}=await supabase.from(table).select("*").order(order,{ascending:false,nullsFirst:false}).limit(12);
      if(error){console.warn("thread node",table,error);return [];}
      return (data||[]).map(r=>({table,title:r.title||r.name||r.relationship_type||r.metric||"未命名",body:r.body||r.description||r.content||r.note||r.relationship||r.profile?.summary||"",date:r.occurred_at||r.entry_date||r.visited_at||r.posted_at||r.created_at||r.updated_at||"",tag:r.canon_status||r.category||r.event_type||r.relationship_type||""}));
    }));
    const items=results.flat().sort((a,b)=>new Date(b.date||0)-new Date(a.date||0)).slice(0,18);
    const list=target.querySelector(".thread-dynamic-list");
    list.innerHTML=items.length?items.map(r=>"<article class='thread-detail-item'><small>"+esc(r.date?new Date(r.date).toLocaleDateString("zh-TW"):"")+" · "+esc(r.tag)+"</small><strong>"+esc(r.title)+"</strong><p>"+esc(r.body)+"</p></article>").join(""):"<p class='subtle'>這個分類目前還沒有相關紀錄。</p>";
  }
  function bind(){
    document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&!$("homeScreen").classList.contains("hidden")&&!$("appView").classList.contains("hidden"))refreshBadges();});
    document.querySelectorAll("[data-app]").forEach(b=>b.addEventListener("click",()=>openApp(b.dataset.app)));
    initPet($("pet"));
    $("appPages").addEventListener("pointerdown",e=>{touchX=e.clientX;touchY=e.clientY;});
    $("appPages").addEventListener("pointerup",e=>{const dx=e.clientX-touchX,dy=e.clientY-touchY;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy))setPage(homePage+(dx<0?1:-1));});
    $("openFilter").addEventListener("click",openFilterSheet);
    $("filterSheet").addEventListener("click",e=>{
      if(e.target.closest("[data-fs-close]")){closeFilterSheet();return;}
      const chip=e.target.closest("[data-df]");if(chip){$("appDateFilter").value=quickDate(chip.dataset.df);applyFilters();return;}
      if(e.target.closest("#clearAppDate")){$("appDateFilter").value="";applyFilters();return;}
      if(e.target.closest("#fsReset")){$("fsKeyword").value="";$("appDateFilter").value="";applyFilters();}
    });
    $("fsKeyword").addEventListener("input",applyFilters);
    $("appDateFilter").addEventListener("input",applyFilters);
    $("fsKeyword").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();closeFilterSheet();}});
    document.addEventListener("keydown",e=>{if(e.key==="Escape")closeFilterSheet();});
    let sheetY=null;
    $("filterSheet").querySelector(".fs-panel").addEventListener("pointerdown",e=>{sheetY=e.target.closest(".fs-grab,.fs-head")?e.clientY:null;});
    $("filterSheet").querySelector(".fs-panel").addEventListener("pointerup",e=>{if(sheetY!==null&&e.clientY-sheetY>60)closeFilterSheet();sheetY=null;});
    attachEdgeSwipeBack($("appView"),()=>{if($("appWindow").classList.contains("hidden"))return;if($("filterSheet").dataset.open==="true"){closeFilterSheet();return;}const room=document.querySelector(".chat-room-back");if(room)room.click();else showHome();});
    $("backHome").addEventListener("click",showHome);$("signinTab").addEventListener("click",()=>authMode("signin"));$("signupTab").addEventListener("click",()=>authMode("signup"));$("authForm").addEventListener("submit",handleAuth);
    let pullStartY=0,pullStartX=0;
    $("appView").addEventListener("pointerdown",e=>{pullStartY=e.clientY;pullStartX=e.clientX;});
    $("appView").addEventListener("pointerup",e=>{const dy=e.clientY-pullStartY,dx=e.clientX-pullStartX;if($("appWindow").classList.contains("hidden")&&pullStartY<window.innerHeight*.42&&dy>65&&Math.abs(dy)>Math.abs(dx))showSystemSearch();});
    $("openSearch").addEventListener("click",showSystemSearch);
    $("openBrightness").addEventListener("click",showBrightness);
    $("closeBrightness").addEventListener("click",hideBrightness);
    $("brightnessSlider").addEventListener("input",e=>setScreenBrightness(e.target.value));
    $("brightnessPanel").addEventListener("pointerdown",e=>e.stopPropagation());
    $("closeSearch").addEventListener("click",hideSystemSearch);
    $("systemSearchInput").addEventListener("input",e=>runSystemSearch(e.target.value));
    $("searchOverlay").addEventListener("click",e=>{const term=e.target.closest("[data-search-term]");if(term){$("systemSearchInput").value=term.dataset.searchTerm;runSystemSearch(term.dataset.searchTerm);return;}const result=e.target.closest("[data-result-app]");if(result){hideSystemSearch();openApp(result.dataset.resultApp);}});
    $("appWindowContent").addEventListener("click",e=>{
      const month=e.target.closest("[data-calendar-month]");if(month){const current=new Date(selectedCalendarDate+"T12:00:00");const nextMonth=new Date(current.getFullYear(),current.getMonth()+Number(month.dataset.calendarMonth),1);const day=Math.min(current.getDate(),new Date(nextMonth.getFullYear(),nextMonth.getMonth()+1,0).getDate());selectedCalendarDate=calendarDateKey(new Date(nextMonth.getFullYear(),nextMonth.getMonth(),day));renderCalendar($("appWindowContent"));return;}
      const day=e.target.closest("[data-calendar-date]");if(day){selectedCalendarDate=day.dataset.calendarDate;renderCalendar($("appWindowContent"));return;}
      const like=e.target.closest(".social-actions span");if(like){like.classList.toggle("liked");like.textContent=like.classList.contains("liked")?"♥ 已喜歡":"♡ 喜歡";return;}
      const prev=e.target.closest(".music-prev"),next=e.target.closest(".music-next"),track=e.target.closest("[data-music-index]");
      if(prev||next||track){const count=data.music.length;musicIndex=track?Number(track.dataset.musicIndex):(musicIndex+(next?1:count-1))%count;renderMusic($("appWindowContent"));return;}
      const play=e.target.closest(".play-button");if(play){const paused=play.dataset.paused==="true";play.dataset.paused=String(!paused);play.innerHTML=paused?'<i data-lucide="pause"></i>':'<i data-lucide="play"></i>';renderLucide();return;}
      const project=e.target.closest("[data-work-project]");if(project){openProjectDetail(project.dataset.workProject);return;}
      const chat=e.target.closest("[data-chat-key]");if(chat){openChatConversation(chat.dataset.chatKey);return;}
      if(e.target.closest(".chat-room-back")){const room=e.target.closest(".chat-room-view");room?.remove();targetChatListVisible();return;}
      const threadNode=e.target.closest("[data-thread-node]");
      if(threadNode){
        document.querySelectorAll("[data-thread-node]").forEach(n=>n.classList.toggle("selected",n===threadNode));loadThreadNode(threadNode.dataset.threadNode);return;
      }


    });
    $("signout").addEventListener("click",async()=>{await supabase.auth.signOut();await enterApp(null);});
  }
    async function init(){
    updateClock();setInterval(updateClock,15000);bind();renderLucide();new MutationObserver(()=>applyFilters()).observe($("appWindowContent"),{childList:true});try{setScreenBrightness(localStorage.getItem("ito-os:brightness")||100);}catch(e){setScreenBrightness(100);}authMode("signin");
    if(!configured){showView("auth");notice("尚未設定 Supabase 連線，請檢查 config.js。");return;}
    if(!window.supabase?.createClient){showView("auth");notice("Supabase SDK 載入失敗，請檢查網路連線。");return;}
    supabase=window.supabase.createClient(config.SUPABASE_URL,config.SUPABASE_PUBLISHABLE_KEY);attachDataApi();showView("auth");notice("正在確認登入狀態…");
    try{const {data,error}=await supabase.auth.getSession();if(error)notice("登入狀態讀取失敗："+error.message);await enterApp(data?.session||null);}catch(e){showView("auth");notice("連線初始化失敗："+(e?.message||"請重新整理頁面"));}
  }
  document.addEventListener("DOMContentLoaded",init);
})();