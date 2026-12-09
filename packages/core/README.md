# @machines/core

规范 1.0 的第 1 层实现：扫描 `machines/<name>/RESOURCE.md`，提取唯一的机器可读字段，产出确定性的摘要集合。纯读、无网络、无状态、不写回。

## API

```js
import { scanMachines, renderLocalResources } from '@machines/core'

const resources = await scanMachines(projectRoot)
// [{ name: 'depgraph', description: '…', path: 'machines/depgraph/RESOURCE.md' }]

renderLocalResources(resources)
// '## Local resources\nRead machines/<name>/RESOURCE.md …\n- depgraph: …'；没有资源时返回 ''
```

`scanMachines` 按资源名做码位升序排序，结果与宿主 locale 无关。

## 行为边界

| 输入状态 | 结果 |
|---|---|
| `machines/` 不存在 | 空集合 |
| 子项不是目录 | 跳过 |
| 目录里没有 `RESOURCE.md` | 跳过 |
| 没有 frontmatter、没有 `description`、`description` 为空 | 跳过 |
| 声明存在但数据文件缺失 | 照常返回（不探测可用性） |

`description` 支持 plain、单引号、双引号、`|`、`>` 五种 YAML 标量写法，统一折叠为一行。嵌套映射、序列、多文档不在规范内，也不解析。

## 不做什么

可用性探测、缓存、过滤、健康检查、写回——这些属于模型侧或资源自身，规范明确不内建。
