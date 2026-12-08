import React, { useMemo, useState } from 'react';
import { Bot, Send, Package, TrendingUp, MessageSquareText, CalendarDays, Search } from 'lucide-react';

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
  const [messages,setMessages]=useState([{role:'assistant',text:'Salam! Mən ZED STORE AI analitik köməkçisiyəm. Satış, maya dəyəri, mənfəət və məhsul siyahılarını real sistem məlumatları əsasında göstərə bilərəm. Məsələn: “Bu ay neçə ətir satılıb?”'}]);
  const shortcuts=['İndiyə qədər nə qədər ətir satılıb?','Bu ay neçə ətir satılıb?','Keçən ay neçə qulaqlıq satılıb?','Oktyabr ayında satılan məhsulları göstər','Ən çox satılan 10 məhsul'];

  const paidSales=useMemo(()=>{
    const successful=new Set(orders.filter(o=>o.delivery_status==='delivered'&&o.payment_status==='paid'&&!!o.paid_at).map(o=>String(o.id)));
    return sales.filter(s=>!!s.paid_at&&(s.sale_channel==='cash'||successful.has(String(s.order_id))));
  },[sales,orders]);

  function parsePeriod(q){
    const now=new Date(), thisMonth=monthStart(now.getFullYear(),now.getMonth());
    const make=(from,to,label)=>({fromKey:from?keyOfDate(from):null,toKey:to?keyOfDate(to):null,label});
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
  function buildAnswer(raw){
    const q=norm(raw);
    const period=parsePeriod(q);
    const allProducts=inventory.filter(Boolean);
    const stopWords=new Set(['bu','bir','ne','qeder','nece','denə','dene','eded','satilib','satilan','satis','satishi','satisi','mehsul','mehsulu','mehsullar','mehsullari','kateqoriya','butun','hamisi','indiyə','qeder','indiyəqeder','buay','kecen','ay','il','tarix','tarixde','hesabat','menfeet','maya','siyahi','siyahisi','goster','gostər','son','en','cox','az','daha','var','mi','mu','dur','dir','necə','hansi','hansilar','analiz','et','edin','etmisem','satmisam','almişam','almisam']);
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
    const rows=paidSales.filter(s=>{
      const d=dateKey(s.sold_at||s.paid_at);if(period.fromKey&&(!d||d<period.fromKey||d>=period.toKey))return false;
      // A general request for the sold-products list must aggregate the sales ledger itself.
      // Do not require a matching current inventory row: a product may have been removed,
      // renamed, or become inactive after it was sold.
      if(!hasProductIntent&&!categoryHits.length)return true;
      if(!candidates.length)return false;
      return candidates.some(p=>String(p.id)===String(s.product_id)||norm(p.name)===norm(s.product_name));
    });
    const grouped=new Map();
    for(const s of rows){
      const key=String(s.product_id||norm(s.product_name));
      const row=grouped.get(key)||{id:key,name:s.product_name||inventory.find(p=>String(p.id)===String(s.product_id))?.name||'Məhsul',category:inventory.find(p=>String(p.id)===String(s.product_id))?.category||'—',quantity:0,cost:0,gross:0,payout:0,profit:0,records:0};
      const qty=moneyNumber(s.quantity);
      const unitCost=moneyNumber(s.unit_cost);
      const receivedPerUnit=s.sale_channel==='cash'?moneyNumber(s.customer_sale_price):moneyNumber(s.transferred_amount);
      row.quantity+=qty;
      row.cost+=unitCost*qty;
      // Turnover is the amount actually received: cash sale price for cash sales,
      // Birmarket transferred amount for marketplace sales.
      row.gross+=receivedPerUnit*qty;
      row.payout+=receivedPerUnit*qty;
      // Profit is calculated consistently from received amount minus cost.
      row.profit+=(receivedPerUnit-unitCost)*qty;
      row.records+=1;
      grouped.set(key,row);
    }
    const list=[...grouped.values()].sort((a,b)=>b.quantity-a.quantity);
    const totals=list.reduce((a,r)=>({quantity:a.quantity+r.quantity,cost:a.cost+r.cost,gross:a.gross+r.gross,payout:a.payout+r.payout,profit:a.profit+r.profit}),{quantity:0,cost:0,gross:0,payout:0,profit:0});
    const intent=/stok|anbar|qalig/.test(q)&&!/sat|satis|satilib|satilan/.test(q);
    if(intent){
      const stock=candidates.map(p=>({name:p.name,category:p.category||'—',quantity:moneyNumber(p.stock_qty),cost:moneyNumber(p.cost_price),value:moneyNumber(p.stock_qty)*moneyNumber(p.cost_price)}));
      return {kind:'stock',period:period.label,rows:stock,totals:{quantity:stock.reduce((n,x)=>n+x.quantity,0),cost:stock.reduce((n,x)=>n+x.value,0)},text:stock.length?'Anbar məlumatları hazırdır.':'Uyğun məhsul tapılmadı.'};
    }
    return {kind:'sales',period:period.label,rows:list,totals,text:list.length?'Sorğuya uyğun ödənişi təsdiqlənmiş satışlar tapıldı.':'Seçilmiş dövr və məhsul üzrə ödənişi təsdiqlənmiş satış qeydi tapılmadı.'};
  }

  function send(event){
    event.preventDefault();const value=input.trim();if(!value||working)return;
    setWorking(true);setInput('');setMessages(prev=>[...prev,{role:'user',text:value}]);
    try{const data=buildAnswer(value);setResult(data);setMessages(prev=>[...prev,{role:'assistant',text:data.text+' Dövr: '+data.period+'.'}]);}
    catch(error){setResult(null);setMessages(prev=>[...prev,{role:'assistant',text:'Məlumatı analiz edərkən xəta baş verdi. Zəhmət olmasa sorğunu bir daha yoxla.'}]);console.error('ZED STORE AI analysis failed',error);}
    finally{setWorking(false);}
  }

  return <section className="ai-manager">
    <div className="ai-head"><span className="ai-avatar"><Bot/></span><div><h2>ZED STORE AI</h2><p>Real satış və anbar məlumatlarının analizi · yalnız oxu rejimi</p></div><span className="ai-status">Read-only</span></div>
    <div className="ai-shortcuts">{shortcuts.map((s,i)=><button type="button" key={s} onClick={()=>setInput(s)}>{i===0?<Package/>:i===1?<CalendarDays/>:i===2?<TrendingUp/>:i===3?<Search/>:<TrendingUp/>}{s}</button>)}</div>
    <div className="ai-messages" aria-live="polite">{messages.map((m,i)=><div className={'ai-message '+m.role} key={i}><span>{m.role==='assistant'?<Bot/>:<MessageSquareText/>}</span><p>{m.text}</p></div>)}</div>
    {result&&<div className="ai-result">
      <div className="ai-result-heading"><div><h3>{result.kind==='stock'?'Anbar nəticələri':'Satış analizi'}</h3><small>{result.period} · {result.rows.length} məhsul</small></div></div>
      <div className="ai-result-stats">
        <div><small>{result.kind==='stock'?'Anbardakı say':'Satılan miqdar'}</small><b>{result.totals.quantity} ədəd</b></div>
        <div><small>{result.kind==='stock'?'Anbarın maya dəyəri':'Ümumi maya'}</small><b>{money(result.totals.cost)}</b></div>
        {result.kind==='sales'&&<><div><small>Ümumi satış</small><b>{money(result.totals.gross)}</b></div><div><small>Xalis mənfəət</small><b>{money(result.totals.profit)}</b></div></>}
      </div>
      <div className="tablewrap"><table><thead><tr>{result.kind==='stock'?<><th>Məhsul</th><th>Kateqoriya</th><th>Qalıq</th><th>Vahid maya</th><th>Ümumi maya</th></>:<><th>Məhsul</th><th>Kateqoriya</th><th>Satılan say</th><th>Ümumi maya</th><th>Ümumi satış</th><th>Köçən məbləğ</th><th>Mənfəət</th></>}</tr></thead><tbody>{result.rows.map(r=><tr key={r.id||r.name}><td><b>{r.name}</b></td><td>{r.category}</td>{result.kind==='stock'?<><td>{r.quantity}</td><td>{money(r.cost)}</td><td>{money(r.value)}</td></>:<><td>{r.quantity}</td><td>{money(r.cost)}</td><td>{money(r.gross)}</td><td>{money(r.payout)}</td><td className={r.profit>=0?'good':'bad'}>{money(r.profit)}</td></>}</tr>)}</tbody></table>{!result.rows.length&&<p className="empty">Bu sorğuya uyğun məlumat tapılmadı.</p>}</div>
      <p className="ai-disclaimer">Yalnız ödənişi təsdiqlənmiş satışlar hesablanır. Birmarket sifarişlərində təhvil edilmiş və ödənişi təsdiqlənmiş sifarişlər, nağd satışlarda isə paid_at qeydi olan satışlar nəzərə alınır. Ləğv və gözləmədə olan satışlar daxil deyil.</p>
    </div>}
    <form className="ai-compose" onSubmit={send}><input value={input} onChange={e=>setInput(e.target.value)} placeholder="Məsələn: Oktyabr ayında neçə qulaqlıq satılıb?"/><button className="primary" type="submit" disabled={!input.trim()||working}><Send size={17}/>{working?'Analiz edilir...':'Soruş'}</button></form>
    <p className="ai-disclaimer">Bu köməkçi yalnız məlumatları oxuyur və analiz edir. Məhsul, stok, sifariş, qiymət və ödəniş məlumatlarını dəyişmək imkanı yoxdur.</p>
  </section>;
}
