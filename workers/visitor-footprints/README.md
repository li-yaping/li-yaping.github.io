# Global Visitor Footprints (Cloudflare Workers + KV)

为主页底部 `Footprints of visitors from around the world` 提供真实全球访客足迹记录与相对热度聚合：
- **零第三方 IP 库**：直接使用 Cloudflare 边缘节点内置 `request.cf` 国家/城市与经纬度。
- **隐私友好 & 24h 去重**：仅用当日加盐 `SHA-256` 短哈希做 24 小时去重（TTL 自动过期），不存储原始 IP 与 Cookie。
- **不暴露任何具体数字**：接口仅返回归一化后的 `1..4` 四档相对热度（`Occasional` / `Moderate` / `Active` / `Frequent`），前端自动将其叠加在 `_data/moments.yml` 配置的常驻与旅行柔和底色之上。

## 方式一：Cloudflare 网页端 1 分钟零安装部署（推荐，无需本地安装 Node.js）

1. 登录 Cloudflare Dashboard，左侧进入 **Storage & Databases -> KV**，点击 **Create a namespace**，名称填 `FOOTPRINTS_KV` 并创建。
2. 左侧进入 **Compute (Workers) -> Workers & Pages**，点击 **Create -> Create Worker**，名称填 `yaping-visitor-footprints`，点击 **Deploy**。
3. 点击右上角 **Edit code**，将本目录 `src/index.js` 的全部代码复制粘贴进去，点击右上角 **Deploy** 保存。
4. 返回该 Worker 详情页，进入 **Settings -> Bindings -> Add -> KV Namespace**：
   - **Variable name** 填：`FOOTPRINTS_KV`
   - **KV namespace** 选择刚才创建的 `FOOTPRINTS_KV`，点击 **Deploy / Save**。
5. 复制该 Worker 的访问地址（形如 `https://yaping-visitor-footprints.<你的子域名>.workers.dev`），填入仓库 `_data/moments.yml` 底部的 `visitors.endpoint`：
   ```yaml
   visitors:
     endpoint: "https://yaping-visitor-footprints.<你的子域名>.workers.dev"
   ```
6. 提交并推送到 GitHub Pages 即可生效。

## 方式二：命令行一键部署（若本地装有 Node.js / npx）

```bash
./workers/visitor-footprints/deploy.sh
```
脚本会自动完成登录检查、创建 `FOOTPRINTS_KV`、部署 Worker，并自动把生成的 `workers.dev` 地址写回 `_data/moments.yml`。
