(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const engine = window.SeongbukModel;
  const green='#00654a', ink='#172c35', muted='#576c72', gray='#737d87';
  const font='"Malgun Gothic","Apple SD Gothic Neo",Arial,sans-serif';
  const number=(n,d=2)=>n.toLocaleString('ko-KR',{minimumFractionDigits:d,maximumFractionDigits:d});
  let mode='ratio', current=null, previous=null, time=10, playing=false, request=0, lastWall=0;
  const controls=['ratio','riders','grade','feedback','estimate','friction'];
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function readForm(){
    return {ratio: $('ratio').valueAsNumber, riders:$('riders').valueAsNumber,
      grade:$('grade').valueAsNumber, mu:Number($('friction').value),
      feedback:$('feedback').value==='on', underestimate:$('estimate').value==='low'};
  }
  function refreshControls(){
    const input=readForm(),mass=5775+75*input.riders;
    $('massReadout').textContent=Number.isFinite(mass)?'운전자 포함 시험 질량 '+number(mass,0)+' kg':'승객 수를 입력하세요.';
    const next=mode==='ratio'?(input.ratio===19.2?'12:1':'19.2:1'):(input.feedback?'보정 끄고':'보정 켜고');
    $('quickCompare').textContent=next+(mode==='ratio'?'로':'')+' 비교 실행 →';
  }
  function preset(which){
    mode=which;
    for(const b of document.querySelectorAll('[data-demo]')) b.setAttribute('aria-pressed',String(b.dataset.demo===mode));
    $('riders').value=12; $('friction').value='0.70'; $('feedback').value='off';
    $('ratio').value=mode==='ratio'?12:19.2; $('grade').value=mode==='ratio'?11.8:12.8;
    $('estimate').value=mode==='ratio'?'actual':'low';
    refreshControls(); run(false,true);
  }
  function run(animate=true,reset=false){
    if(!$('conditions').reportValidity()) return;
    cancelAnimationFrame(request);
    previous=reset?null:current;
    current=engine.simulate(readForm());
    playing=animate && !reduced; time=playing?0:engine.duration;
    lastWall=performance.now();
    $('previousKey').hidden=!previous;
    refreshControls(); history(); draw();
    if (playing) request=requestAnimationFrame(frame);
    if(animate && window.matchMedia('(max-width:620px)').matches)
      document.querySelector('.observation').scrollIntoView({behavior:'auto',block:'start'});
  }
  function frame(now){
    time=Math.min(engine.duration,time+(now-lastWall)/1000*Number($('pace').value)); lastWall=now;
    if(time>=engine.duration){playing=false;history();}
    draw();
    if(playing) request=requestAnimationFrame(frame);
  }
  function sample(at){
    const index=Math.min(current.samples.length-1,Math.round(at/engine.dt));
    return current.samples[index];
  }
  function canvasTarget(id){
    const el=$(id),size=el.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);
    const w=Math.max(1,size.width),h=Math.max(1,size.height);
    if(el.width!==Math.round(w*dpr)||el.height!==Math.round(h*dpr)){el.width=Math.round(w*dpr);el.height=Math.round(h*dpr);}
    const c=el.getContext('2d'); c.setTransform(dpr,0,0,dpr,0,0); c.clearRect(0,0,w,h);
    return {c,w,h};
  }
  function line(c,x1,y1,x2,y2,color,width=1,dashes=[]){
    c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dashes);c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();c.setLineDash([]);
  }
  function text(c,str,x,y,size,color=ink,align='left',weight=500){
    c.font=weight+' '+size+'px '+font;c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(str,x,y);
  }
  function rounded(c,x,y,w,h,r,fill,stroke){
    c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
    if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}
  }
  function bus(c,x,y,angle,size){
    c.save();c.translate(x,y);c.rotate(-angle);c.scale(size,size);
    c.fillStyle='#103b37';c.fillRect(-24,-9,47,6);
    rounded(c,-28,-26,55,21,[4,6,3,3],'#087e59','#105b4c');
    c.fillStyle='#20484e';c.fillRect(-26,-25,48,10);
    for(const wx of [-24,-14,-4,6]) rounded(c,wx,-24,8,7,1,'#b6e7e5');
    rounded(c,16,-24,8,9,[1,3,1,1],'#d1ece7');
    c.fillStyle='#b0e588';c.fillRect(-27,-13,53,3);
    c.fillStyle='#f8d594';c.fillRect(24,-10,3,3);
    for(const wx of [-16,17]){
      c.fillStyle='#20383c';c.beginPath();c.arc(wx,-4,4.8,0,2*Math.PI);c.fill();
      c.fillStyle='#becdd0';c.beginPath();c.arc(wx,-4,2,0,2*Math.PI);c.fill();
    }
    c.restore();
  }
  function road(point){
    const {c,w,h}=canvasTarget('road');const grade=current.config.grade/100;
    c.fillStyle='#e8f3ef';c.fillRect(0,0,w,h);
    const xmin=current.range.minX>=-.01?-3.6:Math.floor(current.range.minX/5)*5-3.6;
    const xmax=Math.max(36,Math.ceil(current.range.maxX/5)*5+1);
    const margin=9,scale=(w-2*margin)/(xmax-xmin);
    const xAt=m=>margin+(m-xmin)*scale;
    // Compress vertical relief only when needed to fit the drawing panel.
    const y0=h*.75;
    const visualGrade=grade*Math.min(1,(y0-65)/((xAt(xmax)-xAt(0))*.25));
    const yAt=m=>y0-(xAt(m)-xAt(0))*visualGrade;
    c.fillStyle='#d0e5d6';c.beginPath();c.moveTo(0,yAt(xmin));c.lineTo(w,yAt(xmax));c.lineTo(w,h);c.lineTo(0,h);c.closePath();c.fill();
    line(c,0,yAt(xmin),w,yAt(xmax),'#365c52',3);
    for(let m=Math.ceil(xmin/10)*10;m<=xmax;m+=10){
      const x=xAt(m),y=yAt(m);
      line(c,x,y+3,x,y+9,'#729789');text(c,m===0?'0 m':m+' m',x,y+17,10,'#365e52','center');
    }
    // The bus glyph is a position marker (not a full-scale vehicle).
    const markerX=xAt(point.x), markerY=yAt(point.x);
    bus(c,markerX,markerY-.5,Math.atan(visualGrade),w<440?.82:1.12);
    text(c,'정류장 출발 구간',11,17,12,'#235c48','left',700);
    text(c,'경사 '+number(current.config.grade,1)+'%',11,35,11,'#40685b');
    $('clock').textContent=number(time)+' s';$('distance').textContent=number(point.x)+' m';
  }
  function plot(point){
    const {c,w,h}=canvasTarget('plot'),L=31,R=16,T=13,B=33;
    const X=t=>L+t/10*(w-L-R);
    const lowest=Math.min(current.range.minKph,previous?.range.minKph??0);
    const min=lowest>=-1.3?-1.5:Math.floor(lowest/5)*5-1;
    const highest=Math.max(current.range.maxKph,previous?.range.maxKph??0);
    const max=Math.max(22,Math.ceil(highest/5)*5+1),Y=s=>T+(max-s)/(max-min)*(h-T-B);
    for(let s=Math.ceil(min/5)*5;s<=max;s+=5){
      line(c,L,Y(s),w-R,Y(s),s===10?'#83af92':'#e7edea',1,s===10?[3,4]:[]);
      text(c,String(s),L-8,Y(s),10,muted,'right');
    }
    [0,2,4,6,8,10].forEach(t=>{
      line(c,X(t),T,X(t),h-B,t===6?'#aab9b0':'#f0f2ef',1,t===6?[3,4]:[]);
      text(c,String(t),X(t),h-B+10,10,muted,'center');
    });
    text(c,'출발 요청 후 시간 (s)',(w+L-R)/2,h-6,10,muted,'center');
    function curve(run,until,color,dashed){
      const end=Math.min(run.samples.length-1,Math.round(until/engine.dt));
      c.save();c.beginPath();c.rect(L,T,w-L-R,h-B-T);c.clip();
      c.beginPath();c.strokeStyle=color;c.lineWidth=dashed?2:3;c.lineCap='round';c.lineJoin='round';c.setLineDash(dashed?[5,4]:[]);
      c.moveTo(X(0),Y(0));
      for(let i=3;i<end;i+=3){const p=run.samples[i];c.lineTo(X(p.t),Y(p.kph));}
      const p=run.samples[end];c.lineTo(X(p.t),Y(p.kph));c.stroke();c.restore();
    }
    if(previous) curve(previous,10,gray,true);
    curve(current,time,green,false);
    if (point.kph>=min && point.kph<=max){c.fillStyle=green;c.beginPath();c.arc(X(point.t),Y(point.kph),3.6,0,2*Math.PI);c.fill();}
    if(current.reach!==null && time>=current.reach){
      const x=X(current.reach),y=Y(10);
      c.fillStyle='#fff';c.beginPath();c.arc(x,y,3.4,0,2*Math.PI);c.fill();c.lineWidth=2;c.strokeStyle=green;c.stroke();
      text(c,number(current.reach)+' s',x+(x>w-78?-4:5),y-13,11,green,x>w-78?'right':'left',700);
    }
  }
  function metric(el,n,unit,fallback){
    const key=n===null?fallback:number(n);
    if(el.dataset.val===key) return;
    el.dataset.val=key;el.textContent=key;
    if(n!==null){const small=document.createElement('small');small.textContent=' '+unit;el.append(small);}
  }
  function draw(){
    if(!current)return;
    const point=sample(time);road(point);plot(point);
    const reached=current.reach!==null && time>=current.reach;
    metric($('reach'),reached?current.reach:null,'s',playing?'진행 중':'미도달');
    metric($('rollback'),reached||!playing?current.rollback:null,'cm','측정 중');
    metric($('atSix'),time>=6?current.distance6:null,'m','측정 중');
  }
  function history(){
    const rows=$('historyRows');rows.replaceChildren();
    for(const [name,run] of [['이번 시험',current],['직전 시험',previous]]){
      if(!run)continue;
      const p=run.config, live=name==='이번 시험'&&playing;
      const pass=run.reach!==null&&run.reach<=6&&run.rollback<=10;
      const values=[name,p.ratio+':1',p.riders+'명 / '+number(p.grade,1)+'%',(p.underestimate?'고정 추정':'정합')+' / '+(p.feedback?'켬':'끔'),
        number(p.mu),live?'측정 중':run.reach===null?'10초 내 미도달':number(run.reach)+' s',
        live?'측정 중':number(run.rollback)+' cm',live?'진행 중':pass?'충족':'미충족'];
      const row=document.createElement('tr');
      values.forEach((v,i)=>{const cell=document.createElement('td');cell.textContent=v;if(i===7&&!live)cell.className=pass?'passed':'missed';row.append(cell);});
      rows.append(row);
    }
    let message=playing?'현재 입력으로 주행 응답을 계산했습니다. 모델 시간에 따라 곡선을 표시합니다.':
      !previous?'기준 시험을 계산했습니다. '+(mode==='ratio'?'19.2:1로 바꿔 직전 시험과 비교하세요.':'차속 보정을 켜 직전 시험과 비교하세요.'):
      '같은 시각에서 실선과 점선을 비교할 수 있습니다.';
    if(!playing && previous && current.reach!==null && previous.reach!==null){
      const delta=current.reach-previous.reach;
      message=Math.abs(delta)<.005?'두 시험의 10 km/h 도달시간은 0.01초 단위에서 같습니다.':
        '직전 시험보다 시속 10 km에 '+number(Math.abs(delta))+'초 '+(delta<0?'일찍':'늦게')+' 도달했습니다.';
    }
    $('status').textContent=message;
  }
  $('conditions').addEventListener('submit',e=>{e.preventDefault();run();});
  $('quickCompare').addEventListener('click',()=>{
    if(mode==='ratio') $('ratio').value=readForm().ratio===19.2?12:19.2;
    else $('feedback').value=readForm().feedback?'off':'on';
    run();
  });
  controls.forEach(id=>$(id).addEventListener('input',refreshControls));
  document.querySelectorAll('[data-demo]').forEach(b=>b.addEventListener('click',()=>preset(b.dataset.demo)));
  new ResizeObserver(()=>draw()).observe(document.querySelector('.observation'));
  preset(new URLSearchParams(location.search).get('demo')==='feedback'?'feedback':'ratio');
})();
