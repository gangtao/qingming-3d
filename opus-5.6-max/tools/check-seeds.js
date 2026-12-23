// 换随机种子的长时间模拟：node check-seeds.js [每颗种子模拟几秒=600] [每几步查一次=10] [种子…=0]
// 不开浏览器：在 Node 里把 src/ 的模块照网页的顺序拼起来，摆好场景，只算行人车船，不画画面；查法见 crowd-rules.js。
// 种子 0 就是网页里看到的那一场。每颗种子一个进程，几个核就同时跑几颗。
const fs = require('fs'),
  os = require('os'),
  path = require('path'),
  { fork } = require('child_process'),
  rules = require('./crowd-rules');
const ROOT = path.resolve(__dirname, '..');

/* 与 90-main.js 开场时同样的次序，少了贴图和画面 */
function world(seed) {
  const m = { exports: {} };
  new Function('module', 'exports', fs.readFileSync(path.join(ROOT, 'assets/three.min.js'), 'utf8'))(m, m.exports);
  const src = fs
      .readdirSync(path.join(ROOT, 'src'))
      .filter(f => /^[012]\d-.*\.js$/.test(f))
      .sort()
      .map(f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8'))
      .join('\n'),
    doc = { createElement: () => ({ getContext: () => null, style: {} }), getElementById: () => null };
  return new Function(
    'THREE',
    'document',
    'window',
    'SEED',
    src +
      `
bakeHeights(); definePeoplePools(); defineBeastPools(); defineCartPools(); defineBoatPools();
Trees.defAll(); buildScenes(); Boats.prep(); Crowd.init();
seedCrowd(SEED);
Runaway.init(); Boats.init(null); Traffic.build(); Strays.init();
return {
  get time() { return Crowd.time; },
  step(n) { for (let i = 0; i < n; i++) Crowd.step(); },
  movers: moverList, obstacles: () => Obst.report(), river: riverSD
};`
  )(m.exports, doc, { devicePixelRatio: 1 }, seed);
}

if (process.argv[2] === '--one') {
  const [sec, every, seed] = process.argv.slice(3).map(Number),
    c = rules(world(seed), every),
    n = Math.round((sec * 30) / every),
    k = Math.round(9000 / every);
  for (let i = 0; i < n; i += k) {
    c.run(Math.min(k, n - i));
    process.send({ seed, r: c.report(), end: i + k >= n });
  }
} else {
  const sec = +process.argv[2] || 600,
    every = +process.argv[3] || 10,
    seeds = process.argv.length > 4 ? process.argv.slice(4).map(Number) : [0],
    todo = seeds.slice(),
    R = new Map();
  let bad = 0,
    live = 0;
  const line = (s, r) =>
      `种子 ${s}：${r.模拟秒数} 秒，相碰 ${r.互相重叠次数}，穿障碍 ${r.穿过障碍次数}，下水 ${r.下水次数}，瞬移 ${r.瞬移次数}，` +
      `在走的 ${(r.平均在走的比例 * 100).toFixed(1)}%，等得最久 ${r.等得最久的[0] || '不到二十秒'}`,
    next = () => {
      if (!todo.length) {
        if (!live) {
          const L = [...R.values()],
            sum = k => L.reduce((a, r) => a + r[k], 0);
          console.log(
            `合计 ${L.length} 颗种子、${(sum('模拟秒数') / 3600).toFixed(1)} 小时：相碰 ${sum('互相重叠次数')}，穿障碍 ${sum('穿过障碍次数')}，` +
              `下水 ${sum('下水次数')}，瞬移 ${sum('瞬移次数')}`
          );
          process.exit(bad ? 1 : 0);
        }
        return;
      }
      const s = todo.shift(),
        p = fork(__filename, ['--one', sec, every, s]);
      live++;
      p.on('message', m => {
        R.set(m.seed, m.r);
        const r = m.r;
        if (m.end) {
          console.log(line(m.seed, r));
          if (r.问题明细.length) console.log('  ', JSON.stringify(r.问题明细));
          if (r.互相重叠次数 || r.穿过障碍次数 || r.下水次数 || r.瞬移次数) bad++;
        } else process.stderr.write(line(m.seed, r) + '\n');
      });
      p.on('exit', c => {
        live--;
        if (c) {
          bad++;
          console.log(`种子 ${s} 没跑完，退出码 ${c}`);
        }
        next();
      });
    };
  for (let i = 0; i < Math.max(1, os.cpus().length); i++) next();
}
