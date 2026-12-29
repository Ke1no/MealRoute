# MealRoute 中文启动指南

[在线体验](https://ke1no.github.io/MealRoute/) · [手机端截图](SHOWCASE.md) · [项目首页](../README.md) · [课程进度](COURSE_MAP.md)

## 直接试用

网页版有 12 家虚构餐厅，每家 9 道菜。无需注册，收藏和购物车保存在当前浏览器中。清除站点数据会清空这些记录。

1. 在顶部搜索框输入 `Mapo tofu`，点开 **Red Lantern Sichuan**。点击爱心可收藏餐厅。
2. 选择 **Show all 9 items** 查看整张菜单，给 **Mapo tofu** 和 **Dan dan noodles** 各点一次加号。
3. 打开 **Cart**，核对两道菜合计 **$28.25**。点击 **Checkout → Place order** 后，购物车清空，确认页显示下单时间。

两个版本都只模拟下单，不收款、不配送，也不提供永久订单记录。

## 在本机运行完整版

需要测试注册、登录、账号切换和数据库购物车时，启动 Docker Desktop，使用 Linux 容器和 Docker Compose v2。在项目根目录打开 PowerShell，运行以下命令。

```powershell
.\scripts\start.ps1
```

首次启动会生成带随机数据库密码的 `.env`，已有配置会保留。脚本会构建前后端，等待健康检查通过，再打开[本机首页](http://127.0.0.1:8080/)。如果 PowerShell 限制脚本执行，请按 [README 的手动启动步骤](../README.md#run-locally)操作。

选择 **Sign in → Create an account**，用测试邮箱和专用密码注册，再登录并加菜。退出后用同一账号登录，购物车仍会保留。收藏按浏览器保存。网页版与本机的账号、购物车互相独立。

## 查看状态和停止服务

- 运行 `docker compose ps` 查看服务状态，运行 `docker compose logs --tail 80 app` 查看应用日志。
- 如果默认端口 8080 或 5432 已被占用，在 `.env` 中修改 `APP_PORT` 或 `DATABASE_PORT`，然后重新启动。请保留原来的数据库密码，不要提交 `.env`。
- 运行 `docker compose down` 停止服务并保留数据库。删除数据卷会清除本机账号和购物车。

可在 [API 说明](API.md) 和 [浏览器请求记录](api-trace.tsv) 中对照后端接口。自动化测试会写入数据，请使用[独立测试环境](SHOWCASE.md#reproduce-locally)。
