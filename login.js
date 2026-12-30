/*!
 * ChattyST · 网易云登录
 * Copyright (c) 2026 ChattyST. 允许非商业二改和分享，请保留署名、致谢与许可。
 * 许可见 LICENSE，致谢见 README.md。依赖声明保留在服务端入口 index.mjs。
 */
const VERSION = '1.2.0';
const ID = 'chatty-netease-login';
const ENDPOINT = '/api/plugins/chattyst-netease/v1';
const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const safe = local || location.protocol === 'https:';
const context = () => window.SillyTavern?.getContext?.();
let mounted, observer;

function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

function button(label, handler, primary = false) {
    const b = element('button', primary ? 'cn-primary' : '', label);
    b.type = 'button';
    b.addEventListener('click', handler);
    return b;
}

// Share only the existing player's active flag and encrypted, device-bound resume data.
// Account credentials are handled by the same-origin server, never entered in this panel.
function storageKey(create = false) {
    try {
        const storage = context()?.accountStorage;
        if (!storage) return null;
        let id = storage.getItem('pocketST.v2.local');
        if (!id && create) {
            id = Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
            storage.setItem('pocketST.v2.local', id);
        }
        return id ? 'chattyST.netease.server.v1.' + id : null;
    } catch { return null; }
}
function validRemember(data) {
    return local && Number.isSafeInteger(data?.until) && data.until > Date.now()
        && typeof data.resume === 'string' && /^[A-Za-z0-9_-]{20,20000}$/.test(data.resume);
}
function remembered() {
    try {
        const key = local && storageKey();
        const data = key && JSON.parse(localStorage.getItem(key));
        if (data?.active && validRemember(data)) return data.resume;
    } catch { /* Storage can be disabled. The session still works. */ }
    return '';
}
function saveState(info) {
    try {
        const key = storageKey(Boolean(info));
        if (!key) return false;
        if (!info) localStorage.removeItem(key);
        else localStorage.setItem(key, JSON.stringify(validRemember(info)
            ? { active: true, until: info.until, resume: info.resume } : { active: true }));
        return Boolean(info && validRemember(info));
    } catch { return false; }
}

async function call(op, data, signal) {
    if (!safe) throw new Error('请使用本机地址或 HTTPS 访问酒馆。');
    const headers = context()?.getRequestHeaders?.();
    if (!headers) throw new Error('酒馆尚未就绪，请稍后再试。');
    const controller = new AbortController();
    const abort = () => controller.abort();
    if (signal?.aborted) throw new DOMException('已取消', 'AbortError');
    signal?.addEventListener('abort', abort, {once:true});
    const timer = setTimeout(abort, op === 'cancel' ? 3000 : op === 'poll' ? 26000 : 15500);
    try {
        const res = await fetch(ENDPOINT, {
            method:'POST', mode:'same-origin', credentials:'same-origin', redirect:'error',
            cache:'no-store', referrerPolicy:'no-referrer', signal:controller.signal,
            headers:{...headers, 'Content-Type':'application/json', 'X-ChattyST':'1'},
            body:JSON.stringify({op, ...data}),
        });
        if (res.status === 404 || res.status === 405) {
            throw Object.assign(new Error('这个酒馆还没有启用网易云账号服务。'), {missing:true});
        }
        if ([401,403].includes(res.status)) throw new Error('酒馆没有允许这次请求，请刷新后重新检查。');
        if (!res.ok) throw new Error('酒馆暂时无法连接账号服务，请稍后再试。');
        const body = await res.json();
        if (body?.pocket !== 1) throw new Error('账号服务版本不匹配，请检查服务端。');
        if (body.ok !== true) throw new Error(body.tag === 'expired'
            ? '登录已过期，请重新扫码。' : '网易云连接暂不可用，请稍后重试。');
        return body;
    } catch (err) {
        if (err.name === 'AbortError') throw new Error('等待超时，请重新检查。');
        if (err instanceof TypeError || err instanceof SyntaxError) throw new Error('未收到有效的账号服务响应，请检查酒馆连接。');
        throw err;
    } finally {
        signal?.removeEventListener('abort', abort);
        clearTimeout(timer);
    }
}

// SillyTavern serves personal and global extensions at the same URL.
// Use its in-memory scope and user data. Never interpolate arbitrary input into a shell.
async function setupLocation() {
    const [{extensionTypes}, user] = await Promise.all([
        import('/scripts/extensions.js'), import('/scripts/user.js'),
    ]);
    if (user.isAdmin?.() === false) return null;
    const type = extensionTypes?.['third-party/NetEase-Login'];
    if (type === 'global') return 'public/scripts/extensions/third-party/NetEase-Login/setup.cjs';
    const handle = user.getCurrentUserHandle?.() ?? user.currentUser?.handle
        ?? (!user.accountsEnabled ? 'default-user' : '');
    if (type !== 'local' || !/^[A-Za-z0-9_-]{1,128}$/.test(handle)) throw new Error();
    return 'data/' + handle + '/extensions/NetEase-Login/setup.cjs';
}

function commandRow(label) {
    const row = element('div', 'cn-command');
    const code = element('code');
    const copy = button(label, async () => {
        let ok = false;
        try {
            await navigator.clipboard.writeText(code.textContent);
            ok = true;
        } catch {
            const sel = window.getSelection();
            const range = document.createRange();
            range.selectNodeContents(code);
            sel?.removeAllRanges();
            sel?.addRange(range);
            try { ok = document.execCommand('copy'); } catch { /* Long press still works. */ }
            if (ok) sel?.removeAllRanges();
        }
        copy.textContent = ok ? '已复制' : '请长按上方命令复制';
        clearTimeout(timer);
        timer = setTimeout(() => { copy.textContent = label; }, 2400);
    });
    let timer;
    row.append(code, copy);
    return { row, set(text) {
        clearTimeout(timer);
        code.textContent = text;
        copy.textContent = label;
    }};
}

function setupPanel() {
    const setup = element('details', 'cn-setup');
    const body = element('div');
    body.append(element('p', '', '正在确认安装位置…'));
    const title = element('summary', '', '安装与卸载 · 仅房主');
    setup.append(title, body);
    let action = 'install';
    let refresh = () => {};
    setup.forService = version => {
        const update = version !== null && (!version || /^1\.[01]\./.test(version));
        action = update ? 'update' : 'install';
        title.textContent = update ? '更新账号服务 · 仅房主' : '安装与卸载 · 仅房主';
        refresh();
    };
    let initialized = false;
    setup.addEventListener('toggle', async () => {
        if (!setup.open || initialized) return;
        initialized = true;
        let script;
        try { script = await setupLocation(); }
        catch {
            body.textContent = '未识别安装位置。请查看 GitHub 说明中的手动路径。';
            const link = element('a', '', '查看说明');
            link.href = 'https://github.com/ChattyST/NetEase-Login#安装与更新';
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            body.append(link);
            initialized = false;
            return;
        }
        if (!script) {
            body.textContent = '请由房主在酒馆服务器上操作。只想停止使用时，退出登录并停用自己的扩展即可。';
            return;
        }
        const mode = element('label','cn-mode');
        const termux = element('input');
        termux.type = 'checkbox';
        termux.autocomplete = 'off';
        termux.checked = local && /Android/i.test(navigator.userAgent);
        mode.append(termux, 'Termux · ~/SillyTavern，执行后启动酒馆');
        const steps = element('p');
        const install = commandRow('复制安装命令');
        const upgrade = commandRow('复制更新命令');
        const note = element('p', 'cn-note');
        const remove = commandRow('复制卸载命令');
        const uninstall = element('details', 'cn-uninstall');
        uninstall.append(element('summary','','卸载账号服务'),
            element('p','','先退出登录，再复制下方命令。请在删除扩展前执行，共用酒馆会影响所有人。'),
            remove.row,
            element('p','','启动酒馆后，去「管理扩展程序」删除「ChattyST · 网易云登录」并刷新。歌单和主题会保留。'));
        function update() {
            const prefix = termux.checked ? 'cd ~/SillyTavern && ' : '';
            const suffix = termux.checked ? ' && bash start.sh' : '';
            const line = op => prefix + 'node ' + script + ' ' + op + suffix;
            steps.textContent = termux.checked
                ? '复制命令，在 Termux 按 Ctrl+C 停下酒馆，再粘贴并回车。使用其他目录时请取消勾选。'
                : '复制命令，停止酒馆后在 SillyTavern 主目录粘贴并执行，再按平时的方式启动酒馆。';
            const upgrading = action === 'update';
            install.row.hidden = upgrading;
            upgrade.row.hidden = !upgrading;
            note.textContent = upgrading
                ? '只更新账号服务，保留原配置、主题和歌单。启动后刷新页面。'
                : '每台酒馆只需安装一次。开启服务器插件前会备份配置，请确认其他插件也可信。';
            install.set(line('install'));
            upgrade.set(line('update'));
            remove.set(line('uninstall'));
        }
        termux.addEventListener('change', update);
        refresh = update;
        update();
        body.replaceChildren(mode, steps, install.row, upgrade.row, note, uninstall);
    });
    return setup;
}

function mount(host) {
    if (mounted || document.getElementById(ID)) return;
    const root = element('div','extension_container');
    root.id = ID;
    const drawer = element('details');
    const title = element('summary', '', 'ChattyST · 网易云登录');
    const panel = element('div','cn-panel');
    const state = element('div','cn-state');
    state.setAttribute('role','status');
    const hint = element('div','cn-note');
    const image = element('img','cn-qr');
    image.alt = '网易云音乐登录二维码';
    image.hidden = true;
    const choice = element('label','cn-choice');
    const checkbox = element('input');
    checkbox.type = 'checkbox';
    checkbox.autocomplete = 'off';
    choice.append(checkbox, '在这台设备记住登录，最长 30 天');
    choice.hidden = true;
    const actions = element('div','cn-actions');
    const setup = setupPanel();
    setup.hidden = true;
    panel.append(state, hint, image, choice, actions, setup);
    drawer.append(title,panel);
    root.append(drawer);
    host.append(root);

    let job, timer, ticket, deadline;
    function clear(cancel = true) {
        job?.abort();
        clearTimeout(timer);
        if (ticket && cancel) call('cancel',{ticket}).catch(()=>{});
        ticket = '';
        image.hidden = true;
        image.removeAttribute('src');
        choice.hidden = true;
        setup.hidden = true;
        setup.open = false;
    }
    function begin() {
        clear();
        job = new AbortController();
        return job.signal;
    }
    function display(heading, description, ...controls) {
        state.textContent = heading;
        hint.textContent = description;
        actions.replaceChildren(...controls);
        actions.hidden = !controls.length;
    }
    const retry = () => button('重新检查', check, true);
    function report(error) {
        clear();
        setup.hidden = false;
        if (error.missing) {
            setup.forService(null);
            display('扩展已安装，账号服务未开启', '自己搭的酒馆请复制下方安装命令。使用他人的酒馆请联系房主。',retry());
            setup.open = true;
        } else display('未能连接',error.message,retry());
    }
    function serviceNotice(info) {
        const version = info?.serviceVersion || '';
        setup.forService(version);
        if (version === VERSION) return '账号服务 ' + VERSION + '。';
        if (!version || /^1\.[01]\./.test(version)) return '账号服务仍是旧版，请房主展开下方更新项。';
        return '请检查网页扩展与账号服务的版本。';
    }
    function showSignedIn(info) {
        if (info.connected !== true || !/^[1-9]\d{0,19}$/.test(String(info.uid))
            || !/^[a-f0-9]{24}$/.test(info.session || '')) throw new Error('尚未确认账号，请重试。');
        clear(false);
        setup.hidden = false;
        const saved = saveState(info);
        const nick = String(info.nickname || '网易云用户').slice(0,55);
        const caption = saved ? '本机记住至 ' + new Date(info.until).toLocaleDateString('zh-CN') + '。' : '本次酒馆运行期间有效。';
        display('已连接 · ' + nick, caption + serviceNotice(info) + '刷新后可同步到播放器。',button('刷新状态',check),button('退出登录', () => {
            display('退出网易云登录？','会断开当前酒馆的连接，并清除本机记住的状态。',button('取消',check),button('确认退出',logout,true));
        }));
    }
    function showReady(message = '', notice = '') {
        clear();
        display(message || '账号服务已连接', notice + (local
            ? '用网易云音乐 App 扫码确认。默认仅在本次酒馆运行期间登录。'
            : '当前酒馆的服务器将处理登录凭据。只在信任的酒馆扫码。'),
            button('扫码登录',login,true));
        checkbox.checked = false;
        choice.hidden = !local;
        setup.hidden = false;
    }
    async function check() {
        const signal = begin();
        if (!safe) {
            display('需要安全连接','请通过本机地址或 HTTPS 访问酒馆。');
            return;
        }
        display('正在检查账号服务…','');
        try {
            const resume = remembered();
            const info = await call('status',resume ? {resume} : {}, signal);
            if (signal.aborted) return;
            if (info.connected) return showSignedIn(info);
            if (resume) saveState(null);
            showReady('', serviceNotice(info));
        } catch (err) { if (!signal.aborted) report(err); }
    }
    async function login() {
        const remember = local && checkbox.checked;
        const signal = begin();
        display('正在生成二维码…','',button('取消登录',check));
        try {
            const auth = await call('start',{remember},signal);
            if (signal.aborted) return;
            if (auth.connected) return showSignedIn(auth);
            if (!/^[a-f0-9]{36}$/.test(auth.ticket || '') || typeof auth.qrImg !== 'string'
                || auth.qrImg.length > 120000 || !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(auth.qrImg)) {
                throw new Error('未收到有效的登录二维码。');
            }
            ticket = auth.ticket;
            deadline = Date.now()+150000;
            image.src = auth.qrImg;
            image.hidden = false;
            display('等待扫码','请用网易云音乐 App 扫一扫。使用同一部手机时，可以从相册选取截图。请勿分享二维码。',button('取消登录',check));
            let misses = 0;
            async function poll() {
                if (signal.aborted) return;
                if (Date.now() >= deadline) return showReady('二维码已过期');
                if (!document.hidden) {
                    try {
                        const reply = await call('poll',{ticket},signal);
                        if (signal.aborted) return;
                        misses = 0;
                        if (reply.connected) return showSignedIn(reply);
                        if (reply.state === 800) return showReady('二维码已过期');
                        if (reply.state === 802) {
                            state.textContent = '已扫码';
                            hint.textContent = '请在网易云音乐 App 里确认登录。';
                        } else if (reply.state !== 801) throw new Error('未能确认扫码状态。');
                    } catch (err) {
                        if (signal.aborted) return;
                        if (++misses >= 3 || err.missing) return report(err);
                        hint.textContent = '正在重新检查登录状态…';
                    }
                }
                timer = setTimeout(poll,2100);
            }
            timer = setTimeout(poll,2100);
        } catch (err) { if (!signal.aborted) report(err); }
    }
    async function logout() {
        const signal = begin();
        display('正在退出…','');
        try {
            await call('disconnect',{},signal);
            if (signal.aborted) return;
            saveState(null);
            showReady('已退出登录');
        } catch (err) { if (!signal.aborted) report(err); }
    }
    drawer.addEventListener('toggle',() => {
        if (drawer.open && root.isConnected) check();
        else { clear(); display('',''); }
    });
    function onHide() { drawer.open = false; clear(); display('',''); }
    window.addEventListener('pagehide',onHide);
    mounted = () => {
        window.removeEventListener('pagehide',onHide);
        clear();
        root.remove();
    };
}

export function activate() {
    if (mounted || observer) return;
    const find = () => document.getElementById('extensions_settings2') || document.getElementById('extensions_settings');
    const host = find();
    if (host) return mount(host);
    observer = new MutationObserver(() => {
        const el = find();
        if (!el) return;
        observer.disconnect();
        observer = null;
        mount(el);
    });
    observer.observe(document.documentElement,{childList:true,subtree:true});
}
export function stop() {
    observer?.disconnect();
    observer = null;
    mounted?.();
    mounted = null;
}
if (Array.from(document.scripts).some(script => script.src === import.meta.url)) activate();
