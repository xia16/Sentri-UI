#!/usr/bin/env python3
"""Open Sentri Dev on its named emulator and reach the real zz-dev home."""
import argparse
import json
import os
from pathlib import Path
import re
import shlex
import shutil
import stat
import subprocess
import sys
import time
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent.parent
PACKAGE = "com.sentri.jingan.dev.local"
ACTIVITY = f"{PACKAGE}/com.sentri.nativeapp.MainActivity"
AVD = "Sentri_Dev_API_36"
HOME_FARM = frozenset({"zz-dev", "京安中佐测试"})
FARM = "zz-dev"
LOGIN = ("Sign in", "登录", "登入")
CONTINUE = ("Continue", "继续", "下一步")
FARM_TITLE = ("Choose a farm", "选择厂区", "选择猪场")
REGION = ("Search region code", "搜索区号", "搜索国家/地区代码")


class LoginError(Exception):
    pass


class Emulator:
    def __init__(self):
        sdk = Path(os.environ.get("ANDROID_SDK_ROOT") or os.environ.get("ANDROID_HOME")
                   or Path.home() / "Library/Android/sdk")
        bundled = sdk / "platform-tools/adb"
        self.adb = str(bundled) if bundled.is_file() else shutil.which("adb")
        if not self.adb:
            raise LoginError("未找到 adb，请配置 ANDROID_SDK_ROOT。")
        self.serial = None

    def raw(self, *argv, serial=None, timeout=12, stdin=None):
        cmd = [self.adb] + (["-s", serial] if serial else []) + list(argv)
        try:
            return subprocess.run(cmd, input=stdin, capture_output=True, timeout=timeout).stdout.decode(errors="replace")
        except subprocess.TimeoutExpired:
            return ""

    def device(self, *argv, **kwargs):
        return self.raw(*argv, serial=self.serial, **kwargs)

    def locate(self):
        for line in self.raw("devices").splitlines():
            fields = line.split()
            if len(fields) < 2 or not (re.fullmatch(r"emulator-\d+", fields[0]) and fields[1] == "device"):
                continue
            if AVD in self.raw("emu", "avd", "name", serial=fields[0], timeout=4).splitlines():
                return fields[0]
        return None

    def start(self):
        self.serial = self.locate()
        if not self.serial:
            # Always use the repo's cold start to avoid restoring an old installed app or session.
            subprocess.Popen([str(ROOT / "scripts/start-dev-emulator.sh")],
                             env={**os.environ, "SENTRI_AVD": AVD}, start_new_session=True,
                             stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            print(f"正在启动 {AVD}…", flush=True)
        boot_deadline = time.monotonic() + 90
        while time.monotonic() < boot_deadline:
            self.serial = self.serial or self.locate()
            if self.serial and self.device("shell", "getprop", "sys.boot_completed", timeout=4).strip() == "1":
                return
            time.sleep(1)
        raise LoginError(f"{AVD} 未启动完毕；请用 scripts/start-dev-emulator.sh 查看启动错误。")

    def open_app(self, apk):
        if apk is not None:
            if not apk.is_file():
                raise LoginError("指定的 APK 不存在。")
            if "Success" not in self.device("install", "-r", str(apk.resolve()), timeout=55):
                raise LoginError("APK 覆盖安装未成功；请确认是同签名的 devDebug 包。应用数据未清除。")
        if not self.device("shell", "pm", "path", PACKAGE).startswith("package:"):
            raise LoginError("模拟器未安装本机 devDebug。请使用 --apk 指定已构建的 APK。")
        self.device("shell", "input", "keyevent", "KEYCODE_WAKEUP")
        self.device("shell", "wm", "dismiss-keyguard")
        launch = self.device("shell", "am", "start", "-W", "-n", ACTIVITY, timeout=20)
        if "Error" in launch:
            raise LoginError("无法打开 devDebug 首页；请确认模拟器已解锁且安装了当前版本。")

    def screen(self):
        # Keep the UI tree in memory. No auth screen dump or screenshot is persisted.
        raw = self.device("exec-out", "uiautomator", "dump", "/dev/tty", timeout=8)
        start, end = raw.find("<?xml"), raw.rfind("</hierarchy>")
        if start < 0 or end < 0:
            return None
        try:
            return Screen(ET.fromstring(raw[start:end + len("</hierarchy>")]))
        except ET.ParseError:
            return None

    def density(self):
        matches = re.findall(r"(?:Physical|Override) density:\s*(\d+)", self.device("shell", "wm", "density"))
        return int(matches[-1]) / 160 if matches else None

    def tap(self, point):
        self.device("shell", "input", "tap", *map(str, point))

    def type(self, text):
        # stdin keeps credentials out of the adb process arguments and terminal output.
        self.device("shell", "-T", "sh", stdin=f"input text {shlex.quote(text)}\n".encode())


def labels(node):
    return [node.get(key, "").strip() for key in ("text", "content-desc")]


def bounds(node):
    coords = list(map(int, re.findall(r"\d+", node.get("bounds", ""))))
    return coords if len(coords) == 4 else [0, 0, 0, 0]


def center(node):
    l, t, r, b = bounds(node)
    return ((l + r) // 2, (t + b) // 2)


class Screen:
    def __init__(self, root):
        self.nodes = [n for n in root.iter("node") if n.get("package") == PACKAGE]
        self.parents = {child: parent for parent in self.nodes for child in parent}
        self.text = {label for n in self.nodes for label in labels(n) if label}
        self.web = next((n for n in self.nodes if n.get("class") == "android.webkit.WebView"), None)

    def find(self, *names):
        return next((n for n in self.nodes if set(labels(n)).intersection(names)), None)

    def button(self, *names):
        for node in self.nodes:
            if not set(labels(node)).intersection(names):
                continue
            it = node
            while it is not None:
                if it.get("clickable") == "true" and it.get("enabled") == "true":
                    return it
                it = self.parents.get(it)
        return None

    def fields(self):
        return [n for n in self.nodes if n.get("class") == "android.widget.EditText"]

    def ready_home(self):
        return bool(self.text & {"Home", "首页"}) and bool(self.text & {"Toolbox", "工具箱"})

    def region_panel(self):
        return next((n for n in self.nodes if n.get("resource-id") == "country-code-dropdown"), None)

    def merged_region_row(self, panel):
        return next((n for n in panel.iter("node") if any(label.startswith(REGION) for label in labels(n))), None)


def private_login(path):
    try:
        if not stat.S_ISREG(path.stat().st_mode) or path.stat().st_mode & 0o077:
            raise LoginError("本机登录资料须为仅当前用户可读的文件（chmod 600）。")
        data = json.loads(path.read_text())
        account = data["account"]
        password = data["password"]
        if (data["environment"], str(data["dial_code"]).removeprefix("+"), data["farm"]) != ("dev", "86", FARM):
            raise ValueError
        if not isinstance(account, str) or not re.fullmatch(r"[0-9]{11}", account):
            raise ValueError
        if not isinstance(password, str) or not re.fullmatch(r"[!-~]+", password) or "%s" in password:
            raise LoginError("当前密码不能通过 ADB 输入，需手动填写。")
        return account, password
    except (OSError, ValueError, KeyError, TypeError):
        raise LoginError("未找到有效的本机 dev 登录资料；见 android/README.md。") from None


def region_touch(emu, panel, dy, x_fraction):
    l, t, r, b = bounds(panel)
    density = emu.density()
    # On the API 36 Logto dialog, accessibility flattens the entire region picker into one node.
    # These positions are relative to that dialog's top edge and only used after matching its contents.
    if not density or r - l < 260 * density or b - t < 158 * density:
        raise LoginError("无法定位区号选择器，请在模拟器上手动选择 +86 后重试。")
    emu.tap((round(l + (r - l) * x_fraction), round(t + dy * density)))


def ensure_login(emu, timeout, credentials_file):
    credentials = None
    entered_account = region_opened = region_typed = region_selected = False
    submitted_account = submitted_password = picked_farm = False
    resumed = False
    stage = "等待 App 启动"
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        screen = emu.screen()
        if screen is None or not screen.nodes:
            time.sleep(.25)
            continue

        if screen.ready_home():
            if screen.text & HOME_FARM:
                print("已进入 zz-dev 首页。" if picked_farm or submitted_password else "已登录 zz-dev，复用现有会话。")
                return
            raise LoginError("现有会话已登录，但当前页面未显示 zz-dev 厂区；未切换或退出账号。请先返回首页核对厂区。")

        if screen.find(*FARM_TITLE) is not None:
            stage = "等待进入 zz-dev 首页" if picked_farm else "等待 zz-dev 厂区选择可用"
            farm_button = screen.button(FARM)
            if farm_button is not None and not picked_farm:
                emu.tap(center(farm_button))
                picked_farm = True
            continue

        if screen.web is None:
            if screen.find("Sentri native integration", "Sentri 原生接入验证") is not None:
                raise LoginError("当前安装的是旧接入验证包，请用 --apk 覆盖安装当前 devDebug。")
            retry = screen.button(*LOGIN)
            if retry is not None and not resumed:
                emu.tap(center(retry))
                resumed = True
            continue

        if stage == "等待 App 启动":
            stage = "等待 Logto 号码页"

        field = next((n for n in screen.fields() if n.get("password") == "true"), None)
        if field is not None:
            stage = "等待密码验证或厂区列表" if submitted_password else "核对密码页号码"
            if submitted_password:
                continue
            account, password = credentials or private_login(credentials_file)
            if not any(f"86{account}" in re.sub(r"[^0-9]", "", label) for label in screen.text):
                raise LoginError("密码页号码与本机 +86 账号不匹配，未输入密码；请返回号码页核对。")
            emu.tap(center(field))
            emu.type(password)
            # Keyboard may move Continue; wait for its new bounds instead of using the old position.
            while time.monotonic() < deadline:
                after = emu.screen()
                button = after.button(*CONTINUE) if after is not None else None
                if button is not None:
                    emu.tap(center(button))
                    submitted_password = True
                    break
            if not submitted_password:
                raise LoginError("未找到密码页的继续按钮；请在模拟器完成当前步骤。")
            continue

        panel = screen.region_panel()
        if panel is not None:
            stage = "选择 +86 区号"
            row = screen.merged_region_row(panel)
            country = screen.button("+86")
            numbers = set(re.findall(r"\+\d+", " ".join(labels(row)))) if row is not None else set()
            if country is not None or numbers == {"+86"}:
                if not region_selected:
                    if country is not None:
                        emu.tap(center(country))
                    else:
                        region_touch(emu, panel, dy=137, x_fraction=.14)
                    region_selected = True
            elif not region_typed:
                search = screen.fields()
                if search:
                    emu.tap(center(search[0]))
                elif row is not None:
                    region_touch(emu, panel, dy=86, x_fraction=.33)
                else:
                    raise LoginError("未识别区号搜索框，请在模拟器上手动选择 +86。")
                emu.type("86")
                region_typed = True
            continue

        # Account form: first enter the whole number, then confirm +86, then submit once.
        dial = next((n for n in screen.nodes if any(re.fullmatch(r"\+\d{1,4}", x) for x in labels(n))), None)
        phone = next((n for n in screen.fields() if not n.get("text", "").strip() or
                      re.fullmatch(r"[0-9 ()-]+", n.get("text", ""))), None)
        button = screen.button(*LOGIN)
        if dial is None or phone is None or button is None or submitted_account:
            continue
        credentials = credentials or private_login(credentials_file)
        account, _ = credentials
        value = re.sub(r"[^0-9]", "", phone.get("text", ""))
        stage = "验证完整手机号和 +86"
        if not value and not entered_account:
            l, _, r, _ = bounds(phone)
            emu.tap((l + (r - l) * 2 // 3, center(phone)[1]))
            emu.type(account)
            entered_account = True
            continue
        if value != account:
            raise LoginError("号码框与本机账号不匹配，未提交；请先清空号码框再重试。")
        if "+86" in labels(dial):
            emu.tap(center(button))
            submitted_account = True
            stage = "等待密码页或厂区列表"
        elif not region_opened:
            emu.tap(center(dial))
            region_opened = True
    raise LoginError(f"{stage}超时；脚本未重复提交密码。请检查模拟器前台页面或网络。")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apk", type=Path, help="可选：先覆盖安装同签名 devDebug APK，保留数据")
    parser.add_argument("--credentials-file", type=Path, default=ROOT / "verification/private/dev-login.json",
                        help="可选：首次登录时使用的本机私有资料，也可指向旧项目的文件")
    parser.add_argument("--timeout", default=120, type=int, help="打开 App 后的登录等待秒数（默认 120，已有会话通常约 2 秒）")
    args = parser.parse_args()
    if args.timeout < 1:
        parser.error("--timeout 必须为正数")
    try:
        emu = Emulator()
        emu.start()
        emu.open_app(args.apk)
        ensure_login(emu, args.timeout, args.credentials_file)
    except (LoginError, OSError) as exc:
        print(f"登录检查未完成：{exc if isinstance(exc, LoginError) else '启动 adb 或模拟器失败。'}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
