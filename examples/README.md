# Examples

一组声明样例，同时充当 `@machines/core` 的端到端夹具与新适配器的验证输入。所有适配器扫描同一组 `examples/` 应产出逐字节相同的摘要块，这是跨工具可移植性的验收标准。

`examples/` 本身不是资源目录：扫描入口是 `examples/` 作为项目根时的 `examples/machines/`。
