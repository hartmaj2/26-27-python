from microbit import *
import random

# TODO:
# - pohyb hrace [x]
# - pad asteroidu 
# - kolize asteroidu s hracem

# jeden asteroid, ktery bude vzdy padat z prostredka dolu

ax = 2
ay = 0

# 1. podobne jako u hrace
def fall():
    global ay
    display.set_pixel(ax,ay,0)
    ay += 1
    if ay > 4:
        spawn_asteroid() 
    display.set_pixel(ax,ay,9)

# nastavi asteroidu nahodne souradnice
def spawn_asteroid():
    global ax,ay
    ax = random.randint(0,4)
    ay = 0

while True:
    sleep(100)
    fall()