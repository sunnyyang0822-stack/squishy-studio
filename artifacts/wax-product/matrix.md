# 成品组合实测矩阵

每行是一个独立配方组合；预览栏来自合并基线，不冒充本轮独立壳片 UI 验收。成品/恢复栏验证 B 的真实成品 API；A 页面接入另行集成。

真机、Safari 和声音尚未验收。性能列的长帧为实测阻塞；其余也不能宣称手机真机通过。

| 造型/内芯/蜡厚度 | 制作预览基线 | 成品功能 | 完整恢复 | 桌面 P95/max ms | 模拟触屏 P95/max ms | 限制/证据 |
| --- | --- | --- | --- | --- | --- | --- |
| 圆球/黏土/薄 | 已合并 | 采样通过 | 通过 | 50.0/55.5 | 39.0/44.5 | 真机待验 [desktop](orb-clay-thin-desktop.json) [图](orb-clay-thin-desktop.png) [mobile](orb-clay-thin-mobile.json) [图](orb-clay-thin-mobile.png) |
| 圆球/黏土/中 | 已合并 | 采样通过 | 通过 | 27.9/33.4 | 27.8/38.8 | 真机待验 [desktop](orb-clay-medium-desktop.json) [图](orb-clay-medium-desktop.png) [mobile](orb-clay-medium-mobile.json) [图](orb-clay-medium-mobile.png) |
| 圆球/黏土/厚 | 已合并 | 采样通过 | 通过 | 27.8/55.5 | 22.2/44.2 | 真机待验 [desktop](orb-clay-thick-desktop.json) [图](orb-clay-thick-desktop.png) [mobile](orb-clay-thick-mobile.json) [图](orb-clay-thick-mobile.png) |
| 圆球/棉花糖/薄 | 已合并 | 采样通过 | 通过 | 55.5/61.2 | 38.9/49.9 | 真机待验 [desktop](orb-marshmallow-thin-desktop.json) [图](orb-marshmallow-thin-desktop.png) [mobile](orb-marshmallow-thin-mobile.json) [图](orb-marshmallow-thin-mobile.png) |
| 圆球/棉花糖/中 | 已合并 | 采样通过 | 通过 | 27.8/27.9 | 27.8/33.5 | 真机待验 [desktop](orb-marshmallow-medium-desktop.json) [图](orb-marshmallow-medium-desktop.png) [mobile](orb-marshmallow-medium-mobile.json) [图](orb-marshmallow-medium-mobile.png) |
| 圆球/棉花糖/厚 | 已合并 | 采样通过 | 通过 | 33.3/55.5 | 27.9/55.6 | 真机待验 [desktop](orb-marshmallow-thick-desktop.json) [图](orb-marshmallow-thick-desktop.png) [mobile](orb-marshmallow-thick-mobile.json) [图](orb-marshmallow-thick-mobile.png) |
| 圆球/慢回弹/薄 | 已合并 | 采样通过 | 通过 | 77.8/89.0 | 77.8/94.6 | **75ms 穿芯阻塞，依赖 #63** 真机待验 [desktop](orb-butter-thin-desktop.json) [图](orb-butter-thin-desktop.png) [mobile](orb-butter-thin-mobile.json) [图](orb-butter-thin-mobile.png) |
| 圆球/慢回弹/中 | 已合并 | 采样通过 | 通过 | 55.6/66.7 | 38.9/61.1 | 真机待验 [desktop](orb-butter-medium-desktop.json) [图](orb-butter-medium-desktop.png) [mobile](orb-butter-medium-mobile.json) [图](orb-butter-medium-mobile.png) |
| 圆球/慢回弹/厚 | 已合并 | 采样通过 | 通过 | 27.7/50.0 | 33.4/50.0 | 真机待验 [desktop](orb-butter-thick-desktop.json) [图](orb-butter-thick-desktop.png) [mobile](orb-butter-thick-mobile.json) [图](orb-butter-thick-mobile.png) |
| 云朵/黏土/薄 | 已合并 | 采样通过 | 通过 | 72.3/77.8 | 88.8/99.9 | 真机待验 [desktop](cloud-clay-thin-desktop.json) [图](cloud-clay-thin-desktop.png) [mobile](cloud-clay-thin-mobile.json) [图](cloud-clay-thin-mobile.png) |
| 云朵/黏土/中 | 已合并 | 采样通过 | 通过 | 66.8/66.8 | 66.7/66.8 | 真机待验 [desktop](cloud-clay-medium-desktop.json) [图](cloud-clay-medium-desktop.png) [mobile](cloud-clay-medium-mobile.json) [图](cloud-clay-medium-mobile.png) |
| 云朵/黏土/厚 | 已合并 | 采样通过 | 通过 | 133.4/166.6 | 233.3/377.7 | **性能阻塞** [desktop](cloud-clay-thick-desktop.json) [图](cloud-clay-thick-desktop.png) [mobile](cloud-clay-thick-mobile.json) [图](cloud-clay-thick-mobile.png) |
| 云朵/棉花糖/薄 | 已合并 | 采样通过 | 通过 | 144.4/166.8 | 133.3/133.4 | **性能阻塞** [desktop](cloud-marshmallow-thin-desktop.json) [图](cloud-marshmallow-thin-desktop.png) [mobile](cloud-marshmallow-thin-mobile.json) [图](cloud-marshmallow-thin-mobile.png) |
| 云朵/棉花糖/中 | 已合并 | 采样通过 | 通过 | 66.7/66.7 | 66.7/66.8 | 真机待验 [desktop](cloud-marshmallow-medium-desktop.json) [图](cloud-marshmallow-medium-desktop.png) [mobile](cloud-marshmallow-medium-mobile.json) [图](cloud-marshmallow-medium-mobile.png) |
| 云朵/棉花糖/厚 | 已合并 | 采样通过 | 通过 | 161.2/172.3 | 222.3/222.3 | **性能阻塞** [desktop](cloud-marshmallow-thick-desktop.json) [图](cloud-marshmallow-thick-desktop.png) [mobile](cloud-marshmallow-thick-mobile.json) [图](cloud-marshmallow-thick-mobile.png) |
| 云朵/慢回弹/薄 | 已合并 | 采样通过 | 通过 | 1027.6/1027.6 | 422.5/422.5 | **性能阻塞** [desktop](cloud-butter-thin-desktop.json) [图](cloud-butter-thin-desktop.png) [mobile](cloud-butter-thin-mobile.json) [图](cloud-butter-thin-mobile.png) |
| 云朵/慢回弹/中 | 已合并 | 采样通过 | 通过 | 516.7/516.7 | 216.6/255.7 | **性能阻塞** [desktop](cloud-butter-medium-desktop.json) [图](cloud-butter-medium-desktop.png) [mobile](cloud-butter-medium-mobile.json) [图](cloud-butter-medium-mobile.png) |
| 云朵/慢回弹/厚 | 已合并 | 采样通过 | 通过 | 105.5/116.7 | 94.3/94.5 | **性能阻塞** [desktop](cloud-butter-thick-desktop.json) [图](cloud-butter-thick-desktop.png) [mobile](cloud-butter-thick-mobile.json) [图](cloud-butter-thick-mobile.png) |
| 圆柱/黏土/薄 | 已合并 | 采样通过 | 通过 | 44.6/50.0 | 44.5/49.9 | 真机待验 [desktop](cylinder-clay-thin-desktop.json) [图](cylinder-clay-thin-desktop.png) [mobile](cylinder-clay-thin-mobile.json) [图](cylinder-clay-thin-mobile.png) |
| 圆柱/黏土/中 | 已合并 | 采样通过 | 通过 | 49.8/50.0 | 27.9/44.5 | 真机待验 [desktop](cylinder-clay-medium-desktop.json) [图](cylinder-clay-medium-desktop.png) [mobile](cylinder-clay-medium-mobile.json) [图](cylinder-clay-medium-mobile.png) |
| 圆柱/黏土/厚 | 已合并 | 采样通过 | 通过 | 83.2/99.9 | 77.7/100.0 | 真机待验 [desktop](cylinder-clay-thick-desktop.json) [图](cylinder-clay-thick-desktop.png) [mobile](cylinder-clay-thick-mobile.json) [图](cylinder-clay-thick-mobile.png) |
| 圆柱/棉花糖/薄 | 已合并 | 采样通过 | 通过 | 61.1/66.8 | 49.9/50.0 | 真机待验 [desktop](cylinder-marshmallow-thin-desktop.json) [图](cylinder-marshmallow-thin-desktop.png) [mobile](cylinder-marshmallow-thin-mobile.json) [图](cylinder-marshmallow-thin-mobile.png) |
| 圆柱/棉花糖/中 | 已合并 | 采样通过 | 通过 | 44.4/55.6 | 44.5/55.7 | 真机待验 [desktop](cylinder-marshmallow-medium-desktop.json) [图](cylinder-marshmallow-medium-desktop.png) [mobile](cylinder-marshmallow-medium-mobile.json) [图](cylinder-marshmallow-medium-mobile.png) |
| 圆柱/棉花糖/厚 | 已合并 | 采样通过 | 通过 | 111.1/133.5 | 111.0/127.8 | **性能阻塞** [desktop](cylinder-marshmallow-thick-desktop.json) [图](cylinder-marshmallow-thick-desktop.png) [mobile](cylinder-marshmallow-thick-mobile.json) [图](cylinder-marshmallow-thick-mobile.png) |
| 圆柱/慢回弹/薄 | 已合并 | 采样通过 | 通过 | 77.9/99.8 | 83.4/88.8 | 真机待验 [desktop](cylinder-butter-thin-desktop.json) [图](cylinder-butter-thin-desktop.png) [mobile](cylinder-butter-thin-mobile.json) [图](cylinder-butter-thin-mobile.png) |
| 圆柱/慢回弹/中 | 已合并 | 采样通过 | 通过 | 61.4/72.5 | 55.8/72.1 | 真机待验 [desktop](cylinder-butter-medium-desktop.json) [图](cylinder-butter-medium-desktop.png) [mobile](cylinder-butter-medium-mobile.json) [图](cylinder-butter-medium-mobile.png) |
| 圆柱/慢回弹/厚 | 已合并 | 采样通过 | 通过 | 166.7/183.2 | 161.1/177.6 | **性能阻塞** [desktop](cylinder-butter-thick-desktop.json) [图](cylinder-butter-thick-desktop.png) [mobile](cylinder-butter-thick-mobile.json) [图](cylinder-butter-thick-mobile.png) |
| 甜甜圈/黏土/薄 | 已合并 | 采样通过 | 通过 | 72.4/77.4 | 72.3/72.3 | 真机待验 [desktop](donut-clay-thin-desktop.json) [图](donut-clay-thin-desktop.png) [mobile](donut-clay-thin-mobile.json) [图](donut-clay-thin-mobile.png) |
| 甜甜圈/黏土/中 | 已合并 | 采样通过 | 通过 | 55.6/55.6 | 55.6/66.6 | 真机待验 [desktop](donut-clay-medium-desktop.json) [图](donut-clay-medium-desktop.png) [mobile](donut-clay-medium-mobile.json) [图](donut-clay-medium-mobile.png) |
| 甜甜圈/黏土/厚 | 已合并 | 采样通过 | 通过 | 244.3/277.8 | 188.9/205.6 | **性能阻塞** [desktop](donut-clay-thick-desktop.json) [图](donut-clay-thick-desktop.png) [mobile](donut-clay-thick-mobile.json) [图](donut-clay-thick-mobile.png) |
| 甜甜圈/棉花糖/薄 | 已合并 | 采样通过 | 通过 | 88.8/100.0 | 83.4/88.9 | 真机待验 [desktop](donut-marshmallow-thin-desktop.json) [图](donut-marshmallow-thin-desktop.png) [mobile](donut-marshmallow-thin-mobile.json) [图](donut-marshmallow-thin-mobile.png) |
| 甜甜圈/棉花糖/中 | 已合并 | 采样通过 | 通过 | 77.8/77.8 | 66.7/78.0 | 真机待验 [desktop](donut-marshmallow-medium-desktop.json) [图](donut-marshmallow-medium-desktop.png) [mobile](donut-marshmallow-medium-mobile.json) [图](donut-marshmallow-medium-mobile.png) |
| 甜甜圈/棉花糖/厚 | 已合并 | 采样通过 | 通过 | 72.4/83.3 | 66.8/88.9 | 真机待验 [desktop](donut-marshmallow-thick-desktop.json) [图](donut-marshmallow-thick-desktop.png) [mobile](donut-marshmallow-thick-mobile.json) [图](donut-marshmallow-thick-mobile.png) |
| 甜甜圈/慢回弹/薄 | 已合并 | 采样通过 | 通过 | 116.5/127.7 | 105.7/111.1 | **性能阻塞** [desktop](donut-butter-thin-desktop.json) [图](donut-butter-thin-desktop.png) [mobile](donut-butter-thin-mobile.json) [图](donut-butter-thin-mobile.png) |
| 甜甜圈/慢回弹/中 | 已合并 | 采样通过 | 通过 | 83.5/116.7 | 94.3/100.2 | 真机待验 [desktop](donut-butter-medium-desktop.json) [图](donut-butter-medium-desktop.png) [mobile](donut-butter-medium-mobile.json) [图](donut-butter-medium-mobile.png) |
| 甜甜圈/慢回弹/厚 | 已合并 | 采样通过 | 通过 | 211.1/222.1 | 166.5/183.4 | **性能阻塞** [desktop](donut-butter-thick-desktop.json) [图](donut-butter-thick-desktop.png) [mobile](donut-butter-thick-mobile.json) [图](donut-butter-thick-mobile.png) |
| 三角锥/黏土/薄 | 已合并 | 采样通过 | 通过 | 33.4/33.5 | 33.3/33.4 | 真机待验 [desktop](pyramid-clay-thin-desktop.json) [图](pyramid-clay-thin-desktop.png) [mobile](pyramid-clay-thin-mobile.json) [图](pyramid-clay-thin-mobile.png) |
| 三角锥/黏土/中 | 已合并 | 采样通过 | 通过 | 27.9/33.4 | 27.8/33.4 | 真机待验 [desktop](pyramid-clay-medium-desktop.json) [图](pyramid-clay-medium-desktop.png) [mobile](pyramid-clay-medium-mobile.json) [图](pyramid-clay-medium-mobile.png) |
| 三角锥/黏土/厚 | 已合并 | 采样通过 | 通过 | 61.0/77.8 | 55.6/77.8 | 真机待验 [desktop](pyramid-clay-thick-desktop.json) [图](pyramid-clay-thick-desktop.png) [mobile](pyramid-clay-thick-mobile.json) [图](pyramid-clay-thick-mobile.png) |
| 三角锥/棉花糖/薄 | 已合并 | 采样通过 | 通过 | 39.1/50.0 | 38.9/39.1 | 真机待验 [desktop](pyramid-marshmallow-thin-desktop.json) [图](pyramid-marshmallow-thin-desktop.png) [mobile](pyramid-marshmallow-thin-mobile.json) [图](pyramid-marshmallow-thin-mobile.png) |
| 三角锥/棉花糖/中 | 已合并 | 采样通过 | 通过 | 38.9/188.7 | 33.3/38.8 | 真机待验 [desktop](pyramid-marshmallow-medium-desktop.json) [图](pyramid-marshmallow-medium-desktop.png) [mobile](pyramid-marshmallow-medium-mobile.json) [图](pyramid-marshmallow-medium-mobile.png) |
| 三角锥/棉花糖/厚 | 已合并 | 采样通过 | 通过 | 77.8/100.2 | 72.2/77.7 | 真机待验 [desktop](pyramid-marshmallow-thick-desktop.json) [图](pyramid-marshmallow-thick-desktop.png) [mobile](pyramid-marshmallow-thick-mobile.json) [图](pyramid-marshmallow-thick-mobile.png) |
| 三角锥/慢回弹/薄 | 已合并 | 采样通过 | 通过 | 111.0/122.1 | 100.0/122.2 | **性能阻塞** [desktop](pyramid-butter-thin-desktop.json) [图](pyramid-butter-thin-desktop.png) [mobile](pyramid-butter-thin-mobile.json) [图](pyramid-butter-thin-mobile.png) |
| 三角锥/慢回弹/中 | 已合并 | 采样通过 | 通过 | 55.6/66.7 | 55.6/72.2 | 真机待验 [desktop](pyramid-butter-medium-desktop.json) [图](pyramid-butter-medium-desktop.png) [mobile](pyramid-butter-medium-mobile.json) [图](pyramid-butter-medium-mobile.png) |
| 三角锥/慢回弹/厚 | 已合并 | 采样通过 | 通过 | 122.2/133.3 | 111.0/133.4 | **性能阻塞** [desktop](pyramid-butter-thick-desktop.json) [图](pyramid-butter-thick-desktop.png) [mobile](pyramid-butter-thick-mobile.json) [图](pyramid-butter-thick-mobile.png) |
| 五瓣花/黏土/薄 | 已合并 | 采样通过 | 通过 | 50.0/55.4 | 44.6/50.0 | 真机待验 [desktop](flower-clay-thin-desktop.json) [图](flower-clay-thin-desktop.png) [mobile](flower-clay-thin-mobile.json) [图](flower-clay-thin-mobile.png) |
| 五瓣花/黏土/中 | 已合并 | 采样通过 | 通过 | 50.1/55.6 | 50.0/55.7 | 真机待验 [desktop](flower-clay-medium-desktop.json) [图](flower-clay-medium-desktop.png) [mobile](flower-clay-medium-mobile.json) [图](flower-clay-medium-mobile.png) |
| 五瓣花/黏土/厚 | 已合并 | 采样通过 | 通过 | 138.9/161.3 | 144.5/166.6 | **性能阻塞** [desktop](flower-clay-thick-desktop.json) [图](flower-clay-thick-desktop.png) [mobile](flower-clay-thick-mobile.json) [图](flower-clay-thick-mobile.png) |
| 五瓣花/棉花糖/薄 | 已合并 | 采样通过 | 通过 | 66.6/72.2 | 61.1/66.7 | 真机待验 [desktop](flower-marshmallow-thin-desktop.json) [图](flower-marshmallow-thin-desktop.png) [mobile](flower-marshmallow-thin-mobile.json) [图](flower-marshmallow-thin-mobile.png) |
| 五瓣花/棉花糖/中 | 已合并 | 采样通过 | 通过 | 50.0/55.6 | 50.1/61.2 | 真机待验 [desktop](flower-marshmallow-medium-desktop.json) [图](flower-marshmallow-medium-desktop.png) [mobile](flower-marshmallow-medium-mobile.json) [图](flower-marshmallow-medium-mobile.png) |
| 五瓣花/棉花糖/厚 | 已合并 | 采样通过 | 通过 | 127.6/138.9 | 127.6/138.8 | **性能阻塞** [desktop](flower-marshmallow-thick-desktop.json) [图](flower-marshmallow-thick-desktop.png) [mobile](flower-marshmallow-thick-mobile.json) [图](flower-marshmallow-thick-mobile.png) |
| 五瓣花/慢回弹/薄 | 已合并 | 采样通过 | 通过 | 94.6/122.1 | 99.8/105.6 | 真机待验 [desktop](flower-butter-thin-desktop.json) [图](flower-butter-thin-desktop.png) [mobile](flower-butter-thin-mobile.json) [图](flower-butter-thin-mobile.png) |
| 五瓣花/慢回弹/中 | 已合并 | 采样通过 | 通过 | 83.4/88.9 | 77.8/88.7 | 真机待验 [desktop](flower-butter-medium-desktop.json) [图](flower-butter-medium-desktop.png) [mobile](flower-butter-medium-mobile.json) [图](flower-butter-medium-mobile.png) |
| 五瓣花/慢回弹/厚 | 已合并 | 采样通过 | 通过 | 161.1/172.3 | 161.1/172.2 | **性能阻塞** [desktop](flower-butter-thick-desktop.json) [图](flower-butter-thick-desktop.png) [mobile](flower-butter-thick-mobile.json) [图](flower-butter-thick-mobile.png) |
| 五角星/黏土/薄 | 已合并 | 采样通过 | 通过 | 44.4/50.1 | 44.4/44.6 | 真机待验 [desktop](star-clay-thin-desktop.json) [图](star-clay-thin-desktop.png) [mobile](star-clay-thin-mobile.json) [图](star-clay-thin-mobile.png) |
| 五角星/黏土/中 | 已合并 | 采样通过 | 通过 | 50.0/50.1 | 44.7/55.6 | 真机待验 [desktop](star-clay-medium-desktop.json) [图](star-clay-medium-desktop.png) [mobile](star-clay-medium-mobile.json) [图](star-clay-medium-mobile.png) |
| 五角星/黏土/厚 | 已合并 | 采样通过 | 通过 | 105.6/116.6 | 100.0/111.2 | **性能阻塞** [desktop](star-clay-thick-desktop.json) [图](star-clay-thick-desktop.png) [mobile](star-clay-thick-mobile.json) [图](star-clay-thick-mobile.png) |
| 五角星/棉花糖/薄 | 已合并 | 采样通过 | 通过 | 66.6/72.1 | 61.1/66.7 | 真机待验 [desktop](star-marshmallow-thin-desktop.json) [图](star-marshmallow-thin-desktop.png) [mobile](star-marshmallow-thin-mobile.json) [图](star-marshmallow-thin-mobile.png) |
| 五角星/棉花糖/中 | 已合并 | 采样通过 | 通过 | 55.5/66.7 | 55.4/55.6 | 真机待验 [desktop](star-marshmallow-medium-desktop.json) [图](star-marshmallow-medium-desktop.png) [mobile](star-marshmallow-medium-mobile.json) [图](star-marshmallow-medium-mobile.png) |
| 五角星/棉花糖/厚 | 已合并 | 采样通过 | 通过 | 100.1/111.2 | 94.5/116.7 | **性能阻塞** [desktop](star-marshmallow-thick-desktop.json) [图](star-marshmallow-thick-desktop.png) [mobile](star-marshmallow-thick-mobile.json) [图](star-marshmallow-thick-mobile.png) |
| 五角星/慢回弹/薄 | 已合并 | 待验/失败 | 待验/失败 | 未测 | 94.4/105.5 | 真机待验 [desktop](star-butter-thin-desktop.json) [mobile](star-butter-thin-mobile.json) [图](star-butter-thin-mobile.png) |
| 五角星/慢回弹/中 | 已合并 | 采样通过 | 通过 | 88.8/100.1 | 83.3/122.2 | 真机待验 [desktop](star-butter-medium-desktop.json) [图](star-butter-medium-desktop.png) [mobile](star-butter-medium-mobile.json) [图](star-butter-medium-mobile.png) |
| 五角星/慢回弹/厚 | 已合并 | 采样通过 | 通过 | 166.7/166.7 | 155.6/161.1 | **性能阻塞** [desktop](star-butter-thick-desktop.json) [图](star-butter-thick-desktop.png) [mobile](star-butter-thick-mobile.json) [图](star-butter-thick-mobile.png) |

猫爪 × 三内芯 × 三蜡厚度：全部暂停，不初始化套壳（#53）。指甲油单独运行既有预设回归，不以蜡皮通过推断其视觉验收。

完整功能验证 62/63；真实手机 0 台。
