file = open("Files/26_12_04/input.txt")
file2 = open("output.txt","w")

l = file.readline()
t,k = l.split()
t = int(t)
k = int(k) * 1000


zbytek = k
for i in range(t):
    spotreba = int(file.readline())
    if spotreba > zbytek:
        continue
    zbytek -= spotreba
    # print(i+1)
    file2.write(str(i+1))
    file2.write("\n")

file.close()
file2.close()

