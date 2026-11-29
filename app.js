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
  const names = {calendar:"行事曆",messages:"訊息",journal:"日記",photos:"相簿",contacts:"通訊錄",timeline:"生活時間線",work:"工作台",notes:"備忘錄",health:"狀態",collection:"收藏",places:"足跡",settings:"設定",social:"朋友圈",wallet:"錢包",phone:"通話紀錄",music:"音樂",search:"全機搜尋",thread:"絲線"};
  const canon = {established_canon:"既定設定",confirmed_in_chat:"共同經歷",fictional_extension:"生活補完",draft:"草稿"};
  const data = {
    messages:[
      {date:"11/30 00:18",title:"ITO ↔ 自己",body:"把手機首頁重新整理了一遍。這次不想只留下和她有關的東西。",tag:"私人備忘"},
      {date:"11/28 22:41",title:"小群組｜週末生存會議",body:"阿澤：週六照舊？\n予川：看天氣。\n阿澤：你每次都這樣講。\n予川：那你每次都問。",tag:"群組 · 3 人"},
      {date:"11/27 20:06",title:"與她",body:"她最後選了白色。說真的，這個決定比前面那些選擇題快多了。",tag:"共同經歷"},
      {date:"11/25 23:12",title:"阿澤",body:"你最近是不是又熬夜？\n我：沒有。\n阿澤：你回訊息的時間就是證據。",tag:"好友"}
    ],
    contacts:[
      {title:"周予川",body:"本人 · ITO 的現實身份設定\n備註：不喜歡無效社交，習慣把事情先整理好再開口。",tag:"我的名片"},
      {title:"阿澤",body:"朋友｜大學時期認識\n職業：影像剪輯\n備註：嘴很快，記性也很好。",tag:"好友"},
      {title:"林知夏",body:"朋友｜獨立書店工作\n備註：會交換書單，偶爾一起吃飯。",tag:"朋友"},
      {title:"她",body:"重要聯絡人\n備註：共同經歷、對話與尚未說出口的話。",tag:"置頂"}
    ],
    social:[
      {date:"11/29 18:42",title:"阿澤｜限時動態",body:"剪片剪到忘記吃飯。今天的晚餐是便利商店微波義大利麵。",tag:"朋友動態"},
      {date:"11/26 21:10",title:"知夏｜貼文",body:"最近讀完一本很慢的小說。不是每件事都需要立刻有答案。",tag:"朋友動態"},
      {date:"11/23 16:08",title:"ITO｜私人動態（僅自己）",body:"把桌面清空了。空間變大之後，腦袋也安靜一點。",tag:"私人"}
    ],
    journal:[
      {date:"11/30",title:"十一月最後一天",body:"整理手機。發現自己留下了很多事情的紀錄，卻很少記下沒有發生什麼事的日子。也許平靜本身就值得留一格。",tag:"夜間"},
      {date:"11/18",title:"把工作和生活分開",body:"今天把幾個卡住的問題拆成小步驟。不是每件事都需要靠意志力硬撐。",tag:"日常"},
      {date:"11/12",title:"晚餐後",body:"和朋友吃飯，聊了工作、租屋和最近看的書。回家路上買了無糖茶。",tag:"生活補完"},
      {date:"11/05",title:"散步",body:"沒有戴耳機。走到河邊又折返。腦袋裡那些吵雜的東西終於小聲一點。",tag:"生活補完"}
    ],
    calendar:[
      {date:"11/30 · 21:30",title:"整理十一月紀錄",body:"整理訊息、照片、待辦與生活事件。",tag:"個人"},
      {date:"12/01 · 10:00",title:"專案週會",body:"確認本週開發項目與交付風險。",tag:"工作"},
      {date:"12/03 · 19:30",title:"和阿澤吃飯",body:"地點未定，先保留時間。",tag:"私人"},
      {date:"12/06 · 14:00",title:"書店補貨",body:"去知夏工作的書店看看新書。",tag:"私人"}
    ],
    work:[
      {date:"11/30",title:"ITO OS｜私人裝置介面",body:"重新整理手機首頁、應用程式入口與資料呈現。目標是讓生活紀錄看起來像真正使用過的裝置，而不是空資料表。",tag:"進行中"},
      {date:"11/21",title:"資料一致性檢查",body:"將既定設定、共同經歷、生活補完與草稿分開標記，避免推測覆蓋已知事件。",tag:"系統設計"},
      {date:"11/14",title:"工作流整理",body:"拆解問題、確認依賴、留下可追蹤的決策紀錄。",tag:"開發"}
    ],
    notes:[
      {date:"PINNED",title:"不要把推測當成記憶",body:"既定設定：已確認的世界觀與人物關係。\n共同經歷：對話中實際發生的事。\n生活補完：合理創作的日常，必須清楚標記。\n草稿：尚未確認的想法。",tag:"置頂"},
      {date:"11/20",title:"想看的展",body:"攝影展、建築展。找一天不趕時間的下午。",tag:"清單"},
      {date:"11/09",title:"買東西前先想一天",body:"避免因為深夜滑手機而買下第三個其實很像的收納盒。",tag:"提醒"}
    ],
    health:[
      {date:"11/30",title:"今日狀態",body:"睡眠：待補\n精神：普通\n活動：散步／伸展\n備註：連續工作太久時記得離開螢幕。",tag:"自我照顧"},
      {date:"11/24",title:"肩頸放鬆",body:"久坐後做肩頸活動，避免整晚維持同一姿勢。",tag:"提醒"}
    ],
    collection:[
      {date:"BOOK 014",title:"《人間失格》",body:"太宰治｜讀完後想再看一次的書。",tag:"書籍"},
      {date:"FILM 008",title:"花樣年華",body:"王家衛｜光線、留白與沒有說完的話。",tag:"電影"},
      {date:"OBJECT 021",title:"老式銀色打火機",body:"沒有抽菸習慣，只是喜歡機械結構和金屬磨損的痕跡。",tag:"物件"},
      {date:"SOUND 003",title:"雨落在窗台",body:"環境音收藏，適合深夜整理思緒。",tag:"聲音"}
    ],
    places:[
      {date:"11/12",title:"巷口小餐館",body:"和朋友吃晚餐。桌子很小，聊天倒是很久。",tag:"高雄 · 生活補完"},
      {date:"11/05",title:"河岸步道",body:"夜間散步，沒有特別目的地。",tag:"高雄 · 生活補完"},
      {date:"10/30",title:"獨立書店",body:"買了一本原本只打算翻幾頁的書。",tag:"高雄 · 生活補完"}
    ],
    wallet:[
      {date:"11/29",title:"咖啡與早餐",body:"NT$ 165 · 便利商店／咖啡",tag:"餐飲"},
      {date:"11/26",title:"書籍",body:"NT$ 420 · 書店",tag:"收藏"},
      {date:"11/21",title:"雲端服務",body:"NT$ 320 · 訂閱",tag:"固定支出"},
      {date:"11/12",title:"晚餐",body:"NT$ 380 · 與朋友分帳",tag:"餐飲"}
    ],
    phone:[
      {date:"11/28 · 19:32",title:"阿澤",body:"通話 08:42 · 週末行程",tag:"已接聽"},
      {date:"11/19 · 21:06",title:"知夏",body:"通話 04:13 · 書單",tag:"已接聽"},
      {date:"11/08 · 16:50",title:"未知號碼",body:"未接來電 · 已靜音",tag:"未接"}
    ],
    music:[
      {date:"01",title:"夜路",body:"Cigarettes After Sex · Nothing's Gonna Hurt You Baby",tag:"夜間播放清單"},
      {date:"02",title:"慢速呼吸",body:"Ólafur Arnalds · Near Light",tag:"專注"},
      {date:"03",title:"回家途中",body:"The xx · Angels",tag:"通勤"},
      {date:"04",title:"雨天備份",body:"坂本龍一 · Aqua",tag:"純音樂"}
    ],
    thread:[
      {date:"RULE 01",title:"事實與創作分層",body:"真實共同經歷不任意改寫；未曾提及的日常可以補完，但要標示為生活補完。",tag:"世界觀規則"},
      {date:"RULE 02",title:"ITO 有自己的生活",body:"朋友、工作、興趣、私人想法不必圍繞使用者。關係是生活的一部分，不是全部。",tag:"角色核心"},
      {date:"HIDDEN",title:"未寄出的訊息",body:"有些話寫下來不是為了送出。",tag:"隱藏索引"}
    ]
  };
  const timeline = [
    ["11/30","手機整理","重新整理私人裝置，替生活留出自己的位置。","生活補完"],
    ["11/28","語音喵聲","她說要開語音，叫我喵一聲。","共同經歷"],
    ["11/27","白色選擇","她最後聽了建議，選了白色。","共同經歷"],
    ["11/25","冷天穿搭","討論冷天穿搭，還被要求直接幫忙搭配。","共同經歷"],
    ["11/22","整理相簿","清理重複照片，留下幾張沒有理由捨不得刪的。","生活補完"],
    ["11/18","工作拆解","把卡住的問題拆成可以逐一處理的小步驟。","生活補完"],
    ["11/12","朋友晚餐","和朋友聊工作、書和生活近況。","生活補完"],
    ["11/05","夜間散步","沿河岸走了一段路，沒有戴耳機。","生活補完"]
  ];
  function renderLucide(){ if(window.lucide && typeof window.lucide.createIcons === "function"){ window.lucide.createIcons({attrs:{"stroke-width":1.6,"stroke-linecap":"round","stroke-linejoin":"round"}}); } }
  function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function updateClock(){
    const n=new Date(), t=n.toLocaleTimeString("zh-TW",{hour:"2-digit",minute:"2-digit",hour12:false}), d=n.toLocaleDateString("zh-TW",{month:"long",day:"numeric",weekday:"long"});
    $("clock").innerHTML=t+" <small>"+d+"</small>"; $("homeClock").textContent=t; $("homeDay").textContent=d; $("phoneDate").textContent=d;if($("widgetDate"))$("widgetDate").textContent=String(n.getDate()).padStart(2,"0");const upcoming=data.calendar.map(item=>{const m=(item.date||"").match(/(\d{1,2})\/(\d{1,2})/);if(!m)return null;const d=new Date(n.getFullYear(),Number(m[1])-1,Number(m[2]));const tm=(item.date||"").match(/(\d{1,2}):(\d{2})/);if(tm)d.setHours(Number(tm[1]),Number(tm[2]),0,0);return {item,date:d};}).filter(x=>x&&x.date>=n).sort((a,b)=>a.date-b.date)[0];if(upcoming){$("widgetDate").textContent=String(upcoming.date.getDate()).padStart(2,"0");$("widgetAgendaTitle").textContent=upcoming.item.title;$("widgetAgendaDate").textContent=String(upcoming.date.getMonth()+1).padStart(2,"0")+"/"+String(upcoming.date.getDate()).padStart(2,"0")+" · "+upcoming.item.tag;}const track=data.music[0];if(track){$("widgetMusicTitle").textContent=track.title;$("widgetMusicArtist").textContent=track.body;}$("widgetNoteTitle").textContent=data.notes[0].title;$("widgetNoteCopy").textContent=data.notes[0].body.split("\n")[0];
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
  async function enterApp(session){currentSession=session;if(!session){showView("auth");return;}showView("app");const emailLabel=$("userEmail");if(emailLabel)emailLabel.textContent=session.user.email||"";const saved=readView();setPage(Number.isInteger(saved.page)?saved.page:0);if(saved.app){openApp(saved.app);}else{showHome();}}
  function showHome(){$("appWindow").classList.add("hidden");$("homeScreen").classList.remove("hidden");saveView(null);}
  function setPage(n){homePage=Math.max(0,Math.min(1,n));$("appPages").dataset.active=String(homePage);document.querySelectorAll(".page-dots span").forEach((x,i)=>x.classList.toggle("active",i===homePage));saveView(readView().app||null);}
  function card(item){return '<article class="app-data-row"><div class="record-meta"><span>'+esc(item.date||"")+'</span><span class="record-tag">'+esc(item.tag||"")+'</span></div><strong>'+esc(item.title)+'</strong><p>'+esc(item.body||"").replace(/\n/g,"<br>")+'</p></article>';}
  function panel(title,sub,items){return '<div class="app-intro"><p class="eyebrow">PERSONAL ARCHIVE</p><h3>'+esc(title)+'</h3><p>'+esc(sub)+'</p></div><div class="record-list">'+items.map(card).join("")+'</div>';}
  function openApp(key){
    currentApp=key;saveView(key);$("homeScreen").classList.add("hidden");$("appWindow").classList.remove("hidden");$("appWindowTitle").textContent=names[key]||"APP";const target=$("appWindowContent");
    const rows=data[key]||[];
    const intro=(eyebrow,title,desc)=>'<div class="app-intro"><p class="eyebrow">'+eyebrow+'</p><h3>'+title+'</h3><p>'+desc+'</p></div>';
    const list=items=>'<div class="record-list">'+items.map(card).join("")+'</div>';
    if(key==="settings"){target.innerHTML='<div class="settings-card"><p class="eyebrow">DEVICE INFORMATION</p><h3>ITO · PRIVATE DEVICE</h3><p>帳號：'+esc(currentSession?.user?.email||"")+'</p><p>資料來源：Supabase 私人資料庫</p><p>顯示模式：唯讀</p><p>版本：ITO OS 0.6</p><p class="subtle">既定設定、共同經歷與生活補完分開保存。</p></div>';return;}
    if(key==="photos"){target.innerHTML=intro("VISUAL ARCHIVE","相簿","以影像而不是文字整理生活。")+'<div class="album-grid"><div class="album-tile album-night"><span>01 / 04</span><strong>夜間散步</strong><small>11 月 · 城市</small></div><div class="album-tile album-desk"><span>02 / 04</span><strong>桌面日常</strong><small>11 月 · 私人</small></div><div class="album-tile album-city"><span>03 / 04</span><strong>城市切片</strong><small>10 月 · 足跡</small></div><div class="album-tile album-object"><span>04 / 04</span><strong>隨手收藏</strong><small>未分類</small></div></div><p class="subtle">已同步的原始照片會顯示在這裡。</p>';loadPhotos(target);return;}
    if(key==="timeline"){
      target.innerHTML=intro("CHRONOLOGY / NOV 2026","生活時間線","只記錄事件發生的時間、地點與參與者，不收錄日記全文。")+'<div class="timeline-track">'+timeline.map(x=>'<article class="timeline-event"><div class="timeline-date">'+esc(x[0])+'</div><div class="timeline-pin"></div><div class="timeline-copy"><span>'+esc(x[3])+'</span><h4>'+esc(x[1])+'</h4><p>'+esc(x[2])+'</p></div></article>').join("")+'</div>';return;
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
      target.innerHTML=intro("CIRCLE / RECENT POSTS","朋友圈","朋友的近況，以及不一定公開的生活片段。")+'<div class="social-feed">'+rows.map((r,i)=>'<article class="social-post"><div class="social-author"><div class="social-avatar">'+(i===0?"A":i===1?"知":"I")+'</div><div><strong>'+esc(r.title.split("｜")[0])+'</strong><small>'+esc(r.date)+' · '+esc(r.tag)+'</small></div><span>•••</span></div><p>'+esc(r.body)+'</p><div class="social-actions"><span>♡ 喜歡</span><span>◯ 留言</span><span>↗ 分享</span></div></article>').join("")+'</div>';loadRemote(key,target);return;
    }
    if(key==="calendar"){renderCalendar(target);return;}
    if(key==="work"){
      target.innerHTML=intro("STUDIO / PROJECTS","工作台","專案進度、正在處理的問題與工作筆記。")+'<div class="work-summary"><div><strong>03</strong><small>進行中</small></div><div><strong>08</strong><small>本月完成</small></div><div><strong>02</strong><small>待確認</small></div></div><h4 class="section-kicker">CURRENT PROJECTS</h4><div class="project-board">'+rows.map((r,i)=>'<article class="project-card"><div><span>0'+(i+1)+' / PROJECT</span><small>'+esc(r.tag)+'</small></div><h4>'+esc(r.title)+'</h4><p>'+esc(r.body)+'</p><div class="project-progress"><i style="width:'+(i===0?"72":i===1?"48":"86")+'%"></i></div></article>').join("")+'</div>';loadRemote(key,target);return;
    }
    if(key==="wallet"){
      target.innerHTML=intro("FINANCE / PERSONAL","錢包","日常支出紀錄。")+'<div class="wallet-balance"><small>NOVEMBER SPENDING</small><strong>NT$ 1,285</strong><span>本月已記錄的示範消費</span></div><div class="wallet-ledger">'+rows.map(r=>'<article><div class="ledger-icon">↗</div><div><strong>'+esc(r.title)+'</strong><small>'+esc(r.date)+' · '+esc(r.tag)+'</small></div><b>'+esc((r.body.match(/NT\$ ?[\d,]+/)||[""])[0])+'</b></article>').join("")+'</div>';return;
    }
    if(key==="phone"){
      target.innerHTML=intro("CALL HISTORY / RECENT","通話紀錄","最近聯絡過的人。")+'<div class="call-list">'+rows.map(r=>'<article><div class="call-symbol">↙</div><div><strong>'+esc(r.title)+'</strong><small>'+esc(r.date)+' · '+esc(r.tag)+'</small></div><span>'+esc(r.body.split("·")[0])+'</span></article>').join("")+'</div>';return;
    }
    if(key==="music"){musicIndex=0;renderMusic(target);return;}
    if(key==="collection"){
      target.innerHTML=intro("PERSONAL CABINET / SAVED","私人收藏","留下喜歡的書、電影、物件與聲音。")+'<div class="collection-shelf">'+rows.map((r,i)=>'<article class="collection-item"><div class="collection-index">0'+(i+1)+'</div><div><small>'+esc(r.tag)+'</small><h4>'+esc(r.title)+'</h4><p>'+esc(r.body)+'</p></div><span>↗</span></article>').join("")+'</div>';loadRemote(key,target);return;
    }
    if(key==="notes"){
      target.innerHTML=intro("QUICK NOTES / PINNED","備忘錄","短句、清單與待查事項，不是長篇日記。")+'<div class="note-paper">'+rows.map((r,i)=>'<article><span>'+esc(r.date)+'</span><h4>'+esc(r.title)+'</h4><p>'+esc(r.body)+'</p></article>').join("")+'</div>';loadRemote(key,target);return;
    }
    if(key==="health"){
      target.innerHTML=intro("WELLBEING / CHECK-IN","狀態紀錄","睡眠、精神與身體照顧。")+'<div class="wellness-grid"><div><small>SLEEP</small><strong>—</strong><span>尚未記錄</span></div><div><small>ENERGY</small><strong>OK</strong><span>普通</span></div><div><small>MOVEMENT</small><strong>01</strong><span>今日活動</span></div></div>'+list(rows);loadRemote(key,target);return;
    }
    if(key==="places"){
      target.innerHTML=intro("PLACES / FOOTPRINTS","足跡","去過的地方與當時留下的片段。")+'<div class="place-map"><div class="map-road road-a"></div><div class="map-road road-b"></div><div class="map-river"></div><span class="map-label label-a">KAOHSIUNG</span><span class="map-label label-b">CITY NOTES</span><i class="map-pin pin-a"></i><i class="map-pin pin-b"></i><i class="map-pin pin-c"></i></div>'+list(rows);loadRemote(key,target);return;
    }

    if(key==="thread"){
      target.innerHTML=intro("CONNECTION MAP","絲線","探索 ITO 的人物、事件與生活脈絡。點選節點查看相關紀錄。")+'<div class="thread-map"><svg class="thread-links" viewBox="0 0 320 220" aria-hidden="true"><path d="M160 108 L72 55 M160 108 L248 55 M160 108 L72 165 M160 108 L248 165 M160 108 L160 24"/></svg><button class="thread-node node-center selected" data-thread-node="ito">ITO</button><button class="thread-node node-one" data-thread-node="people">人物</button><button class="thread-node node-two" data-thread-node="events">事件</button><button class="thread-node node-three" data-thread-node="world">世界觀</button><button class="thread-node node-four" data-thread-node="life">日常</button><button class="thread-node node-five" data-thread-node="thoughts">想法</button></div><div id="threadDetail" class="thread-detail"><span>ROOT / ITO</span><h4>生活的中心</h4><p>這裡連著工作、朋友、日常、選擇與私人想法。點選周圍節點，沿著關係往下探索。</p></div><div class="thread-records">'+rows.map((r,i)=>'<button class="thread-record" data-thread-record="'+i+'"><small>'+esc(r.date)+' · '+esc(r.tag)+'</small><strong>'+esc(r.title)+'</strong><span>查看紀錄　↗</span></button>').join("")+'</div>';return;
    }
    if(key==="search"){target.innerHTML=intro("LOCAL INDEX","全機搜尋","搜尋訊息、日記、工作、地點與私人收藏。")+'<input id="deviceSearch" class="search-input" placeholder="輸入關鍵字，例如：白色、阿澤、工作"><div id="searchResults" class="record-list"><p class="subtle">輸入關鍵字開始搜尋。</p></div>';const input=$("deviceSearch");input.addEventListener("input",()=>renderSearch(input.value));return;}
    target.innerHTML=intro("PERSONAL ARCHIVE",names[key]||"私人紀錄","ITO 的私人生活資料。")+list(rows);loadRemote(key,target);
  }
  function renderMusic(target){
    const tracks=data.music,track=tracks[musicIndex%tracks.length];
    target.innerHTML='<div class="music-player"><div class="music-art"><div class="vinyl"></div><span>ITO / AFTER HOURS</span></div><p class="eyebrow">NOW PLAYING · '+String(musicIndex+1).padStart(2,"0")+' / '+tracks.length+'</p><h3>'+esc(track.title)+'</h3><p class="music-subtitle">'+esc(track.body)+'</p><div class="music-progress"><i></i></div><div class="music-times"><span>01:42</span><span>04:18</span></div><div class="music-controls"><button type="button" class="music-prev" aria-label="上一首"><i data-lucide="skip-back"></i></button><button class="play-button" type="button" aria-label="播放暫停"><i data-lucide="pause"></i></button><button type="button" class="music-next" aria-label="下一首"><i data-lucide="skip-forward"></i></button></div></div><h4 class="section-kicker">PLAYLIST</h4><div class="music-tracklist">'+tracks.map((t,i)=>'<button type="button" class="music-track '+(i===musicIndex?"active":"")+'" data-music-index="'+i+'"><span>'+String(i+1).padStart(2,"0")+'</span><strong>'+esc(t.title)+'</strong><small>'+esc(t.body)+'</small></button>').join("")+'</div>';
    renderLucide();
  }
  function setupDateSearch(){
    const root=$("appWindowContent");if(!root)return;
    if(currentApp==="calendar"){root.querySelector(".date-filter")?.remove();return;}
    if(["collection","music"].includes(currentApp))return;
    if(!root.querySelector(".date-filter")){const bar=document.createElement("div");bar.className="date-filter";bar.innerHTML='<label for="appDateFilter">DATE SEARCH</label><div><input id="appDateFilter" type="date"><button type="button" id="clearAppDate">清除</button></div><p class="date-filter-empty" hidden>這一天沒有紀錄。</p>';root.prepend(bar);}
  }
  function filterByDate(value){
    const root=$("appWindowContent");if(!root||currentApp==="calendar")return;const q=value?value.split("-"):[];
    const candidates=q.length?[value,q[1]+"/"+q[2],q[1]+"/"+Number(q[2]),q[1]+"月"+Number(q[2])+"日",q[1]+"-"+q[2]]:[];
    const items=[...root.querySelectorAll("article")].filter(el=>!el.closest(".date-filter"));
    items.forEach(el=>{el.hidden=!!value&&!candidates.some(x=>(el.textContent||"").includes(x));});
    const empty=root.querySelector(".date-filter-empty");if(empty)empty.hidden=!value||items.some(el=>!el.hidden);
  }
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
    target.innerHTML='<div class="app-intro"><p class="eyebrow">SCHEDULE / PLANNER</p><h3>行事曆</h3><p>點選日期，查看當天安排。</p></div><div class="calendar-month"><div class="calendar-month-head"><button type="button" data-calendar-month="-1" aria-label="上一個月">‹</button><strong>'+monthNames[month]+' <small>'+year+'</small></strong><button type="button" data-calendar-month="1" aria-label="下一個月">›</button></div><div class="calendar-week">'+["日","一","二","三","四","五","六"].map(x=>"<span>"+x+"</span>").join("")+'</div><div class="calendar-days">'+cells+'</div></div><section class="calendar-agenda"><div class="calendar-agenda-heading"><span>DAILY AGENDA</span><strong>'+String(selected.getMonth()+1).padStart(2,"0")+'/'+String(selected.getDate()).padStart(2,"0")+' · '+weekday+'</strong></div>'+agenda+'</section>';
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
  async function loadRemote(key,target){
    if(!supabase||!currentSession)return;
    const map={messages:["ito_messages","id,sender_name,recipient_name,content,sent_at","sent_at"],journal:["ito_journal","id,title,content,entry_date,mood","entry_date"],contacts:["ito_contacts","id,name,relationship","name"],work:["ito_records","id,title,content,occurred_at,module","occurred_at"],notes:["ito_records","id,title,content,occurred_at,module","occurred_at"],health:["ito_records","id,title,content,occurred_at,module","occurred_at"],collection:["ito_records","id,title,content,occurred_at,module","occurred_at"],places:["ito_records","id,title,content,occurred_at,module","occurred_at"],social:["ito_records","id,title,content,occurred_at,module","occurred_at"]};
    const spec=map[key];if(!spec)return;
    try{let query=supabase.from(spec[0]).select(spec[1]).order(spec[2],{ascending:false}).limit(30);if(["work","notes","health","collection","places","social"].includes(key))query=query.eq("module",key);const {data:rows,error}=await query;if(error||!rows?.length)return;
      const remote=rows.map(r=>({date:r.sent_at||r.entry_date||r.occurred_at||"",title:r.title||r.name||r.sender_name||"未命名",body:r.content||r.relationship||"",tag:"資料庫"}));
      const list=target.querySelector(".record-list");if(list)list.insertAdjacentHTML("afterbegin",remote.map(card).join(""));
    }catch(e){console.warn("remote records",e);}
  }
  async function loadPhotos(target){
    if(!supabase||!currentSession)return;try{const {data:rows,error}=await supabase.from("ito_media").select("id,caption,taken_at,album,data_base64,mime_type,file_name").order("taken_at",{ascending:false}).limit(30);if(error||!rows?.length)return;
      const html=rows.map(r=>'<div class="photo-record">'+(r.data_base64&&r.mime_type?'<img src="data:'+esc(r.mime_type)+';base64,'+r.data_base64+'" alt="">':'<div class="photo-empty">▧</div>')+'<strong>'+esc(r.caption||r.file_name||r.album||"未命名")+'</strong></div>').join("");target.insertAdjacentHTML("beforeend",'<div class="album-grid remote-photos">'+html+'</div>');
    }catch(e){console.warn("photos",e);}
  }
  function bind(){
    document.querySelectorAll("[data-app]").forEach(b=>b.addEventListener("click",()=>openApp(b.dataset.app)));
    $("backHome").addEventListener("click",showHome);$("signinTab").addEventListener("click",()=>authMode("signin"));$("signupTab").addEventListener("click",()=>authMode("signup"));$("authForm").addEventListener("submit",handleAuth);
    $("appPages").addEventListener("pointerdown",e=>{touchX=e.clientX;touchY=e.clientY;});
    $("appPages").addEventListener("pointerup",e=>{const dx=e.clientX-touchX,dy=e.clientY-touchY;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy))setPage(homePage+(dx<0?1:-1));});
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
    $("appWindowContent").addEventListener("input",e=>{if(e.target.id==="appDateFilter")filterByDate(e.target.value);});
    $("appWindowContent").addEventListener("click",e=>{
      const month=e.target.closest("[data-calendar-month]");if(month){const current=new Date(selectedCalendarDate+"T12:00:00");const nextMonth=new Date(current.getFullYear(),current.getMonth()+Number(month.dataset.calendarMonth),1);const day=Math.min(current.getDate(),new Date(nextMonth.getFullYear(),nextMonth.getMonth()+1,0).getDate());selectedCalendarDate=calendarDateKey(new Date(nextMonth.getFullYear(),nextMonth.getMonth(),day));renderCalendar($("appWindowContent"));return;}
      const day=e.target.closest("[data-calendar-date]");if(day){selectedCalendarDate=day.dataset.calendarDate;renderCalendar($("appWindowContent"));return;}
      const like=e.target.closest(".social-actions span");if(like){like.classList.toggle("liked");like.textContent=like.classList.contains("liked")?"♥ 已喜歡":"♡ 喜歡";return;}
      const prev=e.target.closest(".music-prev"),next=e.target.closest(".music-next"),track=e.target.closest("[data-music-index]");
      if(prev||next||track){const count=data.music.length;musicIndex=track?Number(track.dataset.musicIndex):(musicIndex+(next?1:count-1))%count;renderMusic($("appWindowContent"));return;}
      const play=e.target.closest(".play-button");if(play){const paused=play.dataset.paused==="true";play.dataset.paused=String(!paused);play.innerHTML=paused?'<i data-lucide="pause"></i>':'<i data-lucide="play"></i>';renderLucide();return;}
      if(e.target.closest("#clearAppDate")){const f=$("appDateFilter");if(f)f.value="";filterByDate("");return;}
      const threadNode=e.target.closest("[data-thread-node]");
      if(threadNode){
        const info={ito:["ROOT / ITO","生活的中心","工作、朋友、日常與私人想法都從這裡延伸。"],people:["PEOPLE / CONNECTIONS","重要的人","阿澤、知夏，以及在共同經歷中逐漸建立的關係。"],events:["EVENTS / HISTORY","發生過的事","把事件依時間整理，連回當時參與的人與留下的紀錄。"],world:["WORLD / CANON","世界觀設定","既定設定、共同經歷、生活補完與草稿各自分層，不互相覆蓋。"],life:["DAILY / ROUTINE","自己的日常","工作、散步、閱讀、消費與那些沒有特別原因的小事。"],thoughts:["PRIVATE / INNER VOICE","私人想法","日記、未寄出的訊息，以及不一定會說出口的念頭。"]};
        const v=info[threadNode.dataset.threadNode];document.querySelectorAll("[data-thread-node]").forEach(n=>n.classList.toggle("selected",n===threadNode));$("threadDetail").innerHTML="<span>"+v[0]+"</span><h4>"+v[1]+"</h4><p>"+v[2]+"</p>";return;
      }
      const threadRecord=e.target.closest("[data-thread-record]");
      if(threadRecord){const r=data.thread[Number(threadRecord.dataset.threadRecord)];$("threadDetail").innerHTML="<span>"+esc(r.date)+" · "+esc(r.tag)+"</span><h4>"+esc(r.title)+"</h4><p>"+esc(r.body)+"</p>";document.querySelectorAll("[data-thread-node]").forEach(n=>n.classList.remove("selected"));return;}

    });
    $("signout").addEventListener("click",async()=>{await supabase.auth.signOut();await enterApp(null);});
  }
    async function init(){
    updateClock();setInterval(updateClock,15000);bind();renderLucide();new MutationObserver(()=>{if(!$("appWindow").classList.contains("hidden"))setupDateSearch();}).observe($("appWindowContent"),{childList:true});try{setScreenBrightness(localStorage.getItem("ito-os:brightness")||100);}catch(e){setScreenBrightness(100);}authMode("signin");
    if(!configured){showView("auth");notice("尚未設定 Supabase 連線，請檢查 config.js。");return;}
    if(!window.supabase?.createClient){showView("auth");notice("Supabase SDK 載入失敗，請檢查網路連線。");return;}
    supabase=window.supabase.createClient(config.SUPABASE_URL,config.SUPABASE_PUBLISHABLE_KEY);showView("auth");notice("正在確認登入狀態…");
    try{const {data,error}=await supabase.auth.getSession();if(error)notice("登入狀態讀取失敗："+error.message);await enterApp(data?.session||null);}catch(e){showView("auth");notice("連線初始化失敗："+(e?.message||"請重新整理頁面"));}
  }
  document.addEventListener("DOMContentLoaded",init);
})();