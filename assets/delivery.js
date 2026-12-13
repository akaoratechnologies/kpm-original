/* Delivery eligibility is checked against the restaurant pin in the original site. */
(() => {
  'use strict';
  const STORE = Object.freeze({lat:28.2862031,lng:78.017361,radius:10});
  const TTL = 30 * 60 * 1000;
  const $ = id => document.getElementById(id);
  const dialog=$('kpm-location-dialog'), result=$('kpm-location-result'), confirm=$('kpm-confirm-location');
  let selected=null, candidate=null, map=null, marker=null, mapPromise=null, requestId=0;
  const rad=x=>x*Math.PI/180;
  function distance(lat,lng){
    if(!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>90||Math.abs(lng)>180)return NaN;
    const dlat=rad(lat-STORE.lat),dlng=rad(lng-STORE.lng);
    const a=Math.sin(dlat/2)**2+Math.cos(rad(STORE.lat))*Math.cos(rad(lat))*Math.sin(dlng/2)**2;
    return 6371.0088*2*Math.asin(Math.sqrt(Math.max(0,Math.min(1,a))));
  }
  function current(){return selected&&Date.now()-selected.at<TTL?selected:null;}
  function eligible(){const p=current();return !!p&&distance(p.lat,p.lng)<=STORE.radius;}
  function label(p){return `${p.distance.toFixed(2)} km away`;}
  function shortStatus(){const p=current();return p?(eligible()?'Free delivery':'Outside 10 km'):'Location required';}
  function statusText(){const p=current();return p?{title:eligible()?'Delivery available':'Outside our delivery area',desc:`${label(p)} · ${eligible()?'Free delivery within 10 km':'Pickup available instead'}`,state:eligible()?'ok':'outside'}:{title:'Set your delivery location',desc:'Required for delivery · 10 km radius',state:'missing'};}
  function card(){const t=statusText();return `<div class="kpm-delivery-card" data-delivery-card data-delivery-state="${t.state}"><span class="kpm-delivery-dot" aria-hidden="true"></span><span><b data-delivery-title>${t.title}</b><small data-delivery-desc>${t.desc}</small></span><button type="button" data-location-open>${t.state==='missing'?'Set location':'Change'}</button></div>`;}
  function refresh(){
    const p=current(),t=statusText();
    document.querySelectorAll('[data-location-label]').forEach(e=>e.textContent=p?(eligible()?'Delivery ready':'Out of range'):'Set location');
    document.querySelectorAll('[data-location-headline]').forEach(e=>e.textContent=p?t.title:'Check delivery at your doorstep');
    document.querySelectorAll('[data-location-description]').forEach(e=>e.textContent=p?t.desc:'Free delivery within 10 km · Set your location');
    document.querySelectorAll('[data-delivery-card]').forEach(e=>{e.dataset.deliveryState=t.state;e.querySelector('[data-delivery-title]').textContent=t.title;e.querySelector('[data-delivery-desc]').textContent=t.desc;e.querySelector('button').textContent=t.state==='missing'?'Set location':'Change';});
    document.querySelectorAll('[data-delivery-summary]').forEach(e=>{if(e.textContent!=='Pickup')e.textContent=shortStatus()});
    const submit=$('whatsapp-order-button');
    if(submit){const delivery=!!$('checkout-form')?.querySelector('[data-delivery-card]');submit.disabled=delivery&&!eligible();submit.textContent=delivery&&!eligible()?'Verify delivery location first':'Review WhatsApp request ↗';}
  }
  function setResult(title,description,kind='missing'){result.dataset.result=kind;result.replaceChildren();const b=document.createElement('b'),s=document.createElement('span');b.textContent=title;s.textContent=description;result.append(b,s);}
  function present(p){candidate=p;confirm.disabled=!p;if(!p){setResult('No location selected','Use GPS or choose a precise delivery point.');return;}const ok=p.distance<=STORE.radius;setResult(ok?'Delivery available!':'Outside our delivery area',`${label(p)} · ${ok?'Within our 10 km radius.':'Delivery is not available; choose pickup instead.'}${p.accuracy?` GPS accuracy ±${Math.round(p.accuracy)} m.`:''}`,ok?'ok':'outside');confirm.textContent=ok?'Use this location':'Save location';if(map){if(marker)marker.setLatLng([p.lat,p.lng]);else marker=window.L.marker([p.lat,p.lng]).addTo(map);}}
  function choose(lat,lng,source,accuracy=null){const km=distance(lat,lng);if(!Number.isFinite(km)){candidate=null;confirm.disabled=true;setResult('Invalid coordinates','Enter a latitude between −90 and 90 and longitude between −180 and 180.','outside');return;}present({lat,lng,distance:km,source,accuracy});}
  function open(){
    if(dialog.open)return;candidate=current();confirm.textContent='Use this location';present(candidate);dialog.showModal();if(map)requestAnimationFrame(()=>map.invalidateSize());
  }
  function close(){requestId++;$('kpm-use-gps').disabled=false;$('kpm-use-gps').textContent='Use my current location';dialog.close();}
  function commit(){if(!candidate)return;selected={...candidate,at:Date.now()};close();refresh();document.dispatchEvent(new CustomEvent('kpm:locationchange'));}
  function gps(){
    candidate=null;confirm.disabled=true;
    if(!navigator.geolocation||!window.isSecureContext){setResult('GPS is unavailable','Use HTTPS, choose the map pin or enter coordinates manually.','outside');return;}
    const id=++requestId,button=$('kpm-use-gps');button.disabled=true;button.textContent='Finding your location…';setResult('Checking your location','Allow location access when your browser asks.');
    // Do not reuse old GPS results or accept coarse fixes without user confirmation.
    navigator.geolocation.getCurrentPosition(position=>{if(id!==requestId||!dialog.open)return;button.disabled=false;button.textContent='Use my current location';const {latitude,longitude,accuracy}=position.coords;if(!Number.isFinite(accuracy)||accuracy>500){candidate=null;confirm.disabled=true;setResult('Location accuracy is too low','Try GPS outdoors, or choose your exact address on the map.','outside');return;}choose(latitude,longitude,'GPS',accuracy);},error=>{if(id!==requestId||!dialog.open)return;button.disabled=false;button.textContent='Use my current location';setResult(error.code===1?'Location permission denied':error.code===3?'Location request timed out':'Could not find your location','Retry, use the map pin or enter coordinates manually.','outside');},{enableHighAccuracy:true,maximumAge:0,timeout:15000});
  }
  function parseCoordinates(raw){
    let text=raw.trim();try{text=decodeURIComponent(text);}catch(_){}
    // Prefer the place coordinates in a full Google Maps URL over camera coordinates.
    let m=text.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/)||text.match(/(?:^|[?&](?:q|query|ll)=|\/place\/)(-?\d+(?:\.\d+)?)[, ]+(-?\d+(?:\.\d+)?)(?:$|[&/?#])/ )||text.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?),/);
    if(!m)m=text.match(/^\s*(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)\s*$/);
    if(!m)return null;const lat=Number(m[1]),lng=Number(m[2]);return Number.isFinite(distance(lat,lng))?{lat,lng}:null;
  }
  function manual(){requestId++;$('kpm-use-gps').disabled=false;$('kpm-use-gps').textContent='Use my current location';const p=parseCoordinates($('kpm-coordinates').value);if(!p){candidate=null;confirm.disabled=true;setResult('We need an exact map point','Paste latitude and longitude, such as 28.2862, 78.0174. Short Maps links and typed place names cannot be verified here.','outside');return;}choose(p.lat,p.lng,'Manual pin');}
  async function showMap(){
    const wrap=$('kpm-map-wrap'),button=$('kpm-show-map');wrap.hidden=false;button.disabled=true;button.textContent='Loading map…';
    try{
      if(!window.L){if(!mapPromise){mapPromise=new Promise((resolve,reject)=>{const link=document.createElement('link');link.rel='stylesheet';link.href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';document.head.appendChild(link);const script=document.createElement('script');script.src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';script.onload=resolve;script.onerror=reject;document.head.appendChild(script);setTimeout(()=>reject(new Error('Map timed out')),10000);});}await mapPromise;}
      if(!map){const L=window.L;map=L.map('kpm-delivery-map',{scrollWheelZoom:false}).setView([STORE.lat,STORE.lng],11);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'}).addTo(map);L.circle([STORE.lat,STORE.lng],{radius:10000,color:'#18864e',fillOpacity:.10,weight:2}).addTo(map);L.circleMarker([STORE.lat,STORE.lng],{radius:8,color:'#fff',weight:2,fillColor:'#b6251a',fillOpacity:1}).addTo(map).bindTooltip('King Pizza Makers');map.on('click',e=>{requestId++;$('kpm-use-gps').disabled=false;$('kpm-use-gps').textContent='Use my current location';choose(e.latlng.lat,e.latlng.lng,'Map pin');});}
      if(dialog.open)requestAnimationFrame(()=>map.invalidateSize());if(candidate)present(candidate);button.textContent='Map ready · tap your address';
    }catch(_){mapPromise=null;button.textContent='Retry loading map';setResult('Map could not load','Use GPS or enter exact coordinates below.','outside');}finally{button.disabled=false;}
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}});
  // Capture so legacy checkout Escape handler does not close the underlying checkout.
  document.addEventListener('keydown',e=>{if(dialog.open&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();}},true);
  document.addEventListener('click',e=>{const b=e.target.closest('[data-location-open],[data-location-close],[data-location-pickup]');if(!b)return;if(b.hasAttribute('data-location-open'))open();else if(b.hasAttribute('data-location-close'))close();else{close();document.dispatchEvent(new CustomEvent('kpm:pickup'));}});
  $('kpm-use-gps').addEventListener('click',gps);$('kpm-show-map').addEventListener('click',showMap);$('kpm-check-coordinates').addEventListener('click',manual);$('kpm-coordinates').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();manual();}});confirm.addEventListener('click',commit);
  window.KPMDelivery=Object.freeze({distance,parseCoordinates,open,card,refresh,shortStatus,isEligible:eligible,signature:()=>{const p=current();return p?`${p.lat},${p.lng},${p.at}`:'';},orderDetails:()=>{const p=current();if(!p||!eligible())return '';return `\n*Delivery location:* https://www.google.com/maps?q=${p.lat.toFixed(6)},${p.lng.toFixed(6)}\n*Distance:* ${p.distance.toFixed(2)} km (straight-line, ${p.source})`;}});
  setInterval(refresh,15000);window.addEventListener('focus',refresh);
})();
