// OLT adapter for the MikroDash dashboard. Data comes from the existing CLI caches.
let dashPlot, dashWindow = 60, dashEditing = false;
function dashButton(text, onclick) {
  return h("button",{type:"button",class:"sbtn",text,onclick});
}
function panelCard(id,title,...nodes) {
  return h("article",{class:"card dash-card",id,dir:"rtl"},
    h("div",{class:"card-header"},h("h3",{class:"card-title",text:title})),
    h("div",{class:"card-body"},nodes));
}
function networkFlow(online,offline,links) {
  const flow=$("#networkTemplate").content.firstElementChild.cloneNode(true);
  flow.querySelector("#nf-cnt-wired").textContent=txt(online);
  flow.querySelector("#nf-cnt-wireless").textContent=txt(offline);
  flow.querySelector("#nf-wan-ip").textContent=links.length ?
    links.filter(p=>p.link==="online").length+" / "+links.length+" GE" : "—";
  return flow;
}
function buildGrid(data) {
  const {target,version,links,alarms,cpu,ram,temp,online,offline,total,live}=data;
  dashPlot?.destroy();
  dashPlot=null;
  const chassis=target.querySelector(".dash-chassis").closest("section");
  const notice=target.querySelector(".dash-notice");
  const grid=h("div",{id:"dash-grid-root",dir:"ltr"});
  const options=trafficIfaces.map(port=>h("option",{value:port,text:port}));
  const iface=h("select",{id:"ifaceSelect","aria-label":"Interface"},options);
  iface.value=$("#trafficChartPort").value;
  iface.onchange=()=>{
    $("#trafficChartPort").value=iface.value;
    for(const input of document.querySelectorAll("#trafficChecks input")) {
      if(input.value===iface.value)input.checked=true;
    }
    renderTrafficMonitor();
    updateDashChart();
  };
  const time=h("select",{id:"windowSelect","aria-label":"بازه زمانی"},
    [1,5,15,30].map(n=>h("option",{text:n+"m",value:n*60})));
  time.value=dashWindow;
  time.onchange=()=>{dashWindow=Number(time.value);updateDashChart();};
  const stream=dashButton("",()=>{
    if(!S.connected){setTab("connect");return;}
    if(trafficEnabled)stopTrafficMonitoring();
    else {iface.onchange();startTrafficMonitoring();}
    updateDashChart();
  });
  stream.id="dashStream";
  const traffic=panelCard("card-traffic","Traffic",
    h("canvas",{id:"dashTrafficChart",role:"img","aria-label":"نرخ دریافت و ارسال"}),
    h("span",{id:"plotStatus",role:"status"}));
  traffic.dir="ltr";
  traffic.firstChild.append(iface,time,stream,h("div",{class:"chart-legend",id:"dashLegend"}));
  const meters=h("article",{class:"card dash-card dc-bw-body",id:"card-bandwidth"},
    $("#meterTemplate").content.cloneNode(true));
  const metersRow=h("div",{id:"gaugeRow",class:"gauge-row",dir:"ltr"});
  for(const [label,value,cls] of [["CPU",cpu,"cpu"],["RAM",ram,"mem"]]){
    metersRow.append(microGauge(label,value,cls)||h("span",{class:"no-reading",text:label+" —"}));
  }
  metersRow.append(h("div",{class:"temperature"},h("strong",{text:temp==null?"—":temp+"°C"}),"TEMP"));
  const system=panelCard("card-system","System",metersRow,
    h("div",{class:"sys-meta",dir:"ltr",text:[txt(version.product),txt(version.version),txt(version.patch)].join("  ·  ")}),
    h("div",{class:"system-state",text:live?"● "+$("#connText").textContent:"○ پیش‌نمایش آفلاین · مشخصات نمونه"}));
  system.firstChild.append(h("small",{dir:"ltr",text:"Uptime  "+txt(version.uptime)}));
  const totals=h("div",{class:"subscriber-totals"},[["Total",total],["Online",online],["Offline",offline]].map(
    ([key,n])=>h("div",{},h("small",{text:key}),h("strong",{text:txt(n)}))));
  const ports=data.ports;
  ports.id="card-connections";
  ports.firstChild.after(totals);
  const top=panelCard("card-toptalkers","Interfaces",h("div",{id:"dashIfaces",dir:"ltr"}));
  top.firstChild.append(dashButton("ترافیک زنده",()=>setTab("traffic")));
  const flow=panelCard("dc-card-netflow","Network",networkFlow(online,offline,links));
  flow.firstChild.append(h("small",{text:links.length?links.filter(x=>x.link==="online").length+" / "+links.length+" GE":"GE —"}));
  const bell=$("#notifToggleBtn");
  bell.classList.toggle("alarm-live",alarms>0);
  bell.title=alarms==null?"آلارم‌ها":"آلارم فعال "+alarms;
  const cards={traffic,meters,ports,system,top,flow,alerts:data.warn,overview:data.overview,
    chassis,software:data.software,resources:data.res,optics:data.optic,quick:data.quick};
  const order=store.get("olt.grid.order",[]);
  const sizes=store.get("olt.grid.widths",{})||{};
  for(const key of new Set([...(Array.isArray(order)?order:[]),...Object.keys(cards)])){
    if(!Object.hasOwn(cards,key))continue;
    const card=cards[key];
    card.dataset.widget=key;
    card.classList.add("dash-card");
    card.dir=["traffic","meters"].includes(key)?"ltr":"rtl";
    if([4,8,12,16,20,24].includes(sizes[key]))card.style.setProperty("--span",sizes[key]);
    grid.append(card);
  }
  target.replaceChildren(grid);
  if(notice)target.append(notice);
  const refresh=$("#dashRefresh");
  refresh.title="بازخوانی از OLT";
  refresh.textContent="↻";
  refresh.setAttribute("aria-label",refresh.title);
  $("#dashEditBtn").before(refresh);
  refresh.hidden=$("#viewDashboard").hidden;
  target.append(data.footer);
  attachGridEditor(grid);
  updateDashChart();
}
function updateDashChart(error) {
  if(!$("#dashTrafficChart"))return;
  const iface=$("#ifaceSelect").value;
  const rows=(trafficHistory[iface]||[]).filter(r=>r.at>=Date.now()-dashWindow*1000);
  const latest=rows.length && !error ? trafficLatest[iface] : null;
  const values=[latest?.down_kbps,latest?.up_kbps];
  $("#plotStatus").classList.toggle("paused-note",Boolean(rows.length && !error));
  $("#dashStream").textContent=!S.connected?"اتصال":trafficEnabled?"توقف":"شروع";
  $("#plotStatus").textContent=error || (!rows.length?(trafficEnabled?"در انتظار نمونهٔ ترافیک":"برای مشاهدهٔ ترافیک، پایش را شروع کنید"):trafficEnabled?"":"پایش متوقف است");
  $("#dashLegend").replaceChildren(...values.map((n,i)=>h("b",{text:(i?"● TX ":"● RX ")+rateLabel(n)})));
  const peak=Math.max(1,...rows.flatMap(r=>[r.down,r.up]));
  document.querySelectorAll(".dc-bw-bar-col").forEach((box,i)=>{
    const pct=values[i]==null?null:Math.min(100,Math.round(values[i]*100/peak));
    box.querySelector(".dc-bw-fill").style.height=(pct||0)+"%";
    box.querySelector(".dc-bw-pct").textContent=pct==null?"—":pct+"%";
    const [number,unit]=rateLabel(values[i]).split(" ");
    box.querySelector(".dc-bw-rate span").textContent=number;
    box.querySelector(".dc-bw-rate-unit").textContent=unit||"";
    box.title="نسبت به بیشترین نرخ در بازهٔ نمودار";
  });
  const table=h("table",{},h("thead",{},h("tr",{},["Port","RX","TX"].map(text=>h("th",{text})))));
  const body=h("tbody");
  for(const port of trafficIfaces){
    const sample=trafficLatest[port];
    body.append(h("tr",{},h("td",{},dashButton(port,()=>{$("#ifaceSelect").value=port;$("#ifaceSelect").onchange();})),
      h("td",{text:rateLabel(sample?.down_kbps)}),h("td",{text:rateLabel(sample?.up_kbps)})));
  }
  table.append(body);
  $("#dashIfaces").replaceChildren(table);
  const diagram=$("#netDiagram");
  if(diagram){
    const paused=!trafficEnabled||!rows.length||!values.some(n=>n>0)||!!error||matchMedia("(prefers-reduced-motion: reduce)").matches;
    diagram.classList.toggle("paused",paused);
    if(paused)diagram.pauseAnimations();else diagram.unpauseAnimations();
  }
  dashPlot=plotRates($("#dashTrafficChart"),rows);
}
function plotRates(canvas, rows) {
  const colors=getComputedStyle(document.documentElement);
  const token=name=>colors.getPropertyValue("--"+name).trim();
  const series=["down","up"].map((key,i)=>{
    const color=token(i?"accent-tx":"accent-rx");
    return {label:i?"TX":"RX",data:rows.map(r=>r[key]/1000),borderColor:color,
      borderWidth:1.6,backgroundColor:color+"14",fill:true,tension:.25,pointRadius:rows.length===1?3:0};
  });
  const data={labels:rows.map(r=>r.time),datasets:series};
  const axis={grid:{color:token("border")},ticks:{color:token("text-muted"),maxTicksLimit:7,
    maxRotation:0,font:{family:"JetBrains Mono",size:10}}};
  Chart.getChart(canvas)?.destroy();
  return new Chart(canvas,{type:"line",data,options:{
    animation:false,responsive:true,maintainAspectRatio:false,interaction:{mode:"index",intersect:false},
    plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>c.dataset.label+" "+c.parsed.y+" Mbps"}}},
    scales:{x:axis,y:{...axis,beginAtZero:true,ticks:{...axis.ticks,callback:n=>n+" Mbps"}}}
  }});
}
function attachGridEditor(grid) {
  const edit=$("#dashEditBtn");
  const savedHidden=store.get("olt.grid.hidden",[]);
  const hidden=new Set(Array.isArray(savedHidden)?savedHidden:[]);
  function visibility(card) {
    const off=hidden.has(card.dataset.widget);
    card.hidden=!dashEditing && off;
    card.classList.toggle("widget-muted",dashEditing && off);
    const button=card.querySelector(".visibility");
    button.textContent=off?"＋":"×";
    button.title=off?"افزودن کارت":"پنهان کردن کارت";
  }
  const toggle=()=>{
    grid.classList.toggle("dashboard--editing",dashEditing);
    edit.textContent=dashEditing?"ذخیره":"ویرایش";
    $("#gridReset").hidden=$("#gridCancel").hidden=!dashEditing||$("#viewDashboard").hidden;
    for(const card of grid.children){
      card.draggable=dashEditing;
      visibility(card);
    }
  };
  $("#gridCancel").onclick=()=>{dashEditing=false;renderModernDashboard();};
  $("#gridReset").onclick=()=>{
    store.set("olt.grid.hidden",[]);
    store.set("olt.grid.order",[]);
    store.set("olt.grid.widths",{});
    dashEditing=false;
    renderModernDashboard();
  };
  edit.onclick=()=>{
    if(dashEditing){
      store.set("olt.grid.hidden",[...hidden]);
      store.set("olt.grid.order",[...grid.children].map(c=>c.dataset.widget));
      store.set("olt.grid.widths",Object.fromEntries([...grid.children].map(c=>
        [c.dataset.widget,Number(c.style.getPropertyValue("--span"))])));
    }
    dashEditing=!dashEditing;
    toggle();
  };
  let dragged;
  for(const card of grid.children){
    const resize=step=>{
      const size=parseInt(getComputedStyle(card).getPropertyValue("--span"))||8;
      card.style.setProperty("--span",Math.min(24,Math.max(4,size+step)));
    };
    const tools=h("div",{class:"widget-tools",dir:"ltr"},
      dashButton("←",()=>card.previousElementSibling?.before(card)),
      dashButton("→",()=>card.nextElementSibling?.after(card)),
      dashButton("−",()=>resize(-4)),dashButton("+",()=>resize(4)));
    ["انتقال به قبل","انتقال به بعد","کم کردن عرض","افزایش عرض"].forEach((name,i)=>tools.children[i].title=name);
    const display=dashButton("",()=>{
      const key=card.dataset.widget;
      if(hidden.has(key))hidden.delete(key);else hidden.add(key);
      visibility(card);
    });
    display.classList.add("visibility");
    tools.append(display);
    card.append(tools);
    card.ondragstart=e=>{dragged=card;e.dataTransfer.setData("text/plain",card.dataset.widget);};
    card.ondragover=e=>{if(dashEditing)e.preventDefault();};
    card.ondrop=e=>{e.preventDefault();if(dashEditing&&dragged&&dragged!==card)card.before(dragged);};
  }
  toggle();
}
