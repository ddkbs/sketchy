import type { Pack } from "../../core/index.js";
import { candlesBlock } from "./candles.js";
import { orderbookBlock } from "./orderbook.js";

/** Chart reading and trades, step by step. For explaining, never for advice. */
export const trading: Pack = {
  manifest: {
    name: "trading",
    title: "Trading",
    version: "1.0.0",
    minCore: "0.3.0",
    summary:
      "candlestick charts with support, resistance, moving averages and risk/reward boxes, and order book ladders where a trade eats the asks",
    blocks: [
      {
        name: "candles",
        syntax: "candles <id> [: title]",
        summary:
          "A candlestick chart: one candle per line, then levels, zones, moving averages, trend lines and callouts that appear step by step.",
      },
      {
        name: "orderbook",
        syntax: "orderbook <id> [: title]",
        summary:
          "An order book ladder: asks above, bids below, the spread between; a trade eats into the ladder from a step on.",
      },
    ],
    docs: `Trading figures explain how a chart or an order book works. They teach reading, they never say what to buy or sell.
candles <id> [: title]: one candle per line, "<label> <open> <high> <low> <close> [volume]" (label like Mon, 9:30 or 1). High must be at least open and close, low at most both. Green candles closed up, red ones down.
Then annotations, each optionally ending with "@<n>" (shown from step n on) and "~ label":
- support <price>, resistance <price>, entry <price>, stop <price>, target <price> (a plan with all three draws green and red risk/reward boxes right of the last candle and writes the R multiple)
- zone <low>..<high>
- sma <n>, ema <n>: moving average of the closes
- trend <i>..<j>: a line through the lows of candles i and j (or the highs when it falls), run on to the right
- mark <i> <text>: a callout arrow at candle i
- volume on its own line adds volume bars.
Parts for steps: the candle numbers 1..n, support, resistance, zone, entry, stop, target, sma, ema, trend, mark1, mark2.
orderbook <id> [: title]: "ask <price> <size>" and "bid <price> <size>" lines, and "trade <price> <size> @<n>": from step n the trade eats the book (a trade at or above the best ask buys through the asks up to that price, one at or below the best bid sells into the bids). Parts: spread, asks, bids and every level by its price, e.g. ob[100.3].
Step N shows stage N. Keep a chart to 8-30 candles.`,
    examples: [
      {
        title: "Support holds",
        scene: `candles c : A support level
1 100 101 99 99.5 900
2 99.5 100 98.4 98.8 1100
3 98.8 99.6 98 99.3 1500
4 99.3 100.4 99 100.1 800
5 100.1 100.6 99.2 99.4 700
6 99.4 99.7 98.1 98.3 1200
7 98.3 98.9 97.9 98.6 1800
8 98.6 100.2 98.5 100 2100
9 100 101.8 99.9 101.5 1700
10 101.5 102.6 101 102.3 1300
11 102.3 103 101.6 101.9 900
12 101.9 103.4 101.8 103.2 1400
support 98 @2
mark 7 held again @3
sma 4 @4
volume

step Falling: Price slides and the lows start to line up. | c[1..3]
step A floor: Buyers keep showing up near the same price: support. | c[support]
step A test: The wick dips below the line but the candle closes back above it. | c[mark1]:circle c[7]
step Average: A moving average smooths the swings and follows the bounce. | c[sma]`,
      },
      {
        title: "Risk and reward",
        scene: `candles c : A trade plan on paper
Mon 100 101.5 99.5 101
Tue 101 102 100.5 101.8
Wed 101.8 102.4 101 101.2
Thu 101.2 101.9 100.4 101.6
Fri 101.6 102.8 101.4 102.5
Mon2 102.5 103 101.9 102.1
Tue2 102.1 102.9 101.8 102.6
Wed2 102.6 103.5 102.3 103.2
entry 103 @1 ~ planned entry
stop 101.5 @2
target 106 @3

step Entry: A plan starts with the price where the idea begins. | c[entry]
step Stop: The stop is where the idea is wrong; the red box is the risk, 1R. | c[stop]
step Target: The green box is the reward; against 1R of risk it is 2R. | c[target]`.replace(
          / \n/g,
          "\n",
        ),
      },
      {
        title: "Order book",
        scene: `orderbook b : A market buy
ask 100.5 300
ask 100.4 200
ask 100.3 350
ask 100.2 150
bid 100.0 400
bid 99.9 250
bid 99.8 500
trade 100.3 400 @2
trade 100.4 300 @3

step The ladder: Sellers wait above, buyers below, the spread between them. | b[spread]
step A market buy: A buyer takes the cheapest asks first, level by level. | b[100.2] b[100.3]
step Eating on: A bigger order walks further up; the spread widens. | b[100.4] b[spread]`,
      },
    ],
  },
  figures: [candlesBlock, orderbookBlock],
};
