# Pullback-and-Breakout cbBTC Swing Bot

[![make.fun · btc-race-24h-20261201-1800](https://make.fun/badge/btc-race-24h-20261201-1800.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![rank](https://make.fun/badge/btc-race-24h-20261201-1800/koejanvok-oss/cbbtc-race-24h-20261201/rank.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![reward](https://make.fun/badge/btc-race-24h-20261201-1800/koejanvok-oss/cbbtc-race-24h-20261201/reward.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)

Entry for the [Race a BTC trading bot live for 24 hours](https://make.fun/btc-race-24h-20261201-1800) bounty on make.fun.

A long-only swing bot trading cbBTC/USDC on 1-minute bars, starting with $1,000 paper money. It buys only two setups, in full size: a pullback of at least 60 bps from the trailing 120-bar high that has just turned up (two rising closes in a row), or a breakout to a new 120-bar high on a 30-bar return above 100 bps. Every trade exits at +150 bps take-profit or −150 bps stop from the entry close. Deterministic: no clock, no network, no environment reads — the only state is the closes seen so far.

Local dev-window grade (kit frozen 1440-bar window): net PnL +$43.04, 9 trades, max drawdown 1.43%.
