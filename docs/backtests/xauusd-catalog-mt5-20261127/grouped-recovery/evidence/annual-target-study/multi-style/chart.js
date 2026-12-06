(() => {
  "use strict";
  const root = document.getElementById("owner-replay");
  if (!root) return;
  const data = JSON.parse(document.getElementById("owner-chart-data").textContent);
  const get = name => root.querySelector("[data-" + name + "]");
  const picker = get("cases"), range = get("range"), play = get("play"), canvas = get("plot");
  const time = new Intl.DateTimeFormat("ms-MY", {timeZone:"UTC", day:"2-digit", month:"short", hour:"2-digit", minute:"2-digit", second:"2-digit", hourCycle:"h23"});
  let c, moments, step, timer;
  const label = t => time.format(new Date(t * 1000)) + " UTC";
  function stop() { clearInterval(timer); timer = undefined; play.textContent = "Main"; }
  function draw() {
    const width = Math.max(250, canvas.clientWidth), height = 250, ratio = devicePixelRatio || 1;
    canvas.width = Math.round(width*ratio); canvas.height = Math.round(height*ratio);
    const ctx = canvas.getContext("2d");
    ctx.scale(ratio, ratio);
    const now = moments[step], bars = c.bars.filter(b => b[0]+900 <= now), fills = c.fills.filter(f => f[0] <= now);
    // Only completed bars and observed executions enter the vertical scale.
    const prices = bars.flatMap(b => [b[2], b[3]]).concat(fills.map(f => f[1]));
    ctx.fillStyle = "#172c25"; ctx.fillRect(0,0,width,height);
    const start = c.bars[0][0], end = c.bars.at(-1)[0]+900;
    let low = Math.min(...prices), high = Math.max(...prices);
    if (!prices.length) { low=0; high=1; }
    const pad = Math.max((high-low)*0.09,0.2); low -= pad; high += pad;
    const plotW = width-65, x = t => 9+(t-start)/(end-start)*plotW;
    const y = p => 12+(high-p)/(high-low)*(height-40);
    ctx.font="11px system-ui";
    for(let i=0;i<5;i++) {
      const p=low+(high-low)*i/4, at=y(p);
      ctx.strokeStyle="#3d584d";ctx.beginPath();ctx.moveTo(7,at);ctx.lineTo(width-48,at);ctx.stroke();
      ctx.fillStyle="#d7e5dc";ctx.fillText(p.toFixed(1),width-47,at+3);
    }
    const bw = Math.max(1,Math.min(12,plotW*900/(end-start)*0.64));
    for(const [t,o,h,l,close] of bars) {
      const pos=x(t+450);ctx.strokeStyle=ctx.fillStyle=close>=o?"#86dfab":"#ffac95";
      ctx.beginPath();ctx.moveTo(pos,y(h));ctx.lineTo(pos,y(l));ctx.stroke();
      ctx.fillRect(pos-bw/2,Math.min(y(o),y(close)),bw,Math.max(1,Math.abs(y(o)-y(close))));
    }
    for(const [t,price,kind] of fills) {
      ctx.fillStyle=kind==="exit"?"#ffe085":"#c6deff";
      const sym=kind==="exit"?"×":kind.endsWith("_R")?"+":kind.endsWith("_S")?"s":"◆";
      ctx.font="bold 15px system-ui";ctx.fillText(sym,x(t)-5,y(price)+5);
    }
    ctx.font="11px system-ui";ctx.fillStyle="#d7e5dc";ctx.fillText(label(start),8,height-6);
    get("clock").textContent=label(now);
    const last=fills.at(-1);
    get("status").textContent=last ? (last[2]==="exit"?"Fill tutup":last[2])+" · "+last[1].toFixed(3)+" · "+fills.length+"/"+c.fills.length+" fill" : "Sebelum fill pertama";
    const closed = now>=c.fills.at(-1)[0];
    get("cash").textContent=closed ? c.net+" US$" : "Bakul belum selesai";
    const lastBar=bars.at(-1);
    const mark=last && (!lastBar || last[0]>=lastBar[0]+900) ? last[1] : lastBar?.[4];
    let movement="Belum ada entry";
    if(last && closed) movement="Bakul sudah ditutup";
    else if(last && mark!==undefined) {
      const distance=(mark-c.fills[0][1])*(c.side==="buy"?1:-1);
      movement=(distance>0?"Memihak":distance<0?"Melawan":"Pada harga entry")+
        " · "+Math.abs(distance).toFixed(3)+" US$/auns dari fill master pertama";
    }
    get("movement").textContent=movement;
    range.value=step;
  }
  function select() {
    stop(); c=data[Number(picker.value)];
    moments=[...new Set([...c.bars.map(b=>b[0]+900),...c.fills.map(f=>f[0])])].sort((a,b)=>a-b);
    step=moments.findIndex(t=>t>=c.fills[0][0]);
    range.max=moments.length-1;
    get("owner").textContent=c.owner+" · "+c.side.toUpperCase()+" · "+c.state;
    get("source").href=c.source; get("reference").href=c.paired_source;
    get("paired").textContent=c.comparison;
    const tbody=get("fills");tbody.replaceChildren();
    for(const [t,p,k,id,lot] of c.fills) {
      const tr=document.createElement("tr");
      for(const val of [label(t),k,lot,p.toFixed(3),id]) {
        const td=document.createElement("td");td.textContent=val;tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
    draw();
  }
  data.forEach((item,i)=>{const opt=document.createElement("option");opt.value=i;opt.textContent=item.title;picker.appendChild(opt);});
  picker.addEventListener("change",select);
  range.addEventListener("input",()=>{stop();step=Number(range.value);draw();});
  get("next").addEventListener("click",()=>{stop();step=Math.min(step+1,moments.length-1);draw();});
  play.addEventListener("click",()=>{
    if(timer){stop();return;}
    if(step===moments.length-1)step=0;
    play.textContent="Jeda";draw();
    timer=setInterval(()=>{step++;draw();if(step>=moments.length-1)stop();},500);
  });
  select();
  new ResizeObserver(draw).observe(canvas);
})();
