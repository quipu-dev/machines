# Machines for DeepSeek Harness

`machines` 的 DSH 适配器。会话创建时扫描工作目录下的 `machines/*/RESOURCE.md`，把摘要块注入为一条可见的 user-role 上下文消息：

```
## Local resources
Read machines/<name>/RESOURCE.md when a task depends on a resource; the list is only an index.
- toolchain: 本机 DSH 工具链快照：node/pnpm/dsh 版本与 profile 列表，用来对齐插件的 engines 范围
```

提示行由 `@machines/core` 统一产出，适配器不自己写提示词，因此跨工具的块逐字节一致。模型需要某个资源时，读取 `machines/<name>/RESOURCE.md` 全文。适配器本身不探测可用性、不缓存、不过滤、不写回。

## 行为边界

- 每个新会话注入一次；`resume` 复用历史里的旧注入，不重复插入。
- 子代理单独注入：它们不继承父会话的上下文消息。
- 工作目录没有 `machines/`，或所有声明都读不出 `description` 时，什么都不注入。
- 扫描失败只记 warning，不影响会话创建。

## 安装

```text
plugin_manager(action="install_bundle", target="<repo>/packages/plugin-dsh")
```

本包依赖同仓库的 `@machines/core`，通过 workspace link 解析；安装后不要移动仓库目录。
