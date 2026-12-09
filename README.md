# Machines

本机资源的声明式路由约定：一个目录名、一个文件名、一个字段。

当代 agent 上下文工程已有三条通道：`SKILL.md` 描述"怎么做一件事"，`AGENTS.md` 承载"项目该常驻知道什么"，MCP 定义"怎么以标准协议调用远程能力"。三者覆盖能力、知识与远程接口，却遗漏了一类对象——**仅在这台运行机上成立、需要按需发现、又不值得为其启动远程服务的资源**。代码结构地图、本地索引、本机数据库、本机 GPU 上的临时服务都属于这一类。

Machines 用一个目录名、一个文件名、一个字段补上这个缺口：

```
<project>/machines/<name>/RESOURCE.md
```

`description` 是唯一的机器可读字段；插件在会话开始时把它注入上下文，模型判断需要某资源时才读取声明正文。条款见 [规范](spec/machines.spec.md)。

## 仓库布局

```
.
├── spec/                       # 规范与白皮书
├── packages/
│   ├── core/                   # 扫描与解析，唯一实现规范处
│   └── plugin-dsh/             # DeepSeek Harness 适配器
├── examples/                   # 示例资源，兼作测试夹具
├── machines/                   # 本机资源（本仓库不纳入版本控制，见 .gitignore）
├── docs/                       # 验证记录
└── package.json                # workspace 根
```

`packages/core` 是纯读扫描：输入文件系统状态，输出确定性的摘要集合，不做可用性探测、缓存、过滤或写回。`packages/plugin-dsh` 只做"调 `core`、接到 DSH 注入通道"这一件事。`examples/` 同时充当文档示例、`core` 的测试夹具和新适配器的端到端验证输入。

## 开发与安装

```bash
pnpm install          # 只建 workspace link，无第三方依赖
pnpm test             # 在 workspace 内递归运行 node --test
```

安装到当前 DSH profile：

```text
plugin_manager(action="install_bundle", target="<repo>/packages/plugin-dsh")
```

适配器通过 workspace link 消费 `@machines/core`，安装后不要移动仓库目录。

## 文档

- [规范](spec/machines.spec.md) — 目录、文件格式、插件行为、非目标
- [白皮书](spec/whitepaper.md) — 缺口、约定、为什么薄
- [变更记录](spec/CHANGELOG.md)
- [纪元一验证记录](docs/era1-validation.md) — 证据、结论与规范缺口

## 状态

纪元一的交付已落地并通过验证：规范、`@machines/core` 扫描器、`@machines/plugin-dsh` 适配器、一个真实本机资源（`machines/toolchain/`）。子代理端到端验证通过；主会话（GUI 新开对话）尚未验证。规范与白皮书当前为 Draft，正在按验证结论做消融。
