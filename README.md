# Quant-Visualizer
Interactive quantitative backtesting platform powered by Python (VectorBT/Backtrader) and React/Angular. Tune strategy parameters like moving averages, stop-loss, and risk-per-trade in real time to visualize equity curves, drawdowns, win rates, and trade entry/exit markers on price charts.

Keywords: quantitative-finance algorithmic-trading backtesting vectorbt backtrader python react angular data-visualization fintech

# QuantPulse: Interactive Strategy Backtesting Platform

An interactive visual backtesting tool designed to bridge the gap between raw Python trading scripts and actionable insights for traders and portfolio managers. Instead of tweaking hardcoded scripts and reading terminal logs, users can dynamically adjust strategy parameters in the browser and immediately inspect performance metrics and trade executions.

## Key Features

### Interactive Frontend (React / Angular)
* **Live Parameter Tuning:** Adjust moving average windows, stop-loss percentages, and risk-per-trade via an intuitive control panel.
* **Interactive Price Charts:** View trade entry and exit markers plotted directly onto historical price action.
* **Performance Analytics:** Real-time visualization of equity curves, underwater drawdown series, and win-rate breakdowns.

### High-Speed Backend (Python)
* **Flexible Engine:** Powered by **VectorBT** / **Backtrader** for fast, reliable strategy simulation.
* **Dynamic API:** Accepts JSON parameter payloads to execute custom backtest runs on demand.
* **Structured Output:** Returns clean, standardized JSON containing equity curves, drawdown arrays, summary statistics, and granular trade logs.

## Architecture Overview

```text
[ React / Angular UI ]  ──(JSON Parameters)──>  [ Python API (FastAPI/Flask) ]
         ▲                                                   │
         │                                         [ VectorBT / Backtrader ]
         │                                                   │
         └──────────(Equity, Drawdowns & Logs)───────────────┘
