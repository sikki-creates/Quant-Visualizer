import React, { useState, useEffect, useCallback } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { PriceChart } from './components/priceChart';
import type { BacktestRequest, BacktestResponse } from './types/backtest';

interface MetricCardProps {
  label: string;
  value: string | number;
  positive?: boolean;
}

const MetricCard: React.FC<MetricCardProps> = ({ label, value, positive }) => {
  const color =
    positive === undefined ? '#f8fafc' : positive ? '#22c55e' : '#ef4444';

  return (
    <div
      style={{
        backgroundColor: '#0f172a',
        padding: '16px',
        borderRadius: '8px',
        border: '1px solid #1e293b',
      }}
    >
      <div style={{ fontSize: '0.8rem', color: '#94a3b8', marginBottom: '4px' }}>
        {label}
      </div>
      <div style={{ fontSize: '1.4rem', fontWeight: 'bold', color }}>
        {value}
      </div>
    </div>
  );
};

export default function App() {
  const [params, setParams] = useState<BacktestRequest>({
    ticker: 'SPY',
    period: '2y',
    fast_ma: 20,
    slow_ma: 50,
    stop_loss_pct: 0.03,
    risk_per_trade: 0.25,
    initial_cash: 100000,
  });

  const [data, setData] = useState<BacktestResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const runSimulation = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('http://localhost:8000/api/backtest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.detail || 'Backtest failed');
      }
      setData(result as BacktestResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected error occurred');
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    const timer = setTimeout(() => {
      runSimulation();
    }, 250);
    return () => clearTimeout(timer);
  }, [runSimulation]);

  const updateParam = <K extends keyof BacktestRequest>(
    field: K,
    value: BacktestRequest[K]
  ) => {
    setParams((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div
      style={{
        display: 'flex',
        minHeight: '100vh',
        backgroundColor: '#020617',
        color: '#f8fafc',
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      {/* LEFT SIDEBAR: Parameter Tuning Panel */}
      <aside
        style={{
          width: '300px',
          padding: '24px',
          backgroundColor: '#0f172a',
          borderRight: '1px solid #1e293b',
        }}
      >
        <h2 style={{ fontSize: '1.25rem', marginBottom: '20px', color: '#38bdf8' }}>
          Strategy Parameters
        </h2>

        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '6px' }}>
            Asset Ticker
          </label>
          <input
            type="text"
            value={params.ticker}
            onChange={(e) => updateParam('ticker', e.target.value.toUpperCase())}
            style={{
              width: '100%',
              padding: '8px',
              backgroundColor: '#1e293b',
              border: '1px solid #334155',
              color: '#fff',
              borderRadius: '4px',
            }}
          />
        </div>

        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '6px' }}>
            Timeframe
          </label>
          <select
            value={params.period}
            onChange={(e) => updateParam('period', e.target.value)}
            style={{
              width: '100%',
              padding: '8px',
              backgroundColor: '#1e293b',
              border: '1px solid #334155',
              color: '#fff',
              borderRadius: '4px',
            }}
          >
            <option value="6mo">6 Months</option>
            <option value="1y">1 Year</option>
            <option value="2y">2 Years</option>
            <option value="5y">5 Years</option>
          </select>
        </div>

        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '0.85rem' }}>
            Fast SMA: {params.fast_ma} days
          </label>
          <input
            type="range"
            min={2}
            max={200}
            value={params.fast_ma}
            onChange={(e) => updateParam('fast_ma', Number(e.target.value))}
            style={{ width: '100%' }}
          />
        </div>

        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '0.85rem' }}>
            Slow SMA: {params.slow_ma} days
          </label>
          <input
            type="range"
            min={5}
            max={400}
            value={params.slow_ma}
            onChange={(e) => updateParam('slow_ma', Number(e.target.value))}
            style={{ width: '100%' }}
          />
        </div>

        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '0.85rem' }}>
            Stop-Loss: {(params.stop_loss_pct * 100).toFixed(1)}%
          </label>
          <input
            type="range"
            min={0.005}
            max={0.25}
            step={0.005}
            value={params.stop_loss_pct}
            onChange={(e) => updateParam('stop_loss_pct', Number(e.target.value))}
            style={{ width: '100%' }}
          />
        </div>

        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '0.85rem' }}>
            Position Allocation: {(params.risk_per_trade * 100).toFixed(0)}%
          </label>
          <input
            type="range"
            min={0.05}
            max={1.0}
            step={0.05}
            value={params.risk_per_trade}
            onChange={(e) => updateParam('risk_per_trade', Number(e.target.value))}
            style={{ width: '100%' }}
          />
        </div>

        {loading && (
          <p style={{ color: '#38bdf8', fontSize: '0.85rem' }}>
            Simulating portfolio...
          </p>
        )}
        {error && (
          <p style={{ color: '#ef4444', fontSize: '0.85rem' }}>{error}</p>
        )}
      </aside>

      {/* MAIN CONTENT: Charts & Analytics */}
      <main style={{ flex: 1, padding: '24px', overflowY: 'auto' }}>
        {data && (
          <>
            {/* KPI Summary Cards */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(6, 1fr)',
                gap: '16px',
                marginBottom: '24px',
              }}
            >
              <MetricCard
                label="Final Equity"
                value={`$${data.summary.final_equity.toLocaleString()}`}
                positive={data.summary.final_equity >= params.initial_cash}
              />
              <MetricCard
                label="Total Return"
                value={`${data.summary.total_return_pct}%`}
                positive={data.summary.total_return_pct >= 0}
              />
              <MetricCard
                label="Win Rate"
                value={`${data.summary.win_rate_pct}%`}
                positive={data.summary.win_rate_pct >= 50}
              />
              <MetricCard
                label="Max Drawdown"
                value={`-${data.summary.max_drawdown_pct}%`}
                positive={false}
              />
              <MetricCard
                label="Sharpe Ratio"
                value={data.summary.sharpe_ratio}
                positive={data.summary.sharpe_ratio >= 1}
              />
              <MetricCard
                label="Total Trades"
                value={data.summary.total_trades}
              />
            </div>

            {/* Price Chart with Buy/Sell Markers */}
            <section style={{ marginBottom: '24px' }}>
              <h3 style={{ marginBottom: '12px', fontSize: '1rem', color: '#94a3b8' }}>
                Price Action & Trade Executions ({params.ticker})
              </h3>
              <PriceChart prices={data.prices} markers={data.markers} />
            </section>

            {/* Equity Curve & Drawdown */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '20px',
                marginBottom: '24px',
              }}
            >
              <div style={{ backgroundColor: '#0f172a', padding: '16px', borderRadius: '8px' }}>
                <h4 style={{ marginBottom: '12px', fontSize: '0.9rem', color: '#94a3b8' }}>
                  Portfolio Equity ($)
                </h4>
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart data={data.equity_curve}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="time" hide />
                    <YAxis domain={['auto', 'auto']} stroke="#64748b" fontSize={12} />
                    <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none' }} />
                    <Area
                      type="monotone"
                      dataKey="equity"
                      stroke="#22c55e"
                      fill="#22c55e33"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div style={{ backgroundColor: '#0f172a', padding: '16px', borderRadius: '8px' }}>
                <h4 style={{ marginBottom: '12px', fontSize: '0.9rem', color: '#94a3b8' }}>
                  Drawdown (%)
                </h4>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
