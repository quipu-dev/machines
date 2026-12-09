---
version: 1.0
status: Draft
---

# machines.spec.md

项目级本机资源的约定：一个目录名、一个文件名、一个字段。

## 目录

```
<project>/machines/<name>/RESOURCE.md
```

- `machines/` 位于项目根，只存在于项目级，没有全局层。`<project>` 由调用方确定。
- 每个本机资源占一个子目录，`<name>` 即资源名，由目录名推导。
- 声明文件名固定为 `RESOURCE.md`。
- 子目录内放什么由资源自己决定。

`machines/` 装的是仅在这台运行机上成立、需要按需发现的资源：本机工具与服务、本机数据产物。常驻上下文的事实属于 `AGENTS.md`，项目知识与团队共享资产属于版本库本身。

## RESOURCE.md 格式

YAML frontmatter 加 Markdown 正文。

- `description` 是唯一机器可读字段。
- `description` 缺失或为空时，该声明不产生摘要。
- 正文自由，无结构要求。

示例：

```markdown
---
description: 本机缓存的项目依赖关系图，支持按模块查询
---

# depgraph

数据：`machines/depgraph/graph.db`（SQLite）
由 `depgraph build` 生成，依赖变更后需重建。
查询：`depgraph query <module>` 返回上下游依赖。
数据仅存于本机，不随仓库分发。
```

## 插件行为

1. 扫描 `<project>/machines/*/RESOURCE.md`。
2. 提取每个文件的 `description`，按资源名的 Unicode 码点升序排列，组成摘要块：

   ```
   ## Local resources
   Read machines/<name>/RESOURCE.md when a task depends on a resource; the list is only an index.
   - depgraph: 本机缓存的项目依赖关系图，支持按模块查询
   ```

   摘要块固定为标题行、提示行和每个资源一行；提示行逐字使用上面这句，适配器不得增删其他行。
3. 会话开始时把摘要块注入模型上下文一次。注入通道（系统提示或可见消息）由适配器决定。
4. 模型判断需要某资源时，读取 `machines/<name>/RESOURCE.md` 全文。
5. 到此为止。

不探测可用性、不缓存、不按可用性过滤、不写回。畸形或不可读的声明静默跳过。

## 非目标

不做忽略配置、健康度检查、全局注册、资源数据管理：这些由用户或模型自行处理。
