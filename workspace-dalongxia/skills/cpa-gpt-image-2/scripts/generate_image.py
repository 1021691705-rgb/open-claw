#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
cpa-gpt-image-2 Python wrapper.

Windows 当前主实现是 scripts/generate_image.js。
本 wrapper 只把参数转交给 Node 脚本，避免 Python/Node 两套逻辑分叉。
"""

import os
import subprocess
import sys


def main():
    script_dir = os.path.dirname(os.path.abspath(__file__))
    node_script = os.path.join(script_dir, "generate_image.js")
    cmd = ["node", node_script, *sys.argv[1:]]
    try:
        completed = subprocess.run(cmd)
    except FileNotFoundError:
        print("错误: 未找到 node。Windows 当前请优先直接使用 scripts/generate_image.js", file=sys.stderr)
        return 1
    return completed.returncode


if __name__ == "__main__":
    raise SystemExit(main())
