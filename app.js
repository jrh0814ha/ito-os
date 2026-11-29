(() => {
  const $ = (id) => document.getElementById(id);
  const config = window.ITO_CONFIG;
  const configured = config && config.SUPABASE_URL && config.SUPABASE_PUBLISHABLE_KEY &&
    !config.SUPABASE_URL.includes("YOUR_PROJECT") && !config.SUPABASE_PUBLISHABLE_KEY.includes("your_key");
  const statusLabels = { established_canon:"既定設定", confirmed_in_chat:"對話確認", fictional_extension:"劇情延伸", draft:"草稿" };
  let supabase, authMode = "signin", currentSession = null, busy = false;
  function message(id, text) { const el=$(id); el.textContent=text; el.classList.toggle("hidden",!text); }
  function setBusy(value) { busy=value; $("authSubmit").disabled=value; $("saveEvent").disabled=value; }
  function updateClock() {
    const now=new Date(), time=now.toLocaleTimeString("zh-TW",{hour:"2-digit",minute:"2-digit",hour12:false});
    const date=now.toLocaleDateString("zh-TW",{month:"long",day:"numeric",weekday:"long"});
    $("clock").innerHTML=time+" <small>"+date+"</small>"; $("heroTime").textContent=time;
    $("today").textContent=date; $("heroDate").textContent=date.toUpperCase(); $("heroDay").textContent=date;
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
    currentSession=session; if(!session){showView("auth");$("userEmail").textContent="";$("eventList").innerHTML="";return;}
    showView("app"); $("userEmail").textContent=session.user.email||"";
    try {
      const {error:profileError}=await supabase.from("ito_profiles").upsert(
        {owner_id:session.user.id,display_name:"ITO"},
        {onConflict:"owner_id",ignoreDuplicates:true}
      );
      if(profileError) message("appMessage","建立角色資料失敗："+profileError.message);
      await loadEvents();
    } catch (error) {
      message("appMessage","載入資料失敗："+(error?.message || "請重新整理頁面"));
    }
  }
  async function addEvent(e) {
    e.preventDefault(); if(busy||!currentSession)return;
    const title=$("eventTitle").value.trim(); if(!title)return;
    setBusy(true); message("appMessage","");
    const {error}=await supabase.from("ito_events").insert({
      owner_id:currentSession.user.id,title,body:$("eventBody").value.trim()||null,event_type:$("eventType").value,
      occurred_at:new Date().toISOString(),canon_status:$("canonStatus").value,source:"ito_os_web"
    });
    if(error) message("appMessage","儲存失敗："+error.message);
    else { $("composer").reset(); $("composer").classList.add("hidden"); message("appMessage","紀錄已儲存。"); await loadEvents(); }
    setBusy(false);
  }
  async function init() {
    updateClock(); setInterval(updateClock,15000);
    // Delegate tab clicks from the tab bar so taps on mobile always switch modes.
    $("signinTab").addEventListener("click", () => setAuthMode("signin"));
    $("signupTab").addEventListener("click", () => setAuthMode("signup"));
    $("authSubmit").dataset.mode = "signin";
    setAuthMode("signin");
    $("authForm").addEventListener("submit",handleAuth); $("composer").addEventListener("submit",addEvent);
    $("toggleComposer").addEventListener("click",()=>$("composer").classList.toggle("hidden"));
    $("cancelComposer").addEventListener("click",()=>$("composer").classList.add("hidden"));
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