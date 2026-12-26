import sys, time
sys.path.insert(0, r"D:\beatmate\tools")
from emu import *

print("start state:")
show("metro idle")

# 1) metronome start
tap("开始", wait=1.2)
show("after tapping 开始")
shot("emu-03-metro-running.png")
time.sleep(1.2)
tap("停止", wait=0.6)
show("after tapping 停止")

# 2) change bpm / chips
tap("3/4", wait=0.5)
tap("八分", wait=0.5)
tap("木鱼", wait=0.5)
show("after chips")

# 3) tap tempo
for i in range(4):
    tap("👆 轻点测速", exact=False, wait=0.45)
show("after tap tempo x4")
shot("emu-04-tap.png")
