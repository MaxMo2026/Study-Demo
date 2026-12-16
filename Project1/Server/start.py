#!/usr/bin/env python3
"""Study-Demo 便捷启动器。

用法:
    python start.py                  # 默认 127.0.0.1:8000，热重载 + 自动开浏览器
    python start.py --port 9000      # 换端口（被占用时会自动往后找空闲端口）
    python start.py --no-reload      # 关闭热重载
    python start.py --no-browser     # 不自动打开浏览器
    python start.py --host 0.0.0.0   # 局域网可访问

做的事情:
    1. 检查虚拟环境 venv，不存在就自动创建
    2. 检查依赖是否与 requirements.txt 一致，缺了就自动安装
    3. 端口占用时自动换一个空闲端口
    4. 启动 uvicorn 并打印访问地址
"""

from __future__ import annotations

import argparse
import hashlib
import os
import socket
import subprocess
import sys
import threading
import webbrowser
from pathlib import Path

ROOT = Path(__file__).resolve().parent
VENV_DIR = ROOT / "venv"
REQUIREMENTS = ROOT / "requirements.txt"
STAMP_FILE = VENV_DIR / ".deps.sha256"
APP_TARGET = "app.main:app"
APP_FILE = ROOT / "app" / "main.py"

DEFAULT_HOST = "127.0.0.1"
DEFAULT_PORT = 8000


# ---------------------------------------------------------------- 终端输出
def _enable_ansi() -> None:
    """让 Windows 控制台支持 ANSI 颜色。"""
    if os.name != "nt":
        return
    try:
        import ctypes

        kernel32 = ctypes.windll.kernel32
        kernel32.SetConsoleMode(kernel32.GetStdHandle(-11), 7)
    except Exception:
        pass


class C:
    RESET = "\033[0m"
    DIM = "\033[2m"
    BOLD = "\033[1m"
    RED = "\033[31m"
    GREEN = "\033[32m"
    YELLOW = "\033[33m"
    CYAN = "\033[36m"


def step(msg: str) -> None:
    print(f"{C.CYAN}▶{C.RESET} {msg}", flush=True)


def ok(msg: str) -> None:
    print(f"{C.GREEN}✓{C.RESET} {msg}", flush=True)


def warn(msg: str) -> None:
    print(f"{C.YELLOW}!{C.RESET} {msg}", flush=True)


def fail(msg: str) -> None:
    print(f"{C.RED}✗{C.RESET} {msg}", file=sys.stderr, flush=True)


# ---------------------------------------------------------------- 环境准备
def venv_python() -> Path:
    """返回虚拟环境里的解释器路径。"""
    if os.name == "nt":
        return VENV_DIR / "Scripts" / "python.exe"
    return VENV_DIR / "bin" / "python"


def ensure_venv() -> Path:
    """确保 venv 存在，返回其解释器路径。"""
    python = venv_python()
    if python.exists():
        ok(f"虚拟环境已就绪 {C.DIM}({python}){C.RESET}")
        return python

    step("未找到虚拟环境，正在创建 venv ...")
    result = subprocess.run([sys.executable, "-m", "venv", str(VENV_DIR)])
    if result.returncode != 0 or not python.exists():
        fail("创建虚拟环境失败")
        raise SystemExit(1)
    ok("虚拟环境创建完成")
    return python


def requirements_digest() -> str:
    """requirements.txt 内容的指纹，用来判断依赖是否需要重装。"""
    if not REQUIREMENTS.exists():
        return ""
    return hashlib.sha256(REQUIREMENTS.read_bytes()).hexdigest()


def ensure_deps(python: Path) -> None:
    """依赖缺失或 requirements.txt 变更时才安装，避免每次都跑 pip。"""
    if not REQUIREMENTS.exists():
        warn("没有 requirements.txt，跳过依赖检查")
        return

    digest = requirements_digest()
    if STAMP_FILE.exists() and STAMP_FILE.read_text(encoding="utf-8").strip() == digest:
        ok("依赖已是最新")
        return

    step("正在安装 / 更新依赖 (pip install -r requirements.txt) ...")
    result = subprocess.run(
        [
            str(python),
            "-m",
            "pip",
            "install",
            "--disable-pip-version-check",
            "-r",
            str(REQUIREMENTS),
        ]
    )
    if result.returncode != 0:
        fail("依赖安装失败，请检查网络或 requirements.txt")
        raise SystemExit(result.returncode)

    STAMP_FILE.write_text(digest, encoding="utf-8")
    ok("依赖安装完成")


REEXEC_FLAG = "STUDY_DEMO_VENV_PY"


def reexec_in_venv(python: Path) -> None:
    """如果当前不是用 venv 里的解释器，就交给它继续执行。

    Windows 上不能依赖 os.execv（会丢掉控制台输出、子进程脱离父进程），
    所以用子进程转发，并把控制权交给它的返回码。
    """
    try:
        same = Path(sys.executable).resolve() == python.resolve()
    except OSError:
        same = False
    if same or os.environ.get(REEXEC_FLAG):
        return

    step("切换到虚拟环境解释器继续执行 ...")
    sys.stdout.flush()
    sys.stderr.flush()

    env = dict(os.environ)
    env[REEXEC_FLAG] = "1"
    result = subprocess.run(
        [str(python), str(Path(__file__).resolve()), *sys.argv[1:]],
        env=env,
    )
    raise SystemExit(result.returncode)


# ---------------------------------------------------------------- 端口处理
def port_is_free(host: str, port: int) -> bool:
    """端口是否可用。

    先试探能否连接：能连上说明已经有服务在监听（Windows 下 SO_REUSEADDR
    会让 bind 也成功，不能只靠 bind 判断）。再尝试 bind，排除 TIME_WAIT 之类的情况。
    """
    probe_host = "127.0.0.1" if host in ("0.0.0.0", "::") else host
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as probe:
        probe.settimeout(0.3)
        if probe.connect_ex((probe_host, port)) == 0:
            return False

    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        try:
            sock.bind((host, port))
        except OSError:
            return False
    return True


def pick_port(host: str, port: int, attempts: int = 20) -> int:
    """从指定端口开始，返回第一个空闲端口。"""
    for candidate in range(port, port + attempts):
        if candidate > 65535:
            break
        if port_is_free(host, candidate):
            if candidate != port:
                warn(f"端口 {port} 已被占用，自动改用 {candidate}")
            return candidate
    fail(f"{port}-{port + attempts - 1} 范围内没有空闲端口，请手动指定 --port")
    raise SystemExit(1)


def open_browser_later(url: str, delay: float = 1.5) -> None:
    def _open() -> None:
        try:
            webbrowser.open(url)
        except Exception:
            pass

    timer = threading.Timer(delay, _open)
    timer.daemon = True
    timer.start()


# ---------------------------------------------------------------- 主流程
def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Study-Demo 便捷启动器",
        formatter_class=argparse.ArgumentDefaultsHelpFormatter,
    )
    parser.add_argument("--host", default=DEFAULT_HOST, help="监听地址")
    parser.add_argument("--port", type=int, default=DEFAULT_PORT, help="监听端口")
    parser.add_argument(
        "--no-reload",
        action="store_true",
        help="关闭热重载（改代码后需手动重启）",
    )
    parser.add_argument(
        "--no-browser",
        action="store_true",
        help="启动后不自动打开浏览器",
    )
    return parser.parse_args()


def main() -> None:
    _enable_ansi()
    args = parse_args()

    print()
    print(f"{C.BOLD}  Study-Demo · FastAPI 启动器{C.RESET}")
    print(f"{C.DIM}  项目目录 {ROOT}{C.RESET}")
    print(flush=True)

    if not APP_FILE.exists():
        fail(f"找不到应用入口 {APP_FILE}")
        raise SystemExit(1)

    python = ensure_venv()
    ensure_deps(python)
    reexec_in_venv(python)

    host = args.host
    port = pick_port(host, args.port)
    reload_enabled = not args.no_reload

    display_host = "localhost" if host in ("0.0.0.0", "127.0.0.1", "::") else host
    base_url = f"http://{display_host}:{port}"

    print()
    ok(f"服务地址  {C.BOLD}{base_url}{C.RESET}")
    ok(f"接口文档  {C.BOLD}{base_url}/docs{C.RESET}")
    print(
        f"{C.DIM}  热重载 {'开启 — 保存代码自动重启' if reload_enabled else '关闭'}，"
        f"按 Ctrl+C 停止{C.RESET}"
    )
    print(flush=True)

    if not args.no_browser:
        open_browser_later(base_url)

    if host == "0.0.0.0":
        warn("已监听 0.0.0.0，局域网内其他设备可通过本机 IP 访问")

    try:
        import uvicorn
    except ImportError:
        fail("uvicorn 未安装成功，请手动执行: venv\\Scripts\\pip install -r requirements.txt")
        raise SystemExit(1)

    try:
        uvicorn.run(
            APP_TARGET,
            host=host,
            port=port,
            reload=reload_enabled,
            reload_dirs=[str(ROOT / "app")] if reload_enabled else None,
            log_level="info",
        )
    except KeyboardInterrupt:
        pass
    finally:
        print(f"\n{C.DIM}服务已停止{C.RESET}", flush=True)


if __name__ == "__main__":
    main()
