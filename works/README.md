# 本机作品与成品重开

对应 [Issue #3](https://github.com/sunnyyang0822-stack/squishy-studio/issues/3) 的 2026-11-21 首版范围和 2026-12-25 保存失败决策，沿用 [A 的六字段配方](https://github.com/sunnyyang0822-stack/squishy-studio/blob/8590938/docs/v1-making-handoff.md)。独立入口为同源的 **`/works/`**。当前分支不包含制作页或大厅的入口接线。

## 给 A 的接入方式

在制作完成且场景可交互后，给保存控件一个独立的空容器，引入 `/works/works.css` 和已有的 `/styles.css`。配方改变时重新挂载，离开成品步骤时移除控件。不要传整个场景或编辑中的 draft。

```js
import * as worksProvider from '/src/local-works.mjs';
import { mountSave } from '/works/ui.mjs';

mountSave(saveContainer, () => ({ recipeVersion: 1, recipe: maker.getState().recipe }));
// A 自行提供“我的作品”入口，链接到 /works/。
```

若使用 A 自己的保存按钮，在用户点击时调用 `await worksProvider.save({ recipeVersion: 1, recipe })`。只有 fulfilled 后才能显示成功。保存期间只锁保存按钮，失败后保留成品、当前试捏状态及输入，原位提示并允许“重试保存”。不要自动跳转、重置成品或自动重试。

独立页面会按主线 `canRestartShell('play', recipe)` 检查可玩性，打开时为每次试捏创建新的渲染宿主，使用现有 `previewFor('play', recipe)` 与 `createModelPreview`。关闭或离页会取消加载并释放宿主。当前仅允许七种非猫爪 × 三内芯的指甲油，以及黏土圆球 × 薄、中、厚蜡。其他合法配方保留在列表并解释暂不可玩。没有依赖尚未合入的制作页文件。

如需在 A 的页面内嵌列表，在沿用 `/showcase.css` 的 `.hall-page` 主题容器内挂载。A 决定如何进入成品，并在重开同配方时创建新实例或完全重置旧实例。不要沿用可能带有损伤的相同配方缓存。

```js
import { mountWorks } from '/works/ui.mjs';
const host = {
  supports: recipe => finishedSupport(recipe).supported, // 必须返回同步布尔值
  onOpen: async ({ id, recipeVersion, recipe }) => openFreshProduct(recipe),
};
const gallery = mountWorks(listContainer, host);
await gallery.ready;
await gallery.refresh(); // 例如同页新增作品后

// 已知作品 ID 时可以单独调用，无需拼接配方 URL。
await worksProvider.openWork(id, host);
```

`openFreshProduct` 代表 A 提供的导航或场景回调。点击时重新读取、校验并检查支持范围，只有严格的 `true` 才执行 `onOpen(work)`，回调结果或错误原样传给调用方。没有默认圆球回退。存储层不执行场景操作。

## 存储契约

`src/local-works.mjs` 的方法均返回 Promise。底层是当前浏览器同源的 localStorage，每件作品一个独立的 `squishy-studio:work:<id>` 键，按用户主动保存次数新增。没有共享列表索引、自动迁移、覆写或清除全部数据。

| 方法 | 成功返回 |
| --- | --- |
| `save({recipeVersion: 1, recipe})` | `{id, version: 1, recipeVersion: 1, createdAt, recipe}`，32 个小写十六进制字符的随机 ID，时间为 Unix 毫秒。写入并读回确认后返回。 |
| `get(id)` | 新解析的 work。配方和记录只取白名单字段。 |
| `list()` | `{works, issues}`。按创建时间倒序排列，异常记录以 `{id, code}` 单独列出，不删除。 |
| `remove(id)` | 仅移除指定作品，成功为 true，ID 非法或不存在为 false。当前只交付接口，不增加删除入口。 |
| `openWork(id, {supports, onOpen})` | 重新校验后返回 `onOpen(work)` 的结果。 |

`recipe` 只保存 `styleId`、`coreMaterial`、`coreColor`、`shellMaterial`、`shellColor`、`waxThickness`。蜡厚度为 `thin/medium/thick`，指甲油必须显式提供 `null`。七种非猫爪造型与三内芯沿用 A 的稳定 ID，慢回弹使用 `butter`。颜色来自现有十色表。展示名和示意色由 ID 推导。额外的 feel 参数、草稿偏好、裂纹、碎片、绘画、姿态和网格都不会传入渲染配置。

| LocalWorksError.code | 处理方式 |
| --- | --- |
| `QUOTA` | 空间不足，提示腾出空间后重试。不要建议清除此网站的数据。 |
| `UNAVAILABLE` | 存储访问被拒或不可用。提示检查权限，读取时提供“重新读取”。 |
| `WRITE_FAILED` | 写入未能确认。保留当前成品，允许重试。 |
| `NOT_FOUND` | 作品已不存在或 ID 无效。提示可能被清除，不打开旧快照。 |
| `CORRUPT` / `UNSUPPORTED_VERSION` / `INVALID_RECIPE` | 损坏、版本不兼容或配方失效。隔离原记录，不猜默认值。 |
| `UNPLAYABLE` | 配方有效但当前无法完整试捏。保留原记录，不降级。 |

常驻提示为“作品仅保存在当前设备的浏览器中。”和“清除网站数据后，作品可能会丢失。”。浏览器清空数据后无法可靠区分首次使用与曾经保存过，页面展示空态及常驻提示，不承诺可恢复或跨设备备份。

## 验证与截图

运行 `npm run build` 后执行 `node --test --test-concurrency=1 tests/local-works.test.cjs tests/local-works-browser.test.cjs`。PowerShell 额外设置 `$env:WORKS_EVIDENCE = '1'` 可重新生成下列截图。

- [空状态](evidence/mobile-empty.png) · [作品列表](evidence/mobile-day.png) · [320 白天](evidence/narrow-day.png) · [320 夜晚](evidence/narrow-night.png) · [横屏](evidence/landscape-night.png) · [宽屏](evidence/wide-night.png)
- [空间不足](evidence/save-quota.png) · [继续试捏并重试成功](evidence/save-success.png) · [夜间拒绝保存](evidence/save-denied-night.png) · [拒绝读取](evidence/read-denied.png)
- [异常记录](evidence/mobile-invalid.png) · [另一标签移除后点击](evidence/removed-elsewhere.png) · [薄蜡破损](evidence/wax-damaged.png) · [同配方重开](evidence/wax-reopened.png) · [慢回弹云朵与指甲油](evidence/polish-opened.png)

证据来自 Windows Edge 无头浏览器和 Playwright 视口模拟。保存截图由测试将真实控件挂载到独立成品场景或独立容器。配额不足和权限拒绝由测试注入，真实渲染、按压、碎裂、正常读写与双标签页均在浏览器中执行。尚未验证实体手机、Safari、Firefox、隐私模式和实际耗尽磁盘或浏览器配额。正式制作页导航与更广的蜡皮支持由 A、B 后续集成。
