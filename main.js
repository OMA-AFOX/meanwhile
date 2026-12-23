import {LAND,DOTS,CITIES} from './places.js'
const land=[],bits=atob(LAND),rad=Math.PI/180
for(let i=0;i<DOTS;i++)if(bits.charCodeAt(i>>3)&(1<<(i&7)))land.push([Math.asin(1-2*(i+.5)/DOTS),i*2.399963229728653%(2*Math.PI)-Math.PI])
export function sun(ms) {
  const day = ms / 864e5 + 2440587.5 - 2451545, g = ((357.529 + 0.98560028 * day) * Math.PI) / 180, q = 280.459 + 0.98564736 * day;
  const long = ((q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * Math.PI) / 180, tilt = (23.439 * Math.PI) / 180;
  const lat = Math.asin(Math.sin(tilt) * Math.sin(long)), right = Math.atan2(Math.cos(tilt) * Math.sin(long), Math.cos(long));
  const spin = 280.46062 + 360.98564737 * day, lng = ((((right * 180) / Math.PI - spin) % 360) + 540) % 360 - 180;
  return { lat: (lat * 180) / Math.PI, lng };
}
const $=id=>document.getElementById(id)
$('app').innerHTML=`<section class="row"><h2 id="utc"></h2><button class="go" id="reset">Live now</button></section>
<section id="split"><canvas width="1000" height="1000" id="art" aria-label="Drag to spin Earth"></canvas><div><select id="city" aria-label="City"></select><section id="times"></section><section id="sleep"></section></div></section>
<section class="tray"><label>Move through time · 12 hours either way<input id="clock" type="range" min="-720" max="720" step="5" value="0"></label></section><small>Drag the globe to rotate · Sun times are approximate</small><p>Sleep is a rough model using 11 pm to 7 am and equally weighted city samples. Work hours are weekdays from 9 to 5.</p>`
document.head.insertAdjacentHTML('beforeend','<style>#split{display:grid;grid-template-columns:56% 1fr;align-items:center;gap:16px}#times div{padding:10px 0;border-bottom:1px solid var(--line)}#city{width:100%}#art{cursor:grab} @media(max-width:650px){#split{display:block}#art{max-height:40vh;object-fit:contain}#times div{padding:6px 0}}</style>')
const names=Object.keys(CITIES).filter(n=>{try{new Intl.DateTimeFormat('en',{timeZone:CITIES[n][0]});return true}catch{return false}})
for(let n of names)$('city').add(new Option(n,n))
$('city').value='London'
let rot=0,drag,stamp,selected
const c=$('art'),g=c.getContext('2d'),format=new Map()
function draw(){
 const sunpos=sun(stamp),lat=sunpos.lat*rad,lng=sunpos.lng*rad
 g.clearRect(0,0,1000,1000)
 const glow=g.createRadialGradient(500,500,380,500,500,500);glow.addColorStop(0,'#236789');glow.addColorStop(1,'#081a28');g.fillStyle=glow;g.fillRect(0,0,1000,1000)
 const dot=(a,b)=>Math.sin(a)*Math.sin(lat)+Math.cos(a)*Math.cos(lat)*Math.cos(b-lng)
 for(let i=-450;i<=450;i+=5){let a=Math.asin(i/450),w=450*Math.cos(a)
 for(let j=-w;j<=w;j+=5){let v=dot(a,Math.asin(j/w)+rot);g.fillStyle=v>0?'#14516a':'#0b243a';g.fillRect(500+j,500-i,5,5)}}
 function point(a,b,size,colour){let t=b-rot;if(Math.cos(t)<0)return;g.fillStyle=colour;g.beginPath();g.arc(500+450*Math.cos(a)*Math.sin(t),500-450*Math.sin(a),size,0,7);g.fill()}
 for(let [a,b]of land){let v=dot(a,b);point(a,b,4,v>0?'#9de0cf':'#446384')}
 for(let n of selected){let [,a,b]=CITIES[n];point(a*rad,b*rad,14,'#172438');point(a*rad,b*rad,10,'#ffc45d')}
 point(lat,lng,20,'#fff7bb')
}
function update(){
 stamp=Date.now()+$('clock').value*60000;const date=new Date(stamp),sp=sun(stamp)
 $('utc').textContent=date.toUTCString().slice(5,22)+' UTC'
 selected=[...new Set([$('city').value,'São Paulo','New York','London','Tokyo','Sydney'])]
 let asleep=0,work=0;$('times').replaceChildren()
 for(let n of names){
  const [zone,a,b]=CITIES[n]
  if(!format.has(zone))format.set(zone,new Intl.DateTimeFormat('en-GB',{weekday:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:zone}))
  const local=format.get(zone).format(date),h=Number(local.slice(-5,-3)),night=h<7||h>=23,office=h>=9&&h<17&&!/Sat|Sun/.test(local)
  if(night)asleep++;if(office)work++
  if(selected.includes(n)){
   const row=document.createElement('div');row.className='row';row.innerHTML='<strong>'+n+'</strong><span>'+local+'</span>'
   if(n===$('city').value){
    const cos=-Math.tan(a*rad)*Math.tan(sp.lat*rad),noon=date.getUTCHours()+date.getUTCMinutes()/60+(sp.lng-b)/15,offset=Math.acos(cos)/rad/15
    const clock=t=>new Date(stamp+(t-date.getUTCHours()-date.getUTCMinutes()/60)*3600000).toLocaleTimeString('en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit'})
    const note=document.createElement('small');note.style.width='100%';note.className='accent';note.textContent=cos>1?'Polar night':cos< -1?'Midnight sun':'Sunrise '+clock(noon-offset)+' · Sunset '+clock(noon+offset);row.append(note);$('times').prepend(row)
   }else $('times').append(row)
  }
 }
 $('sleep').textContent=Math.round(asleep/names.length*100)+'% of cities asleep · '+Math.round(work/names.length*100)+'% at work'
 draw()
}
c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);drag=e.clientX}
c.onpointermove=e=>{if(drag!=null){rot-=(e.clientX-drag)*.008;drag=e.clientX;draw()}}
c.onlostpointercapture=()=>drag=null
$('city').onchange=()=>{rot=CITIES[$('city').value][2]*rad;update()};$('clock').oninput=update;$('reset').onclick=()=>{$('clock').value=0;$('city').onchange()};update();setInterval(update,15000)
