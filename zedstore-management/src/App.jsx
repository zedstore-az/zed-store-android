import React,{useEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {createClient} from '@supabase/supabase-js';
import BIRM_CATEGORIES from './data/birmarketCategories.json';
import {LayoutDashboard,Boxes,Package,ShoppingCart,BadgeDollarSign,Calculator,Ban,ChartNoAxesCombined,Settings,LogOut,Plus,Search,RefreshCw,ArrowDownToLine,Pencil,Trash2,X,CheckCircle2,Wallet,TrendingUp,AlertTriangle,CalendarDays,Menu,Bot,Bell,History,ScanBarcode,Camera,RotateCcw,FileText,Users,MessageSquareText,Moon,Sun,ExternalLink} from 'lucide-react';
import './styles.css';
import OrderBoxesManager from './OrderBoxesManager.jsx';
import CashSales from './CashSales.jsx';
import CalculatorPanel from './CalculatorPanel.jsx';
import BirmarketInbox from './BirmarketInbox.jsx';
import DeleteStorePanel from './DeleteStorePanel.jsx';
import AIManager from './AIManager.jsx';
import {NotificationPanel,ActivityPanel} from './AutomationPanels.jsx';
import {BarcodePanel,BarcodePrintButton} from './InventoryTools.jsx';
import {ReceiptPanel,ProductRankingPanel,MobileAlerts} from './FinanceTools.jsx';
import {DashboardPanel,PurchasesPanel,SecurityPanel,SupplierManagerPanel} from './OwnerTools.jsx';
import {StockMovementsPanel} from './ReturnsStock.jsx';
import {CustomerAnalyticsPanel,BusinessReportsPanel,MonthlyReportsPanel} from './CustomerReports.jsx';

const sb=createClient(import.meta.env.VITE_SUPABASE_URL,import.meta.env.VITE_SUPABASE_ANON_KEY);
const fmt=n=>new Intl.NumberFormat('az-AZ',{style:'currency',currency:'AZN'}).format(Number(n||0));
function calculateProductPayout(product={}){
 const price=Math.max(0,Number(product.birmarket_price)||0);
 const category=BIRM_CATEGORIES.find(x=>x.name===String(product.category||'').trim());
 if(!category||price<=0)return {ready:false};
 const weight=Math.max(0,Number(product.weight_kg)||0);
 const dm=String(product.notes||'').match(/(?:ölçülər|olculer|dimensions)\s*[:\-]?\s*(\d+(?:[.,]\d+)?)\s*(?:x|×|\*)\s*(\d+(?:[.,]\d+)?)\s*(?:x|×|\*)\s*(\d+(?:[.,]\d+)?)/i);
 const dims=dm?dm.slice(1).map(v=>Number(v.replace(',','.'))):null;
 const hasDims=!!dims&&dims.every(v=>Number.isFinite(v)&&v>0);
 const volume=hasDims?dims[0]*dims[1]*dims[2]/1000000:null;
 const side=hasDims?Math.max(...dims)/100:null;
 let cls=0;
 if(weight>60||(volume!==null&&volume>0.46))cls=3;
 else if(weight>30||(volume!==null&&volume>0.12)||(side!==null&&side>1.2))cls=2;
 else if(weight>1||(volume!==null&&volume>0.0038)||(side!==null&&side>0.35))cls=1;
 const logistics=price<10?0:([[1,5],[2,5],[7,11],[12,15]][cls][price>=50?1:0]);
 const categoryFee=price*Number(category.rate)/100;
 const commissionBase=Math.round((categoryFee/1.18+Number.EPSILON)*100)/100;
 const commissionVat=Math.round((categoryFee-commissionBase+Number.EPSILON)*100)/100;
 const logisticsBase=Math.round((logistics/1.18+Number.EPSILON)*100)/100;
 const logisticsVat=Math.round((logistics-logisticsBase+Number.EPSILON)*100)/100;
 const bankFee=price*1.5/100;
 const payout=Math.round((price-categoryFee-bankFee-logistics+Number.EPSILON)*100)/100;
 return {ready:true,rate:Number(category.rate),categoryFee,commissionBase,commissionVat,bankFee,logistics,logisticsBase,logisticsVat,parcelName:['Paket','Standart','KQT','KQT+'][cls],payout,price};
}

const ORDER_BANK_RATES={card:1.5,credit:1.5,installment:{3:1.5,6:4,9:5,12:6,18:8.2,24:10.2}};
const normalizeTariff=s=>String(s||'').toLocaleLowerCase('az').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
function getProductTariff(product){
 const raw=String(product?.category||'').trim();
 const direct=BIRM_CATEGORIES.find(x=>x.name===raw);
 if(direct)return direct;
 const n=normalizeTariff(raw);
 const aliases={
  'agilli saatlar':'Smart saatlar və fitnes qolbaqları',
  'qulaqliqlar':'Qulaqlıqlar və qarnituralar',
  'proyektorlar':'Uşaq gecə lampaları, proyektorlar'
 };
 const alias=aliases[n];
 if(alias){const hit=BIRM_CATEGORIES.find(x=>x.name===alias);if(hit)return hit}
 return BIRM_CATEGORIES.find(x=>normalizeTariff(x.name)===n)||
  BIRM_CATEGORIES.find(x=>normalizeTariff(x.name).includes(n)||n.includes(normalizeTariff(x.name)));
}
function calculateOrderCosts(product,quantity,payment='card',months=3){
 const qty=Math.max(1,Number(quantity)||1),price=Math.max(0,Number(product?.birmarket_price)||0),total=price*qty;
 const category=getProductTariff(product);
 if(!category||!price)return {ready:false,category,total};
 const weight=Math.max(0,Number(product?.weight_kg)||0)*qty;
 const dm=String(product?.notes||'').match(/(?:ölçülər|olculer|dimensions)\s*[:\-]?\s*(\d+(?:[.,]\d+)?)\s*(?:x|×|\*)\s*(\d+(?:[.,]\d+)?)\s*(?:x|×|\*)\s*(\d+(?:[.,]\d+)?)/i);
 const dims=dm?dm.slice(1).map(v=>Number(v.replace(',','.'))):null;
 const hasDims=!!dims&&dims.every(v=>Number.isFinite(v)&&v>0);
 const volume=hasDims?dims[0]*dims[1]*dims[2]/1000000:null;
 const side=hasDims?Math.max(...dims)/100:null;
 let cls=0;
 if(weight>60||(volume!==null&&volume*qty>0.46))cls=3;
 else if(weight>30||(volume!==null&&volume*qty>0.12)||(side!==null&&side>1.2))cls=2;
 else if(weight>1||(volume!==null&&volume*qty>0.0038)||(side!==null&&side>0.35))cls=1;
 const logistics=total<10?0:([[1,5],[2,5],[7,11],[12,15]][cls][total>=50?1:0]);
 const bankRate=payment==='installment'?(ORDER_BANK_RATES.installment[Number(months)]||1.5):(ORDER_BANK_RATES[payment]||1.5);
 const commission=Math.round((total*Number(category.rate)/100+Number.EPSILON)*100)/100;
 const commissionBase=Math.round((commission/1.18+Number.EPSILON)*100)/100;
 const commissionVat=Math.round((commission-commissionBase+Number.EPSILON)*100)/100;
 const logisticsBase=Math.round((logistics/1.18+Number.EPSILON)*100)/100;
 const logisticsVat=Math.round((logistics-logisticsBase+Number.EPSILON)*100)/100;
 const bank=Math.round((total*bankRate/100+Number.EPSILON)*100)/100;
 const payout=Math.round((total-commission-bank-logistics+Number.EPSILON)*100)/100;
 return {ready:true,category,rate:Number(category.rate),total,commission,commissionBase,commissionVat,logistics,logisticsBase,logisticsVat,bankRate,bank,payout,parcelName:['Paket','Standart','KQT','KQT+'][cls]};
}

function applySingleParcelTariff(lines){
 const valid=lines.filter(line=>line?.costs?.ready);
 if(!valid.length)return lines;
 const total=valid.reduce((n,line)=>n+Number(line.costs.total||0),0);
 let weight=0,volume=0,maxSide=0,hasVolume=false;
 for(const line of valid){
  const qty=Math.max(1,Number(line.quantity)||1),product=line.product||{};
  weight+=Math.max(0,Number(product.weight_kg)||0)*qty;
  const dm=String(product.notes||'').match(/(?:ölçülər|olculer|dimensions)\s*[:\-]?\s*(\d+(?:[.,]\d+)?)\s*(?:x|×|\*)\s*(\d+(?:[.,]\d+)?)\s*(?:x|×|\*)\s*(\d+(?:[.,]\d+)?)/i);
  if(dm){
   const dims=dm.slice(1).map(v=>Number(v.replace(',','.')));
   if(dims.every(v=>Number.isFinite(v)&&v>0)){
    volume+=dims[0]*dims[1]*dims[2]/1000000*qty;
    maxSide=Math.max(maxSide,...dims.map(v=>v/100));
    hasVolume=true;
   }
  }
 }
 let cls=0;
 if(weight>60||(hasVolume&&volume>0.46))cls=3;
 else if(weight>30||(hasVolume&&volume>0.12)||maxSide>1.2)cls=2;
 else if(weight>1||(hasVolume&&volume>0.0038)||maxSide>0.35)cls=1;
 const parcelNames=['Paket','Standart','KQT','KQT+'];
 const logistics=total<10?0:([[1,5],[2,5],[7,11],[12,15]][cls][total>=50?1:0]);
 let allocated=0;
 const last=valid[valid.length-1];
 return lines.map(line=>{
  if(!line?.costs?.ready)return line;
  const share=line===last?logistics-allocated:(total>0?Math.round((logistics*Number(line.costs.total||0)/total+Number.EPSILON)*100)/100:0);
  allocated+=share;
  const previous=Number(line.costs.logistics||0);
  return {...line,costs:{...line.costs,logistics:share,parcelName:parcelNames[cls],payout:Math.round((Number(line.costs.payout||0)+previous-share+Number.EPSILON)*100)/100}};
 });
}

const dateValue=d=>{if(!d)return null;if(typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)){const [y,m,day]=d.split('-').map(Number);return new Date(y,m-1,day)}const x=new Date(d);return Number.isNaN(x.getTime())?null:x};
const formatDate=d=>{const x=dateValue(d);if(!x)return '—';return String(x.getDate()).padStart(2,'0')+'.'+String(x.getMonth()+1).padStart(2,'0')+'.'+x.getFullYear()};
const dt=d=>{const x=dateValue(d);if(!x)return '—';return formatDate(x)+', '+String(x.getHours()).padStart(2,'0')+':'+String(x.getMinutes()).padStart(2,'0')};
const cleanOrderNumber=value=>String(value||'').trim().replace(/^#+/,'')||null;
const monthKey=d=>{if(!d)return '';const x=new Date(d);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')};
const menu=[['home','İcmal',LayoutDashboard],['users','İstifadəçilər',Users],['stock','Anbarım',Boxes],['purchases','Mal qəbulu',ArrowDownToLine],['barcode','Barkod skaneri',ScanBarcode],['receipts','Qəbzlər',FileText],['orders','Sifarişlər',ShoppingCart],['cash-sales','Nağd satış',Wallet],['birmarket','Birmarket SMS',MessageSquareText],['sales','Satışlar',BadgeDollarSign],['customers','Müştəri analitikası',Users],['calc','Kalkulyator',Calculator],['cancel','Ləğv edilənlər',Ban],['stock-movements','Stok hərəkətləri',History],['reports','Hesabatlar',ChartNoAxesCombined],['documents','Sənədlər',FileText],['performance','Məhsul performansı',ChartNoAxesCombined],['analytics','Analitika',TrendingUp],['notifications','Bildirişlər',Bell],['activity','Fəaliyyət tarixçəsi',History],['ai','AI Manager',Bot],['security','Təhlükəsizlik',Settings],['settings','Tənzimləmələr',Settings]];
const navGroups=[
 {label:'İCMAL',ids:['home']},
 {label:'SATIŞ VƏ SİFARİŞ',ids:['orders','cash-sales','birmarket','sales','receipts','cancel']},
 {label:'ANBAR VƏ TƏCHİZAT',ids:['stock','stock-movements','purchases','barcode']},
 {label:'MALİYYƏ VƏ HESABAT',ids:['calc','reports','documents']},
 {label:'ANALİTİKA',ids:['customers','performance','analytics']},
 {label:'SİSTEM VƏ TƏHLÜKƏSİZLİK',ids:['users','notifications','activity','ai','security','settings']}
];
const tabPaths={users:'/users',home:'/',stock:'/products',purchases:'/purchases',barcode:'/barcode',receipts:'/receipts',orders:'/orders','cash-sales':'/cash-sales',birmarket:'/birmarket-sms',sales:'/sales',customers:'/customers',calc:'/calculator',cancel:'/cancellations','stock-movements':'/stock-movements',reports:'/reports',documents:'/documents',performance:'/performance',analytics:'/analytics',notifications:'/notifications',activity:'/activity',ai:'/ai-manager',security:'/security',settings:'/settings'};
const pathTabs=Object.fromEntries(Object.entries(tabPaths).map(([id,path])=>[path,id]));
function tabFromPath(pathname){const path=pathname.length>1&&pathname.endsWith('/')?pathname.slice(0,-1):pathname;return pathTabs[path||'/']||'home';}
async function optimizeProductImage(file){
 if(typeof createImageBitmap!=='function')return file;
 let bitmap;
 try{bitmap=await createImageBitmap(file)}catch{return file}
 try{
  const maxSide=1600,scale=Math.min(1,maxSide/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const ctx=canvas.getContext('2d');if(!ctx)return file;ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',0.82));
  if(!blob||blob.size>=file.size)return file;
  const base=file.name.replace(/\\.[^.]+$/,'');
  return new File([blob],base+'.webp',{type:'image/webp',lastModified:Date.now()});
 }finally{bitmap.close?.()}
}
function Login({recoveryRequested=false}){
 const [mode,setMode]=useState('login'),[email,E]=useState(''),[storeName,SN]=useState(''),[phone,PH]=useState('+994 '),[pass,P]=useState(''),[confirm,C]=useState(''),[code,Code]=useState(''),[err,Er]=useState(''),[message,Msg]=useState(''),[busy,Busy]=useState(false);
 const redirectTo='https://zedstore-management.onrender.com';
 useEffect(()=>{if(recoveryRequested){setMode('reset');Er('');Msg('E-poçt təsdiqləndi. İndi yeni şifrə təyin et.')}},[recoveryRequested]);
 function switchMode(next){setMode(next);Er('');Msg('');P('');C('');Code('')}
 async function go(e){
  e.preventDefault();Er('');Msg('');Busy(true);
  try{
   if(mode==='login'){
    const r=await sb.auth.signInWithPassword({email:email.trim(),password:pass});
    if(r.error){Er(r.error.message);return}
    if(!r.data.session||!r.data.user){Er('Giriş sessiyası yaradılmadı.');return}
    const access=await sb.from('admin_access').select('user_id').eq('user_id',r.data.user.id).maybeSingle();
    let approved=!!access.data;
    if(!approved){const registration=await sb.from('store_registrations').select('status').eq('user_id',r.data.user.id).maybeSingle();if(registration.error||!registration.data){await sb.auth.signOut({scope:'local'});Er('Bu hesab üçün mağaza qeydiyyatı tapılmadı.');return}if(registration.data.status!=='approved'){await sb.auth.signOut({scope:'local'});Er(registration.data.status==='pending'?'Qeydiyyat müraciətin admin təsdiqini gözləyir.':registration.data.status==='rejected'?'Mağaza qeydiyyatı rədd edilib.':'Mağazanın giriş icazəsi dayandırılıb.');return}}
    let sessionId=null;try{const part=r.data.session.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');sessionId=JSON.parse(atob(part)).session_id||null}catch{}
    const log=await sb.from('login_events').insert({owner_id:r.data.user.id,session_id:sessionId,event_type:'sign_in',device_info:(navigator.userAgent||'').slice(0,500)});
    if(log.error)console.warn('Giriş tarixçəsi yazılmadı:',log.error.message);
    return;
   }
   if(mode==='signup'){
    if(storeName.trim().length<2){Er('Mağaza adını düzgün daxil et.');return}
    if(!/^\+994 \d{2} \d{3} \d{2} \d{2}$/.test(phone.trim())){Er('Mobil nömrəni +994 XX XXX XX XX formatında daxil et.');return}
    if(pass.length<8){Er('Şifrə ən azı 8 simvol olmalıdır.');return}
    if(pass!==confirm){Er('Şifrələr eyni deyil.');return}
    const r=await sb.auth.signUp({email:email.trim(),password:pass,options:{emailRedirectTo:redirectTo,data:{store_name:storeName.trim(),phone:phone.trim()}}});
    if(r.error){Er(r.error.message);return}
    Msg('Qeydiyyat uğurla tamamlandı! Məlumatlar administratora göndərildi. Hesabınız təsdiq gözləyir. Təsdiqdən sonra sistemə daxil ola biləcəksiniz.');
    P('');C('');
    return;
   }
   if(mode==='forgot'){
    const r=await sb.auth.resetPasswordForEmail(email.trim(),{redirectTo});
    if(r.error){Er(r.error.message);return}
    Msg('Şifrəni yeniləmək üçün e-poçtuna göndərilən bərpa linkini aç. Link bu səhifəyə qayıdanda yeni şifrə təyin edə biləcəksən. Gələnlər və Spam qovluğunu yoxla.');
    return;
   }
   if(mode==='verify'){
    if(!/^\d{6}$/.test(code.trim())){Er('6 rəqəmli təsdiq kodunu daxil et.');return}
    const r=await sb.auth.verifyOtp({email:email.trim(),token:code.trim(),type:'recovery'});
    if(r.error){Er(r.error.message);return}
    setMode('reset');Msg('E-poçt təsdiqləndi. İndi yeni şifrə təyin et.');
    return;
   }
   if(mode==='reset'){
    if(pass.length<8){Er('Yeni şifrə ən azı 8 simvol olmalıdır.');return}
    if(pass!==confirm){Er('Şifrələr eyni deyil.');return}
    const r=await sb.auth.updateUser({password:pass});
    if(r.error){Er(r.error.message);return}
    await sb.auth.signOut({scope:'local'});
    setMode('login');P('');C('');Code('');
    Msg('Şifrən uğurla yeniləndi. Yeni şifrə ilə daxil ola bilərsən.');
   }
  }catch(e){Er(e?.message||'Əməliyyat zamanı xəta baş verdi.')}
  finally{Busy(false)}
 }
 const title=mode==='login'?'Xoş gəlmisən':mode==='signup'?'Qeydiyyat':mode==='forgot'?'Şifrəni bərpa et':mode==='verify'?'Təsdiq kodu':'Yeni şifrə';
 return <div className="login"><form onSubmit={go}>
  <img className="brand-logo login-logo" src="/Picsart_26-10-14_20-57-41-838.png" alt="ZED STORE loqosu"/>
  <small>ZED STORE MANAGEMENT</small><h1>{title}</h1>
  <p>{mode==='login'?'Təsdiqlənmiş mağazalar və administrator üçün giriş.':mode==='signup'?'Mağazanı qeydiyyatdan keçir. Müraciət administrator təsdiqindən sonra aktivləşəcək.':mode==='forgot'?'Hesabına bağlı e-poçt ünvanını daxil et.':mode==='verify'?'E-poçtuna gələn 6 rəqəmli kodu daxil et.': 'Hesabın üçün yeni şifrə təyin et.'}</p>
  {mode==='signup'&&<label>Mağaza adı<input type="text" autoComplete="organization" required maxLength={120} value={storeName} onChange={e=>SN(e.target.value)} placeholder="Mağazanın adı"/></label>}
  {mode==='signup'&&<label>Mobil nömrə<input type="tel" autoComplete="tel" required value={phone} onChange={e=>{const digits=e.target.value.replace(/\D/g,'').replace(/^994/,'').slice(0,9);PH('+994 '+digits.slice(0,2)+(digits.length>2?' '+digits.slice(2,5):'')+(digits.length>5?' '+digits.slice(5,7):'')+(digits.length>7?' '+digits.slice(7,9):''))}} placeholder="🇦🇿 +994 XX XXX XX XX"/></label>}
  {(mode==='login'||mode==='signup'||mode==='forgot'||mode==='verify')&&<label>E-poçt<input type="email" autoComplete="username" required value={email} onChange={e=>E(e.target.value)} disabled={mode==='verify'}/></label>}
  {mode==='verify'&&<label>6 rəqəmli təsdiq kodu<input inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" required value={code} onChange={e=>Code(e.target.value.replace(/\D/g,'').slice(0,6))}/></label>}
  {(mode==='login'||mode==='signup'||mode==='reset')&&<label>{mode==='reset'?'Yeni şifrə':'Şifrə'}<input type="password" autoComplete={mode==='login'?'current-password':'new-password'} minLength={8} required value={pass} onChange={e=>P(e.target.value)}/></label>}
  {(mode==='signup'||mode==='reset')&&<label>Şifrəni təkrar daxil et<input type="password" autoComplete="new-password" minLength={8} required value={confirm} onChange={e=>C(e.target.value)}/></label>}
  {err&&<div className="error" role="alert">{err}</div>}{message&&<div className="login-message" role="status">{message}</div>}
  <button className="primary" disabled={busy}>{busy?'Gözləyin...':mode==='login'?'Daxil ol':mode==='signup'?'Qeydiyyatdan keç':mode==='forgot'?'Bərpa linki göndər':mode==='verify'?'Kodu təsdiqlə':'Şifrəni yenilə'}</button>
  <div className="login-links">
   {mode==='login'&&<><button type="button" className="link" onClick={()=>switchMode('forgot')}>Şifrəni unutdum</button><button type="button" className="link" onClick={()=>switchMode('signup')}>Qeydiyyat</button></>}
   {mode!=='login'&&mode!=='signup'&&<button type="button" className="link" onClick={()=>switchMode('login')}>Girişə qayıt</button>}
   {mode==='signup'&&<button type="button" className="link" onClick={()=>switchMode('login')}>Artıq hesabım var — Daxil ol</button>}
  </div>
 </form></div>
}function Modal({title,close,children}){return <div className="shade" onClick={e=>e.target===e.currentTarget&&close()}><section className="modal"><header><b>{title}</b><button onClick={close}><X/></button></header>{children}</section></div>}
function BarcodeCameraModal({onDetected,close}){
 const video=useRef(null),stream=useRef(null),frame=useRef(0),detector=useRef(null),busy=useRef(false),mountedRef=useRef(true);
 const [error,setError]=useState(''),[active,setActive]=useState(false);
 useEffect(()=>{
  let mounted=true;
  mountedRef.current=true;
  const stopCamera=()=>{
   cancelAnimationFrame(frame.current);
   if(stream.current)stream.current.getTracks().forEach(track=>track.stop());
   stream.current=null;
   if(video.current)video.current.srcObject=null;
  };
  async function start(){
   try{
    if(!navigator.mediaDevices?.getUserMedia)throw new Error('Kamera bu brauzerdə əlçatan deyil. Saytı HTTPS ilə aç.');
    if(!('BarcodeDetector' in window))throw new Error('Bu brauzer canlı barkod oxumağı dəstəkləmir. Chrome-u yenilə və ya fiziki skaner ilə daxil et.');
    const supported=await window.BarcodeDetector.getSupportedFormats();
    const formats=['ean_13','ean_8','upc_a','upc_e','code_128','code_39','itf'].filter(x=>supported.includes(x));
    if(!formats.length)throw new Error('Bu kamerada dəstəklənən barkod formatı tapılmadı.');
    detector.current=new window.BarcodeDetector({formats});
    const media=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}});
    if(!mounted){media.getTracks().forEach(track=>track.stop());return;}
    stream.current=media;
    if(!video.current){stopCamera();return;}
    video.current.srcObject=media;
    await video.current.play();
    if(!mounted)return;
    setActive(true);
    const scan=async()=>{
     if(!mounted||!video.current||!stream.current)return;
     if(!busy.current&&video.current.readyState>=2){
      busy.current=true;
      try{
       const found=await detector.current.detect(video.current);
       if(found?.length){
        const value=String(found[0].rawValue||'').trim();
        if(value){stopCamera();onDetected(value);return;}
       }
      }catch{}
      busy.current=false;
     }
     frame.current=requestAnimationFrame(scan);
    };
    frame.current=requestAnimationFrame(scan);
   }catch(e){
    if(mounted)setError(e?.name==='NotAllowedError'?'Kamera icazəsi verilməyib. Telefon ayarlarından brauzerə kamera icazəsi ver.':e?.name==='NotFoundError'?'Cihazda kamera tapılmadı.':e?.message||'Kamera açıla bilmədi.');
   }
  }
  start();
  return()=>{mounted=false;mountedRef.current=false;stopCamera();};
 },[onDetected]);
 const overlay=<div role="dialog" aria-modal="true" aria-label="Barkod skaneri" onClick={e=>e.target===e.currentTarget&&close()} style={{position:'fixed',inset:0,zIndex:10000,background:'#050b14',display:'flex',flexDirection:'column',color:'#fff',overflow:'hidden',height:'100dvh',width:'100vw'}}>
  <div style={{position:'absolute',inset:0,display:'flex',alignItems:'center',justifyContent:'center',background:'#050b14'}}>
   <video ref={video} playsInline muted autoPlay style={{display:'block',width:'100%',height:'100%',objectFit:'contain',background:'#050b14'}}/>
   {!active&&!error&&<div style={{position:'absolute',inset:0,display:'grid',placeItems:'center',color:'#fff',fontSize:14}}>Kamera açılır...</div>}
   {active&&<div aria-hidden="true" style={{position:'absolute',width:'min(78vw,440px)',height:'min(30vw,150px)',border:'2px solid #35d39a',borderRadius:16,boxShadow:'0 0 0 9999px #0005',pointerEvents:'none'}}/>}
  </div>
  <header style={{position:'relative',zIndex:2,display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,padding:'max(16px,env(safe-area-inset-top)) 16px 14px',background:'linear-gradient(#050b14dd,transparent)'}}>
   <div><b style={{fontSize:16}}>Barkod skaneri</b><div style={{fontSize:12,color:'#c2ccda',marginTop:4}}>Arxa kamera · Canlı görüntü</div></div>
   <button type="button" onClick={close} aria-label="Kameranı bağla" style={{border:0,borderRadius:12,width:42,height:42,background:'#ffffff20',color:'#fff',fontSize:25,cursor:'pointer'}}>×</button>
  </header>
  <div style={{position:'relative',zIndex:2,marginTop:'auto',padding:'28px 18px max(22px,env(safe-area-inset-bottom))',textAlign:'center',background:'linear-gradient(transparent,#050b14ee)'}}>
   {error?<div role="alert" style={{padding:14,borderRadius:12,background:'#7f1d1d',color:'#fff',fontSize:13,lineHeight:1.5}}>{error}</div>:<div style={{fontSize:13,lineHeight:1.6,color:'#fff'}}>Barkodu yaşıl çərçivənin içinə gətir. Kamera görüntüsü burada canlı görünəcək və kod oxunan kimi sahəyə əlavə ediləcək.</div>}
   {!active&&error&&<button type="button" onClick={close} style={{marginTop:14,border:0,borderRadius:10,padding:'11px 18px',background:'#fff',color:'#111827',fontWeight:700}}>Bağla</button>}
  </div>
 </div>;
 return createPortal(overlay,document.body);
}
function playPremiumSmsChime(ctx){
  const now=ctx.currentTime;
  const notes=[659.25,830.61,987.77];
  notes.forEach((frequency,index)=>{
    const start=now+index*0.14;
    const master=ctx.createGain();
    master.gain.setValueAtTime(0.0001,start);
    master.gain.exponentialRampToValueAtTime(0.075,start+0.025);
    master.gain.exponentialRampToValueAtTime(0.0001,start+0.62);
    master.connect(ctx.destination);
    [[frequency,'sine',1],[frequency*2,'sine',0.16],[frequency*0.5,'triangle',0.08]].forEach(([hz,type,level])=>{
      const osc=ctx.createOscillator(),gain=ctx.createGain();
      osc.type=type;osc.frequency.setValueAtTime(hz,start);
      gain.gain.value=level;
      osc.connect(gain);gain.connect(master);
      osc.start(start);osc.stop(start+0.64);
    });
  });
}
function App(){
 const [user,U]=useState(null),[isAdmin,setIsAdmin]=useState(false),[storeRegistrations,setStoreRegistrations]=useState([]),[recoveryRequested,SetRecoveryRequested]=useState(false),[ready,R]=useState(false),[splashDone,SD]=useState(false),[tab,T]=useState(()=>tabFromPath(window.location.pathname)),[mobile,M]=useState(false),[expandedGroups,EG]=useState({'İCMAL':true,'SATIŞ VƏ SİFARİŞ':true,'ANBAR VƏ TƏCHİZAT':true,'MALİYYƏ VƏ HESABAT':true,'ANALİTİKA':true,'SİSTEM VƏ TƏHLÜKƏSİZLİK':true}),[data,D]=useState({products:[],orders:[],sales:[],cancel:[],settings:null,notifications:[],activity:[],returns:[],stockMovements:[],financeEntries:[],purchases:[],suppliers:[],loginEvents:[],birmarket:[]}),[toast,Q]=useState(''),[busy,B]=useState(false);
 const [theme,setTheme]=useState(()=>localStorage.getItem('zed_store_theme')==='dark'?'dark':'light');
 const smsSeenIds=useRef(null),smsAudioContext=useRef(null);
 const lastAutoRefreshAt=useRef(0);
 const recoveryFlowRef=useRef(false);
 useEffect(()=>{document.documentElement.dataset.theme=theme;localStorage.setItem('zed_store_theme',theme)},[theme]);
 const [storeEmail,SEmail]=useState(()=>localStorage.getItem('zed_store_contact_email')||''),[storePhone,SPhone]=useState(()=>localStorage.getItem('zed_store_contact_phone')||'');
 const [newPassword,NP]=useState(''),[confirmPassword,CP]=useState(''),[passwordBusy,PB]=useState(false);
 const [apiKeyText,AKT]=useState(''),[apiKeyBusy,AKB]=useState(false);
 const [modal,MO]=useState(''),[editing,ED]=useState(null),[search,SE]=useState(''),[filter,F]=useState('all'),[barcodeCameraTarget,setBarcodeCameraTarget]=useState('');
 const [customerSearch,CS]=useState(''); const [globalSearch,GS]=useState(''); const [selectedCustomerName,SCN]=useState(''),[ordersSearch,OS]=useState(''),[orderStatusFilter,setOrderStatusFilter]=useState('all'),[salesSearch,SSearch]=useState('');
 const globalSearchResults=useMemo(()=>{
  const q=String(globalSearch||'').normalize('NFKC').toLocaleLowerCase('az-AZ').trim();
  if(q.length<2)return [];
  const rows=[];
  for(const p of data.products){if([p.name,p.sku,p.barcode,p.category].some(v=>String(v||'').toLocaleLowerCase('az-AZ').includes(q)))rows.push({kind:'Məhsul',title:p.name,detail:[p.sku,p.barcode].filter(Boolean).join(' · ')||p.category||'Anbar',tab:'stock',id:p.id})}
  for(const o of data.orders){if([o.order_number,o.id,o.customer_name,...(o.order_items||[]).map(i=>i.product_name)].some(v=>String(v||'').toLocaleLowerCase('az-AZ').includes(q)))rows.push({kind:'Sifariş',title:'#'+(o.order_number||String(o.id||'').slice(0,8)),detail:[o.customer_name,(o.order_items||[]).map(i=>i.product_name).filter(Boolean).join(', ')].filter(Boolean).join(' · '),tab:'orders',id:o.id})}
  return rows.slice(0,10);
 },[globalSearch,data.products,data.orders]);
 const customerSearchResults=useMemo(()=>{
  const query=String(customerSearch||'').normalize('NFKC').toLocaleLowerCase('az-AZ').replace(/\\s+/g,' ').trim();
  if(query.length<2)return [];
  const matches=[];
  const add=(name,kind,record,date,phone,orderId)=>{
   const display=String(name||'').trim();
   if(!display||!display.normalize('NFKC').toLocaleLowerCase('az-AZ').includes(query))return;
   matches.push({name:display,kind,record,date,phone,orderId});
  };
  const ordersById=new Map(data.orders.map(order=>[String(order.id),order]));
  for(const row of data.cancel){
   const order=ordersById.get(String(row.order_id||''));
   add(row.customer_name||order?.customer_name,'Ləğv edilib',row,row.cancelled_at||order?.cancelled_at,row.customer_phone||order?.customer_phone,row.order_id||order?.order_number);
  }
  for(const sale of data.sales){
   const order=ordersById.get(String(sale.order_id||''));
   if(order)add(order.customer_name,'Satış',sale,sale.sold_at||sale.created_at,order.customer_phone,order.order_number);
  }
  const unique=new Map();
  for(const item of matches){
   const key=[item.name.normalize('NFKC').toLocaleLowerCase('az-AZ').replace(/\\s+/g,' ').trim(),item.kind,String(item.orderId||item.record?.id||'')].join('|');
   if(!unique.has(key))unique.set(key,item);
  }
  return [...unique.values()].sort((x,y)=>new Date(y.date||0)-new Date(x.date||0)).slice(0,12);
 },[customerSearch,data.orders,data.cancel,data.sales]);
 const customerHistory=useMemo(()=>{const key=String(selectedCustomerName||'').normalize('NFKC').replace(/\\s+/g,' ').trim().toLocaleLowerCase('az-AZ');if(!key)return {orders:[],cancellations:[],sales:[]};const matches=value=>String(value||'').normalize('NFKC').replace(/\\s+/g,' ').trim().toLocaleLowerCase('az-AZ')===key;const sales=data.sales.filter(sale=>{const order=data.orders.find(row=>String(row.id)===String(sale.order_id||''));return matches(order?.customer_name)});const soldOrderIds=new Set(sales.map(row=>String(row.order_id)));const orders=data.orders.filter(row=>soldOrderIds.has(String(row.id))&&row.delivery_status==='delivered');const ids=new Set(data.orders.filter(row=>matches(row.customer_name)).map(row=>String(row.id)));return {orders,cancellations:data.cancel.filter(row=>matches(row.customer_name)||ids.has(String(row.order_id||''))),sales};},[selectedCustomerName,data.orders,data.cancel,data.sales]);
 const orderStatusTabs=[['new','Yeni'],['ready','Təhvilə hazır'],['courier','Kuryerə verilib'],['pickup_point','Çatdırılma məntəqəsində'],['pudo','PUDO-da'],['delivered','Təhvil'],['all','Hamısı']]; const orderStatusCounts=useMemo(()=>{const rows=data.orders.filter(row=>row.delivery_status!=='cancelled');return {all:rows.length,...Object.fromEntries(orderStatusTabs.filter(([key])=>key!=='all').map(([key])=>[key,rows.filter(row=>(row.delivery_status||'new')===key).length]))};},[data.orders]); const filteredOrders=useMemo(()=>{const q=String(ordersSearch||'').normalize('NFKC').toLocaleLowerCase('az-AZ').trim();let rows=data.orders.filter(row=>row.delivery_status!=='cancelled');if(orderStatusFilter!=='all')rows=rows.filter(row=>(row.delivery_status||'new')===orderStatusFilter);if(!q)return rows;return rows.filter(row=>[row.order_number,row.id,row.customer_name,row.customer_phone,...(row.order_items||[]).map(item=>item.product_name)].some(value=>String(value||'').toLocaleLowerCase('az-AZ').includes(q)));},[ordersSearch,data.orders,orderStatusFilter]);

 const [cancelTarget,CT]=useState(null),[cancelReason,CR]=useState(''),[archiveTarget,AT]=useState(null);
 const [adminCancelTarget,ACT]=useState(null),[adminCancelPassword,ACP]=useState(''),[adminCancelBusy,ACB]=useState(false);
 const [actionCurrentPassword,ACU]=useState(''),[actionNewPassword,ACN]=useState(''),[actionRepeatPassword,ACR]=useState(''),[actionPasswordBusy,APB]=useState(false);
 const [cancelDates,CD]=useState([]),[cancelDateDraft,CDD]=useState(new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10));
 const [cancelView,SCV]=useState('pending');
 const [orderEditTarget,OET]=useState(null),[orderEditPayment,OEP]=useState('card'),[orderEditMonths,OEM]=useState(3),[orderEditNumber,OEN]=useState(''),[orderEditAddress,OEA]=useState(''),[selectedRepeatCustomer,SR]=useState('');
 const [saleEditTarget,SET]=useState(null),[saleEditForm,SEF]=useState({});
 const [selectedStockCategory,SSC]=useState(null),[stockCategoryFilter,SCF]=useState('all'),[stockBrandFilter,SBF]=useState('all'),[stockSort,SSO]=useState('name');
 const [p,SP]=useState({name:'',sku:'',barcode:'',link_url:'',category:'',brand:'',supplier_id:'',cost_price:0,sale_price:0,birmarket_price:0,weight_kg:0,stock_qty:0,low_stock_threshold:1,description:'',notes:''});const [productImages,PI]=useState([]),[newImages,NI]=useState([]),[categoryOpen,CO]=useState(false);
 const [o,SO]=useState({customer_name:'',customer_phone:'',product_id:'',quantity:1,delivery_address:'',source:'Birmarket',payment:'card',months:3});const [orderProductSearch,OPS]=useState('');const [orderItems,SOI]=useState([]);const [orderBoxes,OB]=useState([]);
 const [c,SC]=useState({cost:'',price:'',category:'',payment:'card',months:3,weight:'',length:'',width:'',height:'',qty:1});
 const [sett,SS]=useState({store_name:'ZED STORE',default_marketplace_commission_pct:8,default_logistics_fee:0,default_bank_fee:0});
 useEffect(()=>{
  const splashTimer=setTimeout(()=>SD(true),2400);
  const sessionFallback=setTimeout(()=>{console.warn('ZED STORE: session restore timed out; showing sign-in screen.');R(true)},2200);
  let active=true;
  async function acceptSession(session){
   if(!active||recoveryFlowRef.current)return;
   if(!session?.user){U(null);setIsAdmin(false);return}
   try{
    const access=await sb.from('admin_access').select('user_id').eq('user_id',session.user.id).maybeSingle();
    if(!active)return;
    if(access.data){setIsAdmin(true);U(session.user);return}
    const registration=await sb.from('store_registrations').select('status').eq('user_id',session.user.id).maybeSingle();
    if(!active)return;
    if(registration.error||registration.data?.status!=='approved'){
     await sb.auth.signOut({scope:'local'});U(null);setIsAdmin(false);return;
    }
    setIsAdmin(false);
    if(tab==='users'||tab==='birmarket')T('home');
    U(session.user);
   }catch(error){console.error('ZED STORE: account access check failed:',error);if(active){U(null);setIsAdmin(false)}}
  }
  sb.auth.getSession()
   .then(result=>{if(active)void acceptSession(result?.data?.session||null)})
   .catch(error=>{console.error('ZED STORE: session restore failed:',error);if(active){U(null);setIsAdmin(false)}})
   .finally(()=>{if(active){R(true);clearTimeout(sessionFallback)}});
  const {data:{subscription}}=sb.auth.onAuthStateChange((event,session)=>{
   if(event==='SIGNED_OUT'){U(null);setIsAdmin(false);return}
   if(event==='PASSWORD_RECOVERY'){recoveryFlowRef.current=true;SetRecoveryRequested(true);return}
   if(session)setTimeout(()=>acceptSession(session),0);
  });
  return()=>{active=false;clearTimeout(splashTimer);clearTimeout(sessionFallback);subscription.unsubscribe()};
 },[]);
 const overlayHistory=useRef({modal:'',category:null});
 const handlingOverlayPop=useRef(false);
 useEffect(()=>{
  const syncPath=()=>{
   if(modal){handlingOverlayPop.current=true;MO('');return}
   if(selectedStockCategory){handlingOverlayPop.current=true;SSC(null);SE('');F('all');return}
   T(tabFromPath(window.location.pathname));
  };
  window.addEventListener('popstate',syncPath);
  return()=>window.removeEventListener('popstate',syncPath);
 },[modal,selectedStockCategory]);
 useEffect(()=>{
  const previous=overlayHistory.current;
  const current={modal,category:selectedStockCategory};
  if(handlingOverlayPop.current){handlingOverlayPop.current=false;overlayHistory.current=current;return}
  const opened=(!previous.modal&&!!current.modal)||(!previous.category&&!!current.category);
  const closed=(!!previous.modal&&!current.modal)|| (!!previous.category&&!current.category);
  if(opened)window.history.pushState({zedOverlay:true},'');
  else if(closed&&window.history.state?.zedOverlay)window.history.back();
  overlayHistory.current=current;
 },[modal,selectedStockCategory]);
 function navigateTab(id){if((id==='users'||id==='birmarket')&&!isAdmin)return;const path=tabPaths[id]||'/';if(window.location.pathname!==path)window.history.pushState({tab:id},'',path);const group=navGroups.find(item=>item.ids.includes(id));if(group)EG(old=>({...old,[group.label]:true}));T(id);M(false)}
 const say=s=>{Q(s);setTimeout(()=>Q(''),3000)};
 async function loadAllRows(table,selection,orderColumn){
  const rows=[];let offset=0;
  while(true){
   const page=await sb.from(table).select(selection).order(orderColumn,{ascending:false}).range(offset,offset+999);
   if(page.error)return {data:null,error:page.error};
   const batch=page.data||[];rows.push(...batch);
   if(batch.length<1000)break;
   offset+=1000;
  }
  return {data:rows,error:null};
 }
 async function load(){
  if(!user)return;
  B(true);
  try{
   const [a,b,c,d,e,f,g,h,i,j,k,l,m,n,o,p]=await Promise.all([
    sb.from('products').select('*').order('created_at',{ascending:false}),
    loadAllRows('orders','*,order_items(*)','ordered_at'),
    loadAllRows('sales','*','sold_at'),
    sb.from('cancellations').select('*').order('cancelled_at',{ascending:false}),
    sb.from('store_settings').select('*').maybeSingle(),
    sb.from('chatgpt_api_keys').select('id,created_at,last_used_at,revoked_at').is('revoked_at',null).maybeSingle(),
    sb.from('notifications').select('*').order('created_at',{ascending:false}).limit(100),
    sb.from('activity_logs').select('*').order('created_at',{ascending:false}).limit(100),
    loadAllRows('returns','*','created_at'),
    loadAllRows('finance_entries','*','created_at'),
    sb.from('purchases').select('*').order('purchased_at',{ascending:false}).limit(1000),
    sb.from('suppliers').select('*').order('name',{ascending:true}).limit(500),
    sb.from('login_events').select('*').order('created_at',{ascending:false}).limit(100),
    Promise.resolve({data:[],error:null}),
    loadAllRows('stock_movements','*','created_at'),
     isAdmin?sb.from('birmarket_sms_events').select('*').order('received_at',{ascending:false}).limit(500):Promise.resolve({data:[],error:null})
   ]);
   const results=[a,b,c,d,e,f,g,h,i,j,k,l,m,n,o,p];
   const labels=['Məhsullar','Sifarişlər','Satışlar','Ləğvlər','Tənzimləmələr','API bağlantısı','Bildirişlər','Fəaliyyət tarixçəsi','Qaytarmalar','Maliyyə qeydləri','Mal qəbulu','Təchizatçılar','Giriş tarixçəsi','—','Stok hərəkətləri','Birmarket SMS'];
   const failed=results.map((x,index)=>x.error?labels[index]+': '+x.error.message:null).filter(Boolean);
   if(failed.length)say('Bəzi məlumatlar yenilənmədi; əvvəlki məlumatlar saxlanıldı. '+failed.join(' · '));
   D(prev=>({
    products:a.error?prev.products:(a.data||[]),
    orders:b.error?prev.orders:(b.data||[]),
    sales:c.error?prev.sales:(c.data||[]),
    cancel:d.error?prev.cancel:(d.data||[]),
    settings:e.error?prev.settings:e.data,
    apiKey:f.error?prev.apiKey:f.data,
    notifications:g.error?prev.notifications:(g.data||[]),
    activity:h.error?prev.activity:(h.data||[]),
    returns:i.error?prev.returns:(i.data||[]),
    stockMovements:o.error?prev.stockMovements:(o.data||[]),
    financeEntries:j.error?prev.financeEntries:(j.data||[]),
    purchases:k.error?prev.purchases:(k.data||[]),
    suppliers:l.error?prev.suppliers:(l.data||[]),
    loginEvents:m.error?prev.loginEvents:(m.data||[]),
     birmarket:p.error?prev.birmarket:(p.data||[]),
   }));
   if(!e.error&&e.data)SS(e.data);
   if(isAdmin){const registrations=await sb.from('store_registrations').select('*').order('created_at',{ascending:false});if(registrations.error)say('İstifadəçi siyahısı yüklənmədi: '+registrations.error.message);else setStoreRegistrations(registrations.data||[])}
  }catch(error){
   console.error('ZED STORE data loading failed:',error);
   say('Məlumatları yeniləmək olmadı. Ekrandakı əvvəlki məlumatlar saxlanıldı.');
  }finally{B(false);lastAutoRefreshAt.current=Date.now()}
 }
 async function refreshOrders(){if(!user)return;const result=await loadAllRows('orders','*,order_items(*)','ordered_at');if(!result.error)D(prev=>({...prev,orders:result.data||[]}))}
 useEffect(()=>{if(!user||tab!=="home")return;const channel=sb.channel("zed-overview-orders-"+user.id).on("postgres_changes",{event:"*",schema:"public",table:"orders"},()=>refreshOrders()).subscribe();return()=>{sb.removeChannel(channel)}},[user,tab]);
 useEffect(()=>{load()},[user,isAdmin]);
 useEffect(()=>{if(!user)return;const channel=sb.channel("zed-notifications-"+user.id).on("postgres_changes",{event:"*",schema:"public",table:"notifications",filter:"owner_id=eq."+user.id},async()=>{const [n,registrations]=await Promise.all([sb.from("notifications").select("*").order("created_at",{ascending:false}).limit(100),isAdmin?sb.from("store_registrations").select("*").order("created_at",{ascending:false}):Promise.resolve({data:null,error:null})]);if(!n.error)D(prev=>({...prev,notifications:n.data||[]}));if(isAdmin&&!registrations.error&&registrations.data)setStoreRegistrations(registrations.data)}).subscribe();return()=>{sb.removeChannel(channel)}},[user,isAdmin]);
 useEffect(()=>{if(!user||isAdmin)return;const channel=sb.channel("zed-store-access-"+user.id).on("postgres_changes",{event:"*",schema:"public",table:"store_registrations",filter:"user_id=eq."+user.id},payload=>{if(payload.new?.status!=="approved")sb.auth.signOut({scope:"local"})}).subscribe();return()=>{sb.removeChannel(channel)}},[user,isAdmin]);
 useEffect(()=>{
  if(!user||!Array.isArray(data.birmarket))return;
  const ids=new Set(data.birmarket.map(row=>String(row.id)));
  if(smsSeenIds.current===null){smsSeenIds.current=ids;return;}
  const arrived=data.birmarket.filter(row=>!smsSeenIds.current.has(String(row.id))&&!row.is_read);
  smsSeenIds.current=ids;
  if(!arrived.length||localStorage.getItem('zed_birmarket_sms_sound')==='off')return;
  const ctx=smsAudioContext.current;
  if(!ctx||ctx.state!=='running')return;
  try{
   playPremiumSmsChime(ctx);
  }catch(err){console.warn('SMS notification sound unavailable',err)}
 },[data.birmarket,user]);
 useEffect(()=>{
  const unlock=()=>{
   if(!smsAudioContext.current){
    const AudioCtx=window.AudioContext||window.webkitAudioContext;
    if(AudioCtx)smsAudioContext.current=new AudioCtx();
   }
   if(smsAudioContext.current?.state==='suspended')smsAudioContext.current.resume().catch(()=>{});
  };
  window.addEventListener('pointerdown',unlock,{passive:true});
  window.addEventListener('keydown',unlock);
  return()=>{window.removeEventListener('pointerdown',unlock);window.removeEventListener('keydown',unlock)};
 },[]);
 useEffect(()=>{
  if(!user)return;
  const refreshIfDue=()=>{
   if(document.visibilityState!=='visible')return;
   if(Date.now()-lastAutoRefreshAt.current<300000)return;
   lastAutoRefreshAt.current=Date.now();
   load();
  };
  const timer=setInterval(refreshIfDue,300000);
  const onVisibility=()=>{if(document.visibilityState==='visible')refreshIfDue()};
  window.addEventListener('focus',refreshIfDue);
  document.addEventListener('visibilitychange',onVisibility);
  return()=>{clearInterval(timer);window.removeEventListener('focus',refreshIfDue);document.removeEventListener('visibilitychange',onVisibility)};
 },[user]);
 const adjustedSales=useMemo(()=>data.sales.map(sale=>{const rr=data.returns.filter(r=>r.return_type==='return'&&r.order_item_id===sale.order_item_id);const q=rr.reduce((n,r)=>n+Number(r.quantity||0),0);const refund=rr.reduce((n,r)=>n+Number(r.refund_amount||0),0);const recovered=rr.filter(r=>r.item_condition==='restock').reduce((n,r)=>n+Number(sale.unit_cost||0)*Number(r.quantity||0),0);const qty=Math.max(0,Number(sale.quantity||0)-q);const cash=Math.max(0,Number(sale.transferred_amount||0)*Number(sale.quantity||0)-refund);return {...sale,quantity:qty,transferred_amount:qty?cash/qty:0,net_profit:Number(sale.net_profit||0)-refund+recovered}}),[data.sales,data.returns]);
 const filteredSales=useMemo(()=>{const q=String(salesSearch||'').normalize('NFKC').toLocaleLowerCase('az-AZ').trim();if(!q)return adjustedSales;return adjustedSales.filter(row=>{const order=data.orders.find(item=>String(item.id)===String(row.order_id||''));return [order?.order_number,order?.id,order?.customer_name,row.product_name,row.id].some(value=>String(value||'').toLocaleLowerCase('az-AZ').includes(q));});},[salesSearch,adjustedSales,data.orders]);
 const products=data.products.filter(x=>x.is_active),categoryOptions=BIRM_CATEGORIES,pending=data.orders.filter(x=>!['delivered','cancelled'].includes(x.delivery_status)),low=products.filter(x=>+x.stock_qty<=+x.low_stock_threshold),monthSales=adjustedSales.filter(x=>!!x.paid_at&&monthKey(x.paid_at)===monthKey(new Date())),profit=monthSales.reduce((a,x)=>a+ +x.net_profit,0),turnover=monthSales.reduce((a,x)=>a+ +x.transferred_amount*+x.quantity,0);
 const cancellationCounts=useMemo(()=>{const grouped=new Map();for(const row of data.cancel){const key=String(row.customer_name||'').normalize('NFKC').toLocaleLowerCase('az-AZ').replace(/\s+/g,' ').trim();if(!key)continue;const events=grouped.get(key)||new Set();events.add(String(row.order_id||row.id)+'|'+String(row.cancelled_at||''));grouped.set(key,events)}return new Map([...grouped].map(([key,events])=>[key,events.size]))},[data.cancel]);
 const repeatCancellationCustomers=[...cancellationCounts.values()].filter(count=>count>=2).length;
 const currentMonthCancellationCount=new Set(data.cancel.filter(row=>monthKey(row.cancelled_at)===monthKey(new Date())).map(row=>String(row.order_id||row.id))).size;
 const filteredCancellationRows=cancelDates.length?data.cancel.filter(row=>cancelDates.includes(new Date(row.cancelled_at).getFullYear()+'-'+String(new Date(row.cancelled_at).getMonth()+1).padStart(2,'0')+'-'+String(new Date(row.cancelled_at).getDate()).padStart(2,'0'))):data.cancel;
 const cancellationViewRows=filteredCancellationRows.filter(row=>cancelView==='returned'?row.return_status==='returned':row.return_status!=='returned');
 const returnedCancellationCount=filteredCancellationRows.filter(row=>row.return_status==='returned').length;
 const pendingCancellationCount=filteredCancellationRows.length-returnedCancellationCount;
 const repeatedCustomerDetails=useMemo(()=>{const grouped=new Map();for(const row of data.cancel){const display=(row.customer_name||'Adı qeyd edilməyib').trim()||'Adı qeyd edilməyib';const key=display.normalize('NFKC').replace(/\s+/g,' ').toLocaleLowerCase('az-AZ');if(!grouped.has(key))grouped.set(key,{key,name:display,orders:new Map()});const customer=grouped.get(key);const orderKey=row.order_id||'row:'+row.id;if(!customer.orders.has(orderKey))customer.orders.set(orderKey,{key:orderKey,orderId:row.order_id||null,cancelledAt:row.cancelled_at,items:[]});const orderEvent=customer.orders.get(orderKey);orderEvent.items.push(row);if(new Date(row.cancelled_at||0)>new Date(orderEvent.cancelledAt||0))orderEvent.cancelledAt=row.cancelled_at;}return [...grouped.values()].map(customer=>{const events=[];for(const orderEvent of customer.orders.values()){const byProduct=new Map();for(const item of orderEvent.items){const productKey=item.product_id||String(item.product_name||'').normalize('NFKC').toLocaleLowerCase('az-AZ').trim();if(!byProduct.has(productKey))byProduct.set(productKey,[]);byProduct.get(productKey).push(item)}const layers=Math.max(1,...[...byProduct.values()].map(items=>items.length));for(let layer=0;layer<layers;layer++){const items=[...byProduct.values()].map(group=>group[layer]).filter(Boolean);if(items.length)events.push({...orderEvent,key:orderEvent.key+':'+layer,items,cancelledAt:items.reduce((latest,item)=>!latest||new Date(item.cancelled_at||0)>new Date(latest)?item.cancelled_at:latest,null)})}}return {...customer,events:events.sort((a,b)=>new Date(b.cancelledAt||0)-new Date(a.cancelledAt||0))}}).filter(customer=>customer.events.length>=2).sort((a,b)=>b.events.length-a.events.length||a.name.localeCompare(b.name,'az'));},[data.cancel]);
 const stockCategoryGroups=useMemo(()=>{const groups=new Map();for(const product of products){const name=String(product.category||'').trim()||'Kateqoriyasız';const key=name.toLocaleLowerCase('az-AZ');const group=groups.get(key)||{key,name,products:[]};group.products.push(product);groups.set(key,group)}return [...groups.values()].sort((a,b)=>b.products.length-a.products.length||a.name.localeCompare(b.name,'az-AZ',{sensitivity:'base',numeric:true}))},[products]);
 const activeStockCategory=stockCategoryGroups.find(group=>group.key===selectedStockCategory)||null;
 const normalizeStockSearch=value=>String(value??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('az-AZ').trim();
 const filtered=useMemo(()=>{const tokens=normalizeStockSearch(search).split(/\s+/).filter(Boolean);return products.filter(x=>!selectedStockCategory||String(x.category||'').trim().toLocaleLowerCase('az-AZ')===selectedStockCategory||(selectedStockCategory==='kateqoriyasız'&&!String(x.category||'').trim())).filter(x=>selectedStockCategory||stockCategoryFilter==='all'||(stockCategoryFilter==='kateqoriyasız'?!String(x.category||'').trim():String(x.category||'').trim().toLocaleLowerCase('az-AZ')===stockCategoryFilter)).filter(x=>stockBrandFilter==='all'||normalizeStockSearch(x.brand)===stockBrandFilter).filter(x=>{if(!tokens.length)return true;const haystack=normalizeStockSearch([x.name,x.sku,x.barcode,x.category,x.brand].join(' '));return tokens.every(token=>haystack.includes(token))}).filter(x=>filter==='all'||(filter==='low'?Number(x.stock_qty)>0&&Number(x.stock_qty)<=Number(x.low_stock_threshold):filter==='zero'?Number(x.stock_qty)<=0:Number(x.stock_qty)>0)).sort((a,b)=>{const availability=Number(Number(b.stock_qty||0)>0)-Number(Number(a.stock_qty||0)>0);if(availability!==0)return availability;if(stockSort==='stock_desc')return Number(b.stock_qty||0)-Number(a.stock_qty||0);if(stockSort==='stock_asc')return Number(a.stock_qty||0)-Number(b.stock_qty||0);if(stockSort==='price_desc')return Number(b.sale_price||0)-Number(a.sale_price||0);if(stockSort==='price_asc')return Number(a.sale_price||0)-Number(b.sale_price||0);if(stockSort==='cost_desc')return Number(b.cost_price||0)-Number(a.cost_price||0);if(stockSort==='newest')return new Date(b.created_at||0)-new Date(a.created_at||0);return String(a.name||'').localeCompare(String(b.name||''),'az-AZ',{sensitivity:'base',numeric:true})})},[products,search,filter,selectedStockCategory,stockCategoryFilter,stockBrandFilter,stockSort]);
 const productPricing=calculateProductPayout(p);
 async function downloadProductImage(im,index){try{let blob;if(im.path){const r=await sb.storage.from('zedstore-products').download(im.path);if(r.error)throw r.error;blob=r.data}else{const r=await fetch(im.url);if(!r.ok)throw new Error('Yükləmə xətası');blob=await r.blob()}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='zedstore-mehsul-'+index+'.'+(blob.type.split('/')[1]||'jpg');document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500)}catch(err){say('Şəkli yükləmək olmadı: '+err.message)}}
 async function saveProduct(e){
 e.preventDefault();
 const pricing=calculateProductPayout(p);
 const tariffInputsChanged=!editing||p.category!==editing.category||Number(p.birmarket_price)!==Number(editing.birmarket_price);
 if(+p.birmarket_price>0&&!pricing.ready&&tariffInputsChanged){say('Birmarket qiymətini hesablamaq üçün tarif siyahısından uyğun kateqoriyanı seç.');return}
 if(!Number.isFinite(Number(p.stock_qty))||Number(p.stock_qty)<0){say('Anbar qalığı düzgün deyil');return}
 B(true);
 const oldPaths=editing?.image_paths?.length?editing.image_paths:(editing?.image_path?[editing.image_path]:[]);
 const keep=productImages.map(x=>x.path).filter(Boolean);
 const removed=oldPaths.filter(x=>!keep.includes(x));
 const uploaded=[];
 let productSaved=false;
 try{
  for(const item of newImages){
   const file=item.file;
   if(file.size>5*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('JPG, PNG və WebP; maksimum 5 MB');
   const path=user.id+'/'+crypto.randomUUID()+'.'+file.name.split('.').pop().toLowerCase();
   const up=await sb.storage.from('zedstore-products').upload(path,file);
   if(up.error)throw up.error;
   uploaded.push(path);
  }
  const paths=[...keep,...uploaded],urls=paths.map(path=>sb.storage.from('zedstore-products').getPublicUrl(path).data.publicUrl);
  const desiredStock=Number(p.stock_qty);
  const payload={...p,sku:String(p.sku??'').trim()||null,supplier_id:p.supplier_id||null,cost_price:+p.cost_price,sale_price:pricing.ready?pricing.payout:+p.sale_price,birmarket_price:+p.birmarket_price,weight_kg:+p.weight_kg,stock_qty:editing?Number(editing.stock_qty||0):0,low_stock_threshold:+p.low_stock_threshold,image_paths:paths,image_urls:urls,image_path:paths[0]||null,image_url:urls[0]||null};
  const saved=editing?await sb.from('products').update(payload).eq('id',editing.id).select().single():await sb.from('products').insert(payload).select().single();
  if(saved.error)throw saved.error;
  productSaved=true;
  const currentStock=Number(saved.data.stock_qty||0);
  if(desiredStock!==currentStock){
   const stock=await sb.rpc('set_product_stock',{p_product_id:saved.data.id,p_new_qty:desiredStock,p_note:'Məhsul kartından əl ilə stok düzəlişi'});
   if(stock.error){
    say('Məhsul məlumatları saxlandı, lakin anbar qalığı dəyişdirilmədi. Yenidən cəhd et: '+stock.error.message);
    await load();
    return;
   }
  }
  if(removed.length){const rm=await sb.storage.from('zedstore-products').remove(removed);if(rm.error)console.error('Old product images cleanup failed:',rm.error)}
  MO('');
  say('Məhsul, şəkillər və anbar tarixçəsi yadda saxlandı');
  await load();
 }catch(err){
  if(!productSaved&&uploaded.length){const cleanup=await sb.storage.from('zedstore-products').remove(uploaded);if(cleanup.error)console.error('Uploaded image cleanup failed:',cleanup.error)}
  console.error('ZED STORE product save failed:',err);
  if(err?.code==='23505'&&String(err?.message||'').includes('products_owner_id_sku_key'))say('Bu SKU kodu artıq istifadə olunur. Başqa SKU daxil et və ya SKU sahəsini boş saxla.');else say(err?.message||'Məhsulu yadda saxlamaq olmadı');
 }finally{B(false)}
}
 function generateUniqueBarcode(extra=[]){const used=new Set([...data.products,...extra].map(x=>String(x?.barcode||'').trim()).filter(Boolean));let value='';do{value='ZED'+Date.now().toString()+Math.floor(Math.random()*10000).toString().padStart(4,'0')}while(used.has(value));return value}
 function productOpen(x){ED(x);SP(x?{...x,barcode:x.barcode||'',link_url:x.link_url||''}:{name:'',sku:'',barcode:'',link_url:'',category:'',brand:'',cost_price:0,sale_price:0,birmarket_price:0,weight_kg:0,stock_qty:0,low_stock_threshold:1,description:x?.description||'',notes:x?.notes||''});PI((x?.image_urls?.length?x.image_urls:(x?.image_url?[x.image_url]:[])).map((url,i)=>({url,path:(x?.image_paths||[])[i]||(i===0?x?.image_path:null)})));NI([]);CO(false);MO('product')}
 async function archive(x){AT(x)}
 async function confirmArchive(){if(!archiveTarget)return;B(true);const r=await sb.from('products').update({is_active:false,archived_at:new Date().toISOString()}).eq('id',archiveTarget.id);B(false);if(r.error){say(r.error.message);return}AT(null);say('Məhsul anbardan silindi');load()}
 async function changeStockFromAI(productId,newQty,note){
  const {data:rows,error}=await sb.rpc('set_product_stock',{p_product_id:productId,p_new_qty:newQty,p_note:note});
  if(error)throw error;
  const result=Array.isArray(rows)?rows[0]:rows;
  if(!result)throw new Error('Anbar dəyişikliyi təsdiqlənmədi');
  await load();
  return result;
 }
 function normalizeOrderBarcode(value){
  return String(value||'').replace(/[^0-9]/g,'');
 }
 function findOrderProductByBarcode(value){
  const code=normalizeOrderBarcode(value);
  if(code.length<8)return null;
  return products.find(x=>normalizeOrderBarcode(x.barcode)===code)||null;
 }
 function selectScannedOrderProduct(value){
  const code=normalizeOrderBarcode(value);
  if(code.length<8)return;
  const exact=findOrderProductByBarcode(value);
  if(!exact){say('Bu barkodla məhsul tapılmadı: '+String(value||'').trim());return;}
  if(Number(exact.stock_qty)>0){
   SO(old=>({...old,product_id:exact.id,quantity:1}));SOI(old=>old.some(i=>i.product_id===exact.id)?old:[...old,{product_id:exact.id,quantity:1}]);
   say('Barkod oxundu — '+exact.name+' seçildi');
  }else{
   SO(old=>({...old,product_id:''}));
   say('Bu məhsul tapıldı, amma anbarda stok yoxdur.');
  }
 }
 function handleOrderProductSearch(value){
  OPS(value);
  selectScannedOrderProduct(value);
 }
 function handleOrderProductScannerKeyDown(e){
  if(e.key!=='Enter')return;
  e.preventDefault();
  selectScannedOrderProduct(e.currentTarget.value);
 }
 const chosen=products.find(x=>x.id===o.product_id),orderCosts=chosen?calculateOrderCosts(chosen,o.quantity,o.payment,o.months):{ready:false},selectedOrderLines=applySingleParcelTariff(orderItems.map(line=>{const product=products.find(x=>x.id===line.product_id);return product?{...line,product,costs:calculateOrderCosts(product,line.quantity,o.payment,o.months)}:null}).filter(Boolean)),orderBoxPreviews=orderBoxes.map(box=>{const lines=orderItems.map(line=>{const product=products.find(x=>x.id===line.product_id),quantity=Number(box.items?.[line.product_id]||0);return product&&quantity>0?{...line,quantity,product,costs:calculateOrderCosts(product,quantity,o.payment,o.months)}:null}).filter(Boolean);return {box,lines:applySingleParcelTariff(lines)}}),orderBoxAssigned=Object.fromEntries(orderItems.map(line=>[line.product_id,orderBoxes.reduce((n,b)=>n+Number(b.items?.[line.product_id]||0),0)])),orderBoxValid=orderBoxes.length>0&&orderItems.every(line=>Number(orderBoxAssigned[line.product_id]||0)===Number(line.quantity||0))&&orderBoxes.every(box=>Object.values(box.items||{}).some(q=>Number(q)>0)),orderProductMatches=products.filter(x=>+x.stock_qty>0&&(x.name+' '+(x.sku||'')+' '+(x.barcode||'')+' '+(x.category||'')).toLocaleLowerCase('az').includes(orderProductSearch.toLocaleLowerCase('az')));
 async function saveOrderAddress(order,address){
  const items=order?.order_items||[];
  if(!items.length)return;
  B(true);
  try{
   const sharedAddress=String(address||'').trim();
   for(const item of items){
    const result=await sb.rpc('update_order_item_delivery_address',{p_order_item_id:item.id,p_delivery_address:sharedAddress||null});
    if(result.error)throw result.error;
   }
   say('Vahid çatdırılma ünvanı bütün sifariş məhsullarına yadda saxlandı');
   await load();
  }catch(err){say('Ünvanı yadda saxlamaq olmadı: '+(err?.message||'Naməlum xəta'))}
  finally{B(false)}
 }
 async function saveOrder(e){
  e.preventDefault();
  if(!orderItems.length)return say('Sifarişə ən azı bir məhsul əlavə et');
  const lines=selectedOrderLines;
  for(const line of lines){
   if(!getProductTariff(line.product))return say(line.product.name+': Birmarket tarif kateqoriyasını yoxla.');
   if(!(Number(line.product.birmarket_price)>0)||!line.costs.ready)return say(line.product.name+': qiymət və sifariş xərclərini yoxla.');
   if(Number(line.quantity)<1||Number(line.quantity)>Number(line.product.stock_qty))return say(line.product.name+': anbarda kifayət qədər stok yoxdur.');
  }
  B(true);let createdOrderId=null;
  try{
   const a=await sb.from('orders').insert({customer_name:o.customer_name.trim(),customer_phone:(o.customer_phone||'').trim()||null,order_number:cleanOrderNumber(o.order_number),source:o.source,delivery_status:'new',payment_method:o.payment,installment_months:o.payment==='installment'?Number(o.months):null}).select().single();
   if(a.error)throw new Error('Sifariş qeydə alınmadı: '+a.error.message);
   createdOrderId=a.data.id;
   const payload=lines.map(({product,quantity,costs})=>({order_id:createdOrderId,product_id:product.id,product_name:product.name,product_image_url:product.image_urls?.[0]||product.image_url,quantity:Number(quantity),delivery_address:String(o.delivery_address||'').trim()||null,unit_cost:+product.cost_price,unit_sale_price:+product.sale_price,birmarket_price:+product.birmarket_price,marketplace_commission:costs.commission/Number(quantity),logistics_fee:costs.logistics/Number(quantity),bank_fee:costs.bank/Number(quantity),transferred_amount:costs.payout/Number(quantity)}));
   const z=await sb.from('order_items').insert(payload).select('id,product_id,quantity');
   if(z.error)throw new Error('Sifariş məhsulları qeydə alınmadı: '+z.error.message);
   if(orderBoxes.length){
    const boxPayload=orderBoxPreviews.map((preview,index)=>({box_number:index+1,logistics_fee:Math.round(preview.lines.reduce((n,line)=>n+Number(line.costs.logistics||0),0)*100)/100,parcel_class:preview.lines[0]?.costs.parcelName||'—',total_weight_kg:preview.lines.reduce((n,line)=>n+Number(line.product.weight_kg||0)*Number(line.quantity||0),0),total_volume_m3:preview.lines.reduce((n,line)=>{const m=String(line.product.notes||'').match(/(?:ölçülər|olculer|dimensions)\s*[:\-]?\s*(\d+(?:[.,]\d+)?)\s*(?:x|×|\*)\s*(\d+(?:[.,]\d+)?)\s*(?:x|×|\*)\s*(\d+(?:[.,]\d+)?)/i);return n+(m?m.slice(1).map(v=>Number(v.replace(',','.'))).reduce((a,b)=>a*b,1)/1000000*Number(line.quantity||0):0)},0),items:preview.lines.map(line=>({order_item_id:z.data.find(item=>item.product_id===line.product_id)?.id,quantity:Number(line.quantity)}))}));
    const itemLogistics=z.data.map(item=>({order_item_id:item.id,logistics_total:orderBoxPreviews.reduce((n,preview)=>n+preview.lines.filter(line=>line.product_id===item.product_id).reduce((x,line)=>x+Number(line.costs.logistics||0),0),0)}));
    const savedBoxes=await sb.rpc('save_order_boxes',{p_order_id:createdOrderId,p_boxes:boxPayload,p_item_logistics:itemLogistics});
    if(savedBoxes.error)throw new Error('Qutu bölgüsü saxlanmadı: '+savedBoxes.error.message);
   }
   const ready=await sb.from('orders').update({delivery_status:'ready'}).eq('id',createdOrderId);
   if(ready.error)throw new Error('Sifariş yaradıldı, amma status yenilənmədi: '+ready.error.message);
   say('Sifariş yaradıldı · '+lines.length+' məhsul · stok yeniləndi');
   MO('');SOI([]);OB([]);await load();
  }catch(error){
   console.error('ZED STORE order creation failed:',error);
   if(createdOrderId){const cleanup=await sb.from('orders').delete().eq('id',createdOrderId);if(cleanup.error)console.error('Order cleanup failed:',cleanup.error);}
   say(error?.message||'Sifariş yaradılarkən xəta baş verdi.');
  }finally{B(false)}
 }
 function openOrderEditor(order){OET(order);OEP(order.payment_method||'card');OEM(order.installment_months||3);OEN(order.order_number||'');OEA(order.order_items?.[0]?.delivery_address||'');MO('editOrder')}
 async function saveOrderPayment(e){
 e.preventDefault();
 if(!orderEditTarget)return;
 B(true);
 try{
  if(orderEditTarget.delivery_status==='cancelled'){
   const numberOnly=await sb.from('orders').update({order_number:cleanOrderNumber(orderEditNumber)}).eq('id',orderEditTarget.id);
   if(numberOnly.error)throw numberOnly.error;
   say('Ləğv edilmiş sifarişin nömrəsi yadda saxlandı');
   MO('');OET(null);await load();return;
  }
  const months=orderEditPayment==='installment'?Number(orderEditMonths):null;
  if(orderEditPayment==='installment'&&![3,6,9,12,18,24].includes(months))throw new Error('Taksit müddətini seç');
  const rate=orderEditPayment==='installment'?ORDER_BANK_RATES.installment[months]:ORDER_BANK_RATES[orderEditPayment];
  if(!Number.isFinite(Number(rate)))throw new Error('Ödəniş komissiyası tapılmadı');
  const items=orderEditTarget.order_items||[];
  if(!items.length)throw new Error('Sifarişdə məhsul tapılmadı');
  const itemUpdates=items.map(item=>{
   const qty=Math.max(1,Number(item.quantity||1));
   const total=Number(item.birmarket_price||0)*qty;
   const bankTotal=Math.round((total*rate/100+Number.EPSILON)*100)/100;
   const payoutTotal=Math.round((total-(Number(item.marketplace_commission||0)+Number(item.logistics_fee||0))*qty-bankTotal+Number.EPSILON)*100)/100;
   return {id:item.id,bank_fee:bankTotal/qty,transferred_amount:Math.max(0,payoutTotal/qty)};
  });
  const r=await sb.rpc('save_order_payment_details',{p_order_id:orderEditTarget.id,p_order_number:cleanOrderNumber(orderEditNumber),p_payment_method:orderEditPayment,p_installment_months:months,p_item_updates:itemUpdates});
  if(r.error)throw r.error;
  say('Sifariş nömrəsi və ödəniş məlumatları birlikdə yadda saxlandı');
  MO('');OET(null);await load();
 }catch(err){
  console.error('ZED STORE order payment save failed:',err);
  say('Məlumatlar saxlanmadı: '+(err?.message||'Naməlum xəta'));
 }finally{B(false)}
}
 async function status(x,s){if(s===x.delivery_status)return;if(s==='cancelled'){CT(x);CR('');return}const patch={delivery_status:s};if(s==='delivered'){patch.payment_status='unpaid';patch.paid_at=null}const r=await sb.from('orders').update(patch).eq('id',x.id);if(r.error)say(r.error.message);else{say(s==='delivered'?'Sifariş təhvil verildi və Satışlar bölməsinə keçirildi':'Sifariş statusu yeniləndi');load()}}
 async function confirmCancellation(e){e.preventDefault();if(!cancelTarget)return;const reason=cancelReason.trim();if(!reason)return say('Ləğv səbəbini mütləq qeyd et');B(true);const r=await sb.from('orders').update({delivery_status:'cancelled',cancelled_by:'ZED STORE',cancellation_reason:reason}).eq('id',cancelTarget.id);if(r.error)say('Ləğv etmək olmadı: '+r.error.message);else{say('Sifariş ləğv edildi. Məhsulun anbara qaytarılması təsdiq gözləyir.');CT(null);CR('');load()}B(false)}
 async function markCancellationReturned(row){
  if(!row?.id||row.return_status==='returned'||busy)return;
  B(true);
  try{
   const result=await sb.rpc('mark_cancellation_returned',{p_cancellation_id:row.id});
   if(result.error)throw result.error;
   const payload=result.data||{};
   if(payload.status==='already_returned'){say('Bu məhsul artıq anbara qaytarılıb.');await load();return}
   say((payload.product_name||row.product_name)+' · '+(payload.quantity||row.quantity||1)+' ədəd anbara qaytarıldı.');
   await load();
  }catch(err){
   console.error('Cancellation return confirmation failed:',err);
   say(err?.message||'Məhsulu anbara qaytarmaq mümkün olmadı.');
  }finally{B(false)}
 }
 async function paid(sale){if(!sale?.order_id)return say('Bu satış sifarişlə əlaqələndirilməyib');const v=sale.paid_at?'unpaid':'paid';const r=await sb.from('orders').update({payment_status:v,paid_at:v==='paid'?new Date().toISOString():null}).eq('id',sale.order_id).select('id').single();if(r.error)say('Ödəniş statusunu dəyişmək olmadı: '+r.error.message);else{say(v==='paid'?'Ödənilib ✅':'Ödəniş təsdiqi geri götürüldü');load()}}
 function openSaleEditor(sale){
  if(!sale?.paid_at)return say('Yalnız ödənilmiş satış redaktə edilə bilər');
  const order=sale.order_id?data.orders.find(item=>item.id===sale.order_id):null;
  if(sale.order_id&&(!order||order.payment_status!=='paid'||!order.paid_at))return say('Satışın ödənişi təsdiqlənməyib. Məlumat dəyişdirilmədi.');
  SET(sale);
  SEF({product_name:sale.product_name||'',quantity:Number(sale.quantity||1),unit_cost:Number(sale.unit_cost||0),customer_sale_price:Number(sale.customer_sale_price||0),birmarket_sale_price:Number(sale.birmarket_sale_price||0),marketplace_commission:Number(sale.marketplace_commission||0)*Number(sale.quantity||1),logistics_fee:Number(sale.logistics_fee||0)*Number(sale.quantity||1),payment_method:order?.payment_method||'card',installment_months:Number(order?.installment_months||6)});
  MO('editSale');
 }
 async function saveSaleEdit(e){
  e.preventDefault();
  if(!saleEditTarget?.paid_at||!saleEditTarget?.id)return say('Redaktə üçün satış tapılmadı');
  const order=saleEditTarget.order_id?data.orders.find(item=>item.id===saleEditTarget.order_id):null;
  if(saleEditTarget.order_id&&(!order||order.payment_status!=='paid'||!order.paid_at))return say('Yalnız ödənişi təsdiqlənmiş satış redaktə edilə bilər');
  const qty=Number(saleEditForm.quantity),cost=Number(saleEditForm.unit_cost),salePrice=Number(saleEditForm.customer_sale_price),marketPrice=Number(saleEditForm.birmarket_sale_price),commission=Number(saleEditForm.marketplace_commission),logistics=Number(saleEditForm.logistics_fee),method=saleEditForm.payment_method||'card',months=method==='installment'?Number(saleEditForm.installment_months):null;
  if(!String(saleEditForm.product_name||'').trim()||![qty,cost,salePrice,marketPrice,commission,logistics].every(Number.isFinite)||qty<1||[cost,salePrice,marketPrice,commission,logistics].some(value=>value<0))return say('Məhsul məlumatlarını və məbləğləri düzgün daxil et');
  if(method==='installment'&&![3,6,9,12,18,24].includes(months))return say('Taksit müddətini seç');
  const rate=method==='installment'?ORDER_BANK_RATES.installment[months]:ORDER_BANK_RATES[method];
  if(!Number.isFinite(Number(rate)))return say('Ödəniş komissiyası tapılmadı');
  const totalSale=marketPrice*qty;
  const bankTotal=Math.round((totalSale*rate/100+Number.EPSILON)*100)/100;
  const transferredTotal=Math.round((totalSale-commission-logistics-bankTotal+Number.EPSILON)*100)/100;
  if(transferredTotal<0)return say('Xərclərin cəmi satış məbləğindən çox ola bilməz');
  const bank=bankTotal/qty,commissionPerUnit=commission/qty,logisticsPerUnit=logistics/qty,transferred=transferredTotal/qty;
  B(true);
  try{
   if(!saleEditTarget.order_id)throw new Error('Bu satış sifarişlə əlaqəli deyil; ödəniş üsulunu dəyişmək mümkün deyil.');
   const linkedOrder=data.orders.find(item=>item.id===saleEditTarget.order_id);
   if(!linkedOrder)throw new Error('Əlaqəli sifariş tapılmadı.');
   const items=linkedOrder.order_items||[];
   if(!items.length)throw new Error('Sifarişdə məhsul tapılmadı.');
   const itemUpdates=items.map(item=>{
    const itemQty=Math.max(1,Number(item.quantity||1));
    const itemTotal=Number(item.birmarket_price||0)*itemQty;
    const itemBankTotal=Math.round((itemTotal*rate/100+Number.EPSILON)*100)/100;
    const itemPayoutTotal=Math.round((itemTotal-(Number(item.marketplace_commission||0)+Number(item.logistics_fee||0))*itemQty-itemBankTotal+Number.EPSILON)*100)/100;
    return {id:item.id,bank_fee:itemBankTotal/itemQty,transferred_amount:Math.max(0,itemPayoutTotal/itemQty)};
   });
   const rpc=await sb.rpc('save_order_payment_details',{p_order_id:linkedOrder.id,p_order_number:linkedOrder.order_number||null,p_payment_method:method,p_installment_months:months,p_item_updates:itemUpdates});
   if(rpc.error)throw rpc.error;
   if(saleEditTarget.order_item_id){
    const itemFees=await sb.from('order_items').update({marketplace_commission:commissionPerUnit,logistics_fee:logisticsPerUnit}).eq('id',saleEditTarget.order_item_id).eq('order_id',linkedOrder.id);
    if(itemFees.error)throw itemFees.error;
   }
   const result=await sb.from('sales').update({product_name:String(saleEditForm.product_name).trim(),quantity:qty,unit_cost:cost,customer_sale_price:salePrice,birmarket_sale_price:marketPrice,marketplace_commission:commissionPerUnit,logistics_fee:logisticsPerUnit,bank_fee:bank,transferred_amount:transferred}).eq('id',saleEditTarget.id).eq('paid_at',saleEditTarget.paid_at).select('id').single();
   if(result.error)throw result.error;
   say('Ödəniş üsulu, bank faizi və satış məlumatları yeniləndi.');
   MO('');SET(null);SEF({});await load();
  }catch(err){console.error('ZED STORE paid sale edit failed:',err);say('Satışı redaktə etmək olmadı: '+(err?.message||'Naməlum xəta'))}
  finally{B(false)}
 }
 async function createChatGPTKey(){AKB(true);try{const bytes=crypto.getRandomValues(new Uint8Array(32));const raw='zed_live_'+Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw));const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');const r=await sb.from('chatgpt_api_keys').insert({owner_id:user.id,key_hash:hash,label:'ChatGPT ZED STORE'}).select('id,created_at,last_used_at,revoked_at').single();if(r.error)throw r.error;AKT(raw);D(old=>({...old,apiKey:r.data}));say('API açarı yaradıldı. İndi onu təhlükəsiz yerdə saxla.')}catch(err){say('Açar yaratmaq olmadı: '+err.message)}AKB(false)}
 async function revokeChatGPTKey(){if(!data.apiKey)return;const r=await sb.from('chatgpt_api_keys').update({revoked_at:new Date().toISOString()}).eq('id',data.apiKey.id);if(r.error)say(r.error.message);else{AKT('');D(old=>({...old,apiKey:null}));say('ChatGPT bağlantısı ləğv edildi')}} 
 async function confirmAdminOrderCancellation(e){e.preventDefault();if(!adminCancelTarget||adminCancelBusy)return;ACB(true);try{const result=await sb.rpc('admin_cancel_order',{p_order_id:adminCancelTarget.id,p_password:adminCancelPassword});if(result.error)throw result.error;ACT(null);ACP('');say('Sifariş ləğv edildi və məhsul miqdarı anbara qaytarıldı.');await load()}catch(err){say(err?.message||'Sifarişi ləğv etmək mümkün olmadı.')}finally{ACB(false)}}
 async function changeOrderActionPassword(e){e.preventDefault();if(actionNewPassword!==actionRepeatPassword){say('Yeni şifrələr uyğun gəlmir');return}APB(true);try{const result=await sb.rpc('change_order_action_password',{p_current_password:actionCurrentPassword,p_new_password:actionNewPassword,p_repeat_password:actionRepeatPassword});if(result.error)throw result.error;ACU('');ACN('');ACR('');say('Sifariş ləğvetmə təsdiqləmə şifrəsi yeniləndi.')}catch(err){say(err?.message||'Təsdiqləmə şifrəsini dəyişmək olmadı.')}finally{APB(false)}}
 async function saveSettings(e){e.preventDefault();const payload=data.settings?{store_name:sett.store_name}:sett;const r=data.settings?await sb.from('store_settings').update(payload).eq('id',data.settings.id):await sb.from('store_settings').insert(payload);if(r.error){say(r.error.message);return}localStorage.setItem('zed_store_contact_email',storeEmail.trim());localStorage.setItem('zed_store_contact_phone',storePhone.trim());say('Mağaza məlumatları saxlandı');load()}
 async function changePassword(e){e.preventDefault();if(newPassword.length<8){say('Yeni şifrə ən azı 8 simvol olmalıdır');return}if(newPassword!==confirmPassword){say('Şifrələr uyğun gəlmir');return}PB(true);const r=await sb.auth.updateUser({password:newPassword});if(r.error)say(r.error.message);else{NP('');CP('');say('Şifrə uğurla dəyişdirildi')}PB(false)}
 function csv(rows,name){
  if(!rows.length)return say('Məlumat yoxdur');
  // RFC 4180 CSV: quote every cell and escape embedded quotes, commas and line breaks.
  // Comma delimiter is recognized by the mobile spreadsheet app that was opening
  // the previous semicolon-delimited export as one long column.
  // Keep decimal amounts as text in CSV so spreadsheet apps do not
  // auto-convert values such as 16.09 into calendar dates (16 Sep).
  const safeValue=value=>{
   if(typeof value==='number'&&Number.isFinite(value)&&!Number.isInteger(value)){
    const decimal=value.toFixed(2);
    return '="'+decimal+'"';
   }
   return value??'';
  };
  const quote=value=>'"'+String(safeValue(value)).replace(/"/g,'""')+'"';
  const headers=Object.keys(rows[0]);
  const lines=[headers,...rows.map(row=>headers.map(key=>row[key]))];
  const content='\ufeff'+lines.map(line=>line.map(quote).join(',')).join('\r\n');
  const blob=new Blob([content],{type:'text/csv;charset=utf-8;'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;
  a.download=name+'.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 if(!ready||!splashDone)return <div className="splash"><img src="/Picsart_26-10-14_20-57-41-838.png" alt="ZED STORE"/><span>MANAGEMENT SYSTEM</span><i/></div>;if(!user)return <Login recoveryRequested={recoveryRequested}/>;
 const heading=menu.find(x=>x[0]===tab)?.[1];

 const unreadNotifications=data.notifications.filter(x=>!x.read_at).length;
 async function readNotification(id){const readAt=new Date().toISOString();const r=await sb.from('notifications').update({read_at:readAt}).eq('id',id);if(r.error){say(r.error.message);return}D(prev=>({...prev,notifications:prev.notifications.map(row=>row.id===id?{...row,read_at:readAt}:row)}))}
 async function readAllNotifications(){const readAt=new Date().toISOString();const r=await sb.from('notifications').update({read_at:readAt}).is('read_at',null);if(r.error){say(r.error.message);return}D(prev=>({...prev,notifications:prev.notifications.map(row=>row.read_at?row:{...row,read_at:readAt})}))}
 async function openNotification(row){const destination=row.entity_type==='order'?'orders':row.entity_type==='product'?'stock':row.entity_type==='store_registration'&&isAdmin?'users':null;if(!destination){say('Bu bildiriş üçün əlaqəli bölmə tapılmadı.');return}if(!row.read_at)await readNotification(row.id);navigateTab(destination)}
 async function reviewStoreRegistration(row,status){const result=await sb.from('store_registrations').update({status,reviewed_at:new Date().toISOString(),reviewed_by:user.id}).eq('id',row.id);if(result.error){say('Status dəyişdirilmədi: '+result.error.message);return}setStoreRegistrations(old=>old.map(item=>item.id===row.id?{...item,status,reviewed_at:new Date().toISOString(),reviewed_by:user.id}:item));say(status==='approved'?'Mağaza təsdiqləndi.':status==='rejected'?'Qeydiyyat rədd edildi.':'Mağazanın girişi dayandırıldı.')}

 return <div className="shell"><aside className={'sidebar '+(mobile?'opened':'')}><div className="sidebrand"><img className="brand-mark" src="/Picsart_26-10-14_20-57-41-838.png" alt={sett.store_name||'Mağaza'}/><div><b>{sett.store_name||'ZED STORE'}</b><small>MANAGEMENT</small></div><button className="mobileclose" onClick={()=>M(false)}><X/></button></div><small className="navtitle">İDARƏETMƏ</small>{navGroups.map(group=>{const open=!!expandedGroups[group.label];return <section className="nav-group" key={group.label}><button type="button" className="nav-group-title" aria-expanded={open} onClick={()=>EG(old=>({...old,[group.label]:!old[group.label]}))}><span>{group.label}</span><span className="nav-group-toggle">{open?'−':'+'}</span></button>{open&&group.ids.map(id=>{const item=menu.find(x=>x[0]===id);if(!item||(id==='users'&&!isAdmin)||(id==='birmarket'&&!isAdmin))return null;const [key,label,I]=item;return <button key={key} className={'nav '+(tab===key?'selected':'')} aria-current={tab===key?'page':undefined} onClick={()=>navigateTab(key)}><I size={18}/>{label}{key==='orders'&&pending.length>0&&<em>{pending.length}</em>}{key==='notifications'&&unreadNotifications>0&&<em>{unreadNotifications}</em>}</button>})}</section>})}<div className="sidebrand-promo"><span>♛</span><b>ZED STORE</b><small>Daha böyük uğurlar üçün!</small></div><div className="sidebottom"><span>{user.email}</span><button className="nav" onClick={async()=>{const current=await sb.auth.getSession();let sessionId=null;try{const part=current.data.session.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');sessionId=JSON.parse(atob(part)).session_id||null}catch{}await sb.from('login_events').insert({owner_id:user.id,session_id:sessionId,event_type:'sign_out',device_info:(navigator.userAgent||'').slice(0,500)});await sb.auth.signOut({scope:'local'})}}><LogOut size={17}/> Çıxış</button></div></aside>{mobile&&<div className="overlay" onClick={()=>M(false)}/>}<main><header className="top"><button className="menubtn" onClick={()=>M(true)}><Menu/></button><div><small>{sett.store_name||'ZED STORE'} / {heading}</small><h1>{heading}</h1></div><div className="global-search"><Search size={18}/><input value={globalSearch} onChange={e=>GS(e.target.value)} placeholder="Məhsul, sifariş və ya kod axtarın... (Ctrl + K)" aria-label="Məhsul, sifariş və ya kod axtar"/>{globalSearch&&<button type="button" onClick={()=>GS('')} aria-label="Axtarışı təmizlə"><X size={15}/></button>}{globalSearch.trim().length>=2&&<div className="global-search-results">{globalSearchResults.length?globalSearchResults.map((item,index)=><button type="button" key={item.kind+'-'+item.id+'-'+index} onClick={()=>{navigateTab(item.tab);GS('')}}><span><b>{item.title}</b><small>{item.kind} · {item.detail}</small></span><em>Keç →</em></button>):<p>Axtarışa uyğun məhsul və ya sifariş tapılmadı.</p>}</div>}</div><div className="topright"><button type="button" className="theme-toggle" onClick={()=>setTheme(current=>current==='dark'?'light':'dark')} aria-label={theme==='dark'?'Açıq temaya keç':'Tünd temaya keç'} title={theme==='dark'?'Açıq tema':'Tünd tema'}>{theme==='dark'?<Sun size={17}/>:<Moon size={17}/>}</button><button type="button" className="top-date" onClick={()=>navigateTab('reports')} title="Hesabat tarixlərini seç"><CalendarDays size={17}/><span>{formatDate(new Date())}</span></button><button className="top-notifications" onClick={()=>navigateTab('notifications')} title="Bildirişlər"><Bell size={18}/>{unreadNotifications>0&&<i>{unreadNotifications}</i>}</button><div className="top-admin"><span className="top-admin-avatar">{String(user.email||'A').slice(0,1).toUpperCase()}</span><span><b>{sett.store_name||'Mağaza'}</b><small>{isAdmin?'Administrator':'Mağaza hesabı'}</small></span></div><button className="top-refresh" onClick={load} title="Yenilə"><RefreshCw size={17}/></button></div></header><div className="body">
 {busy&&<div className="busy">Məlumat yenilənir...</div>}
 {tab==='home'&&<><div className="intro"><div><small>İDARƏETMƏ PANELİ</small><h2>Biznesə nəzarət mərkəzi</h2><p>Satış, mənfəət, anbar və maliyyə vəziyyətinin canlı icmalı.</p></div><button className="primary" onClick={()=>{SO({customer_name:'',customer_phone:'',product_id:products.find(x=>+x.stock_qty>0)?.id||'',quantity:1,source:'Birmarket',payment:'card',months:3});OPS('');SOI([]);MO('order')}}><Plus size={17}/> Yeni sifariş</button></div><DashboardPanel products={products} sales={adjustedSales} financeEntries={data.financeEntries} orders={data.orders} cancellations={data.cancel} purchases={data.purchases} returns={data.returns} navigate={navigateTab} load={load}/></>}
  {tab==='users'&&isAdmin&&<><div className="toolbar"><div><h2>İstifadəçilər və mağazalar</h2><p>Yeni mağaza müraciətlərini yoxla, təsdiqlə və giriş icazəsini idarə et.</p></div><button className="outline" onClick={load}>Yenilə</button></div><div className="store-registration-stats"><div><small>Bütün müraciətlər</small><b>{storeRegistrations.length}</b></div><div><small>Təsdiq gözləyir</small><b>{storeRegistrations.filter(x=>x.status==='pending').length}</b></div><div><small>Aktiv mağazalar</small><b>{storeRegistrations.filter(x=>x.status==='approved').length}</b></div><div><small>Dayandırılıb / rədd edilib</small><b>{storeRegistrations.filter(x=>x.status==='suspended'||x.status==='rejected').length}</b></div></div><section className="panel store-registration-panel"><div className="store-registration-list">{storeRegistrations.map(row=><article className="store-registration-card" key={row.id}><div className="store-registration-main"><div><h3>{row.store_name}</h3><span className={'store-registration-status status-'+row.status}>{row.status==='pending'?'Təsdiq gözləyir':row.status==='approved'?'Aktiv':row.status==='rejected'?'Rədd edilib':'Dayandırılıb'}</span></div><p><b>E-poçt:</b> {row.email||'—'} <span>·</span> <b>Mobil:</b> {row.phone||'—'}</p><small>Qeydiyyat: {dt(row.created_at)}{row.reviewed_at?' · Son qərar: '+dt(row.reviewed_at):''}</small></div><div className="store-registration-actions">{row.status!=='approved'&&<button className="primary" onClick={()=>reviewStoreRegistration(row,'approved')}>Təsdiqlə</button>}{row.status==='pending'&&<button className="outline danger-outline" onClick={()=>reviewStoreRegistration(row,'rejected')}>Rədd et</button>}{row.status==='approved'&&<button className="outline danger-outline" onClick={()=>reviewStoreRegistration(row,'suspended')}>Girişi dayandır</button>}{row.status==='suspended'&&<button className="outline" onClick={()=>reviewStoreRegistration(row,'rejected')}>Rədd et</button>}</div></article>)}{!storeRegistrations.length&&<p className="empty">Hələ qeydiyyatdan keçən mağaza yoxdur.</p>}</div></section></>}
 {tab==='barcode'&&<BarcodePanel products={products}/>}
 
 {tab==='purchases'&&<PurchasesPanel sb={sb} user={user} products={products} purchases={data.purchases} suppliers={data.suppliers} say={say} load={load} calculateProductPayout={calculateProductPayout}/>}
 {tab==='receipts'&&<ReceiptPanel orders={data.orders} storeName={sett.store_name||'ZED STORE'} storeEmail={storeEmail} storePhone={storePhone}/>}
 {tab==='stock'&&<><div className="toolbar"><div><h2>{activeStockCategory?activeStockCategory.name:'Anbarım · Məhsul kataloqu'}</h2><p>{activeStockCategory?activeStockCategory.products.length+' məhsul bu kateqoriyadadır.':<>Məhsullar kateqoriyalar üzrə qruplaşdırılıb. <strong>{products.length} məhsul çeşidi · {products.reduce((sum,product)=>sum+Math.max(0,Number(product.stock_qty||0)),0)} ədəd stokda.</strong></>}</p></div><div className="stock-toolbar-actions">{activeStockCategory&&<button className="outline" onClick={()=>{SSC(null);SE('');F('all')}}>← Bütün kateqoriyalar</button>}<button className="primary" onClick={()=>productOpen(null)}><Plus size={16}/> Məhsul əlavə et</button></div></div><section className="stock-overview-grid" aria-label="Anbar göstəriciləri"><article><small>Məhsul çeşidi</small><b>{products.length}</b><span>Aktiv məhsullar</span></article><article><small>Ümumi stok</small><b>{products.reduce((sum,x)=>sum+Math.max(0,Number(x.stock_qty||0)),0)}</b><span>Anbardakı ədəd</span></article><article><small>Az qalan stok</small><b>{products.filter(x=>Number(x.stock_qty||0)>0&&Number(x.stock_qty||0)<=Number(x.low_stock_threshold||0)).length}</b><span>Minimum həddə çatanlar</span></article><article><small>Stokda yoxdur</small><b>{products.filter(x=>Number(x.stock_qty||0)<=0).length}</b><span>Bitmiş məhsullar</span></article></section><SupplierManagerPanel sb={sb} user={user} suppliers={data.suppliers} say={say} load={load}/>{!activeStockCategory&&<div className="tools stock-global-tools"><div className="search"><Search/><input aria-label="Bütün anbarda məhsul axtar" placeholder="Bütün anbarda axtar: məhsul adı, istənilən söz, barkod və ya SKU..." value={search} onChange={e=>SE(e.target.value)}/>{search&&<button type="button" className="stock-search-clear" onClick={()=>SE('')} aria-label="Axtarışı təmizlə"><X size={15}/></button>}</div><div className="stock-filter-row"><select aria-label="Kateqoriya filtri" value={stockCategoryFilter} onChange={e=>SCF(e.target.value)}><option value="all">Bütün kateqoriyalar</option>{stockCategoryGroups.map(g=><option key={g.key} value={g.key}>{g.name}</option>)}</select><select aria-label="Brend filtri" value={stockBrandFilter} onChange={e=>SBF(e.target.value)}><option value="all">Bütün brendlər</option>{[...new Set(products.map(x=>String(x.brand||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'az-AZ')).map(brand=><option key={brand} value={normalizeStockSearch(brand)}>{brand}</option>)}</select><select aria-label="Stok filtrini seç" value={filter} onChange={e=>F(e.target.value)}><option value="all">Bütün stok</option><option value="available">Stokda olanlar</option><option value="low">Az qalanlar</option><option value="zero">Stokda yoxdur</option></select><select aria-label="Məhsulları çeşidlə" value={stockSort} onChange={e=>SSO(e.target.value)}><option value="name">Ada görə · A–Z</option><option value="newest">Ən yeni</option><option value="stock_desc">Stok · çoxdan aza</option><option value="stock_asc">Stok · azdan çoxa</option><option value="price_desc">Satış qiyməti · yüksəkdən</option><option value="price_asc">Satış qiyməti · aşağıdan</option><option value="cost_desc">Maya dəyəri · yüksəkdən</option></select></div><div className="stock-filter-footer"><span>{filtered.length} məhsul göstərilir</span><button className="outline" onClick={()=>{SE('');F('all');SCF('all');SBF('all');SSO('name')}}>Filtrləri sıfırla</button>{(search.trim()||stockCategoryFilter!=='all'||stockBrandFilter!=='all'||filter!=='all')&&<button className="outline" onClick={()=>csv(filtered.map(x=>({Məhsul:x.name,Təchizatçı:data.suppliers.find(s=>s.id===x.supplier_id)?.name||'',SKU:x.sku,Barkod:x.barcode,Maya:x.cost_price,Satış:x.sale_price,Birmarket:x.birmarket_price,Çəki:x.weight_kg,Qalıq:x.stock_qty})),'zedstore-anbar')}><ArrowDownToLine/> CSV</button>}</div></div>}{!activeStockCategory&&!search.trim()&&stockCategoryFilter==='all'&&stockBrandFilter==='all'&&filter==='all'?<section className="stock-category-catalog" aria-label="Məhsul kateqoriyaları"><div className="stock-category-grid">{stockCategoryGroups.map(group=>{const cover=group.products.find(product=>product.image_url||(product.image_urls||[]).length);const image=cover?.image_url||(cover?.image_urls||[])[0];const total=group.products.reduce((sum,product)=>sum+Number(product.stock_qty||0),0);return <button type="button" className="stock-category-card" key={group.key} onClick={()=>{SSC(group.key);SE('');F('all')}}><span className="stock-category-cover">{image?<img src={image} alt="" loading="lazy"/>:<Boxes size={32}/>}</span><span className="stock-category-info"><b>{group.name}</b><small>{group.products.length} məhsul · {total} ədəd stok</small></span><span className="stock-category-arrow">→</span></button>})}</div>{!stockCategoryGroups.length&&<p className="empty">Hələ məhsul kateqoriyası yoxdur.</p>}</section>:<>{activeStockCategory&&<div className="tools stock-global-tools stock-category-tools"><div className="search"><Search/><input placeholder="Məhsul, SKU, barkod və ya artikul axtar" value={search} onChange={e=>SE(e.target.value)}/>{search&&<button type="button" className="stock-search-clear" onClick={()=>SE('')} aria-label="Axtarışı təmizlə"><X size={15}/></button>}</div><div className="stock-filter-row"><select aria-label="Brend filtri" value={stockBrandFilter} onChange={e=>SBF(e.target.value)}><option value="all">Bütün brendlər</option>{[...new Set(activeStockCategory.products.map(x=>String(x.brand||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'az-AZ')).map(brand=><option key={brand} value={normalizeStockSearch(brand)}>{brand}</option>)}</select><select aria-label="Stok filtrini seç" value={filter} onChange={e=>F(e.target.value)}><option value="all">Hamısı</option><option value="available">Stokda olanlar</option><option value="low">Az qalanlar</option><option value="zero">Stokda yoxdur</option></select><select aria-label="Məhsulları çeşidlə" value={stockSort} onChange={e=>SSO(e.target.value)}><option value="name">Ada görə · A–Z</option><option value="newest">Ən yeni</option><option value="stock_desc">Stok · çoxdan aza</option><option value="stock_asc">Stok · azdan çoxa</option><option value="price_desc">Satış qiyməti · yüksəkdən</option><option value="price_asc">Satış qiyməti · aşağıdan</option><option value="cost_desc">Maya dəyəri · yüksəkdən</option></select></div><div className="stock-filter-footer"><span>{filtered.length} məhsul göstərilir</span><button className="outline" onClick={()=>{SE('');F('all');SBF('all');SSO('name')}}>Filtrləri sıfırla</button><button className="outline" onClick={()=>csv(filtered.map(x=>({Məhsul:x.name,Təchizatçı:data.suppliers.find(s=>s.id===x.supplier_id)?.name||'',SKU:x.sku,Barkod:x.barcode,Maya:x.cost_price,Satış:x.sale_price,Birmarket:x.birmarket_price,Çəki:x.weight_kg,Qalıq:x.stock_qty})),'zedstore-anbar')}><ArrowDownToLine/> CSV</button></div></div>}<section className="stock-catalog" aria-label="Anbar məhsulları"><div className="stock-card-rail">{filtered.map(x=>{const images=(Array.isArray(x.image_urls)?x.image_urls:[]).filter(Boolean);if(!images.length&&x.image_url)images.push(x.image_url);const supplier=data.suppliers.find(s=>s.id===x.supplier_id)?.name||'—';return <article className="stock-product-card" key={x.id}><StockProductGallery images={images} title={x.name}/><div className="stock-card-content"><div className="stock-card-title"><div><h3>{x.name}</h3><small>{x.sku||x.category||'SKU yoxdur'}{x.barcode?' · Barkod: '+x.barcode:''}</small></div><span className={'stock-card-quantity '+(+x.stock_qty<=+x.low_stock_threshold?'low':'')}>Qalıq: {x.stock_qty}</span></div><div className="stock-card-details"><div><small>Təchizatçı</small><b>{supplier}</b></div><div><small>Maya dəyəri</small><b>{fmt(x.cost_price)}</b></div><div><small>Satış qiyməti</small><b>{fmt(x.sale_price)}</b></div><div><small>Birmarket qiyməti</small><b>{fmt(x.birmarket_price)}</b></div><div><small>Çəki</small><b>{Number(x.weight_kg||0)} kq</b></div>{x.link_url&&<div><small>Məhsul linki</small><b><a href={x.link_url} target="_blank" rel="noopener noreferrer">Linkə keç ↗</a></b></div>}</div><div className="stock-card-actions"><BarcodePrintButton product={x}/><button className="outline" onClick={()=>productOpen(x)} aria-label="Məhsulu redaktə et"><Pencil size={15}/> Redaktə et</button><button className="tiny bad" onClick={()=>archive(x)} aria-label="Məhsulu sil" title="Sil"><Trash2 size={16}/></button></div></div></article>})}{!filtered.length&&<p className="empty">{search.trim()?'Axtarışa uyğun məhsul tapılmadı.':'Məhsul yoxdur.'}</p>}</div><div className="stock-swipe-hint">{activeStockCategory?'Bu kateqoriyaya aid məhsullar göstərilir.':'Axtarış bütün kateqoriyalar üzrə aparılır.'}</div></section></>}</>} {tab==='orders'&&<><div className="toolbar"><div><h2>Sifarişlər</h2><p>Sifarişin bütün çatdırılma mərhələləri və ödənişi.</p></div><button className="primary" onClick={()=>{SO({customer_name:'',product_id:products.find(x=>+x.stock_qty>0)?.id||'',quantity:1,source:'Birmarket',payment:'card',months:3});OPS('');SOI([]);MO('order')}}><Plus/> Sifariş əlavə et</button></div><div className="record-search"><Search size={17}/><input value={ordersSearch} onChange={e=>OS(e.target.value)} placeholder="Sifariş nömrəsi, müştəri və ya məhsul axtar..." aria-label="Sifarişlərdə axtar"/>{ordersSearch&&<button type="button" onClick={()=>OS('')}><X size={15}/></button>}</div><div className="order-status-tabs" role="tablist" aria-label="Sifariş statuslarına görə filtr">{orderStatusTabs.map(([key,label])=><button type="button" role="tab" aria-selected={orderStatusFilter===key} className={orderStatusFilter===key?"active":""} key={key} onClick={()=>setOrderStatusFilter(key)}>{label} <span>{orderStatusCounts[key]||0}</span></button>)}</div><section className="panel orders-panel"><OrderTable rows={filteredOrders} status={status} paid={paid} onEdit={openOrderEditor} onAddressSave={saveOrderAddress} onAdminCancel={order=>{ACT(order);ACP('')}} busy={busy} products={data.products} client={sb} onRefresh={load}/></section></>}
 
 {tab==='cash-sales'&&<CashSales client={sb} products={products} sales={data.sales} onRefresh={load}/>}
 {tab==='stock-movements'&&<StockMovementsPanel rows={data.stockMovements} products={data.products} orders={data.orders} csv={csv}/> }
  {tab==='birmarket'&&<BirmarketInbox rows={data.birmarket} onRefresh={load} busy={busy} client={sb}/>} 
  {tab==='sales'&&<><div className="toolbar"><div><h2>Satışlar</h2><p>Təhvil verilmiş sifarişlər avtomatik satışa çevrilir.</p></div><button className="outline" onClick={()=>csv(adjustedSales.map(x=>({Tarix:dt(x.sold_at),Məhsul:x.product_name,Maya:Number(x.unit_cost||0)*Number(x.quantity||0),Miqdar:x.quantity,Birmarket:Number(x.birmarket_sale_price||0)*Number(x.quantity||0),Komissiya:Number(x.marketplace_commission||0)*Number(x.quantity||0),Logistika:Number(x.logistics_fee||0)*Number(x.quantity||0),Bank:Number(x.bank_fee||0)*Number(x.quantity||0),Köçən:Number(x.transferred_amount||0)*Number(x.quantity||0),Mənfəət:x.net_profit})),'zedstore-satislar')}><ArrowDownToLine/> CSV yüklə</button></div><div className="record-search"><Search size={17}/><input value={salesSearch} onChange={e=>SSearch(e.target.value)} placeholder="Sifariş nömrəsi, müştəri və ya məhsul axtar..." aria-label="Satışlarda axtar"/>{salesSearch&&<button type="button" onClick={()=>SSearch('')}><X size={15}/></button>}</div><section className="panel"><SalesTable rows={filteredSales} products={data.products} onPaid={paid} onEdit={openSaleEditor} getOrderNumber={id=>data.orders.find(order=>String(order.id)===String(id||''))?.order_number||String(id||'').slice(0,8).toUpperCase()} getCustomerName={id=>data.orders.find(order=>String(order.id)===String(id||''))?.customer_name||'—'}/></section></>}
 {tab==='calc'&&<><div className="toolbar"><div><h2>Mənfəət kalkulyatoru</h2><p>Komissiya, logistika və bank xərcləri çıxıldıqdan sonra.</p></div></div><CalculatorPanel/></>}
 {tab==='cancel'&&<><div className="toolbar"><div><h2>Ləğv edilənlər</h2><p>Ləğv səbəbləri, məhsul məlumatları və təkrar ləğv edən müştərilərin arxivi.</p></div></div><div className="cancel-summary"><div className="cancel-metric"><small>Ümumi ləğv qeydləri</small><b>{currentMonthCancellationCount}</b><span>{new Date().toLocaleDateString('az-AZ',{month:'long',year:'numeric'})} ayının unikal sifariş hadisələri</span></div><div className="cancel-metric warning"><small>Təkrar ləğv edən müştərilər</small><b>{repeatedCustomerDetails.length}</b><span>Ən azı 2 ləğv hadisəsi</span></div></div><section className="repeat-section"><div className="repeat-section-head"><div><span className="repeat-kicker">MÜŞTƏRİ İZLƏMƏSİ</span><h3>Təkrar ləğv edən müştərilər</h3><p>Ad-soyada görə qruplaşdırılır. Eyni sifarişdə müxtəlif məhsullar bir hadisədir, eyni məhsulun təkrar ləğv qeydləri isə ayrıca sayılır.</p></div><strong className="repeat-total">{repeatedCustomerDetails.length} müştəri</strong></div>{repeatedCustomerDetails.length?<><div className="repeat-customer-list">{repeatedCustomerDetails.map(customer=><button type="button" className={'repeat-customer-card '+(selectedRepeatCustomer===customer.key?'active':'')} key={customer.key} onClick={()=>SR(selectedRepeatCustomer===customer.key?'':customer.key)}><span className="repeat-avatar">{customer.name.split(/\s+/).slice(0,2).map(part=>part[0]||'').join('').toUpperCase()}</span><span className="repeat-customer-card-info"><b>{customer.name}</b><small>{customer.events.length} ləğv hadisəsi · {customer.events.reduce((sum,event)=>sum+event.items.reduce((n,item)=>n+(Number(item.quantity)||1),0),0)} ədəd məhsul</small></span><span className="repeat-count">{customer.events.length} dəfə</span><span className="repeat-card-action">{selectedRepeatCustomer===customer.key?'Bağla':'Detallara bax'}</span></button>)}</div>{(()=>{const customer=repeatedCustomerDetails.find(item=>item.key===selectedRepeatCustomer);return customer?<section className="repeat-customer-detail"><div className="repeat-detail-head"><div><span className="repeat-kicker">MÜŞTƏRİ LƏĞV TARİXÇƏSİ</span><h4>{customer.name}</h4><p>{customer.events.length} ləğv hadisəsi · {customer.events.reduce((sum,event)=>sum+event.items.reduce((n,item)=>n+(Number(item.quantity)||1),0),0)} ədəd məhsul</p></div><button type="button" className="outline" onClick={()=>SR('')}>Bağla</button></div><div className="repeat-events">{customer.events.map((event,index)=>{const order=data.orders.find(item=>item.id===event.orderId);return <div className="repeat-event" key={event.key}><div className="repeat-event-top"><b>Ləğv #{customer.events.length-index}</b><span>{dt(event.cancelledAt)}</span></div>{order&&<div className="repeat-order-meta"><span>Sifariş: <b>#{order.order_number||String(order.id).slice(0,8).toUpperCase()}</b></span><span>Daxilolma: <b>{dt(order.ordered_at)}</b></span><span>Mənbə: <b>{order.source||'—'}</b></span><span>Ödəniş: <b>{order.payment_status==='paid'?'Təsdiqlənib':'Gözləyir'}</b></span></div>}<div className="repeat-products">{event.items.map((item,itemIndex)=><div className="repeat-product" key={item.id||itemIndex}>{item.product_image_url?<img src={item.product_image_url} alt="" loading="lazy"/>:<div className="repeat-product-placeholder"><Boxes size={15}/></div>}<div className="repeat-product-info"><b>{item.product_name||'Məhsul adı yoxdur'}</b><small>Miqdar: {item.quantity||1} ədəd</small><small>Səbəb: {item.cancellation_reason||'Səbəb qeyd edilməyib'}</small></div></div>)}</div></div>})}</div></section>:null})()}</>:<div className="repeat-empty"><span>✓</span><b>Təkrar ləğv edən müştəri yoxdur</b><p>Müştəri ən azı iki ləğv hadisəsi etdikdə burada görünəcək.</p></div>}</section><section className="panel cancellation-archive"><div className="cancellation-archive-head"><div><h3>Bütün ləğv qeydləri</h3><p>Seçdiyin günlər üzrə ləğv tarixçəsi. Təkrar müştəri kartları bu filtrdən asılı deyil.</p></div><span>{filteredCancellationRows.length} qeyd</span></div><div className="cancel-date-filter"><div className="cancel-date-add"><label htmlFor="cancel-day">Müddət</label><div><input id="cancel-day" type="date" value={cancelDateDraft} onChange={e=>CDD(e.target.value)}/><button className="primary" type="button" disabled={!cancelDateDraft||cancelDates.includes(cancelDateDraft)} onClick={()=>CD(old=>[...old,cancelDateDraft].sort())}><CheckCircle2 size={15}/> Seç</button></div></div></div><div className="month-filter cancel-month-filter"><div className="month-filter-head"><div><b>Seçilmiş tarixlər</b><small>Gün, ay və ili seçib “Seç” düyməsinə bas. Bir neçə günü birlikdə göstərə bilərsən.</small></div><span>{cancelDates.length} gün</span></div><div className="month-chips">{cancelDates.map(d=><span className="month-chip cancel-day-chip" key={'d'+d}>{new Date(d+'T12:00:00').toLocaleDateString('az-AZ',{day:'numeric',month:'long',year:'numeric'})}<button type="button" aria-label="Günü çıxart" onClick={()=>CD(old=>old.filter(x=>x!==d))}>×</button></span>)}{!cancelDates.length&&<span className="month-empty">Tarix seçilməyib. Bütün ləğv qeydləri göstərilir.</span>}</div><div className="cancel-filter-actions"><button type="button" className="outline" onClick={()=>CD([])} disabled={!cancelDates.length}>Hamısını təmizlə</button></div></div><div className="cancel-view-tabs" role="group" aria-label="Qaytarılma statusu"><button type="button" aria-pressed={cancelView==='returned'} className={cancelView==='returned'?'active':''} style={{background:cancelView==='returned'?'linear-gradient(125deg,#1267d7,#087fe9 54%,#1558c7)':'linear-gradient(145deg,#202f45,#17263a)',borderColor:cancelView==='returned'?'#2789f5':'#344b69',color:cancelView==='returned'?'#ffffff':'#d0deef',boxShadow:cancelView==='returned'?'0 7px 22px #0878e94a, inset 0 1px 0 #ffffff35':'inset 0 1px 0 #ffffff0a, 0 8px 22px #050d1a25'}} onClick={()=>SCV('returned')}><span>Geri qayıdanlar</span><b style={{background:cancelView==='returned'?'#073b8d70':'#0c1d35a8',color:'#ffffff',borderColor:'#ffffff28'}}>{returnedCancellationCount}</b></button><button type="button" aria-pressed={cancelView==='pending'} className={cancelView==='pending'?'active':''} style={{background:cancelView==='pending'?'linear-gradient(125deg,#1267d7,#087fe9 54%,#1558c7)':'linear-gradient(145deg,#202f45,#17263a)',borderColor:cancelView==='pending'?'#2789f5':'#344b69',color:cancelView==='pending'?'#ffffff':'#d0deef',boxShadow:cancelView==='pending'?'0 7px 22px #0878e94a, inset 0 1px 0 #ffffff35':'inset 0 1px 0 #ffffff0a, 0 8px 22px #050d1a25'}} onClick={()=>SCV('pending')}><span>Qaytarma prosesində</span><b style={{background:cancelView==='pending'?'#073b8d70':'#0c1d35a8',color:'#ffffff',borderColor:'#ffffff28'}}>{pendingCancellationCount}</b></button></div><div className="record-card-list cancellation-card-list">{cancellationViewRows.map(x=>{const order=data.orders.find(item=>item.id===x.order_id);return <article className="record-card" key={x.id}><div className="record-card-media">{x.product_image_url?<img src={x.product_image_url} alt={x.product_name||'Məhsul'} loading="lazy"/>:<span className="record-card-placeholder"><Boxes size={28}/></span>}<span className="record-card-status is-bad">Ləğv edilib</span></div><div className="record-card-body"><div className="record-card-heading"><div><small>SİFARİŞ №</small><h3>#{order?.order_number||String(x.order_id||'').slice(0,8).toUpperCase()||'—'}</h3></div><strong className="record-card-quantity">{x.quantity||1} ədəd</strong></div><h4 className="record-card-product-title">{x.product_name||'Məhsul adı yoxdur'}</h4><div className="record-card-details"><div><small>Müştəri</small><b>{x.customer_name||'—'}</b></div><div><small>Ləğv tarixi / saatı</small><b>{dt(x.cancelled_at)}</b></div><div><small>Ləğv səbəbi</small><b>{x.cancellation_reason||'Səbəb qeyd edilməyib'}</b></div><div><small>Sifariş mənbəyi</small><b>{order?.source||'—'}</b></div></div><div className="cancel-return-row"><span className={'cancel-return-status '+(x.return_status==='returned'?'is-returned':'is-pending')}>{x.return_status==='returned'?'Qaytarıldı':'Qaytarılma prosesində'}</span>{x.return_status!=='returned'&&<button type="button" className="primary cancel-return-button" disabled={busy||!x.product_id} title={!x.product_id?'Məhsul anbar qeydi ilə əlaqələndirilməyib':''} onClick={()=>markCancellationReturned(x)}><CheckCircle2 size={15}/>{busy?'Yoxlanılır...':'Qaytarıldı'}</button>}{x.return_status==='returned'&&x.returned_at&&<small className="cancel-return-date">Qaytarılma: {dt(x.returned_at)}</small>}</div><details className="cancel-order-more"><summary><span>Ətraflı sifariş məlumatları</span><span className="cancel-order-more-hint">Ünvan, telefon və sifariş detalları</span></summary><div className="cancel-order-more-grid"><div><small>Müştərinin telefonu</small><b>{x.customer_phone||order?.customer_phone||'Qeyd edilməyib'}</b></div><div><small>Çatdırılma ünvanı</small><b>{x.delivery_address||(order?.order_items||[]).find(item=>item.delivery_address)?.delivery_address||'Qeyd edilməyib'}</b></div><div><small>Sifariş tarixi</small><b>{dt(order?.created_at||x.created_at)}</b></div><div><small>Ödəniş üsulu</small><b>{order?.payment_method==='card'?'Kart':order?.payment_method==='cash'?'Nağd':order?.payment_method==='installment'?'Taksit':order?.payment_method||'Qeyd edilməyib'}</b></div><div><small>Sifariş nömrəsi</small><b>#{order?.order_number||String(x.order_id||'').slice(0,8).toUpperCase()||'—'}</b></div><div><small>Sifariş mənbəyi</small><b>{order?.source||'—'}</b></div></div>{(order?.order_items||[]).length>1&&<div className="cancel-order-more-items"><small>Bu sifarişdəki digər məhsullar</small>{order.order_items.map((item,index)=><div className="cancel-order-more-item" key={item.id||item.product_id||index}><span>{item.product_name||'Məhsul'}</span><b>{item.quantity||1} ədəd</b></div>)}</div>}</details></div></article>})}{!cancellationViewRows.length&&<p className="empty">{cancelView==='returned'?'Seçilmiş tarixlər üzrə geri qaytarılmış sifariş yoxdur.':'Seçilmiş tarixlər üzrə qaytarma prosesində olan sifariş yoxdur.'}</p>}</div></section></>}{tab==='reports'&&<MonthlyReportsPanel orders={data.orders} adjustedSales={adjustedSales} products={data.products}/>}
  {tab==='customers'&&<><div className="toolbar"><div><h2>Müştəri analitikası</h2><p>Ən çox alış edənlər, təkrar müştərilər və alış tarixçəsi.</p></div></div><CustomerAnalyticsPanel orders={data.orders} sales={adjustedSales} returns={data.returns}/></>}
 {tab==='documents'&&<BusinessReportsPanel sales={data.sales} adjustedSales={adjustedSales} orders={data.orders} products={data.products} purchases={data.purchases.map(p=>({...p,supplier_name:data.suppliers.find(s=>s.id===p.supplier_id)?.name||'—'}))} suppliers={data.suppliers} financeEntries={data.financeEntries} returns={data.returns}/>}
 {tab==='notifications'&&<><MobileAlerts sb={sb} user={user} say={say}/><NotificationPanel rows={data.notifications} onRead={readNotification} onReadAll={readAllNotifications} onOpen={openNotification} busy={busy}/></>}
 {tab==='activity'&&<ActivityPanel rows={data.activity}/>}
 {tab==='security'&&<SecurityPanel sb={sb} user={user} loginEvents={data.loginEvents} say={say} load={load}/>}
 {tab==='performance'&&<ProductRankingPanel products={products} sales={data.sales} returns={data.returns}/>}
 {tab==='analytics'&&(()=>{const now=new Date(),cur=monthKey(now),prevDate=new Date(now.getFullYear(),now.getMonth()-1,1),prev=monthKey(prevDate),paidOrderIds=new Set(data.orders.filter(x=>x.delivery_status==='delivered'&&x.payment_status==='paid'&&!!x.paid_at).map(x=>x.id)),current=adjustedSales.filter(x=>!!x.paid_at&&paidOrderIds.has(x.order_id)&&monthKey(x.paid_at)===cur),previous=adjustedSales.filter(x=>!!x.paid_at&&paidOrderIds.has(x.order_id)&&monthKey(x.paid_at)===prev),curProfit=current.reduce((n,x)=>n+Number(x.net_profit||0),0),prevProfit=previous.reduce((n,x)=>n+Number(x.net_profit||0),0),revenue=list=>list.reduce((n,x)=>n+Number(x.transferred_amount||0)*Number(x.quantity||0),0);return <><div className="toolbar"><div><h2>Ətraflı analitika</h2><p>Bu ayın nəticələrini əvvəlki ayla müqayisə et.</p></div></div><div className="stats"><Stat I={ShoppingCart} label="Bu ay satış sayı" value={current.length} note={'Ötən ay: '+previous.length}/><Stat I={Boxes} label="Az qalan məhsullar" value={low.length} note="Anbar xəbərdarlıqları"/></div><section className="panel"><h3>Ən çox qazanc gətirən məhsullar</h3><div className="tablewrap"><table><thead><tr><th>Məhsul</th><th>Satılan miqdar</th><th>Dövriyyə</th><th>Xalis mənfəət</th></tr></thead><tbody>{[...current.reduce((map,x)=>{const key=x.product_id||x.product_name;const item=map.get(key)||{key,name:x.product_name,quantity:0,revenue:0,profit:0};item.quantity+=Number(x.quantity||0);item.revenue+=Number(x.transferred_amount||0)*Number(x.quantity||0);item.profit+=Number(x.net_profit||0);map.set(key,item);return map},new Map()).values()].sort((a,b)=>b.profit-a.profit).slice(0,10).map(x=><tr key={x.key}><td>{x.name}</td><td>{x.quantity}</td><td>{fmt(x.revenue)}</td><td className={x.profit>=0?'good':'bad'}>{fmt(x.profit)}</td></tr>)}</tbody></table>{!current.length&&<p className="empty">Bu ay üçün satış məlumatı yoxdur.</p>}</div></section></>})()}
 {tab==='ai'&&<AIManager inventory={data.products} orders={data.orders} sales={adjustedSales}/>}}
 {tab==='settings'&&<div className="settings-layout"><section className="panel settings"><div className="settings-heading"><span className="settings-icon">Z</span><div><h2>Mağaza məlumatları</h2><p>Əlaqə məlumatlarını yenilə və yadda saxla.</p></div></div><form onSubmit={saveSettings}><label>Mağaza adı<input value={sett.store_name||'ZED STORE'} onChange={e=>SS({...sett,store_name:e.target.value})}/></label><label>Mağaza e-poçtu<input type="email" placeholder="info@zedstore.az" value={storeEmail} onChange={e=>SEmail(e.target.value)}/></label><label>Telefon nömrəsi<input type="tel" placeholder="+994 50 000 00 00" value={storePhone} onChange={e=>SPhone(e.target.value)}/></label><button className="primary">Məlumatları saxla</button></form><p className="settings-foot">Əlaqə məlumatları bu cihazda saxlanılır. Giriş hesabının e-poçtu: {user.email}</p></section><section className="panel settings password-panel"><div className="settings-heading"><span className="settings-icon">🔒</span><div><h2>Şifrəni dəyiş</h2><p>Hesabının yeni şifrəsini təyin et.</p></div></div><form onSubmit={changePassword}><label>Yeni şifrə<input type="password" minLength="8" autoComplete="new-password" required value={newPassword} onChange={e=>NP(e.target.value)} placeholder="Ən azı 8 simvol"/></label><label>Yeni şifrənin təkrarı<input type="password" minLength="8" autoComplete="new-password" required value={confirmPassword} onChange={e=>CP(e.target.value)} placeholder="Şifrəni yenidən yaz"/></label><button className="primary" disabled={passwordBusy}>{passwordBusy?'Yenilənir...':'Şifrəni yenilə'}</button></form><p className="settings-foot">Şifrə birbaşa təhlükəsiz hesab xidməti vasitəsilə yenilənir. Şifrənizi heç kimlə paylaşmayın.</p></section><section className="panel settings password-panel"><div className="settings-heading"><span className="settings-icon">✕</span><div><h2>Sifariş ləğvetmə şifrəsi</h2><p>Sifariş kartındakı X düyməsi üçün öz təsdiqləmə şifrəni yarat və idarə et.</p></div></div><form onSubmit={changeOrderActionPassword}><label>Cari təsdiqləmə şifrəsi <small>(ilk dəfə yaradırsansa, boş saxla)</small><input type="password" autoComplete="current-password" value={actionCurrentPassword} onChange={e=>ACU(e.target.value)} placeholder="Yalnız mövcud şifrəni dəyişərkən"/></label><label>Yeni təsdiqləmə şifrəsi<input type="password" minLength="4" required autoComplete="new-password" value={actionNewPassword} onChange={e=>ACN(e.target.value)} placeholder="Ən azı 4 simvol"/></label><label>Yeni şifrənin təkrarı<input type="password" minLength="4" required autoComplete="new-password" value={actionRepeatPassword} onChange={e=>ACR(e.target.value)} placeholder="Yeni şifrəni təkrar yaz"/></label><button className="primary" disabled={actionPasswordBusy}>{actionPasswordBusy?'Yadda saxlanılır...':'Şifrəni yarat / dəyiş'}</button></form><p className="settings-foot">Hər istifadəçi öz hesabına aid ayrıca şifrə yaradır. İlk yaradılışda cari şifrə tələb olunmur; sonrakı dəyişikliklərdə mövcud şifrə təsdiqlənir. Şifrə serverdə hash formasında saxlanılır.</p></section><DeleteStorePanel sb={sb} user={user} isAdmin={isAdmin}/></div>}
 </div></main>
 {barcodeCameraTarget&&<BarcodeCameraModal onDetected={value=>{if(barcodeCameraTarget==='product')SP(old=>({...old,barcode:value}));else handleOrderProductSearch(value);setBarcodeCameraTarget('')}} close={()=>setBarcodeCameraTarget('')}/>}
 {modal==='product'&&<Modal title={editing?'Məhsulu redaktə et':'Yeni məhsul'} close={()=>MO('')}><form className="formmodal" onSubmit={saveProduct}><div className="fields"><label>Təchizatçı<select value={p.supplier_id||''} onChange={e=>SP({...p,supplier_id:e.target.value})}><option value="">Təchizatçı seçilməyib</option>{data.suppliers.map(s=><option key={s.id} value={s.id}>{s.name}{s.phone?' · '+s.phone:''}</option>)}</select></label><label>Barkod<div className="barcode-edit-row"><input value={p.barcode||''} onChange={e=>SP({...p,barcode:e.target.value})} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();}}} placeholder="Barkodu skan et və ya əl ilə daxil et"/><button type="button" className="outline" onClick={()=>setBarcodeCameraTarget('product')}><Camera size={15}/> Barkod scan et</button><button type="button" className="outline" onClick={()=>SP({...p,barcode:generateUniqueBarcode()})}>Avtomatik yarat</button></div></label>{[['Məhsul adı','name'],['SKU','sku'],['Məhsul linki','link_url'],['Brend','brand'],['Maya qiyməti','cost_price'],['Birmarket qiyməti','birmarket_price'],['Çəki (kq)','weight_kg'],['Anbar qalığı','stock_qty'],['Az stok həddi','low_stock_threshold']].map(([l,k])=><label>{l}<input type={k==='link_url'?'url':(['cost_price','birmarket_price','weight_kg','stock_qty','low_stock_threshold'].includes(k)?'number':'text')} step="any" required={k==='name'} value={p[k]??''} onChange={e=>SP({...p,[k]:e.target.value})}/></label>)}<label>Öz satış qiymətin<input type="number" step="0.01" readOnly value={productPricing.ready?productPricing.payout:(p.sale_price??'')}/><small>{productPricing.ready?'Tariflər çıxıldıqdan sonra hesablanan məbləğ.':'Kateqoriya və Birmarket qiyməti seçildikdə avtomatik hesablanacaq.'}</small></label></div><div className="category-field"><label htmlFor="product-category">Birmarket tarif kateqoriyası</label><div className="category-input-wrap"><input id="product-category" autoComplete="off" placeholder="Məs: Uşaq gecə lampaları, proyektorlar" value={p.category||''} onFocus={()=>CO(true)} onChange={e=>{SP({...p,category:e.target.value});CO(true)}} onBlur={()=>setTimeout(()=>CO(false),180)}/>{p.category&&<button type="button" className="category-clear" onMouseDown={e=>e.preventDefault()} onClick={()=>SP({...p,category:''})}>×</button>}{categoryOpen&&<div className="category-suggestions">{categoryOptions.filter(x=>!p.category||(x.name+' '+x.group+' '+x.vertical).toLocaleLowerCase('az').includes(p.category.toLocaleLowerCase('az'))).slice(0,12).map(x=><button type="button" className="category-option" key={x.name} onMouseDown={e=>e.preventDefault()} onClick={()=>{SP({...p,category:x.name});CO(false)}}><span><b>{x.name}</b><small>{x.group} · {x.vertical}</small></span><strong>{x.rate}%</strong></button>)}{p.category&&!categoryOptions.some(x=>x.name.toLocaleLowerCase('az')===p.category.trim().toLocaleLowerCase('az'))&&<div className="category-noresults">Tarif kateqoriyası tapılmadı. Siyahıdan uyğun kateqoriyanı seç.</div>}</div>}</div><small className="category-hint">Tarif faylındakı {BIRM_CATEGORIES.length.toLocaleString('az-AZ')} kateqoriyadan axtar. Kateqoriya seçiləndə komissiya faizi avtomatik götürülür.</small></div><div className="pricing-preview">{productPricing.ready?<><div className="pricing-preview-head"><span>1 ədəd üçün hesablanmış öz satış qiyməti</span><strong>{fmt(productPricing.payout)}</strong></div><div className="pricing-preview-details"><span>Kateqoriya komissiyası ({productPricing.rate}%) <b>{fmt(productPricing.categoryFee)}</b></span><span>Kart komissiyası (1,5%) <b>{fmt(productPricing.bankFee)}</b></span><span>Logistika — {productPricing.parcelName} <b>{fmt(productPricing.logistics)}</b></span></div><small>Hesablama Birmarket qiymətindən komissiya, 1,5% kart haqqı və logistika çıxılaraq aparılır. Vergi daxil deyil.</small></>:<div className="pricing-preview-empty">Öz satış qiymətini hesablamaq üçün tarif siyahısından kateqoriya seç və Birmarket qiymətini daxil et.</div>}</div><div className="image-upload-block"><div className="image-upload-head"><div><b>Məhsul şəkilləri</b><small>{productImages.length+newImages.length}/12 şəkil seçilib · JPG, PNG, WebP · maksimum 5 MB</small></div><label className="image-pick-button"><Plus size={17}/> Şəkil seç<input type="file" accept="image/png,image/jpeg,image/webp" multiple onChange={e=>{const files=Array.from(e.target.files||[]);const valid=files.filter(f=>['image/jpeg','image/png','image/webp'].includes(f.type)&&f.size<=5*1024*1024);if(valid.length!==files.length)say('Yanlış format və ya 5 MB-dan böyük şəkil var');NI(old=>[...old,...valid.slice(0,Math.max(0,12-productImages.length-old.length)).map(file=>({file,url:URL.createObjectURL(file)}))]);e.target.value=''}}/></label></div><div className="image-grid">{productImages.map((im,i)=><div className="image-tile" key={(im.path||im.url)+i}><img src={im.url} alt={'Məhsul şəkli '+(i+1)}/><button type="button" className="image-remove" aria-label="Şəkli sil" title="Şəkli sil" onClick={()=>PI(old=>old.filter((_,j)=>j!==i))}><X size={16}/></button><span className="image-index">{i+1}</span><div><button type="button" className="tiny" onClick={()=>downloadProductImage(im,i+1)}><ArrowDownToLine size={14}/> Yüklə</button></div></div>)}{newImages.map((item,i)=><div className="image-tile" key={item.url}><img src={item.url} alt={item.file.name}/><button type="button" className="image-remove" aria-label="Şəkli sil" title="Şəkli sil" onClick={()=>{URL.revokeObjectURL(item.url);NI(old=>old.filter((_,j)=>j!==i))}}><X size={16}/></button><span className="image-index">{productImages.length+i+1}</span><div><span className="image-new-label">Yeni şəkil</span></div></div>)}</div>{!productImages.length&&!newImages.length&&<div className="image-empty"><Boxes size={27}/><b>Hələ şəkil seçilməyib</b><span>Seçdiyin şəkillər burada önizləmədə görünəcək.</span></div>}</div><label>Məhsulun təsviri<textarea rows="5" placeholder="Məhsulun xüsusiyyətlərini, funksiyalarını və digər məlumatları yaz..." value={p.description||''} onChange={e=>SP({...p,description:e.target.value})}/></label><label>Qeyd<textarea value={p.notes||''} onChange={e=>SP({...p,notes:e.target.value})}/></label><button className="primary" disabled={busy}>Yadda saxla</button></form></Modal>}
 {modal==='order'&&<Modal title="Yeni sifariş" close={()=>MO('')}><form className="formmodal order-form" onSubmit={saveOrder}><div className="fields"><label>Müştəri adı<input required value={o.customer_name} onChange={e=>SO({...o,customer_name:e.target.value})}/></label><label>Sifariş nömrəsi<input placeholder="Məs: 10C49771" value={o.order_number||''} onChange={e=>SO({...o,order_number:e.target.value})}/></label><label>Mənbə<select value={o.source} onChange={e=>SO({...o,source:e.target.value})}><option>Birmarket</option><option>Instagram</option><option>WhatsApp</option><option>Digər</option></select></label></div><section className="order-product-picker"><div className="order-picker-heading"><b>Məhsul kataloqu — bir neçə məhsul seç</b><small>{products.filter(x=>+x.stock_qty>0).length} məhsul stokda</small></div><div className="search order-product-search"><Search size={16}/><input autoComplete="off" placeholder="Məhsul adı, SKU və ya barkod skan et..." value={orderProductSearch} onChange={e=>handleOrderProductSearch(e.target.value)} onKeyDown={handleOrderProductScannerKeyDown}/><button type="button" className="outline" onClick={()=>setBarcodeCameraTarget('order')}><Camera size={15}/> Barkod scan et</button></div><div className="order-product-grid">{orderProductMatches.map(x=><button type="button" key={x.id} className={'order-product-card '+(orderItems.some(i=>i.product_id===x.id)?'selected':'')} onClick={()=>SOI(old=>old.some(i=>i.product_id===x.id)?old:[...old,{product_id:x.id,quantity:1}])}><span className="order-product-thumb">{(x.image_urls?.[0]||x.image_url)?<img src={x.image_urls?.[0]||x.image_url} alt={x.name}/>:<Boxes size={24}/>}</span><span className="order-product-info"><b>{x.name}</b><small>{x.category||'Kateqoriya qeyd edilməyib'}</small><em>{fmt(x.birmarket_price)} · stok {x.stock_qty}</em></span>{orderItems.some(i=>i.product_id===x.id)&&<span className="order-product-check">✓</span>}</button>)}</div></section><section className="panel"><b>Seçilmiş məhsullar ({selectedOrderLines.length})</b>{selectedOrderLines.map(line=><div className="order-selected-product" key={line.product_id}><span className="order-selected-thumb">{(line.product.image_urls?.[0]||line.product.image_url)?<img src={line.product.image_urls?.[0]||line.product.image_url} alt={line.product.name}/>:<Boxes size={22}/>}</span><div style={{flex:1}}><b>{line.product.name}</b><small>{fmt(line.product.birmarket_price)} · Komissiya {line.costs.ready?fmt(line.costs.commission):'—'} · Logistika {line.costs.ready?fmt(line.costs.logistics):'—'}</small><label>Miqdar <input type="number" min="1" max={line.product.stock_qty} value={line.quantity} onChange={e=>SOI(old=>old.map(i=>i.product_id===line.product_id?{...i,quantity:e.target.value}:i))}/></label></div><button type="button" className="tiny bad" onClick={()=>SOI(old=>old.filter(i=>i.product_id!==line.product_id))}><Trash2 size={16}/></button></div>)}{!selectedOrderLines.length&&<p className="empty">Sifarişə məhsul əlavə edilməyib.</p>}</section><section className="order-create-boxes"><div className="order-create-box-head"><div><b>Qutular</b><small>Qutuların sayını və hər qutudakı məhsul miqdarını özün təyin et.</small></div><button type="button" className="outline" onClick={()=>OB(old=>[...old,{key:'create-'+Date.now()+'-'+old.length,items:{}}])}><Plus size={15}/> {orderBoxes.length?'Yeni qutu əlavə et':'Qutu yarat'}</button></div>{orderBoxes.map((box,index)=><article className="order-create-box" key={box.key}><div className="order-create-box-title"><b>Qutu {index+1}</b><button type="button" className="tiny bad" onClick={()=>OB(old=>old.filter((_,i)=>i!==index))}><Trash2 size={14}/> Sil</button></div>{orderItems.map(line=>{const product=products.find(x=>x.id===line.product_id);if(!product)return null;const assigned=Number(orderBoxAssigned[line.product_id]||0)-Number(box.items?.[line.product_id]||0),max=Math.max(0,Number(line.quantity||0)-assigned);return <label className="order-create-box-item" key={line.product_id}><span>{product.name}<small>Sifariş miqdarı: {line.quantity} · Digər qutularda: {assigned}</small></span><input type="number" min="0" max={max} step="1" placeholder="0" value={box.items?.[line.product_id]||''} onChange={e=>OB(old=>old.map((b,i)=>i===index?{...b,items:{...b.items,[line.product_id]:Math.max(0,Math.min(max,Number(e.target.value)||0))}}:b))}/></label>})}<div className="order-create-box-foot"><span>{orderBoxPreviews[index]?.lines.reduce((n,line)=>n+Number(line.quantity),0)||0} ədəd</span><b>Logistika: {fmt(orderBoxPreviews[index]?.lines.reduce((n,line)=>n+Number(line.costs.logistics||0),0)||0)}</b></div></article>)}{orderBoxes.length>0&&<div className={'order-create-box-validation '+(orderBoxValid?'valid':'')}>{orderItems.map(line=>{const product=products.find(x=>x.id===line.product_id);return <span key={line.product_id}>{product?.name}: {orderBoxAssigned[line.product_id]||0}/{line.quantity} ədəd</span>})}<b>{orderBoxValid?'Bütün məhsullar qutulara bölünüb':'Hər məhsulun tam miqdarını bölüşdür'}</b><strong>Ümumi logistika: {fmt(orderBoxPreviews.reduce((n,p)=>n+p.lines.reduce((x,line)=>x+Number(line.costs.logistics||0),0),0))}</strong></div>}</section><label className="order-delivery-address">Çatdırılma ünvanı<input value={o.delivery_address||''} onChange={e=>SO({...o,delivery_address:e.target.value})} placeholder="Ünvanı daxil et"/></label><section className="order-payment"><b>Ödəniş növü</b><label>Ödəniş növü<select value={o.payment} onChange={e=>SO({...o,payment:e.target.value})}><option value="card">Bank kartı — 1,5%</option><option value="credit">Kredit müraciəti — 1,5%</option><option value="installment">Taksit müraciəti</option></select></label>{o.payment==='installment'&&<div className="order-months">{[3,6,9,12,18,24].map(n=><button type="button" className={Number(o.months)===n?'active':''} onClick={()=>SO({...o,months:n})}>{n} ay · {ORDER_BANK_RATES.installment[n]}%</button>)}</div>}</section><div className="calcpreview order-transfer-preview"><span>Ümumi təxmini köçəcək məbləğ</span><b>{fmt(selectedOrderLines.reduce((sum,line)=>sum+(line.costs.ready?line.costs.payout:0),0))}</b></div><button className="primary" disabled={busy||!selectedOrderLines.length||(orderBoxes.length>0&&!orderBoxValid)}>Sifarişi yarat ({selectedOrderLines.length} məhsul)</button></form></Modal>}
 {modal==='editSale'&&saleEditTarget&&<Modal title="Ödənilmiş satışı redaktə et" close={()=>{MO('');SET(null)}}><form className="formmodal order-edit-form" onSubmit={saveSaleEdit}><div className="order-edit-summary"><b>{saleEditTarget.product_name}</b><span>Ödəniş təsdiqlənib · {dt(saleEditTarget.sold_at)}</span><small>Bu dəyişiklik yalnız seçilmiş satışın sifariş məhsuluna tətbiq ediləcək.</small></div><label>Məhsul adı<input required value={saleEditForm.product_name||''} onChange={e=>SEF(old=>({...old,product_name:e.target.value}))}/></label><section className="order-payment"><b>Ödəniş üsulu və taksit faizi</b><label>Ödəniş üsulu<select value={saleEditForm.payment_method||'card'} onChange={e=>SEF(old=>({...old,payment_method:e.target.value}))}><option value="card">Kart · 1,5%</option><option value="credit">Kredit · 1,5%</option><option value="installment">Taksit</option></select></label>{saleEditForm.payment_method==='installment'&&<div className="order-months">{[3,6,9,12,18,24].map(n=><button type="button" key={n} className={Number(saleEditForm.installment_months)===n?'active':''} onClick={()=>SEF(old=>({...old,installment_months:n}))}>{n} ay · {ORDER_BANK_RATES.installment[n]}%</button>)}</div>}<div className="order-bank-line"><span>Bank komissiyası ({saleEditForm.payment_method==='installment'?ORDER_BANK_RATES.installment[Number(saleEditForm.installment_months)||6]:ORDER_BANK_RATES[saleEditForm.payment_method||'card']}%)</span><b>{fmt(Number(saleEditForm.birmarket_sale_price||0)*Number(saleEditForm.quantity||1)*(saleEditForm.payment_method==='installment'?ORDER_BANK_RATES.installment[Number(saleEditForm.installment_months)||6]:ORDER_BANK_RATES[saleEditForm.payment_method||'card'])/100)}</b></div></section><div className="fields"><label>Miqdar<input type="number" min="1" step="1" required value={saleEditForm.quantity??1} onChange={e=>SEF(old=>({...old,quantity:e.target.value}))}/></label><label>Maya dəyəri (1 ədəd)<input type="number" min="0" step="0.01" required value={saleEditForm.unit_cost??0} onChange={e=>SEF(old=>({...old,unit_cost:e.target.value}))}/></label><label>Satış qiyməti (1 ədəd)<input type="number" min="0" step="0.01" required value={saleEditForm.customer_sale_price??0} onChange={e=>SEF(old=>({...old,customer_sale_price:e.target.value}))}/></label><label>Birmarket qiyməti (1 ədəd)<input type="number" min="0" step="0.01" required value={saleEditForm.birmarket_sale_price??0} onChange={e=>SEF(old=>({...old,birmarket_sale_price:e.target.value}))}/></label><label>Marketplace komissiyası (cəmi)<input type="number" min="0" step="0.01" required value={saleEditForm.marketplace_commission??0} onChange={e=>SEF(old=>({...old,marketplace_commission:e.target.value}))}/></label><label>Logistika xərci (cəmi)<input type="number" min="0" step="0.01" required value={saleEditForm.logistics_fee??0} onChange={e=>SEF(old=>({...old,logistics_fee:e.target.value}))}/></label><label>Bank komissiyası (avtomatik)<input readOnly value={fmt(Number(saleEditForm.birmarket_sale_price||0)*Number(saleEditForm.quantity||1)*(saleEditForm.payment_method==='installment'?ORDER_BANK_RATES.installment[Number(saleEditForm.installment_months)||6]:ORDER_BANK_RATES[saleEditForm.payment_method||'card'])/100)}/></label></div><div className="order-edit-note"><Wallet size={17}/><span>Seçilən ödəniş üsuluna uyğun bank komissiyası avtomatik hesablanır və əlaqəli sifarişin ödəniş məlumatları ilə birlikdə yadda saxlanır. Xalis mənfəət satış hesabatında yenilənəcək.</span></div><div className="order-bank-line sale-payout-preview"><span>Mənə köçəcək məbləğ (komissiya, logistika və bank faizi çıxıldıqdan sonra)</span><b>{fmt(Math.max(0,Number(saleEditForm.birmarket_sale_price||0)*Number(saleEditForm.quantity||1)-Number(saleEditForm.marketplace_commission||0)-Number(saleEditForm.logistics_fee||0)-Number(saleEditForm.birmarket_sale_price||0)*Number(saleEditForm.quantity||1)*(saleEditForm.payment_method==='installment'?ORDER_BANK_RATES.installment[Number(saleEditForm.installment_months)||6]:ORDER_BANK_RATES[saleEditForm.payment_method||'card'])/100))}</b></div><div className="cancel-form-actions"><button type="button" className="outline" onClick={()=>{MO('');SET(null)}}>Bağla</button><button className="primary" disabled={busy}>Dəyişiklikləri yadda saxla</button></div></form></Modal>}

 {modal==='customerHistory'&&selectedCustomerName&&<Modal title={selectedCustomerName+' · Müştəri tarixçəsi'} close={()=>{MO('');SCN('')}}><div className="customer-history">
 <div className="customer-history-summary"><b>{customerHistory.orders.length}</b><span>Sifariş</span><b>{customerHistory.sales.length}</b><span>Satış</span><b>{customerHistory.cancellations.length}</b><span>Ləğv</span></div>
 <h3>Alınan sifarişlər</h3>
 {customerHistory.orders.length?customerHistory.orders.map(order=><article className="customer-history-card" key={'o'+order.id}><div className="customer-history-head"><b>Sifariş № {order.order_number||String(order.id).slice(0,8).toUpperCase()}</b><span>{dt(order.ordered_at)}</span></div><p>Status: {order.delivery_status||'—'} · Ödəniş: {order.payment_status==='paid'||order.paid_at?'Ödənilib':'Gözləyir'}</p>{(order.order_items||[]).map(item=><div className="customer-history-product" key={item.id}>{item.product_image_url&&<img src={item.product_image_url} alt={item.product_name||'Məhsul'}/>}<span><b>{item.product_name||'Məhsul'}</b><small>Miqdar: {item.quantity} · Qiymət: {fmt(item.birmarket_price)}</small></span><strong>{fmt(Number(item.birmarket_price||0)*Number(item.quantity||1))}</strong></div>)}<button type="button" className="outline" onClick={()=>{MO('');SCN('');openOrderEditor(order)}}>Sifariş məlumatlarına keç</button></article>):<p className="empty">Sifariş tapılmadı.</p>}
 <h3>Satışlar</h3>
 {customerHistory.sales.length?customerHistory.sales.map(sale=><article className="customer-history-card" key={'s'+sale.id}><div className="customer-history-head"><b>{sale.product_name||'Məhsul'}</b><span>{dt(sale.sold_at)}</span></div><p>Sifariş № {data.orders.find(order=>String(order.id)===String(sale.order_id||''))?.order_number||'—'} · Miqdar: {sale.quantity} · {sale.paid_at?'Ödənilib':'Ödəniş gözləyir'}</p><div className="customer-history-values"><span>Maya: {fmt(Number(sale.unit_cost||0)*Number(sale.quantity||1))}</span><span>Birmarket: {fmt(Number(sale.birmarket_sale_price||0)*Number(sale.quantity||1))}</span><span>Köçən: {fmt(Number(sale.transferred_amount||0)*Number(sale.quantity||1))}</span><b>Xalis mənfəət: {fmt(sale.net_profit)}</b></div><button type="button" className="outline" onClick={()=>{MO('');SCN('');navigateTab('sales');if(sale.paid_at)openSaleEditor(sale)}}>Satışlar bölməsində aç</button></article>):<p className="empty">Satış qeydi tapılmadı.</p>}
 <h3>Ləğv edilən məhsullar</h3>
 {customerHistory.cancellations.length?customerHistory.cancellations.map((item,index)=><article className="customer-history-card" key={'c'+(item.id||index)}><div className="customer-history-head"><b>{item.product_name||'Ləğv edilmiş məhsul'}</b><span>{dt(item.cancelled_at)}</span></div><p>Sifariş № {data.orders.find(order=>String(order.id)===String(item.order_id||''))?.order_number||String(item.order_id||'').slice(0,8).toUpperCase()||'—'} · Miqdar: {item.quantity||1}</p>{item.cancellation_reason&&<small>Səbəb: {item.cancellation_reason}</small>}{item.refund_amount!=null&&<p>Qaytarılan məbləğ: {fmt(item.refund_amount)}</p>}</article>):<p className="empty">Ləğv qeydi tapılmadı.</p>}
 </div></Modal>}
 {modal==='editOrder'&&orderEditTarget&&<Modal title="Sifariş məlumatlarını redaktə et" close={()=>{MO('');OET(null)}}><form className="formmodal order-edit-form" onSubmit={saveOrderPayment}><div className="order-edit-summary"><b>{orderEditTarget.customer_name}</b><span>{(orderEditTarget.order_items||[]).map(item=>item.product_name+' × '+item.quantity).join(' · ')}</span><small>Sifariş tarixi: {dt(orderEditTarget.ordered_at)}</small><div className="order-total-summary"><div><small>Ümumi Birmarket qiyməti</small><b>{fmt((orderEditTarget.order_items||[]).reduce((sum,i)=>sum+Number(i.birmarket_price||0)*Number(i.quantity||1),0))}</b></div><div><small>Ümumi maya dəyəri</small><b>{fmt((orderEditTarget.order_items||[]).reduce((sum,i)=>sum+Number(i.unit_cost||0)*Number(i.quantity||1),0))}</b></div><div><small>Sənə köçəcək ümumi məbləğ</small><b>{fmt((orderEditTarget.order_items||[]).reduce((sum,i)=>sum+Number(i.transferred_amount||0)*Number(i.quantity||1),0))}</b></div><div><small>Ümumi mənfəət</small><b>{fmt((orderEditTarget.order_items||[]).reduce((sum,i)=>sum+(Number(i.transferred_amount||0)-Number(i.unit_cost||0))*Number(i.quantity||1),0))}</b></div></div></div><section className="order-edit-addresses"><b>Ümumi çatdırılma ünvanı</b><div className="order-address-editor"><label>Ünvan<input value={orderEditAddress} onChange={e=>OEA(e.target.value)} placeholder="Müştərinin çatdırılma ünvanı"/></label><button type="button" className="outline" disabled={busy||orderEditAddress.trim()===(orderEditTarget.order_items?.[0]?.delivery_address||'')} onClick={()=>saveOrderAddress(orderEditTarget,orderEditAddress)}>Yadda saxla</button></div><small>Bu ünvan sifarişdəki bütün məhsullara birlikdə tətbiq olunacaq.</small></section><label>Sifariş nömrəsi<input placeholder="Məs: 10C49771" value={orderEditNumber} onChange={e=>OEN(e.target.value)}/></label><label>Ödəniş növü<select disabled={orderEditTarget.delivery_status==='cancelled'} value={orderEditPayment} onChange={e=>OEP(e.target.value)}><option value="card">Bank kartı</option><option value="credit">Kredit müraciəti</option><option value="installment">Taksit müraciəti</option></select></label>{orderEditPayment==='installment'&&<section className="order-payment"><b>Taksit müddətini seç</b><div className="order-months">{[3,6,9,12,18,24].map(n=><button type="button" disabled={orderEditTarget.delivery_status==='cancelled'} key={n} className={Number(orderEditMonths)===n?'active':''} onClick={()=>OEM(n)}>{n} ay · {ORDER_BANK_RATES.installment[n]}%</button>)}</div></section>}{orderEditTarget.delivery_status==='cancelled'&&<div className="order-edit-note">Ləğv edilmiş sifarişin yalnız sifariş nömrəsi dəyişdirilə bilər; ləğv tarixçəsi qorunur.</div>}<div className="order-edit-note"><Wallet size={17}/><span>Ödəniş növü dəyişdikdə bank komissiyası və təxmini köçəcək məbləğ yenidən hesablanacaq. Təhvil edilmiş sifarişlərdə satış məlumatları da yenilənəcək.</span></div><div className="cancel-form-actions"><button type="button" className="outline" onClick={()=>{MO('');OET(null)}}>Bağla</button><button className="primary" disabled={busy}>{orderEditTarget.delivery_status==='cancelled'?'Nömrəni yadda saxla':'Dəyişiklikləri yadda saxla'}</button></div></form></Modal>}
 {archiveTarget&&<Modal title="Məhsulu sil" close={()=>AT(null)}><div className="formmodal"><div className="cancel-confirm-card"><b>{archiveTarget.name}</b><span>Bu məhsulu aktiv anbardan silməyə əminsiniz?</span><small>Təsdiq etdikdə məhsul Anbarım siyahısından çıxarılacaq. Əməliyyat ləğv edilərsə heç bir dəyişiklik olmayacaq.</small></div><div className="cancel-form-actions"><button type="button" className="outline" onClick={()=>AT(null)}>İmtina</button><button type="button" className="primary cancel-submit" disabled={busy} onClick={confirmArchive}>OK</button></div></div></Modal>}
 {cancelTarget&&<Modal title="Sifarişi ləğv et" close={()=>{CT(null);CR('')}}><form className="formmodal cancel-form" onSubmit={confirmCancellation}><div className="cancel-confirm-card"><b>{cancelTarget.customer_name}</b><span>{(cancelTarget.order_items||[]).map(i=>i.product_name+' × '+i.quantity).join(' · ')}</span><small>Ləğv təsdiqləndikdə ayrılmış məhsul anbar qalığına qaytarılacaq və bu əməliyyat tarixçə üçün saxlanacaq.</small></div><label>Ləğv səbəbi<textarea required autoFocus rows="4" placeholder="Məs: Müştəri sifarişdən imtina etdi..." value={cancelReason} onChange={e=>CR(e.target.value)}/></label><div className="cancel-form-actions"><button type="button" className="outline" onClick={()=>{CT(null);CR('')}}>Geri qayıt</button><button className="primary cancel-submit" disabled={busy||!cancelReason.trim()}>Ləğvi təsdiqlə</button></div></form></Modal>}
 {adminCancelTarget&&<Modal title="Sifarişi ləğv etmək" close={()=>{ACT(null);ACP('')}}><form className="formmodal cancel-form" onSubmit={confirmAdminOrderCancellation}><div className="cancel-confirm-card"><b>Sifarişi ləğv etmək istəyirsiniz?</b><span>#{adminCancelTarget.order_number||String(adminCancelTarget.id).slice(0,8).toUpperCase()} · {adminCancelTarget.customer_name||'Müştəri'}</span><small>Təsdiqdən sonra sifariş tam silinəcək, məhsul miqdarı anbara qaytarılacaq və satış/ləğv tarixçəsində görünməyəcək.</small></div><label>Təsdiqləmə şifrəsi<input type="password" autoFocus required autoComplete="off" value={adminCancelPassword} onChange={e=>ACP(e.target.value)} placeholder="Təsdiqləmə şifrəsi"/></label><div className="cancel-form-actions"><button type="button" className="outline" onClick={()=>{ACT(null);ACP('')}}>Geri qayıt</button><button className="primary cancel-submit" disabled={adminCancelBusy||!adminCancelPassword}>{adminCancelBusy?'Yoxlanılır...':'Ləğv et'}</button></div></form></Modal>}
 {toast&&<div className="toast"><CheckCircle2/>{toast}</div>}
 </div>
}
function Stat({I,label,value,note,onClick}){return <button type="button" className={'stat '+(onClick?'stat-clickable':'')} onClick={onClick} disabled={!onClick}><I/><small>{label}</small><b>{value}</b><span>{note}{onClick&&<em className="stat-open">Baxış üçün keçid <span>→</span></em>}</span></button>}
function StoreShowcase({products}){const slides=products.map(p=>({id:p.id,name:p.name,image:p.image_url||(Array.isArray(p.image_urls)?p.image_urls[0]:null)})).filter(p=>p.image);const slideKey=slides.map(p=>p.id+':'+p.image).join('|');const [active,setActive]=useState(0);useEffect(()=>{setActive(0);if(slides.length<2)return;const timer=setInterval(()=>setActive(i=>(i+1)%slides.length),2500);return()=>clearInterval(timer)},[slideKey]);const current=slides[active];return <section className="store-showcase" aria-label="ZED STORE aktiv məhsul vitrini"><div className="showcase-glow"/><div className="showcase-copy"><span className="showcase-kicker">ZED STORE · ONLAYN MAĞAZA</span><h3>Mağazamızın seçilmiş məhsulları</h3><p>Aktiv məhsullar vitrində</p><div className="showcase-count"><b>{products.length}</b><span>aktiv məhsul</span></div></div><div className="showcase-visual">{current?<img key={current.id} src={current.image} alt={current.name} className="showcase-product-image"/>:<div className="showcase-empty">Məhsul şəkli əlavə edildikdə burada görünəcək</div>}<span className="showcase-orbit orbit-one"/><span className="showcase-orbit orbit-two"/></div><div className="showcase-footer"><span><i/> CANLI MƏHSUL VİTRİNİ</span><small>{slides.length?String(active+1).padStart(2,'0')+' / '+String(slides.length).padStart(2,'0'):'Şəkil yoxdur'}</small></div></section>}
function paymentMethodLabel(method,months){if(method==='installment')return 'Taksit müraciəti · '+(months||'—')+' ay';if(method==='credit')return 'Kredit müraciəti';return 'Bank kartı'}

function OrderItemAddress({item,onSave,busy}){
 const [value,setValue]=useState(item.delivery_address||'');
 useEffect(()=>setValue(item.delivery_address||''),[item.id,item.delivery_address]);
 return <div className="order-address-editor"><label>Ünvan<input value={value} onChange={e=>setValue(e.target.value)} placeholder="Məhsulun çatdırılma ünvanı"/></label><button type="button" className="outline" disabled={busy||value.trim()===(item.delivery_address||'')} onClick={()=>onSave?.(item,value)}>Yadda saxla</button></div>;
}
function StockProductGallery({images=[],title='Məhsul'}){ 
 const [open,setOpen]=useState(false);
 const list=Array.isArray(images)?images.filter(Boolean):[];
 return <><div className="stock-card-gallery" aria-label={title+' şəkilləri'}>{list.length?list.map((src,index)=><button type="button" className="stock-card-image stock-card-image-button" key={src+index} onClick={()=>setOpen(true)} aria-label={title+' şəklini böyüt, '+(index+1)}><img src={src} alt={title+' '+(index+1)} loading="lazy"/><span className="stock-image-zoom">⤢</span></button>):<div className="stock-card-image stock-card-no-image"><Boxes size={34}/><span>Şəkil yoxdur</span></div>}</div>{open&&list.length>0&&<ProductImageViewer images={list} title={title} onClose={()=>setOpen(false)}/>}</>;
}
function collectProductImages(record,products=[]){
 const product=products.find(p=>String(p.id)===String(record?.product_id||''))||products.find(p=>String(p.name||'').trim()===String(record?.product_name||'').trim());
 const values=[...(Array.isArray(product?.image_urls)?product.image_urls:[]),product?.image_url,record?.product_image_url,record?.image_url];
 return [...new Set(values.map(value=>String(value||'').trim()).filter(value=>value.startsWith('https://')||value.startsWith('http://')))];
}
function ProductImageViewer({images=[],title='Məhsul şəkilləri',onClose}){
 const [active,setActive]=useState(0); const list=Array.isArray(images)?images.filter(Boolean):[];
 useEffect(()=>{setActive(0)},[list.join('|')]);
 useEffect(()=>{if(!list.length)return;const handleKey=e=>{if(e.key==='Escape')onClose?.();if(e.key==='ArrowRight')setActive(i=>(i+1)%list.length);if(e.key==='ArrowLeft')setActive(i=>(i-1+list.length)%list.length)};window.addEventListener('keydown',handleKey);return()=>window.removeEventListener('keydown',handleKey)},[list.length,onClose]);
 if(!list.length)return null;
 return <div className="product-gallery-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose?.()}}><section className="product-gallery-dialog" role="dialog" aria-modal="true" aria-label={title}>
 <header className="product-gallery-header"><div><small>ZED STORE · FOTOQALEREYA</small><h3>{title}</h3></div><span className="product-gallery-count">{active+1} / {list.length}</span><button type="button" className="product-gallery-close" onClick={onClose} aria-label="Bağla">×</button></header>
 <div className="product-gallery-stage">{list.length>1&&<button type="button" className="product-gallery-arrow prev" onClick={()=>setActive(i=>(i-1+list.length)%list.length)} aria-label="Əvvəlki şəkil">‹</button>}<img src={list[active]} alt={title+' — '+(active+1)}/>{list.length>1&&<button type="button" className="product-gallery-arrow next" onClick={()=>setActive(i=>(i+1)%list.length)} aria-label="Növbəti şəkil">›</button>}</div>
 {list.length>1&&<div className="product-gallery-thumbs">{list.map((src,index)=><button type="button" key={src+'-'+index} className={'product-gallery-thumb '+(active===index?'active':'')} onClick={()=>setActive(index)} aria-label={'Şəkil '+(index+1)}><img src={src} alt=""/></button>)}</div>}
 <footer className="product-gallery-footer"><span>Keçid üçün ← → düymələrindən istifadə edin</span><span>{list.length} şəkil</span></footer></section></div>;
}
function OrderTable({rows,status,onEdit,onAddressSave,onAdminCancel,busy,products=[],client,onRefresh}){
 const [boxOrder,setBoxOrder]=useState(null);
 const calculateBoxLine=(item,product,quantity)=>{const price=Math.max(0,Number(item.birmarket_price||0)),total=price*quantity;const base=calculateOrderCosts({...product,birmarket_price:price},quantity,'card',3);const commission=Math.max(0,Number(item.marketplace_commission||0))*quantity,bank=Math.max(0,Number(item.bank_fee||0))*quantity,logistics=Number(base.logistics||0);return {product,quantity,costs:{ready:true,total,logistics,payout:Math.max(0,total-commission-bank-logistics)}};};
 calculateBoxLine.applyTariff=applySingleParcelTariff;
 const [gallery,setGallery]=useState(null);
 const productLink=item=>{const product=products.find(p=>String(p.id)===String(item.product_id));const raw=String(product?.link_url||'').trim();if(!raw)return null;try{const url=new URL(raw);return ['http:','https:'].includes(url.protocol)?url.href:null}catch{return null}};
 const options=[['new','Yeni'],['ready','Təhvilə hazır'],['courier','Kuryerə verilib'],['pickup_point','Paylama məntəqəsindədir'],['pudo','PUDO-dadır'],['delivered','Təhvil verilib'],['cancelled','Ləğv edilib']];
 const label=value=>options.find(item=>item[0]===value)?.[1]||value||'Yeni';
 return <><div className="record-card-list">{rows.map(x=>{const items=x.order_items||[];return <article className="record-card" key={x.id}><div className="record-card-media">{items[0]?.product_image_url?<button type="button" className="record-image-open" onClick={()=>setGallery({images:collectProductImages(items[0],products),title:items[0].product_name||'Məhsul şəkilləri'})} aria-label="Məhsul şəkillərini böyüt"><img src={items[0].product_image_url} alt={items[0].product_name||'Məhsul'} loading="lazy"/><span className="record-image-zoom">⤢</span></button>:<span className="record-card-placeholder"><Boxes size={28}/></span>}<span className={'record-card-status '+(x.delivery_status==='delivered'?'is-good':x.delivery_status==='cancelled'?'is-bad':'is-wait')}>{label(x.delivery_status)}</span></div><div className="record-card-body"><div className="record-card-heading"><div><small>SİFARİŞ №</small><h3>#{x.order_number||String(x.id).slice(0,8).toUpperCase()}</h3></div><span className={'record-card-payment '+(x.payment_status==='paid'||x.paid_at?'is-good':'is-wait')}>{x.payment_status==='paid'||x.paid_at?'Ödənilib':'Ödəniş gözləyir'}</span></div><div className="record-card-products">{items.map(i=><div className="record-card-product-entry" key={i.id}><div className="record-card-product-line"><span>{i.product_name}</span><b>× {i.quantity}</b></div><div className="order-item-profit"><span>Birmarket qiyməti: <b>{fmt(Number(i.birmarket_price||0)*Number(i.quantity||1))}</b></span><span>Sənə köçən: <b>{fmt(Number(i.transferred_amount||0)*Number(i.quantity||1))}</b></span><span>Mənfəət: <b className={((Number(i.transferred_amount||0)-Number(i.unit_cost||0))*Number(i.quantity||1))>=0?"good":"bad"}>{fmt((Number(i.transferred_amount||0)-Number(i.unit_cost||0))*Number(i.quantity||1))}</b></span></div>{productLink(i)?<a className="outline order-product-link" href={productLink(i)} target="_blank" rel="noopener noreferrer"><ExternalLink size={15}/> Məhsul linkinə keç</a>:<button type="button" className="outline order-product-link" disabled title="Anbarım bölməsində bu məhsul üçün keçid linki qeyd edilməyib">Link qeyd edilməyib</button>}</div>)}</div><div className="order-total-summary"><div><small>Ümumi Birmarket qiyməti</small><b>{fmt(items.reduce((sum,i)=>sum+Number(i.birmarket_price||0)*Number(i.quantity||1),0))}</b></div><div><small>Ümumi maya dəyəri</small><b>{fmt(items.reduce((sum,i)=>sum+Number(i.unit_cost||0)*Number(i.quantity||1),0))}</b></div><div><small>Sənə köçəcək ümumi məbləğ</small><b>{fmt(items.reduce((sum,i)=>sum+Number(i.transferred_amount||0)*Number(i.quantity||1),0))}</b></div><div><small>Ümumi mənfəət</small><b>{fmt(items.reduce((sum,i)=>sum+(Number(i.transferred_amount||0)-Number(i.unit_cost||0))*Number(i.quantity||1),0))}</b></div></div><div className="record-card-details"><div><small>Müştəri</small><b>{x.customer_name||'—'}</b></div><div><small>Tarix / saat</small><b>{dt(x.ordered_at)}</b></div><div><small>Telefon / mənbə</small><b>{x.customer_phone||x.source||'—'}</b></div><div><small>Çatdırılma ünvanı</small><b>{items.find(i=>i.delivery_address)?.delivery_address||"—"}</b></div></div><div className="record-card-actions"><label className="record-status-control"><span>Digər statuslar</span><select className={'order-status-select '+(x.delivery_status==='delivered'?'is-delivered':x.delivery_status==='cancelled'?'is-cancelled':'')} value={x.delivery_status||'new'} onChange={e=>status(x,e.target.value)}>{options.map(([value,text])=><option key={value} value={value}>{text}</option>)}</select></label><button type="button" className="outline" onClick={()=>setBoxOrder(x)}><Package size={15}/> Qutuları idarə et</button><button type="button" className="outline" onClick={()=>onEdit?.(x)}><Pencil size={15}/> Redaktə et</button><button type="button" className="tiny bad order-admin-cancel" title="Sifarişi tam sil" aria-label="Sifarişi ləğv et" onClick={()=>onAdminCancel?.(x)}><X size={17}/></button></div></div></article>})}{!rows.length&&<p className="empty">Sifariş yoxdur.</p>}</div>{gallery&&<ProductImageViewer images={gallery.images} title={gallery.title} onClose={()=>setGallery(null)}/>} {boxOrder&&<OrderBoxesManager client={client} order={boxOrder} products={products} calculateBoxLines={calculateBoxLine} onClose={()=>setBoxOrder(null)} onSaved={onRefresh}/>}</>;
}
function SalesTable({rows,onPaid,onEdit,getOrderNumber,getCustomerName,products=[]}){
 const [gallery,setGallery]=useState(null);
 const productLink=sale=>{const product=products.find(p=>String(p.id)===String(sale.product_id||''))||products.find(p=>String(p.name||'').trim()===String(sale.product_name||'').trim());const raw=String(product?.link_url||'').trim();if(!raw)return null;try{const url=new URL(raw);return ['http:','https:'].includes(url.protocol)?url.href:null}catch{return null}};
 return <><div className="record-card-list">{rows.map(x=><article className="record-card" key={x.id}><div className="record-card-media">{(x.product_image_url||x.image_url)?<button type="button" className="record-image-open" onClick={()=>setGallery({images:collectProductImages(x,products),title:x.product_name||'Məhsul şəkilləri'})} aria-label="Məhsul şəkillərini böyüt"><img src={x.product_image_url||x.image_url} alt={x.product_name||'Məhsul'} loading="lazy"/><span className="record-image-zoom">⤢</span></button>:<span className="record-card-placeholder"><Boxes size={28}/></span>}<span className={'record-card-status '+(x.paid_at?'is-good':'is-wait')}>{x.paid_at?'Ödənilib':'Gözlənilir'}</span></div><div className="record-card-body"><div className="record-card-heading"><div><small>SATIŞ TARİXİ</small><h3>{dt(x.sold_at)}</h3></div><strong className={x.net_profit>=0?'good':'bad'}>{fmt(x.net_profit)}</strong></div><h4 className="record-card-product-title">{x.product_name}</h4><div className="record-card-order-number">Sifariş № {getOrderNumber?.(x.order_id)||String(x.order_id||"").slice(0,8).toUpperCase()||"—"} · Alıcı: {getCustomerName?.(x.order_id)||"—"}</div>{productLink(x)?<a className="outline order-product-link" href={productLink(x)} target="_blank" rel="noopener noreferrer"><ExternalLink size={15}/> Məhsul linkinə keç</a>:<button type="button" className="outline order-product-link" disabled title="Anbarım bölməsində bu məhsul üçün keçid linki qeyd edilməyib">Link qeyd edilməyib</button>}<div className="record-card-details sales-record-details"><div><small>Miqdar</small><b>{x.quantity} ədəd</b></div><div><small>Maya dəyəri</small><b>{fmt(x.unit_cost*x.quantity)}</b></div><div><small>{x.sale_channel==='cash'?'Nağd satış qiyməti':'Birmarket'}</small><b>{fmt((x.sale_channel==='cash'?x.customer_sale_price:x.birmarket_sale_price)*x.quantity)}</b></div><div><small>Komissiya</small><b>{fmt(x.marketplace_commission*x.quantity)}</b></div><div><small>Logistika</small><b>{fmt(x.logistics_fee*x.quantity)}</b></div><div><small>Bank</small><b>{fmt(x.bank_fee*x.quantity)}</b></div><div><small>Köçən məbləğ</small><b>{fmt(x.transferred_amount*x.quantity)}</b></div><div><small>Xalis mənfəət</small><b className={x.net_profit>=0?'good':'bad'}>{fmt(x.net_profit)}</b></div><div><small>Çatdırılma ünvanı</small><b>{x.delivery_address||'—'}</b></div></div><div className="record-card-actions">{onPaid?(x.paid_at?<><span className="pay-paid"><CheckCircle2 size={15}/> Ödənilib</span><button type="button" className="outline" onClick={()=>onEdit?.(x)}><Pencil size={15}/> Redaktə et</button></>:(x.sale_channel==='cash'?<span className="cash-sale-payment-hint">Ödənişi Nağd satış bölməsindən təsdiqlə</span>:<button type="button" className="pay pay-confirm" onClick={()=>onPaid(x)}><CheckCircle2 size={15}/> Ödənişi təsdiqlə</button>)):<span className={'badge '+(x.paid_at?'green':'yellow')}>{x.paid_at?'Ödənilib':'Gözlənilir'}</span>}</div></div></article>)}{!rows.length&&<p className="empty">Satış qeydi yoxdur. Sifariş təhvil verildikdə satış avtomatik yaranır.</p>}</div>{gallery&&<ProductImageViewer images={gallery.images} title={gallery.title} onClose={()=>setGallery(null)}/>}</>;
}
export default App;