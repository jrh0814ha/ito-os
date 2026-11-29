(() => {
  const $ = (id) => document.getElementById(id);
  const config = window.ITO_CONFIG;
  const configured = config && config.SUPABASE_URL && config.SUPABASE_PUBLISHABLE_KEY &&
    !config.SUPABASE_URL.includes("YOUR_PROJECT") && !config.SUPABASE_PUBLISHABLE_KEY.includes("your_key");
  const statusLabels = { established_canon:"既定設定", confirmed_in_chat:"對話確認", fictional_extension:"劇情延伸", draft:"草稿" };
  let supabase, authMode = "signin", currentSession = null, busy = false;
  function message(id, text) { const el=$(id); el.textContent=text; el.classList.toggle("hidden",!text); }
  function setBusy(value) { busy=value; $("authSubmit").disabled=value; }
  function updateClock() {
    const now=new Date(), time=now.toLocaleTimeString("zh-TW",{hour:"2-digit",minute:"2-digit",hour12:false});
    const date=now.toLocaleDateString("zh-TW",{month:"long",day:"numeric",weekday:"long"});
    $("clock").innerHTML=time+" <small>"+date+"</small>";
    if ($("homeClock")) $("homeClock").textContent=time;
    if ($("homeDay")) $("homeDay").textContent=date;
    if ($("phoneDate")) $("phoneDate").textContent=date;
  }
  function showView(view) { $("authView").classList.toggle("hidden",view!=="auth"); $("appView").classList.toggle("hidden",view!=="app"); }
  function setAuthMode(mode) {
    authMode = mode === "signup" ? "signup" : "signin";
    const signingUp = authMode === "signup";
    $("signinTab").classList.toggle("selected", !signingUp);
    $("signupTab").classList.toggle("selected", signingUp);
    $("signinTab").setAttribute("aria-pressed", String(!signingUp));
    $("signupTab").setAttribute("aria-pressed", String(signingUp));
    $("authSubmit").textContent = signingUp ? "建立帳號" : "登入 ITO OS";
    $("authSubmit").dataset.mode = authMode;
    $("password").autocomplete = signingUp ? "new-password" : "current-password";
    message("authMessage", signingUp ? "建立新帳號：請輸入 Email 與至少 8 個字元的密碼。" : "");
  }
  async function handleAuth(e) {
    e.preventDefault();
    if (busy) return;
    if (!supabase) { message("authMessage", "登入服務尚未就緒，請重新整理頁面。"); return; }
    const mode = $("authSubmit").dataset.mode || authMode;
    const email = $("email").value.trim();
    const password = $("password").value;
    if (!email || password.length < 8) {
      message("authMessage", "請確認 Email 格式正確，密碼至少需要 8 個字元。");
      return;
    }
    setBusy(true);
    message("authMessage", mode === "signup" ? "正在建立帳號…" : "正在登入…");
    try {
      const { data, error } = mode === "signup"
        ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.href.split("#")[0].split("?")[0] } })
        : await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        message("authMessage", error.message);
        return;
      }
      if (mode === "signup") {
        if (data.session) {
          message("authMessage", "帳號建立成功，正在載入 ITO OS…");
          await enterApp(data.session);
        } else {
          setAuthMode("signin");
          message("authMessage", "帳號已建立。請到信箱點確認連結，再回來登入。");
        }
        return;
      }
      if (!data.session) {
        message("authMessage", "登入未建立有效 Session。請確認 Email 已完成驗證。");
        return;
      }
      message("authMessage", "登入成功，正在載入 ITO OS…");
      await enterApp(data.session);
    } catch (error) {
      showView("auth");
      message("authMessage", "登入／註冊流程發生錯誤：" + (error?.message || "請稍後重試。"));
    } finally {
      setBusy(false);
    }
  }
  async function loadEvents() {
    message("appMessage",""); $("eventList").innerHTML=""; $("emptyState").classList.add("hidden");
    const {data,error}=await supabase.from("ito_events").select("id,title,body,event_type,occurred_at,canon_status,source").order("occurred_at",{ascending:false}).limit(50);
    if(error){message("appMessage","讀取時間線失敗："+error.message);return;}
    $("recordCount").textContent=(data.length)+" RECORDS";
    if(!data.length){$("emptyState").classList.remove("hidden");return;}
    $("eventList").innerHTML=data.map(item=>{
      const date=new Date(item.occurred_at).toLocaleString("zh-TW",{month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hour12:false});
      const title=escapeHtml(item.title), body=item.body?'<p>'+escapeHtml(item.body)+'</p>':"";
      return '<article class="timeline-item"><time>'+date+'</time><div><div class="event-heading"><h3>'+title+'</h3><span class="canon-tag">'+(statusLabels[item.canon_status]||"未分類")+'</span></div>'+body+'<small>'+escapeHtml((item.event_type||"").toUpperCase())+' · '+escapeHtml(item.source||"")+'</small></div></article>';
    }).join("");
  }
  function escapeHtml(value) { return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  async function enterApp(session) {
    currentSession=session; if(!session){showView("auth");$("userEmail").textContent="";return;}
    showView("app"); $("userEmail").textContent=session.user.email||""; showHome();

  }
  const appNames = {calendar:"行事曆",messages:"訊息",journal:"日記",photos:"相簿",contacts:"聯絡人",timeline:"生活時間線",work:"工作",notes:"備忘錄",health:"健康",collection:"收藏",places:"足跡",settings:"設定"};
  let homePage=0, touchStartX=0, touchStartY=0;
  function showHome() { $("appWindow").classList.add("hidden"); $("homeScreen").classList.remove("hidden"); }
  async function openApp(key) {
    $("homeScreen").classList.add("hidden"); $("appWindow").classList.remove("hidden");
    $("appWindowTitle").textContent=appNames[key]||"APP";
    const target=$("appWindowContent"); target.innerHTML='<div class="app-placeholder">正在讀取資料…</div>';
    const specs={
      calendar:{table:"ito_events",select:"id,title,body,occurred_at,event_type",order:"occurred_at"},
      timeline:{table:"ito_events",select:"id,title,body,occurred_at,event_type,canon_status",order:"occurred_at"},
      messages:{table:"ito_messages",select:"id,sender_name,recipient_name,content,sent_at",order:"sent_at"},
      journal:{table:"ito_journal",select:"id,title,content,entry_date,mood",order:"entry_date"},
      contacts:{table:"ito_contacts",select:"id,name,relationship",order:"name"},
      photos:{table:"ito_media",select:"id,caption,taken_at,album,storage_path,data_base64,mime_type,file_name",order:"taken_at"},
      work:{table:"ito_records",select:"id,title,content,occurred_at,module",order:"occurred_at"},
      notes:{table:"ito_records",select:"id,title,content,occurred_at,module",order:"occurred_at"},
      health:{table:"ito_records",select:"id,title,content,occurred_at,module",order:"occurred_at"},
      collection:{table:"ito_records",select:"id,title,content,occurred_at,module",order:"occurred_at"},
      places:{table:"ito_records",select:"id,title,content,occurred_at,module",order:"occurred_at"}
    };
    if(key==="settings") {
      target.innerHTML='<div class="app-placeholder"><strong>ITO OS 設定</strong><p>私人裝置 · 僅供檢視</p><p>登入帳號：'+escapeHtml(currentSession?.user?.email||"")+'</p><p>圖片儲存：Base64（R2 預留）</p></div>'; return;
    }
    const spec=specs[key];
    if(!spec){target.innerHTML='<div class="app-placeholder">這個 APP 尚未啟用。</div>';return;}
    try {
      let query=supabase.from(spec.table).select(spec.select).order(spec.order,{ascending:false}).limit(50);
      if(["work","notes","health","collection","places"].includes(key)) query=query.eq("module",key);
      const {data,error}=await query;
      if(error) throw error;
      if(!data?.length){target.innerHTML='<div class="app-placeholder">目前還沒有紀錄。<br>此 APP 由 ITO OS 系統端維護，這裡只提供檢視。</div>';return;}
      if(key==="photos") {
        target.innerHTML=data.map(row=>{
          const title=row.caption||row.file_name||row.album||"未命名圖片";
          const image=row.data_base64&&row.mime_type?'<img class="media-thumb" src="data:'+escapeHtml(row.mime_type)+';base64,'+row.data_base64+'" alt="'+escapeHtml(title)+'">':'<div class="media-placeholder">▧</div>';
          return '<article class="media-card">'+image+'<strong>'+escapeHtml(title)+'</strong></article>';
        }).join("");
        return;
      }
      target.innerHTML=data.map(row=>{
        const title=row.title||row.name||row.caption||row.sender_name||"未命名紀錄";
        const body=row.body||row.content||row.relationship||row.album||"";
        const date=row.occurred_at||row.sent_at||row.entry_date||row.taken_at||"";
        const stamp=date?new Date(date).toLocaleString("zh-TW",{month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"}):"";
        return '<article class="app-data-row"><strong>'+escapeHtml(title)+'</strong>'+(body?'<p>'+escapeHtml(typeof body==="object"?JSON.stringify(body):body)+'</p>':"")+'<small>'+escapeHtml(stamp)+(row.event_type?" · "+escapeHtml(row.event_type):"")+'</small></article>';
      }).join("");
    } catch(error) { target.innerHTML='<div class="app-placeholder">讀取失敗：'+escapeHtml(error.message||"未知錯誤")+'</div>'; }
  }
  function setHomePage(page) {
    homePage=Math.max(0,Math.min(1,page)); $("appPages").dataset.active=String(homePage);
    document.querySelectorAll(".page-dots span").forEach((dot,i)=>dot.classList.toggle("active",i===homePage));
  }
  function bindLauncher() {
    document.querySelectorAll("[data-app]").forEach(button=>button.addEventListener("click",()=>openApp(button.dataset.app)));
    $("backHome").addEventListener("click",showHome);
    $("appPages").addEventListener("touchstart",e=>{touchStartX=e.changedTouches[0].clientX;touchStartY=e.changedTouches[0].clientY;},{passive:true});
    $("appPages").addEventListener("touchend",e=>{
      const dx=e.changedTouches[0].clientX-touchStartX,dy=e.changedTouches[0].clientY-touchStartY;
      if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)) setHomePage(homePage+(dx<0?1:-1));
    },{passive:true});
    $("appPages").addEventListener("pointerdown",e=>{touchStartX=e.clientX;touchStartY=e.clientY;});
    $("appPages").addEventListener("pointerup",e=>{
      const dx=e.clientX-touchStartX,dy=e.clientY-touchStartY;
      if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)) setHomePage(homePage+(dx<0?1:-1));
    });
  }
  async function init() {
    updateClock(); setInterval(updateClock,15000);
    // Delegate tab clicks from the tab bar so taps on mobile always switch modes.
    $("signinTab").addEventListener("click", () => setAuthMode("signin"));
    $("signupTab").addEventListener("click", () => setAuthMode("signup"));
    $("authSubmit").dataset.mode = "signin";
    setAuthMode("signin");
    $("authForm").addEventListener("submit",handleAuth); bindLauncher();
    $("signout").addEventListener("click",async()=>{ await supabase.auth.signOut(); await enterApp(null); });
    if(!configured){showView("auth");$("authView").innerHTML='<div class="brand-mark">◎</div><p class="eyebrow">CONFIGURATION REQUIRED</p><h1>尚未設定資料庫連線</h1><p class="intro">請複製 config.example.js 為 config.js，填入 Supabase Project URL 與 Publishable Key。</p>';return;}
    if(!window.supabase?.createClient){showView("auth");message("authMessage","Supabase SDK 載入失敗，請檢查網路連線。");return;}
    supabase = window.supabase.createClient(config.SUPABASE_URL, config.SUPABASE_PUBLISHABLE_KEY);
    // Show a usable screen immediately; session restoration must never leave a blank page.
    showView("auth");
    message("authMessage","正在確認登入狀態…");
    try {
      const {data,error}=await supabase.auth.getSession();
      if(error) message("authMessage","登入狀態讀取失敗："+error.message);
      await enterApp(data?.session || null);
    } catch(error) {
      showView("auth");
      message("authMessage","連線初始化失敗："+(error?.message || "請重新整理頁面"));
    }
  }
  document.addEventListener("DOMContentLoaded",init);
})();