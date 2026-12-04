import turtle as t

start = 100 # at what line size to start
end = 5 # at what line size to stop
c = 0.5 # the ratio of the size of current line to the size of next line

def strom(x):
    if x <= end: # base case (stop if line is smaller than end)
        return
    
    t.forward(x) # draw the line
    
    t.left(45)
    strom(x * c) # recurse on left side

    t.right(90)
    strom(x * c) # recurse on right side

    # revert position changes
    t.left(45)
    t.backward(x) 

strom(start)