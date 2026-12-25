#!/bin/bash
# tools/fronts/sheets.sh <dir of pictures> <out prefix> <kinds, e.g. "near up">: a contact sheet for each district.
d=$1; o=$2; kinds=${3:-near up}; here=$(dirname "$0")
sheet() { local n=$1; shift; local f=(); for x in "$@"; do for k in $kinds; do f+=("${x}_$k"); done; done; "$here/sheet.sh" "$d" "$o-$n.jpg" 6 320 "${f[@]}"; }
sheet embankment york-house south-embankment-yellow south-embankment-pink-1 south-embankment-pink-2 south-embankment-pink-3 dartmouth-yacht-club cottage-hospital-1 cottage-hospital-2 cottage-hospital-3 cottage-hospital-annexe dartmouth-station old-post-office bandstand war-memorial newcomen-engine clinic
sheet oldtown tudor-house the-shambles agincourt-house cherub mansion-house guildhall old-custom-house custom-house seven-stars bayards-fort bayards-conduit speedwell-arch inn-market-inn inn-dolphin inn-seale-arms inn-commercial-hotel inn-dartmouth-arms inn-ship-in-dock inn-george-dragon
sheet churches st-saviours st-clements-townstal st-john-baptist st-barnabas flavel-chapel foss-street-chapel st-petrox st-thomas-kingswear
sheet mouth dartmouth-castle dartmouth-castle-battery castle-tea-room kingswear-castle kingswear-torpedo-battery warfleet-kiln
sheet kingswear rdyc rdyc-north royal-dart-hotel royal-dart-wing kingswear-square-north kingswear-square-stone kingswear-booking-office train-shed kingswear-signal-box kingswear-hall kingswear-boathouse kingswear-chapel kingswear-school inn-ship-inn inn-steam-packet-inn lychgate
sheet upriver brnc dart-marina-hotel sandquay-boathouse-1 sandquay-boathouse-2 sandquay-shed-1 sandquay-shed-2 sandquay67-hotel sandquay67-long-shed-grey sandquay67-long-shed-cream sandquay67-pink-shed sandquay67-yellow-shed sandquay67-engine-house inn-floating-bridge-inn noss-philip-hall noss-shed
