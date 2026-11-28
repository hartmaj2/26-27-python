import turtle as t

start = 100
end = 5
c = 0.7

def strom(x):
    if x <= end:
        return
    t.forward(x)
    t.left(45)
    strom(x * c)
    t.right(90)
    strom(x * c)
    t.left(45)
    t.backward(x)

strom(start)