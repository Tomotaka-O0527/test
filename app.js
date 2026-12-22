'use strict';
const $ = id => document.getElementById(id);
const el = (t, p = {}, ...c) => { const e = Object.assign(document.createElement(t), p); e.append(...c); return e; };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
let toastT; const toast = m => { $('toast').textContent = m; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => $('toast').hidden = true, 4500); };

/* ---------- 保存（IndexedDB） ---------- */
const dbp = new Promise((ok, ng) => { const r = indexedDB.open('kiiro', 1); r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('books', { keyPath: 'id' }); d.createObjectStore('files'); d.createObjectStore('hl', { keyPath: 'id' }).createIndex('book', 'book'); }; r.onsuccess = () => ok(r.result); r.onerror = () => ng(r.error); });
const tx = async (s, mode, f) => { const d = await dbp; return new Promise((ok, ng) => { const t = d.transaction(s, mode), q = f(t.objectStore(s)); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => ng(t.error); }); };
const get = (s, k) => tx(s, 'readonly', o => o.get(k)), all = s => tx(s, 'readonly', o => o.getAll()), put = (s, v, k) => tx(s, 'readwrite', o => k === undefined ? o.put(v) : o.put(v, k)), del = (s, k) => tx(s, 'readwrite', o => o.delete(k));
const marksOf = id => tx('hl', 'readonly', o => o.index('book').getAll(id));

/* ---------- EPUB ---------- */
const dec = u => { if (u[0] === 0xfe && u[1] === 0xff) return new TextDecoder('utf-16be').decode(u); if (u[0] === 0xff && u[1] === 0xfe) return new TextDecoder('utf-16le').decode(u); const head = new TextDecoder('latin1').decode(u.subarray(0, 200)), m = /encoding=["']([\w-]+)/i.exec(head); try { return new TextDecoder(m ? m[1] : 'utf-8').decode(u); } catch { return new TextDecoder().decode(u); } };
const tags = (d, n) => [...d.getElementsByTagNameNS('*', n)];
const resolve = (base, href) => { const p = base.split('/').slice(0, -1); for (const s of href.split('/')) { if (s === '..') p.pop(); else if (s !== '.' && s !== '') p.push(s); } return p.join('/'); };
const unesc = s => { try { return decodeURIComponent(s); } catch { return s; } };
const ent = el('textarea');
function parseX(s) { // 名前つき実体参照を数値に直してからXMLとして読む
  s = s.replace(/&([a-zA-Z][a-zA-Z0-9]*);/g, (m, n) => { if (/^(amp|lt|gt|quot|apos)$/.test(n)) return m; ent.innerHTML = m; const v = ent.value; return v === m ? '' : [...v].map(c => '&#' + c.codePointAt(0) + ';').join(''); }).replace(/^\uFEFF/, '').replace(/^\s+</, '<');
  const d = new DOMParser().parseFromString(s, 'application/xhtml+xml');
  return d.getElementsByTagName('parsererror').length ? null : d;
}
function parseHtml(s) { return parseX(s) || new DOMParser().parseFromString(s.replace(/^\s*<\?xml[^>]*>/, '').replace(/<(title|a|script|span|div|p|i|b|em)\b([^>]*)\/>/gi, '<$1$2></$1>'), 'text/html'); }
function openEpub(buf) {
  let z; try { z = fflate.unzipSync(new Uint8Array(buf)); } catch { throw Error('EPUBとして読めないファイルです。'); }
  const low = {}; for (const k in z) low[k.toLowerCase()] = k;
  const file = p => z[p] || z[low[p.toLowerCase()]];
  const enc = file('META-INF/encryption.xml');
  if (enc) { const d = parseX(dec(enc)); if (d && tags(d, 'EncryptionMethod').some(m => !/obfuscation|RC$|adobe/i.test(m.getAttribute('Algorithm') || ''))) throw Error('コピー防止（DRM）つきの本は開けません。'); }
  const con = file('META-INF/container.xml'); if (!con) throw Error('EPUBとして読めないファイルです（container.xml がありません）。');
  const opfPath = unesc(tags(parseX(dec(con)), 'rootfile')[0].getAttribute('full-path')), opf = parseX(dec(file(opfPath)));
  if (!opf) throw Error('本の目録（OPF）が壊れていて開けません。');
  const man = {}; for (const i of tags(opf, 'item')) man[i.getAttribute('id')] = { path: resolve(opfPath, unesc(i.getAttribute('href') || '')), type: i.getAttribute('media-type') || '', props: i.getAttribute('properties') || '' };
  const items = Object.values(man), spine = tags(opf, 'itemref').map(r => man[r.getAttribute('idref')]).filter(i => i && file(i.path));
  if (!spine.length) throw Error('本文が見つからないEPUBです。');
  const txt = n => (tags(opf, n)[0]?.textContent || '').trim();
  const cm = tags(opf, 'meta').find(m => m.getAttribute('name') === 'cover')?.getAttribute('content');
  let cv = items.find(i => /\bcover-image\b/.test(i.props)) || (cm && man[cm]) || items.find(i => /^image/.test(i.type) && /cover/i.test(i.path));
  if (!cv || !/^image/.test(cv.type)) cv = null;
  const toc = [], nav = items.find(i => /\bnav\b/.test(i.props)), ncx = items.find(i => /dtbncx/.test(i.type));
  const addT = (base, href, t, lv) => { if (!href) return; const [f, h] = href.split('#'); const p = f ? resolve(base, unesc(f)) : base, ch = spine.findIndex(s => s.path === p); if (ch >= 0 && t.trim()) toc.push({ ch, hash: h ? unesc(h) : '', t: t.trim().replace(/\s+/g, ' '), lv }); };
  if (nav && file(nav.path)) { const d = parseHtml(dec(file(nav.path))), n = tags(d, 'nav').find(x => /toc/.test(x.getAttribute('epub:type') || x.getAttributeNS('http://www.idpf.org/2007/ops', 'type') || '')) || tags(d, 'nav')[0]; if (n) for (const a of tags(n, 'a')) { let lv = -1, q = a; while (q && q !== n) { if (/^ol$/i.test(q.localName)) lv++; q = q.parentNode; } addT(nav.path, a.getAttribute('href'), a.textContent, Math.max(0, lv)); } }
  if (!toc.length && ncx && file(ncx.path)) { const d = parseX(dec(file(ncx.path))); if (d) for (const n of tags(d, 'navPoint')) { let lv = 0, q = n.parentNode; while (q) { if (q.localName === 'navPoint') lv++; q = q.parentNode; } addT(ncx.path, tags(n, 'content')[0]?.getAttribute('src'), tags(n, 'text')[0]?.textContent || '', lv); } }
  return { file, spine, toc, title: txt('title') || '無題', author: txt('creator'), cover: cv && file(cv.path) ? { type: cv.type, data: file(cv.path).slice().buffer } : null, types: Object.fromEntries(items.map(i => [i.path, i.type])) };
}

/* ---------- 本棚 ---------- */
let urls = [];
async function shelf() {
  const bs = (await all('books')).sort((a, b) => (b.opened || b.added) - (a.opened || a.added));
  urls.forEach(URL.revokeObjectURL); urls = []; $('empty').hidden = bs.length > 0; $('mb').hidden = !bs.length;
  $('shelf').replaceChildren(...bs.map(b => {
    let c; if (b.cover) { const u = URL.createObjectURL(new Blob([b.cover.data], { type: b.cover.type })); urls.push(u); c = el('img', { className: 'cover', src: u, alt: '' }); } else c = el('span', { className: 'cover nocover', textContent: b.title });
    const st = el('span', { className: 'streak' }); st.style.setProperty('--p', Math.round((b.pct || 0) * 100) + '%');
    const o = el('button', { className: 'open', onclick: () => read(b.id) }, c, st, el('span', { className: 'bt', textContent: b.title }), el('span', { className: 'ba', textContent: `${b.author ? b.author + '　' : ''}${Math.round((b.pct || 0) * 100)}%` }));
    let arm = 0; const d = el('button', { className: 'del', textContent: '削除' });
    d.onclick = async () => { if (!arm) { arm = 1; d.textContent = 'ハイライトごと削除する'; setTimeout(() => { arm = 0; d.textContent = '削除'; }, 4000); return; } for (const h of await marksOf(b.id)) await del('hl', h.id); await del('files', b.id); await del('books', b.id); shelf(); };
    return el('div', { className: 'book' }, o, d);
  }));
}
const hash = u => { let a = 0x811c9dc5, b = 0x9e3779b9; for (let i = 0; i < u.length; i++) { a = Math.imul(a ^ u[i], 16777619); b = Math.imul(b + u[i], 0x85ebca6b) ^ (b >>> 13); } return (a >>> 0).toString(36) + (b >>> 0).toString(36) + u.length.toString(36); };
async function addFiles(fs) {
  let n = 0; for (const f of fs) try {
    const buf = await f.arrayBuffer(), id = hash(new Uint8Array(buf)), bk = openEpub(buf), old = await get('books', id);
    await put('files', buf, id); await put('books', { pos: { ch: 0, off: 0 }, pct: 0, added: Date.now(), ...old, id, title: bk.title, author: bk.author, cover: bk.cover }); n++;
  } catch (e) { toast(`${f.name}：${e.name === 'QuotaExceededError' ? 'iPadの空き容量が足りません。' : e.message}`); }
  if (n) navigator.storage?.persist?.().catch(() => { }); shelf();
}
$('add').onclick = () => { $('fi').value = ''; $('fi').click(); }; $('fi').onchange = e => addFiles([...e.target.files]);
$('mb').onclick = () => $('menu').hidden = !$('menu').hidden;
$('lib').addEventListener('click', e => { if (!e.target.closest('#menu,#mb')) $('menu').hidden = true; });
async function save(name, type, text) {
  const f = new File([text], name, { type });
  if (navigator.canShare?.({ files: [f] }) && navigator.maxTouchPoints) try { return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; }
  const u = URL.createObjectURL(f); const a = el('a', { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
}
const day = () => new Date().toLocaleDateString('sv');
$('csv').onclick = async () => { $('menu').hidden = true; const bs = Object.fromEntries((await all('books')).map(b => [b.id, b.title])), q = s => '"' + String(s ?? '').replace(/"/g, '""') + '"'; const hs = (await all('hl')).sort((a, b) => a.t - b.t); if (!hs.length) return toast('ハイライトはまだありません。'); save(`highlights-${day()}.csv`, 'text/csv', '\uFEFF' + ['word,definition,sentence,book,date', ...hs.map(h => [h.text, h.def, h.ctx, bs[h.book], new Date(h.t).toLocaleDateString('sv')].map(q).join(','))].join('\r\n')); };
$('bk').onclick = async () => { $('menu').hidden = true; save(`kiiro-backup-${day()}.json`, 'application/json', JSON.stringify({ kiiro: 1, books: (await all('books')).map(({ cover, ...b }) => b), hl: await all('hl') })); };
$('rs').onclick = () => { $('menu').hidden = true; $('fr').value = ''; $('fr').click(); };
$('fr').onchange = async e => { try { const j = JSON.parse(await e.target.files[0].text()); if (!j.kiiro) throw 0; let miss = 0; for (const h of j.hl) await put('hl', h); for (const b of j.books) { const o = await get('books', b.id); if (o) await put('books', { ...o, pos: b.pos, pct: b.pct }); else miss++; } toast(miss ? `ハイライトを復元しました。${miss}冊は本そのものがないので、同じEPUBを追加してください。` : 'ハイライトと読書位置を復元しました。'); shelf(); } catch { toast('Kiiroのバックアップファイルではありません。'); } };

/* ---------- 読書画面 ---------- */
const cfg = Object.assign({ fs: 20, lh: 1.65, ff: 'book', paper: 'white', sap: 1 }, (() => { try { return JSON.parse(localStorage.kiiro); } catch { return {}; } })());
const stage = $('stage'), root = stage.attachShadow({ mode: 'open' });
let B, bk, ch = 0, page = 0, pages = 1, stride = 1, flow, over, map = [], total = 0, marks = [], blobs = {}, sizes = [], sel = null, words = new Map(), busy = 0;
const blobOf = p => { if (blobs[p]) return blobs[p]; const f = bk.file(p); if (!f) return ''; const ext = p.split('.').pop().toLowerCase(); return blobs[p] = URL.createObjectURL(new Blob([f], { type: bk.types[p] || { svg: 'image/svg+xml', jpg: 'image/jpeg', png: 'image/png' }[ext] || '' })); };
function css(path, seen = new Set()) { const f = bk.file(path); if (!f || seen.has(path)) return ''; seen.add(path); return cssText(dec(f), path, seen); }
function cssText(s, path, seen = new Set()) {
  s = s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@charset[^;]*;/gi, '').replace(/@import\s+(?:url\()?["']?([^"')\s;]+)["']?\)?[^;]*;/gi, (m, u) => css(resolve(path, unesc(u)), seen));
  return s.replace(/url\(\s*["']?([^"')]+)["']?\s*\)/gi, (m, u) => /^data:/i.test(u) ? m : `url("${/^[a-z]+:/i.test(u) ? '' : blobOf(resolve(path, unesc(u.split('#')[0])))}")`).replace(/:root\b/g, 'html');
}
async function read(id) {
  try {
    const [b, f, m] = await Promise.all([get('books', id), get('files', id), marksOf(id)]); bk = openEpub(f); B = b; marks = m;
    Object.values(blobs).forEach(URL.revokeObjectURL); blobs = {}; sizes = bk.spine.map(s => bk.file(s.path).length);
    $('tt').textContent = b.title; $('lib').hidden = true; $('rd').hidden = false; $('rd').classList.remove('ui'); closeAll();
    B.opened = Date.now(); await load(clamp(b.pos.ch, 0, bk.spine.length - 1), { off: b.pos.off }); dict();
  } catch (e) { console.error(e); toast(e.message || 'この本を開けませんでした。'); home(); }
}
function home() { keep(); $('rd').hidden = true; $('lib').hidden = false; shelf(); }
async function load(n, to) {
  const my = ++busy, sp = bk.spine[n], d = parseHtml(dec(bk.file(sp.path)));
  let style = ''; for (const l of [...tags(d, 'link'), ...tags(d, 'style')]) style += l.localName === 'style' ? cssText(l.textContent, sp.path) : /stylesheet/i.test(l.getAttribute('rel') || '') ? css(resolve(sp.path, unesc(l.getAttribute('href') || ''))) : '';
  const faces = []; style = style.replace(/@font-face\s*{[^}]*}/gi, m => (faces.push(m), ''));
  let fst = $('faces'); if (!fst) document.head.append(fst = el('style', { id: 'faces' })); if (fst.textContent !== faces.join('\n')) fst.textContent = faces.join('\n');
  const src = tags(d, 'body')[0] || (d.documentElement.localName === 'svg' ? el('body', {}, d.documentElement) : el('body'));
  for (const t of ['script', 'iframe', 'object', 'embed', 'link', 'meta', 'style', 'base', 'audio', 'video']) for (const x of tags(src, t)) x.remove();
  for (const x of [src, ...src.querySelectorAll('*')]) for (const a of [...x.attributes]) {
    const nm = a.localName.toLowerCase(); if (nm.startsWith('on') || nm === 'srcset') x.removeAttributeNode(a);
    else if (nm === 'src' || (nm === 'href' && /^image$/i.test(x.localName))) { if (!/^data:image/i.test(a.value)) x.setAttribute(a.name, /^[a-z]+:/i.test(a.value) ? '' : blobOf(resolve(sp.path, unesc(a.value)))); }
    else if (nm === 'href' && /^\s*(javascript|data):/i.test(a.value)) x.removeAttributeNode(a);
  }
  const html = document.createElement('html'), body = document.createElement('body'), oh = d.documentElement;
  for (const [from, k] of [[oh, html], [src, body]]) for (const a of from.attributes) if (/^(class|id|lang|dir|style)$/.test(a.name)) k.setAttribute(a.name, a.value);
  for (const c of [...src.childNodes]) body.append(document.importNode(c, true)); html.append(body);
  flow = el('div', { className: 'flow' }, html); over = el('div', { className: 'over' }); flow.append(over);
  root.replaceChildren(el('style', { id: 'bk', textContent: style }), el('style', { id: 'ov' }), flow); ch = n;
  map = []; total = 0; const w = document.createTreeWalker(body, NodeFilter.SHOW_TEXT); for (let t; t = w.nextNode();) if (t.data.length) { map.push({ n: t, s: total }); total += t.data.length; }
  layout(to);
  const again = () => { if (my === busy) { const o = here(); layout(to.used ? { off: o } : to); } };
  const im = [...body.querySelectorAll('img')].filter(i => !i.complete); await Promise.race([Promise.all([document.fonts.ready, ...im.map(i => new Promise(r => i.onload = i.onerror = r))]), new Promise(r => setTimeout(r, 2500))]);
  if (im.length || faces.length) again();
}
let geo = {};
function layout(to) {
  if (!flow) return; const st = getComputedStyle(document.body), W = stage.clientWidth, H = stage.clientHeight, two = W > H && W >= 900;
  const px = two ? Math.max(44, W * .045) : Math.max(28, W * .085), sTop = 46, sBot = 48, gap = px * 2, cw = two ? (W - px * 2 - gap) / 2 : W - px * 2, h = H - sTop - sBot; geo = { px, sTop, h, cw, gap, two, W, H }; stride = two ? W : cw + gap; if (two) stride = (cw + gap) * 2;
  document.documentElement.dataset.paper = cfg.paper; document.documentElement.style.fontSize = cfg.fs + 'px';
  const ff = { serif: 'Charter,"Iowan Old Style",Georgia,serif', sans: '-apple-system,"Helvetica Neue",Arial,sans-serif' }[cfg.ff];
  root.getElementById('ov').textContent = `
:host{color:var(--ink)}
.flow{position:absolute;left:${px}px;top:${sTop}px;width:${W - px * 2}px;height:${h}px;columns:auto;column-width:${cw}px;column-gap:${gap}px;column-fill:auto;will-change:transform;font-family:Charter,"Iowan Old Style",Georgia,serif}
html,body{display:block!important;margin:0!important;padding:0!important;width:auto!important;height:auto!important;max-width:none!important;min-height:0!important;position:static!important;overflow:visible!important;columns:auto!important;float:none!important;writing-mode:horizontal-tb!important;-webkit-writing-mode:horizontal-tb!important}
html{font-size:${cfg.fs}px!important}body{font-size:${cfg.fs}px!important;line-height:${cfg.lh}!important;overflow-wrap:break-word;-webkit-hyphens:auto;hyphens:auto}
p,li,blockquote,dd,div{line-height:inherit!important;orphans:2;widows:2}
html,body{color:var(--ink)!important;background:none!important}body *{color:inherit!important;background-color:transparent!important;max-width:100%;-webkit-user-select:none;user-select:none}
${ff ? `body,body *:not(code):not(pre){font-family:${ff}!important}` : ''}
img,svg{max-width:100%!important;max-height:${h - 4}px!important;object-fit:contain;break-inside:avoid}img{height:auto}
h1,h2,h3,h4{break-after:avoid;line-height:1.3!important;-webkit-hyphens:none;hyphens:none}pre{white-space:pre-wrap!important}table{max-width:100%}
a{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px}
.over{position:absolute;z-index:-1;left:0;top:0;width:0;height:0;pointer-events:none;max-width:none}.over i{position:absolute;background:var(--mk);max-width:none}.over i.s{background:var(--mk)}`;
  over.replaceChildren(); flow.style.transition = 'none'; words.clear();
  pages = Math.max(1, Math.ceil((flow.scrollWidth + gap - 2) / stride));
  if (to.hash) { let t = null; try { t = root.getElementById(to.hash); } catch { } page = t ? pageX(t.getBoundingClientRect().left) : 0; }
  else if (to.end) page = pages - 1; else if (to.frac !== undefined) page = Math.round(to.frac * (pages - 1)); else page = to.off ? pageOf(to.off) : 0;
  to.used = true; page = clamp(page, 0, pages - 1); place(); paint();
}
const pageX = x => Math.floor((x - flow.getBoundingClientRect().left + 2) / stride);
const nodeAt = o => { let a = 0, b = map.length - 1; while (a < b) { const m = (a + b + 1) >> 1; map[m].s <= o ? a = m : b = m - 1; } return a; };
function rng(s, e) { const a = nodeAt(s), b = nodeAt(Math.max(s, e - 1)), r = document.createRange(); r.setStart(map[a].n, clamp(s - map[a].s, 0, map[a].n.length)); r.setEnd(map[b].n, clamp(e - map[b].s, 0, map[b].n.length)); return r; }
function pageOf(o) { if (!total) return 0; for (let k = clamp(o, 0, total - 1), i = 0; k < total && i < 400; k++, i++) { const r = rng(k, k + 1).getClientRects()[0]; if (r && (r.width || r.height)) return pageX(r.left); } return pages - 1; }
function here() { if (!page || !total) return 0; let a = 0, b = total - 1; while (a < b) { const m = (a + b) >> 1; pageOf(m) >= page ? b = m : a = m + 1; } return a; }
const pct = () => { const T = sizes.reduce((a, b) => a + b, 0) || 1; let s = 0; for (let i = 0; i < ch; i++) s += sizes[i]; return clamp((s + sizes[ch] * (page + 1) / pages) / T, 0, 1); };
let keepT; function keep() { clearTimeout(keepT); if (!B || !flow) return; B.pos = { ch, off: here() }; B.pct = pct(); put('books', B).catch(() => toast('読書位置を保存できませんでした。')); }
function place(anim) { flow.style.transition = anim && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 'transform .22s ease-out' : 'none'; flow.style.transform = `translate3d(${-page * stride}px,0,0)`; const p = pct(); $('foot').textContent = `章のあと${pages - page - 1}ページ　全体の${Math.round(p * 100)}%`; $('sk').value = p * 1000; clearTimeout(keepT); keepT = setTimeout(keep, 400); }
function turn(d) { if (page + d >= 0 && page + d < pages) { page += d; place(true); } else if (d > 0 && ch < bk.spine.length - 1) load(ch + 1, {}); else if (d < 0 && ch > 0) load(ch - 1, { end: 1 }); else { place(true); if (d > 0) toast('最後のページです。'); } }
function rects(s, e) { // 行ごとにまとめた矩形（flow座標）
  const f = flow.getBoundingClientRect(), out = [], a = nodeAt(s), b = nodeAt(Math.max(s, e - 1));
  for (let i = a; i <= b; i++) { const m = map[i], r = document.createRange(); r.setStart(m.n, Math.max(0, s - m.s)); r.setEnd(m.n, Math.min(m.n.length, e - m.s)); if (!m.n.data.slice(r.startOffset, r.endOffset).trim()) continue;
    for (const q of r.getClientRects()) { if (q.width < 1) continue; const x = q.left - f.left, y = q.top - f.top, l = out[out.length - 1]; if (l && Math.abs(l.y + l.h / 2 - y - q.height / 2) < q.height * .5 && x >= l.x - 2 && x - (l.x + l.w) < 14) { const y2 = Math.max(l.y + l.h, y + q.height); l.w = Math.max(l.w, x + q.width - l.x); l.y = Math.min(l.y, y); l.h = y2 - l.y; } else out.push({ x, y, w: q.width, h: q.height }); } }
  return out;
}
function paint() { over.replaceChildren(); const list = marks.filter(m => m.ch === ch && m.s < total); if (sel) list.push(sel); for (const m of list) { m.r = rects(m.s, m.e); for (const q of m.r) { const i = el('i'); i.style.cssText = `left:${q.x - 2}px;top:${q.y}px;width:${q.w + 4}px;height:${q.h}px`; over.append(i); } } }

/* ---------- 指・ペンの操作 ---------- */
const WORD = /[\p{L}\p{N}]+(?:['’\-‐‑][\p{L}\p{N}]+)*/gu, BLOCK = 'p,li,h1,h2,h3,h4,h5,h6,blockquote,td,th,dd,dt,figcaption,pre,div,section,article,body';
function wordAt(x, y, near) {
  const t = root.elementFromPoint(x, y), blk = t && t.closest && t.closest(BLOCK); if (!blk || !flow.contains(blk) || blk === flow) return null;
  let ws = words.get(blk);
  if (!ws) { ws = []; const ms = map.filter(m => blk.contains(m.n)); if (ms.length) { const s0 = ms[0].s, txt = ms.map(m => m.n.data).join(''); for (const m of txt.matchAll(WORD)) ws.push({ s: s0 + m.index, e: s0 + m.index + m[0].length }); } words.set(blk, ws); }
  const f = flow.getBoundingClientRect(), X = x - f.left, Y = y - f.top; let best = null, bd = near ? 1e9 : 26;
  for (const w of ws) { w.r ||= rects(w.s, w.e); for (const r of w.r) { const dx = Math.max(r.x - X, 0, X - r.x - r.w), dy = Math.max(r.y - Y, 0, Y - r.y - r.h), d = dx + dy * 4; if (d < bd) { bd = d; best = w; } } }
  return best;
}
let g = null;
function begin() { const w = wordAt(g.x0, g.y0); if (!w) return false; g.mode = 'mark'; g.a = w; sel = { s: w.s, e: w.e }; paint(); return true; }
stage.addEventListener('pointerdown', e => { if (g || e.button > 0) return; e.preventDefault(); if (hideUI()) { g = { id: e.pointerId, mode: 'dead' }; return; } g = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, mode: '', t: e.pointerType }; try { stage.setPointerCapture(e.pointerId); } catch { } g.timer = setTimeout(() => { if (g && !g.mode) begin(); }, 280); });
stage.addEventListener('pointermove', e => {
  if (!g || g.id !== e.pointerId || g.mode === 'dead') return; g.x = e.clientX; g.y = e.clientY; const dx = g.x - g.x0, dy = g.y - g.y0;
  if (!g.mode && Math.hypot(dx, dy) > 9) { clearTimeout(g.timer); if (g.t === 'touch' || !begin()) g.mode = 'swipe'; }
  if (g.mode === 'swipe') { flow.style.transition = 'none'; flow.style.transform = `translate3d(${-page * stride + dx * .9}px,0,0)`; }
  if (g.mode === 'mark') { const w = wordAt(g.x, g.y, true); if (w) { const s = Math.min(w.s, g.a.s), n = Math.max(w.e, g.a.e); if (s !== sel.s || n !== sel.e) { sel = { s, e: n }; paint(); } } }
});
const finish = (e, cancel) => {
  if (!g || g.id !== e.pointerId) return; const q = g; g = null; clearTimeout(q.timer); if (q.mode === 'dead') return;
  if (q.mode === 'mark') { const s = sel; sel = null; if (cancel) return paint(); return commit(s); }
  const dx = q.x - q.x0; if (q.mode === 'swipe') { if (!cancel && Math.abs(dx) > 45) turn(dx < 0 ? 1 : -1); else place(true); return; } if (cancel) return;
  const f = flow.getBoundingClientRect(), X = q.x0 - f.left, Y = q.y0 - f.top, m = marks.find(m => m.ch === ch && m.r?.some(r => X > r.x - 4 && X < r.x + r.w + 4 && Y > r.y - 4 && Y < r.y + r.h + 4)); if (m) return show(m);
  const a = root.elementFromPoint(q.x0, q.y0)?.closest?.('a[href]'); if (a) return follow(a.getAttribute('href'));
  const im = root.elementFromPoint(q.x0, q.y0); if (im && /^(img|image|svg)$/i.test(im.localName) && q.x0 > innerWidth * .05 && q.x0 < innerWidth * .95) { const src = im.currentSrc || im.src || (im.localName === 'svg' ? im.querySelector('image') : im)?.getAttributeNS?.('http://www.w3.org/1999/xlink', 'href') || im.getAttribute('href'); const bx = im.getBoundingClientRect(); if (src && bx.width > 60) return zoom(src); }
  const z = q.x0 / innerWidth; if (z < .2) turn(-1); else if (z > .8) turn(1); else $('rd').classList.toggle('ui');
};
stage.addEventListener('pointerup', e => finish(e)); stage.addEventListener('pointercancel', e => finish(e, true)); stage.addEventListener('contextmenu', e => e.preventDefault());
// iPadOSの標準選択メニューが重ならないようにする
stage.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); stage.addEventListener('selectstart', e => e.preventDefault());
function follow(h) { if (/^[a-z]+:/i.test(h)) { if (/^https?:/i.test(h)) window.open(h, '_blank', 'noopener'); return; } const [f, a] = h.split('#'), p = f ? resolve(bk.spine[ch].path, unesc(f)) : bk.spine[ch].path, n = bk.spine.findIndex(s => s.path === p); if (n < 0) return; const to = { hash: a ? unesc(a) : '' }; n === ch ? layout(to) : load(n, to); }
addEventListener('keydown', e => { if ($('rd').hidden || e.target.matches('input')) return; if (!$('zm').hidden) { if (e.key === 'Escape') $('zx').click(); return; } if (e.key === 'Escape') { hideUI() || $('rd').classList.toggle('ui'); } else if (e.key === 'ArrowRight' || (e.key === ' ' && e.target === document.body)) turn(1); else if (e.key === 'ArrowLeft') turn(-1); });
let rz, lastW = 0, lastH = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if ($('rd').hidden || !flow || (stage.clientWidth === lastW && stage.clientHeight === lastH)) return; lastW = stage.clientWidth; lastH = stage.clientHeight; $('dic').hidden = true; layout({ off: B.pos.off }); }, 120); });
document.addEventListener('visibilitychange', () => { if (document.hidden && !$('rd').hidden) keep(); });
function closeAll() { for (const i of ['dic', 'side', 'set']) $(i).hidden = true; }
function hideUI() { const was = ['dic', 'side', 'set'].some(i => !$(i).hidden); closeAll(); return was; }

/* ---------- ハイライト ---------- */
const chapterText = () => map.map(m => m.n.data).join('');
function sentence(s, e) { const t = chapterText(), blk = map[nodeAt(s)].n.parentElement.closest(BLOCK), ms = map.filter(m => blk.contains(m.n)); const lo = ms[0].s, hiM = map[nodeAt(Math.max(s, e - 1))], hi = Math.max(ms[ms.length - 1].s + ms[ms.length - 1].n.length, hiM.s + hiM.n.length); let a = lo; const re = /[.!?]["'”’)]*\s+(?=["'“‘(]*[A-Z])/g; re.lastIndex = 0; const u = t.slice(lo, hi); let end = hi; for (const m of u.matchAll(re)) { const p = lo + m.index + m[0].length; if (/\b(Mr|Mrs|Ms|Dr|St|Prof|No)$/.test(u.slice(0, m.index))) continue; if (p <= s) a = p; else if (p >= e) { end = p; break; } } return { t: t.slice(a, end), a }; }
async function commit(s) {
  let m = marks.find(m => m.ch === ch && m.s === s.s && m.e === s.e);
  if (!m) { const c = sentence(s.s, s.e); m = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), book: B.id, ch, s: s.s, e: s.e, text: chapterText().slice(s.s, s.e).replace(/\s+/g, ' ').trim(), ctx: c.t.replace(/\s+/g, ' ').trim(), at: s.s - c.a, t: Date.now(), def: '' }; m.raw = c.t; marks.push(m); }
  paint(); show(m); put('hl', m).catch(() => toast('ハイライトを保存できませんでした。'));
}
let cur = null, trail = [];
async function show(m) {
  cur = m; trail = []; $('rd').classList.remove('ui'); const f = flow.getBoundingClientRect(), v = (m.r || []).map(r => ({ x: r.x + f.left, y: r.y + r.h / 2 })).filter(r => r.x > -5 && r.x < geo.W); const p = v[0] || { x: 0, y: 0 };
  $('dic').className = geo.two ? (p.x < geo.W / 2 ? 'r' : 'l') : (p.y > geo.H * .52 ? 't' : 'b'); $('dic').hidden = false; $('un').hidden = false; await look(m.text, m);
}
$('un').onclick = async () => { const m = cur; marks = marks.filter(x => x !== m); await del('hl', m.id); $('dic').hidden = true; paint(); }; $('dx').onclick = () => $('dic').hidden = true;
$('say').onclick = () => { if (!window.speechSynthesis) return toast('この端末では発音を再生できません。'); speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance($('dw').textContent); u.lang = 'en-US'; u.rate = .9; speechSynthesis.speak(u); };
$('bkw').onclick = () => { trail.pop(); const p = trail.pop(); look(p.q, p.m); };

/* ---------- 英英辞典 ---------- */
let dp; const shards = new Map();
function dict() { return dp ||= fetch('dict.bin').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => { const n = new DataView(b).getUint32(0, true), u = new Uint8Array(b), h = JSON.parse(new TextDecoder().decode(fflate.gunzipSync(u.subarray(4, 4 + n)))); return { i: h.i, x: h.x, u: u.subarray(4 + n) }; }).catch(e => { dp = null; throw e; }); }
function entry(D, w) { let a = 0, b = D.i.length - 1; while (a < b) { const m = (a + b + 1) >> 1; D.i[m][0] <= w ? a = m : b = m - 1; } let s = shards.get(a); if (!s) { const [, o, l] = D.i[a]; s = JSON.parse(new TextDecoder().decode(fflate.gunzipSync(D.u.subarray(o, o + l)))); shards.set(a, s); if (shards.size > 30) shards.delete(shards.keys().next().value); } return Object.hasOwn(s, w) ? s[w] : null; }
const norm = s => s.toLowerCase().replace(/[’‘]/g, "'").replace(/[‐‑]/g, '-').replace(/\u00ad/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
const RULES = { n: [['ses', 's'], ['xes', 'x'], ['zes', 'z'], ['ches', 'ch'], ['shes', 'sh'], ['men', 'man'], ['ies', 'y'], ['s', '']], v: [['ies', 'y'], ['es', 'e'], ['es', ''], ['s', ''], ['ied', 'y'], ['ed', 'e'], ['ed', ''], ['ing', 'e'], ['ing', '']], a: [['er', ''], ['er', 'e'], ['est', ''], ['est', 'e'], ['ier', 'y'], ['iest', 'y']] };
const isFunc = e => e?.p?.[0][0].length > 1;
function forms(D, w) { // 見出し語の候補を、ありそうな順に返す
  const out = [], add = k => { if (!out.includes(k) && entry(D, k)) out.push(k); }, e = entry(D, w); if (isFunc(e)) add(w); if (Object.hasOwn(D.x, w)) D.x[w].forEach(add); if (e && !e.w) add(w);
  if (!isFunc(e) && !Object.hasOwn(D.x, w)) for (const p in RULES) for (const [a, b] of RULES[p]) if (w.endsWith(a) && w.length > a.length + 1) { const k = w.slice(0, -a.length) + b, x = entry(D, k); if (x?.p?.some(q => q[0] === p)) { if (p === 'v' && ((a === 'ed' && b === 'e') || (a === 'ing' && b === 'e') || (a === 'es' && b === 'e'))) { add(k); break; } add(k); } }
  if (e && !out.length) add(w); if (!out.length && /['-]/.test(w)) { const b = w.replace(/'(s|ll|d|ve|re|m)?$/, '').replace(/n't$/, ''); if (b !== w) forms(D, b).forEach(add); else { forms(D, w.replace(/-/g, '')).forEach(add); if (!out.length) for (const q of w.split('-')) if (q.length > 2) forms(D, q).slice(0, 1).forEach(add); } }
  return out;
}
const firsts = (D, w) => [...new Set([w, ...(Object.hasOwn(D.x, w) ? D.x[w] : []), ...forms(D, w)])];
function phraseOf(D, ts) { if (ts.length < 2) return null; const rest = ts.slice(1).join(' '), hy = ts.slice(1).join('-'); for (const f of firsts(D, ts[0])) for (const k of [f + ' ' + rest, f + '-' + hy]) if (entry(D, k)) return k; const last = firsts(D, ts[ts.length - 1]); for (const l of last) { const k = [...ts.slice(0, -1), l].join(' '); if (entry(D, k)) return k; } return null; }
const POS = { n: 'noun', v: 'verb', a: 'adjective', r: 'adverb' };
const tap = s => { const f = document.createDocumentFragment(); let i = 0; for (const m of s.matchAll(WORD)) { f.append(s.slice(i, m.index), el('span', { className: 'w', textContent: m[0] })); i = m.index + m[0].length; } f.append(s.slice(i)); return f; };
function card(D, k, title) {
  const e = entry(D, k), d = el('div'); if (title) d.append(el('h3', { textContent: e.d || k }));
  if (e.w) { d.append(el('p', {}, tap(e.w)), el('p', { className: 'ja', textContent: "Webster's 1913 年版の語釈です。古い用法を含みます。" })); return d; }
  for (const [p, S] of e.p) { const ol = el('ol'); const li = ([df, ex, sy]) => { const i = el('li', {}, tap(df)); for (const x of ex || []) i.append(el('span', { className: 'ex' }, tap(x))); if (sy) { const y = el('span', { className: 'sy' }, '= '); y.append(tap(sy.join(', '))); i.append(y); } return i; }; const n = POS[p] ? 3 : 99; ol.append(...S.slice(0, n).map(li)); d.append(el('h4', { textContent: POS[p] || p }), ol); if (S.length > n) { const b = el('button', { className: 'more', textContent: `ほかの意味（${S.length - n}）`, onclick: () => { ol.append(...S.slice(n).map(li)); b.remove(); } }); d.append(b); } }
  return d;
}
/* SAP用語集 */
const flat = s => norm(s).replace(/[\/-]/g, ' ').replace(/\s+/g, ' '), SAP = new Map();
for (const l of (typeof SAP_TERMS === 'string' ? SAP_TERMS : '').split('\n')) { const [n, ja, d, x] = l.split('|'); if (!d) continue; const ks = n.split(','), t = { n: ks[0].trim(), ja, d, x }; for (const k of ks) { const f = flat(k); if (!SAP.has(f)) SAP.set(f, { t, up: /^[A-Z0-9]{2,5}$/.test(k.trim()) ? k.trim() : '' }); } }
function sapOf(raw) { // 選んだ文字列そのもの、または単数形・原形で一致するものを返す
  if (!cfg.sap) return null; const f = flat(raw), i = f.lastIndexOf(' ') + 1, h = f.slice(0, i), w = f.slice(i), c = [w];
  if (/ies$/.test(w)) c.push(w.slice(0, -3) + 'y'); if (/s$/.test(w) && !/ss$/.test(w)) c.push(w.slice(0, -1)); if (/es$/.test(w)) c.push(w.slice(0, -2)); if (/ed$/.test(w)) c.push(w.slice(0, -2), w.slice(0, -1)); 
  for (const k of c) for (const q of [h + k, (h + k).replace(/isation/g, 'ization').replace(/centre/g, 'center')]) { const e = SAP.get(q); if (e && (!e.up || raw.replace(/s$/, '').trim() === e.up)) return e.t; } return null;
}
function sapNear(m) { // 選んだ語を含む、文中でいちばん長いSAP用語
  const ws = [...m.raw.matchAll(WORD)].map(x => ({ i: x.index, e: x.index + x[0].length })), a0 = ws.findIndex(w => w.e > m.at), b0 = ws.findLastIndex(w => w.i < m.at + m.e - m.s); if (a0 < 0 || b0 < a0) return null;
  for (let n = Math.max(5, b0 - a0 + 1); n >= b0 - a0 + 1; n--) for (let a = Math.max(0, b0 - n + 1); a <= a0 && a + n <= ws.length; a++) { const t = m.raw.slice(ws[a].i, ws[a + n - 1].e); if (/[.,;:!?()“”"—]/.test(t)) continue; const k = sapOf(t.replace(/\s+/g, ' ')); if (k) return k; } return null;
}
const sapCard = t => el('div', { className: 'sap' }, el('h3', { textContent: t.n }), el('p', { className: 'sj', textContent: t.ja }), el('p', {}, tap(t.d)), t.x ? el('p', { className: 'sx', textContent: t.x }) : '');
const chips = (t, ks) => el('div', {}, el('p', { className: 'ja', textContent: t }), el('div', { className: 'chips' }, ...ks.map(k => el('button', { textContent: k, onclick: () => look(k) }))));
async function look(q, m) {
  const db = $('db'); trail.push({ q, m }); $('bkw').hidden = trail.length < 2; $('dw').textContent = q; $('dw').className = q.length > 40 ? 'long' : ''; $('web').href = 'https://dictionary.cambridge.org/dictionary/english/' + encodeURIComponent(norm(q).replace(/ /g, '-')); db.scrollTop = 0;
  const sap = (m?.raw && sapNear(m)) || sapOf(q); if (sap) { $('dw').textContent = sap.n; db.replaceChildren(sapCard(sap)); }
  let D; const now = trail.length; try { D = await dict(); } catch { db.replaceChildren(el('p', { className: 'ja', textContent: '辞書データを読み込めません。一度ネットにつないでKiiroを開き直してください。' })); return; } if (now !== trail.length) return;
  const ts = [...norm(q).matchAll(WORD)].map(x => x[0]), out = []; let ks = [];
  if (!ts.length || !/[a-z]/.test(ts.join(''))) { db.replaceChildren(el('p', { className: 'ja', textContent: '英語の単語ではないため、辞書は引けません。' })); return; }
  if (ts.length === 1) {
    ks = forms(D, ts[0]).slice(0, 3); if (ks.length && !sap) { $('dw').textContent = ks.length === 1 && ks[0] !== ts[0] ? ks[0] : q; }
    if (m && m.raw) { // 同じ文の中で、この語を含む句動詞・熟語を探す
      const ws = [...m.raw.matchAll(WORD)].map(x => ({ t: norm(x[0]), i: x.index, e: x.index + x[0].length })), c = ws.findIndex(w => w.i <= m.at && w.e > m.at), ph = []; if (c >= 0) for (let a = Math.max(0, c - 3); a <= c; a++) for (let n = 4; n > 1; n--) if (a + n > c && a + n <= ws.length && !/[.,;:!?()“”"—]/.test(m.raw.slice(ws[a].e, ws[a + n - 1].i))) { const k = phraseOf(D, ws.slice(a, a + n).map(w => w.t)); if (k && !entry(D, k).w && !ph.includes(k)) ph.push(k); }
      if (ph.length) out.push(chips('この文では、次の句かもしれません', ph));
    }
  } else { const k = phraseOf(D, ts); if (k) { ks = [k]; if (!sap) $('dw').textContent = k; } out.push(...(k || sap ? [] : [el('p', { className: 'ja', textContent: 'まとまった句としては載っていません。' })])); }
  const cards = ks.map(k => card(D, k, ks.length > 1)); if (ts.length === 1) out.push(...cards); else out.unshift(...cards);
  if (ts.length > 1) { const seen = [], ph = []; for (let a = 0; a < ts.length; a++) for (let n = Math.min(4, ts.length - a); n > 1; n--) { if (n === ts.length) continue; const k = phraseOf(D, ts.slice(a, a + n)); if (k && !entry(D, k).w && !ph.includes(k)) ph.push(k); } for (const t of ts) if (!seen.includes(t) && /[a-z]/.test(t)) seen.push(t); out.push(chips('1語ずつ引く', [...ph, ...seen].slice(0, 60))); }
  if (sap) { if (out.length && ts.length === 1) out.unshift(el('p', { className: 'ja gen', textContent: `一般の意味（${q}）` })); out.unshift(sapCard(sap)); if (m && !m.def) { m.def = `【SAP】${sap.n}：${sap.ja}。${sap.d}`; if (marks.includes(m)) put('hl', m).catch(() => { }); } }
  if (!ks.length && !sap && ts.length === 1) out.push(el('p', { className: 'ja', textContent: 'この辞書には載っていません。人名や地名、造語の可能性があります。' }));
  db.replaceChildren(...out);
  if (m && !m.def && ks.length) { const e = entry(D, ks[0]); m.def = e.w ? e.w.slice(0, 200) : e.p[0][1][0][0]; if (marks.includes(m)) put('hl', m).catch(() => { }); }
}
$('db').addEventListener('click', e => { if (e.target.className === 'w') look(e.target.textContent); });

/* ---------- 図の拡大 ---------- */
const Z = { s: 1, x: 0, y: 0, p: new Map(), last: 0 };
function zput() { const b = $('zm'), i = $('zi'), mx = Math.max(0, (i.offsetWidth * Z.s - b.clientWidth) / 2), my = Math.max(0, (i.offsetHeight * Z.s - b.clientHeight) / 2); Z.x = clamp(Z.x, -mx, mx); Z.y = clamp(Z.y, -my, my); i.style.transform = `translate(${Z.x}px,${Z.y}px) scale(${Z.s})`; }
function zoom(src) { $('zi').src = src; Z.s = 1; Z.x = Z.y = 0; Z.p.clear(); $('zm').hidden = false; zput(); }
function zat(k, cx, cy) { const n = clamp(Z.s * k, 1, 8), f = n / Z.s, x = cx - innerWidth / 2, y = cy - innerHeight / 2; Z.x = x - (x - Z.x) * f; Z.y = y - (y - Z.y) * f; Z.s = n; }
$('zm').addEventListener('pointerdown', e => { if (e.target.closest('button')) return; e.preventDefault(); try { $('zm').setPointerCapture(e.pointerId); } catch { } Z.p.set(e.pointerId, [e.clientX, e.clientY]); Z.mv = Z.p.size > 1 ? 99 : 0; });
$('zm').addEventListener('pointermove', e => { const o = Z.p.get(e.pointerId); if (!o) return; const n = [e.clientX, e.clientY]; Z.mv += Math.hypot(n[0] - o[0], n[1] - o[1]); if (Z.p.size === 1) { Z.x += n[0] - o[0]; Z.y += n[1] - o[1]; } else { const q = [...Z.p].find(([i]) => i !== e.pointerId)[1], d0 = Math.hypot(o[0] - q[0], o[1] - q[1]), d1 = Math.hypot(n[0] - q[0], n[1] - q[1]); Z.x += (n[0] - o[0]) / 2; Z.y += (n[1] - o[1]) / 2; if (d0 > 5) zat(d1 / d0, (n[0] + q[0]) / 2, (n[1] + q[1]) / 2); } Z.p.set(e.pointerId, n); zput(); });
for (const k of ['pointerup', 'pointercancel']) $('zm').addEventListener(k, e => { if (!Z.p.delete(e.pointerId) || Z.mv > 10 || k !== 'pointerup') return; const t = Date.now(); if (t - Z.last < 320) { Z.last = 0; if (Z.s > 1.05) { Z.s = 1; Z.x = Z.y = 0; } else zat(3, e.clientX, e.clientY); zput(); } else Z.last = t; });
$('zm').addEventListener('wheel', e => { e.preventDefault(); zat(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY); zput(); }, { passive: false }); $('zx').onclick = () => { $('zm').hidden = true; $('zi').removeAttribute('src'); };

/* ---------- 目次・ハイライト一覧・表示設定 ---------- */
$('home').onclick = home;
function side(tab) {
  hideUI(); $('side').hidden = false; $('t1').setAttribute('aria-selected', tab === 1); $('t2').setAttribute('aria-selected', tab === 2); const L = $('sl');
  if (tab === 1) { const list = bk.toc.length ? bk.toc : bk.spine.map((s, i) => ({ ch: i, hash: '', t: `${i + 1}`, lv: 0 })); let ci = -1; list.forEach((t, i) => { if (t.ch <= ch) ci = i; }); if (ci >= 0) ci = list.findIndex(t => t.ch === list[ci].ch); L.replaceChildren(...list.map((t, i) => { const b = el('button', { textContent: t.t, className: i === ci ? 'cur' : '', onclick: () => { hideUI(); $('rd').classList.remove('ui'); load(t.ch, { hash: t.hash }); } }); b.style.paddingLeft = 22 + t.lv * 18 + 'px'; return el('div', { className: 'row' }, b); })); }
  else { const hs = [...marks].sort((a, b) => a.ch - b.ch || a.s - b.s); L.replaceChildren(...(hs.length ? hs.map(m => el('div', { className: 'row' }, el('button', { onclick: async () => { hideUI(); await load(m.ch, { off: m.s }); show(m); } }, el('mark', { textContent: m.text }), el('small', { textContent: m.def || m.ctx.slice(0, 90) })), el('button', { className: 'x', textContent: '消す', onclick: async () => { marks = marks.filter(x => x !== m); await del('hl', m.id); paint(); side(2); } }))) : [el('p', { textContent: '本文の単語を長押しすると、ここに並びます。' })])); }
}
$('toc').onclick = () => side(1); $('hls').onclick = () => side(2); $('t1').onclick = () => side(1); $('t2').onclick = () => side(2); $('sx').onclick = hideUI;
function settings() {
  const row = (l, ...b) => el('div', {}, el('span', { textContent: l }), ...b), set = (k, v) => () => { const o = here(); cfg[k] = v; try { localStorage.kiiro = JSON.stringify(cfg); } catch { } layout({ off: o }); settings(); };
  const opt = (k, v, t) => { const b = el('button', { textContent: t, onclick: set(k, v) }); b.setAttribute('aria-pressed', cfg[k] === v); return b; };
  $('set').replaceChildren(row('文字', el('button', { textContent: '小さく', onclick: set('fs', clamp(cfg.fs - 1, 13, 36)) }), el('button', { textContent: '大きく', onclick: set('fs', clamp(cfg.fs + 1, 13, 36)) })), row('行間', opt('lh', 1.45, '狭い'), opt('lh', 1.65, '標準'), opt('lh', 1.9, '広い')), row('書体', opt('ff', 'book', '原書'), opt('ff', 'serif', 'Serif'), opt('ff', 'sans', 'Sans')), row('紙', opt('paper', 'white', '白'), opt('paper', 'gray', '灰'), opt('paper', 'night', '夜')), row('SAP用語', opt('sap', 1, '出す'), opt('sap', 0, '出さない')));
}
$('aa').onclick = () => { const s = $('set').hidden; closeAll(); $('set').hidden = !s; settings(); };
$('sk').onchange = e => { const T = sizes.reduce((a, b) => a + b, 0); let x = e.target.value / 1000 * T, i = 0; while (i < sizes.length - 1 && x > sizes[i]) x -= sizes[i++]; const fr = clamp(x / sizes[i], 0, 1); i === ch ? layout({ frac: fr }) : load(i, { frac: fr }); };

/* ---------- 起動とオフライン準備 ---------- */
document.documentElement.dataset.paper = cfg.paper; shelf().catch(() => toast('保存領域を開けません。プライベートブラウズでは使えません。'));
(async () => {
  const s = $('stat'); if (!('serviceWorker' in navigator)) { s.textContent = 'この開き方ではオフラインで使えません。https のアドレスから開いてください。'; return; }
  s.textContent = 'オフライン用のデータを準備しています（約11MB）。'; try { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; s.textContent = '準備完了。ネットにつながっていなくても、本も辞書も使えます。'; } catch { s.textContent = 'オフライン用のデータを保存できませんでした。ネットにつないで開き直してください。'; }
})();
