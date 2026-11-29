import { useEffect, useMemo, useState } from 'react'
import {
  Aperture, BookOpen, CalendarDays, Camera, ChevronLeft, Clock3, Contact,
  Headphones, Heart, Images, LockKeyhole, MessageCircle, NotebookPen,
  Orbit, Search, Settings2, Smartphone, Terminal, Wallet, Wifi, Signal,
} from 'lucide-react'
import { isSupabaseConfigured, supabase } from './lib/supabase'

type AppId = 'messages'|'contacts'|'timeline'|'gallery'|'notes'|'calendar'|'work'|'wallet'|'music'|'thread'|'search'|'settings'
const apps: {id: AppId; label: string; icon: typeof MessageCircle; tint: string}[] = [
  {id:'messages',label:'訊息',icon:MessageCircle,tint:'blue'},
  {id:'contacts',label:'聯絡人',icon:Contact,tint:'slate'},
  {id:'timeline',label:'生活時間線',icon:Aperture,tint:'violet'},
  {id:'gallery',label:'相簿',icon:Images,tint:'amber'},
  {id:'notes',label:'備忘錄',icon:NotebookPen,tint:'sand'},
  {id:'calendar',label:'行事曆',icon:CalendarDays,tint:'rose'},
  {id:'work',label:'工作台',icon:Terminal,tint:'teal'},
  {id:'wallet',label:'消費',icon:Wallet,tint:'gold'},
  {id:'music',label:'音樂',icon:Headphones,tint:'plum'},
  {id:'thread',label:'絲線',icon:Orbit,tint:'mauve'},
  {id:'search',label:'搜尋',icon:Search,tint:'steel'},
  {id:'settings',label:'設定',icon:Settings2,tint:'gray'},
]
const samples = [
  {date:'11/30 00:06',title:'凌晨備忘',body:'有些連結不是靠頻繁確認才存在。',kind:'私人紀錄'},
  {date:'11/29 21:18',title:'城市熄燈以前',body:'雨後的路面比白天誠實。',kind:'動態'},
  {date:'11/28 19:32',title:'與顧言通話',body:'討論 staging 的環境變數與週末咖啡。',kind:'通話'},
  {date:'11/27 18:32',title:'修正 token refresh',body:'處理競態問題，補上回歸測試。',kind:'工作'},
]
const titles: Record<AppId,string> = {messages:'私人訊息',contacts:'聯絡人',timeline:'生活時間線',gallery:'私人相簿',notes:'備忘錄',calendar:'行事曆',work:'工作台',wallet:'消費紀錄',music:'音樂',thread:'絲線',search:'搜尋',settings:'設定'}
export default function App() {
  const [active,setActive] = useState<AppId|null>(null)
  const [now,setNow] = useState(new Date())
  const [query,setQuery] = useState('')
  const [playing,setPlaying] = useState(false)
  const [liked,setLiked] = useState(false)
  const [connection,setConnection] = useState('檢查中')
  useEffect(()=>{const timer=window.setInterval(()=>setNow(new Date()),1000); return ()=>window.clearInterval(timer)},[])
  useEffect(()=>{
    if(!supabase){setConnection('尚未設定 Supabase');return}
    supabase.auth.getSession().then(({data})=>setConnection(data.session?'已登入':'尚未登入'))
  },[])
  const time = now.toLocaleTimeString('zh-TW',{hour:'2-digit',minute:'2-digit',hour12:false})
  const date = now.toLocaleDateString('zh-TW',{month:'long',day:'numeric',weekday:'long'})
  const filtered = useMemo(()=>samples.filter(x=>`${x.title} ${x.body} ${x.kind}`.toLowerCase().includes(query.toLowerCase())),[query])
  const back = () => setActive(null)
  return <main className="shell">
    <div className="status"><span>{time} <small>{date}</small></span><span className="status-icons"><Signal size={15}/><Wifi size={15}/><span className="battery">▰</span></span></div>
    <div className="device">
      <header className="topbar">
        {active ? <button className="icon-button" onClick={back} aria-label="返回"><ChevronLeft/></button> : <div className="brand-mark"><Orbit size={19}/></div>}
        <div><div className="eyebrow">ITO · PERSONAL DEVICE</div><h1>{active ? titles[active] : 'ITO OS'}</h1></div>
        <div className="top-spacer"/><span className={`dot ${isSupabaseConfigured?'connected':''}`} title={connection}/><span className="connection">{connection}</span>
      </header>
      {!active ? <>
        <section className="hero">
          <div><div className="eyebrow">MONDAY / PERSONAL LOG</div><div className="hero-time">{time}</div><div className="hero-date">{date}</div></div>
          <div className="hero-orbit"><Orbit size={52} strokeWidth={1}/></div>
          <div className="hero-foot"><span><Clock3 size={13}/> 持續紀錄中</span><span>LOCAL DEVICE · 01</span></div>
        </section>
        <div className="section-head"><span>應用程式</span><span className="muted">12 APPS</span></div>
        <section className="app-grid">{apps.map(({id,label,icon:Icon,tint})=><button className="app" key={id} onClick={()=>setActive(id)}><span className={`app-icon ${tint}`}><Icon size={22}/></span><span>{label}</span></button>)}</section>
        <section className="widget">
          <div className="widget-head"><span>RECENT THREAD</span><LockKeyhole size={14}/></div>
          <p>「不替別人做決定，也不把自己的判斷交出去。」</p>
          <small>PRIVATE NOTE · 11/30 00:06</small>
        </section>
        <div className="dock"><Smartphone/><MessageCircle/><Camera/><BookOpen/></div>
      </> : <section className="page">
        {active==='search' ? <><input className="search" placeholder="搜尋事件、人物、訊息…" value={query} onChange={e=>setQuery(e.target.value)}/>{filtered.map(x=><article className="record" key={x.title}><small>{x.date} · {x.kind}</small><h3>{x.title}</h3><p>{x.body}</p></article>)}</> :
        active==='timeline' ? <><div className="eyebrow">NOVEMBER 2026 · CONTINUITY LOG</div>{samples.map(x=><article className="timeline-item" key={x.title}><time>{x.date}</time><div><h3>{x.title}</h3><p>{x.body}</p><small>{x.kind}</small></div></article>)}</> :
        active==='thread' ? <article className="record private"><div className="eyebrow">PRIVATE THREAD / 001</div><h2>連結</h2><p>線的意義不是把誰綁在身邊。它只是讓彼此知道，曾經認真地走過一段路。可以靠近，也可以保有自己的方向。</p><small>ITO · PRIVATE RECORD</small></article> :
        active==='music' ? <div className="music-card"><div className="album"><Aperture size={54}/></div><h2>夜行備忘錄</h2><p>ITO · 晚間播放清單</p><button className="play" onClick={()=>setPlaying(!playing)}>{playing?'暫停':'播放'}</button><small>{playing?'PLAYING (SIMULATED)':'PAUSED'}</small></div> :
        active==='settings' ? <div className="record"><h3>系統狀態</h3><p>資料庫：{connection}</p><p>角色名稱：ITO</p><p>世界觀模式：完整沉浸式連續紀錄</p><p>資料策略：事件優先、保留來源與時間戳。</p></div> :
        <><div className="eyebrow">PERSONAL ARCHIVE · {active.toUpperCase()}</div><article className="record"><h2>{titles[active]}</h2><p>這個模組已建立介面入口。下一階段會接上 Supabase 資料表，將靜態示例替換成持續累積的真實紀錄。</p><small>MODULE READY · DATA CONNECTION PENDING</small></article>{active==='timeline'&&<button className="like" onClick={()=>setLiked(!liked)}><Heart fill={liked?'currentColor':'none'}/> {liked?'已收藏':'收藏紀錄'}</button>}</>
        }
      </section>}
    </div>
    <footer><span>ITO OS · BUILD 0.1.0</span><span>PRIVATE / CONTINUOUS WORLD</span></footer>
  </main>
}
