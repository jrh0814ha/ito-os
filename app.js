import { initTheme } from "./js/theme.js?v=3";
import { attachEdgeSwipeBack } from "./js/nav.js?v=3";
import { initPet } from "./js/pet.js?v=3";
import { formatBadgeCount } from "./js/lib/badge-format.js?v=3";
import { renderPhotos } from "./js/apps/photos.js?v=65";
import { renderMessages } from "./js/apps/messages.js?v=62";
import { renderSocial } from "./js/apps/social.js?v=71";
import { renderPhone } from "./js/apps/phone.js?v=61";
import { renderWallet } from "./js/apps/wallet.js?v=61";
import { renderNotes } from "./js/apps/notes.js?v=61";
import { renderJournal } from "./js/apps/journal.js?v=61";
import { renderCalendar as renderCalendarApp } from "./js/apps/calendar.js?v=81";
import { renderMusic as renderMusicApp } from "./js/apps/music.js?v=61";
import { renderHealth as renderHealthApp } from "./js/apps/health.js?v=61";
import { renderPlaces as renderPlacesApp } from "./js/apps/places.js?v=71";
import { renderWork as renderWorkApp } from "./js/apps/work.js?v=61";
import { renderCollection as renderCollectionApp } from "./js/apps/collection.js?v=61";
import { renderTimeline as renderTimelineApp } from "./js/apps/timeline.js?v=61";
import { renderThread as renderThreadApp } from "./js/apps/thread.js?v=72";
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
  const data = {messages:[],contacts:[],social:[],journal:[],calendar:[],work:[],notes:[],health:[],collection:[],places:[],wallet:[],phone:[],music:[],thread:[]};
  const timeline = [];
  const apiTables=new Set(["ito_contacts","ito_events","ito_messages","ito_journal","ito_media","ito_records","ito_projects","ito_notes","ito_social_posts","ito_transactions","ito_call_logs","ito_playlists","ito_tracks","ito_collections","ito_places","ito_health_logs","ito_relationships","ito_sync_logs","ito_profiles","ito_social_likes","ito_social_comments"]);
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
    work:{table:"ito_projects"},notes:{table:"ito_notes"},journal:{table:"ito_journal"},social:{table:"ito_social_posts",also:["ito_social_comments"]},thread:{table:"ito_relationships"},
    wallet:{table:"ito_transactions"},collection:{table:"ito_collections"},places:{table:"ito_places"},music:{table:"ito_tracks"},health:{table:"ito_health_logs"},
    phone:{table:"ito_call_logs"},messages:{table:"ito_messages"},photos:{table:"ito_media"},
    calendar:{table:"ito_events",filter:q=>q.in("event_type",["appointment","reminder","schedule"])},
    timeline:{table:"ito_events",filter:q=>q.not("event_type","in",'("project_update","project_maintenance","design_decision","system_constraint","appointment","reminder","schedule")')}
  };
  const openedSince=new Set();
  const MIGRATED_APPS=new Set(["photos","messages","social","phone","wallet","notes","journal","calendar","music","health","places","work","collection","timeline","thread"]);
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
        const extra=(src.also||[]).map(t=>supabase.from(t).select("id",{count:"exact",head:true}).gt("created_at",seen.get(key)));
        const results=await Promise.all([query,...extra]);
        const countError=results.find(r=>r.error)?.error;
        if(countError){console.warn("badge count",key,countError);return;}
        const count=results.reduce((s,r)=>s+(r.count||0),0);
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
  function openApp(key){
    $("appWindow").querySelectorAll(".app-chrome,.ph-chrome").forEach(el=>el.remove());currentApp=key;saveView(key);markAppSeen(key);const win=$("appWindow");win.dataset.app=key;win.dataset.legacy=MIGRATED_APPS.has(key)?"":"1";resetFilters();$("homeScreen").classList.add("hidden");$("appWindow").classList.remove("hidden");$("appWindowTitle").textContent=names[key]||"APP";const target=$("appWindowContent");
    if(key==="settings"){target.innerHTML='<div class="settings-card"><p class="eyebrow">DEVICE INFORMATION</p><h3>ITO · PRIVATE DEVICE</h3><p>帳號：'+esc(currentSession?.user?.email||"")+'</p><p>資料來源：Supabase 私人資料庫</p><p>版本：ITO OS 0.6</p></div>';return;}
    if(key==="photos"){target.innerHTML="";loadPhotos(target);return;}
    if(key==="timeline"){target.innerHTML="";loadModern("timeline",target,renderTimelineApp,200);return;}
    if(key==="journal"){target.innerHTML="";loadModern("journal",target,renderJournal,200);return;}
    if(key==="messages"){target.innerHTML="";loadModern("messages",target,renderMessages,300);return;}
    if(key==="social"){target.innerHTML="";loadModern("social",target,renderSocial,50);return;}
    if(key==="calendar"){target.innerHTML="";loadModern("calendar",target,renderCalendarApp,300);return;}
    if(key==="work"){target.innerHTML="";loadModern("work",target,renderWorkApp,100);return;}
    if(key==="wallet"){target.innerHTML="";loadModern("wallet",target,renderWallet,300);return;}
    if(key==="phone"){target.innerHTML="";loadModern("phone",target,renderPhone,100);return;}
    if(key==="music"){target.innerHTML="";loadModern("music",target,renderMusicApp,200);return;}
    if(key==="collection"){target.innerHTML="";loadModern("collection",target,renderCollectionApp,100);return;}
    if(key==="notes"){target.innerHTML="";loadModern("notes",target,renderNotes,200);return;}
    if(key==="health"){target.innerHTML="";loadModern("health",target,renderHealthApp,100);return;}
    if(key==="places"){target.innerHTML="";loadModern("places",target,renderPlacesApp,100);return;}

    if(key==="thread"){target.innerHTML="";loadModern("thread",target,renderThreadApp,100);return;}
    target.innerHTML='<p class="ap-empty">這個 App 還沒有內容。</p>';
  }
  function quickDate(kind){const d=new Date();if(kind==="yesterday")d.setDate(d.getDate()-1);return calendarDateKey(d);}
  function applyFilters(){
    const root=$("appWindowContent");if(!root||currentApp==="calendar")return;
    const keyword=($("fsKeyword").value||"").trim().toLowerCase(),value=$("appDateFilter").value||"",q=value?value.split("-"):[];
    const dates=q.length?[value,q[1]+"/"+q[2],q[1]+"/"+Number(q[2]),q[1]+"月"+Number(q[2])+"日",q[1]+"-"+q[2]]:[];
    let shown=0;
    root.querySelectorAll("article").forEach(el=>{const text=el.textContent||"";el.hidden=!((!keyword||text.toLowerCase().includes(keyword))&&(!value||(el.dataset.date?el.dataset.date===value:dates.some(x=>text.includes(x)))));if(!el.hidden)shown++;});
    root.querySelectorAll("[data-filter-group]").forEach(g=>{g.hidden=![...g.querySelectorAll("article")].some(a=>!a.hidden);});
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
  const dateText=v=>{if(!v)return "";const d=new Date(v);return Number.isNaN(d.getTime())?String(v):d.toLocaleString("zh-TW",{month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hour12:false});};
  const REMOTE_SPECS={messages:["ito_messages","*","sent_at"],journal:["ito_journal","*","entry_date"],contacts:["ito_contacts","*","created_at"],calendar:["ito_events","*","occurred_at"],timeline:["ito_events","*","occurred_at"],work:["ito_projects","*","updated_at"],notes:["ito_notes","*","updated_at"],health:["ito_health_logs","*","measured_at"],collection:["ito_collections","*","created_at"],places:["ito_places","*","visited_at"],social:["ito_social_posts","*","posted_at"],wallet:["ito_transactions","*","occurred_at"],phone:["ito_call_logs","*","started_at"],music:["ito_tracks","*,playlist:ito_playlists(title)","track_order"],thread:["ito_relationships","*","created_at"],profile:["ito_profiles","*","updated_at"],social_likes:["ito_social_likes","*","created_at"],social_comments:["ito_social_comments","*","commented_at"]};
  async function fetchRemoteRows(key,limit=50){
    const spec=REMOTE_SPECS[key];if(!spec)return {rows:null,error:null};
    let query=supabase.from(spec[0]).select(spec[1]).order(spec[2],{ascending:false,nullsFirst:false}).limit(limit);
    if(key==="calendar")query=query.in("event_type",["appointment","reminder","schedule"]);
    if(key==="timeline")query=query.not("event_type","in",'("project_update","project_maintenance","design_decision","system_constraint","appointment","reminder","schedule")');
    if(key==="music")query=query.order("track_order",{ascending:true});
    if(key==="thread")query=query.order("created_at",{ascending:false});
    const {data:rows,error}=await query;
    return {rows,error};
  }
  function mapRemote(key,rows){
    return rows.map(r=>{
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
  }
  async function loadModern(key,target,render,limit=50){
    if(!supabase||!currentSession){target.innerHTML='<p class="ap-empty">尚未連接資料庫。</p>';return;}
    try{
      const {rows,error}=await fetchRemoteRows(key,limit);
      if(currentApp!==key)return;
      if(error){console.warn("ITO data API",key,error);target.innerHTML='<p class="ap-empty">資料讀取失敗，請稍後重試。</p>';return;}
      const items=mapRemote(key,rows||[]);
      data[key]=items;
      render(target,items,{now:new Date(),db:supabase,userId:currentSession.user.id,fetch:async(k,n=100)=>{const r=await fetchRemoteRows(k,n);return mapRemote(k,r.rows||[]);}});
    }catch(e){console.warn("modern app",key,e);}
  }
  async function loadPhotos(target){
    if(!supabase||!currentSession){target.innerHTML='<p class="ph-empty">尚未連接資料庫。</p>';return;}
    try{
      const {data:rows,error}=await supabase.from("ito_media").select("id,caption,taken_at,created_at,album,data_base64,mime_type,file_name,metadata").order("taken_at",{ascending:false,nullsFirst:false}).limit(120);
      if(currentApp!=="photos")return;
      if(error){console.warn("photos",error);target.innerHTML='<p class="ph-empty">資料讀取失敗，請稍後重試。</p>';return;}
      renderPhotos(target,rows||[]);
    }catch(e){console.warn("photos",e);}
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
    attachEdgeSwipeBack($("appView"),()=>{if($("appWindow").classList.contains("hidden"))return;if($("filterSheet").dataset.open==="true"){closeFilterSheet();return;}const thBack=document.querySelector(".th-sheet[data-open=\"true\"] .th-back:not([hidden])");if(thBack){thBack.click();return;}const thSheet=document.querySelector(".th-sheet[data-open=\"true\"] [data-th-close]");if(thSheet){thSheet.click();return;}const viewer=document.querySelector(".ph-viewer.open .ph-close");if(viewer){viewer.click();return;}const inner=document.querySelector("#appWindowContent .ap-back, #appWindowContent .ph-back:not([hidden])");if(inner){inner.click();return;}const room=document.querySelector(".chat-room-back");if(room)room.click();else showHome();});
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