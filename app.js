(() => {
  const $ = id => document.getElementById(id);
  const config = window.ITO_CONFIG;
  const configured = config && config.SUPABASE_URL && config.SUPABASE_PUBLISHABLE_KEY &&
    !config.SUPABASE_URL.includes("YOUR_PROJECT") && !config.SUPABASE_PUBLISHABLE_KEY.includes("your_key");
  let supabase, currentSession = null, busy = false, homePage = 0, touchX = 0, touchY = 0;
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
  function renderLucide(){ if(window.lucide && typeof window.lucide.createIcons === "function"){ window.lucide.createIcons({attrs:{"stroke-width":1.6,"stroke-linecap":"round","stroke-linejoin":"round"}}); } }\n  function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function updateClock(){
    const n=new Date(), t=n.toLocaleTimeString("zh-TW",{hour:"2-digit",minute:"2-digit",hour12:false}), d=n.toLocaleDateString("zh-TW",{month:"long",day:"numeric",weekday:"long"});
    $("clock").innerHTML=t+" <small>"+d+"</small>"; $("homeClock").textContent=t; $("homeDay").textContent=d; $("phoneDate").textContent=d;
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
  async function enterApp(session){currentSession=session;if(!session){showView("auth");$("userEmail").textContent="";return;}showView("app");$("userEmail").textContent=session.user.email||"";showHome();}
  function showHome(){$("appWindow").classList.add("hidden");$("homeScreen").classList.remove("hidden");}
  function setPage(n){homePage=Math.max(0,Math.min(1,n));$("appPages").dataset.active=String(homePage);document.querySelectorAll(".page-dots span").forEach((x,i)=>x.classList.toggle("active",i===homePage));}
  function card(item){return '<article class="app-data-row"><div class="record-meta"><span>'+esc(item.date||"")+'</span><span class="record-tag">'+esc(item.tag||"")+'</span></div><strong>'+esc(item.title)+'</strong><p>'+esc(item.body||"").replace(/\n/g,"<br>")+'</p></article>';}
  function panel(title,sub,items){return '<div class="app-intro"><p class="eyebrow">PERSONAL ARCHIVE</p><h3>'+esc(title)+'</h3><p>'+esc(sub)+'</p></div><div class="record-list">'+items.map(card).join("")+'</div>';}
  function openApp(key){
    $("homeScreen").classList.add("hidden");$("appWindow").classList.remove("hidden");$("appWindowTitle").textContent=names[key]||"APP";const target=$("appWindowContent");
    if(key==="settings"){target.innerHTML='<div class="settings-card"><p class="eyebrow">DEVICE INFORMATION</p><h3>ITO · PRIVATE DEVICE</h3><p>帳號：'+esc(currentSession?.user?.email||"")+'</p><p>資料來源：Supabase 私人資料庫</p><p>顯示模式：唯讀</p><p>版本：ITO OS 0.4</p><p class="subtle">此裝置的生活內容包含共同經歷與合理創作的日常，會以標籤區分。</p></div>';return;}
    if(key==="photos"){target.innerHTML='<div class="app-intro"><p class="eyebrow">PRIVATE ALBUM</p><h3>相簿</h3><p>目前收錄的影像分類與回憶索引。</p></div><div class="album-grid"><div class="album-tile album-night"><span>01</span><strong>夜間散步</strong><small>4 張 · 11 月</small></div><div class="album-tile album-desk"><span>02</span><strong>桌面日常</strong><small>8 張 · 11 月</small></div><div class="album-tile album-city"><span>03</span><strong>城市切片</strong><small>6 張 · 10 月</small></div><div class="album-tile album-object"><span>04</span><strong>隨手收藏</strong><small>3 張 · 未分類</small></div></div><p class="subtle">資料庫照片會在下方同步顯示。</p>';loadPhotos(target);return;}
    if(key==="timeline"){target.innerHTML=panel("最近一個月","2026.11 / LIFE LOG",timeline.map(x=>({date:x[0],title:x[1],body:x[2],tag:x[3]})));loadRemote(key,target);return;}
    if(key==="search"){target.innerHTML='<div class="app-intro"><p class="eyebrow">LOCAL INDEX</p><h3>搜尋這支手機</h3><p>搜尋訊息、日記、工作、地點與私人收藏。</p></div><input id="deviceSearch" class="search-input" placeholder="輸入關鍵字，例如：白色、阿澤、工作"><div id="searchResults" class="record-list"><p class="subtle">輸入關鍵字開始搜尋。</p></div>';const input=$("deviceSearch");input.addEventListener("input",()=>renderSearch(input.value));return;}
    if(key==="music"){target.innerHTML='<div class="music-cover"><span>ITO / AFTER HOURS</span><div class="vinyl"></div><strong>凌晨之後</strong><small>12 tracks · private playlist</small></div>'+panel("最近播放","不一定要有歌詞。",data.music);return;}
    if(key==="calendar"){target.innerHTML=panel("近期安排","十一月底至十二月初",data.calendar);return;}
    target.innerHTML=panel(names[key]||"私人紀錄", "最近一個月 · "+(key==="messages"?"私人訊息與群組":key==="social"?"朋友近況與個人動態":"私人裝置資料"),data[key]||[]);
    loadRemote(key,target);
  }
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
    $("appPages").addEventListener("touchstart",e=>{touchX=e.changedTouches[0].clientX;touchY=e.changedTouches[0].clientY;},{passive:true});
    $("appPages").addEventListener("touchend",e=>{const dx=e.changedTouches[0].clientX-touchX,dy=e.changedTouches[0].clientY-touchY;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy))setPage(homePage+(dx<0?1:-1));},{passive:true});
    $("appPages").addEventListener("pointerdown",e=>{touchX=e.clientX;touchY=e.clientY;});$("appPages").addEventListener("pointerup",e=>{const dx=e.clientX-touchX,dy=e.clientY-touchY;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy))setPage(homePage+(dx<0?1:-1));});
    $("signout").addEventListener("click",async()=>{await supabase.auth.signOut();await enterApp(null);});
  }
  async function init(){
    updateClock();setInterval(updateClock,15000);bind();renderLucide();authMode("signin");
    if(!configured){showView("auth");notice("尚未設定 Supabase 連線，請檢查 config.js。");return;}
    if(!window.supabase?.createClient){showView("auth");notice("Supabase SDK 載入失敗，請檢查網路連線。");return;}
    supabase=window.supabase.createClient(config.SUPABASE_URL,config.SUPABASE_PUBLISHABLE_KEY);showView("auth");notice("正在確認登入狀態…");
    try{const {data,error}=await supabase.auth.getSession();if(error)notice("登入狀態讀取失敗："+error.message);await enterApp(data?.session||null);}catch(e){showView("auth");notice("連線初始化失敗："+(e?.message||"請重新整理頁面"));}
  }
  document.addEventListener("DOMContentLoaded",init);
})();