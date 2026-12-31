const $=id=>document.getElementById(id);
const state=$('state'),district=$('district'),market=$('market'),commodity=$('commodity');
let hierarchy=[],metadata={},snapshot=[],records=[],total=0,offset=0,limit=50,epoch=0,mode='snapshot',liveFailed=false,liveLoading=false;
const nf=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2});
const fmtDate=d=>d?new Date(d+'T00:00:00Z').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}):'—';
const today=()=>new Intl.DateTimeFormat('sv-SE',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Asia/Kolkata'}).format(new Date());
function opts(el,values,placeholder,preferred=''){el.replaceChildren();if(placeholder!==null)el.add(new Option(placeholder,''));for(const val of values)el.add(new Option(val,val));if(values.includes(preferred))el.value=preferred;el.disabled=!values.length;}
const selectedState=()=>hierarchy.find(x=>x.name===state.value);
const selectedDistrict=()=>selectedState()?.districts.find(x=>x.name===district.value);
const unique=(arr,key)=>[...new Set(arr.map(r=>r[key]))].sort((a,b)=>a.localeCompare(b));
async function getJSON(url,opts={}){const r=await fetch(url,opts);if(!r.ok)throw Error('Request failed ('+r.status+')');return r.json();}
function showNotice(message=''){$('notice').hidden=!message;$('notice').textContent=message;}
function updateNotice(){
  const msgs=[];
  if(!metadata.complete)msgs.push('Partial data coverage: the latest snapshot contains only '+(metadata.fetched??0)+' of '+(metadata.upstream_total??0)+' reported source rows.');
  else if(metadata.scope?.state)msgs.push('Current snapshot covers '+[metadata.scope.state,metadata.scope.district].filter(Boolean).join(' · ')+'. Nationwide coverage becomes available after national synchronization.');
  if(metadata.latest_date&&metadata.latest_date<today()&&mode!=='live')msgs.push('The latest saved reporting date is '+fmtDate(metadata.latest_date)+'. These are not necessarily today’s rates.');
  if(liveFailed)msgs.push('Live API unavailable. Showing the last successful government snapshot.');
  showNotice(msgs.join(' '));
}
function writeURL(){const url=new URL(location.href);for(const [key,el] of Object.entries({state,district,market,commodity})){if(el.value)url.searchParams.set(key,el.value);else url.searchParams.delete(key);}history.replaceState({},'',url);}
function setDistricts(preferred=''){const list=selectedState()?.districts||[];opts(district,list.map(x=>x.name),null,preferred);if(!district.value&&list.length)district.value=list[0].name;}
async function loadDistrict(preferredMarket='',preferredCommodity=''){
  const id=++epoch;mode='snapshot';liveFailed=false;liveLoading=false;$('refresh').disabled=false;limit=50;snapshot=[];records=[];total=0;offset=0;
  const d=selectedDistrict();opts(market,d?.markets||[],'All mandis',preferredMarket);opts(commodity,[],'All commodities');
  render();if(!d)return;
  try{
    const data=await getJSON('/data/'+d.file);
    if(id!==epoch)return;
    snapshot=data;setCommodities(preferredCommodity); records=snapshot;writeURL();
    if($('live').checked)await loadLive();else render();
  }catch{if(id===epoch){showNotice('Could not load the saved district data. Try again later.');render();}}
}
function setCommodities(pref=''){const data=snapshot.filter(r=>!market.value||r.market===market.value);opts(commodity,unique(data,'commodity'),'All commodities',pref);}
async function loadLive(append=false){
  const id=++epoch;liveLoading=true;liveFailed=false;
  if(!append){offset=0;limit=50;records=snapshot;mode='snapshot';}
  const p=new URLSearchParams({state:state.value,district:district.value,offset:String(offset)});
  if(market.value)p.set('market',market.value);if(commodity.value)p.set('commodity',commodity.value);
  $('mode-description').textContent='Requesting filtered government data…';$('refresh').disabled=true;
  try{
    const d=await getJSON('/api/prices?'+p,{cache:'no-store'});
    if(id!==epoch)return;
    if(!Array.isArray(d.records))throw Error('Invalid live response');
    records=append?records.concat(d.records):d.records;
    total=d.total;offset=d.next_offset;mode='live';
  }catch{
    if(id!==epoch)return;
    records=snapshot;mode='snapshot';liveFailed=true;
  }finally{if(id===epoch){liveLoading=false;$('refresh').disabled=false;render();}}
}
function resetOrFilter(){limit=50;writeURL();if($('live').checked)loadLive();else{++epoch;liveLoading=false;$('refresh').disabled=false;records=snapshot;mode='snapshot';liveFailed=false;render();}}
function visible(){
  const query=$('search').value.trim().toLowerCase();
  const r=records.filter(x=>(!market.value||x.market===market.value)&&(!commodity.value||x.commodity===commodity.value)&&(!query||[x.commodity,x.variety,x.market,x.grade].join(' ').toLowerCase().includes(query)));
  const sort=$('sort').value;
  return r.sort((a,b)=>sort==='asc'?a.modal_price-b.modal_price:sort==='desc'?b.modal_price-a.modal_price:sort==='date'?b.date.localeCompare(a.date):a.commodity.localeCompare(b.commodity)||a.market.localeCompare(b.market));
}
function render(){
  const rows=visible(), shown=rows.slice(0,limit),unit=$('unit').value;
  const money=x=>nf.format(x/(unit==='kg'?100:1));
  const tbody=$('rows');tbody.replaceChildren();
  if(!shown.length){const tr=tbody.insertRow();const td=tr.insertCell();td.colSpan=6;td.className='empty';td.textContent=liveLoading?'Loading…':'No reported prices match these filters.';}
  for(const r of shown){
    const tr=tbody.insertRow();
    const name=tr.insertCell();name.textContent=r.commodity;const small=document.createElement('small');small.textContent=[r.variety,r.grade].filter(Boolean).join(' · ');name.append(small);
    for(const [v,cl] of [[r.market,''],[money(r.min_price),'price'],[money(r.modal_price),'price modal'],[money(r.max_price),'price'],[fmtDate(r.date),'']]){const td=tr.insertCell();td.textContent=v;td.className=cl;}
  }
  $('market-count').textContent=unique(rows,'market').length.toLocaleString('en-IN');
  $('commodity-count').textContent=unique(rows,'commodity').length.toLocaleString('en-IN');
  $('record-count').textContent=rows.length.toLocaleString('en-IN');
  $('latest-date').textContent=fmtDate(rows.map(r=>r.date).sort().at(-1));
  $('location-title').textContent=[state.value,district.value,market.value].filter(Boolean).join(' / ').toUpperCase()||'MARKET PRICES';
  $('result-description').textContent=mode==='live'?'Live API results · '+records.length+' exact matches loaded; '+total+' upstream candidate rows':'Latest available government snapshot · distinct market, commodity, variety and grade';
  $('footer-text').textContent=shown.length+' of '+rows.length+' matching loaded records';
  $('more').hidden=!(rows.length>limit||mode==='live'&&offset<total);
  $('download').disabled=!rows.length;
  $('mode-description').textContent=liveLoading?'Requesting filtered government data…':mode==='live'?'Live filtered AGMARKNET response':liveFailed?'Saved snapshot (live request failed)':'Saved government snapshot · no per-visitor API calls';
  updateNotice();
}
state.addEventListener('change',()=>{setDistricts();loadDistrict();writeURL();});
district.addEventListener('change',()=>{loadDistrict();writeURL();});
market.addEventListener('change',()=>{setCommodities();resetOrFilter();});
commodity.addEventListener('change',resetOrFilter);
$('live').addEventListener('change',resetOrFilter);
$('refresh').addEventListener('click',()=>{$('live').checked=true;resetOrFilter();});
$('reset').addEventListener('click',()=>{market.value='';setCommodities();commodity.value='';$('search').value='';$('sort').value='name';$('unit').value='kg';$('live').checked=false;resetOrFilter();});
for(const k of ['search','sort','unit'])$(k).addEventListener(k==='search'?'input':'change',()=>{limit=50;render();});
$('more').addEventListener('click',()=>{if(visible().length>limit){limit+=50;render();}else if(mode==='live'&&offset<total&&!liveLoading)loadLive(true);});
$('download').addEventListener('click',()=>{
 const safe=x=>'"'+String(x??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"';
 const fields=['state','district','market','commodity','variety','grade','date','min_price','modal_price','max_price'];
 const csv=[fields.join(','),...visible().map(r=>fields.map(f=>safe(r[f])).join(','))].join('\r\n');
 const a=document.createElement('a');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.href=url;a.download='mandi-prices-per-quintal.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
async function init(){
 try{
  [hierarchy,metadata]=await Promise.all([getJSON('/data/hierarchy.json'),getJSON('/data/metadata.json')]);
  $('sync-date').textContent=new Date(metadata.synced_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'})+' IST';
  $('coverage').textContent=metadata.states+' states · '+metadata.districts+' districts · '+metadata.markets+' mandis';
  const p=new URLSearchParams(location.search);opts(state,hierarchy.map(x=>x.name),null,p.get('state')||'Himachal Pradesh');
  setDistricts(p.get('district')||'Kangra');await loadDistrict(p.get('market')||'',p.get('commodity')||'');writeURL();
 }catch{showNotice('Government snapshot is not available yet. Run the data synchronization job first.');$('sync-date').textContent='Not synchronized';$('coverage').textContent='No data loaded';}
}
init();
