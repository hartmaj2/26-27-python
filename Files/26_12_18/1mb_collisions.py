from microbit import *
import random
import music

# TODO:
# - pohyb hrace [x]
# - pad asteroidu [x]
# - kolize asteroidu s hracem

# jeden asteroid, ktery bude vzdy padat z prostredka dolu

ax, ay = 2, 0
px, py = 2, 4

def move_right():
    global px,py
    display.set_pixel(px,py,0)
    px += 1
    if px > 4:
        px = 0
    display.set_pixel(px,py,9)
    
def move_left():
    global px,py
    display.set_pixel(px,py,0)
    px -= 1
    if px < 0:
        px = 4
    display.set_pixel(px,py,9)

# 1. podobne jako u hrace
def fall():
    music.pitch(440,50)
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

def check_collision():
    global dead
    if ax == px and ay == py:
        display.show(Image.SAD)
        music.play(music.FUNERAL)
        dead = True

display.set_pixel(px,py,9)
dead = False

while True:
    if dead:
        break
    
    sleep(500)
    fall()

    if button_a.was_pressed():
        move_left()

    if button_b.was_pressed():
        move_right()

    check_collision()