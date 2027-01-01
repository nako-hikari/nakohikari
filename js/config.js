(function () {
    const RESERVED = ['site', 'all', 'template'];

    function parseConfig(text) {
        const cfg = { site: {}, profiles: {}, all: { above: [], below: [] }, template: null };
        let target = null, list = null, cur = null, inItems = false;
        const finish = () => {
            if (cur && list && Object.values(cur).some(v => v)) list.push(cur);
            cur = null;
        };
        const start = () => { finish(); inItems = true; cur = {}; };

        text.replace(/^\uFEFF/, '').split(/\r?\n/).forEach(raw => {
            const line = raw.trim();
            if (!line || line.startsWith('//')) return;
            const sec = line.match(/^\[([^\]]+)\]$/);
            if (sec) {
                finish();
                inItems = false;
                const name = sec[1].trim().toLowerCase();
                if (name === 'site') { target = cfg.site; list = null; }
                else if (name === 'all') { target = {}; list = cfg.all.above; }
                else {
                    target = { buttons: [] };
                    list = target.buttons;
                    if (name === 'template') cfg.template = target;
                    else cfg.profiles[name] = target;
                }
                return;
            }
            if (!target) return;
            if (/^#{3,}$/.test(line)) { finish(); if (list === cfg.all.above) list = cfg.all.below; start(); return; }
            if (/^(links?)?={3,}$/i.test(line)) { start(); return; }
            const eq = line.indexOf('=');
            if (eq < 1) return;
            const key = line.slice(0, eq).trim().toLowerCase();
            const val = line.slice(eq + 1).trim();
            if (inItems) cur[key] = val;
            else target[key] = val;
        });
        finish();
        return cfg;
    }

    const pairs = o => Object.entries(o)
        .filter(([k]) => k !== 'buttons')
        .map(([k, v]) => k + '=' + String(v).replace(/[\r\n]+/g, ' '));
    const items = list => list.length ? ['link====', ...list.flatMap(b => [...pairs(b), '===='])] : [];

    function serializeConfig(cfg) {
        const out = ['[site]', ...pairs(cfg.site), ''];
        Object.entries(cfg.profiles).forEach(([name, p]) => out.push('[' + name + ']', ...pairs(p), ...items(p.buttons), ''));
        out.push('[all]', 'link====', ...cfg.all.above.flatMap(b => [...pairs(b), '====']), '####', ...cfg.all.below.flatMap(b => [...pairs(b), '====']), '');
        if (cfg.template) out.push('[template]', ...pairs(cfg.template), ...items(cfg.template.buttons), '');
        return out.join('\n');
    }

    window.NakoConfig = { parseConfig, serializeConfig, RESERVED };
})();
