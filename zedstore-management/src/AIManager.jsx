import React, { useMemo, useState } from 'react';
import { Bot, Send, Package, TrendingUp, MessageSquareText, CalendarDays, Search, Sparkles, RotateCcw, ChartNoAxesCombined, Wallet, Boxes } from 'lucide-react';

const money = value => new Intl.NumberFormat('az-AZ', { style: 'currency', currency: 'AZN' }).format(Number(value || 0));
const norm = value => String(value || '').toLocaleLowerCase('az-AZ').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g,'i').replace(/ə/g,'e').replace(/ş/g,'s').replace(/ç/g,'c').replace(/ğ/g,'g').replace(/ö/g,'o').replace(/ü/g,'u').replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim();
const monthNames = {yanvar:0,yan:0,fevral:1,fev:1,mart:2,mar:2,aprel:3,apr:3,may:4,iyun:5,iyul:6,avqust:7,avgust:7,sentyabr:8,sen:8,oktyabr:9,okt:9,noyabr:10,dekabr:11};
const dateKey = value => {
  if(!value)return '';
  const d=new Date(value); if(Number.isNaN(d.getTime()))return '';
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Baku',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d);
  const get=t=>parts.find(p=>p.type===t)?.value||'';
  return get('year')+'-'+get('month')+'-'+get('day');
};
const monthStart = (year,month) => new Date(Date.UTC(year,month,1));
const keyOfDate = d => d.toISOString().slice(0,10);
const moneyNumber = value => Number(value || 0);

export default function AIManager({ inventory = [], orders = [], sales = [] }) {
  const [input,setInput]=useState('');
  const [working,setWorking]=useState(false);
  const [result,setResult]=useState(null);
  const [showAllRows,setShowAllRows]=useState(false);
  const [lastContext,setLastContext]=useState(null);
  const [messages,setMessages]=useState([{role:'assistant',text:'Salam! Mən ZED STORE AI analitik köməkçisiyəm. Satış, maya dəyəri, köçən məbləğ və mənfəəti real sistem məlumatlarından analiz edirəm. Sualını adi dildə yaz — məsələn, “2026-cı ilin oktyabrında neçə qulaqlıq satılıb?”'}]);
  const shortcuts=['Bu ayın satış yekunu','Keçən ay neçə qulaqlıq satılıb?','2026-cı ilin oktyabr satışları','Ən çox satılan 10 məhsul','Nağd satışları göstər'];

  const paidSales=useMemo(()=>{
    const successful=new Set(orders.filter(o=>o.delivery_status==='delivered'&&o.payment_status==='paid'&&!!o.paid_at).map(o=>String(o.id)));
    return sales.filter(s=>!!s.paid_at&&(s.sale_channel==='cash'||successful.has(String(s.order_id))));
  },[sales,orders]);

  function parsePeriod(q,raw=''){
    const now=new Date(), thisMonth=monthStart(now.getFullYear(),now.getMonth());
    const make=(from,to,label)=>({fromKey:from?keyOfDate(from):null,toKey:to?keyOfDate(to):null,label});
    // Explicit calendar ranges: 01.10.2026–31.10.2026 or 2026-10-01 - 2026-10-31.
    const dmy=[...raw.matchAll(/(\d{1,2})[./](\d{1,2})[./](20\d{2})/g)].map(m=>({y:Number(m[3]),m:Number(m[2])-1,d:Number(m[1])}));
    const ymd=[...raw.matchAll(/(20\d{2})-(\d{2})-(\d{2})/g)].map(m=>({y:Number(m[1]),m:Number(m[2])-1,d:Number(m[3])}));
    const explicitDates=dmy.length?dmy:ymd;
    if(explicitDates.length>=2){const a=explicitDates[0],b=explicitDates[1];const from=new Date(Date.UTC(a.y,a.m,a.d));const to=new Date(Date.UTC(b.y,b.m,b.d+1));if(!Number.isNaN(from.getTime())&&!Number.isNaN(to.getTime())&&to>from)return make(from,to,String(a.d).padStart(2,'0')+'.'+String(a.m+1).padStart(2,'0')+'.'+a.y+' – '+String(b.d).padStart(2,'0')+'.'+String(b.m+1).padStart(2,'0')+'.'+b.y);}
    const todayKey=dateKey(now);
    const today=new Date(todayKey+'T00:00:00Z');
    if(/\b(bu gun|bugun)\b/.test(q))return make(today,new Date(today.getTime()+86400000),'Bu gün');
    if(/\b(dunen|dun)\b/.test(q))return make(new Date(today.getTime()-86400000),today,'Dünən');
    const lastDays=q.match(/son (\d+) gun/);
    if(lastDays){const n=Math.max(1,Math.min(366,Number(lastDays[1])));return make(new Date(today.getTime()-(n-1)*86400000),new Date(today.getTime()+86400000),'Son '+n+' gün');}
    if(/butun dovr|indiy(e|ə) qeder|indiyedek|umumilikde|hamisi|tarixce|butun tarix/.test(q))return make(null,null,'Bütün dövr');
    if(/kecen il|oten il/.test(q))return make(new Date(now.getFullYear()-1,0,1),new Date(now.getFullYear(),0,1),'Keçən il');
    if(/bu il|cari il/.test(q))return make(new Date(now.getFullYear(),0,1),new Date(now.getFullYear()+1,0,1),'Bu il');
    const recent=q.match(/son (\d+) ay/);
    if(recent){const n=Math.max(1,Math.min(60,Number(recent[1])));return make(monthStart(now.getFullYear(),now.getMonth()-n+1),monthStart(now.getFullYear(),now.getMonth()+1),'Son '+n+' ay');}
    if(/kecen ay|oten ay/.test(q))return make(monthStart(now.getFullYear(),now.getMonth()-1),thisMonth,'Keçən ay');
    if(/bu ay|cari ay/.test(q))return make(thisMonth,monthStart(now.getFullYear(),now.getMonth()+1),'Bu ay');
    const yearMatch=q.match(/(?:^| )(20\d{2})(?: |$)/), year=yearMatch?Number(yearMatch[1]):now.getFullYear();
    // Detect a named month as a standalone word or with an Azerbaijani suffix.
    // Longest aliases are checked first so abbreviations cannot steal a match.
    const monthTokens=q.split(' ').filter(Boolean);
    const monthNamesByLength=Object.keys(monthNames).sort((a,b)=>b.length-a.length);
    let matchedMonth=null;
    for(const token of monthTokens){
      const found=monthNamesByLength.find(name=>token===name||token.startsWith(name));
      if(found){matchedMonth={name:found,month:monthNames[found]};break;}
    }
    if(matchedMonth){
      const from=monthStart(year,matchedMonth.month);
      const to=monthStart(year,matchedMonth.month+1);
      const labels=['Yanvar','Fevral','Mart','Aprel','May','İyun','İyul','Avqust','Sentyabr','Oktyabr','Noyabr','Dekabr'];
      return make(from,to,labels[matchedMonth.month]+' '+year);
    }
    return make(null,null,'Bütün dövr');
  }
  function buildAnswer(raw, priorContext=null){
    const currentQ=norm(raw);
    const hasNewPeriod=/(bu gun|bugun|dunen|dun|son \d+ gun|son \d+ ay|kecen ay|oten ay|bu ay|cari ay|bu il|cari il|kecen il|oten il|yanvar|fevral|mart|aprel|may|iyun|iyul|avqust|avgust|sentyabr|oktyabr|noyabr|dekabr|20\d{2}|\d{1,2}[./]\d{1,2}[./]20\d{2})/.test(currentQ);
    const periodPrompt=!hasNewPeriod&&priorContext?.periodLabel&&priorContext.periodLabel!=='Bütün dövr'?raw+' '+priorContext.periodLabel:raw;
    const inheritedProducts=priorContext?.productNames?.length&&priorContext.hasProductIntent?priorContext.productNames.join(' '):'';
    const inheritedChannel=priorContext?.channelIntent&&!/nagd|cash|birmarket|marketplace/.test(currentQ)?(priorContext.channelIntent==='cash'?' nağd satış':' Birmarket satış'): '';
    const effectiveRaw=[raw,inheritedProducts,inheritedChannel].filter(Boolean).join(' ');
    const q=norm(effectiveRaw);
    const period=parsePeriod(norm(periodPrompt),periodPrompt);
    const samePeriod=priorContext?.periodFromKey===period.fromKey&&priorContext?.periodToKey===period.toKey;
    const previousPeriod=samePeriod
      ? (priorContext?.previousPeriod||null)
      : (priorContext?.periodFromKey&&priorContext?.periodToKey
          ? {fromKey:priorContext.periodFromKey,toKey:priorContext.periodToKey,label:priorContext.periodLabel||'Əvvəlki dövr'}
          : (priorContext?.previousPeriod||null));
    const allProducts=inventory.filter(Boolean);
    const stopWords=new Set(['bu','bir','ne','qeder','nece','dene','eded','satilib','satilan','satis','satishi','satisi','mehsul','mehsulu','mehsullar','mehsullari','kateqoriya','butun','hamisi','indiyə','indiyedek','qeder','indiyəqeder','buay','kecen','ay','ayinda','ayin','il','tarix','tarixde','hesabat','menfeet','maya','siyahi','siyahisi','goster','son','en','cox','az','daha','var','mi','mu','dur','dir','nece','hansi','hansilar','analiz','et','edin','etmisem','satmisam','almişam','almisam','yanvar','fevral','mart','aprel','may','iyun','iyul','avqust','avgust','sentyabr','oktyabr','noyabr','dekabr','nağd','nagd','birmarket','umumi','yekun','mebleg','qazanc']);
    const queryWords=q.split(' ').filter(w=>w.length>2&&!stopWords.has(w));
    // Azerbaijani product/category words often appear with plural and case suffixes:
    // "ətirləri" -> "ətir", "qulaqlıqları" -> "qulaqlıq".
    const stem=w=>{
      let x=norm(w);
      const suffixes=['larinin','lerinin','larindan','lerinden','larina','lerine','lari','leri','lardan','lerden','lardan','lerden','lar','ler','nin','nin','dan','den','ina','ine','ini','unu','unu','i','ı','u','u'];
      for(const suffix of suffixes){if(x.length>suffix.length+2&&x.endsWith(suffix)){x=x.slice(0,-suffix.length);break;}}
      return x;
    };
    const tokenMatch=(a,b)=>{
      const x=stem(a),y=stem(b);
      return x===y||(x.length>=3&&y.length>=3&&(x.startsWith(y)||y.startsWith(x)));
    };
    const scoreProduct=p=>{
      const name=norm(p.name||p.product_name),category=norm(p.category||p.category_name),sku=norm(p.sku);
      const nameTokens=name.split(' ').filter(Boolean),categoryTokens=category.split(' ').filter(Boolean);
      let score=0;
      if(name&&q.includes(name))score+=100+name.length;
      if(sku&&q.includes(sku))score+=120+sku.length;
      for(const w of queryWords){
        if(nameTokens.some(t=>tokenMatch(t,w)))score+=18;
        if(categoryTokens.some(t=>tokenMatch(t,w)))score+=16;
      }
      return score;
    };
    const ranked=allProducts.map(p=>({p,score:scoreProduct(p)})).filter(x=>x.score>0).sort((x,y)=>y.score-x.score);
    const exactProducts=allProducts.filter(p=>{
      const name=norm(p.name),sku=norm(p.sku);
      return (name.length>5&&q.includes(name))||(sku.length>3&&q.includes(sku));
    });
    // A generic product/category word (e.g. "ətir"/"ətirləri") must select
    // every product in the matching category, not only products whose names
    // happen to contain that word.
    const categoryHits=allProducts.filter(p=>
      queryWords.some(w=>norm(p.category).split(' ').some(t=>tokenMatch(t,w)))
    );
    const bestScore=ranked[0]?.score||0;
    const hasProductIntent=exactProducts.length>0||categoryHits.length>0||bestScore>0;
    let candidates=exactProducts.length?exactProducts:
      categoryHits.length?categoryHits:
      bestScore?ranked.filter(x=>x.score>=Math.max(5,bestScore-8)).map(x=>x.p):allProducts;
    const channelIntent=/\b(nagd|nağd|cash)\b/.test(q)?'cash':/birmarket|marketplace/.test(q)?'birmarket':null;
    const effectiveChannel=channelIntent||(!/nagd|cash|birmarket|marketplace/.test(currentQ)?priorContext?.channelIntent:null);
    const rows=paidSales.filter(s=>{
      if(effectiveChannel==='cash'&&s.sale_channel!=='cash')return false;
      if(effectiveChannel==='birmarket'&&s.sale_channel==='cash')return false;
      const d=dateKey(s.sold_at||s.paid_at);if(period.fromKey&&(!d||d<period.fromKey||d>=period.toKey))return false;
      // A general request for the sold-products list must aggregate the sales ledger itself.
      // Do not require a matching current inventory row: a product may have been removed,
      // renamed, or become inactive after it was sold.
      if(!hasProductIntent&&!categoryHits.length)return true;
      if(!candidates.length)return false;
      return candidates.some(p=>String(p.id)===String(s.product_id)||norm(p.name)===norm(s.product_name));
    });
    const grouped=new Map();
    const dataQuality={paidRecords:rows.length,incompleteRecords:0,incompleteQuantity:0,unknownQuantityRecords:0,financialRecords:0};
    const hasNumber=value=>value!==null&&value!==undefined&&String(value).trim()!==''&&Number.isFinite(Number(value))&&Number(value)>=0;
    const cents=value=>Math.round((Number(value)+Number.EPSILON)*100)/100;
    for(const s of rows){
      const key=String(s.product_id||norm(s.product_name));
      const product=inventory.find(p=>String(p.id)===String(s.product_id)||norm(p.name)===norm(s.product_name));
      const row=grouped.get(key)||{id:key,name:product?.name||s.product_name||'Məhsul',category:product?.category||'—',imageUrl:product?.image_url||(Array.isArray(product?.image_urls)?product.image_urls[0]:null)||s.product_image_url||s.image_url||null,quantity:0,cost:0,gross:0,payout:0,profit:0,records:0,incompleteRecords:0,stockQty:moneyNumber(product?.stock_qty),currentUnitCost:moneyNumber(product?.cost_price)};
      const qtyValid=hasNumber(s.quantity)&&Number(s.quantity)>0;
      const qty=qtyValid?Number(s.quantity):0;
      const costValid=hasNumber(s.unit_cost);
      const receivedValue=s.sale_channel==='cash'?s.customer_sale_price:s.transferred_amount;
      const receivedValid=hasNumber(receivedValue);
      row.records+=1;
      if(qtyValid)row.quantity+=qty;
      else dataQuality.unknownQuantityRecords+=1;
      if(!qtyValid||!costValid||!receivedValid){
        row.incompleteRecords+=1;
        dataQuality.incompleteRecords+=1;
        if(qtyValid)dataQuality.incompleteQuantity+=qty;
        grouped.set(key,row);
        continue;
      }
      const unitCost=Number(s.unit_cost);
      const receivedPerUnit=Number(receivedValue);
      row.cost=cents(row.cost+unitCost*qty);
      row.gross=cents(row.gross+receivedPerUnit*qty);
      row.payout=row.gross;
      row.profit=cents(row.profit+(receivedPerUnit-unitCost)*qty);
      dataQuality.financialRecords+=1;
      grouped.set(key,row);
    }
    const weakSalesIntent=/en az satilan|az satilan|en zeif satis|zeif satis|satilmayan|satis etmeyen|hec satilmayan/.test(q);
    if(weakSalesIntent){
      for(const p of candidates){
        const key=String(p.id||norm(p.name));
        if(!grouped.has(key))grouped.set(key,{id:key,name:p.name||'Məhsul',category:p.category||'—',imageUrl:p.image_url||(Array.isArray(p.image_urls)?p.image_urls[0]:null)||null,quantity:0,cost:0,gross:0,payout:0,profit:0,records:0,incompleteRecords:0,stockQty:moneyNumber(p.stock_qty),currentUnitCost:moneyNumber(p.cost_price)});
      }
    }
    const list=[...grouped.values()].map(r=>({...r,averageCost:r.quantity?cents(r.cost/r.quantity):0,averageSale:r.quantity?cents(r.gross/r.quantity):0,stockValue:r.stockQty*r.currentUnitCost})).sort((a,b)=>b.quantity-a.quantity);
    const totals=list.reduce((a,r)=>({quantity:a.quantity+r.quantity,cost:cents(a.cost+r.cost),gross:cents(a.gross+r.gross),payout:cents(a.payout+r.payout),profit:cents(a.profit+r.profit)}),{quantity:0,cost:0,gross:0,payout:0,profit:0});
    const isComparison=/muqayise|muqayisə|hansi ay|hansı ay|ferq|fərq|daha cox qazandir|daha çox qazandır|hansinda cox|hansında çox/.test(q);
    const summarizePeriod=(fromKey,toKey)=>{
      const matching=paidSales.filter(s=>{
        if(effectiveChannel==='cash'&&s.sale_channel!=='cash')return false;
        if(effectiveChannel==='birmarket'&&s.sale_channel==='cash')return false;
        const d=dateKey(s.sold_at||s.paid_at);
        if(fromKey&&(!d||d<fromKey))return false;
        if(toKey&&(!d||d>=toKey))return false;
        if(!hasProductIntent&&!categoryHits.length)return true;
        return candidates.some(p=>String(p.id)===String(s.product_id)||norm(p.name)===norm(s.product_name));
      });
      const total={quantity:0,cost:0,gross:0,profit:0};
      for(const s of matching){
        const qty=Number(s.quantity),unitCost=Number(s.unit_cost);
        const received=Number(s.sale_channel==='cash'?s.customer_sale_price:s.transferred_amount);
        if(!hasNumber(s.quantity)||qty<=0||!hasNumber(s.unit_cost)||!hasNumber(s.sale_channel==='cash'?s.customer_sale_price:s.transferred_amount))continue;
        total.quantity+=qty;
        total.cost=cents(total.cost+unitCost*qty);
        total.gross=cents(total.gross+received*qty);
        total.profit=cents(total.profit+(received-unitCost)*qty);
      }
      return total;
    };
    const comparison=isComparison&&previousPeriod&&period.fromKey&&period.toKey
      ? {previous:{label:previousPeriod.label,...summarizePeriod(previousPeriod.fromKey,previousPeriod.toKey)},current:{label:period.label,...summarizePeriod(period.fromKey,period.toKey)}}
      : null;
    const potentialIntent=/(satis potensial|potensiali.*mehsul|stok.*ne vaxt bit|ne vaxt.*stok bit|nece gun.*stok|stok riski|satis sureti|satis tempi|tukenme proqnoz|hansi mehsul.*stok|stok.*risk|hansi mehsul.*tez satilir)/.test(q);
    if(potentialIntent){
      const today=dateKey(new Date());
      const todayDate=new Date(today+'T00:00:00Z');
      const currentStart=new Date(todayDate.getTime()-29*86400000);
      const previousStart=new Date(todayDate.getTime()-59*86400000);
      const currentKey=keyOfDate(currentStart),previousKey=keyOfDate(previousStart);
      const selected=hasProductIntent?candidates:allProducts;
      const analysis=selected.map(p=>{
        const matching=paidSales.filter(s=>(String(s.product_id)===String(p.id)||norm(s.product_name)===norm(p.name))&&
          (effectiveChannel==='cash'?s.sale_channel==='cash':effectiveChannel==='birmarket'?s.sale_channel!=='cash':true));
        const inWindow=(s,from,to)=>{const d=dateKey(s.sold_at||s.paid_at);return !!d&&d>=from&&d<=to;};
        const current=matching.filter(s=>inWindow(s,currentKey,today));
        const previous=matching.filter(s=>inWindow(s,previousKey,keyOfDate(new Date(todayDate.getTime()-30*86400000))));
        const sumQty=arr=>arr.reduce((n,s)=>n+(hasNumber(s.quantity)?Number(s.quantity):0),0);
        const recentQty=sumQty(current),previousQty=sumQty(previous),stock=moneyNumber(p.stock_qty);
        const daily=recentQty/30;
        const days=daily>0?Math.round(stock/daily*10)/10:null;
        const financialCurrent=current.filter(s=>hasNumber(s.quantity)&&Number(s.quantity)>0&&hasNumber(s.unit_cost)&&hasNumber(s.sale_channel==='cash'?s.customer_sale_price:s.transferred_amount));
        const financialQty=sumQty(financialCurrent);
        const avgReceived=financialQty?financialCurrent.reduce((n,s)=>n+Number(s.sale_channel==='cash'?s.customer_sale_price:s.transferred_amount)*Number(s.quantity),0)/financialQty:0;
        const avgCost=financialQty?financialCurrent.reduce((n,s)=>n+Number(s.unit_cost)*Number(s.quantity),0)/financialQty:moneyNumber(p.cost_price);
        const unitProfit=financialQty?avgReceived-avgCost:0;
        const change=previousQty>0?Math.round((recentQty-previousQty)/previousQty*100):null;
        const trend=previousQty===0?(recentQty>0?'Yeni satış':'Satış yoxdur'):change>=15?'Artan':change<=-15?'Azalan':'Sabit';
        const risk=stock<=0?'Stok bitib':days!==null&&days<=7?'Yüksək':days!==null&&days<=14?'Orta':days!==null&&days<=30?'Nəzarət':'Aşağı';
        const projectedQty=Math.round(daily*30);
        const projectedProfit=cents(projectedQty*unitProfit);
        const opportunity=recentQty>0&&unitProfit>0&&trend!=='Azalan'?'Yüksək satış potensialı':recentQty>0&&unitProfit<=0?'Mənfəət zəifdir':recentQty===0?'Satış məlumatı yoxdur':'Tələbatı izləmək lazımdır';
        return {id:p.id,name:p.name,category:p.category||'—',stock,recentQty,previousQty,change,trend,daily:Math.round(daily*100)/100,days,risk,unitProfit,projectedQty,projectedProfit,opportunity};
      }).sort((a,b)=>({Yüksək:0,Orta:1,Nəzarət:2,Aşağı:3,'Stok bitib':-1}[a.risk]??4)-({Yüksək:0,Orta:1,Nəzarət:2,Aşağı:3,'Stok bitib':-1}[b.risk]??4)||(b.recentQty-a.recentQty));
      const urgent=analysis.filter(x=>x.risk==='Yüksək'||x.risk==='Stok bitib').length;
      const growing=analysis.filter(x=>x.trend==='Artan'||x.trend==='Yeni satış').length;
      return {kind:'potential',period:'Son 30 gün · əvvəlki 30 günlə müqayisə',rows:analysis,allRows:analysis,totals:{quantity:analysis.reduce((n,x)=>n+x.recentQty,0),cost:urgent,gross:growing,profit:analysis.reduce((n,x)=>n+x.projectedProfit,0)},text:analysis.length?'Satış potensialı və stok riski analizi hazırdır. Son 30 gündə '+growing+' məhsulun satış tempi artıb və ya yeni satış qeydi var; '+urgent+' məhsulda yüksək stok riski müşahidə olunur. 30 günlük mənfəət proqnozu son 30 günün satış tempinə əsaslanan təxmini göstəricidir.':'Analiz üçün uyğun məhsul tapılmadı.',context:{periodLabel:'Son 30 gün',periodFromKey:currentKey,periodToKey:today,previousPeriod,productNames:candidates.map(p=>p.name).filter(Boolean),hasProductIntent,channelIntent:effectiveChannel}};
    }
    const purchaseIntent=/(alis plan|alis-plan|satinalma plan|satinalma|tedarik plan|yeniden al|stok yenile|stok tamamla|nece eded almal|ne qeder mehsul al|budce ile alis|stok sifaris|sifaris ucun ne al|hansi mehsuldan al)/.test(q);
    if(purchaseIntent){
      const today=dateKey(new Date());
      const todayDate=new Date(today+'T00:00:00Z');
      const currentStart=keyOfDate(new Date(todayDate.getTime()-29*86400000));
      const previousStart=keyOfDate(new Date(todayDate.getTime()-59*86400000));
      const previousEnd=keyOfDate(new Date(todayDate.getTime()-30*86400000));
      const budgetMatch=q.match(/(?:budce|limit)\s*(?:ile|:)?\s*(\d+(?:[.,]\d+)?)/)||q.match(/(\d+(?:[.,]\d+)?)\s*(?:azn|manat)/);
      const budgetLimit=budgetMatch?Math.max(0,Number(budgetMatch[1].replace(',','.'))):null;
      // Purchase command words such as “alış planı” must not be mistaken for a product name.
      // Only narrow the plan when an actual product name/SKU or category was identified.
      const selected=exactProducts.length?exactProducts:categoryHits.length?categoryHits:allProducts;
      const plan=selected.map(p=>{
        const matching=paidSales.filter(s=>(String(s.product_id)===String(p.id)||norm(s.product_name)===norm(p.name))&&
          (effectiveChannel==='cash'?s.sale_channel==='cash':effectiveChannel==='birmarket'?s.sale_channel!=='cash':true));
        const inRange=(s,from,to)=>{const d=dateKey(s.sold_at||s.paid_at);return !!d&&d>=from&&d<=to;};
        const recent=matching.filter(s=>inRange(s,currentStart,today));
        const previous=matching.filter(s=>inRange(s,previousStart,previousEnd));
        const sumQty=arr=>arr.reduce((sum,s)=>sum+(hasNumber(s.quantity)?Number(s.quantity):0),0);
        const sold=sumQty(recent), previousSold=sumQty(previous), stock=moneyNumber(p.stock_qty);
        // Weighted demand forecast: recent month has more influence, while the prior month
        // dampens one-off spikes. This is a planning estimate, not a guaranteed forecast.
        const projected=Math.max(0,Math.ceil(sold*0.7+previousSold*0.3));
        const recommended=Math.max(0,projected-stock);
        const unitCost=moneyNumber(p.cost_price);
        const costKnown=hasNumber(p.cost_price)&&unitCost>0;
        const validFinancial=matching.filter(s=>hasNumber(s.quantity)&&Number(s.quantity)>0&&hasNumber(s.unit_cost)&&hasNumber(s.sale_channel==='cash'?s.customer_sale_price:s.transferred_amount));
        const financialQty=sumQty(validFinancial);
        const avgUnitProfit=financialQty?validFinancial.reduce((sum,s)=>sum+(Number(s.sale_channel==='cash'?s.customer_sale_price:s.transferred_amount)-Number(s.unit_cost))*Number(s.quantity),0)/financialQty:0;
        const daysCover=sold>0?Math.round(stock/(sold/30)*10)/10:null;
        const change=previousSold>0?Math.round((sold-previousSold)/previousSold*100):sold>0?null:0;
        const trend=previousSold===0?(sold>0?'Yeni satış':'Tələbat yoxdur'):change>=15?'Artan':change<=-15?'Azalan':'Sabit';
        const score=(projected/30)*Math.max(avgUnitProfit,0);
        const priority=stock<=0&&sold>0?'Təcili':recommended>0&&daysCover!==null&&daysCover<=14?'Yüksək':recommended>0&&trend==='Artan'?'Artan tələbat':recommended>0?'Planlı':sold===0?'Tələbat yoxdur':'Alış lazım deyil';
        return {id:p.id,name:p.name,category:p.category||'—',stock,sold,previousSold,projected,recommended,unitCost,costKnown,budget:costKnown?cents(recommended*unitCost):null,daysCover,trend,change,avgUnitProfit,score,priority};
      }).filter(r=>r.sold>0||r.stock<=0||r.recommended>0);
      const rankedPlan=[...plan].sort((a,b)=>b.score-a.score||b.projected-a.projected||a.unitCost-b.unitCost);
      let remaining=budgetLimit;
      const allocated=rankedPlan.map(r=>{
        let qty=r.recommended;
        if(remaining!==null){
          if(!r.costKnown||r.unitCost<=0)qty=0;
          else qty=Math.min(qty,Math.floor((remaining+0.000001)/r.unitCost));
          if(r.costKnown)remaining=cents(Math.max(0,remaining-qty*r.unitCost));
        }
        return {...r,recommended:qty,budget:r.costKnown?cents(qty*r.unitCost):null,unfunded:Math.max(0,r.recommended-qty)};
      }).sort((a,b)=>({Təcili:0,Yüksək:1,'Artan tələbat':2,Planlı:3,'Alış lazım deyil':4,'Tələbat yoxdur':5}[a.priority]??6)-({Təcili:0,Yüksək:1,'Artan tələbat':2,Planlı:3,'Alış lazım deyil':4,'Tələbat yoxdur':5}[b.priority]??6)||b.score-a.score);
      const toBuy=allocated.filter(r=>r.recommended>0);
      const unknown=toBuy.filter(r=>!r.costKnown).length;
      const budget=cents(toBuy.reduce((sum,r)=>sum+(r.budget||0),0));
      const unfunded=allocated.reduce((sum,r)=>sum+r.unfunded,0);
      const text=allocated.length?'Ağıllı alış planı hazırdır. '+toBuy.length+' məhsul üzrə '+toBuy.reduce((sum,r)=>sum+r.recommended,0)+' ədəd alış tövsiyə olunur. '+(budgetLimit!==null?'Ayrılmış büdcə limiti '+money(budgetLimit)+', planlaşdırılan alış '+money(budget)+'.':'Məlum maya dəyərləri ilə təxmini alış büdcəsi '+money(budget)+'.')+(unfunded?' Büdcə və ya məlum maya məhdudiyyətinə görə '+unfunded+' ədəd əlavə tələbat qarşılanmır.':'')+(unknown?' '+unknown+' məhsulun alış maya dəyəri məlum deyil.':'')+' Tələbat son iki 30 günlük dövrün 70/30 çəkili ortalaması ilə qiymətləndirilib.':'Seçilmiş məhsullar üzrə ödənişli satış tarixçəsi tapılmadı.';
      return {kind:'purchase',period:'Son 30 gün + əvvəlki 30 gün · çəkili 30 günlük tələbat',rows:allocated,allRows:allocated,totals:{quantity:toBuy.reduce((sum,r)=>sum+r.recommended,0),cost:budget,gross:toBuy.length,profit:unknown},budgetLimit,text,context:{periodLabel:'Son 30 gün',periodFromKey:currentStart,periodToKey:today,previousPeriod,productNames:candidates.map(p=>p.name).filter(Boolean),hasProductIntent,channelIntent:effectiveChannel}};
    }
    const intent=/(stok|anbar|qalig|az qalan|bitmek uzre|bitmekte olan|nece gunluk stok|anbarda ne var|stokda ne qeder|anbar qaligi)/.test(q)&&!/satilan mehsul|satis analizi|satilib/.test(q);
    if(intent){
      const today=dateKey(new Date());
      const since=new Date(today+'T00:00:00Z');since.setUTCDate(since.getUTCDate()-29);
      const sinceKey=keyOfDate(since);
      const stock=candidates.map(p=>{
        const recentQty=paidSales.filter(s=>(String(s.product_id)===String(p.id)||norm(s.product_name)===norm(p.name))&&dateKey(s.sold_at||s.paid_at)>=sinceKey&&dateKey(s.sold_at||s.paid_at)<=today&&hasNumber(s.quantity)).reduce((sum,s)=>sum+Number(s.quantity),0);
        const quantity=moneyNumber(p.stock_qty),threshold=moneyNumber(p.low_stock_threshold);
        const dailySales=Math.round((recentQty/30+Number.EPSILON)*100)/100;
        const daysCover=dailySales>0?Math.round((quantity/dailySales+Number.EPSILON)*10)/10:null;
        const status=quantity<=0?'Stok bitib':quantity<=threshold?'Az stok':daysCover!==null&&daysCover<=7?'7 günə bitə bilər':recentQty===0?'Son 30 gündə satış yoxdur':'Normal';
        return {id:p.id,name:p.name,category:p.category||'—',quantity,threshold,recentQty,dailySales,daysCover,status,cost:moneyNumber(p.cost_price),value:quantity*moneyNumber(p.cost_price),netStockValue:quantity*moneyNumber(p.sale_price)};
      }).sort((a,b)=>{
        const rank=x=>x.status==='Stok bitib'?0:x.status==='Az stok'?1:x.status==='7 günə bitə bilər'?2:3;
        return rank(a)-rank(b)||(a.daysCover??Infinity)-(b.daysCover??Infinity)||a.quantity-b.quantity;
      });
      const lowCount=stock.filter(x=>['Stok bitib','Az stok','7 günə bitə bilər'].includes(x.status)).length;
      return {kind:'stock',period:period.label,rows:stock,allRows:stock,totals:{quantity:stock.reduce((n,x)=>n+x.quantity,0),cost:stock.reduce((n,x)=>n+x.value,0),netStockValue:stock.reduce((n,x)=>n+x.netStockValue,0),lowCount},text:stock.length?'Anbar analizi hazırdır. Son 30 günün ödənişi təsdiqlənmiş satış sürətinə əsasən stok riski hesablanıb. '+lowCount+' məhsulda stok xəbərdarlığı var.':'Uyğun məhsul tapılmadı.',context:{periodLabel:period.label,periodFromKey:period.fromKey,periodToKey:period.toKey,previousPeriod,productNames:candidates.map(p=>p.name).filter(Boolean),hasProductIntent,channelIntent:effectiveChannel}};
    }
    const trendIntent=/(trend|tendensiya|dinamika|aylar uzre|ayliq analiz|ayliq satis|artim|azalma|inkisaf|son aylarin satis|aylarin muqayisesi)/.test(q);
    if(trendIntent){
      const now=new Date();
      const currentMonth=monthStart(now.getFullYear(),now.getMonth());
      const months=Array.from({length:6},(_,i)=>{
        const start=monthStart(currentMonth.getUTCFullYear(),currentMonth.getUTCMonth()-(5-i));
        const end=monthStart(start.getUTCFullYear(),start.getUTCMonth()+1);
        const key=keyOfDate(start);
        const label=new Intl.DateTimeFormat('az-AZ',{month:'long',year:'numeric',timeZone:'UTC'}).format(start);
        const matching=paidSales.filter(s=>{
          if(effectiveChannel==='cash'&&s.sale_channel!=='cash')return false;
          if(effectiveChannel==='birmarket'&&s.sale_channel==='cash')return false;
          const d=dateKey(s.sold_at||s.paid_at);
          if(!d||d<key||d>=keyOfDate(end))return false;
          if(hasProductIntent||categoryHits.length)return candidates.some(p=>String(p.id)===String(s.product_id)||norm(p.name)===norm(s.product_name));
          return true;
        });
        const total={quantity:0,cost:0,gross:0,profit:0};
        matching.forEach(s=>{
          const qty=Number(s.quantity),cost=Number(s.unit_cost),received=Number(s.sale_channel==='cash'?s.customer_sale_price:s.transferred_amount);
          if(!hasNumber(s.quantity)||qty<=0||!hasNumber(s.unit_cost)||!hasNumber(s.sale_channel==='cash'?s.customer_sale_price:s.transferred_amount))return;
          total.quantity+=qty;total.cost=cents(total.cost+qty*cost);total.gross=cents(total.gross+qty*received);total.profit=cents(total.profit+qty*(received-cost));
        });
        return {id:key,label, ...total};
      });
      const latest=months[5],previous=months[4];
      const change=previous.profit!==0?Math.round(((latest.profit-previous.profit)/Math.abs(previous.profit))*1000)/10:null;
      const totals=months.reduce((a,m)=>({quantity:a.quantity+m.quantity,cost:cents(a.cost+m.cost),gross:cents(a.gross+m.gross),profit:cents(a.profit+m.profit)}),{quantity:0,cost:0,gross:0,profit:0});
      const productLabel=hasProductIntent&&candidates.length?candidates.map(p=>p.name).slice(0,3).join(', '):'Bütün məhsullar';
      return {kind:'trend',period:'Son 6 ay',rows:months,allRows:months,totals,trendChange:change,text:'Son 6 ayın satış tendensiyası hazırdır. '+productLabel+'. Son ayın mənfəəti: '+money(latest.profit)+(change===null?'':' · əvvəlki aya nisbətən '+(change>0?'artım ':'dəyişiklik ')+change+'%')+'.',context:{periodLabel:'Son 6 ay',periodFromKey:months[0].id,periodToKey:keyOfDate(monthStart(now.getFullYear(),now.getMonth()+1)),previousPeriod,productNames:candidates.map(p=>p.name).filter(Boolean),hasProductIntent,channelIntent:effectiveChannel}};
    }
    const forecastIntent=/(proqnoz|proqnozu|gelecek ay|gelecek 30 gun|novbeti 30 gun|qarsidaki 30 gun|ne qeder sata bilerem|ne qeder menfeet elde ede bilerem|gelecekde ne qeder|satis gozləntisi|satis gozlentisi)/.test(q);
    if(forecastIntent){
      const now=new Date();
      const currentMonth=monthStart(now.getFullYear(),now.getMonth());
      const history=Array.from({length:3},(_,i)=>{
        const start=monthStart(currentMonth.getUTCFullYear(),currentMonth.getUTCMonth()-(3-i));
        const end=monthStart(start.getUTCFullYear(),start.getUTCMonth()+1);
        const fromKey=keyOfDate(start),toKey=keyOfDate(end);
        const matching=paidSales.filter(s=>{
          if(effectiveChannel==='cash'&&s.sale_channel!=='cash')return false;
          if(effectiveChannel==='birmarket'&&s.sale_channel==='cash')return false;
          const d=dateKey(s.sold_at||s.paid_at);
          if(!d||d<fromKey||d>=toKey)return false;
          if(hasProductIntent||categoryHits.length)return candidates.some(p=>String(p.id)===String(s.product_id)||norm(p.name)===norm(s.product_name));
          return true;
        });
        const total={quantity:0,cost:0,gross:0,profit:0};
        matching.forEach(s=>{
          const qty=Number(s.quantity),unitCost=Number(s.unit_cost),received=Number(s.sale_channel==='cash'?s.customer_sale_price:s.transferred_amount);
          if(!hasNumber(s.quantity)||qty<=0||!hasNumber(s.unit_cost)||!hasNumber(s.sale_channel==='cash'?s.customer_sale_price:s.transferred_amount))return;
          total.quantity+=qty;total.cost=cents(total.cost+qty*unitCost);total.gross=cents(total.gross+qty*received);total.profit=cents(total.profit+qty*(received-unitCost));
        });
        const label=new Intl.DateTimeFormat('az-AZ',{month:'long',year:'numeric',timeZone:'UTC'}).format(start);
        return {id:fromKey,label,...total};
      });
      const count=history.filter(m=>m.quantity>0).length;
      const avg=key=>cents(history.reduce((sum,m)=>sum+m[key],0)/3);
      const forecast={quantity:Math.round(avg('quantity')),cost:avg('cost'),gross:avg('gross'),profit:avg('profit')};
      const productLabel=hasProductIntent&&candidates.length?candidates.map(p=>p.name).slice(0,3).join(', '):'Bütün məhsullar';
      const rows=[...history,{id:'forecast-30d',label:'Növbəti 30 gün · təxmin',...forecast,forecast:true}];
      const totals={quantity:forecast.quantity,cost:forecast.cost,gross:forecast.gross,profit:forecast.profit};
      const caveat=count<3?' Tarixçədə yalnız '+count+' ay üzrə satış qeydi var; proqnozun etibarlılığı aşağı ola bilər.':' Proqnoz son 3 tamamlanmış ayın sadə ortalamasına əsaslanır; zəmanətli nəticə deyil.';
      return {kind:'forecast',period:'Növbəti 30 gün · təxmini',rows,allRows:rows,totals,forecastHistory:history,text:'30 günlük satış proqnozu hazırdır: '+productLabel+'. Təxmini dövriyyə '+money(forecast.gross)+', mənfəət '+money(forecast.profit)+', satış miqdarı '+forecast.quantity+' ədəd.'+caveat,context:{periodLabel:'Növbəti 30 gün · təxmini',periodFromKey:null,periodToKey:null,previousPeriod,productNames:candidates.map(p=>p.name).filter(Boolean),hasProductIntent,channelIntent:effectiveChannel}};
    }
    const priceOptimizeIntent=/(qiymet.*(hesabla|goster|optimiz|artir|azalt|teklif|nece qoy)|zerersiz satis qiymeti|zerersiz qiymet|10 faiz menfeet|15 faiz menfeet|menfeet marjasi|menfeetli qiymet|hansi qiymete satim)/.test(q);
    if(priceOptimizeIntent){
      const optimizeChannel=effectiveChannel==='cash'?'cash':'birmarket';
      const selected=hasProductIntent?candidates:allProducts;
      const priceRows=selected.map(p=>{
        const matching=paidSales.filter(s=>(String(s.product_id)===String(p.id)||norm(s.product_name)===norm(p.name))&&(optimizeChannel==='cash'?s.sale_channel==='cash':s.sale_channel!=='cash'));
        const valid=matching.filter(s=>hasNumber(s.quantity)&&Number(s.quantity)>0&&hasNumber(s.unit_cost)&&hasNumber(optimizeChannel==='cash'?s.customer_sale_price:s.birmarket_sale_price)&&hasNumber(optimizeChannel==='cash'?s.customer_sale_price:s.transferred_amount));
        if(!valid.length)return null;
        const qty=valid.reduce((n,s)=>n+Number(s.quantity),0);
        const cost=valid.reduce((n,s)=>n+Number(s.unit_cost)*Number(s.quantity),0)/qty;
        const priceField=optimizeChannel==='cash'?'customer_sale_price':'birmarket_sale_price';
        const avgPrice=valid.reduce((n,s)=>n+Number(s[priceField])*Number(s.quantity),0)/qty;
        const feeRate=optimizeChannel==='cash'?0:valid.reduce((n,s)=>n+(Number(s.marketplace_commission||0)+Number(s.bank_fee||0))*Number(s.quantity),0)/valid.reduce((n,s)=>n+Number(s[priceField])*Number(s.quantity),0);
        const logistics=optimizeChannel==='cash'?0:valid.reduce((n,s)=>n+Number(s.logistics_fee||0)*Number(s.quantity),0)/qty;
        const currentPrice=moneyNumber(optimizeChannel==='cash'?(p.sale_price||avgPrice):(p.birmarket_price||avgPrice));
        const currentProfit=currentPrice*(1-feeRate)-logistics-cost;
        const denominator=1-feeRate;
        const breakEven=denominator>0?(cost+logistics)/denominator:null;
        const target10=denominator>0.10?(cost+logistics)/(denominator-0.10):null;
        const target15=denominator>0.15?(cost+logistics)/(denominator-0.15):null;
        return {id:p.id,name:p.name,category:p.category||'—',quantity:qty,cost,avgPrice,currentPrice,feeRate:feeRate*100,logistics,currentProfit,breakEven,target10,target15,records:valid.length};
      }).filter(Boolean).sort((a,b)=>a.currentProfit-b.currentProfit);
      return {kind:'optimize',channel:optimizeChannel,period:'Ödənişi təsdiqlənmiş satış tarixçəsi',rows:priceRows,allRows:priceRows,totals:{quantity:priceRows.length,cost:priceRows.filter(x=>x.currentProfit<0).length,gross:priceRows.filter(x=>x.currentProfit>=0).length,profit:priceRows.reduce((n,x)=>n+x.currentProfit,0)},text:priceRows.length?'Qiymət və mənfəət ssenariləri hazırdır. Hesablamalar seçilmiş satış kanalının faktiki satış tarixçəsindəki komissiya, bank və logistika göstəricilərinə əsaslanır. Qiymətlər avtomatik dəyişdirilmir.':'Bu kanal üzrə qiymət ssenarisi hesablamaq üçün kifayət qədər ödənişli satış məlumatı tapılmadı.',context:{periodLabel:period.label,periodFromKey:period.fromKey,periodToKey:period.toKey,previousPeriod,productNames:candidates.map(p=>p.name).filter(Boolean),hasProductIntent,channelIntent:effectiveChannel}};
    }
    const topMatch=q.match(/(?:ilk|top)\s*(\d+)/)||q.match(/(\d+)\s*(?:mehsul|mehsulu)/);
    const limit=topMatch?Math.max(1,Math.min(100,Number(topMatch[1]))):(/en cox satilan|cox satilan|en az satilan|az satilan|en zeif satis|zeif satis/.test(q)?10:null);
    // Rank products by the metric explicitly requested, including weakest performers.
    const sortMode=/menfeet|qazanc|profit/.test(q)?'profit':/dovriyye|daxilolma|gelir|pul/.test(q)?'gross':'quantity';
    const ascending=/en az|az satilan|en zeif|zeif satis|en asagi|asagi menfeet|az menfeet|en az qazanc/.test(q);
    const sortedList=[...list].sort((a,b)=>ascending?a[sortMode]-b[sortMode]:b[sortMode]-a[sortMode]);
    const visibleList=limit?sortedList.slice(0,limit):sortedList;
    const sourceLabel=effectiveChannel==='cash'?' · yalnız nağd satış':effectiveChannel==='birmarket'?' · yalnız Birmarket':'';
    const qualityNote=dataQuality.incompleteRecords
      ? ` ${dataQuality.incompleteRecords} ödənişli satış qeydində maya və ya daxilolma məlumatı natamamdır; həmin qeydlər maliyyə cəmlərinə daxil edilməyib.`
      : '';
    const comparisonText=comparison
      ? `\n\nDövr müqayisəsi: ${comparison.previous.label} — ${money(comparison.previous.profit)} mənfəət; ${comparison.current.label} — ${money(comparison.current.profit)} mənfəət. Fərq: ${money(Math.abs(comparison.current.profit-comparison.previous.profit))}. ${comparison.current.profit>comparison.previous.profit?'Cari dövr daha çox mənfəət gətirib.':comparison.current.profit<comparison.previous.profit?'Əvvəlki dövr daha çox mənfəət gətirib.':'Hər iki dövrün mənfəəti eynidir.'}`
      : '';
    const zeroSalesCount=weakSalesIntent?list.filter(r=>r.quantity===0).length:0;
    const summary=list.length
      ? `\n\nNəticə: ${totals.quantity} ədəd məhsul, ${money(totals.gross)} faktiki daxilolma, ${money(totals.cost)} maya və ${money(totals.profit)} mənfəət.${weakSalesIntent?' Satış qeydi olmayan məhsul sayı: '+zeroSalesCount+'.':''}${qualityNote}${comparisonText}`
      : '\n\nBu dövr və seçim üzrə ödənişi təsdiqlənmiş satış tapılmadı.';
    return {kind:'sales',period:period.label,rows:visibleList,allRows:sortedList,totals,dataQuality,comparison,channelLabel:sourceLabel,text:(list.length?'Satış analizi hazırdır.':'Uyğun satış tapılmadı.')+summary,limit,sortMode,context:{periodLabel:period.label,periodFromKey:period.fromKey,periodToKey:period.toKey,previousPeriod,productNames:candidates.map(p=>p.name).filter(Boolean),hasProductIntent,channelIntent:effectiveChannel}};
  }

  function send(event){
    event.preventDefault();const value=input.trim();if(!value||working)return;
    setWorking(true);setInput('');setMessages(prev=>[...prev,{role:'user',text:value}]);
    try{const data=buildAnswer(value,lastContext);setResult(data);setShowAllRows(false);if(data.context)setLastContext(data.context);setMessages(prev=>[...prev,{role:'assistant',text:data.text+' Dövr: '+data.period+(data.channelLabel||'')+'.'+(lastContext?' Əvvəlki mövzunun uyğun konteksti saxlanıldı.':'')}]);}
    catch(error){setResult(null);setMessages(prev=>[...prev,{role:'assistant',text:'Məlumatı analiz edərkən xəta baş verdi. Zəhmət olmasa sorğunu bir daha yoxla.'}]);console.error('ZED STORE AI analysis failed',error);}
    finally{setWorking(false);}
  }

  const clearConversation=()=>{
    setResult(null);setShowAllRows(false);setLastContext(null);
    setMessages([{role:'assistant',text:'Yeni analizə başlayaq. Satış, maya, köçən məbləğ, mənfəət və anbar barədə sualını yaz.'}]);
  };
  const askShortcut=value=>{setInput(value);};
  const displayedRows=result?(showAllRows?(result.allRows||result.rows):result.rows):[];
  return <section className="ai-manager">
    <div className="ai-head">
      <span className="ai-avatar"><Bot/></span>
      <div className="ai-head-copy"><div className="ai-title-line"><h2>ZED STORE AI</h2><span className="ai-version"><Sparkles size={11}/> ANALİTİK KÖMƏKÇİ</span></div><p>Satış və anbar məlumatları üzrə ağıllı analiz</p></div>
      <span className="ai-status"><i/> Yalnız oxu</span>
      <button type="button" className="ai-clear" onClick={clearConversation} title="Yeni söhbət"><RotateCcw size={15}/><span>Yeni söhbət</span></button>
    </div>
    <div className="ai-welcome-strip"><Sparkles size={16}/><span>Sualını sərbəst yaz. Tarix, məhsul, kateqoriya və satış kanalını birlikdə analiz edə bilərəm.</span></div>
    <div className="ai-shortcuts">{shortcuts.map((s,i)=><button type="button" key={s} onClick={()=>askShortcut(s)}>{i===0?<ChartNoAxesCombined/>:i===1?<Package/>:i===2?<CalendarDays/>:i===3?<TrendingUp/>:<Wallet/>}{s}</button>)}</div>
    <div className="ai-messages" aria-live="polite">{messages.map((m,i)=><div className={'ai-message '+m.role} key={i}><span>{m.role==='assistant'?<Bot/>:<MessageSquareText/>}</span><p>{m.text}</p></div>)}</div>
    {result&&<div className="ai-result">
      <div className="ai-result-heading"><div><span className="ai-result-kicker">ANALİZ NƏTİCƏSİ</span><h3>{result.kind==='purchase'?'Avtomatik alış planı':result.kind==='stock'?'Anbar üzrə hesabat':result.kind==='trend'?'Satış tendensiyaları':result.kind==='forecast'?'30 günlük satış proqnozu':result.kind==='optimize'?'Qiymət və mənfəət analizi':result.kind==='potential'?'Satış potensialı və stok riski':'Satış üzrə hesabat'}</h3><small>{result.period}{result.channelLabel||''} · {result.allRows?.length??result.rows.length} məhsul</small></div><span className="ai-result-icon">{result.kind==='stock'?<Boxes/>:<ChartNoAxesCombined/>}</span></div>
      <div className="ai-result-stats">
        <div className="ai-stat quantity"><span><Package/></span><small>{result.kind==='purchase'?'Tövsiyə olunan alış':result.kind==='stock'?'Anbardakı say':result.kind==='optimize'?'Məhsul sayı':result.kind==='potential'?'Son 30 gün satış':'Satılan miqdar'}</small><b>{result.totals.quantity.toLocaleString('az-AZ')} <em>ədəd</em></b></div>
        <div className="ai-stat cost"><span><Wallet/></span><small>{result.kind==='purchase'?'Təxmini alış büdcəsi':result.kind==='stock'?'Anbarın maya dəyəri':result.kind==='optimize'?'Zərər edən məhsul':result.kind==='potential'?'Yüksək stok riski':'Ümumi maya'}</small><b>{result.kind==='purchase'?money(result.totals.cost):result.kind==='optimize'||result.kind==='potential'?result.totals.cost.toLocaleString('az-AZ')+' məhsul':money(result.totals.cost)}</b></div>
        {result.kind==='purchase'&&<><div className="ai-stat revenue"><span><TrendingUp/></span><small>Alış tələb olunan məhsul</small><b>{result.totals.gross}</b></div><div className="ai-stat profit"><span><ChartNoAxesCombined/></span><small>Maya dəyəri naməlum</small><b>{result.totals.profit}</b></div></>}{result.kind==='stock'&&<div className="ai-stat revenue"><span><TrendingUp/></span><small>Anbarın xalis satış dəyəri</small><b>{money(result.totals.netStockValue)}</b></div>}{result.kind==='optimize'&&<div className="ai-stat profit"><span><ChartNoAxesCombined/></span><small>Ümumi cari mənfəət</small><b>{money(result.totals.profit)}</b></div>}{result.kind==='potential'&&<><div className="ai-stat revenue"><span><TrendingUp/></span><small>Artan / yeni satışlı məhsul</small><b>{result.totals.gross}</b></div><div className="ai-stat profit"><span><ChartNoAxesCombined/></span><small>Təxmini 30 günlük mənfəət</small><b>{money(result.totals.profit)}</b></div></>}{result.kind==='sales'&&<><div className="ai-stat revenue"><span><TrendingUp/></span><small>Faktiki daxilolma</small><b>{money(result.totals.gross)}</b></div><div className="ai-stat profit"><span><ChartNoAxesCombined/></span><small>Xalis mənfəət</small><b>{money(result.totals.profit)}</b></div></>}
      </div>
      {result.kind==='sales'&&result.comparison&&<div className="ai-period-comparison"><div><small>{result.comparison.previous.label}</small><b>{money(result.comparison.previous.profit)}</b><span>{result.comparison.previous.quantity} ədəd · mənfəət</span></div><div><small>{result.comparison.current.label}</small><b>{money(result.comparison.current.profit)}</b><span>{result.comparison.current.quantity} ədəd · mənfəət</span></div><p>Fərq: <b>{money(Math.abs(result.comparison.current.profit-result.comparison.previous.profit))}</b> · {result.comparison.current.profit>result.comparison.previous.profit?'Cari dövr öndədir':result.comparison.current.profit<result.comparison.previous.profit?'Əvvəlki dövr öndədir':'Nəticələr bərabərdir'}</p></div>}
      <div className="ai-table-heading"><div><b>{result.kind==='purchase'?'Tövsiyə olunan alış siyahısı':result.kind==='stock'?'Məhsul detalları':result.kind==='trend'?'Aylıq nəticələr':result.kind==='forecast'?'Tarixi nəticələr və proqnoz':result.kind==='optimize'?'Qiymət ssenariləri':result.kind==='potential'?'Satış tempi və stok proqnozu':'Satışların detallı siyahısı'}</b><small>{displayedRows.length} sətir göstərilir</small></div>{result.allRows?.length>result.rows.length&&<button type="button" onClick={()=>setShowAllRows(v=>!v)}>{showAllRows?'İlk nəticələr':'Hamısını göstər'}</button>}</div>
      <div className="tablewrap ai-tablewrap"><table><thead><tr>{result.kind==='purchase'?<><th>Məhsul</th><th>Son 30 gün</th><th>Əvvəlki 30 gün</th><th>Proqnoz · 30 gün</th><th>Hazırkı stok</th><th>Alınmalı say</th><th>Vahid maya</th><th>Alış büdcəsi</th><th>Trend / prioritet</th></>: (result.kind==='trend'||result.kind==='forecast')?<><th>Ay / dövr</th><th>Satılan say</th><th>Ümumi maya</th><th>Faktiki daxilolma</th><th>Mənfəət</th></>:result.kind==='optimize'?<><th>Məhsul</th><th>Kateqoriya</th><th>Kanal</th><th>Orta satış qiyməti</th><th>Cari qiymət</th><th>Zərərsiz qiymət</th><th>10% mənfəət</th><th>15% mənfəət</th><th>Cari mənfəət / ədəd</th></>:result.kind==='potential'?<><th>Məhsul</th><th>Stok</th><th>Son 30 gün</th><th>Əvvəlki 30 gün</th><th>Dəyişiklik</th><th>Satış tempi</th><th>Stok bitməsinə</th><th>Risk</th><th>Vahid mənfəət</th><th>30 günlük mənfəət təxmini</th></>:result.kind==='stock'?<><th>Məhsul</th><th>Kateqoriya</th><th>Qalıq</th><th>Son 30 gün satış</th><th>Gündəlik orta</th><th>Təxmini stok günü</th><th>Stok vəziyyəti</th><th>Vahid maya</th><th>Ümumi maya</th><th>Anbarın xalis satış dəyəri</th></>:<><th>Məhsul</th><th>Kateqoriya</th><th>Satılan say</th><th>Orta alış</th><th>Orta satış</th><th>Ümumi maya</th><th>Faktiki daxilolma</th><th>Mənfəət</th><th>Anbar qalığı</th></>}</tr></thead><tbody>{displayedRows.map(r=><tr key={r.id||r.name}>{result.kind==='purchase'?<><td><b>{r.name}</b><small>{r.category}</small></td><td>{r.sold}</td><td>{r.previousSold}</td><td>{r.projected}</td><td>{r.stock}</td><td className={r.recommended>0?'good':''}>{r.recommended}{r.unfunded>0?<small> +{r.unfunded} qarşılanmır</small>:null}</td><td>{r.costKnown?money(r.unitCost):'Məlum deyil'}</td><td>{r.budget===null?'—':money(r.budget)}</td><td>{r.trend} · {r.priority}</td></>:(result.kind==='trend'||result.kind==='forecast')?<><td><b>{r.label}</b>{r.forecast&&<span className="ai-forecast-tag"> · TƏXMİN</span>}</td><td>{r.quantity}</td><td>{money(r.cost)}</td><td>{money(r.gross)}</td><td className={r.profit>=0?'good':'bad'}>{money(r.profit)}</td></>:result.kind==='optimize'?<><td><b>{r.name}</b></td><td>{r.category}</td><td>{result.channel==='cash'?'Nağd':'Birmarket'}</td><td>{money(r.avgPrice)}</td><td>{money(r.currentPrice)}</td><td>{r.breakEven===null?'—':money(r.breakEven)}</td><td>{r.target10===null?'—':money(r.target10)}</td><td>{r.target15===null?'—':money(r.target15)}</td><td className={r.currentProfit>=0?'good':'bad'}>{money(r.currentProfit)}</td></>:result.kind==='potential'?<><td><b>{r.name}</b><small>{r.opportunity}</small></td><td>{r.stock}</td><td>{r.recentQty}</td><td>{r.previousQty}</td><td>{r.change===null?'—':(r.change>0?'+':'')+r.change+'%'}</td><td>{r.trend}</td><td>{r.days===null?'—':r.days+' gün'}</td><td>{r.risk}</td><td className={r.unitProfit>=0?'good':'bad'}>{money(r.unitProfit)}</td><td>{money(r.projectedProfit)}</td></>:result.kind==='stock'?<><td>{r.name}</td><td>{r.category}</td><td>{r.quantity}</td><td>{r.recentQty}</td><td>{r.dailySales}</td><td>{r.daysCover===null?'—':r.daysCover+' gün'}</td><td>{r.status}</td><td>{money(r.cost)}</td><td>{money(r.value)}</td><td>{money(r.netStockValue)}</td></>:<><td><div className="ai-product-cell">{r.imageUrl?<img src={r.imageUrl} alt={r.name||'Məhsul'} loading="lazy"/>:<span className="ai-product-placeholder"><Package size={17}/></span>}<b>{r.name||'Məhsul'}</b></div></td><td>{r.category||'—'}</td><td>{r.quantity}</td><td>{money(r.averageCost)}</td><td>{money(r.averageSale)}</td><td>{money(r.cost)}</td><td>{money(r.gross)}</td><td className={r.profit>=0?'good':'bad'}>{money(r.profit)}</td><td>{r.stockQty??'—'}</td></>}</tr>)}</tbody></table>{!result.rows.length&&<p className="empty">Bu sorğuya uyğun məlumat tapılmadı.</p>}</div>
      {result.kind==='sales'&&result.dataQuality?.incompleteRecords>0&&<div className="ai-quality-warning"><b>Məlumat keyfiyyəti xəbərdarlığı</b><span>{result.dataQuality.incompleteRecords} satış qeydində maliyyə məlumatı natamamdır. Bu qeydlər satılan sayda göstərilir, lakin maya, daxilolma və mənfəət cəmlərinə daxil edilmir. Natamam miqdar: {result.dataQuality.incompleteQuantity} ədəd. {result.dataQuality.unknownQuantityRecords>0?result.dataQuality.unknownQuantityRecords+' qeyddə miqdar da məlum deyil.':''}</span></div>}
      {result.kind==='purchase'&&<p className="ai-disclaimer">Tələbat son iki 30 günlük dövrün 70/30 çəkili ortalaması ilə təxmin edilir; son ay daha çox çəki alır. Büdcə göstərildikdə alış miqdarı yüksək satış tempi və müsbət vahid mənfəət prioritetinə görə bölüşdürülür. Təchizatçı çatdırılma müddəti sistemdə saxlanmadığı üçün hesablamaya daxil deyil. Maya dəyəri məlum olmayan məhsullar büdcə bölgüsünə daxil edilmir. Bu yalnız tövsiyədir; sifariş yaradılmır və anbar qalığı dəyişdirilmir.</p>}{result.kind==='potential'&&<p className="ai-disclaimer">Stokun tükənmə vaxtı son 30 günün orta satış tempinə əsaslanan təxmindir. 30 günlük mənfəət də eyni tempin davam edəcəyi fərziyyəsinə əsaslanır; mövsümilik, gələcək sifarişlər və qiymət dəyişikliyi nəzərə alınmır. Bu analiz heç bir stok və qiymət məlumatını dəyişmir.</p>}{result.kind==='optimize'&&<p className="ai-disclaimer">Qiymət ssenariləri yalnız seçilmiş kanalın ödənişli satış tarixçəsində müşahidə edilən komissiya, bank və logistika göstəricilərinə əsaslanan təxmini hesablamadır. 10% və 15% satış qiymətinə nisbətdə hədəf mənfəət marjasıdır. Bütün rəqəmlər tövsiyə xarakterlidir; qiymətlər dəyişdirilmir.</p>}\n      <p className="ai-disclaimer">Hesabat yalnız ödənişi təsdiqlənmiş satışlara əsaslanır. Birmarket üzrə təhvil edilmiş və ödənişi təsdiqlənmiş sifarişlər, nağd satışlarda isə ödəniş tarixi olan qeydlər hesablanır. Ləğv və gözləmədə olan satışlar daxil deyil. Maya və faktiki daxilolma çatışmayan qeydlər maliyyə cəmlərinə səssizcə sıfır kimi daxil edilmir.</p>
    </div>}
    <form className="ai-compose" onSubmit={send}><span className="ai-compose-icon"><Sparkles/></span><input value={input} onChange={e=>setInput(e.target.value)} placeholder="Məsələn: 2026-cı ilin oktyabrında neçə qulaqlıq satılıb?" aria-label="AI analitik köməkçiyə sual yaz"/><button className="primary" type="submit" disabled={!input.trim()||working}><Send size={17}/>{working?'Analiz edilir...':'Soruş'}</button></form>
    <p className="ai-disclaimer ai-footer-note"><span><i/> Canlı sistem məlumatları</span><span>·</span><span>Yalnız oxu rejimi — məlumatlar dəyişdirilmir</span></p>
  </section>;
}