(function(){
  /* v130: plain-class equivalents of :has(), which older Chrome ignores */
  function tag(sel, test, cls){
    [].slice.call(document.querySelectorAll(sel)).forEach(function(el){
      if(el.querySelector(test)) el.classList.add(cls);
    });
  }
  tag('.head', '.statement', 'has-stmt');
  tag('section', '.audit', 'sec-audit');
  tag('.rv', '.shot', 'has-shot');
})();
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
  var blocks = [];   /* v131: the universal reveal block below owns every revealable element */
  blocks.forEach(function(b,n){ b.classList.add('rv'); b.style.transitionDelay = (n%4)*60 + 'ms'; io.observe(b); });

  /* intro: one deliberate sequence, driven by the Web Animations API.
     A CSS transition only runs if the browser painted the start state first; on a slow
     phone the class that starts it can land in the same frame as the first paint, and the
     whole sequence collapses into a jump. A WAAPI animation plays from its own start time
     whatever the paint is doing, so the sequence looks the same on a throttled phone as on
     a laptop. It also waits for the first paint and the hero image, so it runs while the
     page is actually on screen instead of behind a blank load. */
  var heroImg = document.querySelector('.closing-shot img');
  var introT0 = performance.now();
  var introDone = false;

  function playIntro(){
    if(introDone) return;
    introDone = true;
    var root = document.documentElement;
    if(reduce || !(window.Element && Element.prototype.animate)){ root.classList.add('ready'); return; }
    root.classList.add('wa');
    var ease = 'cubic-bezier(.22,.68,.16,1)';
    function anim(el, frames, opts){
      if(!el) return;
      el.animate(frames, Object.assign({fill:'both'}, opts));
    }
    var lines = [].slice.call(document.querySelectorAll('.hero .h1 .ln'));
    anim(document.querySelector('.nav'), [{transform:'translateY(-18px)',opacity:0},{transform:'none',opacity:1}], {duration:600, easing:ease});
    anim(document.querySelector('.brand img'), [{transform:'scale(.82)',opacity:0},{transform:'scale(1)',opacity:1}], {duration:520, delay:40, easing:'cubic-bezier(.2,1.14,.3,1)'});
    /* the headline words are animated by CSS at load (v130), so they are not touched here:
       they must play on open whether or not anything scrolls, and never rest hidden */
    anim(document.querySelector('.hero-cta'), [{transform:'translateY(14px)',opacity:0},{transform:'none',opacity:1}], {duration:620, delay:660, easing:ease});
    root.classList.add('ready');
    introT0 = performance.now();
  }

  /* the opening: particles gather into the mark, the name arrives beside it,
     both fly up into the header, and only then the page opens */
  function runIntro(){
    var root = document.documentElement;
    var overlay = document.getElementById('intro');
    var finished = false;
    var timers = [];
    function later(fn, ms){ timers.push(setTimeout(fn, ms)); }
    var hard = setTimeout(function(){ done(); }, 3600);
    function done(){
      if(finished) return;
      finished = true;
      clearTimeout(hard);
      timers.forEach(clearTimeout);
      try{ if(overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay); }catch(e){}
      root.classList.remove('introing');
      playIntro();
    }
    if(!overlay || !root.classList.contains('introing') || reduce || !(window.Element && Element.prototype.animate)){ done(); return; }
    try{
      var logo = overlay.querySelector('.intro-logo'),
          word = overlay.querySelector('.intro-word'),
          inner = overlay.querySelector('.intro-inner'),
          mark = overlay.querySelector('.intro-mark'),
          stage = overlay.querySelector('.intro-stage');
      if(!logo || !inner || !stage || !mark){ done(); return; }

      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var BOX = 210;
      var mr = mark.getBoundingClientRect();
      var MW = Math.round(mr.width) || 72, MH = Math.round(mr.height) || 72;

      /* black dots, in one box centred on the mark, assembling into the logo itself */
      var cv = document.createElement('canvas');
      cv.style.cssText = 'position:absolute;left:50%;top:50%;width:' + BOX + 'px;height:' + BOX + 'px;margin:-' + (BOX/2) + 'px 0 0 -' + (BOX/2) + 'px;pointer-events:none;z-index:2';
      cv.width = Math.round(BOX*dpr); cv.height = Math.round(BOX*dpr);
      mark.appendChild(cv);
      var ctx = cv.getContext('2d');
      ctx.setTransform(dpr,0,0,dpr,0,0);

      var raw = (window.__PTS || '').split(';');
      var pts = [], seeds = [], c0 = BOX/2;
      var ox = c0 - MW/2, oy = c0 - MH/2;
      for(var i=0;i<raw.length;i++){
        var a2 = raw[i].split(',');
        if(a2.length < 2) continue;
        pts.push([ox + (+a2[0])*MW, oy + (+a2[1])*MH]);
        var ang = (i*2.39996) % 6.2832;
        var rr = 96 * (0.55 + ((i*29)%100)/220);
        seeds.push({dx: c0 + Math.cos(ang)*rr, dy: c0 + Math.sin(ang)*rr, d: (((i*13)%100)/100)*0.3});
      }
      var DUR = 780, t0 = performance.now();
      function frame(now){
        var t = Math.min((now-t0)/DUR, 1);
        ctx.clearRect(0,0,BOX,BOX);
        ctx.fillStyle = '#111827';
        for(var k=0;k<pts.length;k++){
          var s = seeds[k];
          var p = Math.min(Math.max((t - s.d)/(1 - s.d), 0), 1);
          var e = 1 - Math.pow(1-p, 3);
          ctx.globalAlpha = Math.min(1, p*2.2);
          var x = s.dx + (pts[k][0]-s.dx)*e, y = s.dy + (pts[k][1]-s.dy)*e;
          ctx.fillRect(x-1.1, y-1.1, 2.2, 2.2);
        }
        if(t < 1){ requestAnimationFrame(frame); }
        else {
          ctx.clearRect(0,0,BOX,BOX);
          setTimeout(function(){ if(cv.parentNode) cv.parentNode.removeChild(cv); }, 60);
          form();
        }
      }
      requestAnimationFrame(frame);

      /* the dots resolve into the mark */
      function form(){
        logo.animate([{opacity:0,transform:'scale(.94)'},{opacity:1,transform:'none'}],
          {duration:260, easing:'cubic-bezier(.2,1.14,.3,1)', fill:'both'});
        later(slide, 300);
      }

      /* the mark slides aside, the name arrives beside it */
      function slide(){
        var half = ((word.offsetWidth || 150) + 16) / 2;
        inner.animate([{transform:'none'},{transform:'translateX(' + (-half).toFixed(1) + 'px)'}],
          {duration:420, easing:'cubic-bezier(.22,.68,.16,1)', fill:'both'});
        later(function(){
          word.animate([{opacity:0,transform:'translateY(-50%) translateX(-12px)'},{opacity:1,transform:'translateY(-50%)'}],
            {duration:420, easing:'cubic-bezier(.22,.68,.16,1)', fill:'both'});
          later(fly, 460);
        }, 260);
      }

      /* both fly up and land exactly on the header logo */
      function fly(){
        var brand = document.querySelector('.brand');
        if(!brand){ done(); return; }
        var bimg = brand.querySelector('img') || brand;
        var b = bimg.getBoundingClientRect(), r = logo.getBoundingClientRect(), st = stage.getBoundingClientRect();
        if(!b.width || !r.width){ done(); return; }
        var sc = Math.max(.04, Math.min(1, b.width / r.width));
        var dx = (b.left + b.width/2) - (r.left + r.width/2);
        var dy = (b.top + b.height/2) - (r.top + r.height/2);
        stage.style.transformOrigin = ((r.left + r.width/2 - st.left).toFixed(1))+'px ' + ((r.top + r.height/2 - st.top).toFixed(1))+'px';
        word.animate([{opacity:1},{opacity:0}], {duration:240, delay:360, fill:'both'});
        var a3 = stage.animate([{transform:'none'},{transform:'translate('+dx.toFixed(1)+'px,'+dy.toFixed(1)+'px) scale('+sc.toFixed(3)+')'}],
          {duration:640, easing:'cubic-bezier(.5,0,.2,1)', fill:'both'});
        a3.onfinish = done;
      }
    }catch(e){ done(); }
  }
  requestAnimationFrame(function(){ requestAnimationFrame(function(){ setTimeout(runIntro, 20); }); });

  /* back/forward cache: replay instead of landing on a page that already finished */
  window.addEventListener('pageshow', function(e){
    if(!e.persisted || reduce) return;
    document.querySelectorAll('.hero .h1 .w > i, .hero-visual, .hero .kicker, .hero .hero-sub, .hero-cta, .scale, .brand img, .nav').forEach(function(el){
      el.getAnimations().forEach(function(a){ a.cancel(); });
    });
    introDone = false;
    runIntro();
  });

  /* safety: never leave content hidden, even if the observer never fires.
     Only what is on screen right now is force-revealed, so anything below the
     fold still plays its own entrance when it is scrolled to. */
  setTimeout(function(){
    var h = window.innerHeight || 800;
    document.querySelectorAll('.rv, .h1, .h2').forEach(function(e){
      var r = e.getBoundingClientRect();
      if(r.top < h * 0.96 && r.bottom > 0) e.classList.add('in');
    });
  }, 1000);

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
  /* resting state is the FINAL number: the page is correct even if the sweep never runs */
  function finalText(el){
    var dec=parseInt(el.dataset.dec||'0',10), v=parseFloat(el.dataset.count);
    return (el.dataset.pre||'') + (dec? v.toFixed(dec) : Math.round(v).toLocaleString('en-US')) + (el.dataset.suf||'');
  }
  var onScreenAtLoad=[];
  counters.forEach(function(el){
    var r=el.getBoundingClientRect(), h=window.innerHeight||800;
    if(r.top < h && r.bottom > 0) onScreenAtLoad.push(el);
    el.textContent=finalText(el);
  });
  var cio=new IntersectionObserver(function(es){
    es.forEach(function(e){
      if(!e.isIntersecting) return;
      if(onScreenAtLoad.indexOf(e.target) >= 0){ cio.unobserve(e.target); return; }
      if(e.target.closest && e.target.closest('.scale')){ cio.unobserve(e.target); return; }
      var el=e.target, n=counters.indexOf(el);
      if(reduce){
        el.textContent=(el.dataset.pre||'')+(el.dataset.count)+(el.dataset.suf||'');
        cio.unobserve(el);
        return;
      }
      /* first paint: let the headline and the panel land before the numbers sweep */
      var since=performance.now()-introT0;
      var wait=Math.max(0, 1400-since) + (n%4)*80;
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

  /* scroll motion: the page moves as it is read.
     Everything here is additive. The finished state is already in the document, so with no
     JS, no motion or no observer every number, flag and image is still there. */
  var easeS = 'cubic-bezier(.22,.68,.16,1)';
  function whenSeen(el, cb, opts){
    if(!el || !('IntersectionObserver' in window)) return;
    var o = new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting){ cb(e.target); o.unobserve(e.target); } });
    }, opts || {threshold:.2, rootMargin:'0px 0px -8% 0px'});
    o.observe(el);
  }

  /* bars fill when their block comes into view */
  document.querySelectorAll('.res, .panel, .report').forEach(function(host){
    whenSeen(host, function(){
      if(reduce) return;
      host.querySelectorAll('[data-bar]').forEach(function(el, i){
        if(!el.animate) return;
        el.animate([{width:'0%'},{width:(el.dataset.bar||0)+'%'}], {duration:900, delay:i*90, easing:easeS, fill:'both'});
      });
    });
  });

  /* portfolio: the image wipes up inside its frame as the row arrives */
  document.querySelectorAll('.wcard').forEach(function(card){
    whenSeen(card, function(){
      if(reduce) return;
      var shot = card.querySelector('.shot'), img = card.querySelector('.shot img');
      if(shot && shot.animate){
        shot.animate([{opacity:0},{opacity:1}], {duration:520, easing:'ease-out', fill:'both'});
      }
      if(img && img.animate){
        img.animate([{transform:'scale(1.03)'},{transform:'scale(1)'}], {duration:700, easing:'ease-out', fill:'both'});
      }
    });
  });

  /* the map: pins land one after another, labels settle with them */
  whenSeen(document.querySelector('.world'), function(map){
    if(reduce) return;
    map.querySelectorAll('.pin').forEach(function(p, i){
      if(!p.animate) return;
      p.animate([{opacity:0, transform:'translate(-50%,-50%) scale(.4)'},{opacity:1, transform:'translate(-50%,-50%) scale(1)'}],
        {duration:560, delay:i*110, easing:'cubic-bezier(.2,1.14,.3,1)', fill:'both'});
      var tag = p.querySelector('.pin-tag');
      if(tag) tag.animate([{opacity:0, translate:'0 8px'},{opacity:1, translate:'0 0'}],
        {duration:520, delay:i*110+140, easing:easeS, fill:'both'});
    });
  });

  /* flags arrive in sequence */
  whenSeen(document.querySelector('.flags'), function(row){
    if(reduce) return;
    row.querySelectorAll('.flag').forEach(function(f, i){
      if(!f.animate) return;
      f.animate([{opacity:0, transform:'translateY(14px)'},{opacity:1, transform:'none'}], {duration:620, delay:i*70, easing:easeS, fill:'both'});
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

  /* ---- micro motion pass ---- */
  /* the map: dots rush in from every edge and lock into the land, then the countries resolve */
  whenSeen(document.querySelector('.world'), function(w){
    if(reduce){ w.classList.add('live'); return; }
    if(window.innerWidth < 760){
      var pm = w.querySelector('.world-map--phone');
      if(pm) pm.classList.add('live');
      w.classList.add('live');
      return;
    }
    var field = w.querySelector('.dotfield');
    var qs = w.querySelectorAll('.dq');
    if(!field || !qs.length || !field.animate){ w.classList.add('live'); return; }
    field.classList.add('on');
    [].slice.call(qs).forEach(function(q, i){
      if(!q.animate) return;
      q.animate([{transform:q.dataset.from||getComputedStyle(q).transform},{transform:'translate(0px,0px)'}],
        {duration:900, delay:i*130, easing:'cubic-bezier(.22,.68,.16,1)', fill:'both'});
    });
    setTimeout(function(){
      if(field.animate) field.animate([{opacity:1},{opacity:0}], {duration:520, fill:'both'});
      w.classList.add('live');
      setTimeout(function(){ field.style.display='none'; }, 620);
    }, 1700);
  }, {threshold:.12});

  /* the years line fills like a timeline */
  whenSeen(document.querySelector('.tl'), function(tl){
    var f = tl.querySelector('[data-tl]');
    if(!f || !f.animate || reduce) return;
    f.animate([{width:'0%'},{width:'100%'}], {duration:1500, easing:'cubic-bezier(.22,.68,.16,1)', fill:'both'});
  }, {threshold:.5});

  /* the statement arrives line by line */
  document.querySelectorAll('.statement').forEach(function(st){
    whenSeen(st, function(){
      if(reduce) return;
      st.querySelectorAll('.st-l').forEach(function(l,i){
        if(!l.animate) return;
        l.animate([{opacity:0,transform:'translateY(20px)'},{opacity:1,transform:'none'}],
          {duration:780, delay:i*110, easing:'cubic-bezier(.22,.68,.16,1)', fill:'both'});
      });
    }, {threshold:.25});
  });

  /* brand marks ease in, one after another */
  document.querySelectorAll('.marks').forEach(function(row){
    whenSeen(row, function(){
      if(reduce) return;
      row.querySelectorAll('.mark').forEach(function(m,i){
        if(!m.animate) return;
        m.animate([{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none'}],
          {duration:540, delay:i*80, easing:easeS, fill:'both'});
      });
    }, {threshold:.35});
  });

  /* the closing frame drifts as it is scrolled past */
  var closingImg = document.querySelector('.closing-shot img');
  if(closingImg && !reduce){
    var drift = function(){
      var r = closingImg.getBoundingClientRect();
      if(r.bottom < -80 || r.top > window.innerHeight + 80) return;
      var p = (r.top + r.height/2 - window.innerHeight/2)/window.innerHeight;
      closingImg.style.transform = 'translateY(' + (p*-26).toFixed(1) + 'px) scale(1.07)';
    };
    window.addEventListener('scroll', drift, {passive:true});
    window.addEventListener('resize', drift);
    drift();
  }

  /* ---- v50 motion pass: parallax, section stagger, slower tells ---- */
  (function(){
    if(reduce) return;
    var raf = false;
    function parallax(){
      raf = false;
      var hero = document.querySelector('.hero');
      if(hero){
        var hr = hero.getBoundingClientRect();
        if(hr.bottom > -200 && hr.top < window.innerHeight + 200){
          hero.style.setProperty('--hy', (Math.min(window.scrollY, 900) * 0.16).toFixed(1));
        }
      }
      var world = document.querySelector('.world');
      if(world){
        var wr = world.getBoundingClientRect();
        if(wr.bottom > -300 && wr.top < window.innerHeight + 300){
          var wp = (wr.top + wr.height/2 - window.innerHeight/2) / window.innerHeight;
          world.style.setProperty('--wy', (wp * -34).toFixed(1));
        }
      }
      document.querySelectorAll('.wcard .shot').forEach(function(shot){
        var r = shot.getBoundingClientRect();
        if(r.bottom < -120 || r.top > window.innerHeight + 120) return;
        var p = (r.top + r.height/2 - window.innerHeight/2) / window.innerHeight;
        shot.style.setProperty('--sy', (p * -28).toFixed(1));
      });
    }
    function onScroll(){ if(!raf){ raf = true; requestAnimationFrame(parallax); } }
    window.addEventListener('scroll', onScroll, {passive:true});
    window.addEventListener('resize', onScroll);
    parallax();

    /* every section: headline, then sub, then its blocks, 100ms apart */
    var secs = document.querySelectorAll('.sec, .hero-rest');
    [].slice.call(secs).forEach(function(sec){
      var kids = [].slice.call(sec.children).filter(function(k){
        return k.nodeType === 1 && !k.classList.contains('mv') && k.getBoundingClientRect().height > 0;
      });
      var inner = sec.querySelector('.wrap') ? [].slice.call(sec.querySelector('.wrap').children) : [];
      var targets = inner.length ? inner : kids;
      targets.forEach(function(k, i){
        if(k.classList.contains('rv') || k.querySelector('.rv')) return;
        k.classList.add('mv');
        k.style.transitionDelay = Math.min(i * 100, 500) + 'ms';
      });
    });
    if('IntersectionObserver' in window){
      var mio = new IntersectionObserver(function(es){
        es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); mio.unobserve(e.target); } });
      }, {threshold:.08, rootMargin:'0px 0px -5% 0px'});
      document.querySelectorAll('.mv').forEach(function(el){ mio.observe(el); });
      setTimeout(function(){ document.querySelectorAll('.mv').forEach(function(el){ el.classList.add('in'); }); }, 4000);
    } else {
      document.querySelectorAll('.mv').forEach(function(el){ el.classList.add('in'); });
    }
  })();

  /* every card leans a hair toward the pointer */
  if(!reduce && window.matchMedia('(hover:hover)').matches){
    document.querySelectorAll('.card, .flag, .wcard').forEach(function(el){
      el.addEventListener('pointermove', function(e){
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left)/r.width - .5, y = (e.clientY - r.top)/r.height - .5;
        el.style.transform = 'translateY(-6px) rotateX(' + (-y*2.2).toFixed(2) + 'deg) rotateY(' + (x*2.2).toFixed(2) + 'deg)';
      });
      el.addEventListener('pointerleave', function(){ el.style.transform = ''; });
    });
  }
})();

/* --- stats rail: draw the lines, pop the flags, tick the years --- */
(function(){
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  [].slice.call(document.querySelectorAll('.scale')).forEach(function(el){
    if(reduce || !('IntersectionObserver' in window)){ el.classList.add('live'); return; }
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting){ el.classList.add('live'); io.disconnect(); } });
    }, {threshold:.2});
    io.observe(el);
  });
  [].slice.call(document.querySelectorAll('.tl-years .yr')).forEach(function(el){
    var from = +el.dataset.from || 2019, to = +el.dataset.to || 2026;
    if(reduce || !('IntersectionObserver' in window)){ el.textContent = to; return; }
    var done = false;
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){
        if(!e.isIntersecting || done) return;
        done = true; io.disconnect();
        var t0 = performance.now(), dur = 2600;
        (function step(t){
          var p = Math.min(1, (t - t0) / dur);
          el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3)));
          if(p < 1) requestAnimationFrame(step);
        })(t0);
      });
    }, {threshold:.3});
    io.observe(el);
  });
})();

  /* the whole world on both widths: all countries visible, nothing cropped */
  (function(){
    var maps = [].slice.call(document.querySelectorAll('.world-map--phone, .world-map--desk'));
    if(!maps.length) return;
    var VB = '-165 -280 1470 940';
    function fit(){
      maps.forEach(function(svg){
        svg.setAttribute('viewBox', VB);
        svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      });
    }
    fit();
    window.addEventListener('resize', fit);
    setTimeout(fit, 400);
  })();


/* --- stats numbers count up in sequence: 7+, then 120+, then 18+ --- */
/* --- starts when the strip is on screen AND he is moving the page, so it --- */
/* --- cannot burn off before he looks. Slow enough to see. --- */
(function(){
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var scale = document.querySelector('.scale');
  if(!scale) return;
  var nums = [].slice.call(scale.querySelectorAll('.sc-n'));
  if(!nums.length) return;
  var DUR = 1700, STAGGER = 700;
  function finalOf(el){ return (el.dataset.pre || '') + el.dataset.count + (el.dataset.suf || ''); }
  function zero(el){ el.textContent = (el.dataset.pre || '') + '0' + (el.dataset.suf || ''); }
  function count(el, dur){
    var target = parseFloat(el.dataset.count || '0') || 0;
    var suf = el.dataset.suf || '', pre = el.dataset.pre || '';
    var t0 = performance.now();
    (function step(t){
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = pre + Math.round(target * e) + suf;
      if(p < 1) requestAnimationFrame(step); else el.textContent = finalOf(el);
    })(t0);
  }
  var timers = [], running = false;
  function clearTimers(){ timers.forEach(clearTimeout); timers = []; }
  function run(){
    clearTimers();
    running = true;
    if(reduce){ nums.forEach(function(el){ el.textContent = finalOf(el); }); running = false; return; }
    nums.forEach(zero);
    nums.forEach(function(el, i){
      timers.push(setTimeout(function(){ count(el, DUR); }, i * STAGGER));
    });
    timers.push(setTimeout(function(){ running = false; }, nums.length * STAGGER + DUR + 120));
  }
  function reset(){ if(running) return; clearTimers(); nums.forEach(zero); }
  function inView(){
    var r = scale.getBoundingClientRect(), h = window.innerHeight || 800;
    return r.top < h * 0.8 && r.bottom > h * 0.15;
  }
  if(reduce){ run(); return; }
  var firstScroll = false;
  function onScroll(){
    if(!firstScroll){ firstScroll = true; if(inView() && !running) run(); return; }
    if(inView() && !running && !timers.length) run();
  }
  window.addEventListener('scroll', onScroll, {passive:true});
  window.addEventListener('touchmove', onScroll, {passive:true});
  window.addEventListener('wheel', onScroll, {passive:true});
  if('IntersectionObserver' in window){
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){
        if(!e.isIntersecting){ reset(); return; }
        // it is on screen: hold at zero until he actually moves the page
        if(!running) nums.forEach(zero);
      });
    }, {threshold:.5});
    io.observe(scale);
  }
  // if the strip is on screen when the page settles, count straight away:
  // never leave 0+ sitting there
  setTimeout(function(){
    if(!running && !timers.length && inView()) run();
  }, 1000);
  // and as a last resort, never leave zeros on screen
  setTimeout(function(){
    if(!running && !timers.length && nums[0].textContent !== finalOf(nums[0]) && inView()) run();
  }, 7000);
})();

/* --- map: the six countries carry their own flag colours, drawn as plain --- */
/* --- rects clipped by each country's own outline, so nothing can bleed. --- */
(function(){
  var NS = 'http://www.w3.org/2000/svg';
  var order = ['ca','us','gb','de','es','ng'];
  var maps = [].slice.call(document.querySelectorAll('.world-map--phone, .world-map--desk'));
  if(!maps.length) return;

  function rect(x, y, w, h, c, clip){
    var r = document.createElementNS(NS,'rect');
    r.setAttribute('x', x.toFixed(2)); r.setAttribute('y', y.toFixed(2));
    r.setAttribute('width', Math.max(w,0.1).toFixed(2)); r.setAttribute('height', Math.max(h,0.1).toFixed(2));
    r.setAttribute('fill', c);
    if(clip) r.setAttribute('clip-path', 'url(#' + clip + ')');
    return r;
  }

  maps.forEach(function(svg, mi){
    var defs = svg.querySelector('defs');
    if(!defs){ defs = document.createElementNS(NS,'defs'); svg.insertBefore(defs, svg.firstChild); }
    order.forEach(function(k){
      var p = svg.querySelector('.pcty--' + k);
      if(!p) return;
      // Alaska belongs to the US: add its outline as a subpath so the flag covers it too
      if(k === 'us'){
        var dNow = p.getAttribute('d') || '';
        if(dNow.indexOf('L-92,-168') < 0){
          p.setAttribute('d', dNow + ' M-92,-168 L-46,-178 L-18,-158 L-30,-132 L-8,-116 L-20,-104 L-42,-122 L-70,-124 L-84,-142 Z');
        }
      }
      p.style.setProperty('display','inline','important');
      var b;
      try { b = p.getBBox(); } catch(e){ return; }
      if(!b || !b.width) return;
      // clip = the country's own path, so every rect is cut to the outline
      var clipId = 'cc-' + k + '-' + mi;
      var cp = document.createElementNS(NS,'clipPath');
      cp.setAttribute('id', clipId);
      cp.setAttribute('clipPathUnits','userSpaceOnUse');
      var clone = p.cloneNode(false);
      clone.removeAttribute('style'); clone.removeAttribute('class'); clone.removeAttribute('fill');
      cp.appendChild(clone);
      defs.appendChild(cp);

      // draw the flag on the country's main landmass, but clip it to the whole country
      var fb = b, dd = p.getAttribute('d') || '';
      var subs = dd.split(/(?=[Mm])/).filter(function(t){ return t.trim().length > 8; });
      if(subs.length > 1){
        var best = null, bestArea = 0, probe = document.createElementNS(NS,'path');
        probe.setAttribute('visibility','hidden');
        p.parentNode.appendChild(probe);
        subs.forEach(function(sub){
          probe.setAttribute('d', sub);
          var bb = probe.getBBox(), ar = bb.width * bb.height;
          if(ar > bestArea){ bestArea = ar; best = bb; }
        });
        probe.parentNode.removeChild(probe);
        if(best && best.width > 0) fb = best;
      }
      var x = fb.x, y = fb.y, w = fb.width, h = fb.height, g = document.createElementNS(NS,'g');
      if(k === 'ca'){
        g.appendChild(rect(x, y, w/4, h, '#D80621', clipId));
        g.appendChild(rect(x + w/4, y, w/2, h, '#FFFFFF', clipId));
        g.appendChild(rect(x + w*0.75, y, w/4, h, '#D80621', clipId));
        // the maple leaf: drawn straight into map units and centred on the white
        // band, so it cannot drift off the band or land in the sea
        var LEAF = 'M50 2 58 18 63 14 64 26 74 20 73 32 85 27 82 40 92 38 87 50 97 48 ' +
                   '86 61 93 70 72 74 74 86 63 82 64 92 50 86 36 92 37 82 26 86 28 74 ' +
                   '7 70 14 61 3 48 13 50 8 40 18 38 15 27 27 32 26 20 36 26 37 14 42 18Z';
        // leaf art spans x 3..97, y 2..92
        var ls = (w * 0.161) / 94;
        var lx = (x + w/2) - 50*ls;
        var ly = (y + h/2) - 47*ls;
        // the clip sits on an untransformed parent: a transform on the clipped
        // element would move its clip with it
        var clipG = document.createElementNS(NS,'g');
        clipG.setAttribute('clip-path','url(#' + clipId + ')');
        var wrap = document.createElementNS(NS,'g');
        wrap.setAttribute('transform','translate(' + lx.toFixed(2) + ',' + ly.toFixed(2) + ') scale(' + ls.toFixed(5) + ')');
        var leaf = document.createElementNS(NS,'path');
        leaf.setAttribute('d', LEAF);
        leaf.setAttribute('fill','#D80621');
        wrap.appendChild(leaf);
        clipG.appendChild(wrap);
        g.appendChild(clipG);
      } else if(k === 'us'){
        g.appendChild(rect(x, y, w, h, '#FFFFFF', clipId));
        for(var i = 0; i < 13; i += 2) g.appendChild(rect(x, y + i*h/13, w, h/13, '#B22234', clipId));
        g.appendChild(rect(x, y, w*0.42, h*7/13, '#3C3B6E', clipId));
        // stars: 5 rows, offset alternate rows, inside the canton
        var cw = w*0.42, ch = h*7/13, sr = Math.max(ch*0.045, 0.18);
        for(var row = 0; row < 5; row++){
          var cols = (row % 2 === 0) ? 5 : 4;
          for(var col = 0; col < cols; col++){
            var cx = x + cw * ((col + (row % 2 === 0 ? 1 : 1.5)) / 6.2);
            var cy = y + ch * ((row + 0.9) / 5.6);
            var st = document.createElementNS(NS,'circle');
            st.setAttribute('cx', cx.toFixed(2)); st.setAttribute('cy', cy.toFixed(2));
            st.setAttribute('r', sr.toFixed(2)); st.setAttribute('fill', '#FFFFFF');
            st.setAttribute('clip-path', 'url(#' + clipId + ')');
            g.appendChild(st);
          }
        }
        // Alaska: same flag over its own outline, so the whole US reads as one marked country
        var akProbe = document.createElementNS(NS,'path');
        akProbe.setAttribute('visibility','hidden');
        p.parentNode.appendChild(akProbe);
        var akB = null;
        subs.forEach(function(sub){
          akProbe.setAttribute('d', sub);
          var bb = akProbe.getBBox();
          if(bb.y < -140 && bb.width > 18) akB = bb;
        });
        akProbe.parentNode.removeChild(akProbe);
        if(akB){
          g.appendChild(rect(akB.x, akB.y, akB.width, akB.height, '#FFFFFF', clipId));
          for(var ja = 0; ja < 13; ja += 2) g.appendChild(rect(akB.x, akB.y + ja*akB.height/13, akB.width, akB.height/13, '#B22234', clipId));
          g.appendChild(rect(akB.x, akB.y, akB.width*0.42, akB.height*7/13, '#3C3B6E', clipId));
        }
      } else if(k === 'gb'){
        g.appendChild(rect(x, y, w, h, '#012169', clipId));
        var s1 = document.createElementNS(NS,'path');
        s1.setAttribute('d','M'+x+' '+y+'L'+(x+w)+' '+(y+h)+'M'+(x+w)+' '+y+'L'+x+' '+(y+h));
        s1.setAttribute('stroke','#FFFFFF'); s1.setAttribute('stroke-width',(h*0.22).toFixed(2)); s1.setAttribute('fill','none');
        s1.setAttribute('clip-path','url(#' + clipId + ')');
        g.appendChild(s1);
        var s2 = document.createElementNS(NS,'path');
        s2.setAttribute('d','M'+x+' '+y+'L'+(x+w)+' '+(y+h)+'M'+(x+w)+' '+y+'L'+x+' '+(y+h));
        s2.setAttribute('stroke','#C8102E'); s2.setAttribute('stroke-width',(h*0.11).toFixed(2)); s2.setAttribute('fill','none');
        s2.setAttribute('clip-path','url(#' + clipId + ')');
        g.appendChild(s2);
        g.appendChild(rect(x + w/2 - h*0.17, y, h*0.34, h, '#FFFFFF', clipId));
        g.appendChild(rect(x, y + h/2 - h*0.17, w, h*0.34, '#FFFFFF', clipId));
        g.appendChild(rect(x + w/2 - h*0.1, y, h*0.2, h, '#C8102E', clipId));
        g.appendChild(rect(x, y + h/2 - h*0.1, w, h*0.2, '#C8102E', clipId));
      } else if(k === 'de'){
        g.appendChild(rect(x, y, w, h/3, '#000000', clipId));
        g.appendChild(rect(x, y + h/3, w, h/3, '#DD0000', clipId));
        g.appendChild(rect(x, y + 2*h/3, w, h/3, '#FFCE00', clipId));
      } else if(k === 'es'){
        g.appendChild(rect(x, y, w, h/4, '#AA151B', clipId));
        g.appendChild(rect(x, y + h/4, w, h/2, '#F1BF00', clipId));
        g.appendChild(rect(x, y + 3*h/4, w, h/4, '#AA151B', clipId));
      } else if(k === 'ng'){
        g.appendChild(rect(x, y, w/3, h, '#008751', clipId));
        g.appendChild(rect(x + w/3, y, w/3, h, '#FFFFFF', clipId));
        g.appendChild(rect(x + 2*w/3, y, w/3, h, '#008751', clipId));
      }
      p.style.setProperty('fill','#B7D3F1','important');
      p.style.setProperty('stroke','none','important');
      p.parentNode.insertBefore(g, p.nextSibling);
      var o = p.cloneNode(false);
      o.removeAttribute('class'); o.removeAttribute('style');
      o.setAttribute('fill','none');
      o.setAttribute('stroke','#0B4A85');
      o.setAttribute('stroke-width','1.6');
      o.setAttribute('stroke-opacity','.55');
      o.setAttribute('stroke-linejoin','round');
      o.setAttribute('pointer-events','none');
      p.parentNode.insertBefore(o, g.nextSibling);
    });
  });

  var maps2 = maps;
  maps2.forEach(function(svg){
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(reduce || !('IntersectionObserver' in window)){ svg.classList.add('live'); return; }
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting){ svg.classList.add('live'); io.unobserve(svg); } });
    }, {threshold:.1});
    io.observe(svg);
    setTimeout(function(){ svg.classList.add('live'); }, 2600);
  });
})();

/* --- every card reveals itself when it actually comes into view, and a --- */
/* --- view-scoped fail-safe means nothing can stay invisible on screen. --- */
(function(){
  var SEL = '.rv, .wcard, .card, .rev, .report, .stat, .q, .head, .audit, .res, .panel, .values span, .wcard .body';
  var seen = [];
  [].slice.call(document.querySelectorAll(SEL)).forEach(function(e){ if(seen.indexOf(e) < 0) seen.push(e); });
  var els = seen;
  if(!els.length) return;
  function vh(){ return window.innerHeight || 800; }
  function inView(el, mult){
    var r = el.getBoundingClientRect(), h = vh();
    return r.top < h * (mult || 1.05) && r.bottom > 0;
  }
  function reveal(el){
    if(!el || el.classList.contains('in')) return;
    el.classList.add('rv-pre');
    void el.offsetWidth;
    el.classList.add('rv-go');
    setTimeout(function(){ el.classList.remove('rv-pre'); el.classList.remove('rv-go'); el.classList.add('in'); }, 1500);
  }
  function check(){
    els.forEach(function(el){
      if(el.classList.contains('in')) return;
      // 1.5 screens of slack: anything close to the viewport reveals now, so a
      // missed observer can never leave a card invisible on screen
      if(inView(el, 0.9)) reveal(el);
    });
  }
  // stagger each card inside its own group so they arrive one after another
  els.forEach(function(el){
    var p = el.parentNode, i = 0, c = el;
    while(c && c.previousElementSibling){ i++; c = c.previousElementSibling; }
    el.style.setProperty('--i', i);
  });
  if('IntersectionObserver' in window){
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting){ reveal(e.target); io.unobserve(e.target); } });
    }, {threshold:.15, rootMargin:'0px 0px -10% 0px'});
    els.forEach(function(el){ io.observe(el); });
  }
  window.addEventListener('scroll', check, {passive:true});
  window.addEventListener('resize', check);
  window.addEventListener('load', check);
  // let the first paint show the resting state, then reveal: an on-screen card
  // still plays its full transition instead of appearing already finished
  requestAnimationFrame(function(){ setTimeout(check, 120); });
  // fail-safe: only ever reveals what is on screen, so a missed trigger cannot
  // leave a card blank, and a card still below the fold keeps its animation
  var n = 0;
  var t = setInterval(function(){
    check();
    if(++n > 40) clearInterval(t);
  }, 700);
})();

/* --- map entrance: the map settles in and the flag row follows, only when seen --- */
(function(){
  var map = document.querySelector('.world-map--phone') || document.querySelector('.world-map');
  var row = document.querySelector('.ctyline');
  if(!map && !row) return;
  function vh(){ return window.innerHeight || 800; }
  function near(el){ var r = el.getBoundingClientRect(); return r.top < vh()*0.9 && r.bottom > 0; }
  function go(){
    if(map && !map.classList.contains('live') && near(map)) map.classList.add('live');
    if(row && !row.classList.contains('live') && near(row)) row.classList.add('live');
  }
  if('IntersectionObserver' in window){
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('live'); io.unobserve(e.target); } });
    }, {threshold:.15});
    if(map) io.observe(map);
    if(row) io.observe(row);
  }
  window.addEventListener('scroll', go, {passive:true});
  window.addEventListener('resize', go);
  go();
  var n = 0, t = setInterval(function(){ go(); if(++n > 40) clearInterval(t); }, 700);
})();

/* v126: fixed masked blur layer behind the transparent header */
(function(){
  function build(){
    var nav=document.querySelector('.nav');
    if(!nav||document.querySelector('.nav-blur')) return;
    var d=document.createElement('div');
    d.className='nav-blur'; d.setAttribute('aria-hidden','true');
    document.body.appendChild(d);
    function size(){ d.style.height=(nav.offsetHeight+30)+'px'; }
    size();
    if(window.ResizeObserver){ new ResizeObserver(size).observe(nav); }
    window.addEventListener('resize',size);
    window.addEventListener('orientationchange',size);
    setTimeout(size,600); setTimeout(size,2000);
  }
  if(document.readyState==='loading'){ document.addEventListener('DOMContentLoaded',build); } else { build(); }
})();
