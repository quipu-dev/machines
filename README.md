# Machines

本机资源的声明式路由约定。

当代 agent 上下文工程已有三条通道：`SKILL.md` 描述"怎么做一件事"，`AGENTS.md` 承载"项目该常驻知道什么"，MCP 定义"怎么以标准协议调用远程能力"。三者覆盖能力、知识与远程接口，却遗漏了一类对象——**仅在这台运行机上成立、需要按需发现、又不值得为其启动远程服务的资源**。代码结构地图、本地索引、本机数据库、本机 GPU 上的临时服务都属于这一类。

Machines 用一个目录名、一个文件名、一个字段补上这个缺口。

## 约定

```
<project>/machines/<name>/RESOURCE.md
```

- `machines/` 位于项目根，只有项目级，没有全局层。
- 每个本机资源占一个子目录，资源名由目录名推导。
- 每个子目录放一个 `RESOURCE.md`，YAML frontmatter 加自由正文。
- frontmatter 中只有 `description` 一个机器可读字段；插件扫描它并注入上下文。
- 正文自由格式，说明资源是什么、在哪、怎么用、有什么仅在本机成立的约束。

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

插件只做三件事：扫描 `machines/*/RESOURCE.md`、提取 `description`、注入上下文。可用性探测、缓存、过滤、健康检查都不在插件内——是否使用某资源由模型读正文后自行判断。

## 仓库布局

本仓库是规范的 monorepo 开发形态，与白皮书的分层一一对应：规范在内核，扫描在中间，适配器在外围。

```
.
├── spec/                       # 第 0 层：规范与白皮书
│   ├── machines.spec.md
│   ├── whitepaper.md
│   └── CHANGELOG.md
├── packages/
│   ├── core/                   # 第 1 层：扫描与解析，唯一实现规范处
│   └── plugin-<tool>/          # 第 2 层：各 agent 工具的薄适配器
├── examples/                   # 示例资源，兼作测试夹具
├── .github/workflows/          # 发布与镜像流水线
└── package.json                # workspace 根
```

### spec/

纯文档，无代码。`spec/machines.spec.md` 是对外可见的唯一事实源，`spec/whitepaper.md` 记录架构与战略取向。规范版本号与各 package 独立：规范 1.0 可以与 `plugin-cursor` 0.3.1 共存。规范变更走独立评审，因为下游所有适配器都受其约束。

### packages/core/

第 1 层的唯一实现：纯函数、无副作用、无网络、无状态。输入是文件系统状态，输出是确定性的摘要集合。它不关心调用方是谁，所有适配器依赖它而不重复实现规范。

`core` 不提供可用性探测、缓存、过滤——这些决策属于模型侧。

### packages/plugin-<tool>/

每个适配器自包含，只做"调 `core`、接到本工具的注入通道"这一件事，通常是几十行胶水。命名统一为 `plugin-<tool>`，scope 交给 npm 包名（如 `@machines/plugin-cursor`）。各适配器独立发包、独立版本号，monorepo 只管开发不绑架分发。

### examples/

若干资源声明，同时充当文档示例、`core` 的测试夹具、新适配器的端到端验证输入。所有适配器跑同一组 `examples/` 且输出摘要一致，这是跨工具可移植性的验收标准。

### 发布与拆分

monorepo 是开发形态，分发可以是独立仓库形态：`core` 与各 plugin 独立发布，版本互不绑定。部分工具要求"仓库根即插件"，对应目录由 `.github/workflows/` 中的镜像流水线同步到独立仓库再发布；镜像方向永远单调，不反向合并。

保持 monorepo，直到某个适配器长出本工具特有的实质逻辑（专属 schema、UI 配置、复杂状态管理）。届时把它拆成独立仓库，`core` 仍从 npm 消费。拆分判据是"该目录是否还需要与 `core` 同步演进"，不是"目录是否变大"。

## 文档

- [规范](spec/machines.spec.md) — 目录、文件格式、插件行为、非目标
- [白皮书](spec/whitepaper.md) — 第一性原理、拓扑、分层与演进
- [变更记录](spec/CHANGELOG.md)

## 状态

处于白皮书定义的纪元一：单项目、单工具、单资源，验证摘要注入是否足以让模型正确发现并按需展开本机资源。
