#!/usr/bin/env bash
# Everything a person needs to listen through the effects, named in the order to listen in. WAV and MP3 beside each.
#
#   tools/foley/audition.sh <outdir>
#
# 01-journey          three minutes on the wing through every kind of place, on the real town (journey.ts)
# 02 to 15 scene-…    a minute standing still in each (scene.ts), then below decks
# 20-birds            each bird, beast and wave by itself, three takes of each
# 20b-wildlife       what the wildlife says when the gull is by, three takes of each
# 21 on, reel-…       a reel for each family of effects
# measured.md has every effect's figures, and listen.txt each scene's beds, levels, octaves and loudness.
set -euo pipefail
out="${1:?usage: tools/foley/audition.sh <outdir>}"
here="$(cd "$(dirname "$0")/../.." && pwd)"
mkdir -p "$out"
tsx="$here/node_modules/.bin/tsx"
render() { "$tsx" "$here/tools/foley/render.ts" "$out" "$@"; }
as() { for x in wav mp3; do if [ -f "$out/$1.$x" ]; then mv "$out/$1.$x" "$out/$2.$x"; fi; done; }
{
  render journey
  as journey 01-journey
  i=2
  for s in quay moorings river street gardens tower wood field creek cliff range dawn night below; do
    render scene "$s" 60
    as "scene-$s" "$(printf %02d "$i")-scene-$s"
    i=$((i + 1))
  done
  render reel 20-birds sparrow blackbird wood_pigeon swifts jackdaw rook chiffchaff great_tit wren buzzard owl skylark curlew oystercatcher redshank heron kittiwake tern gull_far sheep cow clatter wave swell_breath
  render reel 20b-wildlife cat_hiss swan_hiss quack pigeon_coo wing_clap kingfisher_whistle peregrine_scold seal_snort porpoise_puff hedgehog_snuffle horse_snort owl_screech dog_bark
  i=21
  for g in gull people mission alert world file3 file4 file5 file6; do
    render group "$g"
    as "reel-$g" "$i-reel-$g"
    i=$((i + 1))
  done
} | tee "$out/listen.txt"
"$tsx" "$here/tools/foley/measure.ts" --md > "$out/measured.md"
echo "Written to $out."
