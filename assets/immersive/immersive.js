(function(){
  var ids=['hero','projects','research','about','collaborate'],reduce=matchMedia('(prefers-reduced-motion: reduce)');
  var $=function(i){return document.getElementById(i)},modal=$('modal-overlay'),panels=ids.map($),current=null;

  /* ── background shapes: the page's hexagons and squares, on one canvas ──────────
     Scroll input becomes speed straight away and then coasts, so there is no lag. */
  var cv=document.createElement('canvas'),cx=cv.getContext('2d');$('px-layer').appendChild(cv);
  var W,H,S=[],vel=0,mxT=0,myT=0,mx=0,my=0,last=0;
  function rnd(a,b){return a+Math.random()*(b-a)}
  /* each shape is drawn once into a small picture, then only moved: cheap on phones */
  function sprite(s,d){
    var m=Math.ceil(s.r+2),c=document.createElement('canvas'),g=c.getContext('2d'),k=s.hex?6:4,o=s.hex?-Math.PI/2:Math.PI/4;
    c.width=c.height=Math.ceil(m*2*d);g.setTransform(d,0,0,d,m*d,m*d);g.beginPath();
    for(var i=0;i<k;i++){var a=o+i*2*Math.PI/k;g.lineTo(s.r*Math.cos(a),s.r*Math.sin(a))}g.closePath();
    g.fillStyle='rgba(0,230,118,.14)';g.fill();g.strokeStyle='rgb(0,230,118)';g.lineWidth=.8+s.z*.5;g.stroke();s.m=m;s.c=c;
  }
  /* phones: three ready-drawn sheets, one per depth, that the graphics chip only slides */
  var D=1,L=[],PH=innerWidth<=640;
  function sheets(n){
    L.forEach(function(l){l.d.remove()});L=[];cv.style.display='none';
    var w=30;   /* narrow strips in the two margins: a full-screen picture per depth took half of every frame */
    [.12,.45,.85].forEach(function(z){[0,1].forEach(function(side){
      var d=document.createElement('div'),c=document.createElement('canvas'),g=c.getContext('2d');c.width=w*D;c.height=3*H*D;d.className='sheet';d.style.cssText=(side?'right':'left')+':0;animation-duration:'+(H/(5+z*9)).toFixed(0)+'s';d.appendChild(c);$('px-layer').appendChild(d);
      for(var i=0;i<n/6;i++){var r=3+(z+rnd(-.1,.1))*10,x=rnd(-3,Math.max(2,15-r)),y=(i+rnd(.1,.9))*H/(n/6),hex=Math.random()<.62,m=hex?6:4,o=rnd(0,6.3);if(side)x=w-x;
        g.globalAlpha=.2+z*.24;g.fillStyle='rgba(0,230,118,.14)';g.strokeStyle='rgb(0,230,118)';g.lineWidth=.8+z*.5;
        for(var q=-1;q<4;q++){g.setTransform(D,0,0,D,x*D,(y+q*H)*D);g.beginPath();for(var a=0;a<m;a++)g.lineTo(r*Math.cos(o+a*2*Math.PI/m),r*Math.sin(o+a*2*Math.PI/m));g.closePath();g.fill();g.stroke()}
      }
      L.push({d:d,c:c,z:z,y:0});
    })});
  }
  function gutter(){return Math.max(30,panels[3]._in.getBoundingClientRect().left)}
  function size(){
    var phone=innerWidth<=640,n=phone?28:58;D=Math.min(devicePixelRatio||1,phone?1.5:1.25);
    if(W===innerWidth&&H===innerHeight&&S.length)return;
    PH=phone;if(PH){W=innerWidth;H=innerHeight;S=[1];sheets(30);return}
    L.forEach(function(l){l.d.remove()});L=[];cv.style.display='';
    W=innerWidth;H=innerHeight;cv.width=W*D;cv.height=H*D;S=[];
    for(var i=0;i<n;i++){
      var edge=i<n*.8,z=edge?Math.pow(Math.random(),1.3):0,side=i&1,G=gutter(),r=edge?Math.min(4.5+z*19,G*.3):rnd(2.5,5);            /* z: 0 far, 1 near */
      var x=rnd(0,Math.max(4,G-r-10-z*13));var s={x:edge?(side?W-x:x):rnd(.1,.9)*W,y:rnd(0,H),z:z,r:r,hex:Math.random()<.62,
        a:(edge?.16:.05)+z*(edge?.26:.07),rot:rnd(0,6.3),spin:rnd(-.2,.2),up:rnd(6,18)*(.5+z*.7),tw:rnd(0,6.3)};
      sprite(s,D);S.push(s);
    }
    S.sort(function(a,b){return a.z-b.z});
  }

  /* ── the surface: a section leans with the scroll, swings past once, softly, and settles.
     It moves as one piece. Its slow float is a CSS animation. Projects does neither. ── */
  var MAX=12,lean=0,lv=0,leanTo=0,held=false,shown='',awake=false;
  function wake(){if(!awake){awake=true;last=performance.now();requestAnimationFrame(loop)}}
  function push(d){if(reduce.matches||(PH&&(turning||(current&&current.id==='projects'))))return;
    vel=Math.max(-1100,Math.min(1100,vel-d*1.3));if(!held)leanTo=Math.max(-MAX,Math.min(MAX,leanTo-d*.09));wake()}
  function rest(p){lean=lv=leanTo=0;shown='';p._in.style.transform=p.style.transform=''}
  function swim(dt){
    if(current.id==='projects'||current._scroll){lean=lv=leanTo=0;return}
    if(!held)leanTo*=Math.exp(-dt/.12);if(Math.abs(leanTo)<.05)leanTo=0;
    var w=held?22:7.5,z=held?1:.5;
    for(var n=0;n<2;n++){lv+=(w*w*(leanTo-lean)-2*z*w*lv)*dt/2;lean+=lv*dt/2}
    if(!leanTo&&Math.abs(lean)<.06&&Math.abs(lv)<1)lean=lv=0;
    var s=lean?'translate3d(0,'+lean.toFixed(2)+'px,0)':'';if(s!==shown){shown=s;current._in.style.transform=s}
  }
  /* only a panel taller than the screen may scroll; measured without the floating offset */
  function fit(p){var c=getComputedStyle(p);p._scroll=p._in.offsetHeight+parseFloat(c.paddingTop)+parseFloat(c.paddingBottom)>p.clientHeight+2;p.style.overflowY=p._scroll?'auto':'hidden';p.classList.toggle('still',p._scroll)}

  function loop(t){
    var dt=Math.min(.034,(t-last)/1000||0);last=t;
    var step=vel*dt;vel*=Math.exp(-dt/.45);
    mx+=(mxT-mx)*(1-Math.exp(-dt/.12));my+=(myT-my)*(1-Math.exp(-dt/.12));
    if(PH){   /* phones: work only while something is moving, then stop completely */
      if(Math.abs(vel)<2)vel=0;
      if(vel)for(var k=0;k<L.length;k++){var l=L[k];l.y=((l.y+step*(.12+l.z*.88))%H+H)%H;l.c.style.transform='translate3d(0,'+(l.y-H).toFixed(1)+'px,0)'}
      if(current&&!turning)swim(dt);
      awake=!!(vel||held||lean||leanTo);if(awake)requestAnimationFrame(loop);return}
    cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,cv.width,cv.height);
    for(var i=0;i<S.length;i++){var s=S[i],m=s.r+30;
      if(!reduce.matches){s.y+=step*(.12+s.z*.88)-s.up*dt;s.rot+=(s.spin+vel*.0005*s.z)*dt;s.tw+=dt}
      if(s.y<-m)s.y+=H+2*m;else if(s.y>H+m)s.y-=H+2*m;
      var c=Math.cos(s.rot)*D,n=Math.sin(s.rot)*D;
      cx.globalAlpha=s.a*(.8+.2*Math.sin(s.tw*1.3));
      cx.setTransform(c,n,-n,c,(s.x+mx*s.z*26)*D,(s.y+my*s.z*18)*D);cx.drawImage(s.c,-s.m,-s.m,s.m*2,s.m*2);
    }
    if(current&&!turning&&!reduce.matches&&modal.hidden)swim(dt);
    requestAnimationFrame(loop);
  }
  panels.forEach(function(p){p._in=p.querySelector('.panel-inner')});

  addEventListener('wheel',function(e){push(e.deltaY*(e.deltaMode===1?16:1))},{passive:true});
  addEventListener('mousemove',function(e){mxT=e.clientX/W-.5;myT=e.clientY/H-.5},{passive:true});
  var ty=null,y0=0;
  addEventListener('touchstart',function(e){ty=y0=e.touches[0].clientY},{passive:true});
  addEventListener('touchmove',function(e){
    if(ty===null)return;var y=e.touches[0].clientY,d=ty-y;ty=y;if(PH&&current&&current.id==='projects'){if(!current._scroll&&e.cancelable)e.preventDefault();return}
    if(modal.contains(e.target)||!current||turning)return;
    if(!current._scroll){held=true;leanTo=MAX*Math.tanh((y-y0)/160);if(e.cancelable)e.preventDefault()}   /* the surface follows the finger */
    push(d);
  },{passive:false});
  ['touchend','touchcancel'].forEach(function(n){addEventListener(n,function(){ty=null;if(held){held=false;wake()}},{passive:true})});

  /* ── sections, joined by Agent Hub's Free Scatter cubes ── */
  var turning=false,queued=null;
  function mark(id){document.querySelectorAll('.nav-links a').forEach(function(a){
    if(a.getAttribute('href')==='#'+id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})}
  function show(id){
    var next=$(id);if(!next)return;mark(id);
    if(turning){queued=id;return}
    if(next===current)return;
    if(!current){current=next;panels.forEach(function(p){p.classList.toggle('active',p===next);p.inert=p!==next});return}
    var from=current,back=ids.indexOf(id)<ids.indexOf(from.id);
    turning=true;held=false;var at=getComputedStyle(from).transform;if(at&&at!=='none')from.style.transform=at;   /* the float stops where it is */
    from._in.style.transform=lean?'translate3d(0,'+lean.toFixed(2)+'px,0)':'';lean=lv=leanTo=0;shown='';next._in.style.transform=next.style.transform='';next.scrollTop=0;push(back?-190:190);
    Promise.resolve(SiteDepthLift.prepare()).then(function(){document.body.classList.toggle('cubes',SiteDepthLift.isReady()&&!reduce.matches);return SiteDepthLift.go(from,next,back)}).then(function(){
      rest(from);document.body.classList.remove('cubes');current=next;turning=false;var q=queued;queued=null;if(q&&q!==id)show(q)});
  }
  function route(){var h=location.hash.slice(1);return h.indexOf('project/')===0?'projects':ids.indexOf(h)>=0?h:'hero'}
  document.addEventListener('click',function(e){var a=e.target.closest('a[href^="#"]');if(!a)return;
    var id=a.getAttribute('href').slice(1);if(ids.indexOf(id)>=0)show(id)});
  addEventListener('hashchange',function(){show(route())});
  addEventListener('keydown',function(e){
    if(!modal.hidden||!current)return;var i=ids.indexOf(current.id),n=e.key==='ArrowRight'?i+1:e.key==='ArrowLeft'?i-1:-1;
    if(ids[n]){e.preventDefault();location.hash=ids[n];return}
    if(/^(Arrow(Up|Down)|Page(Up|Down)|Home|End)$/.test(e.key)&&current.id!=='projects'){   /* the graph listens for these too */
      e.stopImmediatePropagation();push(/Up|Home/.test(e.key)?-120:120)}
  },true);

  /* ── About sizes its text to the room it has: the largest that fits, never a scroll on a normal screen ── */
  function most(lo,hi,ok){if(ok(hi))return hi;for(var i=0;i<9;i++){var m=(lo+hi)/2;if(ok(m))lo=m;else hi=m}ok(lo);return lo}
  function fill(){
    var p=$('about'),g=p.querySelector('.about-grid'),t=g.children[0],k=g.children[1],head=p.querySelector('.head'),tl=p.querySelector('.tl-outer');
    if(!head||!g.offsetWidth)return;
    var c=getComputedStyle(p),room=p.clientHeight-parseFloat(c.paddingTop)-parseFloat(c.paddingBottom)-head.offsetHeight-parseFloat(getComputedStyle(head).marginBottom);
    g.style.height='auto';g.classList.add('measure');
    var set=function(n,v){g.style.setProperty(n,v.toFixed(3))};
    if(innerWidth<=640){
      most(.72,1.3,function(v){set('--t',v);set('--s',v);return t.offsetHeight+k.offsetHeight+14<=room});
      g.classList.remove('measure');g.style.height=Math.max(room,t.offsetHeight+k.offsetHeight+14)+'px';return}
    /* PC: normal reading sizes, only ever made smaller, when a short window needs it */
    var m=getComputedStyle(tl);room-=tl.offsetHeight+parseFloat(m.marginBottom)+parseFloat(m.marginTop)+parseFloat(getComputedStyle(g).marginTop);var top=innerWidth>=1600?1.12:.96;
    most(.7,top,function(v){set('--s',v);return k.offsetHeight<=room});
    most(.7,1,function(v){set('--t',v);return t.offsetHeight<=room});
    g.classList.remove('measure');
  }
  addEventListener('resize',fill);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fill);

  /* ── About views (phone only, by CSS) ── */
  var subs=[document.querySelector('.about-grid'),document.querySelector('#about .tl-outer')],btns=document.querySelectorAll('.subnav button');
  function sub(n){subs.forEach(function(s,i){s.classList.add('sub');s.classList.toggle('show',i===n)});btns.forEach(function(b,i){b.setAttribute('aria-pressed',i===n)});$('about').scrollTop=0;fill()}
  btns.forEach(function(b,i){b.onclick=function(){sub(i);push(110)}});sub(0);

  /* phone landing page: the button sits in the middle, with the links beneath it */
  (function(c){c.parentNode.insertBefore($('mobile-hex-wrap'),c)})(document.querySelector('#hero .cta-row'));
  $('collaborate').appendChild(document.querySelector('footer'));
  /* every page opens with the same line: title on the left, its own switch on the right */
  ['projects','research','about'].forEach(function(id){
    var p=$(id),h=document.createElement('div');h.className='head';
    [p.querySelector('.panel-title'),p.querySelector('.panel-desc'),id==='projects'?$('viewmode'):p.querySelector(id==='about'?'.subnav':'.carousel-nav')].forEach(function(e){if(e)h.appendChild(e)});
    p._in.insertBefore(h,p._in.firstChild)});
  document.querySelectorAll('.tl-item').forEach(function(e){if(/[–-]\s*$/.test(e.querySelector('.tl-yr').textContent))e.classList.add('present')});   /* still running: a filled dot */
  document.querySelectorAll('.social-link').forEach(function(a){a.title=a.getAttribute('aria-label')||a.textContent.trim()});
  var ro=new ResizeObserver(function(es){es.forEach(function(e){fit(e.target._p||e.target)})});
  panels.forEach(function(p){p._in._p=p;ro.observe(p);ro.observe(p._in);fit(p)});
  addEventListener('resize',size);size();fill();show(route());wake();
})();
