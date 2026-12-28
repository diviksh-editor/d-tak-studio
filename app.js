(function(){
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } });
  }, {threshold:.15, rootMargin:'0px 0px -6% 0px'});

  /* word-by-word headline reveal */
  function split(el){
    if(el.dataset.split) return; el.dataset.split='1';
    (function walk(node){
      Array.prototype.slice.call(node.childNodes).forEach(function(n){
        if(n.nodeType===3){
          var frag=document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function(w){
            if(!w) return;
            if(/^\s+$/.test(w)){ frag.appendChild(document.createTextNode(w)); return; }
            var s=document.createElement('span'); s.className='w';
            var i=document.createElement('i'); i.textContent=w; s.appendChild(i); frag.appendChild(s);
          });
          node.replaceChild(frag,n);
        } else if(n.nodeType===1 && n.tagName!=='BR'){ walk(n); }
      });
    })(el);
    var ws=el.querySelectorAll('.w > i');
    ws.forEach(function(i,n){ i.style.transitionDelay=(n*40)+'ms'; });
  }
  if(!reduce){ document.querySelectorAll('.h1, .h2').forEach(split); }
  document.querySelectorAll('.h1, .h2').forEach(function(h){ io.observe(h); });

  /* block reveals */
  var blocks = document.querySelectorAll('.card, .stat, .flag, .res, .panel, .wcard, .rev, .audit, .about-stats div, .values span, .q, .kpi, .head, .lede, .report');
  blocks.forEach(function(b,n){ b.classList.add('rv'); b.style.transitionDelay = (n%4)*60 + 'ms'; io.observe(b); });

  /* intro: one deliberate sequence, then float settles in */
  requestAnimationFrame(function(){
    document.documentElement.classList.add('ready');
  });

  /* safety: never leave content hidden, even if the observer never fires */
  setTimeout(function(){
    document.querySelectorAll('.rv, .h1, .h2').forEach(function(e){ e.classList.add('in'); });
  }, 1600);

  /* counters */
  function count(el){
    var target=parseFloat(el.dataset.count), dec=parseInt(el.dataset.dec||'0',10);
    var pre=el.dataset.pre||'', suf=el.dataset.suf||'';
    var start=performance.now(), dur=900;
    function step(t){
      var p=Math.min((t-start)/dur,1), e=1-Math.pow(1-p,3);
      var v=target*e;
      el.textContent = pre + (dec? v.toFixed(dec) : Math.round(v).toLocaleString('en-US')) + suf;
      if(p<1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var cio=new IntersectionObserver(function(es){
    es.forEach(function(e){
      if(!e.isIntersecting) return;
      var el=e.target;
      if(reduce){ el.textContent=(el.dataset.pre||'')+(el.dataset.count)+(el.dataset.suf||''); }
      else count(el);
      cio.unobserve(el);
    });
  },{threshold:.4});
  document.querySelectorAll('[data-count]').forEach(function(el){ cio.observe(el); });

  /* bars: width to data-bar %, written synchronously.
     No observer: a bar at width 0 has no box, so an observer watching the bar
     itself never fires and the bar stays empty forever. */
  function fillBars(){
    document.querySelectorAll('[data-bar]').forEach(function(el){
      el.style.width = el.dataset.bar + '%';
    });
  }
  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', fillBars);
  } else {
    fillBars();
  }
  window.addEventListener('load', fillBars);

  /* funnel steps fill in sequence */
  var fio=new IntersectionObserver(function(es){
    es.forEach(function(e){
      if(!e.isIntersecting) return;
      var steps=e.target.querySelectorAll('[data-fstep]');
      steps.forEach(function(s,i){
        setTimeout(function(){ s.style.width=s.dataset.fstep+'%'; }, reduce?0:i*160);
      });
      fio.unobserve(e.target);
    });
  },{threshold:.3});
  document.querySelectorAll('.funnel').forEach(function(f){ fio.observe(f); });

  /* FAQ accordion */
  document.querySelectorAll('.q').forEach(function(q){
    var b=q.querySelector('button'), a=q.querySelector('.a');
    b.addEventListener('click', function(){
      var open=q.classList.contains('open');
      document.querySelectorAll('.q.open').forEach(function(o){
        o.classList.remove('open'); o.querySelector('.a').style.maxHeight='0px';
      });
      if(!open){ q.classList.add('open'); a.style.maxHeight=a.scrollHeight+'px'; }
    });
  });

  /* scroll progress */
  var bar=document.querySelector('.progress');
  if(bar){
    var upd=function(){
      var h=document.documentElement.scrollHeight-window.innerHeight;
      bar.style.width=(h>0?Math.min(window.scrollY/h,1):0)*100+'%';
    };
    window.addEventListener('scroll',upd,{passive:true});
    window.addEventListener('resize',upd); upd();
  }
})();
