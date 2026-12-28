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
    var inHero = !!el.closest('.hero');
    ws.forEach(function(i,n){ if(!inHero) i.style.transitionDelay=(n*40)+'ms'; });
  }
  if(!reduce){ document.querySelectorAll('.h1, .h2').forEach(split); }
  document.querySelectorAll('.h1, .h2').forEach(function(h){ io.observe(h); });

  /* block reveals */
  var blocks = document.querySelectorAll('.card, .stat, .flag, .res, .panel, .wcard, .rev, .audit, .about-stats div, .values span, .q, .kpi, .head, .report');
  blocks.forEach(function(b,n){ b.classList.add('rv'); b.style.transitionDelay = (n%4)*60 + 'ms'; io.observe(b); });

  /* intro: one deliberate sequence, then the float settles in.
     Two frames plus a forced reflow before the class lands, so the start state is painted
     first and the transitions have something to run from. Without this the browser applies
     the end state in the same frame and the whole sequence is a jump. */
  requestAnimationFrame(function(){
    requestAnimationFrame(function(){
      void document.body.offsetHeight;
      document.documentElement.classList.add('ready');
    });
  });

  /* safety: never leave content hidden, even if the observer never fires */
  setTimeout(function(){
    document.querySelectorAll('.rv, .h1, .h2').forEach(function(e){ e.classList.add('in'); });
  }, 1600);

  /* counters */
  function count(el){
    var target=parseFloat(el.dataset.count), dec=parseInt(el.dataset.dec||'0',10);
    var pre=el.dataset.pre||'', suf=el.dataset.suf||'';
    var start=performance.now(), dur=620;
    function step(t){
      var p=Math.min((t-start)/dur,1), e=1-Math.pow(1-p,3);
      var v=target*e;
      el.textContent = pre + (dec? v.toFixed(dec) : Math.round(v).toLocaleString('en-US')) + suf;
      if(p<1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var counters=[].slice.call(document.querySelectorAll('[data-count]'));
  var introStart=performance.now();
  var cio=new IntersectionObserver(function(es){
    es.forEach(function(e){
      if(!e.isIntersecting) return;
      var el=e.target, n=counters.indexOf(el);
      if(reduce){
        el.textContent=(el.dataset.pre||'')+(el.dataset.count)+(el.dataset.suf||'');
        cio.unobserve(el);
        return;
      }
      /* first paint: let the headline and the panel land before the numbers sweep */
      var since=performance.now()-introStart;
      var wait=Math.max(0, 1160-since) + (n%4)*80;
      setTimeout(function(){ count(el); }, wait);
      cio.unobserve(el);
    });
  },{threshold:.4});
  counters.forEach(function(el){ cio.observe(el); });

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

  /* menu */
  var burger=document.querySelector('.burger'), menu=document.getElementById('navmenu');
  if(burger&&menu){
    var setMenu=function(open){
      menu.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', open?'true':'false');
      burger.setAttribute('aria-label', open?'Close menu':'Open menu');
    };
    burger.addEventListener('click', function(e){
      e.stopPropagation();
      setMenu(!menu.classList.contains('open'));
    });
    menu.querySelectorAll('a').forEach(function(a){ a.addEventListener('click', function(){ setMenu(false); }); });
    document.addEventListener('keydown', function(e){ if(e.key==='Escape') setMenu(false); });
    document.addEventListener('click', function(e){
      if(menu.classList.contains('open') && !menu.contains(e.target) && !burger.contains(e.target)) setMenu(false);
    });
  }

  /* header tint once the page moves */
  var navEl=document.querySelector('.nav');

  /* scroll progress */
  var bar=document.querySelector('.progress');
  if(bar){
    var upd=function(){
      var h=document.documentElement.scrollHeight-window.innerHeight;
      bar.style.width=(h>0?Math.min(window.scrollY/h,1):0)*100+'%';
      if(navEl) navEl.classList.toggle('scrolled', window.scrollY>10);
    };
    window.addEventListener('scroll',upd,{passive:true});
    window.addEventListener('resize',upd); upd();
  }
})();
