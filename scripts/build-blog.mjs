// Builds the static blog (blog/index.html + blog/<slug>/index.html) from Sanity.
// Usage:  node scripts/build-blog.mjs            (fetch from Sanity)
//         node scripts/build-blog.mjs --sample   (use scripts/sample-posts.json, for local preview)
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {toHTML, escapeHTML} from '@portabletext/to-html';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'blog.config.json'), 'utf8'));
const SAMPLE = process.argv.includes('--sample');
const SITE = cfg.siteUrl.replace(/\/$/, '');
const PER_PAGE = 9;

const DOT = {orange: '#d9722b', green: '#6b7f2a', pink: '#b04a8f', blue: '#2c6fb0', purple: '#6c4bb0', teal: '#1f8a83'};

// ---------- fetch ----------
const QUERY = `*[_type == "post" && defined(slug.current) && publishedAt <= now()] | order(publishedAt desc){
  title, "slug": slug.current, publishedAt, excerpt,
  "coverUrl": coverImage.asset->url, "coverAlt": coverImage.alt,
  "category": category->{title, "slug": slug.current, color},
  "author": author->{name, credentials, bio, "photoUrl": photo.asset->url},
  "body": body[]{..., _type == "image" => {..., "url": asset->url}}
}`;

async function load() {
  if (SAMPLE) return JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'sample-posts.json'), 'utf8'));
  if (!cfg.projectId || cfg.projectId.startsWith('REPLACE')) {
    console.warn('blog.config.json has no Sanity projectId yet - building the empty "coming soon" blog page.');
    return [];
  }
  const url = `https://${cfg.projectId}.apicdn.sanity.io/v${cfg.apiVersion}/data/query/${cfg.dataset}?query=${encodeURIComponent(QUERY)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Sanity query failed: ${res.status} ${await res.text()}`);
  return (await res.json()).result || [];
}

// ---------- helpers ----------
const esc = (s) => escapeHTML(String(s ?? ''));
const img = (url, w, h) => (url && url.includes('cdn.sanity.io') ? `${url}?w=${w}${h ? `&h=${h}&fit=crop` : ''}&auto=format&q=80` : url);
const fmtDate = (d) => new Date(d).toLocaleDateString('en-AU', {day: 'numeric', month: 'long', year: 'numeric'});
const blockText = (body) => (body || []).filter((b) => b._type === 'block').map((b) => (b.children || []).map((c) => c.text).join('')).join(' ');
const readMins = (body) => Math.max(1, Math.ceil(blockText(body).split(/\s+/).filter(Boolean).length / 200));
const authorLabel = (a) => (a ? a.name + (a.credentials ? `, ${a.credentials}` : '') : '');
const initials = (n) => n.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
const safeUrl = (u) => (/^(https?:|mailto:|tel:|\/)/i.test(u || '') ? u : '#');

const renderBody = (body) =>
  toHTML(body || [], {
    components: {
      types: {
        image: ({value}) =>
          value.url
            ? `<figure><img src="${esc(img(value.url, 1200))}" alt="${esc(value.alt || '')}" loading="lazy">${value.caption ? `<figcaption>${esc(value.caption)}</figcaption>` : ''}</figure>`
            : '',
      },
      marks: {
        link: ({children, value}) => {
          const href = safeUrl(value?.href);
          const ext = /^https?:/i.test(href) && !href.startsWith(SITE);
          return `<a href="${esc(href)}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ''}>${children}</a>`;
        },
      },
    },
  });

// ---------- shared chrome, lifted from events.html so the blog always matches the site ----------
const events = fs.readFileSync(path.join(ROOT, 'events.html'), 'utf8');
const pick = (re, what) => { const m = events.match(re); if (!m) throw new Error(`events.html: could not find ${what}`); return m[0]; };
const siteCss = events.match(/<style>([\s\S]*?)<\/style>/)[1];
const absolutize = (h) => h.replace(/\b(href|src)="(?!https?:|\/|#|mailto:|tel:)([^"]+)"/g, '$1="/$2"');
const header = absolutize(pick(/<header class="site-header">[\s\S]*?<\/header>/, 'header'))
  .replace(' class="is-active"', '')
  .replace(/<a href="\/blog\/">Blog<\/a>/, '<a class="is-active" href="/blog/">Blog</a>');
const footer = absolutize(pick(/<footer class="site-footer">[\s\S]*?<\/footer>/, 'footer'));
const mailerlite = pick(/<!-- MailerLite Universal -->[\s\S]*?<!-- End MailerLite Universal -->/, 'MailerLite');
const navScript = `<script>(function(){var t=document.querySelector('.nav-toggle'),n=document.querySelector('.site-header .site-nav');if(!t||!n)return;function s(o){document.body.classList.toggle('nav-open',o);t.setAttribute('aria-expanded',String(o))}t.addEventListener('click',function(){s(!document.body.classList.contains('nav-open'))});n.addEventListener('click',function(e){if(e.target.tagName==='A')s(false)});document.addEventListener('keydown',function(e){if(e.key==='Escape')s(false)});})();</script>`;

const BLOG_CSS = fs.readFileSync(path.join(ROOT, 'scripts', 'blog.css'), 'utf8');

function page({title, description, canonical, ogImage, jsonLd, bodyClass, main, script = ''}) {
  return `<!DOCTYPE html>
<html lang="en-AU">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${canonical}">
<meta name="theme-color" content="#2c317d">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="${jsonLd ? 'article' : 'website'}">
<meta property="og:site_name" content="Pivot Counselling and Training">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${esc(ogImage)}">
<meta property="og:locale" content="en_AU">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(ogImage)}">
${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>` : ''}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Source+Sans+3:wght@300;400;500;600;700&display=swap" rel="stylesheet">
<style>${siteCss}</style>
<style>${BLOG_CSS}</style>
${mailerlite}
</head>
<body class="${bodyClass}">
<div class="page-shell">
${header}
${main}
${footer}
</div>
${navScript}
${script}
</body>
</html>
`;
}

const pill = (c) => (c ? `<span class="pill"><i style="background:${DOT[c.color] || DOT.orange}"></i>${esc(c.title)}</span>` : '');
const avatar = (a) =>
  a?.photoUrl ? `<img class="avatar" src="${esc(img(a.photoUrl, 80, 80))}" alt="" loading="lazy">` : `<span class="avatar avatar-i" aria-hidden="true">${esc(a ? initials(a.name) : '')}</span>`;

function card(p, hidden) {
  return `<article class="card" data-cat="${esc(p.category?.slug || '')}" data-q="${esc((p.title + ' ' + (p.excerpt || '') + ' ' + (p.author?.name || '') + ' ' + (p.category?.title || '')).toLowerCase())}"${hidden ? ' hidden' : ''}>
  <a class="card-media" href="/blog/${esc(p.slug)}/" tabindex="-1" aria-hidden="true"><img src="${esc(img(p.coverUrl, 800, 520))}" alt="" loading="lazy"></a>
  <div class="card-body">
    <h2 class="card-title"><a href="/blog/${esc(p.slug)}/">${esc(p.title)}</a></h2>
    <div class="card-meta">${avatar(p.author)}<span>${esc(authorLabel(p.author))}</span><span class="dot">&bull;</span><span>${p.mins} min</span></div>
    <a class="more" href="/blog/${esc(p.slug)}/">Read more <span aria-hidden="true">&rarr;</span></a>
  </div>
</article>`;
}

// ---------- build ----------
const posts = (await load()).map((p) => ({...p, mins: readMins(p.body)}));
const blogDir = path.join(ROOT, 'blog');
fs.rmSync(blogDir, {recursive: true, force: true});
fs.mkdirSync(blogDir, {recursive: true});

const cats = [...new Map(posts.filter((p) => p.category).map((p) => [p.category.slug, p.category])).values()].sort((a, b) => a.title.localeCompare(b.title));

// index
const indexMain = `<main class="blog-main" aria-label="Blog">
  <div class="blog-head">
    <div>
      <h1>Latest <em>articles.</em></h1>
      <p class="count" id="count" aria-live="polite">Showing ${Math.min(PER_PAGE, posts.length)} of ${posts.length} articles across all topics</p>
    </div>
    <div class="tools">
      <form class="search" role="search" onsubmit="return false">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
        <input id="q" type="search" placeholder="Search articles" aria-label="Search articles" autocomplete="off">
      </form>
      <div class="filter">
        <button type="button" id="filter-btn" aria-expanded="false" aria-controls="filter-menu">Filter <span id="filter-label"></span></button>
        <div id="filter-menu" class="filter-menu" hidden>
          <button type="button" data-cat="" class="is-on">All topics</button>
          ${cats.map((c) => `<button type="button" data-cat="${esc(c.slug)}">${esc(c.title)}</button>`).join('\n          ')}
        </div>
      </div>
    </div>
  </div>
  ${posts.length ? `<div class="grid" id="grid">
${posts.map((p, i) => card(p, i >= PER_PAGE)).join('\n')}
  </div>
  <p class="empty" id="empty" hidden>No articles match your search.</p>
  <div class="load"><button type="button" id="more-btn"${posts.length > PER_PAGE ? '' : ' hidden'}>Load more articles</button></div>`
    : `<p class="empty">New articles are on the way. Check back soon.</p>`}
</main>`;

const indexScript = `<script>(function(){
var grid=document.getElementById('grid');if(!grid)return;
var cards=[].slice.call(grid.children),per=${PER_PAGE},shown=per,cat='',q='';
var count=document.getElementById('count'),more=document.getElementById('more-btn'),empty=document.getElementById('empty');
var fb=document.getElementById('filter-btn'),fm=document.getElementById('filter-menu'),fl=document.getElementById('filter-label');
function render(){var m=cards.filter(function(c){return(!cat||c.dataset.cat===cat)&&(!q||c.dataset.q.indexOf(q)>-1)});
cards.forEach(function(c){c.hidden=true});m.slice(0,shown).forEach(function(c){c.hidden=false});
var n=Math.min(shown,m.length);count.textContent='Showing '+n+' of '+m.length+' article'+(m.length===1?'':'s')+(cat||q?' matching your filters':' across all topics');
more.hidden=m.length<=shown;empty.hidden=m.length>0}
document.getElementById('q').addEventListener('input',function(e){q=e.target.value.trim().toLowerCase();shown=per;render()});
more.addEventListener('click',function(){shown+=per;render()});
fb.addEventListener('click',function(){var o=fm.hidden;fm.hidden=!o;fb.setAttribute('aria-expanded',String(o))});
fm.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;cat=b.dataset.cat;
[].forEach.call(fm.children,function(x){x.classList.toggle('is-on',x===b)});fl.textContent=cat?'· '+b.textContent:'';shown=per;fm.hidden=true;fb.setAttribute('aria-expanded','false');render()});
document.addEventListener('click',function(e){if(!e.target.closest('.filter')){fm.hidden=true;fb.setAttribute('aria-expanded','false')}});
})();</script>`;

fs.writeFileSync(
  path.join(blogDir, 'index.html'),
  page({
    title: 'Articles | Pivot Counselling and Training',
    description: 'Articles on counselling, relationships, wellbeing and professional practice from the Pivot Counselling and Training team in Adelaide.',
    canonical: `${SITE}/blog/`,
    ogImage: `${SITE}/ogimage.png`,
    bodyClass: 'blog',
    main: indexMain,
    script: indexScript,
  })
);

// posts
for (const p of posts) {
  const related = posts.filter((r) => r.slug !== p.slug && r.category?.slug === p.category?.slug).concat(posts.filter((r) => r.slug !== p.slug && r.category?.slug !== p.category?.slug)).slice(0, 3);
  const url = `${SITE}/blog/${p.slug}/`;
  const cover = img(p.coverUrl, 1200, 630);
  const abs = (u) => (u.startsWith('/') ? SITE + u : u);
  const main = `<main class="blog-main article" aria-label="Article">
  <a class="back" href="/blog/">&larr; All articles</a>
  <header class="article-head">
    ${pill(p.category)}
    <h1>${esc(p.title)}</h1>
    <div class="card-meta">${avatar(p.author)}<span>${esc(authorLabel(p.author))}</span><span class="dot">&bull;</span><time datetime="${esc(p.publishedAt)}">${fmtDate(p.publishedAt)}</time><span class="dot">&bull;</span><span>${p.mins} min read</span></div>
  </header>
  <img class="article-cover" src="${esc(img(p.coverUrl, 1400, 800))}" alt="${esc(p.coverAlt || '')}">
  <div class="prose">${renderBody(p.body)}</div>
  ${p.author ? `<aside class="byline">${avatar(p.author)}<div><strong>${esc(authorLabel(p.author))}</strong>${p.author.bio ? `<p>${esc(p.author.bio)}</p>` : ''}</div></aside>` : ''}
  <p class="disclaimer">This article is general information and isn't a substitute for professional advice. If you'd like support, <a href="/contact.html">get in touch</a>.</p>
  ${related.length ? `<section class="related"><h2>Keep reading</h2><div class="grid">${related.map((r) => card(r, false)).join('')}</div></section>` : ''}
</main>`;
  const dir = path.join(blogDir, p.slug);
  fs.mkdirSync(dir, {recursive: true});
  fs.writeFileSync(
    path.join(dir, 'index.html'),
    page({
      title: `${p.title} | Pivot Counselling and Training`,
      description: p.excerpt || blockText(p.body).slice(0, 155),
      canonical: url,
      ogImage: abs(cover),
      bodyClass: 'blog',
      main,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: p.title,
        description: p.excerpt,
        image: abs(cover),
        datePublished: p.publishedAt,
        mainEntityOfPage: url,
        author: p.author ? {'@type': 'Person', name: p.author.name} : undefined,
        publisher: {'@type': 'Organization', name: 'Pivot Counselling and Training', url: SITE + '/'},
      },
    })
  );
}

// sitemap: keep the static entries, regenerate blog entries between markers
const smPath = path.join(ROOT, 'sitemap.xml');
let sm = fs.readFileSync(smPath, 'utf8').replace(/\s*<!-- blog:start -->[\s\S]*?<!-- blog:end -->/, '');
const urls = [`${SITE}/blog/`, ...posts.map((p) => `${SITE}/blog/${p.slug}/`)];
const dates = [new Date().toISOString().slice(0, 10), ...posts.map((p) => p.publishedAt.slice(0, 10))];
const block = `\n  <!-- blog:start -->\n${urls.map((u, i) => `  <url>\n    <loc>${u}</loc>\n    <lastmod>${dates[i]}</lastmod>\n    <changefreq>${i ? 'yearly' : 'weekly'}</changefreq>\n    <priority>${i ? '0.6' : '0.7'}</priority>\n  </url>`).join('\n')}\n  <!-- blog:end -->`;
sm = sm.replace('</urlset>', block + '\n</urlset>');
if (!SAMPLE) fs.writeFileSync(smPath, sm); // never touch the real sitemap with sample data

console.log(`Built blog: ${posts.length} article(s), ${cats.length} categor${cats.length === 1 ? 'y' : 'ies'}${SAMPLE ? ' (SAMPLE DATA)' : ''}.`);
