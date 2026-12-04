"""Serve the sorting activity on the LAN and print its address."""

import argparse
import errno
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import ipaddress
from pathlib import Path
import socket
import sys


def get_lan_ip():
    # UDP connect chooses the default network interface without sending data.
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as connection:
            connection.connect(("192.0.2.1", 1))
            return connection.getsockname()[0]
    except OSError:
        try:
            addresses = socket.gethostbyname_ex(socket.gethostname())[2]
        except OSError:
            return None
        for address in addresses:
            ip = ipaddress.ip_address(address)
            if not ip.is_loopback and not ip.is_unspecified:
                return address
    return None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=80, help="HTTP port (default: 80)")
    args = parser.parse_args()
    if not 0 <= args.port <= 65535:
        parser.error("port must be between 0 and 65535")

    folder = Path(__file__).resolve().parent
    handler = partial(SimpleHTTPRequestHandler, directory=str(folder))
    try:
        server = ThreadingHTTPServer(("0.0.0.0", args.port), handler)
    except OSError as error:
        if error.errno in (errno.EACCES, errno.EPERM):
            print("Permission denied. Try running this command with sudo.", file=sys.stderr)
        elif error.errno == errno.EADDRINUSE:
            print(f"Port {args.port} is in use. Stop the other server first.", file=sys.stderr)
        else:
            print(f"Could not start the server: {error}", file=sys.stderr)
        return 1

    with server:
        suffix = "" if server.server_port == 80 else f":{server.server_port}"
        address = get_lan_ip()
        print(f"On this computer: http://localhost{suffix}", flush=True)
        if address:
            print(f"Share with kids on your LAN: http://{address}{suffix}", flush=True)
        else:
            print("Could not detect the LAN IP. Check your network settings.", flush=True)
        print("Press Ctrl+C to stop the server.", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("\nServer stopped.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
