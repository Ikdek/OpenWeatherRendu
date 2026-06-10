// markers  — favorite cities with weather data
// cities   — major cities without weather (static list, minus favorites)
export function buildMapHTML(markers, userLat, userLon, cities = []) {
  const mk = JSON.stringify(markers);
  const ct = JSON.stringify(cities);
  const ul = userLat !== null ? String(userLat) : 'null';
  const uo = userLon !== null ? String(userLon) : 'null';

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"/>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>
*{margin:0;padding:0;box-sizing:border-box}
html,body,#map{width:100%;height:100%;background:#0D1421}
.leaflet-container{background:#0D1421!important}
.leaflet-control-attribution{background:rgba(13,20,33,.7)!important;color:rgba(255,255,255,.3)!important;font-size:9px!important}
.leaflet-control-attribution a{color:rgba(255,255,255,.4)!important}

/* GPS dot */
.gps-dot{width:14px;height:14px;border-radius:50%;background:rgba(64,156,255,.95);border:2.5px solid #fff;animation:gpsp 2s ease-out infinite}
@keyframes gpsp{0%{box-shadow:0 0 0 0 rgba(64,156,255,.6)}70%{box-shadow:0 0 0 14px rgba(64,156,255,0)}100%{box-shadow:0 0 0 0 rgba(64,156,255,0)}}

/* Favorite pin (with weather) */
.pin{display:flex;flex-direction:column;align-items:center;width:80px}
.pin-bbl{background:rgba(18,36,64,.96);border:1px solid rgba(255,255,255,.22);border-radius:11px;padding:4px 8px;display:flex;align-items:center;gap:3px;cursor:pointer}
.pin-bbl:hover{background:rgba(25,50,90,.96)}
.pin-ico{font-size:13px;line-height:1}
.pin-tmp{font-size:13px;font-weight:700;color:#fff;white-space:nowrap}
.pin-arr{width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-top:6px solid rgba(18,36,64,.96)}
.pin-lbl{font-size:10px;font-weight:600;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.9);margin-top:2px;max-width:80px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center}

/* Major city pin (name only) */
.city-pin{display:flex;flex-direction:column;align-items:center}
.city-bbl{background:rgba(10,18,36,.78);border:1px solid rgba(100,160,255,.35);border-radius:8px;padding:3px 7px;font-size:11px;font-weight:600;color:rgba(180,215,255,.8);cursor:pointer;white-space:nowrap}
.city-bbl:hover{background:rgba(15,28,55,.90);color:#fff;border-color:rgba(100,160,255,.6)}
.city-arr{width:0;height:0;border-left:4px solid transparent;border-right:4px solid transparent;border-top:5px solid rgba(10,18,36,.78);align-self:center}

/* Popup */
.leaflet-popup-content-wrapper{background:rgba(13,20,33,.96)!important;border:1px solid rgba(255,255,255,.15)!important;border-radius:14px!important;box-shadow:0 8px 32px rgba(0,0,0,.6)!important;padding:0!important}
.leaflet-popup-content{margin:0!important;width:182px!important;color:#fff}
.leaflet-popup-tip-container{display:none}
.leaflet-popup-close-button{color:rgba(255,255,255,.4)!important;font-size:20px!important;top:8px!important;right:10px!important}
.pop{padding:14px}
.pop-city{font-size:15px;font-weight:700;color:#fff}
.pop-reg{font-size:11px;color:rgba(255,255,255,.45);margin-top:2px}
.pop-desc{font-size:12px;color:rgba(255,255,255,.55);margin-top:5px}
.pop-tmp{font-size:26px;font-weight:700;color:#fff;margin-top:2px}
.pop-cta{display:flex;align-items:center;justify-content:space-between;margin-top:10px;padding-top:10px;border-top:1px solid rgba(255,255,255,.1);font-size:13px;font-weight:600;color:rgba(255,255,255,.7);cursor:pointer}
.pop-cta:hover{color:#fff}
</style>
</head>
<body>
<div id="map"></div>
<script>
(function(){
  var map=L.map('map',{zoomControl:false,attributionControl:true}).setView([46.6,2.3],5);
  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',{
    maxZoom:19,subdomains:'abcd',
    attribution:'&copy; <a href="https://osm.org">OSM</a> &copy; <a href="https://carto.com">CARTO</a>'
  }).addTo(map);

  var UL=${ul}, UO=${uo};
  var MK=${mk};
  var CT=${ct};

  function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
  function wIco(c){
    if(c===0||c===1)return'&#9728;';if(c===2||c===3)return'&#9729;';
    if(c===45||c===48)return'&#127787;';
    if([51,53,55,56,57,61,63,65,66,67,80,81,82].indexOf(c)>=0)return'&#127783;';
    if([71,73,75,77,85,86].indexOf(c)>=0)return'&#10052;';
    if([95,96,99].indexOf(c)>=0)return'&#9928;';return'&#9925;';
  }

  /* Send navigation message to React Native / parent iframe */
  function nav(lat,lon,name,country,admin1,cityId){
    var msg=JSON.stringify({type:'navigate',lat:lat,lon:lon,name:name,country:country||'',admin1:admin1||'',cityId:cityId||null});
    try{window.ReactNativeWebView.postMessage(msg);}catch(e){window.parent.postMessage(msg,'*');}
  }

  /* ── GPS dot ─────────────────────────────────── */
  if(UL!==null){
    L.marker([UL,UO],{icon:L.divIcon({className:'',html:'<div class="gps-dot"></div>',iconSize:[14,14],iconAnchor:[7,7]})}).addTo(map);
  }

  /* ── Favorite markers (weather data) ─────────── */
  var bounds=UL!==null?[[UL,UO]]:[];

  MK.forEach(function(m){
    bounds.push([m.lat,m.lon]);
    var pin=L.divIcon({className:'',
      html:'<div class="pin"><div class="pin-bbl"><span class="pin-ico">'+wIco(m.code)+'</span><span class="pin-tmp">'+esc(m.temp)+'&deg;</span></div><div class="pin-arr"></div><div class="pin-lbl">'+esc(m.name)+'</div></div>',
      iconSize:[80,52],iconAnchor:[40,38],popupAnchor:[0,-42]
    });
    var pop='<div class="pop"><div class="pop-city">'+esc(m.name)+'</div>'+(m.region?'<div class="pop-reg">'+esc(m.region)+'</div>':'')+
      '<div class="pop-desc">'+esc(m.desc)+'</div><div class="pop-tmp">'+esc(m.temp)+'&deg;</div>'+
      '<div class="pop-cta">Voir les d&eacute;tails &rarr;</div></div>';
    var mk=L.marker([m.lat,m.lon],{icon:pin,zIndexOffset:100})
      .bindPopup(L.popup({closeButton:true,maxWidth:200}).setContent(pop));
    mk.on('popupopen',(function(d){
      return function(){
        var btn=mk.getPopup().getElement().querySelector('.pop-cta');
        if(btn) btn.onclick=function(){nav(d.lat,d.lon,d.name,d.country,d.admin1,d.cityId);};
      };
    })(m));
    mk.addTo(map);
  });

  /* ── Major city markers (name only) ─────────── */
  CT.forEach(function(c){
    var icon=L.divIcon({className:'',
      html:'<div class="city-pin"><div class="city-bbl">'+esc(c.name)+'</div><div class="city-arr"></div></div>',
      iconSize:[null,null],iconAnchor:[0,0],popupAnchor:[40,-24]
    });
    var region=c.country?esc(c.country):'';
    if(c.admin1)region=esc(c.admin1)+(region?', '+region:'');
    var pop='<div class="pop"><div class="pop-city">'+esc(c.name)+'</div>'+(region?'<div class="pop-reg">'+region+'</div>':'')+
      '<div class="pop-cta">Voir la m&eacute;t&eacute;o &rarr;</div></div>';
    var mk=L.marker([c.lat,c.lon],{icon:icon,zIndexOffset:0})
      .bindPopup(L.popup({closeButton:true,maxWidth:200}).setContent(pop));
    mk.on('popupopen',(function(d){
      return function(){
        var btn=mk.getPopup().getElement().querySelector('.pop-cta');
        if(btn) btn.onclick=function(){nav(d.lat,d.lon,d.name,d.country,d.admin1,null);};
      };
    })(c));
    mk.addTo(map);
  });

  /* ── Fit bounds to favorites + GPS ─────────── */
  if(bounds.length===1){map.setView(bounds[0],9,{animate:false});}
  else if(bounds.length>1){map.fitBounds(bounds,{padding:[80,50],animate:false});}

  /* ── Commands from parent (web centerUser) ── */
  window.centerUser=function(){if(UL!==null)map.setView([UL,UO],12,{animate:true});};
  window.addEventListener('message',function(e){
    try{var d=JSON.parse(e.data);if(d.type==='centerUser')window.centerUser();}catch(err){}
  });
})();
</script>
</body>
</html>`;
}
