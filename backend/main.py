from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import yfinance as yf
import pandas as pd
import numpy as np

app = FastAPI(title="Interactive Backtest API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA_CACHE: dict[str, pd.DataFrame] = {}


class BacktestRequest(BaseModel):
    ticker: str = "SPY"
    period: str = "2y"
    fast_ma: int = Field(20, ge=2, le=200)
    slow_ma: int = Field(50, ge=5, le=400)
    stop_loss_pct: float = Field(0.03, ge=0.001, le=0.50)
    risk_per_trade: float = Field(0.25, ge=0.01, le=1.00)
    initial_cash: float = 100000.0


def get_price_data(ticker: str, period: str) -> pd.DataFrame:
    cache_key = f"{ticker}_{period}"
    if cache_key not in DATA_CACHE:
        df = yf.download(ticker, period=period, interval="1d", progress=False, auto_adjust=True)
        if df.empty:
            raise ValueError(f"No data found for ticker {ticker}")
        if isinstance(df.columns, pd.MultiIndex):
            df.columns = df.columns.get_level_values(0)
        df = df[["Open", "High", "Low", "Close"]].dropna()
        DATA_CACHE[cache_key] = df
    return DATA_CACHE[cache_key]


def run_vectorized_backtest(df: pd.DataFrame, params: BacktestRequest) -> dict:
    close = df["Close"].to_numpy(dtype=float)
    low = df["Low"].to_numpy(dtype=float)
    timestamps = df.index.strftime("%Y-%m-%d").tolist()
    n = len(close)

    # 1. Vectorized Moving Averages & Crossover Signals
    fast_sma = pd.Series(close).rolling(params.fast_ma).mean().to_numpy()
    slow_sma = pd.Series(close).rolling(params.slow_ma).mean().to_numpy()

    valid = ~np.isnan(slow_sma)
    bullish = (fast_sma > slow_sma) & valid
    prev_bullish = np.roll(bullish, 1)
    prev_bullish[0] = False

    raw_entries = bullish & (~prev_bullish)
    raw_exits = (~bullish) & prev_bullish

    # 2. Fast Portfolio Simulation with Stop-Loss & Position Sizing
    cash = params.initial_cash
    shares = 0.0
    entry_price = 0.0
    entry_date = ""
    fee_rate = 0.001  # 0.1% commission/slippage

    equity_curve = np.empty(n, dtype=float)
    trade_logs = []
    markers = []

    for i in range(n):
        price = close[i]
        date_str = timestamps[i]

        # Check exit conditions if currently in a trade
        if shares > 0:
            stop_price = entry_price * (1.0 - params.stop_loss_pct)
            hit_stop = low[i] <= stop_price
            signal_exit = raw_exits[i]

            if hit_stop or signal_exit:
                exit_price = stop_price if hit_stop else price
                proceeds = shares * exit_price * (1.0 - fee_rate)
                cost_basis = shares * entry_price
                pnl = proceeds - cost_basis
                ret_pct = ((exit_price / entry_price) - 1.0) * 100.0

                cash += proceeds
                shares = 0.0

                reason = "STOP" if hit_stop else "SELL"
                trade_logs.append({
                    "id": len(trade_logs) + 1,
                    "entry_date": entry_date,
                    "exit_date": date_str,
                    "entry_price": round(entry_price, 2),
                    "exit_price": round(exit_price, 2),
                    "pnl": round(pnl, 2),
                    "return_pct": round(ret_pct, 2),
                    "status": "Closed"
                })

                markers.append({
                    "time": date_str,
                    "position": "aboveBar",
                    "color": "#ef4444" if pnl < 0 else "#3b82f6",
                    "shape": "arrowDown",
                    "text": f"{reason} ({ret_pct:.1f}%)"
                })

        # Check entry condition if flat
        if shares == 0 and raw_entries[i] and i < n - 1:
            alloc_cash = cash * params.risk_per_trade
            if alloc_cash > 0:
                shares = (alloc_cash * (1.0 - fee_rate)) / price
                cash -= alloc_cash
                entry_price = price
                entry_date = date_str

                markers.append({
                    "time": date_str,
                    "position": "belowBar",
                    "color": "#22c55e",
                    "shape": "arrowUp",
                    "text": f"BUY @ {entry_price:.1f}"
                })

        equity_curve[i] = cash + (shares * price)

    # Record open position if still holding at end of period
    if shares > 0:
        unrealized_pnl = (shares * close[-1]) - (shares * entry_price)
        unrealized_ret = ((close[-1] / entry_price) - 1.0) * 100.0
        trade_logs.append({
            "id": len(trade_logs) + 1,
            "entry_date": entry_date,
            "exit_date": "OPEN",
            "entry_price": round(entry_price, 2),
            "exit_price": None,
            "pnl": round(unrealized_pnl, 2),
            "return_pct": round(unrealized_ret, 2),
            "status": "Open"
        })

    # 3. Vectorized Drawdown & Performance Metrics
    running_max = np.maximum.accumulate(equity_curve)
    drawdown_pct = ((equity_curve - running_max) / running_max) * 100.0

    daily_returns = np.diff(equity_curve) / equity_curve[:-1]
    sharpe = 0.0
    if len(daily_returns) > 1 and np.std(daily_returns) > 0:
        sharpe = (np.mean(daily_returns) / np.std(daily_returns)) * np.sqrt(252)

    closed_trades = [t for t in trade_logs if t["status"] == "Closed"]
    winning_trades = [t for t in closed_trades if t["pnl"] > 0]
    win_rate = (len(winning_trades) / len(closed_trades) * 100.0) if closed_trades else 0.0
    total_return = ((equity_curve[-1] / params.initial_cash) - 1.0) * 100.0

    price_series = [
        {
            "time": t,
            "open": round(float(o), 2),
            "high": round(float(h), 2),
            "low": round(float(l), 2),
            "close": round(float(c), 2),
        }
        for t, o, h, l, c in zip(timestamps, df["Open"], df["High"], df["Low"], df["Close"])
    ]

    equity_series = [
        {"time": t, "equity": round(float(eq), 2), "drawdown": round(float(dd), 2)}
        for t, eq, dd in zip(timestamps, equity_curve, drawdown_pct)
    ]

    return {
        "summary": {
            "total_return_pct": round(float(total_return), 2),
            "win_rate_pct": round(float(win_rate), 2),
            "max_drawdown_pct": round(float(abs(np.min(drawdown_pct))), 2),
            "sharpe_ratio": round(float(sharpe), 2),
            "total_trades": len(trade_logs),
            "final_equity": round(float(equity_curve[-1]), 2),
        },
        "prices": price_series,
        "equity_curve": equity_series,
        "markers": markers,
        "trades": trade_logs[::-1],
    }


@app.post("/api/backtest")
def backtest_endpoint(params: BacktestRequest):
    if params.fast_ma >= params.slow_ma:
        raise HTTPException(status_code=400, detail="Fast MA must be smaller than Slow MA.")

    try:
        df = get_price_data(params.ticker.upper(), params.period)
    except Exception as e:
        raise HTTPException(status_code=404, detail=str(e))

    return run_vectorized_backtest(df, params)
