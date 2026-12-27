"""Gull Britannia (swatch): one file from one of the two libraries the owner allowed (D511), politely.

    python3 -I -B tools/swatch/fetch.py <url> <file>

HTTPS and the five allowed hosts only, with the one host ambientCG sends its downloads on to, which is reached by its
redirect and never asked for itself. A redirect to any other host is refused and said, never followed.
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
# Allowed by the owner on 27 December 2026, as the end of ambientCG's own redirect.
ONWARD = {'ambientcg.com': 'acg-download.struffelproductions.com'}


def allowed(url):
    u = urllib.parse.urlsplit(url)
    if u.scheme != 'https' or u.hostname not in HOSTS:
        sys.exit(f'REFUSED: {u.scheme}://{u.hostname} is not one of the five hosts')


class Watch(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        old, new = urllib.parse.urlsplit(req.full_url), urllib.parse.urlsplit(newurl)
        if not (new.scheme == 'https' and new.hostname == ONWARD.get(old.hostname)):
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
