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
  var blocks = document.querySelectorAll('.card, .stat, .res, .panel, .wcard .body, .rev, .audit, .values span, .q, .head, .report');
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
    [].slice.call(document.querySelectorAll('.hero .h1 .w > i')).forEach(function(i){
      var idx = Math.max(0, lines.indexOf(i.closest('.ln')));
      anim(i, [{transform:'translateY(112%)'},{transform:'translateY(0)'}], {duration:900, delay:120 + idx*150, easing:ease});
    });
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
  var cio=new IntersectionObserver(function(es){
    es.forEach(function(e){
      if(!e.isIntersecting) return;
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
    /* v150: the header must never keep its solid band at the top of the page.
       Re-run the check once the intro has finished and once everything is loaded,
       so a stale class from the intro cannot leave a bar over the hero. */
    window.addEventListener('load',upd);
    setTimeout(upd,50); setTimeout(upd,600); setTimeout(upd,1600); setTimeout(upd,3200);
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

  /* the whole world on a phone and on a desktop.
     v141: the old code framed only the six highlighted countries, so the frame
     stopped at the right edge of Europe and Asia was cut off. Frame the whole
     world silhouette instead, stopping above Antarctica to keep the height sane. */
  (function(){
    var maps = [].slice.call(document.querySelectorAll('.world-map--phone, .world-map--desk'));
    if(!maps.length) return;
    function fit(){
      var b = null;
      try { var land = maps[0].querySelector('.landmass'); if(land) b = land.getBBox(); } catch(e){}
      var vx = -160, vy = -265, vw = 1440, vh = 930;
      if(b && b.width > 0){
        vx = b.x; vy = b.y; vw = b.width;
        vh = Math.round(b.width * (930 / 1440));
      }
      maps.forEach(function(svg){
        svg.setAttribute('viewBox', [vx.toFixed(1), vy.toFixed(1), vw.toFixed(1), vh.toFixed(1)].join(' '));
        svg.setAttribute('preserveAspectRatio','xMidYMid meet');
      });
    }
    fit();
    window.addEventListener('resize', fit);
    setTimeout(fit, 400);
  })();

  /* v141: portfolio images settle once, when their card actually comes into view.
     Transform only, so the photo is fully painted at every frame. */
  (function(){
    var cards = [].slice.call(document.querySelectorAll('.wcard'));
    if(!cards.length) return;
    if(!('IntersectionObserver' in window)){
      cards.forEach(function(c){ c.classList.add('imgin'); });
      return;
    }
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){
        if(!e.isIntersecting) return;
        e.target.classList.add('imgin');
        io.unobserve(e.target);
      });
    }, {threshold:0.25});
    cards.forEach(function(c){ io.observe(c); });
  })();

  /* v142: one small round pin per country - a blue dot with that country's
     flag inside it - sitting on the country. The blue fill underneath stays. */
  (function(){
    var NS = 'http://www.w3.org/2000/svg';
    var ART = {
      ca:'<rect width="3" height="2" fill="#D52B1E"/><rect x="0.75" width="1.5" height="2" fill="#fff"/><rect x="2.25" width="0.75" height="2" fill="#D52B1E"/>',
      us:'<rect width="3" height="2" fill="#fff"/><rect y="0" width="3" height="0.154" fill="#B22234"/><rect y="0.308" width="3" height="0.154" fill="#B22234"/><rect y="0.615" width="3" height="0.154" fill="#B22234"/><rect y="0.923" width="3" height="0.154" fill="#B22234"/><rect y="1.231" width="3" height="0.154" fill="#B22234"/><rect y="1.538" width="3" height="0.154" fill="#B22234"/><rect y="1.846" width="3" height="0.154" fill="#B22234"/><rect width="1.35" height="1.077" fill="#3C3B6E"/>',
      gb:'<rect width="3" height="2" fill="#012169"/><path d="M0 0 3 2M3 0 0 2" stroke="#fff" stroke-width=".4"/><path d="M0 0 3 2M3 0 0 2" stroke="#C8102E" stroke-width=".24"/><path d="M1.5 0V2M0 1H3" stroke="#fff" stroke-width=".667"/><path d="M1.5 0V2M0 1H3" stroke="#C8102E" stroke-width=".4"/>',
      de:'<rect width="3" height="0.667" fill="#000"/><rect y="0.667" width="3" height="0.667" fill="#DD0000"/><rect y="1.333" width="3" height="0.667" fill="#FFCE00"/>',
      es:'<rect width="3" height="2" fill="#AA151B"/><rect y="0.5" width="3" height="1" fill="#F1BF00"/>',
      ng:'<rect width="3" height="2" fill="#008751"/><rect x="1" width="1" height="2" fill="#fff"/>'
    };
    var POS = { ca:[158,76], us:[160,221], gb:[548,136], de:[602,153], es:[543,224], ng:[593,360] };
    var RD = 20, FRD = 15, RP = 40, FRP = 29;
    var maps = [].slice.call(document.querySelectorAll('.world-map--phone, .world-map--desk'));
    if(!maps.length) return;
    maps.forEach(function(svg, mi){
      var isPhone = /world-map--phone/.test(svg.getAttribute('class') || '');
      var R = isPhone ? RP : RD, FR = isPhone ? FRP : FRD;
      var defs = svg.querySelector('defs');
      if(!defs){ defs = document.createElementNS(NS,'defs'); svg.insertBefore(defs, svg.firstChild); }
      var g = document.createElementNS(NS,'g');
      g.setAttribute('class','fpins');
      Object.keys(POS).forEach(function(k){
        var x = POS[k][0], y = POS[k][1];
        var cp = document.createElementNS(NS,'clipPath');
        cp.setAttribute('id','fp-' + k + '-' + mi);
        cp.setAttribute('clipPathUnits','userSpaceOnUse');
        var cc = document.createElementNS(NS,'circle');
        cc.setAttribute('cx',0); cc.setAttribute('cy',0); cc.setAttribute('r',FR);
        cp.appendChild(cc); defs.appendChild(cp);

        var pin = document.createElementNS(NS,'g');
        pin.setAttribute('transform','translate(' + x + ',' + y + ')');
        var disc = document.createElementNS(NS,'circle');
        disc.setAttribute('r',R); disc.setAttribute('fill','#0B4A85');
        var inner = document.createElementNS(NS,'g');
        inner.setAttribute('clip-path','url(#fp-' + k + '-' + mi + ')');
        var fl = document.createElementNS(NS,'svg');
        fl.setAttribute('x',-FR); fl.setAttribute('y',-(FR*2/3));
        fl.setAttribute('width',FR*2); fl.setAttribute('height',FR*4/3);
        fl.setAttribute('viewBox','0 0 3 2');
        fl.innerHTML = ART[k];
        inner.appendChild(fl);
        var ring = document.createElementNS(NS,'circle');
        ring.setAttribute('r',R-1.4); ring.setAttribute('fill','none');
        ring.setAttribute('stroke','#fff'); ring.setAttribute('stroke-width','2.2');
        pin.appendChild(disc); pin.appendChild(inner); pin.appendChild(ring);
        g.appendChild(pin);
      });
      svg.appendChild(g);
    });
  })();

/* --- stats numbers count up in sequence: 7+, then 120+, then 18+ --- */
(function(){
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var scale = document.querySelector('.scale');
  if(!scale) return;
  var nums = [].slice.call(scale.querySelectorAll('.sc-n'));
  if(!nums.length) return;
  function count(el, dur){
    var target = parseFloat(el.dataset.count || '0') || 0;
    var suf = el.dataset.suf || '', pre = el.dataset.pre || '';
    var t0 = performance.now();
    (function step(t){
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = pre + Math.round(target * e) + suf;
      if(p < 1) requestAnimationFrame(step);
    })(t0);
  }
  function run(){
    nums.forEach(function(el, i){
      if(reduce){ el.textContent = (el.dataset.pre || '') + el.dataset.count + (el.dataset.suf || ''); return; }
      setTimeout(function(){ count(el, 950); }, i * 450);
    });
  }
  if(reduce || !('IntersectionObserver' in window)){ run(); return; }
  var started = false;
  function start(){
    if(started) return;
    started = true;
    // let the logo intro finish first, so the count is actually seen
    var wait = Math.max(0, 1900 - (performance.now() - t0));
    setTimeout(run, wait);
  }
  var t0 = performance.now();
  var io = new IntersectionObserver(function(es){
    es.forEach(function(e){ if(e.isIntersecting){ io.disconnect(); start(); } });
  }, {threshold:.25, rootMargin:'0px 0px -10% 0px'});
  io.observe(scale);
  // if the strip is already on screen when the page settles, count then
  window.addEventListener('load', function(){ setTimeout(start, 700); });
  setTimeout(start, 3200);
})();

/* --- map: flag map. Each of the six countries is filled with its own flag --- */
/* --- at true proportions. The flag is drawn inside a rect that is clipped by --- */
/* --- a clipPath holding that country's own outline, so no pixel of any flag --- */
/* --- can ever land on a neighbouring country or on the sea. --- */
(function(){
  var NS = 'http://www.w3.org/2000/svg';
  var names = { ca:'Canada', us:'United States', gb:'United Kingdom', de:'Germany', es:'Spain', ng:'Nigeria' };
  var order = ['ca','us','gb','de','es','ng'];
  var maps = [].slice.call(document.querySelectorAll('.world-map--phone, .world-map--desk'));
  var total = 0;
  maps.forEach(function(svg, mi){
    var defs = svg.querySelector('defs') || svg.insertBefore(document.createElementNS(NS,'defs'), svg.firstChild);
    order.forEach(function(k){
      var p = svg.querySelector('.pcty--' + k);
      var src = document.querySelector('svg.fl[aria-label="' + names[k] + ' flag"]');
      if(!p || !src) return;
      p.style.setProperty('display','inline','important');
      var b = p.getBBox();
      if(!b || !b.width) return;
      // size the flag to the country's main landmass, not to outlying islands
      var d = p.getAttribute('d') || '';
      var subs = d.split(/(?=[Mm])/).filter(function(t){ return t.trim().length > 8; });
      if(subs.length > 1){
        var best = null, bestArea = 0, probe = document.createElementNS(NS,'path');
        probe.setAttribute('visibility','hidden');
        p.parentNode.appendChild(probe);
        subs.forEach(function(sub){
          probe.setAttribute('d', sub);
          var bb = probe.getBBox();
          var ar = bb.width * bb.height;
          if(ar > bestArea){ bestArea = ar; best = bb; }
        });
        probe.parentNode.removeChild(probe);
        if(best && best.width > 0) b = best;
      }
      var vb = (src.getAttribute('viewBox') || '0 0 3 2').split(/[ ,]+/).map(Number);
      var vx = vb[0]||0, vy = vb[1]||0, vw = vb[2]||3, vh = vb[3]||2;
      // the WHOLE flag, at its own proportions, inside the country: no crop, so the
      // maple leaf and the US canton stay at real flag scale instead of zooming up
      var sc = Math.min(b.width/vw, b.height/vh);
      var fw = vw*sc, fh = vh*sc;
      var fx = b.x + (b.width - fw)/2;
      var fy = b.y + (b.height - fh)/2;
      var uid = k + '-' + mi;
      // the flag, drawn once from the tile's own origin
      var pat = document.createElementNS(NS,'pattern');
      pat.setAttribute('id','fm-' + uid);
      pat.setAttribute('patternUnits','userSpaceOnUse');
      pat.setAttribute('patternContentUnits','userSpaceOnUse');
      // the tile IS the flag box, so the flag repeats edge to edge with no gaps
      // and nothing of it can land outside the country's own clipped outline
      pat.setAttribute('x', fx.toFixed(2));
      pat.setAttribute('y', fy.toFixed(2));
      pat.setAttribute('width', Math.max(fw,1).toFixed(2));
      pat.setAttribute('height', Math.max(fh,1).toFixed(2));
      // a nested <svg> paints the flag inside the tile and clips it to the tile, so the
      // flag keeps its own proportions and cannot spill past the country's outline
      var inner = document.createElementNS(NS,'svg');
      inner.setAttribute('x', fx.toFixed(2));
      inner.setAttribute('y', fy.toFixed(2));
      inner.setAttribute('width', Math.max(fw,1).toFixed(2));
      inner.setAttribute('height', Math.max(fh,1).toFixed(2));
      inner.setAttribute('viewBox', [vx, vy, vw, vh].join(' '));
      inner.setAttribute('preserveAspectRatio','xMidYMid meet');
      inner.setAttribute('overflow','hidden');
      [].slice.call(src.childNodes).forEach(function(ch){
        if(ch.nodeType === 1) inner.appendChild(ch.cloneNode(true));
      });
      pat.appendChild(inner);
      defs.appendChild(pat);
      // the country's own outline, as a clip
      var clip = document.createElementNS(NS,'clipPath');
      clip.setAttribute('id','cf-' + uid);
      clip.setAttribute('clipPathUnits','userSpaceOnUse');
      var cp = p.cloneNode(false);
      cp.removeAttribute('style');
      cp.removeAttribute('class');
      cp.removeAttribute('fill');
      clip.appendChild(cp);
      defs.appendChild(clip);
      // solid brand fill on the country itself: the outline is the fill's only edge
      p.style.setProperty('fill','#2E7CD6','important');
      p.style.setProperty('stroke','none','important');
      // clean border over the flag
      var o = p.cloneNode(false);
      o.removeAttribute('class');
      o.removeAttribute('style');
      o.setAttribute('fill','none');
      o.setAttribute('stroke','#0B4A85');
      o.setAttribute('stroke-width','2.6');
      o.setAttribute('stroke-opacity','.7');
      o.setAttribute('stroke-linejoin','round');
      o.setAttribute('pointer-events','none');
      p.parentNode.insertBefore(o, p.nextSibling);
      total++;
    });
  });
  if(!total) return;
  maps.forEach(function(svg){
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(reduce || !('IntersectionObserver' in window)){ svg.classList.add('live'); return; }
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting){ svg.classList.add('live'); io.disconnect(); } });
    }, {threshold:.2});
    io.observe(svg);
    setTimeout(function(){ svg.classList.add('live'); }, 2600);
  });
})();

/* --- fail-safe: the case-study cards are revealed by their own observer, and --- */
/* --- also by a plain scroll check and a timer, so a missed trigger can never --- */
/* --- leave the Portfolio section blank on a phone. --- */
(function(){
  var cards = [].slice.call(document.querySelectorAll('.wcard'));
  if(!cards.length) return;
  function showAll(){ cards.forEach(function(c){ c.classList.add('in'); }); }
  function check(){
    var vh = window.innerHeight || 800;
    cards.forEach(function(c){
      var r = c.getBoundingClientRect();
      if(r.top < vh * 1.25 && r.bottom > -vh * 0.25) c.classList.add('in');
    });
  }
  if('IntersectionObserver' in window){
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } });
    }, {threshold:0, rootMargin:'400px 0px 400px 0px'});
    cards.forEach(function(c){ io.observe(c); });
  }
  window.addEventListener('scroll', check, {passive:true});
  window.addEventListener('resize', check);
  check();
  setTimeout(showAll, 1200);
  window.addEventListener('load', function(){ check(); setTimeout(showAll, 600); });
})();
