// Pullback-and-breakout swing bot for cbBTC/USDC on 1-minute bars.
//
// Idea: the pool price only moves when someone trades on it, so 1-minute
// closes carry a short-lived bounce after a pullback (two rising closes in a
// row) and a short-lived continuation after a strong half-hour push. The bot
// therefore buys only two well-defined setups, both in full size, and exits
// every trade at a fixed take-profit or stop:
//
//   1. Dip buy: price has pulled back at least 60 bps from its 120-bar high
//      and has just printed two rising closes in a row (the turn).
//   2. Breakout buy: price makes a new 120-bar high while its 30-bar return
//      is above 100 bps (a strong push breaking out, not a drift).
//
// Exit: sell everything at +150 bps from the entry close, or at -150 bps
// (stop). A stop-out also pauses new entries for 30 bars, so the bot does
// not re-buy the same falling dip bar after bar. A full round trip costs
// price impact, so the 150 bps target leaves room for the cost while the
// stop keeps any single trade's loss small. No clock, no network, no
// environment reads; the only state is the closes seen so far, so two runs
// on the same bars answer identically.

import { runBars } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';
const LOOKBACK = 120; // bars for the trailing high
const DROP_BPS = 60; // dip depth vs the trailing high
const TAKE_PROFIT_BPS = 150;
const STOP_BPS = 150;
const BREAKOUT_RET_BPS = 100; // 30-bar return needed for a breakout buy
const BREAKOUT_LOOK = 30;
const MAX_SLIPPAGE_BPS = 300; // generous: a 1-minute jump is far smaller
const MIN_NOTIONAL = 1_000_000n; // 1 USDC in quote units

const closes: number[] = [];
let entryClose: number | null = null;
// Bars until which dip/breakout entries are paused after a stop-out: re-buying
// the same falling dip bar after bar is how a dip buyer bleeds in a down
// market, so a stopped trade buys a 30-bar pause. Take-profit exits do not
// pause anything.
let coolUntilBar = -1;

function trailingHigh(): number {
  let hi = -Infinity;
  const start = Math.max(0, closes.length - LOOKBACK);
  for (let i = start; i < closes.length; i++) {
    if (closes[i]! > hi) hi = closes[i]!;
  }
  return hi;
}

await runBars({
  onBatch(state) {
    if (state.warmingUp) return [];
    const bar = state.latest.get(SYMBOL);
    if (bar === undefined) return [];
    closes.push(Number(bar.c));

    const pos = state.positions.get(SYMBOL);
    const holding = pos !== undefined && pos.qty > 0n;
    if (!holding) entryClose = null;

    const n = closes.length;
    if (n < LOOKBACK + 1) return [];
    const close = closes[n - 1]!;
    const prev = closes[n - 2]!;
    const prev2 = closes[n - 3]!;
    const hi = trailingHigh();

    if (!holding) {
      if (closes.length <= coolUntilBar) return [];
      const dipped =
        close < hi * (1 - DROP_BPS / 10_000) && close > prev && prev > prev2;
      const brokeOut =
        close >= hi &&
        close > closes[n - 1 - BREAKOUT_LOOK]! * (1 + BREAKOUT_RET_BPS / 10_000);
      if (dipped || brokeOut) {
        if (state.cash < MIN_NOTIONAL) return [];
        entryClose = close;
        return [
          {
            side: 'buy',
            symbol: SYMBOL,
            notional_quote_units: state.cash,
            max_slippage_bps: MAX_SLIPPAGE_BPS,
          },
        ];
      }
      return [];
    }

    // Holding: take profit, or stop out, measured from the entry close.
    if (entryClose !== null) {
      if (close >= entryClose * (1 + TAKE_PROFIT_BPS / 10_000)) {
        return [
          {
            side: 'sell',
            symbol: SYMBOL,
            qty: pos!.qty,
            max_slippage_bps: MAX_SLIPPAGE_BPS,
          },
        ];
      }
      if (close <= entryClose * (1 - STOP_BPS / 10_000)) {
        coolUntilBar = closes.length + 30;
        return [
          {
            side: 'sell',
            symbol: SYMBOL,
            qty: pos!.qty,
            max_slippage_bps: MAX_SLIPPAGE_BPS,
          },
        ];
      }
    }
    return [];
  },
});
