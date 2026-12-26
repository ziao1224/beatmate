# 拍档 · 节拍器与吉他调音（BeatMate）

轻量安卓应用：Duolingo 风格 UI 的节拍器 + 木吉他/电吉他调音器 + 13 种风格伴奏（鼓点 + 和弦扫弦）。
离线可用、不联网、无第三方依赖；APK 约 130 KB。

## 功能

### 节拍（Metronome）
- BPM 40–240：− / ＋（长按连续调速）、滑杆、轻点测速（tap tempo）
- 拍号：4/4、3/4、2/4、6/8、5/4、7/8（每小节拍数）
- 细分：四分、八分、三连音、十六分（带子拍指示点）
- 音色 11 种：电子 / 木鱼 / 鼓点 / 铃铛 / 机械 / 牛铃 / 拍手 / 沙锤 / 鼓棒 / 木琴 / 三角铁（Web Audio 实时合成，选中即试听）
- 首拍重音、振动反馈、提速练习（每 4 小节 +5 BPM，上限 240）
- 拍点方块动画 + 子拍圆点，运行中 BPM 变绿

### 调音（Tuner）
- 乐器切换：🪵 木吉他 / ⚡ 电吉他
- 调弦预设
  - 木吉他：标准 EADGBE、Drop D、DADGAD、Open G、降半音
  - 电吉他：标准、Drop D、降半音、Drop C、全降 D、Open G
- YIN 基频检测（分析窗 1024，55–1400 Hz，误差 < 2 音分）
- 半圆指针表（±50 音分），音名 + 八度、频率 / 目标频率、偏低/偏高提示（拧紧/放松）
- 自动识别弦号并高亮；命中 ±4 音分内显示「准了」并轻震
- 参考音：点弦名播放 2.5 s 参考音（正弦 + 二次谐波）
- A4 基准 432 / 440 / 442 Hz

### 律动（Grooves）
- 13 种风格：流行、摇滚、民谣、朋克、蓝调、爵士、华尔兹、拉丁、放克、金属、雷鬼、乡村、电子
- 每种风格：16 步（4/4）或 12 步（3/4）鼓点网格 + 和弦扫弦（Karplus-Strong 拨弦合成）
- 蓝调 / 爵士带 swing；可开关 🥁 鼓点 / 🎸 扫弦 / 🕒 节拍器滴答
- 步进网格实时播放头；独立 BPM 50–200

### 设置
音量、首拍重音、振动反馈、提速练习、调音基准音、恢复默认。所有设置存 localStorage（`bm_v1`）。

## 目录结构

```
D:\beatmate
├─ app/                                  安卓工程（零第三方依赖）
│  ├─ build.gradle                       AGP 8.5.2, compileSdk 34, minSdk 24, versionCode/Name
│  └─ src/main/
│     ├─ AndroidManifest.xml             RECORD_AUDIO + VIBRATE，竖屏
│     ├─ java/com/ziaoyang/beatmate/MainActivity.java   WebView 壳 + Bridge
│     ├─ assets/index.html               构建产物（web/ 拼接而成，单文件页面）
│     ├─ assets/fonts/Nunito-var.woff2   OFL 可变字体（拉丁/数字）
│     └─ res/                            图标（自适应矢量 + 旧版 PNG）、主题
├─ web/                                  页面源码
│  ├─ template.html  style.css  app.js
├─ tools/
│  ├─ build_web.py                       web/* → app/src/main/assets/index.html
│  └─ shots/                             测试截图
├─ probe/                                CDP 无头 Chrome 测试（node）
│  ├─ harness.js  t1.js … t5.js
├─ beatmate-release.jks                  签名密钥（keystore.properties）
└─ README.md
```

## 权限

`RECORD_AUDIO`（调音器）· `MODIFY_AUDIO_SETTINGS`（**必须**：Chromium WebView 音频采集缺少它会报 `NotReadableError: Could not start audio source`，即使已授予 RECORD_AUDIO）· `VIBRATE`。

## 原生桥（JS ↔ Android）

`AndroidBridge`（MainActivity.Bridge）：
- `keepScreenOn(bool)` — 播放/调音时保持亮屏
- `vibrate(ms)` — 节拍落点 / 调准轻震
- `toast(msg)` — 原生提示
- `hasMic()` — 是否有麦克风
- `requestMic()` — 申请 RECORD_AUDIO，结果回调 `window.onMicPermission(ok)`

WebChromeClient.onPermissionRequest 处理 `getUserMedia` 的 AUDIO_CAPTURE 授权；
页面还有 `navigator.webkitGetUserMedia` 兼容回退。`onBackPressed` 先走 `window.__androidBack()`
（关设置面板 → 停调音 → 停节拍 → 停律动 → 退出）；`onPause` 调 `window.__onAppPause()` 停止全部播放。

## 构建

```bash
cd D:\beatmate
python tools/build_web.py
JAVA_HOME="C:/Program Files/Java/jdk-17.0.19" /d/android-dev/gradle-8.7/bin/gradle.bat assembleRelease --no-daemon
/d/android-dev/sdk/build-tools/34.0.0/apksigner.bat verify --verbose app/build/outputs/apk/release/app-release.apk
```

## 测试（无设备，CDP 手机仿真）

```bash
cd probe && node t1.js   # 启动 + __selfTest()（风格网格长度、调弦表、YIN 精度）+ 三页截图
node t2.js               # BPM/拍号/细分/音色、节拍器运行、tap tempo、设置持久化、律动、调音显示、返回键
node t3.js               # 调准状态、假麦克风实时调音、提速练习、复位
node t4.js               # 7/8 布局、设置面板、电吉他 Drop C、播放头、360px 窄屏溢出检查
node t5.js               # 原生桥契约（mock AndroidBridge：keepScreenOn/vibrate/requestMic 允许与拒绝）
node t6.js               # 11 种音色全部可合成、牛铃持久化、getUserMedia 失败重试与错误文案映射
```

`window.__selfTest()` 会校验：每种风格每条轨长度 = 拍数×4、和弦频率合法、调弦频率递增、
YIN 在 65–440 Hz 合成信号上误差 ≤ 3 音分、+25 音分偏移读数正确。

## 真机/模拟器验证（Android 14 模拟器 Pixel 5 · WebView 113）

- 安装启动、三页渲染、Nunito 字体加载；`window.__selfTest()` 通过（YIN 误差 ≤ 0.6 音分）
- 节拍器：AudioContext running，120 BPM 4/4 下 2 步/秒；拍点方块/子拍点高亮；`KEEP_SCREEN_ON` 窗口标志随播放出现、停止后清除
- 振动：`dumpsys vibrator_manager` 记录到 opPkg=com.ziaoyang.beatmate，普通拍 12 ms / 首拍 26 ms
- 调音器：系统录音权限弹窗 → 允许 → WebView onPermissionRequest 放行 → getUserMedia 被调用
  （模拟器宿主无麦克风，音频输入设备不可用，界面正确显示「无法打开麦克风：Could not start audio source」；
  麦克风→Analyser→YIN→界面整条链路在桌面 Chrome + `--use-fake-device-for-media-stream` 下验证）
- 律动：摇滚/民谣 16 步网格播放头推进；切换风格不中断；沃尔兹 12 步
- 真实触摸：tap tempo 4 次 → 127 BPM；长按 ＋ 900 ms → 连续 +9；单击 − 正常
- 返回键：先关设置面板，再按退出到桌面；应用重启后状态保持（gStyle=rock / gBpm=120）
- 桌面图标：启动器圆形图标正常（自适应矢量图标）；Android 12+ 启动画面显示图标

## 设计参考

- UI：Duolingo 2.6 设计语言（高对比白底、2px 边框 + 底部厚阴影按钮、#58CC02 绿 / #1CB0F6 蓝、Nunito 圆体）
- 节拍器/调音器产品形态参考：Metronome Beats、Soundcorset、GuitarTuna、Pro Metronome
- 音频：Web Audio API lookahead 调度（"A Tale of Two Clocks"）、YIN 基频估计（de Cheveigné & Kawahara 2002）、
  Karplus-Strong 拨弦合成（1983）

## 版本

- 1.0.1 (versionCode 2) — 修复真机调音器「Could not start audio source」：清单加入 MODIFY_AUDIO_SETTINGS；getUserMedia 约束失败时自动退回 `{audio:true}` 重试并给出可读错误提示；节拍音色扩到 11 种
- 1.0.0 (versionCode 1) — 首个版本
