import React, {useEffect, useMemo, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Activity, ArrowDownRight, ArrowUpRight, Bell, CalendarDays, Check, ChevronDown, CircleHelp, CreditCard, DollarSign, Film, Gamepad2, LayoutDashboard, LogOut, Menu, Plus, Search, Settings, ShieldCheck, Sparkles, Tag, TrendingUp, Wallet, X, Zap, Trash2, Globe, Download, UserRound, LockKeyhole} from 'lucide-react';
import './style.css';
import './delete-confirmation.css';
import './all-subscriptions.css';
import './settings-page.css';

const API=(import.meta.env.VITE_API_URL||'http://localhost:5500/api/v1').replace(/\/$/,'');
// Remove credentials saved by older Subly versions using persistent localStorage.
localStorage.removeItem('subly_token');
localStorage.removeItem('subly_user');
const money=(n,c='INR')=>new Intl.NumberFormat('en-IN',{style:'currency',currency:c,maximumFractionDigits:0}).format(Number(n)||0);
const date=(d,format='DD/MM/YYYY',timezone='Asia/Kolkata')=>{if(!d)return '—';const parts=new Intl.DateTimeFormat('en-CA',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(d));const v=Object.fromEntries(parts.map(p=>[p.type,p.value]));if(format==='YYYY-MM-DD')return `${v.year}-${v.month}-${v.day}`;if(format==='MM/DD/YYYY')return `${v.month}/${v.day}/${v.year}`;return `${v.day}/${v.month}/${v.year}`;};
const TIMEZONES=(typeof Intl.supportedValuesOf==='function'?Intl.supportedValuesOf('timeZone'):['UTC','Asia/Kolkata','America/New_York','Europe/London']).concat('UTC').filter((v,i,a)=>a.indexOf(v)===i).sort();
const todayInTimezone=zone=>new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const timezoneLabel=zone=>{try{const offset=new Intl.DateTimeFormat('en-US',{timeZone:zone,timeZoneName:'shortOffset'}).formatToParts(new Date()).find(p=>p.type==='timeZoneName')?.value||'GMT';const city=zone.split('/').slice(-1)[0].replaceAll('_',' ');const region=zone.includes('/')?zone.split('/')[0].replaceAll('_',' '):'Other';return `${city} · ${region} · ${offset}`;}catch{return zone;}};
const CURRENCY_TIMEZONE={INR:'Asia/Kolkata',USD:'America/New_York',EUR:'Europe/Paris'};
const iconFor=(category)=>({entertainment:Film,games:Gamepad2,technology:Zap,finance:Wallet,sports:Activity,lifestyle:Sparkles})[category]||CreditCard;

function App(){
 const [token,setToken]=useState(sessionStorage.getItem('subly_token')||'');
 const [user,setUser]=useState(()=>{try{return JSON.parse(sessionStorage.getItem('subly_user')||'null')}catch{return null}});
 const [items,setItems]=useState([]); const [loading,setLoading]=useState(false); const [error,setError]=useState('');
 const [authMode,setAuthMode]=useState('signin'); const [showModal,setShowModal]=useState(false); const [editingId,setEditingId]=useState(null); const [saving,setSaving]=useState(false); const [deletingSubscription,setDeletingSubscription]=useState(null); const [deleting,setDeleting]=useState(false); const [query,setQuery]=useState(''); const [filter,setFilter]=useState('all'); const [mobile,setMobile]=useState(false);
 const [form,setForm]=useState({name:'',price:'',currency:'INR',frequency:'monthly',category:'entertainment',startDate:todayInTimezone('Asia/Kolkata')});
 const [activeNav,setActiveNav]=useState('overview'); const [showAllSubscriptions,setShowAllSubscriptions]=useState(false); const [showLogoutConfirm,setShowLogoutConfirm]=useState(false); const currentHistoryView=useRef('overview');
 const [auth,setAuth]=useState({name:'',email:'',password:''});
 const defaultSettings={currency:'INR',timezone:'Asia/Kolkata',dateFormat:'DD/MM/YYYY',notifications:{email:true,renewalReminders:true,reminderDays:[1,3,7]},appearance:{theme:'light',compactView:false}};
 const [settings,setSettings]=useState(defaultSettings); const [timezoneSearch,setTimezoneSearch]=useState(''); const [settingsLoaded,setSettingsLoaded]=useState(false); const [settingsLoading,setSettingsLoading]=useState(false); const [settingsSaving,setSettingsSaving]=useState(false); const [testEmailSending,setTestEmailSending]=useState(false); const [settingsMessage,setSettingsMessage]=useState(''); const [settingsError,setSettingsError]=useState('');
 const [profileForm,setProfileForm]=useState({name:user?.name||'',email:user?.email||''}); const [passwordForm,setPasswordForm]=useState({currentPassword:'',newPassword:''}); const [deletePassword,setDeletePassword]=useState(''); const [accountBusy,setAccountBusy]=useState(false);
 const headers=()=>({'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})});
 async function request(path,opts={}){const res=await fetch(`${API}${path}`,{...opts,headers:{...headers(),...(opts.headers||{})}});let data={};try{data=await res.json()}catch{} if(!res.ok)throw new Error(data.error||data.message||`Request failed (${res.status})`);return data;}

 async function loadSettings(){if(settingsLoaded)return;setSettingsLoading(true);setSettingsError('');setSettingsMessage('');try{const d=await request('/settings');const v=d.data||{};setSettings({...defaultSettings,...v,notifications:{...defaultSettings.notifications,...v.notifications},appearance:{...defaultSettings.appearance,...v.appearance}});setProfileForm({name:user?.name||'',email:user?.email||''});setSettingsLoaded(true)}catch(e){setSettingsError(e.message)}finally{setSettingsLoading(false)}}
 async function saveSettings(e){e.preventDefault();setSettingsSaving(true);setSettingsError('');setSettingsMessage('');try{const d=await request('/settings',{method:'PUT',body:JSON.stringify(settings)});const v=d.data||settings;setSettings({...defaultSettings,...v,notifications:{...defaultSettings.notifications,...v.notifications},appearance:{...defaultSettings.appearance,...v.appearance}});setSettingsMessage('Preferences saved successfully.')}catch(e){setSettingsError(e.message)}finally{setSettingsSaving(false)}}
 async function sendTestEmail(){setTestEmailSending(true);setSettingsError('');setSettingsMessage('');try{const d=await request('/settings/test-email',{method:'POST'});setSettingsMessage(d.message||'Test email sent. Check your inbox.')}catch(e){setSettingsError(e.message)}finally{setTestEmailSending(false)}}
 async function saveProfile(e){e.preventDefault();setAccountBusy(true);setSettingsError('');setSettingsMessage('');try{const d=await request('/settings/profile',{method:'PUT',body:JSON.stringify(profileForm)});const updated={...user,...d.data};setUser(updated);sessionStorage.setItem('subly_user',JSON.stringify(updated));setSettingsMessage('Profile updated successfully.')}catch(e){setSettingsError(e.message)}finally{setAccountBusy(false)}}
 async function changePassword(e){e.preventDefault();setAccountBusy(true);setSettingsError('');setSettingsMessage('');try{const d=await request('/settings/password',{method:'PUT',body:JSON.stringify(passwordForm)});setSettingsMessage(d.message||'Password changed successfully.');setPasswordForm({currentPassword:'',newPassword:''})}catch(e){setSettingsError(e.message)}finally{setAccountBusy(false)}}
 async function exportData(){setAccountBusy(true);setSettingsError('');try{const res=await fetch(`${API}/settings/export`,{headers:{Authorization:`Bearer ${token}`}});if(!res.ok){let d={};try{d=await res.json()}catch{}throw new Error(d.message||'Could not export subscriptions')}const blob=await res.blob();const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='subly-subscriptions.csv';document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);setSettingsMessage('Your CSV export has been downloaded.')}catch(e){setSettingsError(e.message)}finally{setAccountBusy(false)}}
 async function deleteAccount(e){e.preventDefault();if(!window.confirm('This permanently deletes your account and all its subscriptions. Continue?'))return;setAccountBusy(true);setSettingsError('');try{await request('/settings/account',{method:'DELETE',body:JSON.stringify({password:deletePassword})});logout()}catch(e){setSettingsError(e.message)}finally{setAccountBusy(false)}}
 const updateSettingsPart=(section,key,value)=>setSettings(prev=>({...prev,[section]:{...prev[section],[key]:value}}));
 
async function load() {
    if (!token) {
        setItems([]);
        return;
    }

    setLoading(true);
    setError('');
    setItems([]);

    try {
        const response = await fetch(`${API}/subscriptions`, {
            headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        const d = await response.json();

        if (!response.ok) {
            throw new Error(d.error || d.message || 'Failed to load subscriptions');
        }

        setItems(d.data || []);

    } catch (error) {
        setItems([]);
        setError(error.message);
    } finally {
        setLoading(false);
    }
}


 useEffect(() => {
   if (token) {
     // Every successful login starts at the Overview, not the last scrolled page.
     setActiveNav('overview');
     setShowAllSubscriptions(false);
     window.scrollTo(0, 0);
     load();
   } else {
     setItems([]);
   }
 }, [token]);

 // Keep dashboard navigation in browser history so Back returns to the previous view.
 useEffect(() => {
   if (!token) return;
   currentHistoryView.current = 'overview';
   window.history.replaceState({ subly: true, view: 'overview' }, '', window.location.href);
   window.history.pushState({ subly: true, view: 'overview' }, '', window.location.href);

   const handlePopState = (event) => {
     const nextView = event.state?.subly ? event.state.view : 'overview';
     const previousView = currentHistoryView.current;

     if (nextView === 'overview' && previousView === 'overview') {
       setShowLogoutConfirm(true);
       // Keep the app entry in history while the confirmation is displayed.
       window.history.pushState({ subly: true, view: 'overview' }, '', window.location.href);
       return;
     }

     currentHistoryView.current = nextView;
     setShowLogoutConfirm(false);
     setShowAllSubscriptions(nextView === 'all-subscriptions');
     if (nextView === 'all-subscriptions') {
       setActiveNav('subscriptions');
       window.scrollTo({ top: 0, behavior: 'smooth' });
     } else if (nextView === 'settings') {
       setActiveNav('settings');
       loadSettings();
       window.scrollTo({ top: 0 });
     } else if (nextView === 'subscriptions' || nextView === 'renewals') {
       setActiveNav(nextView);
       setShowAllSubscriptions(false);
       document.getElementById(nextView)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
     } else {
       setActiveNav('overview');
       setShowAllSubscriptions(false);
       window.scrollTo({ top: 0, behavior: 'smooth' });
     }
   };

   window.addEventListener('popstate', handlePopState);
   return () => window.removeEventListener('popstate', handlePopState);
 }, [token]);

async function authenticate(e) {
    e.preventDefault();
    setError('');

    try {
        // Clear previous account data immediately
        setItems([]);
        setUser(null);

        const response = await fetch(
            `${API}/auth/${authMode === 'signup' ? 'sign-up' : 'sign-in'}`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(auth)
            }
        );

        const d = await response.json();

        if (!response.ok) {
            throw new Error(d.error || d.message || 'Login failed');
        }

        const newToken = d.data?.token;
        const newUser = d.data?.user;

        if (!newToken || !newUser) {
            throw new Error('Invalid authentication response');
        }

        // Save the NEW account credentials
        sessionStorage.setItem('subly_token', newToken);
        sessionStorage.setItem('subly_user', JSON.stringify(newUser));

        // Update React state and reset the dashboard view for the new session
        setItems([]);
        setActiveNav('overview');
        setShowAllSubscriptions(false);
        setQuery('');
        setFilter('all');
        setMobile(false);
        setUser(newUser);
        setToken(newToken);

    } catch (error) {
        setError(error.message);
    }
}
function logout() {
    setShowLogoutConfirm(false);
    currentHistoryView.current = 'overview';
    window.history.replaceState({ subly: false }, '', window.location.href);
    sessionStorage.removeItem('subly_token');
    sessionStorage.removeItem('subly_user');

    setToken('');
    setUser(null);
    setItems([]);
    setSettingsLoaded(false);
    setSettings(defaultSettings);
    setError('');

    setAuth({ name: '', email: '', password: '' });
    setAuthMode('signin');
}

 const resetForm=()=>setForm({name:'',price:'',currency:settings.currency||'INR',frequency:'monthly',category:'entertainment',startDate:todayInTimezone(settings.timezone)});
 function openAddModal(){setEditingId(null);resetForm();setError('');setShowModal(true)}
 function openEditModal(subscription){setEditingId(subscription._id);setForm({name:subscription.name||'',price:String(subscription.price??''),currency:subscription.currency||'INR',frequency:subscription.frequency||'monthly',category:subscription.category||'others',startDate:subscription.startDate?date(subscription.startDate,'YYYY-MM-DD',settings.timezone):todayInTimezone(settings.timezone)});setError('');setShowModal(true)}
 async function saveSubscription(e){e.preventDefault();setError('');setSaving(true);try{const payload={...form,price:Number(form.price),startDate:new Date(`${form.startDate}T00:00:00.000Z`).toISOString()};if(editingId){await request(`/subscriptions/${editingId}`,{method:'PUT',body:JSON.stringify(payload)})}else{await request('/subscriptions',{method:'POST',body:JSON.stringify(payload)})}setShowModal(false);setEditingId(null);resetForm();await load()}catch(e){setError(e.message)}finally{setSaving(false)}}
 async function removeSubscription(){if(!deletingSubscription||deleting)return;setError('');setDeleting(true);try{await request(`/subscriptions/${deletingSubscription._id}`,{method:'DELETE'});setDeletingSubscription(null);await load()}catch(e){setError(e.message)}finally{setDeleting(false)}}
 const visible=useMemo(()=>items.filter(s=>(filter==='all'||s.status===filter)&&`${s.name} ${s.category}`.toLowerCase().includes(query.toLowerCase())),[items,filter,query]);
 const monthly=items.filter(s=>s.status==='active').reduce((sum,s)=>sum+Number(s.price||0)*({daily:30,weekly:4.33,monthly:1,yearly:1/12}[s.frequency]||1),0);
 const upcoming=[...items].filter(s=>s.status==='active'&&s.renewalDate).sort((a,b)=>new Date(a.renewalDate)-new Date(b.renewalDate)).slice(0,4);
 if(!token)return <div className="auth-shell"><div className="auth-art"><div className="brand"><span className="brand-mark"><Wallet size={20}/></span> subly</div><div className="art-copy"><span className="eyebrow"><Sparkles size={14}/> YOUR MONEY, IN CONTROL</span><h1>Subscriptions,<br/><em>simplified.</em></h1><p>One calm space to see what you pay for, when it renews, and what deserves your money.</p><div className="art-stats"><div><b>01</b><span>Know what you spend</span></div><div><b>02</b><span>Never miss a renewal</span></div><div><b>03</b><span>Stay in control</span></div></div></div><div className="art-footer">A clearer view of your recurring world.</div></div><div className="auth-panel"><div className="auth-mobile-brand"><span className="brand-mark"><Wallet size={20}/></span> subly</div><div className="auth-card"><span className="eyebrow">WELCOME {authMode==='signup'?'ABOARD':'BACK'}</span><h2>{authMode==='signup'?'Create your account':'Sign in to Subly'}</h2><p className="muted">{authMode==='signup'?'Start making every subscription count.':'Your subscriptions are right where you left them.'}</p><form onSubmit={authenticate} className="stack-form">{authMode==='signup'&&<label>Full name<input required value={auth.name} onChange={e=>setAuth({...auth,name:e.target.value})} placeholder="Your name"/></label>}<label>Email address<input required type="email" value={auth.email} onChange={e=>setAuth({...auth,email:e.target.value})} placeholder="you@example.com"/></label><label>Password<input required minLength="8" type="password" value={auth.password} onChange={e=>setAuth({...auth,password:e.target.value})} placeholder="At least 8 characters"/></label>{error&&<div className="error">{error}</div>}<button className="primary full">{authMode==='signup'?'Create account':'Sign in'} <ArrowUpRight size={17}/></button></form><div className="switch-auth">{authMode==='signup'?'Already have an account?':'New to Subly?'} <button onClick={()=>{setAuthMode(authMode==='signup'?'signin':'signup');setError('')}}>{authMode==='signup'?'Sign in':'Create an account'}</button></div><div className="secure-note"><ShieldCheck size={15}/> Your account is protected with secure authentication</div></div></div></div>;
 const navigateToSection=(section)=>{
   const view = section === 'overview' ? 'overview' : section;
   currentHistoryView.current = view;
   window.history.pushState({ subly: true, view }, '', window.location.href);
   setActiveNav(section);
   setMobile(false);
   if(section==='overview'){
     setShowAllSubscriptions(false);
     window.scrollTo({top:0,behavior:'smooth'});
     return;
   }
   if(section==='settings'){
     setShowAllSubscriptions(false);
     loadSettings();
     window.scrollTo({top:0,behavior:'smooth'});
     return;
   }
   setShowAllSubscriptions(false);
   document.getElementById(section==='subscriptions'?'subscriptions':'renewals')?.scrollIntoView({behavior:'smooth',block:'start'});
 };
 return <div className={`app-shell theme-${settings.appearance.theme} ${settings.appearance.compactView?'compact-view':''}`}><aside className={`sidebar ${mobile?'open':''}`}><div className="brand"><span className="brand-mark"><Wallet size={20}/></span> subly</div><div className="side-label">WORKSPACE</div><button className={`nav-item ${activeNav==='overview'?'active':''}`} aria-current={activeNav==='overview'?'page':undefined} onClick={()=>navigateToSection('overview')}><LayoutDashboard size={18}/> Overview</button><button className={`nav-item ${activeNav==='subscriptions'?'active':''}`} aria-current={activeNav==='subscriptions'?'page':undefined} onClick={()=>navigateToSection('subscriptions')}><CreditCard size={18}/> My subscriptions <span className="nav-count">{items.length}</span></button><button className={`nav-item ${activeNav==='renewals'?'active':''}`} aria-current={activeNav==='renewals'?'page':undefined} onClick={()=>navigateToSection('renewals')}><CalendarDays size={18}/> Upcoming renewals</button><div className="side-label side-label-lower">PREFERENCES</div><button className={`nav-item ${activeNav==='settings'?'active':''}`} aria-current={activeNav==='settings'?'page':undefined} onClick={()=>navigateToSection('settings')}><Settings size={18}/> Settings</button><div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><CircleHelp size={18}/></div><b>Need a hand?</b><p>Keep your recurring expenses in check.</p><a href="mailto:support@example.com">Get support ↗</a></div><div className="profile"><div className="avatar">{(user?.name||'U').slice(0,1).toUpperCase()}</div><div className="profile-info"><b>{user?.name||'Your account'}</b><span>{user?.email||''}</span></div><button className="icon-btn" title="Sign out" onClick={logout}><LogOut size={17}/></button></div></div></aside>
 <main className="main"><header className="topbar"><button className="mobile-menu icon-btn" onClick={()=>setMobile(!mobile)}><Menu/></button><div className="crumb">Workspace <span>/</span> <b>{activeNav==='settings'?'Settings':showAllSubscriptions?'All subscriptions':activeNav==='renewals'?'Upcoming renewals':'Overview'}</b></div><div className="top-actions"><span className="today">{new Date().toLocaleDateString('en-IN',{timeZone:settings.timezone,weekday:'short',day:'numeric',month:'short'})}</span><button className="icon-btn notification" title="Notifications"><Bell size={18}/><i/></button><div className="top-avatar">{(user?.name||'U').slice(0,1).toUpperCase()}</div></div></header>
 <div className="content">{activeNav==='settings'?<section className="settings-page"><div className="settings-heading"><span className="eyebrow">PREFERENCES & ACCOUNT</span><h1>Settings</h1><p>Manage your Subly experience and account details.</p></div>{settingsError&&<div className="settings-message settings-error">{settingsError}</div>}{settingsMessage&&<div className="settings-message">{settingsMessage}</div>}{settingsLoading?<div className="panel empty">Loading your settings...</div>:<><form onSubmit={saveSettings} className="settings-grid"><section className="settings-card"><h3><Bell size={17}/> Notifications</h3><p>Choose which reminders Subly should schedule.</p><div className="settings-row"><div><b>Email notifications</b><small>Allow email notifications for your account.</small></div><input type="checkbox" checked={!!settings.notifications.email} onChange={e=>updateSettingsPart('notifications','email',e.target.checked)}/></div><div className="settings-row"><div><b>Renewal reminders</b><small>Receive reminders before subscriptions renew.</small></div><input type="checkbox" checked={!!settings.notifications.renewalReminders} onChange={e=>updateSettingsPart('notifications','renewalReminders',e.target.checked)}/></div><label>Remind me before renewal<select multiple value={(settings.notifications.reminderDays||[]).map(String)} onChange={e=>updateSettingsPart('notifications','reminderDays',Array.from(e.target.selectedOptions,o=>Number(o.value)))}><option value="1">1 day</option><option value="3">3 days</option><option value="7">7 days</option><option value="14">14 days</option><option value="30">30 days</option></select></label><small className="settings-note">Tip: Hold Ctrl (Windows) or Command (Mac) to select multiple reminder days.</small><div className="settings-test-email"><button type="button" className="secondary" onClick={sendTestEmail} disabled={testEmailSending||settingsLoading}>{testEmailSending?'Sending test email...':'Send test email'}</button><small className="settings-note">Send a test message to your Subly account email to check that email delivery is working.</small></div></section><section className="settings-card"><h3><Globe size={17}/> Regional preferences</h3><p>Set the defaults used throughout your account.</p><label>Default currency<select value={settings.currency} onChange={e=>{const currency=e.target.value;setSettings(v=>({...v,currency,timezone:CURRENCY_TIMEZONE[currency]||v.timezone}));setTimezoneSearch('')}}><option value="INR">INR — Indian Rupee</option><option value="USD">USD — US Dollar</option><option value="EUR">EUR — Euro</option></select></label><label>Find timezone<input type="search" value={timezoneSearch} onChange={e=>setTimezoneSearch(e.target.value)} placeholder="Search city, region or GMT offset..." /></label><label>Timezone<select value={settings.timezone} onChange={e=>setSettings(v=>({...v,timezone:e.target.value}))}>{!TIMEZONES.includes(settings.timezone)&&<option value={settings.timezone}>{timezoneLabel(settings.timezone)}</option>}{TIMEZONES.filter(zone=>(zone+' '+timezoneLabel(zone)).toLowerCase().includes(timezoneSearch.toLowerCase())).map(zone=><option key={zone} value={zone}>{timezoneLabel(zone)}</option>)}</select></label><small className="settings-note">Search by city (London, Kolkata), region (Asia, Europe), or timezone name. Changing the default currency automatically selects a matching regional timezone; you can still override it manually.</small><label>Date format<select value={settings.dateFormat} onChange={e=>setSettings(v=>({...v,dateFormat:e.target.value}))}><option>DD/MM/YYYY</option><option>MM/DD/YYYY</option><option>YYYY-MM-DD</option></select></label></section><section className="settings-card"><h3><Sparkles size={17}/> Appearance</h3><p>Save your preferred dashboard appearance.</p><label>Theme<select value={settings.appearance.theme} onChange={e=>updateSettingsPart('appearance','theme',e.target.value)}><option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option></select></label><div className="settings-row"><div><b>Compact view</b><small>Prefer a denser layout in supported views.</small></div><input type="checkbox" checked={!!settings.appearance.compactView} onChange={e=>updateSettingsPart('appearance','compactView',e.target.checked)}/></div><button className="primary settings-save" disabled={settingsSaving}>{settingsSaving?'Saving...':'Save preferences'}</button></section><section className="settings-card"><h3><Download size={17}/> Your data</h3><p>Keep a copy of your subscription information.</p><button type="button" className="secondary" disabled={accountBusy} onClick={exportData}>Download subscriptions CSV</button><small className="settings-note">Exports only the subscriptions belonging to your account.</small></section></form><div className="settings-grid" style={{marginTop:18}}><form className="settings-card" onSubmit={saveProfile}><h3><UserRound size={17}/> Profile</h3><p>Update the name and email associated with your account.</p><label>Full name<input required minLength="2" value={profileForm.name} onChange={e=>setProfileForm({...profileForm,name:e.target.value})}/></label><label>Email address<input required type="email" value={profileForm.email} onChange={e=>setProfileForm({...profileForm,email:e.target.value})}/></label><button className="primary settings-save" disabled={accountBusy}>{accountBusy?'Saving...':'Save profile'}</button></form><form className="settings-card" onSubmit={changePassword}><h3><LockKeyhole size={17}/> Security</h3><p>Change your account password.</p><label>Current password<input required type="password" autoComplete="current-password" value={passwordForm.currentPassword} onChange={e=>setPasswordForm({...passwordForm,currentPassword:e.target.value})}/></label><label>New password<input required minLength="8" type="password" autoComplete="new-password" value={passwordForm.newPassword} onChange={e=>setPasswordForm({...passwordForm,newPassword:e.target.value})}/></label><button className="primary settings-save" disabled={accountBusy}>{accountBusy?'Updating...':'Change password'}</button></form><form className="settings-card settings-danger" onSubmit={deleteAccount}><h3><Trash2 size={17}/> Delete account</h3><p>Permanently remove your account and all associated subscriptions. This cannot be undone.</p><label>Confirm your password<input required type="password" value={deletePassword} onChange={e=>setDeletePassword(e.target.value)}/></label><button className="danger-button" disabled={accountBusy}>{accountBusy?'Processing...':'Delete my account'}</button></form></div></>}</section>:showAllSubscriptions?<section className="all-subscriptions-page"><div className="all-page-heading"><div><button className="back-link" type="button" onClick={()=>{window.history.pushState({subly:true,view:'overview'},'',window.location.href);currentHistoryView.current='overview';setShowAllSubscriptions(false);setActiveNav('overview');window.scrollTo({top:0,behavior:'smooth'})}}><ArrowDownRight size={15} style={{transform:'rotate(135deg)'}}/> Back to overview</button><span className="eyebrow">YOUR SUBSCRIPTION LIBRARY</span><h1>All subscriptions</h1><p className="muted">Every recurring expense in one place. Search, filter, edit or remove any subscription.</p></div><button className="primary add-btn" onClick={openAddModal}><Plus size={17}/> Add subscription</button></div><div className="all-page-stats"><div><b>{items.length}</b><span>Total subscriptions</span></div><div><b>{items.filter(s=>s.status==='active').length}</b><span>Active</span></div><div><b>{items.filter(s=>s.status==='cancelled').length}</b><span>Cancelled</span></div><div><b>{items.filter(s=>s.status==='expired').length}</b><span>Expired</span></div></div><div className="panel all-subscriptions-panel"><div className="panel-heading"><div><h3>Subscription list</h3><p>Manage all your subscriptions from here.</p></div><span className="all-count">{visible.length} of {items.length}</span></div><div className="table-tools"><div className="searchbox"><Search size={16}/><input placeholder="Search subscriptions..." value={query} onChange={e=>setQuery(e.target.value)}/></div><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All status</option><option value="active">Active</option><option value="cancelled">Cancelled</option><option value="expired">Expired</option></select></div><div className="subscription-list">{loading?<div className="empty">Loading your subscriptions...</div>:visible.length===0?<div className="empty"><div className="empty-icon"><CreditCard/></div><b>{items.length?'No matches found':'No subscriptions yet'}</b><p>{items.length?'Try another search or status filter.':'Add your first subscription to start tracking recurring expenses.'}</p>{!items.length&&<button className="primary small" onClick={openAddModal}><Plus size={15}/> Add first subscription</button>}</div>:visible.map(s=>{const Icon=iconFor(s.category);return <div className="subscription-row" key={s._id}><div className={`service-icon ${s.category}`}><Icon size={19}/></div><div className="service-name"><b>{s.name}</b><span>{s.category||'Other'} · {s.frequency}</span></div><div className="service-renewal"><span>Next renewal</span><b>{date(s.renewalDate,settings.dateFormat,settings.timezone)}</b></div><div className="service-price"><b>{money(s.price,s.currency)}</b><span>/{s.frequency==='yearly'?'year':s.frequency==='monthly'?'month':s.frequency==='weekly'?'week':'day'}</span></div><span className={`status ${s.status}`}>{s.status}</span><div className="subscription-actions" style={{display:'flex',gap:8,marginLeft:'auto'}}><button type="button" className="icon-btn" title={`Edit ${s.name}`} aria-label={`Edit ${s.name}`} onClick={()=>openEditModal(s)}><Settings size={16}/></button><button type="button" className="icon-btn" title={`Delete ${s.name}`} aria-label={`Delete ${s.name}`} onClick={()=>setDeletingSubscription(s)}><Trash2 size={16}/></button></div></div>})}</div><div className="list-footer">Showing <b>{visible.length}</b> of <b>{items.length}</b> subscriptions <span>Synced with your account</span></div></div></section>:<><div className="welcome-row"><div><span className="eyebrow">YOUR FINANCIAL SNAPSHOT</span><h1>Good to see you, {user?.name?.split(' ')[0]||'there'} <span>✳</span></h1><p className="muted">Here's what's happening with your subscriptions.</p></div><button className="primary add-btn" onClick={openAddModal}><Plus size={18}/> Add subscription</button></div>
 {error&&<div className="error global-error"><span>{error}</span><button onClick={()=>setError('')}><X size={16}/></button></div>}
 <section className="metric-grid"><div className="metric-card dark-metric"><div className="metric-top"><span>MONTHLY COMMITMENT</span><span className="metric-icon"><Wallet size={17}/></span></div><div className="metric-value">{money(monthly)}</div><div className="metric-foot"><span className="trend"><TrendingUp size={13}/> Estimated recurring spend</span><span> / month</span></div><div className="metric-decoration">₹</div></div><div className="metric-card"><div className="metric-top"><span>ACTIVE SUBSCRIPTIONS</span><span className="metric-icon lavender"><CreditCard size={17}/></span></div><div className="metric-value">{items.filter(s=>s.status==='active').length.toString().padStart(2,'0')}</div><div className="metric-foot"><span className="positive"><ArrowUpRight size={13}/> Currently running</span></div></div><div className="metric-card"><div className="metric-top"><span>UPCOMING RENEWALS</span><span className="metric-icon peach"><CalendarDays size={17}/></span></div><div className="metric-value">{upcoming.length.toString().padStart(2,'0')}</div><div className="metric-foot"><span>Next renewals on your list</span></div></div></section>
 <section className="lower-grid"><div className="panel subscriptions-panel" id="subscriptions"><div className="panel-heading"><div><h3>Your subscriptions</h3><p>Everything you're subscribed to, in one place.</p></div><button className="text-button" onClick={()=>{window.history.pushState({subly:true,view:'all-subscriptions'},'',window.location.href);currentHistoryView.current='all-subscriptions';setFilter('all');setQuery('');setShowAllSubscriptions(true);setActiveNav('subscriptions');window.scrollTo({top:0,behavior:'smooth'})}}>View all <ArrowUpRight size={15}/></button></div><div className="table-tools"><div className="searchbox"><Search size={16}/><input placeholder="Search subscriptions..." value={query} onChange={e=>setQuery(e.target.value)}/></div><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All status</option><option value="active">Active</option><option value="cancelled">Cancelled</option><option value="expired">Expired</option></select></div><div className="subscription-list">{loading?<div className="empty">Loading your subscriptions...</div>:visible.length===0?<div className="empty"><div className="empty-icon"><CreditCard/></div><b>{items.length?'No matches found':'Your subscription list is looking a little empty'}</b><p>{items.length?'Try another search or status filter.':'Add your first subscription to start tracking recurring expenses.'}</p>{!items.length&&<button className="primary small" onClick={openAddModal}><Plus size={15}/> Add first subscription</button>}</div>:visible.map(s=>{const Icon=iconFor(s.category);return <div className="subscription-row" key={s._id}><div className={`service-icon ${s.category}`}><Icon size={19}/></div><div className="service-name"><b>{s.name}</b><span>{s.category||'Other'} · {s.frequency}</span></div><div className="service-renewal"><span>Next renewal</span><b>{date(s.renewalDate,settings.dateFormat,settings.timezone)}</b></div><div className="service-price"><b>{money(s.price,s.currency)}</b><span>/{s.frequency==='yearly'?'year':s.frequency==='monthly'?'month':s.frequency==='weekly'?'week':'day'}</span></div><span className={`status ${s.status}`}>{s.status}</span><div className="subscription-actions" style={{display:'flex',gap:8,marginLeft:'auto'}}><button type="button" className="icon-btn" title={`Edit ${s.name}`} aria-label={`Edit ${s.name}`} onClick={()=>openEditModal(s)}><Settings size={16}/></button><button type="button" className="icon-btn" title={`Delete ${s.name}`} aria-label={`Delete ${s.name}`} onClick={()=>setDeletingSubscription(s)}><Trash2 size={16}/></button></div></div>})}</div><div className="list-footer">Showing <b>{visible.length}</b> of <b>{items.length}</b> subscriptions <span>Synced with your account</span></div></div>
 <div className="panel renewals-panel" id="renewals"><div className="panel-heading"><div><h3>Coming up next</h3><p>Your next renewal dates.</p></div><span className="calendar-badge"><CalendarDays size={17}/></span></div><div className="renewal-list">{upcoming.length?upcoming.map(s=><div className="renewal-item" key={s._id}><div className="renewal-date"><b>{new Date(s.renewalDate).getDate()}</b><span>{new Date(s.renewalDate).toLocaleDateString('en-IN',{month:'short'})}</span></div><div className="renewal-info"><b>{s.name}</b><span>{s.frequency} plan</span></div><strong>{money(s.price,s.currency)}</strong></div>):<div className="empty compact">No upcoming renewals yet.</div>}</div><div className="reminder-note"><div><Bell size={16}/></div><p><b>Stay one step ahead</b><br/>Reminder workflows are scheduled by the backend for new subscriptions.</p></div></div></section>
 <footer className="footer"><span>© {new Date().getFullYear()} Subly. Spend with intention.</span><span><ShieldCheck size={14}/> Your data stays yours</span></footer></>}</div></main>
 {deletingSubscription&&<div className="delete-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget&&!deleting)setDeletingSubscription(null)}}><section className="delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-title" aria-describedby="delete-description"><div className="delete-dialog-icon"><Trash2 size={23}/></div><span className="eyebrow">REMOVE SUBSCRIPTION</span><h2 id="delete-title">Delete {deletingSubscription.name}?</h2><p id="delete-description">This subscription will be permanently removed from your Subly account. This action can't be undone.</p><div className="delete-dialog-details"><span>Subscription</span><strong>{deletingSubscription.name}</strong><span>Amount</span><strong>{money(deletingSubscription.price,deletingSubscription.currency)} / {deletingSubscription.frequency}</strong></div><div className="delete-dialog-actions"><button type="button" className="secondary" disabled={deleting} onClick={()=>setDeletingSubscription(null)}>Keep subscription</button><button type="button" className="delete-confirm-btn" disabled={deleting} onClick={removeSubscription}>{deleting?<><span className="delete-spinner"/> Deleting...</>:<><Trash2 size={16}/> Delete permanently</>}</button></div></section></div>}
 {showLogoutConfirm&&<div className="delete-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShowLogoutConfirm(false)}}><section className="delete-dialog" role="alertdialog" aria-modal="true" aria-labelledby="logout-title" aria-describedby="logout-description"><div className="delete-dialog-icon"><LogOut size={23}/></div><span className="eyebrow">LEAVING SUBLY?</span><h2 id="logout-title">Log out of your account?</h2><p id="logout-description">You're on the Overview. Would you like to log out and return to the authentication page?</p><div className="delete-dialog-actions"><button type="button" className="secondary" onClick={()=>setShowLogoutConfirm(false)}>Stay logged in</button><button type="button" className="delete-confirm-btn" onClick={logout}><LogOut size={16}/> Log out</button></div></section></div>}
 {showModal&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShowModal(false)}}><div className="modal"><div className="modal-head"><div><span className="eyebrow">{editingId?'UPDATE RECURRING EXPENSE':'NEW RECURRING EXPENSE'}</span><h2>{editingId?'Edit subscription':'Add a subscription'}</h2><p className="muted">{editingId?'Update the details of this subscription.':"Add the details and we'll keep an eye on renewal."}</p></div><button className="icon-btn" onClick={()=>setShowModal(false)}><X/></button></div><form className="stack-form" onSubmit={saveSubscription}><label>Subscription name<input required minLength="2" maxLength="100" placeholder="e.g. Spotify Premium" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label><div className="form-two"><label>Price<input required type="number" min="0.01" step="0.01" placeholder="199" value={form.price} onChange={e=>setForm({...form,price:e.target.value})}/></label><label>Currency<select value={form.currency} onChange={e=>setForm({...form,currency:e.target.value})}><option>INR</option><option>USD</option><option>EUR</option></select></label></div><div className="form-two"><label>Billing cycle<select value={form.frequency} onChange={e=>setForm({...form,frequency:e.target.value})}><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="yearly">Yearly</option></select></label><label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{['entertainment','technology','games','finance','sports','lifestyle','political','others'].map(x=><option key={x} value={x}>{x[0].toUpperCase()+x.slice(1)}</option>)}</select></label></div><label>Start date<input required type="date" max={todayInTimezone(settings.timezone)} value={form.startDate} onChange={e=>setForm({...form,startDate:e.target.value})}/></label><div className="modal-actions"><button type="button" className="secondary" onClick={()=>{setShowModal(false);setEditingId(null)}}>Cancel</button><button className="primary" disabled={saving}>{saving?(editingId?'Saving...':'Adding...'):(editingId?'Save changes':'Add subscription')}</button></div></form></div></div>}
 </div>
}

createRoot(document.getElementById('root')).render(<App/>);
