from microbit import *

# TODO:
# - pohyb hrace
# - pad asteroidu

px = 2 # x - kroky doprava
py = 4 # y - kroky dolu

# 1. vypnout puvodni svetylko 
# 2. zmenit pozici (promenne px,py)
# 3. zapnout nove svetylko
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

display.set_pixel(px,py,9)

while True:
    
    if button_a.was_pressed():
        move_left()

    if button_b.was_pressed():
        move_right()
    