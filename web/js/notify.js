/* ============================================================
   🔔 notify.js — مكوّن موحّد للرسائل المنبثقة
   - Notify.toast(type,title,msg,opts)   إشعار غير معطِّل (يختفي وحده، شريط وقت، إيقاف بالتمرير)
   - Notify.confirm(opts[,doc])          نافذة تأكيد (Promise<boolean>)  بدل confirm()
   - Notify.dialog(opts[,doc])           نافذة بخيارات (Promise<value>)
   - Notify.job(title,steps)             ملخص عملية بخطوات (✅/⏳/❌ + إعادة)
   - Notify.undo(msg,opts)               تراجع بمهلة
   - Notify.installAlert(win)            يحوّل alert() إلى Toast
   - مركز إشعارات 🔔 بآخر الرسائل
   كل الدوال تقبل doc اختيارياً ليعمل المكوّن داخل نافذة الأرشيف المنبثقة أيضاً.
   ============================================================ */
(function () {
    'use strict';
    const LOG_KEY = 'notify_log_v1';
    const ICON = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️', loading: '⏳', danger: '🗑️' };
    let LOG = [];
    try { LOG = JSON.parse(localStorage.getItem(LOG_KEY) || '[]'); } catch (e) { LOG = []; }
    let unread = 0;
    const centers = new Set();   // docs التي فيها مركز إشعارات

    const esc = v => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    const CSS = `
.nf-stack{position:fixed;top:18px;right:18px;z-index:2147483000;display:flex;flex-direction:column;gap:10px;width:min(380px,calc(100vw - 28px));direction:rtl;font-family:'Segoe UI',Tahoma,'Noto Sans Arabic',sans-serif;pointer-events:none}
.nf-toast{pointer-events:auto;background:#fff;color:#1b2a3d;border-radius:12px;box-shadow:0 8px 26px rgba(15,39,64,.22);overflow:hidden;border-right:5px solid var(--c);animation:nfIn .22s ease-out}
.nf-toast.nf-out{animation:nfOut .2s ease-in forwards}
.nf-b{display:flex;gap:10px;padding:11px 14px;align-items:flex-start}
.nf-ic{font-size:20px;line-height:1.2}
.nf-tx{flex:1;min-width:0}
.nf-t{font-weight:700;font-size:14px;line-height:1.5;word-break:break-word}
.nf-m{font-size:12.5px;color:#5b6b80;margin-top:2px;line-height:1.7;white-space:pre-wrap;word-break:break-word}
.nf-x{cursor:pointer;color:#9aa8ba;font-size:20px;line-height:1;padding:0 2px}
.nf-x:hover{color:#dc3545}
.nf-bar{height:3px;background:var(--c);transform-origin:right;animation:nfBar linear forwards}
.nf-toast:hover .nf-bar{animation-play-state:paused}
.nf-act{display:flex;gap:12px;margin-top:6px;flex-wrap:wrap}
.nf-act a{color:#1f6feb;font-weight:700;font-size:12.5px;cursor:pointer;text-decoration:underline}
.nf-success{--c:#28a745}.nf-error{--c:#dc3545}.nf-warning{--c:#e8a200}.nf-info{--c:#17a2b8}.nf-loading{--c:#1f6feb}
@keyframes nfIn{from{opacity:0;transform:translateX(30px)}to{opacity:1;transform:none}}
@keyframes nfOut{to{opacity:0;transform:translateX(30px)}}
@keyframes nfBar{from{transform:scaleX(1)}to{transform:scaleX(0)}}
@keyframes nfSpin{to{transform:rotate(360deg)}}
.nf-spin{display:inline-block;animation:nfSpin 1s linear infinite}
.nf-ov{position:fixed;inset:0;background:rgba(15,39,64,.45);backdrop-filter:blur(2px);z-index:2147483100;display:flex;align-items:center;justify-content:center;padding:16px;direction:rtl;font-family:'Segoe UI',Tahoma,'Noto Sans Arabic',sans-serif;animation:nfFade .15s}
@keyframes nfFade{from{opacity:0}to{opacity:1}}
.nf-md{background:#fff;color:#1b2a3d;border-radius:16px;box-shadow:0 18px 50px rgba(15,39,64,.35);width:min(480px,100%);max-height:90vh;overflow:auto}
.nf-mh{padding:14px 18px;font-weight:800;font-size:16px;color:#fff;display:flex;gap:8px;align-items:center;background:var(--c)}
.nf-mb{padding:16px 18px;font-size:13.5px;line-height:1.8}
.nf-mf{padding:12px 18px;background:#f4f7fb;display:flex;gap:10px;flex-wrap:wrap}
.nf-ov .nf-btn,.nf-stack .nf-btn{all:unset;box-sizing:border-box;border:0!important;border-radius:22px!important;padding:8px 20px!important;font-weight:700!important;font-size:13px!important;cursor:pointer!important;font-family:inherit!important;line-height:1.4!important;text-align:center;box-shadow:none!important;text-shadow:none!important;width:auto!important;min-width:0!important;height:auto!important;transform:none!important}
.nf-btn:hover{filter:brightness(1.07)}
.nf-btn.nf-b-danger{background:#dc3545 !important;background-image:none!important;color:#fff!important}.nf-btn.nf-b-primary{background:#1f6feb!important;background-image:none!important;color:#fff!important}.nf-btn.nf-b-ghost{background:#e6ebf2!important;background-image:none!important;color:#33445a!important}.nf-btn.nf-b-outline{background:#fff!important;background-image:none!important;color:#1f6feb!important;border:1.5px solid #1f6feb!important}
.nf-btn:focus-visible{outline:3px solid rgba(31,111,235,.45)!important;outline-offset:2px}
.nf-chip{display:inline-block;background:#eef3fa;border:1px solid #d4e0ef;border-radius:8px;padding:1px 9px;font-size:12.5px;direction:ltr;unicode-bidi:embed;word-break:break-all}
.nf-kv{display:grid;grid-template-columns:auto 1fr;gap:4px 14px;background:#f6f9fd;border-radius:10px;padding:10px 12px;font-size:12.5px;margin:10px 0}
.nf-kv b{color:#5b6b80;font-weight:600}
.nf-sub{font-size:12px;color:#7a889c;margin-top:2px}.nf-sub:empty{display:none}
.nf-more{display:inline-block;margin-top:6px;font-size:12px;color:#2563eb;cursor:pointer;text-decoration:underline}
.nf-step{display:flex;align-items:center;gap:10px;padding:7px 0;border-bottom:1px dashed #e1e8f2;font-size:13.5px}
.nf-step:last-child{border:0}
.nf-step small{color:#7a889c;font-size:11.5px}
.nf-stack .nf-step .nf-btn{white-space:nowrap;margin-right:auto;padding:3px 14px!important;font-size:12px!important}
.nf-undo{pointer-events:auto;background:#1d2b3e;color:#fff;border-radius:12px;padding:12px 16px;display:flex;gap:14px;align-items:center;box-shadow:0 8px 24px rgba(15,39,64,.3);animation:nfIn .22s}
.nf-undo a{color:#7dc4ff;font-weight:800;cursor:pointer}
.nf-undo small{opacity:.7;display:block;font-size:12px}
.nf-bell{all:unset;box-sizing:border-box;position:fixed!important;bottom:68px;left:15px;z-index:2147482000;width:44px!important;height:44px!important;padding:0!important;border-radius:50%!important;background:#0f2740!important;background-image:none!important;color:#fff!important;border:0!important;font-size:20px!important;line-height:44px!important;text-align:center;cursor:pointer;box-shadow:0 6px 18px rgba(15,39,64,.35)!important;transform:none!important}
.nf-bell i{position:absolute;top:-4px;right:-4px;background:#dc3545;color:#fff;border-radius:10px;font-size:11px;font-style:normal;line-height:16px;padding:1px 6px;min-width:18px;text-align:center}
.nf-panel{position:fixed;bottom:120px;left:15px;z-index:2147482001;width:min(360px,calc(100vw - 28px));max-height:60vh;overflow:auto;background:#fff;color:#1b2a3d;border-radius:14px;box-shadow:0 14px 40px rgba(15,39,64,.35);direction:rtl;font-family:'Segoe UI',Tahoma,'Noto Sans Arabic',sans-serif}
.nf-ph{background:#0f2740;color:#fff;padding:12px 16px;font-weight:800;display:flex;justify-content:space-between;align-items:center;position:sticky;top:0}
.nf-ph a{font-size:12px;font-weight:600;opacity:.85;cursor:pointer}
.nf-pi{display:flex;gap:10px;padding:10px 16px;border-bottom:1px dashed #e1e8f2;font-size:13px}
.nf-pi small{display:block;color:#7a889c;font-size:11.5px}
.nf-empty{padding:26px;text-align:center;color:#7a889c;font-size:13px}
html[data-theme=dark] .nf-toast,html[data-theme=dark] .nf-md,html[data-theme=dark] .nf-panel{background:#14223a;color:#e5edf7}
html[data-theme=dark] .nf-m,html[data-theme=dark] .nf-step small,html[data-theme=dark] .nf-pi small{color:#93a4bb}
html[data-theme=dark] .nf-mf{background:#0f1a2d}html[data-theme=dark] .nf-kv{background:#0f1a2d}html[data-theme=dark] .nf-chip{background:#0f1a2d;border-color:#2a3b57}
html[data-theme=dark] .nf-btn.nf-b-ghost{background:#24344f!important;color:#e5edf7!important}
@media print{.nf-stack,.nf-bell,.nf-panel,.nf-ov{display:none!important}}
`;

    function ensure(doc) {
        doc = doc || document;
        if (!doc.getElementById('nf-css')) {
            const st = doc.createElement('style'); st.id = 'nf-css'; st.textContent = CSS;
            (doc.head || doc.documentElement).appendChild(st);
        }
        let stack = doc.getElementById('nf-stack');
        if (!stack) {
            stack = doc.createElement('div'); stack.id = 'nf-stack'; stack.className = 'nf-stack';
            (doc.body || doc.documentElement).appendChild(stack);
        }
        return stack;
    }

    // ---------------- سجل الإشعارات ----------------
    function pushLog(type, title, msg) {
        LOG.unshift({ t: Date.now(), type, title: String(title || '').slice(0, 160), msg: String(msg || '').slice(0, 300) });
        if (LOG.length > 40) LOG.length = 40;
        try { localStorage.setItem(LOG_KEY, JSON.stringify(LOG)); } catch (e) { }
        unread++;
        updateBells();
    }
    function ago(t) {
        const s = Math.floor((Date.now() - t) / 1000);
        if (s < 60) return 'الآن';
        if (s < 3600) return 'منذ ' + Math.floor(s / 60) + ' دقيقة';
        if (s < 86400) return 'منذ ' + Math.floor(s / 3600) + ' ساعة';
        return new Date(t).toLocaleString('ar-EG', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
    }
    function updateBells() {
        centers.forEach(doc => {
            const b = doc.getElementById('nf-bell'); if (!b) return;
            const i = b.querySelector('i'); if (i) { i.textContent = unread > 9 ? '9+' : unread; i.style.display = unread ? '' : 'none'; }
            try { b.style.setProperty('display', (typeof window.getCurrentUser === 'function' && window.getCurrentUser()) ? 'block' : 'none', 'important'); } catch (e) { }
        });
    }
    function renderPanel(doc) {
        const p = doc.getElementById('nf-panel'); if (!p) return;
        p.innerHTML = '<div class="nf-ph"><span>🔔 آخر الإشعارات</span><a id="nf-clear">مسح الكل</a></div>' +
            (LOG.length ? LOG.map(e => `<div class="nf-pi"><span>${ICON[e.type] || 'ℹ️'}</span><div>${esc(e.title)}${e.msg ? `<small>${esc(e.msg.slice(0, 120))}</small>` : ''}<small>${ago(e.t)}</small></div></div>`).join('') : '<div class="nf-empty">لا توجد إشعارات</div>');
        const c = p.querySelector('#nf-clear');
        if (c) c.onclick = () => {
            const saved = LOG.slice(); LOG = []; try { localStorage.setItem(LOG_KEY, '[]'); } catch (e) { }
            renderPanel(doc);
            Notify.undo('تم مسح الإشعارات', { ms: 6000, doc, onUndo: () => { LOG = saved; try { localStorage.setItem(LOG_KEY, JSON.stringify(LOG)); } catch (e) { } renderPanel(doc); } });
        };
    }
    function installCenter(doc) {
        doc = doc || document;
        ensure(doc);
        if (doc.getElementById('nf-bell')) return;
        const b = doc.createElement('button'); b.id = 'nf-bell'; b.className = 'nf-bell'; b.title = 'مركز الإشعارات'; b.innerHTML = '🔔<i style="display:none">0</i>';
        b.onclick = () => {
            let p = doc.getElementById('nf-panel');
            if (p) { p.remove(); return; }
            p = doc.createElement('div'); p.id = 'nf-panel'; p.className = 'nf-panel'; doc.body.appendChild(p);
            unread = 0; updateBells(); renderPanel(doc);
        };
        (doc.body || doc.documentElement).appendChild(b);
        centers.add(doc);
        updateBells();
        if (doc === document) setInterval(updateBells, 1500);
    }

    // ---------------- Toast ----------------
    function toast(type, title, msg, opts) {
        opts = opts || {};
        const doc = opts.doc || document;
        const stack = ensure(doc);
        type = ICON[type] ? type : 'info';
        if (!opts.noLog) pushLog(type, title, msg);
        const ms = opts.sticky ? 0 : (opts.ms || Math.min(14000, (type === 'error' ? 8000 : 4500) + String(msg || '').length * 35));
        const el = doc.createElement('div');
        el.className = 'nf-toast nf-' + type;
        el.innerHTML = `<div class="nf-b"><span class="nf-ic">${type === 'loading' ? '<span class="nf-spin">⏳</span>' : ICON[type]}</span><div class="nf-tx"><div class="nf-t">${esc(title)}</div>${msg ? `<div class="nf-m">${esc(msg)}</div>` : ''}<div class="nf-act"></div></div><span class="nf-x" title="إغلاق">×</span></div>${ms ? `<div class="nf-bar" style="animation-duration:${ms}ms"></div>` : ''}`;
        const act = el.querySelector('.nf-act');
        (opts.actions || []).forEach(a => {
            const l = doc.createElement('a'); l.textContent = a.label;
            l.onclick = () => { try { a.fn && a.fn(); } catch (e) { console.error(e); } if (a.close !== false) close(); };
            act.appendChild(l);
        });
        if (!act.children.length) act.remove();
        let timer = null, closed = false;
        function close() {
            if (closed) return; closed = true; clearTimeout(timer);
            el.classList.add('nf-out'); setTimeout(() => el.remove(), 200);
        }
        el.querySelector('.nf-x').onclick = close;
        const bar = el.querySelector('.nf-bar');
        if (bar) bar.addEventListener('animationend', close);
        // حدّ أقصى 5 إشعارات ظاهرة
        const vis = stack.querySelectorAll('.nf-toast:not(.nf-out)');
        if (vis.length >= 5) vis[0].querySelector('.nf-x').click();
        stack.appendChild(el);
        return {
            el, close,
            update(t, m, ty) {
                if (ty) { el.className = 'nf-toast nf-' + ty; el.querySelector('.nf-ic').textContent = ICON[ty]; }
                if (t != null) el.querySelector('.nf-t').textContent = t;
                if (m != null) { let x = el.querySelector('.nf-m'); if (!x) { x = doc.createElement('div'); x.className = 'nf-m'; el.querySelector('.nf-tx').insertBefore(x, el.querySelector('.nf-act') || null); } x.textContent = m; }
            }
        };
    }

    // ---------------- نافذة بخيارات ----------------
    // opts: {type,title,body(نص),details:[[k,v]],chip,buttons:[{label,value,cls}],doc,dismissValue}
    function dialog(opts, doc) {
        doc = (opts && opts.doc) || doc || document;
        return new Promise(resolve => {
            ensure(doc);
            const type = ICON[opts.type] ? opts.type : 'info';
            const ov = doc.createElement('div'); ov.className = 'nf-ov';
            const kv = (opts.details || []).map(d => `<b>${esc(d[0])}</b><span>${esc(d[1])}</span>`).join('');
            ov.innerHTML = `<div class="nf-md nf-${type}" role="dialog" aria-modal="true"><div class="nf-mh"><span>${esc(opts.icon || ICON[type])}</span><span>${esc(opts.title || '')}</span></div><div class="nf-mb">${opts.body ? `<div style="white-space:pre-wrap">${esc(opts.body)}</div>` : ''}${opts.chip ? `<div style="margin-top:6px"><span class="nf-chip">${esc(opts.chip)}</span></div>` : ''}${kv ? `<div class="nf-kv">${kv}</div>` : ''}${opts.note ? `<div style="color:#5b6b80;font-size:12.5px">${esc(opts.note)}</div>` : ''}</div><div class="nf-mf"></div></div>`;
            const foot = ov.querySelector('.nf-mf');
            let done = false;
            const finish = v => { if (done) return; done = true; doc.removeEventListener('keydown', onKey, true); ov.remove(); resolve(v); };
            (opts.buttons || []).forEach(b => {
                const bt = doc.createElement('button'); bt.className = 'nf-btn nf-b-' + (b.cls || 'ghost'); bt.textContent = b.label;
                bt.onclick = () => finish(b.value); foot.appendChild(bt);
            });
            const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); finish(opts.dismissValue); } };
            doc.addEventListener('keydown', onKey, true);
            ov.addEventListener('mousedown', e => { if (e.target === ov) finish(opts.dismissValue); });
            (doc.body || doc.documentElement).appendChild(ov);
            const first = foot.querySelector('.nf-b-' + (opts.focus || 'danger')) || foot.querySelector('button');
            // التركيز على زر الإلغاء للأمان في الحذف
            const safe = foot.querySelector('.nf-b-ghost');
            setTimeout(() => ((type === 'danger' || type === 'error') && safe ? safe : first).focus(), 30);
        });
    }

    // opts: {title,body,chip,details,okText,cancelText,danger,note}
    function confirmDlg(opts, doc) {
        opts = typeof opts === 'string' ? { body: opts } : (opts || {});
        const danger = !!opts.danger;
        return dialog({
            type: danger ? 'error' : (opts.type || 'warning'), icon: opts.icon || (danger ? '🗑️' : '❓'),
            title: opts.title || 'تأكيد', body: opts.body, chip: opts.chip, details: opts.details, note: opts.note,
            buttons: [{ label: opts.okText || 'تأكيد', value: true, cls: danger ? 'danger' : 'primary' }, { label: opts.cancelText || 'إلغاء', value: false, cls: 'ghost' }],
            dismissValue: false, doc: opts.doc || doc
        });
    }

    // ---------------- ملخص عملية بخطوات ----------------
    // steps: [{id,label}]  → handle: step(id,status['pending'|'ok'|'fail'|'warn'|'skip'],note,retryFn) , finish(title,type)
    function job(title, steps, opts) {
        opts = opts || {};
        const doc = opts.doc || document;
        const stack = ensure(doc);
        pushLog('loading', title, '');
        const el = doc.createElement('div'); el.className = 'nf-toast nf-loading';
        el.innerHTML = `<div class="nf-b"><span class="nf-ic"><span class="nf-spin">⏳</span></span><div class="nf-tx"><div class="nf-t"></div><div class="nf-sub"></div><div class="nf-steps" style="margin-top:6px;display:none"></div><a class="nf-more" role="button" tabindex="0">التفاصيل ▾</a></div><span class="nf-x" title="إغلاق">×</span></div>`;
        const tEl = el.querySelector('.nf-t'); tEl.textContent = title;
        const box = el.querySelector('.nf-steps'), sub = el.querySelector('.nf-sub'), more = el.querySelector('.nf-more');
        const rows = {};
        const showBox = on => { box.style.display = on ? '' : 'none'; more.textContent = on ? 'إخفاء التفاصيل ▴' : 'التفاصيل ▾'; };
        more.onclick = () => showBox(box.style.display === 'none');
        more.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); more.onclick(); } };
        const progress = () => { const all = [...box.querySelectorAll('.ic')]; const done = all.filter(x => !x.querySelector('.nf-spin')).length; sub.textContent = box.querySelector('.nf-spin') ? ('الخطوة ' + Math.min(done + 1, all.length) + ' من ' + all.length) : ''; };
        const SI = { pending: '<span class="nf-spin">⏳</span>', ok: '✅', fail: '❌', warn: '⚠️', skip: '➖' };
        (steps || []).forEach(s => {
            const r = doc.createElement('div'); r.className = 'nf-step';
            r.innerHTML = `<span class="ic">${SI.pending}</span><span class="lb"></span><small></small>`;
            r.querySelector('.lb').textContent = s.label; rows[s.id] = r; box.appendChild(r);
        });
        let closed = false, timer = null;
        const close = () => { if (closed) return; closed = true; clearTimeout(timer); el.classList.add('nf-out'); setTimeout(() => el.remove(), 200); };
        el.querySelector('.nf-x').onclick = close;
        stack.appendChild(el);
        const api = {
            el, close,
            step(id, status, note, retry) {
                const r = rows[id];
                if (!r) return;
                r.querySelector('.ic').innerHTML = SI[status] || SI.pending;
                if (status === 'fail' || status === 'warn') showBox(true);
                setTimeout(progress, 0);
                const sm = r.querySelector('small'); sm.textContent = note ? '— ' + note : '';
                const old = r.querySelector('.nf-btn'); if (old) old.remove();
                if (retry && (status === 'fail' || status === 'warn')) {
                    const b = doc.createElement('button'); b.className = 'nf-btn nf-b-outline'; b.textContent = '↻ إعادة';
                    b.onclick = async () => { api.step(id, 'pending', 'جاري المحاولة...'); try { const res = await retry(); api.step(id, res === false ? 'fail' : 'ok', res === false ? 'فشلت المحاولة' : '', res === false ? retry : null); } catch (e) { api.step(id, 'fail', e.message, retry); } api.settle(); };
                    r.appendChild(b);
                }
            },
            settle() {
                progress();
                // إذا لم يبق شيء قيد التنفيذ: حدّد الحالة النهائية
                const ics = [...box.querySelectorAll('.ic')].map(x => x.textContent.trim());
                if (box.querySelector('.nf-spin')) return;
                const bad = ics.filter(x => x === '❌').length, warn = ics.filter(x => x === '⚠️').length;
                const ty = bad ? (bad === ics.length ? 'error' : 'warning') : (warn ? 'warning' : 'success');
                el.className = 'nf-toast nf-' + ty; el.querySelector('.nf-ic').textContent = ICON[ty];
                tEl.textContent = (api._doneTitle || title) + (bad ? ' — مع تنبيه' : '');
                if (!bad && !warn) { clearTimeout(timer); timer = setTimeout(close, 6000); }
                pushLog(ty, tEl.textContent, '');
            },
            finish(t, ty) { if (t) api._doneTitle = t; if (ty) { el.className = 'nf-toast nf-' + ty; el.querySelector('.nf-ic').textContent = ICON[ty]; } api.settle(); },
            has(id) { return !!rows[id]; }
        };
        return api;
    }

    // ---------------- تراجع ----------------
    function undo(msg, opts) {
        opts = opts || {};
        const doc = opts.doc || document;
        const stack = ensure(doc);
        const ms = opts.ms || 8000;
        const el = doc.createElement('div'); el.className = 'nf-undo';
        el.innerHTML = `<span style="font-size:20px">${esc(opts.icon || '🗑️')}</span><div style="flex:1"><div style="font-weight:700">${esc(msg)}</div><small>${opts.note ? esc(opts.note) : ''}</small></div><a>↩ تراجع</a>`;
        let settled = false;
        const end = (undone) => {
            if (settled) return; settled = true; clearTimeout(t); el.remove();
            try { undone ? opts.onUndo && opts.onUndo() : opts.onCommit && opts.onCommit(); } catch (e) { console.error(e); }
        };
        el.querySelector('a').onclick = () => end(true);
        const t = setTimeout(() => end(false), ms);
        stack.appendChild(el);
        return { commitNow: () => end(false), undo: () => end(true) };
    }

    // ---------------- alert() → Toast ----------------
    function installAlert(win, doc) {
        win = win || window;
        if (win.__nfAlert) return;
        win.__nfAlert = true;
        win.__nativeAlert = win.alert ? win.alert.bind(win) : null;
        win.alert = function (m) {
            try {
                let s = String(m == null ? '' : m).trim();
                if (!s) return;
                let type = 'info';
                if (/^(✅|🎉)/.test(s)) type = 'success';
                else if (/^(❌|⛔|🚫)|فشل|خطأ|تعذّر|تعذر/.test(s.split('\n')[0])) type = 'error';
                else if (/^(⚠️|⏳|📭)/.test(s)) type = 'warning';
                const lines = s.split('\n');
                let title = lines[0].replace(/^[\s✅❌⚠️ℹ️⛔🚫🎉⏳📭]+/u, '').trim() || lines[0];
                let body = lines.slice(1).join('\n').trim();
                if (title.length > 90 && !body) { body = title; title = type === 'error' ? 'خطأ' : (type === 'warning' ? 'تنبيه' : (type === 'success' ? 'تم' : 'إشعار')); }
                toast(type, title, body, { doc: doc || win.document });
            } catch (e) { if (win.__nativeAlert) win.__nativeAlert(m); }
        };
    }

    // المدير يرى التفاصيل التقنية؛ المستخدم العادي يرى عبارة مبسّطة
    function isAdmin() { try { const u = typeof getCurrentUser === 'function' ? getCurrentUser() : null; return !!(u && u.role === 'admin'); } catch (e) { return false; } }
    function friendly(err, fallback) { const m = err && err.message ? err.message : String(err || ''); return isAdmin() ? (m || fallback) : fallback; }
    const Notify = { isAdmin, friendly, toast, dialog, confirm: confirmDlg, job, undo, installAlert, installCenter, esc, getLog: () => LOG.slice() };
    window.Notify = Notify;
    // التهيئة التلقائية في الصفحة الرئيسية
    function boot() { try { installAlert(window); installCenter(document); } catch (e) { console.error(e); } }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
