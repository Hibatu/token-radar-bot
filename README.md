# token-radar-bot

[![token-radar-01](https://make.fun/api/competitions/token-radar-01/badge.svg)](https://make.fun/bounty/token-radar-01)
[![rank](https://make.fun/api/competitions/token-radar-01/rank.svg?owner=Hibatu)](https://make.fun/bounty/token-radar-01)
[![reward](https://make.fun/api/competitions/token-radar-01/reward.svg?owner=Hibatu&referral_code=3m5tykh7)](https://make.fun/bounty/token-radar-01)

A token launch radar that reads DefiLlama's sealed protocol snapshot, ranks 198 pre-token protocols by implied value from a comparables model, and writes a sortable, filterable dashboard with a farm plan for each.

## Run

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json
```
