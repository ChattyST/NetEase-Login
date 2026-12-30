/*!
 * ChattyST · 网易云登录 | Copyright (c) 2026 ChattyST
 * 允许非商业二改与分享，请保留署名、致谢及许可。见 LICENSE 和 README.md。
 * 仅供酒馆管理员在终端运行。只处理本机文件，不联网，不运行插件。
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const { createHash } = require('node:crypto');
const { createInterface } = require('node:readline/promises');

const globalExtension = path.basename(path.dirname(__dirname)) === 'third-party';
const root = path.resolve(__dirname, globalExtension ? '../../../../..' : '../../../..');
const config = path.join(root, 'config.yaml');
const plugins = path.join(root, 'plugins');
const archive = path.join(root, '.chattyst-netease');
const marker = path.join(archive, 'switch.json');
const filename = 'ChattyST-NetEase.mjs';
const target = path.join(plugins, filename);
const flag = 'enableServerPlugins';
const current = '7319ba523d7363929b59350552df007a2db4db5236eca5918bb7d03b10d58f91';
const known = new Set([current, '7883b6bf38ebe3ca9fbb417337aae50a9d1a52fa8ac4ec1a9e175788431418a2', 'f233229b61b10c5d7a18bd7aef980a050996ef089ccc11857512d3f79ea2b899']);
const hash = data => createHash('sha256').update(data).digest('hex');
const stat = file => fs.lstatSync(file, { throwIfNoEntry: false });
const write = (file, data, mode = 0o600) => fs.writeFileSync(file, data, { flag: 'wx', mode });
function check(ok, message) { if (!ok) throw new Error(message); }
function read(file) {
    check(stat(file)?.isFile(), '文件缺失或为链接，请检查 ' + path.basename(file));
    return fs.readFileSync(file, 'utf8');
}
function inspectRoot() {
    const relative = path.relative(root, __dirname).split(path.sep).join('/');
    check(/^(data\/[^/]+\/extensions|public\/scripts\/extensions\/third-party)\/NetEase-Login$/.test(relative)
        && stat(path.join(root, 'server.js'))?.isFile()
        && stat(path.join(root, 'src/plugin-loader.js'))?.isFile()
        && JSON.parse(read(path.join(root, 'package.json'))).name?.toLowerCase() === 'sillytavern',
    '请从当前 SillyTavern 的「安装扩展程序」安装 NetEase-Login，确认酒馆目录正确。');
    for (const dir of [plugins, archive]) {
        check(!stat(dir) || stat(dir).isDirectory(), '目录异常或为链接，请先检查 ' + path.basename(dir));
    }
}

// Only touch the top-level scalar. Keep comments, formatting and later edits intact.
function planConfig(install, otherCount) {
    const yaml = createRequire(path.join(root, 'package.json'))('yaml');
    const before = read(config);
    function parse(text) {
        const doc = yaml.parseDocument(text, { prettyErrors: false });
        check(!doc.errors.length && yaml.isMap(doc.contents), '无法安全读取 config.yaml，请检查配置格式。');
        return doc.get(flag, true);
    }
    const node = parse(before);
    check(node === undefined || (yaml.isScalar(node) && !node.anchor && typeof node.value === 'boolean'),
        '请检查 config.yaml 中 enableServerPlugins 的布尔值。');
    const recorded = stat(marker) ? read(marker) : '';
    const previous = recorded ? JSON.parse(recorded).previous : null;
    check(!stat(marker) || ['off', 'absent'].includes(previous), '开关记录异常，请检查 .chattyst-netease/switch.json。');
    const turningOn = install && !node?.value;
    const turningOff = !install && previous && !otherCount && node?.value;
    let after = before;
    if (turningOn || turningOff) {
        if (node) {
            const [start, end] = node.range;
            const left = before.slice(0, start), right = before.slice(end);
            check(/^(true|false)$/i.test(before.slice(start, end)), '配置写法特殊，请手动检查 enableServerPlugins。');
            if (turningOff && previous === 'absent' && /(?:^|\n)enableServerPlugins: $/.test(left) && /^\r?\n/.test(right)) {
                after = left.slice(0, -(flag.length + 2)) + right.replace(/^\r?\n/, '');
            } else after = left + String(install) + right;
        } else {
            const nl = before.includes('\r\n') ? '\r\n' : '\n';
            after += (before.endsWith('\n') ? '' : nl) + flag + ': true' + nl;
        }
        check(Boolean(parse(after)?.value) === install, '无法安全切换服务器插件，请检查 config.yaml。');
    }
    const next = install && turningOn && !recorded
        ? JSON.stringify({ previous: node ? 'off' : 'absent' }) + '\n' : install ? recorded : '';
    return { before, after, turningOn, recorded, next };
}

function inventory() {
    const mine = [], others = [];
    const allowed = new Set(['.git','manifest.json','login.js','login.css','setup.cjs','index.mjs','README.md','LICENSE']);
    for (const entry of stat(plugins) ? fs.readdirSync(plugins, { withFileTypes: true }) : []) {
        const name = entry.name, file = path.join(plugins, name);
        const folder = /^(NetEase-Login|ChattyST-NetEase|ChattyST)$/i.test(name);
        if (name === filename || folder) {
            const conflict = '发现同名或已修改的插件 ' + name + '，请先人工核对。没有覆盖或删除它。';
            if (folder) check(entry.isDirectory() && fs.readdirSync(file).every(f => allowed.has(f)), conflict);
            else check(entry.isFile(), conflict);
            const bundle = folder ? path.join(file, 'index.mjs') : file;
            check(stat(bundle)?.isFile(), conflict);
            const digest = hash(read(bundle).replace(/\r\n/g, '\n'));
            check(known.has(digest), conflict);
            mine.push({ file, digest });
        } else if (entry.isDirectory() || entry.isSymbolicLink() || /\.[mc]?js$/i.test(name)) {
            check(!/(chattyst.*netease|netease-login)/i.test(name), '发现另一份账号插件，请先检查 plugins 目录。');
            others.push(name);
        }
    }
    return { mine, others };
}

async function main() {
    const op = process.argv[2];
    check(process.argv.length === 3 && ['install', 'update', 'uninstall'].includes(op), '请指定 install、update 或 uninstall。');
    const updating = op === 'update';
    const install = op !== 'uninstall';
    inspectRoot();
    const { mine, others } = inventory();
    if (updating) check(mine.length > 0, '没有找到已安装的账号服务。请在扩展中查看首次安装命令。');
    const source = install && read(path.join(__dirname, 'index.mjs')).replace(/\r\n/g, '\n');
    if (install) check(hash(source) === current, '账号服务文件不完整或版本不符，请先更新扩展。');
    const plan = planConfig(install, others.length);
    const change = plan.before !== plan.after;
    if (updating) check(!change, '服务器插件尚未启用。原地更新不会改动开关，请先由房主检查配置。');
    const keep = install && mine.some(x => x.file === target && x.digest === current);
    const retire = mine.filter(x => !keep || x.file !== target);
    if (!change && !retire.length && (!install || keep) && plan.recorded === plan.next) {
        console.log(install ? '账号服务已是 1.2.0，启动酒馆即可。' : '未发现需要卸载的 ChattyST 账号服务。');
        return;
    }
    if (plan.turningOn && others.length) {
        console.log('开启服务器插件也会加载 plugins 中的其他项目，请核对来源。');
        for (const name of others) console.log('  ' + JSON.stringify(name));
        check(process.stdin.isTTY, '请在交互式终端核对这些项目。');
        const terminal = createInterface({ input: process.stdin, output: process.stdout });
        try {
            const reply = await terminal.question('确认全部可信后输入 y 再回车，其他输入取消。 ');
            check(reply.trim().toLowerCase() === 'y', '已取消，没有修改酒馆。');
        } finally { terminal.close(); }
    }
    check(read(config) === plan.before && JSON.stringify(inventory()) === JSON.stringify({ mine, others }),
        '配置或插件已变动，请停服后重试。');
    if (!stat(archive)) fs.mkdirSync(archive, { mode: 0o700 });
    if (!stat(path.join(archive, '.gitignore'))) write(path.join(archive, '.gitignore'), '*\n');
    if (install && !stat(plugins)) fs.mkdirSync(plugins);
    const backup = fs.mkdtempSync(path.join(archive, op + '-'));
    if (change) {
        write(path.join(backup, 'config.yaml.bak'), plan.before);
        write(path.join(backup, 'config.tmp'), plan.after, stat(config).mode & 0o777);
    }
    const undo = [];
    function move(from, to) {
        fs.renameSync(from, to);
        undo.push(() => fs.renameSync(to, from));
    }
    try {
        for (const { file } of retire) move(file, path.join(backup, path.basename(file)));
        if (install && !keep) {
            write(target, source);
            undo.push(() => fs.unlinkSync(target));
        }
        if (plan.recorded !== plan.next) {
            if (plan.next) {
                write(marker, plan.next);
                undo.push(() => fs.unlinkSync(marker));
            } else move(marker, path.join(backup, 'switch.json'));
        }
        if (change) {
            check(read(config) === plan.before, '配置已被其他程序修改，请稍后重试。');
            fs.renameSync(path.join(backup, 'config.tmp'), config);
        }
    } catch (err) {
        for (const revert of undo.reverse()) revert();
        throw err;
    }
    if (change || retire.length) console.log('本机备份目录 ' + path.relative(root, backup));
    if (!install && others.length) console.log('检测到其他插件，已保留服务器插件开关。');
    if (updating) {
        console.log('账号服务已更新到 1.2.0。启动酒馆后刷新页面。');
        return;
    }
    console.log(install
        ? '账号服务已安装。启动酒馆后，打开「ChattyST · 网易云登录」扫码。'
        : '账号服务已卸载。启动酒馆后，在「管理扩展程序」删除「ChattyST · 网易云登录」并刷新。');
}
main().catch(err => {
    console.error('操作未完成。' + (err instanceof SyntaxError ? '请检查配置文件或安装记录的格式。' : err.message));
    process.exitCode = 1;
});
