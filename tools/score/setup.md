# Making the score again

Everything in `public/music/score/` is made by one command from the parts in `tools/score/pieces/` and eight sets of recordings that are not in this repository (about 4 GB in all). Nothing here is needed to build or play the game.

## The sets

Each is a public repository, cloned with `git clone --depth 1` into a directory named as below, side by side; `make.py --sets <dir>` is told where (it may be given twice). All are CC0; the licence of each is kept in `public/music/licences/`.

| Directory | Repository | Commit |
| --- | --- | --- |
| `vsco-2-ce` | `sgossner/vsco-2-ce` | `52ceb8232052f43e60090dbdccc6eff7d0252ac2` |
| `VCSL` | `sgossner/VCSL` | `7f9e4b50cf48d03092cbcb8091c77bc67cd81409` |
| `virtuosity_drums` | `sfzinstruments/virtuosity_drums` | `9f04cf9a734527edfbb0a4eee1f674e45bbf71bc` |
| `karoryfer.black-and-green-guitars` | `sfzinstruments/karoryfer.black-and-green-guitars` | `b3b3249d37dc977a1a297bd2dc053e6d9b6b805c` |
| `karoryfer.pastabass` | `sfzinstruments/karoryfer.pastabass` | `90135cd026db5d4fa0fe538240b4203f085f5244` |
| `karoryfer.meatbass` | `sfzinstruments/karoryfer.meatbass` | `ac9e859564bda286ab5ec672d00ff1aa2fef2895` |
| `karoryfer.weresax` | `sfzinstruments/karoryfer.weresax` | `a4d756b21d2a573aca0d840cce7e71ba5effd4c6` |
| `karoryfer.swirly-drums` | `sfzinstruments/karoryfer.swirly-drums` | `c40dafe0011cb2e54c0c220ff0fa308a11fc60f5` |

**The guitars need care.** Their repository's `.gitattributes` asks git to change line endings in every file, sound included, and a plain checkout damages the recordings. Clone it without a checkout, tell git to leave every file as it is, and then check out:

```
git clone --depth 1 --no-checkout <address> karoryfer.black-and-green-guitars
echo '* -text' > karoryfer.black-and-green-guitars/.git/info/attributes
git -C karoryfer.black-and-green-guitars checkout
```

## The tools

Python 3 and `ffmpeg` with libopus and libmp3lame, and these from PyPI in a directory of their own (`pip install --target <py> numpy scipy soundfile pyloudnorm numba matplotlib`; the last only for the pictures). The versions used, with their licences, are in `docs/sound/music.md`.

## The command

```
python3 -I tools/score/make.py all --ship --sets <sets> --py <py> --work <work>
python3 -I tools/score/ledger.py            # the files' hashes, into src/gull/app/sound/ledger.ts
npx tsx tools/music/ledger.ts               # docs/sound/ledger.md
```

`<work>` holds the index of the recordings (measured once), the caches and the 48 kHz masters, and is never in the repository. One piece by name instead of `all` makes that piece; `--dry` reads and checks the parts and plays nothing; `--stems DIR` keeps every channel; `--coded --ship` codes the masters that are there again. The same sources give the same masters: every hand is seeded.

Then: `measure.py` measures the masters (`--md` for the table, `--pictures DIR` for the spectrograms, `--bars` for a section bar by bar); `seam.ts` plays the shipped files through the game's own player on a mixer in Node and measures its joins, or writes a walk to listen to (`WALK=suite`, `action`, `done`, `lost`, `long`, `changes`); `changes.py` measures a walk's changes of section.
