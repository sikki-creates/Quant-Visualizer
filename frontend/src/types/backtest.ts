export interface BacktestRequest {
    ticker: string;
    period: string;
    fast_ma: number;
    slow_ma: number;
    stop_loss_pct: number;
    risk_per_trade: number;
    initial_cash: number;
}

export interface BacktestSummary {
    total_return_pct: number;
    win_rate_pct: number;
    max_drawdown_pct: number;
    sharpe_ratio: number;
    total_trades: number;
    final_equity: number;
}

export interface PriceBar {
    time: string;
    open: number;
    high: number;
    low: number;
    close: number;
}

export interface EquityPoint {
    time: string;
    equity: number;
    drawdown: number;
}

export interface ChartMarker {
    time: string;
    position: 'aboveBar' | 'belowBar' | 'inBar';
    color: string;
    shape: 'circle' | 'square' | 'arrowUp' | 'arrowDown';
    text: string;
}

export interface TradeLog {
    id: number;
    entry_date: string;
    exit_date: string;
    entry_price: number;
    exit_price: number | null;
    pnl: number;
    return_pct: number;
    status: 'Open' | 'Closed';
}

export interface BacktestResponse {
    summary: BacktestSummary;
    prices: PriceBar[];
    equity_curve: EquityPoint[];
    markers: ChartMarker[];
    trades: TradeLog[];
}
