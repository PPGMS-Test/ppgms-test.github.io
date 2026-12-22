部署到线上: https://ppgms-test-github-io.pages.dev/

## Live PayPal 配置

Live Client Token 和 Live ACDC 3DS 测试共用同一个 Cloudflare Pages 后端及同一套 Live 应用凭证。
在 Cloudflare Pages 的项目设置中，选择 Production 环境，添加以下加密 Secrets，然后重新部署后端：

| Secret | 用途 |
| --- | --- |
| `PAYPAL_LIVE_CLIENT_ID` | 已开通 Advanced Card Payments 的 Live 应用 Client ID |
| `PAYPAL_LIVE_CLIENT_SECRET` | 同一个 Live 应用的 Client Secret |
| `LIVE_ACDC_TEST_PASSCODE` | 独立生成的高强度随机测试口令 |

本地开发使用不纳入 Git 的 `.env.local`，配置项见 `.env.example`。
现有 `GET /api/auth/live-client-token-avmkf` 仍用于获取浏览器可用的 Client Token。

## Live ACDC 3DS 测试

前端从 ACDC Basic → ACDC-3ds-live 进入，输入测试口令后加载 PayPal CardFields。
`POST /api/checkout/live-acdc` 提供 `config`、`create`、`capture` 三种操作，均需要测试口令。
测试口令仅用于限制真实交易测试接口的访问，与 PayPal Client Secret 独立。
后端只创建固定金额 HKD 0.01 的订单，并设置 `SCA_ALWAYS`，使用 Live PayPal REST API 处理授权和捕获。
浏览器仅接收公开的 Client ID、订单编号和支付结果。Client Secret 和 REST Access Token 保留在后端。
Live 测试会产生真实扣款。3DS 认证是否显示交互式挑战取决于发卡行和地区支持情况。
