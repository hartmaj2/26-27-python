# Sorting Algorithms — offline edition

Open **index.html** in your browser. No installation, build step, or internet
connection is required.

Alternatively, serve this folder from the workspace, allowing access from other
devices on your LAN:

```sh
python3 Sorting/serve.py
```

The launcher starts the server on port 80 and prints the LAN URL to share with
the kids. It serves the Sorting folder even when launched from another directory.
It uses only Python's standard library. To choose another port, add `--port 8000`.

On this computer, visit http://localhost. On other devices connected to the
same LAN, visit `http://<your-computer-LAN-IP>`, for example
`http://192.168.1.42` (replace the example IP with your computer's address).
Port 80 is the default HTTP port, so kids do not need to type a port number.
`0.0.0.0` makes the server listen on all network interfaces; use the computer's
actual LAN IP in the browser.

On macOS, find the active Wi-Fi or Ethernet connection's IP address in
**System Settings → Network → your connection → Details → TCP/IP**.
If macOS asks, allow incoming connections for Python. If other devices cannot
connect, check that the firewall allows TCP port 80 and that the network allows
devices to communicate with each other (guest Wi-Fi may block this).

If starting the server reports `PermissionError`, rerun the command with `sudo`
to allow binding to port 80. If it reports `Address already in use`, stop the
other server using port 80 first.

Press Ctrl+C to stop the server.

## Using the interactive

- Choose **8 boxes** or **16 boxes (advanced)** above the board. Changing the
  choice starts a new round. In advanced mode, all 16 boxes fit on one line;
  each workspace and the result row also has 16 smaller slots.
- Drag two boxes into the slots beside the arrow to compare their hidden weights.
  The arrow points toward the heavier box; the counter tracks comparisons.
- Hold **A** and click a box to move it to the left scale, or hold **D** and
  click to move it to the right scale. Occupied slots swap boxes, just as when
  dragging. Release the key to return to ordinary clicking.
- Drag boxes into the bottom row, from lightest on the left to heaviest on the
  right, then select **Check Order**.
- Dropping onto an occupied slot swaps the boxes.
- Hold **H** to show the actual weight above every box (1–8 or 1–16).
  Release H to hide the labels. This also works while moving boxes,
  and works without `?peek=true`. Switching away from the page hides the labels.
- Click a gap between adjacent cells to toggle a blue marking line, for example
  to mark groups during merge sort. Each row has independent markings that stay
  in place while you move boxes. The gaps also work with Tab and Space or Enter.
- **Reset** returns the boxes to their starting positions and clears the counter,
  keeping their assigned weights. **Reshuffle weights** also assigns new weights.
  Both clear the marking lines.
- **Show second row of boxes** adds another workspace for sorting.

The original URL options are supported on `index.html`:

| Query string | Behavior |
| --- | --- |
| `?peek=true` | Adds an eye control to reveal or hide weights. |
| `?data=sorted` | Assigns ascending starting weights. |
| `?data=reverse` | Assigns descending starting weights. |
| `?data=almost` | Starts with two weights exchanged. |
| `?method=quick` | Shows the second workspace row initially. |

Options can be combined, for example `index.html?peek=true&method=quick`.
Navigation links in the header lead to the original online Field Guide.

## Source and attribution

Adapted from the [Sorting Algorithms interactive](https://www.csfieldguide.org.nz/en/interactives/sorting-algorithms/)
in the [Computer Science Field Guide](https://github.com/uccser/cs-field-guide),
by the University of Canterbury Computer Science Education Research Group.

The original artwork, markup, styles, and sorting behavior are retained.
Local changes replace build-time imports and Django translation helpers with
browser-native equivalents, scope temporary JavaScript variables, add accessible
feedback labels, and bundle fonts and assets. Unrelated online scripts, analytics,
and font imports have been removed. Dropping onto either half of an occupied
slot now reliably swaps the boxes. The sorting source is readable at
`static/interactives/sorting-algorithms/js/sorting-algorithms.js`.

Upstream code is MIT licensed; the box artwork is licensed under Creative Commons
Attribution-ShareAlike 4.0. Original license notices and dependency licenses are
included in `licenses/`. Fonts are redistributed under their included licenses.
