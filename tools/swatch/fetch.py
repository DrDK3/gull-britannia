"""Gull Britannia (swatch): one file from one of the two libraries the owner allowed (D511), politely.

    python3 -I tools/swatch/fetch.py <url> <file>

HTTPS and the five allowed hosts only, a redirect to any other host included: that is refused and said, never followed.
One request at a time with two seconds after it, and a generic client's name. Prints the file's size and SHA-256.
"""
import hashlib
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

HOSTS = {'ambientcg.com', 'docs.ambientcg.com', 'polyhaven.com', 'api.polyhaven.com', 'dl.polyhaven.org'}


def allowed(url):
    u = urllib.parse.urlsplit(url)
    if u.scheme != 'https' or u.hostname not in HOSTS:
        sys.exit(f'REFUSED: {u.scheme}://{u.hostname} is not one of the five hosts')


class Watch(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        allowed(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def fetch(url, path):
    allowed(url)
    opener = urllib.request.build_opener(Watch)
    req = urllib.request.Request(url, headers={'User-Agent': 'research-client/1.0'})
    h = hashlib.sha256()
    n = 0
    try:
        with opener.open(req, timeout=90) as r, open(path, 'wb') as f:
            while chunk := r.read(1 << 16):
                h.update(chunk)
                n += len(chunk)
                f.write(chunk)
    except urllib.error.HTTPError as e:
        sys.exit(f'HTTP {e.code} {url}')
    finally:
        time.sleep(2)
    return n, h.hexdigest()


if __name__ == '__main__':
    size, sha = fetch(sys.argv[1], sys.argv[2])
    print(size, sha, os.path.basename(sys.argv[2]))
