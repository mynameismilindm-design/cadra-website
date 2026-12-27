/* Two schematic routes, one shared race clock. All data in this demo is illustrative. */
(() => {
  'use strict';
  if (!window.customElements || customElements.get('cadra-race')) return;
  let serial = 0;
  const C = { blue: '#ff7288', lime: '#86acff' };
  const splits = [[0,0,0],[480,1.38,1.40],[960,2.83,2.89],[1100,3.29,3.33],[1250,3.79,3.72],[1460,4.32,4.35],[1560,4.62,4.67],[1665,5,4.94]];
  const checkpoint = 960, finish = 1665, replayTime = 16500;
  const plane = {lon:[.98,-.212,.63,.406,129,91],blr:[.98,-.212,.63,.406,40,226]};
  const paths = {
    lon:[[21,167],[64,180],[81,156],[52,133],[73,103],[123,110],[134,140],[154,145],[179,118],[168,91],[183,74],[215,64],[240,81],[262,61],[291,54],[318,66],[302,84],[268,96],[256,122],[219,129],[198,155],[175,169]],
    blr:[[20,171],[53,158],[75,165],[98,132],[88,109],[97,76],[128,67],[149,41],[181,42],[200,60],[193,83],[221,86],[248,64],[283,72],[305,94],[293,121],[261,136],[244,126],[224,143],[190,156],[177,174],[153,177]]
  };
  const num = n => +n.toFixed(2);
  const project = (point, matrix) => [num(point[0]*matrix[0]+point[1]*matrix[2]+matrix[4]),num(point[0]*matrix[1]+point[1]*matrix[3]+matrix[5])];
  const pstr = p => p.join(' ');
  const clock = seconds => `${Math.floor(seconds/60)}:${String(Math.floor(seconds%60)).padStart(2,'0')}`;
  const corners=[[0,0],[344,0],[344,214],[0,214]];
  const roundRoute = points => {
    let d=`M${pstr(points[0])}`;
    for(let i=1;i<points.length-1;i++){
      const [x,y]=points[i],a=points[i-1],b=points[i+1];
      const q=(pt)=>[num(x+(pt[0]-x)*.19),num(y+(pt[1]-y)*.19)];
      d+=`L${pstr(q(a))}Q${x} ${y} ${pstr(q(b))}`;
    }
    return `${d}L${pstr(points.at(-1))}`;
  };
  const sample = time => {
    const idx=splits.findIndex(s=>s[0]>=time);
    if(idx<=0)return [0,0];
    const lo=splits[idx-1],hi=splits[idx],t=(time-lo[0])/(hi[0]-lo[0]);
    return [1,2].map(i=>lo[i]+(hi[i]-lo[i])*t);
  };
  // Marching-square contours create two different continuous relief maps.
  function contours(mode){
    const w=344,h=214,step=7,cols=Math.ceil(w/step)+1,rows=Math.ceil(h/step)+1;
    const field=(x,y)=>mode==='lon'
      ? .7*Math.sin(x*.024+y*.044)+.55*Math.sin(x*.015-y*.047)+.54*Math.cos((x-y)*.026)+.42*Math.sin(y*.047+.8*Math.sin(x*.015))
      : .62*Math.sin(x*.028+y*.031)+.68*Math.cos(x*.012-y*.039)+.45*Math.sin((x+y)*.018)+.55*Math.cos(y*.041+.9*Math.sin(x*.023));
    const values=Array.from({length:rows},(_,j)=>Array.from({length:cols},(_,i)=>field(i*step,j*step)));
    const lines=[];
    for(let l=-15;l<=15;l++){
      const threshold=l*.125;let d='';
      for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++){
        const v=[values[j][i],values[j][i+1],values[j+1][i+1],values[j+1][i]];
        const c=[[i*step,j*step],[(i+1)*step,j*step],[(i+1)*step,(j+1)*step],[i*step,(j+1)*step]],p=[];
        for(let e=0;e<4;e++){
          const n=(e+1)%4;if((v[e]>=threshold)===(v[n]>=threshold))continue;
          const t=(threshold-v[e])/(v[n]-v[e]);p.push([num(c[e][0]+(c[n][0]-c[e][0])*t),num(c[e][1]+(c[n][1]-c[e][1])*t)]);
        }
        if(p.length>=2)d+=`M${pstr(p[0])}L${pstr(p[1])}`;
        if(p.length===4)d+=`M${pstr(p[2])}L${pstr(p[3])}`;
      }
      lines.push(`<path d="${d}" stroke-width="${l%4===0?1.12:.62}"/>`);
    }
    return lines.join('');
  }
  const land={lon:null,blr:null};
  function cityStreets(city){
    const dr=city==='lon'?1:-1;let lines='';
    for(let j=-3;j<13;j++){
      const y=j*22;
      lines+=`M-50 ${y}q75 ${dr*19} 135 ${dr*7}t142 ${dr*5}t160 ${dr*11}`;
    }
    for(let i=-2;i<17;i++){
      const x=i*25;
      lines+=`M${x} -25q${dr*21} 58 ${dr*14} 96t${dr*7} 92t${dr*15} 95`;
    }
    return lines;
  }
  function plate(key,uid){
    if(!land[key])land[key]=contours(key);
    const lon=key==='lon',m=plane[key],color=lon?C.blue:C.lime;
    const ps=corners.map(p=>project(p,m)),points=ps.map(pstr).join(', ');
    const lowered=ps.map(([x,y])=>[x,y+6]);
    const side=[ps[1],ps[2],ps[3],lowered[3],lowered[2],lowered[1]].map(pstr).join(', ');
    const d=roundRoute(paths[key].map(p=>project(p,m))),end=project(paths[key].at(-1),m),start=project(paths[key][0],m);
    const water=lon?'M-27 68C31 45 59 56 73 69S111 94 128 89S161 49 184 42S217 40 237 54S273 84 300 76S341 53 373 46':'M-20 194Q58 189 71 177T109 162Q143 160 158 141T213 106Q247 102 261 77T299 27Q325 25 371 1';
    return `<g class="cr-plate"><polygon points="${side}" fill="${lon?'#151518':'#24242a'}" stroke="${color}" stroke-opacity=".22" stroke-width=".8"/><polygon points="${points}" fill="url(#${uid}-${key}-land)" stroke="${color}" stroke-opacity=".64" stroke-width=".85"/><g transform="matrix(${m.join(' ')})"><g clip-path="url(#${uid}-tile)"><g fill="none" stroke="${color}" opacity="${lon?'.34':'.37'}">${land[key]}</g><path d="${cityStreets(key)}" fill="none" stroke="${color}" stroke-width=".65" opacity=".20"/><path d="${water}" fill="none" stroke="${lon?'#9cbec1':'#a6c99c'}" opacity=".18" stroke-width="${lon?9:5}"/><path d="${water}" fill="none" stroke="#24242a" opacity=".65" stroke-width="${lon?6.7:3.4}"/><rect x="7" y="7" width="330" height="200" fill="none" stroke="${color}" opacity=".22" stroke-width=".8" stroke-dasharray="3 7"/></g></g><path d="${d}" fill="none" stroke="#151518" stroke-width="5.4" stroke-opacity=".7" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${color}" stroke-opacity=".82" stroke-width="1.7" stroke-dasharray="3.2 4.2" stroke-linecap="round"/><path data-route="${key}" d="${d}" fill="none" stroke="${color}" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${start[0]}" cy="${start[1]}" r="2.5" fill="#151518" stroke="${color}" stroke-width="1.2"/><g transform="translate(${end[0]} ${end[1]})" stroke="${color}"><path d="M0 1v-10m.5 0h7l-2 2.5 2 2.5h-6.8" stroke-width="1.3" fill="#24242a"/></g></g>`;
  }
  const controls={play:'<path d="m6 3 9 6-9 6z" fill="currentColor"/>',pause:'<path d="M5 3h3v12H5zM11 3h3v12h-3z" fill="currentColor"/>',replay:'<path d="M3.5 8A6 6 0 1 1 5.1 13M3.5 3.8v4.5H8" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65"/>'};
  function marker(city,color){
    const diamond=city==='lon';
    return `<g data-mark="${city}" color="${color}"><circle r="10" fill="currentColor" opacity=".1"/><circle r="7" fill="none" stroke="currentColor" stroke-width=".8" opacity=".68"/>${diamond?'<path d="m0 -4.2 4.2 4.2L0 4.2 -4.2 0z"':'<circle r="3.7"'} fill="currentColor" stroke="#151518" stroke-width="1"/></g>`;
  }
  function graphic(uid){return `<svg class="cr-map" viewBox="0 0 640 335" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false"><defs><clipPath id="${uid}-tile"><rect width="344" height="214"/></clipPath><linearGradient id="${uid}-lon-land" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#24242a"/><stop offset="1" stop-color="#151518"/></linearGradient><linearGradient id="${uid}-blr-land" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#24242a"/><stop offset="1" stop-color="#24242a"/></linearGradient></defs><g stroke="#a0c5a7" opacity=".22" fill="none" stroke-width=".8" stroke-dasharray="1.5 5.5"><path d="M158 100l-83 127m485-127-72 118M276 173l-63 119"/></g>${plate('lon',uid)}${plate('blr',uid)}<g fill="none" stroke="#7da196" stroke-width=".8"><path d="M25 62h72l47 30"/><path d="M456 260l42 22h115"/></g><g class="cr-map-label"><text x="25" y="52" fill="${C.blue}">B / LONDON</text><text x="612" y="302" fill="${C.lime}" text-anchor="end">A / BENGALURU</text></g>${marker('lon',C.blue)}${marker('blr',C.lime)}<g stroke="#94ac9b" fill="none" stroke-width=".8" opacity=".65"><path d="M29 266v19m-4-14 4-6 4 6M25 286h8"/><path d="M558 21h51m-51-3v6m17-6v6m17-6v6m17-6v6"/></g><g class="cr-map-minor" fill="#a4b9a8"><text x="29" y="258" text-anchor="middle">N</text><text x="610" y="12" text-anchor="end">SCHEMATIC ROUTES</text></g></svg>`;}
  class CadraRace extends HTMLElement {
    connectedCallback(){
      if(this._ready)return;
      this._ready=true;const uid=`cadra-duo-${++serial}`;this.uid=uid;
      this.innerHTML=`<section class="cr-widget" aria-label="Illustrative five kilometre head-to-head race"><div class="cr-head"><span class="cr-id"><i aria-hidden="true"><b></b><b></b><b></b></i>Duo race monitor</span><span class="cr-tag">5 km <i></i> sample race</span></div><div class="cr-scene">${graphic(uid)}</div><div class="cr-board"><div class="cr-scores">${[['blr','Bengaluru','A'],['lon','London','B']].map(([key,name,id])=>`<div class="cr-score cr-${key}"><span class="cr-city"><i aria-hidden="true">${id}</i>${name}</span><div class="cr-readout"><strong data-km="${key}">—</strong><span>km</span></div><span class="cr-pace">Avg. <b data-pace="${key}">—</b> /km</span></div>`).join('')}</div><div class="cr-timeline"><div class="cr-controls"><button class="cr-play" type="button" aria-label="Play the sample race from the 16 minute checkpoint"><svg data-icon viewBox="0 0 18 18" aria-hidden="true">${controls.play}</svg><span data-action>Play finish</span></button><span class="cr-gap" data-gap>London leads by 60 m</span></div><div class="cr-scrub"><label for="${uid}-time">Race clock</label><input type="range" id="${uid}-time" min="${checkpoint}" max="${finish}" value="${checkpoint}" step="1" aria-label="Scrub the sample race clock"><output data-clock aria-live="off" for="${uid}-time">16:00</output></div></div></div><span class="cr-sr" data-speak role="status" aria-live="polite"></span></section>`;
      const q=(sel)=>this.querySelector(sel);
      this.el={widget:q('.cr-widget'),button:q('.cr-play'),action:q('[data-action]'),icon:q('[data-icon]'),gap:q('[data-gap]'),range:q('input'),clock:q('[data-clock]'),speak:q('[data-speak]')};
      this.routes=['blr','lon'].map(key=>{const path=q(`[data-route="${key}"]`);const length=path.getTotalLength();return {path,length,marker:q(`[data-mark="${key}"]`),km:q(`[data-km="${key}"]`),pace:q(`[data-pace="${key}"]`)};});
      this.t=checkpoint;this.playing=false;this.raf=0;
      this.el.button.addEventListener('click',()=>this.toggle());
      this.el.range.addEventListener('input',()=>{this.stop();this.t=Number(this.el.range.value);this.paint();});
      this.el.range.addEventListener('change',()=>this.announce());
      this._motion=window.matchMedia('(prefers-reduced-motion: reduce)');
      this._reduce=()=>{if(this._motion.matches&&this.playing){this.stop();this.paint();}};
      this._motion.addEventListener('change',this._reduce);
      this._visibility=()=>{if(document.hidden&&this.playing){this.stop();this.paint();}};
      document.addEventListener('visibilitychange',this._visibility);
      this.paint();
    }
    disconnectedCallback(){this.stop();this._motion?.removeEventListener('change',this._reduce);document.removeEventListener('visibilitychange',this._visibility);this._ready=false;}
    stop(){cancelAnimationFrame(this.raf);this.playing=false;}
    toggle(){
      if(this.playing){this.stop();this.paint();this.announce();return;}
      if(this.t>=finish){this.t=checkpoint;this.paint();if(this._motion.matches){this.announce();return;}}
      if(this._motion.matches){this.t=finish;this.paint();this.announce();return;}
      this.playing=true;this.paint();const initial=this.t,start=performance.now();let previous=0;
      const tick=now=>{if(!this.playing)return;this.t=Math.min(finish,initial+(now-start)*(finish-checkpoint)/replayTime);if(now-previous>40||this.t>=finish){this.paint();previous=now;}if(this.t>=finish){this.stop();this.paint();this.announce();}else{this.raf=requestAnimationFrame(tick);}};
      this.raf=requestAnimationFrame(tick);
    }
    announce(){this.el.speak.textContent=`${clock(this.t)}. ${this.el.gap.textContent}.`;}
    paint(){
      const values=sample(this.t);const finished=this.t>=finish;
      this.routes.forEach((r,i)=>{const dist=values[i],progress=r.length*dist/5,point=r.path.getPointAtLength(progress);r.path.setAttribute('stroke-dasharray',`${progress.toFixed(2)} ${(r.length+2).toFixed(2)}`);r.marker.setAttribute('transform',`translate(${point.x.toFixed(2)},${point.y.toFixed(2)})`);r.km.textContent=dist.toFixed(2);r.pace.textContent=clock(Math.round(this.t/dist));});
      const metres=Math.round(Math.abs(values[0]-values[1])*1000),leader=values[0]>=values[1]?'Bengaluru':'London';
      this.el.gap.textContent=finished?'Winner: Bengaluru':metres<2?'Level on distance':`${leader} leads by ${metres} m`;
      this.el.clock.value=clock(this.t);this.el.clock.textContent=clock(this.t);this.el.range.value=Math.round(this.t);this.el.range.style.setProperty('--cr-progress',`${(this.t-checkpoint)/(finish-checkpoint)*100}%`);this.el.range.setAttribute('aria-valuetext',`${Math.floor(this.t/60)} minutes, ${Math.floor(this.t%60)} seconds. ${this.el.gap.textContent}.`);
      const state=finished?'replay':this.playing?'pause':'play';const previous=this.el.widget.dataset.state;
      this.el.widget.dataset.state=state;
      if(previous!==state)this.el.icon.innerHTML=controls[state];
      const label=finished?(this._motion?.matches?'Reset demo':'Replay finish'):this.playing?'Pause':this._motion?.matches?'Show finish':this.t>checkpoint?'Resume':'Play finish';this.el.action.textContent=label;this.el.button.setAttribute('aria-label',`${label} · illustrative 5 km race`);
    }
  }
  customElements.define('cadra-race',CadraRace);
})();

(() => {
  if (!window.customElements || customElements.get('cadra-analysis')) return;

  // Each sample is the average pace, in seconds/km, for an equal 100 m segment.
  // The graph, splits and totals below all use this same fictional 5 km run.
  const segments = [
    [343, 335, 339, 331, 326, 332, 324, 330, 327, 323],
    [325, 320, 328, 323, 317, 321, 313, 317, 311, 315],
    [318, 325, 319, 312, 308, 314, 306, 309, 302, 307],
    [304, 310, 316, 321, 315, 319, 311, 316, 312, 309],
    [312, 306, 310, 303, 297, 302, 295, 300, 291, 287],
  ];
  const sum = values => values.reduce((total, value) => total + value, 0);
  const splits = segments.map(row => sum(row) / row.length);
  const totalSeconds = sum(splits);
  const averagePace = totalSeconds / splits.length;
  const formatTime = seconds => {
    const rounded = Math.round(seconds);
    return `${Math.floor(rounded / 60)}:${String(rounded % 60).padStart(2, '0')}`;
  };

  const plot = { left: 39, right: 516, top: 12, bottom: 140, fastest: 280, slowest: 350 };
  const x = km => plot.left + km / splits.length * (plot.right - plot.left);
  const y = seconds => plot.top + (seconds - plot.fastest) / (plot.slowest - plot.fastest) * (plot.bottom - plot.top);
  const points = segments.flat().map((seconds, index) => [x((index + 0.5) / 10), y(seconds)]);
  const pathData = points.map(([px, py], index) => `${index ? 'L' : 'M'}${px.toFixed(2)},${py.toFixed(2)}`).join(' ');
  const areaData = `${pathData} L${points.at(-1)[0]},${plot.bottom} L${points[0][0]},${plot.bottom} Z`;
  let count = 0;

  class CadraAnalysis extends HTMLElement {
    connectedCallback() {
      this.events?.abort();
      this.events = new AbortController();
      const { signal } = this.events;
      this.selected = this.selected ?? 2;
      const id = `cadra-pace-${++count}`;
      this.innerHTML = `
        <figure class="ca-panel" aria-label="Interactive sample 5 kilometre run analysis">
          <figcaption class="ca-caption"><span class="ca-series"><span aria-hidden="true"></span>Pace analysis</span><span>Sample run · 5 km</span></figcaption>
          <div class="ca-readout">
            <div><div class="ca-label" data-ca-label></div><p class="ca-pace"><span data-ca-pace></span><span class="ca-unit">/km</span></p><p class="ca-elapsed" data-ca-elapsed></p></div>
            <dl class="ca-totals"><div><dt>Total time</dt><dd>${formatTime(totalSeconds)}</dd></div><div><dt>Avg pace</dt><dd>${formatTime(averagePace)}<small>/km</small></dd></div></dl>
          </div>
          <svg class="ca-chart" viewBox="0 0 520 149" aria-labelledby="${id}-title ${id}-desc" role="img">
            <title id="${id}-title">Pace by distance</title>
            <desc id="${id}-desc">Example pace for each 100 metres. Higher points are faster. The shaded vertical band marks the selected kilometre. Select a split below for its average pace.</desc>
            <defs><linearGradient id="${id}-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#5cb6a6" stop-opacity=".33"/><stop offset="100%" stop-color="#5cb6a6" stop-opacity=".04"/></linearGradient></defs>
            <rect data-ca-band y="${plot.top}" height="${plot.bottom - plot.top}" width="${x(1) - x(0)}" class="ca-band"/>
            ${[285, 305, 325, 345].map(pace => `<line class="ca-grid" x1="${plot.left}" x2="${plot.right}" y1="${y(pace)}" y2="${y(pace)}"/><text class="ca-axis-label" text-anchor="end" x="31" y="${y(pace) + 3}">${formatTime(pace)}</text>`).join('')}
            ${splits.map((_, index) => `<line class="ca-grid ca-grid-vertical" x1="${x(index + 1)}" x2="${x(index + 1)}" y1="${plot.top}" y2="${plot.bottom}"/>`).join('')}
            <path d="${areaData}" fill="url(#${id}-fill)"/>
            <path class="ca-line" d="${pathData}"/>
            <line class="ca-split-line" data-ca-avg/><circle class="ca-point" data-ca-point r="4"/>
          </svg>
          <div class="ca-splits" role="group" aria-label="Select a kilometre to inspect">
            ${splits.map((pace, index) => `<button type="button" data-ca-index="${index}" aria-label="Kilometre ${index + 1}, split pace ${formatTime(pace)} per kilometre"><span>KM ${String(index + 1).padStart(2, '0')}</span><strong>${formatTime(pace)}</strong></button>`).join('')}
          </div>
          <p class="ca-sr" data-ca-status role="status"></p>
        </figure>`;
      this.chart = this.querySelector('.ca-chart');
      this.buttons = [...this.querySelectorAll('[data-ca-index]')];
      this.buttons.forEach((button, index) => {
        button.addEventListener('click', () => this.selectSplit(index, true), { signal });
        button.addEventListener('keydown', event => {
          const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: splits.length - 1 }[event.key];
          if (next === undefined) return;
          event.preventDefault();
          const target = Math.max(0, Math.min(splits.length - 1, next));
          this.selectSplit(target, true);
          this.buttons[target].focus();
        }, { signal });
      });
      const pointToSplit = event => {
        const transform = this.chart.getScreenCTM();
        if (!transform) return;
        const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(transform.inverse());
        if (point.x < plot.left || point.x > plot.right) return;
        const index = Math.floor((point.x - plot.left) / (plot.right - plot.left) * splits.length);
        this.selectSplit(Math.min(splits.length - 1, index));
      };
      this.chart.addEventListener('pointermove', event => {
        if (event.pointerType === 'mouse') pointToSplit(event);
      }, { signal });
      this.chart.addEventListener('click', pointToSplit, { signal });
      this.selectSplit(this.selected);
    }

    disconnectedCallback() { this.events?.abort(); }

    selectSplit(index, announce = false) {
      this.selected = index;
      const pace = formatTime(splits[index]);
      const elapsed = formatTime(sum(splits.slice(0, index + 1)));
      this.querySelector('[data-ca-label]').textContent = `Kilometre ${index + 1} pace`;
      this.querySelector('[data-ca-pace]').textContent = pace;
      this.querySelector('[data-ca-elapsed]').textContent = `${elapsed} elapsed`;
      this.querySelector('[data-ca-band]').setAttribute('x', x(index));
      const mean = this.querySelector('[data-ca-avg]');
      mean.setAttribute('x1', x(index));
      mean.setAttribute('x2', x(index + 1));
      mean.setAttribute('y1', y(splits[index]));
      mean.setAttribute('y2', y(splits[index]));
      const point = this.querySelector('[data-ca-point]');
      point.setAttribute('cx', x(index + .5));
      point.setAttribute('cy', y(splits[index]));
      this.buttons.forEach((button, which) => button.setAttribute('aria-pressed', String(which === index)));
      if (announce) this.querySelector('[data-ca-status]').textContent = `Kilometre ${index + 1} averaged ${pace} per kilometre, with ${elapsed} elapsed.`;
    }
  }
  customElements.define('cadra-analysis', CadraAnalysis);
})();

(() => {
  if (customElements.get("cadra-modes")) return;

  const tabIcons = {
    community: '<path d="M2 17c0-3.3 2.2-5.1 5.5-5.1s5.5 1.8 5.5 5.1M13 12c3.8-.7 6 1.3 6 4.7"/><circle cx="7.5" cy="6.8" r="2.8"/><path d="M13.2 4.4a2.6 2.6 0 1 1 0 4.7"/>',
    ghost: '<path d="M4 16V9a6 6 0 1 1 12 0v7l-2.2-1.7-2 1.7-2-1.7-2 1.7-2-1.7L4 16Z"/><path d="M8 8.2v1M12 8.2v1"/>',
    sessions: '<path d="M2 16.2h16M3 13V9h2.4v4M7 13V6h2.4v7M11 13V3h2.4v10M15 13V8h2.4v5"/>'
  };

  const modes = [
    {
      id: 'community', name: 'Community Run', title: 'Your city at the starting line.',
      body: 'Join a scheduled community run in a supported city. Pick your distance, start with the field, and see where you finished among runners in your city and distance division.',
      control: 'Try a distance', options: ['5K','10K','15K','21K']
    },
    {
      id: 'ghost', name: 'Race a Ghost', title: 'Catch the run that got away.',
      body: 'Pick a saved run of your own or an eligible public activity. Race the same distance against its recorded effort, then compare the splits to see where you gained time.',
      control: 'Compare a checkpoint', options: ['1 km','3 km','5 km']
    },
    {
      id: 'sessions', name: 'Structured runs', title: 'Give the run a plan.',
      body: 'Set up an easy run, a tempo effort, intervals, or a gradual build. Cadra breaks the session into stages, with cues to help you change effort on time.',
      control: 'Explore a session', options: ['Easy','Intervals','Progression']
    }
  ];

  const ghostSplits = [
    {km:1, current:299, ghost:296},
    {km:3, current:882, ghost:892},
    {km:5, current:1453, ghost:1472}
  ];
  const intervalStages = [
    {duration:10, effort:32, label:'Warm-up'},
    ...Array.from({length:6}, () => [
      {duration:1, effort:91, label:'Work'}, {duration:2, effort:37, label:'Recover'}
    ]).flat(),
    {duration:5, effort:25, label:'Cool-down'}
  ];
  const sessions = [
    {name:'Easy', description:'One continuous, conversational effort.', stages:[{duration:30, effort:45, label:'Easy'}]},
    {name:'Intervals', description:'10 min warm-up • 6 × (1 min work + 2 min recovery) • 5 min cool-down.', stages:intervalStages},
    {name:'Progression', description:'10 min easy • 10 min steady • 10 min stronger.', stages:[
      {duration:10, effort:32, label:'Easy'},{duration:10, effort:55, label:'Steady'},{duration:10, effort:85, label:'Stronger'}
    ]}
  ];
  const barcode = '21113112231113211312113223111232121131121331';
  const bibBars = Array.from(barcode, (width, i) => '<i style="flex:' + width + ';background:' + (i%2?'transparent':'currentColor') + '"></i>').join('');
  const time = seconds => Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2,'0');

  function bib(index) {
    const distance = ['05','10','15','21'][index];
    return `<div class="cm-stage cm-community">
      <div class="cm-rings" aria-hidden="true"></div>
      <div class="cm-bib">
        <div class="cm-bib-main">
          <div class="cm-bib-caption"><span class="cm-square" aria-hidden="true"></span> Community Run</div>
          <div class="cm-distance" aria-label="${Number(distance)} kilometres">${distance}<span>K</span></div>
          <div class="cm-bib-city"><span class="cm-city-mark" aria-hidden="true">↗</span> Bengaluru</div>
        </div>
        <div class="cm-stub" aria-hidden="true"><span>BLR / ${distance}K</span><div class="cm-barcode">${bibBars}</div><b>CADRA</b></div>
      </div>
      <span class="cm-stage-note">Sample race bib</span>
    </div>`;
  }

  function ghost(index) {
    const split = ghostSplits[index];
    const gap = Math.abs(split.ghost - split.current);
    const leader = split.current < split.ghost ? 'ahead' : 'behind';
    const checkpoints = [86,253,420];
    const baseline = 90;
    const points = {
      runner: ghostSplits.map(entry => baseline - (entry.ghost - entry.current) * 2.3),
      ghost: ghostSplits.map(() => baseline)
    };
    const path = (values) => values.map((y,i) => (i===0?'M':'L') + checkpoints[i] + ' ' + y).join(' ');
    return `<div class="cm-stage cm-ghost">
      <div class="cm-ghost-sheet">
        <div class="cm-card-cap"><span>Ghost comparison</span><span>Sample 5K</span></div>
        <div class="cm-ghost-lead"><span>${gap}<i>s</i></span><b>${leader}<small>at kilometre ${split.km}</small></b></div>
        <svg class="cm-ghost-plot" viewBox="30 30 445 100" aria-hidden="true">
          <path d="M37 55H459M37 80H459M37 105H459" stroke="currentColor" opacity=".16" fill="none"/>
          <path d="M${checkpoints[index]} 32V119" stroke="currentColor" stroke-dasharray="2 4" opacity=".55"/>
          <path d="${path(points.ghost)}" stroke="#a29fbe" fill="none" stroke-width="3" stroke-dasharray="2 5" stroke-linecap="round"/>
          <path d="${path(points.runner)}" stroke="#1c2d66" fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="${checkpoints[index]}" cy="${points.ghost[index]}" r="4.8" fill="#a29fbe" stroke="#f3f4fa" stroke-width="2"/>
          <circle cx="${checkpoints[index]}" cy="${points.runner[index]}" r="6" fill="#1c2d66" stroke="#f3f4fa" stroke-width="2"/>
        </svg>
        <div class="cm-plot-ticks"><span>1 km</span><span>3 km</span><span>5 km</span></div>
        <div class="cm-ghost-key"><span><i></i>You <strong>${time(split.current)}</strong></span><span><i></i>Ghost <strong>${time(split.ghost)}</strong></span></div>
      </div>
    </div>`;
  }

  function session(index) {
    const plan = sessions[index];
    const total = plan.stages.reduce((sum,stage) => sum + stage.duration, 0);
    const blocks = plan.stages.map(stage => `<span title="${stage.label}, ${stage.duration} min" style="flex:${stage.duration};height:${stage.effort}%"></span>`).join('');
    return `<div class="cm-stage cm-work">
      <div class="cm-work-sheet">
        <div class="cm-card-cap"><span>Session plan</span><span>Example workout</span></div>
        <div class="cm-work-title"><strong>${plan.name}</strong><span>${total}<small> min</small></span></div>
        <div class="cm-work-plot" aria-hidden="true">${blocks}</div>
        <div class="cm-work-axis"><span>Start</span><span>${total} min</span></div>
        <p>${plan.description}</p>
      </div>
    </div>`;
  }

  const art = [bib, ghost, session];
  let instanceCount = 0;
  class CadraModes extends HTMLElement {
    connectedCallback() {
      if (this.initialized) return;
      this.initialized = true;
      this.uid = 'cadra-modes-' + (++instanceCount);
      this.mode = 0;
      this.optionsByMode = [0,1,1];
      this.innerHTML = `<div class="cm-tabs" role="tablist" aria-label="Run modes">${modes.map((mode,i) => `
        <button type="button" role="tab" id="${this.uid}-t${i}" aria-controls="${this.uid}-p${i}" data-mode="${i}" aria-selected="${i===0}" tabindex="${i===0?0:-1}">
          <svg viewBox="0 0 20 20" aria-hidden="true">${tabIcons[mode.id]}</svg>
          <span>${mode.name}</span>
        </button>`).join('')}</div>
        ${modes.map((mode,i) => `<div class="cm-panel" id="${this.uid}-p${i}" role="tabpanel" aria-labelledby="${this.uid}-t${i}" ${i===0?'':'hidden'}>
          <div class="cm-copy">
            <h3>${mode.title}</h3>
            <p>${mode.body}</p>
            <div class="cm-control" role="group" aria-labelledby="${this.uid}-choice${i}">
              <span id="${this.uid}-choice${i}">${mode.control}</span>
              <div>${mode.options.map((option,n) => `<button type="button" data-option="${n}" aria-pressed="${this.optionsByMode[i]===n}">${option}</button>`).join('')}</div>
            </div>
          </div>
          <div class="cm-art" aria-live="polite" aria-atomic="true">${art[i](this.optionsByMode[i])}</div>
        </div>`).join('')}`;

      this.addEventListener('click', event => {
        const control = event.target.closest('button');
        if (!control || !this.contains(control)) return;
        if (control.hasAttribute('data-mode')) this.selectMode(Number(control.dataset.mode));
        if (control.hasAttribute('data-option')) this.selectOption(Number(control.dataset.option));
      });

      this.addEventListener('keydown', event => {
        if (!event.target.matches('[role="tab"]')) return;
        const direction = {ArrowLeft:-1, ArrowRight:1}[event.key];
        if (!direction && event.key !== 'Home' && event.key !== 'End') return;
        event.preventDefault();
        const target = event.key === 'Home' ? 0 : event.key === 'End' ? modes.length - 1 : (this.mode + direction + modes.length) % modes.length;
        this.selectMode(target);
        this.querySelector('[data-mode="' + target + '"]').focus();
      });
    }

    selectMode(mode) {
      this.mode = mode;
      this.querySelectorAll('[data-mode]').forEach((tab,i) => {
        tab.setAttribute('aria-selected', String(i===mode));
        tab.tabIndex = i===mode ? 0 : -1;
      });
      this.querySelectorAll('[role="tabpanel"]').forEach((panel,i) => { panel.hidden = i !== mode; });
    }

    selectOption(option) {
      if (this.optionsByMode[this.mode] === option) return;
      this.optionsByMode[this.mode] = option;
      const panel = this.querySelector('[role="tabpanel"]:not([hidden])');
      panel.querySelectorAll('[data-option]').forEach((button,i) => button.setAttribute('aria-pressed', String(i === option)));
      panel.querySelector('.cm-art').innerHTML = art[this.mode](option);
    }
  }
  customElements.define('cadra-modes', CadraModes);
})();

/* Cadra Duo / illustrated race invitation. Pure Canvas 2D; no asset reads or requests. */
(function (root) {
  'use strict';
  const W = 1080, H = 1350, LEFT = 56, RIGHT = W - LEFT;
  const DISPLAY = '"Space Grotesk", "Arial", sans-serif';
  const MONO = '"JetBrains Mono", "SFMono-Regular", "Consolas", monospace';
  const THEMES = {
    cobalt: { field:'#2949ee', ink:'#f9f8f3', fieldFine:'#9cb6ff', dark:'#111114', rail:'#ff455a', paper:'#f9f8f3', paperInk:'#111114', paperLine:'#babac5', a:'#ff4058', aEdge:'#9b152a', aLane:'#ffafbc', aMark:'#fff8f2', b:'#f9f8f3', bEdge:'#27272a', bLane:'#90a2f7', bMark:'#183cca', shade:'#1836c2', shade2:'#2f4cfa' },
    lime: { field:'#C8F36B', ink:'#122A20', fieldFine:'#4D683D', dark:'#111C17', rail:'#ECFADE', paper:'#F1F1E7', paperInk:'#18251D', paperLine:'#A4AAA0', a:'#153629', aEdge:'#0C2118', aLane:'#9EBE71', aMark:'#E4F4CA', b:'#F0F5DC', bEdge:'#273E2A', bLane:'#83A173', bMark:'#203627', shade:'#6F924B', shade2:'#9FB85F' },
    night: { field:'#16291F', ink:'#ECF1DB', fieldFine:'#6E8C71', dark:'#0A1712', rail:'#C9F775', paper:'#18291F', paperInk:'#F0F2E6', paperLine:'#526551', a:'#C4F66D', aEdge:'#9CD258', aLane:'#648B40', aMark:'#1B321D', b:'#9DDDE2', bEdge:'#7FADAD', bLane:'#578D89', bMark:'#1F4744', shade:'#0C1912', shade2:'#172E20' }
  };
  const clean = (v,fallback) => String(v == null ? '' : v).replace(/[\t\r\n\u2028\u2029]/gu,' ').trim() || fallback;
  function label(ctx, text, x, y, size, color, align='left') {
    ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.font=`400 ${size}px ${MONO}`;ctx.fillStyle=color;ctx.fillText(text,x,y);
  }
  function rule(ctx,x1,y1,x2,y2,color,thick=1){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=thick;ctx.stroke();}
  function polygon(ctx,pts,fill){ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
  const p=(x,y)=>[x,y];
  function splines(start, segments) {
    const out=[];let a=start;
    for(const [s,arr] of segments.entries()){
      const [b,c,d]=arr;
      for(let i=s===0?0:1;i<=90;i++){
        const t=i/90, u=1-t;
        const x=u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t*t*t*d[0];
        const y=u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t*t*t*d[1];
        let dx=u*u*(b[0]-a[0])+2*u*t*(c[0]-b[0])+t*t*(d[0]-c[0]);
        let dy=u*u*(b[1]-a[1])+2*u*t*(c[1]-b[1])+t*t*(d[1]-c[1]);
        let len=Math.hypot(dx,dy)||1;dx/=len;dy/=len;
        out.push({x,y,nx:-dy,ny:dx,dx,dy});
      }a=d;
    }
    return out;
  }
  // The tracks are continuous drawn paths. Alternating their over/under order at the two crossings makes a woven race mark.
  const A=splines(p(-182,891),[[p(63,910),p(206,467),p(427,447)],[p(621,430),p(604,699),p(850,667)],[p(1030,644),p(1120,460),p(1276,451)]]);
  const B=splines(p(-176,448),[[p(64,450),p(148,765),p(396,768)],[p(615,772),p(697,550),p(899,444)],[p(1068,356),p(1175,338),p(1266,353)]]);
  function widthAt(i,n,base){return base*(.9+.12*Math.sin(Math.PI*i/(n-1))+.075*Math.sin(2*Math.PI*i/(n-1)-.7));}
  const edge=(point,w,side,ox,oy)=>[point.x+point.nx*w*side+ox,point.y+point.ny*w*side+oy];
  function strip(ctx,path,base,left,right,ox,oy,col){
    const n=path.length;ctx.beginPath();
    for(let i=0;i<n;i++){const pt=edge(path[i],widthAt(i,n,base),left,ox,oy);if(!i)ctx.moveTo(...pt);else ctx.lineTo(...pt);}
    for(let i=n-1;i>=0;i--){const pt=edge(path[i],widthAt(i,n,base),right,ox,oy);ctx.lineTo(...pt);}
    ctx.closePath();ctx.fillStyle=col;ctx.fill();
  }
  function lane(ctx,path,base,fraction,col,lw){ctx.beginPath();for(let i=0;i<path.length;i++){const pt=edge(path[i],widthAt(i,path.length,base),fraction,0,0);if(!i)ctx.moveTo(...pt);else ctx.lineTo(...pt);}ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.stroke();}
  function ribbon(ctx,path,base,colors,markerKey){
    // Solid offset edge gives a pressed-paper depth without a blurry web-style shadow.
    strip(ctx,path,base,-1.02,1.02,0,9,colors.edge);
    strip(ctx,path,base,-1.02,1.02,0,0,colors.edge);
    strip(ctx,path,base,-.994,.994,0,0,colors.fill);
    [-.83,-.33,.17,.67,.83].forEach((f,i)=>lane(ctx,path,base,f,colors.lane,i===0||i===4?1.15:1.65));
    // Tiny physical track markings follow the tangent; they read as racing lanes even at share-preview size.
    const slots=markerKey==='A'?[49,54,59,128,134,140,232,238,244]:[43,49,55,153,159,165,219,225,231];
    for(const i of slots){const q=path[i];const w=widthAt(i,path.length,base);const s=edge(q,w,-.78,0,0),t=edge(q,w,-.43,0,0);rule(ctx,s[0],s[1],t[0],t[1],colors.mark,2);}
    const arrowSlots=markerKey==='A'?[83,93,190,200]:[69,79,201,211];
    for(const i of arrowSlots){const q=path[i],x=q.x+q.nx*base*.4,y=q.y+q.ny*base*.4;ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(q.dy,q.dx));polygon(ctx,[[-6,-3],[1,-3],[7,0],[1,3],[-6,3],[0,0]],colors.mark);ctx.restore();}
  }
  function wordmark(ctx,img,x,y,w){
    if(!img)return;const iw=img.naturalWidth||img.videoWidth||img.width,ih=img.naturalHeight||img.videoHeight||img.height;
    if(!(iw>0&&ih>0))return;
    const r={x:292/2172,y:236/724,w:1574/2172,h:212/724};
    ctx.save();ctx.globalCompositeOperation='screen';ctx.drawImage(img,r.x*iw,r.y*ih,r.w*iw,r.h*ih,x,y,w,w*212/1574);ctx.restore();
  }
  function fitText(ctx,text,x,baseline,maxWidth,maxSize,ink){
    ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fillStyle=ink;
    let size=maxSize;ctx.font=`700 ${size}px ${DISPLAY}`;
    const m=ctx.measureText(text); const width=Math.max(m.width,(m.actualBoundingBoxLeft||0)+(m.actualBoundingBoxRight||0));
    if(width>maxWidth){size=Math.max(12,maxSize*maxWidth/width*.99);ctx.font=`700 ${size}px ${DISPLAY}`;}
    const adjusted=ctx.measureText(text);const left=Math.max(0,adjusted.actualBoundingBoxLeft||0);
    // Keep one intact, shaped run for scripts that require contextual joining (Arabic, Indic, etc.).
    ctx.fillText(text,x+left,baseline,maxWidth-left);
  }
  function cityRow(ctx,{y,city,role,code,ink,ruleColor,theme}){
    rule(ctx,LEFT,y,RIGHT,y,ruleColor,1.4);
    const mid=y+61,roleX=LEFT+66;
    ctx.fillStyle=code==='A'?theme.a:theme.b;ctx.strokeStyle=theme.paperInk;ctx.lineWidth=1.15;
    ctx.beginPath();if(code==='A')ctx.arc(LEFT+20,mid-2,18,0,2*Math.PI);else{ctx.moveTo(LEFT+20,mid-23);ctx.lineTo(LEFT+40,mid-2);ctx.lineTo(LEFT+20,mid+18);ctx.lineTo(LEFT,mid-2);ctx.closePath();}ctx.fill();ctx.stroke();
    label(ctx,code,LEFT+20,mid+4,18,code==='A'?theme.aMark:theme.bMark,'center');
    label(ctx,role,roleX,mid+4,16,ink);
    fitText(ctx,city,LEFT+215,mid+20,RIGHT-(LEFT+215)-54,69,ink);
    const ex=RIGHT-4,ey=mid+2;ctx.save();ctx.strokeStyle=ink;ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(ex-27,ey);ctx.lineTo(ex,ey);ctx.moveTo(ex-8,ey-8);ctx.lineTo(ex,ey);ctx.lineTo(ex-8,ey+8);ctx.stroke();ctx.restore();
  }
  root.drawCadraPoster=function drawCadraPoster(ctx,config,wordmarkImage){
    if(!ctx||!ctx.canvas)throw new TypeError('A 2D canvas context is required.');
    const c=config||{},theme=THEMES[c.palette]||THEMES.cobalt;
    const d=['5K','10K','HALF'].includes(c.distanceLabel)?c.distanceLabel:'5K';
    const home=clean(c.home,'Bengaluru'),away=clean(c.away,'London');
    ctx.save();
    try{
      ctx.setTransform(ctx.canvas.width/W,0,0,ctx.canvas.height/H,0,0);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.lineCap='butt';ctx.lineJoin='round';ctx.shadowBlur=0;ctx.shadowOffsetX=0;ctx.shadowOffsetY=0;ctx.setLineDash([]);
      ctx.fillStyle=theme.field;ctx.fillRect(0,0,W,H);
      // Dark masthead lets the original photographic wordmark appear without modifying its pixels.
      ctx.fillStyle=theme.dark;ctx.fillRect(0,0,W,112);wordmark(ctx,wordmarkImage,LEFT,33,319);
      label(ctx,'DUO RACE INVITATION',RIGHT,50,19,'#ECF2E2','right');label(ctx,'CADRA RACE STUDIO',RIGHT,78,14,'#A3B39D','right');
      const top=112,artBottom=926;
      ctx.save();ctx.beginPath();ctx.rect(0,top,W,artBottom-top);ctx.clip();
      // Sparse dot screen and two survey rails are letterpress details, rendered deterministically in both themes.
      ctx.save();ctx.globalAlpha=.21;ctx.fillStyle=theme.fieldFine;
      for(let y=top+16;y<artBottom;y+=15)for(let x=(Math.floor(y/15)%2)*7;x<W;x+=15)ctx.fillRect(x,y,1.4,1.4);ctx.restore();
      label(ctx,'// DISTANCE',LEFT,172,19,theme.ink);rule(ctx,LEFT+169,165,RIGHT-196,165,theme.fieldFine,1);
      label(ctx,d==='HALF'?'21.0975 KM':d==='10K'?'10,000 M':'5,000 M',RIGHT,172,20,theme.ink,'right');
      // Main distance hangs into the generous top margin above the tracks. Wider labels get their own optical size.
      const sz=d==='HALF'?234:d==='10K'?274:313;
      ctx.save();ctx.translate(LEFT-4,407);ctx.transform(1,0,-.105,1,0,0);fitText(ctx,d,0,0,d==='HALF'?880:790,sz,theme.ink);ctx.restore();
      // Fine calibration ticks in the print margin and a restrained edition mark.
      ctx.save();ctx.globalAlpha=.66;for(let i=0;i<=30;i++){const yy=305+i*18;rule(ctx,RIGHT-(i%5===0?23:9),yy,RIGHT,yy,theme.fieldFine,i%5===0?1.55:1);}ctx.restore();
      const ca={fill:theme.a,edge:theme.aEdge,lane:theme.aLane,mark:theme.aMark};
      const cb={fill:theme.b,edge:theme.bEdge,lane:theme.bLane,mark:theme.bMark};
      strip(ctx,A,47,-1,1,6,20,theme.shade);strip(ctx,B,42,-1,1,6,20,theme.shade);
      ribbon(ctx,A,47,ca,'A');ribbon(ctx,B,42,cb,'B');
      // Reprint the first crossing over the cream/ice band; the second crossing runs underneath.
      ctx.save();ctx.beginPath();ctx.rect(-30,top,571,artBottom-top);ctx.clip();ribbon(ctx,A,47,ca,'A');ctx.restore();
      // Route pin callouts: the letters match the colour-coded destinations on the tear-off below.
      const keys=[{x:407,y:495,i:'A',dx:47,dy:43,col:theme.aEdge},{x:747,y:575,i:'B',dx:49,dy:53,col:theme.bEdge}];
      for(const k of keys){let x=k.x+k.dx,y=k.y+k.dy;rule(ctx,k.x,k.y,x,y,theme.ink,1);ctx.fillStyle=theme.field;ctx.fillRect(x-2,y-12,27,26);ctx.strokeStyle=theme.ink;ctx.lineWidth=1;ctx.strokeRect(x-2,y-12,27,26);label(ctx,k.i,x+11,y+6,17,theme.ink,'center');}
      rule(ctx,LEFT,868,RIGHT,868,theme.fieldFine,1);
      label(ctx,'TWO RUNNERS',LEFT,902,17,theme.ink);label(ctx,'DIFFERENT ROADS. ONE RACE.',RIGHT,902,17,theme.ink,'right');
      ctx.restore();
      // Tear-off race card: real city labels, never obscured by the decorative artwork.
      ctx.fillStyle=theme.paper;ctx.fillRect(0,artBottom,W,H-artBottom);
      ctx.fillStyle=theme.ink;ctx.fillRect(0,artBottom,W,3);
      label(ctx,'RACE PAIRING',LEFT,978,19,theme.paperInk);label(ctx,'01  /  02',RIGHT,978,17,theme.paperInk,'right');
      cityRow(ctx,{y:1004,city:home,role:'HOME',code:'A',ink:theme.paperInk,ruleColor:theme.paperLine,theme});
      cityRow(ctx,{y:1123,city:away,role:'AWAY',code:'B',ink:theme.paperInk,ruleColor:theme.paperLine,theme});
      rule(ctx,LEFT,1244,RIGHT,1244,theme.paperLine,1.4);
      label(ctx,'cadrarunning.com',LEFT,1301,21,theme.paperInk);
      label(ctx,'DUO  /  '+(d==='HALF'?'HALF MARATHON':d+' ROAD RACE'),RIGHT,1301,16,theme.paperInk,'right');
    }finally{ctx.restore();}
  };
})(window);

const cadraPosterBrandImage = "data:image/jpeg;base64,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54U3FxDdXEixr1ISMs2MDGdw/g7/AG+/+Ckf7W3/AAUq+Lsnxc/ak8Sy6m8RZdN0m33Q6XpcLH/VWVqGKxj+853SPjLux5pJdxOXY/e7/gsV/wAHTPx7/bNTVPgF+xF9u+Gfwwm8y2utS3iLXtZiPB8yWNj9it3H/LKJi7D78hBKD+SRmLEsxyTySaSiqJCiiigArtfhx8RPGnwj+IGifFL4c6hNpOv+Hb6DUtOvYG2yW91bSCWKRT6q6g1xVFAH+1n/AMEof+Cg/g3/AIKafsReEv2oPDvlW+r3MX9n+I9PiOfsGs2qqt3FjqEckSxZ5MUiHrmv0dx2r/I+/wCDfn/gtJa/8Ekvjn4ht/i9a6lrXws8bWe3VtP0xY5bmDULUE2d5bxzSxRlvmaKUbhuRgeSiiv67v8AiMr/AOCWefm8L/EPHtpmn/8AyxqXHsWn3P60pIYp4mhuFWRHBVlYBgwPBBB4II7d6/yG/wDg4g/4JgS/8E1/28dTt/Atg1v8NPiJ5uveFnVf3cCO/wDpenA+tnM2FH/PF4j1Jr+xIf8AB5b/AMEswcf8It8Q/r/Zun//ACxr8i/+C1f/AAXt/wCCTH/BVT9irVfgXZeHPHFj420mdNX8J6pd6ZYrFa6hGNrRzOt+7iC5iLRSbVOMq+CUAprQTsz+HailPtSUyQooooAKKKKACiiigAooooA//9b/AD/6KKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKAP//X/wA/+iiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigD//0P8AP/ooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAoopQM8UAf/0f8AP/ooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooA//9L+AEjDYpBycU4/fpo6igAxxmkp38H402gAooooAXFB4pfX6Uh60AHbNHbNHajtQADk4oHNA6igdaAAc0YoHWlPT8qAG0uOcUlO/iP40ANpe2aSl7UAJRRRQAo5o7ZoHWjtQMMc0AZBNL3/AA/pQPumgQ2lIwAaSnH7ooAbTmGDim09+tADQMgmg8Uo+6aQ9aAEooooAKUcnFJSjqKAEpTwcUlKepoASiiigBcc0lO7/h/Sm0AFFFFABS9s0lL2oAKKD0FA6GgBKKKKAFpKU9BSUAKRig8UrdvpSHrQAlKRikpzf1oAbSnikpT1oAO2aAM0dqVe/wBKAG0vbNJS9qAEpcc0lO7/AIf0oAbS46+1JTj1NADaUDNJTh2+tADaUDJxSU5PvUAf/9k=";
(() => {
  const form = document.querySelector('#card-form');
  const home = document.querySelector('#card-home');
  const away = document.querySelector('#card-away');
  const canvas = document.querySelector('#card-canvas');
  const ctx = canvas.getContext('2d');
  const save = document.querySelector('#card-save');
  const share = document.querySelector('#card-share');
  const status = document.querySelector('#card-status');
  const logo = new Image();
  let revision = 0;
  let ready = false;
  let file = null;
  let currentUrl = '';
  let pendingFrame = 0;

  function clearExport() {
    if (currentUrl) URL.revokeObjectURL(currentUrl);
    currentUrl = '';
    file = null;
    save.disabled = true;
    share.disabled = true;
  }

  function update() {
    const currentRevision = ++revision;
    clearExport();
    cancelAnimationFrame(pendingFrame);
    if (!ready) return;
    const cityA = home.value.trim();
    const cityB = away.value.trim();
    const distance = form.elements['card-distance'].value;
    const palette = form.elements['card-palette'].value;
    const valid = Boolean(cityA && cityB);
    status.textContent = valid ? '' : 'Enter both city names to download your poster.';
    pendingFrame = requestAnimationFrame(() => {
      window.drawCadraPoster(ctx, {
        home: cityA || 'Your city',
        away: cityB || 'Their city',
        distanceLabel: distance,
        palette
      }, logo);
      const distanceName = distance === 'HALF' ? 'half marathon' : distance;
      canvas.setAttribute('aria-label', 'Duo race invitation: ' + (cityA || 'Your city') + ' and ' + (cityB || 'Their city') + ', ' + distanceName + ', ' + palette + ' colours.');
      if (!valid) return;
      canvas.toBlob(blob => {
        if (currentRevision !== revision) return;
        if (!blob) {
          status.textContent = 'Your browser could not create this PNG. Try downloading again in another browser.';
          return;
        }
        const names = [cityA, cityB, distance].map(value => value.normalize('NFKC').replace(/[^\p{L}\p{N}\p{M}-]+/gu, '-').replace(/^-+|-+$/g, '').toLowerCase()).filter(Boolean);
        file = new File([blob], 'cadra-' + names.join('-') + '.png', {type:'image/png'});
        currentUrl = URL.createObjectURL(blob);
        save.disabled = false;
        share.hidden = !(navigator.canShare && navigator.canShare({files:[file]}));
        share.disabled = share.hidden;
      }, 'image/png');
    });
  }

  save.addEventListener('click', () => {
    if (!currentUrl || !file) return;
    const link = document.createElement('a');
    link.href = currentUrl;
    link.download = file.name;
    document.body.append(link);
    link.click();
    link.remove();
    status.textContent = 'Your poster is ready. Check your browser’s downloads.';
  });
  share.addEventListener('click', async () => {
    if (!file || !navigator.share) return;
    try {
      await navigator.share({files:[file]});
    } catch (error) {
      if (error.name !== 'AbortError') status.textContent = 'Use Download PNG to save the poster, then send the file from your device.';
    }
  });
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('input', update);
  logo.src = cadraPosterBrandImage;
  const typefaces = document.fonts ? Promise.all([
    document.fonts.load('700 96px "Space Grotesk"'),
    document.fonts.load('400 24px "JetBrains Mono"')
  ]).catch(() => {}) : Promise.resolve();
  Promise.all([logo.decode(), typefaces]).then(() => {
    ready = true;
    update();
  }).catch(() => {
    status.textContent = 'Your browser could not load the poster artwork. Reload this page to try again.';
  });
})();

;(() => {
  const distance = document.querySelector('#pacer-distance');
  const minutes = document.querySelector('#pacer-minutes');
  const pace = document.querySelector('#pacer-result');
  function updatePace() {
    if (!minutes.validity.valid || minutes.value === '') {
      pace.textContent = '—';
      minutes.setAttribute('aria-invalid', 'true');
      return;
    }
    minutes.removeAttribute('aria-invalid');
    const secondsPerKm = Math.round(minutes.valueAsNumber * 60 / Number(distance.value));
    const seconds = String(secondsPerKm % 60).padStart(2, '0');
    const unit = document.createElement('small');
    unit.textContent = '/km';
    pace.replaceChildren(Math.floor(secondsPerKm / 60) + ':' + seconds + ' ', unit);
  }
  document.querySelector('#pacer-form').addEventListener('submit', event => event.preventDefault());
  distance.addEventListener('change', () => {
    minutes.value = {'5':25, '10':60, '21.1':120}[distance.value];
    updatePace();
  });
  minutes.addEventListener('input', updatePace);

  const deletion = document.querySelector('#deletion');
  const deletionForm = document.querySelector('#deletion-form');
  document.querySelector('#request-open').addEventListener('click', () => deletion.showModal());
  deletion.addEventListener('close', () => {
    deletionForm.reset();
    deletion.querySelector('.mail-result').textContent = '';
  });
  deletionForm.addEventListener('submit', event => {
    event.preventDefault();
    const email = deletionForm.elements.email.value.trim();
    const body = 'Hello Cadra support,\n\nPlease delete my Cadra account and its associated personal data. My registered email address is ' + email + '.\n\nThank you.';
    const draft = 'mailto:milindmylarappa@cadrarunning.com?subject=Cadra%20account%20deletion&body=' + encodeURIComponent(body);
    const link = document.createElement('a');
    link.href = draft;
    link.className = 'policy-link';
    link.textContent = 'Open email draft ↗';
    deletion.querySelector('.mail-result').replaceChildren('Your draft is ready. Open it in your mail app and send it to submit the request. ', link);
    link.focus();
  });
})();

;(() => {
  'use strict';
  const one=(s,h=document)=>h.querySelector(s), all=(s,h=document)=>Array.from(h.querySelectorAll(s));
  const mast=one('.mast'), toggle=one('#hamburger'), menu=one('#menu');
  function showNav(flag) {
    toggle.setAttribute('aria-expanded', String(flag));
    toggle.setAttribute('aria-label',flag?'Close menu':'Open menu');
    menu.classList.toggle('expanded',flag);
    mast.classList.toggle('is-open',flag);
  }
  toggle.onclick=()=>showNav(!menu.classList.contains('expanded'));
  document.addEventListener('click',e=>{
    if(!toggle.contains(e.target)) showNav(false);
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&menu.classList.contains('expanded')){showNav(false);toggle.focus()}
  });
  mast.addEventListener('focusout',e=>{if(!mast.contains(e.relatedTarget))showNav(false)});
  matchMedia('(min-width:901px)').addEventListener('change',()=>showNav(false));
  const shade=()=>mast.classList.toggle('scrolled',scrollY>20);
  window.addEventListener('scroll',shade,{passive:true});shade();
  const film=one('.night');
  if(film){
    const frames=all('[data-slide]'),heading=one('h1',film), copy=one('.hero-copy p',film);
    const stories=[[heading.innerHTML,copy.textContent],
      ['Race your<br><em>last 5K<span>.</span></em>','Run against a saved effort with Ghost. See where you’re gaining ground on the runner you were last week.'],
      ['Find your<br><em>run club<span>.</span></em>','Meet runners near you. Pick a group that fits your pace and save a spot on the next club run.']];
    let now=0;
    function switchSlide(n) {
      now=(n+3)%3;
      film.dataset.current=now;
      frames.forEach((f,i)=>f.setAttribute('aria-pressed',String(i===now)));
      heading.innerHTML=stories[now][0];copy.textContent=stories[now][1];
    }
    frames.forEach((f,i)=>f.onclick=()=>switchSlide(i));
    all('[data-step]').forEach(b=>b.onclick=()=>switchSlide(now+Number(b.dataset.step)));
    let finger;
    film.addEventListener('touchstart',e=>{finger=e.touches.length===1?e.touches[0]:null},{passive:true});
    film.addEventListener('touchend',e=>{
      if(!finger)return;
      const dx=e.changedTouches[0].clientX-finger.clientX,dy=e.changedTouches[0].clientY-finger.clientY;
      if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*2)switchSlide(now+(dx<0?1:-1));finger=null;
    },{passive:true});
  }
  const runner=one('cadra-race'),demo=one('#demo');
  all('[data-show]').forEach(b=>b.onclick=()=>{
    demo.showModal();
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!runner.playing)runner.toggle();
  });
  one('.exit',demo).onclick=()=>demo.close();
  demo.onclose=()=>{runner.stop();runner.paint()};
  all('dialog').forEach(d=>{d.addEventListener('click',e=>{
    if(e.target!==d)return;
    const r=d.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
  })});
  function choose(group,n) {
    all('[data-pick]',group).forEach((button,i)=>{
      button.setAttribute('aria-expanded',String(n===i));
      button.nextElementSibling.hidden=n!==i;
    });
    all('.shots figure',group).forEach((el,i)=>{el.hidden=i!==n});
  }
  all('[data-set]').forEach(set=>all('[data-pick]',set).forEach((button,i)=>{
    button.onclick=()=>{
      const prevTop=button.getBoundingClientRect().top;
      choose(set,i);
      const after=button.getBoundingClientRect().top;
      if(after<80||after>innerHeight-80)window.scrollBy({top:after-prevTop,behavior:'instant'});
    };
  }));
  const nav=all('[data-tool]');
  function tool(id) {
    nav.forEach(b=>{
      b.setAttribute('aria-pressed',String(b.dataset.tool===id));
      document.getElementById(b.dataset.tool).hidden=b.dataset.tool!==id;
    });
  }
  nav.forEach(b=>b.onclick=()=>{tool(b.dataset.tool);if(nav.some(n=>n.dataset.tool===location.hash.slice(1)))history.replaceState(null,'','#'+b.dataset.tool)});
  const club=one('#club-sample'), schedule=club.innerHTML, start=one('#club-info').textContent;
  all('[data-club]').forEach(b=>b.onclick=()=>{
    all('[data-club]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    const league=b.dataset.club==='league';
    one('#club-info').textContent=league?'Invite a running circle to a private league, set distance challenges and follow the season points. Availability depends on your membership.':start;
    club.innerHTML=league?'<div class="notice-head">Distance league</div><ol class="club-rows"><li>1. Mira <b>28 pts</b></li><li>2. Arun <b>24 pts</b></li><li>3. Dev <b>22 pts</b></li></ol>':schedule;
  });
  const aliases={race:'duo',ghost:'modes',clubs:'community',messages:'messages-link',faq:'questions',challenges:'rankings'};
  function route(id,shouldScroll=true){
    if(!id)return;
    if(nav.some(n=>n.dataset.tool===id)){tool(id);id='training'}
    else if(id==='training')tool('pace-desk');
    if(id==='ghost')choose(one('#modes'),1);
    if(id==='clubs')choose(one('#community'),1);
    let el=document.getElementById(Object.hasOwn(aliases,id)?aliases[id]:id);
    if(el&&shouldScroll)el.scrollIntoView({block:'start'});
  }
  all('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    const id=a.hash.slice(1);
    e.preventDefault();
    if(location.hash!==a.hash)history.pushState(null,'',a.hash);
    route(id);
  }));
  addEventListener('hashchange',()=>route(location.hash.slice(1)));
  if(location.hash)route(location.hash.slice(1));
})();
