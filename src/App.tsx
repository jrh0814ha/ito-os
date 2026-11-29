import { FormEvent, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { Aperture, CalendarDays, ChevronLeft, CircleUserRound, Clock3, LogOut, Plus, ShieldCheck, Wifi, Signal } from 'lucide-react'
import { isSupabaseConfigured, supabase } from './lib/supabase'

type ItoEvent = {
  id: string
  title: string
  body: string | null
  event_type: string
  occurred_at: string
  canon_status: 'established_canon' | 'confirmed_in_chat' | 'fictional_extension' | 'draft'
  source: string
}

const statusLabels: Record<ItoEvent['canon_status'], string> = {
  established_canon: '既定設定',
  confirmed_in_chat: '對話確認',
  fictional_extension: '劇情延伸',
  draft: '草稿',
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authMessage, setAuthMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [events, setEvents] = useState<ItoEvent[]>([])
  const [eventsLoading, setEventsLoading] = useState(false)
  const [showComposer, setShowComposer] = useState(false)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [eventType, setEventType] = useState('daily')
  const [canonStatus, setCanonStatus] = useState<ItoEvent['canon_status']>('fictional_extension')
  const [saveMessage, setSaveMessage] = useState('')

  useEffect(() => {
    if (!supabase) { setAuthReady(true); return }
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) setAuthMessage(error.message)
      setSession(data.session)
      setAuthReady(true)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
    })
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!supabase || !session?.user) { setEvents([]); return }
    supabase.from('ito_profiles').upsert({
      owner_id: session.user.id,
      display_name: 'ITO',
    }, { onConflict: 'owner_id', ignoreDuplicates: true }).then(({ error }) => {
      if (error) setSaveMessage(`建立角色資料失敗：${error.message}`)
    })
  }, [session])

  useEffect(() => {
    if (!supabase || !session?.user) { setEvents([]); return }
    let alive = true
    setEventsLoading(true)
    supabase.from('ito_events').select('id,title,body,event_type,occurred_at,canon_status,source')
      .order('occurred_at', { ascending: false }).limit(50)
      .then(({ data, error }) => {
        if (!alive) return
        if (error) setSaveMessage(`讀取時間線失敗：${error.message}`)
        else setEvents((data ?? []) as ItoEvent[])
        setEventsLoading(false)
      })
    return () => { alive = false }
  }, [session])

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    setBusy(true); setAuthMessage('')
    const result = authMode === 'signin'
      ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
      : await supabase.auth.signUp({ email: email.trim(), password })
    if (result.error) setAuthMessage(result.error.message)
    else if (authMode === 'signup' && !result.data.session) setAuthMessage('註冊已送出。請先到信箱完成驗證，再回來登入。')
    else setAuthMessage('登入成功。')
    setBusy(false)
  }

  async function addEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || !session?.user || !title.trim()) return
    setBusy(true); setSaveMessage('')
    const { data, error } = await supabase.from('ito_events').insert({
      owner_id: session.user.id,
      title: title.trim(),
      body: body.trim() || null,
      event_type: eventType,
      occurred_at: new Date().toISOString(),
      canon_status: canonStatus,
      source: 'ito_os_web',
    }).select('id,title,body,event_type,occurred_at,canon_status,source').single()
    if (error) setSaveMessage(`儲存失敗：${error.message}`)
    else {
      setEvents(current => [data as ItoEvent, ...current])
      setTitle(''); setBody(''); setShowComposer(false)
      setSaveMessage('紀錄已儲存。')
    }
    setBusy(false)
  }

  async function signOut() {
    if (!supabase) return
    await supabase.auth.signOut()
  }

  const time = new Date().toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false })
  const date = new Date().toLocaleDateString('zh-TW', { month: 'long', day: 'numeric', weekday: 'long' })

  if (!isSupabaseConfigured) return <main className="shell"><section className="auth-card"><Aperture size={34}/><p className="eyebrow">ITO OS / CONFIGURATION REQUIRED</p><h1>尚未設定資料庫連線</h1><p>請在本機建立 .env.local，填入 Supabase Project URL 與 Publishable Key，再重新啟動開發伺服器。</p></section></main>
  if (!authReady) return <main className="shell"><section className="auth-card"><Aperture size={34}/><h1>ITO OS</h1><p>正在確認登入狀態…</p></section></main>

  if (!session) return <main className="shell">
    <div className="status"><span>{time} <small>{date}</small></span><span className="status-icons"><Signal size={15}/><Wifi size={15}/></span></div>
    <section className="auth-card">
      <div className="brand-mark"><Aperture size={22}/></div>
      <p className="eyebrow">PRIVATE PERSONAL SYSTEM</p>
      <h1>ITO OS</h1>
      <p className="auth-intro">私人生活紀錄與連續世界系統。登入後，資料只會依照帳號權限讀取。</p>
      <div className="auth-tabs">
        <button className={authMode === 'signin' ? 'selected' : ''} onClick={() => {setAuthMode('signin');setAuthMessage('')}}>登入</button>
        <button className={authMode === 'signup' ? 'selected' : ''} onClick={() => {setAuthMode('signup');setAuthMessage('')}}>建立帳號</button>
      </div>
      <form onSubmit={handleAuth} className="auth-form">
        <label>Email<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@example.com"/></label>
        <label>密碼<input type="password" autoComplete={authMode === 'signin' ? 'current-password' : 'new-password'} minLength={8} required value={password} onChange={e=>setPassword(e.target.value)} placeholder="至少 8 個字元"/></label>
        <button className="primary" disabled={busy}>{busy ? '處理中…' : authMode === 'signin' ? '登入 ITO OS' : '建立帳號'}</button>
      </form>
      {authMessage && <p className="notice">{authMessage}</p>}
      <p className="secure-note"><ShieldCheck size={14}/> Supabase Auth · Row Level Security</p>
    </section>
    <footer><span>ITO OS · BUILD 0.2.0</span><span>PRIVATE</span></footer>
  </main>

  return <main className="shell">
    <div className="status"><span>{time} <small>{date}</small></span><span className="status-icons"><Signal size={15}/><Wifi size={15}/></span></div>
    <div className="device">
      <header className="topbar">
        <div className="brand-mark"><Aperture size={20}/></div>
        <div><div className="eyebrow">ITO · PERSONAL DEVICE</div><h1>ITO OS</h1></div>
        <div className="top-spacer"/>
        <span className="user-email">{session.user.email}</span>
        <button className="icon-button" onClick={signOut} title="登出"><LogOut size={17}/></button>
      </header>
      <section className="hero">
        <div><div className="eyebrow">PERSONAL LOG / {date.toUpperCase()}</div><div className="hero-time">{time}</div><div className="hero-date">{date}</div></div>
        <div className="hero-orbit"><Aperture size={52} strokeWidth={1}/></div>
        <div className="hero-foot"><span><CircleUserRound size={13}/> {session.user.email}</span><span>PRIVATE DEVICE</span></div>
      </section>
      <div className="section-head"><span>生活時間線</span><span className="muted">{events.length} RECORDS</span></div>
      <div className="timeline-toolbar"><span><CalendarDays size={15}/> 最近紀錄</span><button className="add-button" onClick={()=>{setShowComposer(v=>!v);setSaveMessage('')}}><Plus size={16}/> 新增紀錄</button></div>
      {showComposer && <form className="composer" onSubmit={addEvent}>
        <label>標題<input required maxLength={120} value={title} onChange={e=>setTitle(e.target.value)} placeholder="這件事叫什麼？"/></label>
        <label>內容<textarea rows={3} value={body} onChange={e=>setBody(e.target.value)} placeholder="補充事件細節…"/></label>
        <div className="form-row">
          <label>類型<select value={eventType} onChange={e=>setEventType(e.target.value)}><option value="daily">日常</option><option value="work">工作</option><option value="social">社交</option><option value="private">私人</option><option value="milestone">重要事件</option></select></label>
          <label>紀錄狀態<select value={canonStatus} onChange={e=>setCanonStatus(e.target.value as ItoEvent['canon_status'])}><option value="fictional_extension">劇情延伸</option><option value="confirmed_in_chat">對話確認</option><option value="established_canon">既定設定</option><option value="draft">草稿</option></select></label>
        </div>
        <div className="composer-actions"><button type="button" className="secondary" onClick={()=>setShowComposer(false)}>取消</button><button className="primary" disabled={busy}>{busy?'儲存中…':'儲存紀錄'}</button></div>
      </form>}
      {saveMessage && <p className="notice inline-notice">{saveMessage}</p>}
      {eventsLoading ? <p className="empty">正在讀取時間線…</p> : events.length ? <section className="event-list">{events.map(item=><article className="timeline-item" key={item.id}><time>{new Date(item.occurred_at).toLocaleString('zh-TW',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})}</time><div><div className="event-heading"><h3>{item.title}</h3><span className="canon-tag">{statusLabels[item.canon_status]}</span></div>{item.body && <p>{item.body}</p>}<small>{item.event_type.toUpperCase()} · {item.source}</small></div></article>)}</section> : <div className="empty"><Clock3 size={24}/><p>時間線目前是空的。</p><small>新增第一筆紀錄，讓 ITO OS 開始累積可追溯的生活事件。</small></div>}
      <div className="security-foot"><ShieldCheck size={14}/> 你的資料由登入身份與資料列權限保護</div>
    </div>
    <footer><span>ITO OS · BUILD 0.2.0</span><span>PRIVATE / CONTINUOUS WORLD</span></footer>
  </main>
}
