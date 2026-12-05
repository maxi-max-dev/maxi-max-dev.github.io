const search=document.querySelector('[data-search]');
let activeTag='全部';
function filterPosts(){
 const query=(search?.value||'').trim().toLocaleLowerCase();let visible=0;
 document.querySelectorAll('[data-post]').forEach(card=>{
  const tags=JSON.parse(card.dataset.tags);const match=(activeTag==='全部'||tags.includes(activeTag))&&card.dataset.search.toLocaleLowerCase().includes(query);
  card.hidden=!match;if(match)visible++;
 });
 const empty=document.querySelector('[data-empty]');if(empty)empty.hidden=visible>0;
 const count=document.querySelector('[data-count]');if(count)count.textContent=`${visible} 篇`;
}
search?.addEventListener('input',filterPosts);
document.querySelectorAll('[data-tag]').forEach(button=>button.addEventListener('click',()=>{
 activeTag=button.dataset.tag;document.querySelectorAll('[data-tag]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));filterPosts();
}));
const toc=document.querySelector('.toc');
if(toc&&matchMedia('(max-width:760px)').matches)toc.open=false;
const progress=document.querySelector('.progress');
if(progress){const update=()=>{const range=document.documentElement.scrollHeight-innerHeight;progress.style.width=`${range?Math.min(100,100*scrollY/range):0}%`;};addEventListener('scroll',update,{passive:true});addEventListener('resize',update);update();}
if('IntersectionObserver'in window){
 const anchors=[...document.querySelectorAll('.toc a[href^="#section-"]')];
 const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){anchors.forEach(a=>a.classList.toggle('current',a.hash===`#${e.target.id}`));}}),{rootMargin:'-10% 0px -65% 0px'});
 document.querySelectorAll('.prose h2').forEach(h=>observer.observe(h));
}

// Break long, plain Chinese paragraphs at an existing sentence boundary.
for (const p of document.querySelectorAll('.prose > p')) {
  const body = p.textContent;
  if (p.childElementCount || body.length < 140 || !/[。！？]/u.test(body)) continue;
  const sentences = body.match(/[^。！？]+[。！？]*[”’」』]*|[。！？]+/gu) || [];
  const groups = [];
  let group = '';
  for (const sentence of sentences) {
    if (group.length >= 65 && group.length + sentence.length > 110) {
      groups.push(group);
      group = '';
    }
    group += sentence;
  }
  groups.push(group);
  if (groups.length < 2 || groups.join('') !== body) continue;
  p.textContent = groups.shift();
  p.after(...groups.map(text => {
    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    return paragraph;
  }));
}

const views = document.querySelector('[data-article-views]');
const articlePath = /^\/posts\/([a-z0-9-]+)\/$/.exec(location.pathname);
if (views && articlePath && location.origin === 'https://blog.maxxam.xyz') {
  const countOpening = async () => {
    if (document.visibilityState !== 'visible') return;
    document.removeEventListener('visibilitychange', countOpening);
    try {
      const headers = {'x-blog-opening':crypto.randomUUID()};
      if (document.referrer) headers['x-blog-source'] = new URL(document.referrer).origin;
      const res = await fetch('/blog-stats/open/' + articlePath[1], {
        method:'POST', credentials:'omit', referrerPolicy:'origin', headers
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Number.isSafeInteger(data.views) && data.views > 0) {
        views.hidden = false;
        views.textContent = data.views.toLocaleString('zh-CN') + ' 次浏览';
      }
    } catch { /* The article remains readable when statistics are unavailable. */ }
  };
  if (document.visibilityState === 'visible') countOpening();
  else document.addEventListener('visibilitychange', countOpening);
}
