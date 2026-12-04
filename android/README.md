# Sentri for Android

Sentri-UI 的 Kotlin + Jetpack Compose 工程。用 Android Studio 打开本目录，选择 `devDebug`。命令行需 Android SDK 36、JDK 21（可用 Android Studio 的 JBR）和 Node.js 22。应用字节码以 Java 17 为目标。发布变体最低支持 API 24，包含查情原型的普通本地 Debug 变体最低支持 API 26。

本地 Debug 包安装后有两个入口。「Sentri (dev)」运行真实 Dev App，登录和选厂后进入首页，可沿原路径打开巡检、分娩以及旧 App 已接入的其他任务。「查情原型」直接运行产品维护的 Compose 原型，使用样例场景、内存数据和模拟扫码，供产品调试。真实任务继续使用迁入的业务实现。

## 本地构建和模拟器登录

首次运行可通过 Android Studio 生成 `local.properties`，或让 `ANDROID_HOME` 指向本机 SDK。命令都在 `android/` 内运行。

```bash
./scripts/gradle.sh :app:assembleDevDebug
python3 scripts/ensure-dev-login.py --apk app/build/outputs/apk/dev/debug/app-dev-debug.apk
```

登录脚本冷启动或复用 `Sentri_Dev_API_36`，用 `adb install -r` 覆盖安装，再打开正式入口。现有 `zz-dev` 会话可直接复用。厂区选择页会选 `zz-dev`，直到首页显示该厂区和「首页／工具箱」导航才算通过。准备好的模拟器可以省略 `--apk`。

Dev Debug 包沿用旧 App 的 `com.sentri.jingan.dev.local`。若模拟器已安装用专用本地签名构建的旧包，构建时可引用旧项目忽略提交的签名配置，已有会话和离线数据随覆盖安装保留。

```bash
SENTRI_LOCAL_SIGNING_PROPERTIES=/path/to/Sentri-Android-App/sentri.local.signing.properties \
  ./scripts/gradle.sh :app:assembleDevDebug
```

签名属性中的相对路径以属性文件所在目录为基准。未指定该变量时，项目读取本地 `sentri.local.signing.properties`，缺省用 Android Debug 签名。也可按 [示例](sentri.local.signing.properties.example) 配置本地开发签名。

首次进入 Logto 登录页时，脚本才读取权限限于当前用户的本机凭证文件。默认路径为 `verification/private/dev-login.json`，可用 `--credentials-file` 引用旧项目同名文件。脚本先输入完整手机号、确认 `+86`，再在密码页核对号码后提交密码。需要手动接续时，在模拟器完成当前步骤后重跑脚本。ADB 若报签名不一致，请用原签名重新构建再覆盖安装。

## 代码来源和入口

旧基础代码取自 `Sentri-Android-App@43ead7d26f087636a6abc03a6a71be3c3ec5c3a8`。安装验证使用旧 Dev 包当前的 `1.3.7` / versionCode 137。Gradle 工程包含运行所需的源码、资源、GraphQL schema 和本地读头 SDK。

| 路径 | 职责 |
| --- | --- |
| [app](app) 的 `auth/`、`ui/`、`network/` | Logto WebView、PKCE、Keystore 会话、厂区切换、Apollo/Hasura 身份与错误处理 |
| [app](app) 的 `AppContainer.kt`、`pigs/`、`offline/` | 依赖组装、按环境／账号／厂区隔离的 SQLite 快照、离线准备、持久命令队列 |
| [app](app) 的 `home/`、`inspection/`、`farrowing/` | 现有首页、巡检、分娩，以及运行层消费的任务、健康等适配 |
| [app](app) 的 `devices/`、`update/` | 扫码、USB RFID 和原 APK 更新客户端 |
| [features/heatcheck](features/heatcheck/README.md) | 查情原型。后续联调从 `HeatCheckApi` 和 `HeatCheckStore` 接入 |
| [features/heatcheck-examples](features/heatcheck-examples) | 查情预览及测试样例 |

GraphQL 从 [签入的 schema 和 operations](app/src/main/graphql) 本地生成，不需要线上 introspection。环境配置可通过忽略提交的 [sentri.local.properties](sentri.local.properties.example) 覆盖。查询沿用刷新后单次重试策略，mutation 继续走各业务原有的发送、读回判定和恢复策略。具体离线能力以业务现有实现和设备验证为准。

Dev、Demo、Prod 沿用各自的认证和 GraphQL 配置。普通 Debug 禁用 APK 自更新。发布变体的原包名和签名校验保留在 [Gradle 配置](app/build.gradle.kts)，发布构建需要原签名材料及企业证书。设备 SDK 和字体见 [来源说明](THIRD_PARTY.md)及 [设计字体许可](core/design/FONTS-LICENSE.txt)。

## 验证

```bash
./scripts/verify.sh
./scripts/gradle.sh :app:assembleDevDebugAndroidTest
```

`verify.sh` 检查中英文资源、GraphQL 契约、Dev 构建、Lint 和 JVM 测试。若机器的 Gradle 全局代理不可用，可临时设置 `SENTRI_GRADLE_DIRECT=1`。依赖已经缓存时，可运行 `./scripts/verify.sh --offline` 跳过 Gradle 和 Lint 的远端依赖版本查询。保留已登录的设备会话时，用 `adb install -r` 安装应用及测试包，再用 `adb shell am instrument` 定向执行设备测试。真实后端测试按测试类的参数显式开启。
