# 赛博琥珀

个人娱乐档案馆，记录游戏、电影和剧集，也给每部作品留下评分与碎碎念。原生 HTML / CSS / JavaScript，无构建步骤、无后端。

- 在线访问：<https://doerrin.github.io/>
- 源码仓库：<https://github.com/Doerrin/Doerrin.github.io>

## 本地预览

页面通过 `fetch` 读取 `data/` 下的 JSON，不能直接双击 `index.html`。在仓库根目录运行：

```powershell
python -m http.server 8000
```

打开 <http://localhost:8000/>。网站本身不需要安装依赖。

## 文档

- [更新日志](CHANGELOG.md) · [路线图](ROADMAP.md) · [维护约定](CONTRIBUTING.md)

## 素材与许可

封面与头像来自本地收录、SteamDB 或 Steam 官方资源，版权归原权利人，仅作个人展示；如有不当请告知更换或移除。代码采用 [MIT License](LICENSE)，第三方图片不包含在授权范围内。

## AI 辅助说明

| 方面 | 程度 | 说明 |
|------|------|------|
| 文档 | 部分 | README、更新日志等由 AI 协助整理 |
| 管理 | 部分 | 仓库整理与维护约定由 AI 起草 |
| 代码 | 全部 | 由 Copilot 和 DeepSeek 生成 |
| 美术 | 第三方素材（非开源） | 头像与封面版权归原权利人 |
