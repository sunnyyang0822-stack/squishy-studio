# B：首版成品场景交接

## 核实基线与范围

从 `origin/main c140b5cd1d8aaacd3c9c7f5558911927b4f48974` 建立 `codex/wax-product-integration`，工作树位于项目内 `.worktrees/wax-product-integration`。

2026-11-21 通过 GitHub CLI 只读核实：[#3](https://github.com/sunnyyang0822-stack/squishy-studio/issues/3) OPEN，最新首版决策为「选造型 → 内芯试捏 → 独立壳片选配 → 合成过场 → 成品交互」，绘画移至第二版；[#38](https://github.com/sunnyyang0822-stack/squishy-studio/issues/38) OPEN；[#41](https://github.com/sunnyyang0822-stack/squishy-studio/issues/41) CLOSED；[#43](https://github.com/sunnyyang0822-stack/squishy-studio/issues/43) CLOSED；[#53](https://github.com/sunnyyang0822-stack/squishy-studio/issues/53) OPEN，猫爪全部套壳暂停。

薄蜡 PR #57、中蜡 PR #58、厚蜡 PR #51/#54/#60 已合并。#41/#43 的最终关闭说明明确：7 非猫爪造型 × 3 内芯只覆盖制作预览，最终带蜡壳仍限黏土圆球。#38 原始正文中 1 秒等历史描述不覆盖已确认预设的当前时序；本任务直接调用当前预设，不重新调参。指甲油 PR #55 已合并，复用其 `polish-shell`。

读过根目录最新 AGENTS.md、docs/orb-feels.md，以及 A 工作树 `docs/v1-making-handoff.md`（只读）。以下接口按 A 的提案实现。B 不改 `make/`、`detail/`、大厅、首页或作品存储；旧详情页的历史 `play` 门控保留，不能用旧详情页验收本次成品接口。A 需要在自己的 `make/providers.js` 导入此模块，完成顺序集成后再走新五段流程。

## A：稳定配方与生命周期

2026-12-25 复核 #3 新增的首页、保存失败、存储提示和壳片直接转动决策。均不改变成品六字段或恢复语义。按 A 的 `8590938:docs/v1-making-handoff.md` 集成。加载时锁定已有和新建输入，忽略 commit 内同步绘制的提前通知，只有本次 restore 后的完整帧可就绪。取消后保留禁用状态，须重新 initialize/update 或 dispose。

浏览器原生 ES 模块入口：`src/finished-scene.js`，无需新依赖或复制场景。

```js
import { createFinishedScene } from '/src/finished-scene.js';
const scene = createFinishedScene(mount, {
  onUnavailable(error) { /* WebGL 丢失后提供重试 */ },
  onState({ state, recipe, error }) { /* idle/loading/ready/failed/disposed */ },
  onEvent(event) { audio?.handleEvent(event); },
});
const recipe = {
  styleId: 'donut', coreMaterial: 'butter', coreColor: 'mint',
  shellMaterial: 'wax', shellColor: 'rose', waxThickness: 'thick',
};
if (!scene.supports(recipe)) { /* 阻止合成，呈现不支持信息 */ }
await scene.initialize(recipe, { signal });
await scene.update(nextRecipe, { signal });
scene.restore();
scene.stopInput();
scene.dispose();
```

- 六个字段与 A 一致。仅 `orb/cloud/cylinder/donut/pyramid/flower/star`；内芯 `clay/marshmallow/butter`，后者映射原 `slow-rebound + full-matte`。颜色使用 `detail/orb-colors.mjs` 的 ID。
- 蜡为 `thin/medium/thick`；指甲油有效配方必须 `waxThickness:null`。糖、猫爪、未知材质/颜色明确拒绝 `UNSUPPORTED_RECIPE`，不静默回退裸芯或改成圆球黏土。
- `initialize/update` 都在完整壳已真实绘制、芯和姿态完成原恢复时钟后 resolve，GLB/引擎/渲染错误可失败；不能以模块已下载冒充场景就绪。同配方再次打开也重建完整损伤状态，准备期间禁用新成品的输入，避免中途打断恢复后把旧压痕带入作品。实例切换仍用现有 `createModelPreview` 的 prepare/commit/dispose、revision 和 AbortSignal。
- 更新最新请求生效，旧异步准备被取消/释放。加载失败保留已提交场景，调用方可重试。停止输入、取消、失焦、后台沿原宿主流程；dispose 幂等并释放输入、rAF、WebGL、外壳和碎片。
- 后台旋转沿原鼠标手势，但已隐藏的挂载区和输入处于 disabled 的初始化成品不得获得全局旋转手势，避免打断完整恢复或让未选中的预览一起旋转。当前请求取消后状态回到 idle；ready 消费端同步切换/销毁不会抢走原请求的就绪 Promise。
- `restore()` 仅在 ready 且无 pending 更新时执行，复用原宿主的完整壳 `reset` 与芯/颜色/姿态恢复时钟；不改配方。恢复为渐进过程，`shell-restore` 表示壳已完整重新绘制，芯仍可处于渐进恢复。
- 成品显式传 `mode:'finished', waxCollection:false`，复用已确认的碎片掉落清理路径。没有新增收集盘玩法。三个蜡预设和三种内芯工厂、参数、几何安全检查均不变。
- 初始化挂载区必须保留非零布局尺寸；合成期间可用 `visibility:hidden` 隐藏，但不要先 `display:none` 再等待真实绘制的 ready Promise 才显示，否则不会产生可绘制帧。离开合成/场景时由 A 取消传入的 AbortSignal。
- `supports()` 表示当前已实现的配方与渲染能力，不等于发布验收。A 开放成品组合时还必须遵守 `artifacts/wax-product/matrix.md` 的性能阻塞；本轮存在长帧且真机未验收，不能仅凭 boolean 宣称所有组合流畅。

## C：真实事件合同 v1

这是 B 的实现合同，尚未收到 C 的确认，不能宣称已完成音频或真机视听验收。事件由场景 `onEvent` 提供；渲染模块不加载、合成或播放音频。一个场景实例只有一份观察器，销毁后停止通知。

公共字段：`version:1, sequence, type, recipeKey, styleId, feelId, shellMaterial, waxThickness`。sequence 在底层场景实例内单调，造型/质感重建会更换实例；音频归属仍以 A 所持实例生命周期管理。

| type | 触发依据 | 额外字段 |
| --- | --- | --- |
| `scene-ready` | 当前配置至少一次真实 `renderer.render` 成功 | 配方身份 |
| `shell-crack` | 蜡 `cracked` 或指甲油 `damagedVertices` 相比上一帧增加，壳已同步绘制 | `count`, `measure` 明确单位 |
| `shell-fracture` | 实际 `detached` 增加 | `count`，指甲油不虚构掉落 |
| `core-deform` | 真实当前顶点相对上一帧距原始位置增加 | `displacement`, `speed` |
| `core-recover` | 真实顶点距原始位置减少 | 同上；不是松手定时音 |
| `core-motion-end` | 实测运动停止或内芯求解器已无后续帧 | 无新裂/挤压来源 |
| `shell-restore` | 显式恢复后完整壳首次重新绘制 | 不代表自动回弹会长回蜡壳 |

运动/裂纹事件含 `time`（rAF 单调时钟，秒）、`elapsed`（实际帧间隔，秒）、`active`、`restoring`。`displacement` 是该帧顶点到原始位置的距离变化最大值（模型单位），`speed=displacement/elapsed`。这是几何活动强度，不是压力传感器、能量或物理功；滑动可能同时产生局部按入和局部恢复，C 应结合 `active/restoring` 决定声音。显式恢复与自然回弹通过 `restoring` 区分。

蜡 `exposure` 为真实已脱落分区数/总分区数，`exposureScope:'global-detached-panel-fraction'`。分区面积不同，不能作为面积或局部覆盖率。指甲油为 `null`。

### v1 兼容补充

只在真实活动事件上读 `localExposure`，例如 `{ version: 1, type: 'core-deform', active: true, restoring: false, localExposure: true, exposure: 0.08888888888888889 }`。C 应严格判断布尔值，缺失或 null 均代表未知。完整样本见 [四次触屏输入](../artifacts/wax-product/touch-contact.json)。

- 对已接受的触点，用同一相机射线查询当帧形变后的芯与壳。芯在前为 true，蜡片在前为 false，包括尚未移出视线的掉落碎片。仅代表该点的几何可见性，无法测量指腹面积、接触力或遮挡物是否仍附着。失去芯命中、距离近似相等、非活动、恢复等返回 null。
- 指甲油在前且重心插值损伤低于着色器最小开孔阈值时为 false。其余可能出现 GPU discard 的点为 null，不猜测像素孔洞。没有膜遮挡且命中芯时为 true。
- 成品关闭收集盘，碎片越界或到期回收，无落地碰撞信号。`shell-fracture` 仅表示脱离，不发落地或芯断裂事件。停止输入沿原取消路径，C 在切换、取消、销毁时按 A 生命周期停音，不依赖虚构的停止形变。

壳裂/碎裂事件先于同帧芯活动事件。定时驻留仍由已确认蜡皮自身实现，只有实际损伤/脱落增加才通知；静止顶点不持续产生挤压事件。棉花糖松手冻结时不虚构恢复事件。消费端异常隔离，不使渲染循环中断。

## 验证入口与限制

独立验证夹具 `tests/fixtures/finished-scene.html` 使用以上真实接口、正式 GLB、正式预设和正式构建包，不改生产页面布局。直接访问可复测，例如：

`/tests/fixtures/finished-scene.html?style=donut&core=butter&thickness=thick`

测试：`node --test tests/finished-scene.test.cjs tests/finished-scene-browser.test.cjs`。浏览器测试默认 63 蜡组合 × 桌面/模拟触屏，包含 GPU 实际上传、短按/长按、真实 GLB 曲率部位、拖动、重复按压、恢复、同配方重开、资源数量与销毁事件停止、取消/竞态/失败。`FINISHED_CASES=orb:clay:thin`、`FINISHED_DEVICES=desktop` 可选择复现，完整验收不得以子集代替。

正常 DPR=1，固定桌面 1280×900、模拟触屏 390×844。记录实时帧间隔（包含长帧；不把 >250ms 样本删掉），在昂贵的 exhaustive 几何检查前停止采样，避免将测试检查开销混入交互帧统计。视频另设 `FINISHED_EVIDENCE=1`，需 Playwright FFmpeg；将工具缓存放项目 `.tmp/playwright` 并设 `PLAYWRIGHT_BROWSERS_PATH`。每例 JSON 报告保留完整几何检查；正常速度录像覆盖圆球与甜甜圈代表组合。

手机模拟不是 iPhone/Android 真机，Safari、真机性能与视听盲听均未测。曲率检查只覆盖实际命中的指定区域和拖动路径，不能推断任意长时间操作、所有颜色与所有视角均通过。性能长帧或几何失败在矩阵单独保留，不降低现有检查或参数。

## 共享文件与回滚

性能复测 2026-12-26 在同一浏览器夹具下完成。成品云朵厚蜡启用已有 performanceOptimizations 后，黏土桌面 P95 由 133.4ms 降至 38.9ms，慢回弹由 105.5ms 降至 44.4ms，棉花糖由 161.2ms 降至 127.6ms。三者几何、裂纹和事件回归通过。棉花糖仍是性能阻塞。甜甜圈和花朵未启用，避免未经独立矩阵证明改变碰撞结果。

共享文件 `src/orb-preview.js` 增加真实事件、就绪与输入保护。共享 `src/thin-wax.mjs` 仅为成品云朵慢回弹厚蜡复用已有保守距离下界，不能证明安全时仍精查。预设文件不变。B 另在 `src/thin-wax-panels.mjs` 为已裂表面板增加上传前的逐顶点保守距离复核，修复五角星慢回弹薄蜡的一处附着内侧顶点违规，未改变参数。圆球慢回弹薄蜡的 75ms 碎片穿芯依赖 A 的 0ac2d62，正常帧抽样通过不能解除该阻塞。由集成者与 #61、#63 顺序整合源码，再重新生成 `assets/orb-preview.js`，不得覆盖他人产物。

回滚 B 对应提交并运行 `npm run build:orb` 即恢复旧共享宿主；A 若已接入应同时撤销提供者导入。没有数据/作品存储迁移。本 PR 仅关联 #3/#38/#41/#43/#53，不关闭这些 Issue，不自行合并。
