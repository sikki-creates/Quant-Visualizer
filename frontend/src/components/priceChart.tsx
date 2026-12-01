import React, { useEffect, useRef } from 'react';
import {
    createChart,
    CandlestickSeries,
    createSeriesMarkers,
    type IChartApi,
    type SeriesMarker,
    type Time,
} from 'lightweight-charts';
import type { PriceBar, ChartMarker } from '../types/backtest';

interface PriceChartProps {
    prices: PriceBar[];
    markers: ChartMarker[];
}

export const PriceChart: React.FC<PriceChartProps> = ({ prices, markers }) => {
    const chartContainerRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        const container = chartContainerRef.current;
        if (!container || prices.length === 0) return;

        const chart: IChartApi = createChart(container, {
            width: container.clientWidth,
            height: 380,
            layout: {
                background: { color: '#0f172a' },
                textColor: '#cbd5e1',
            },
            grid: {
                vertLines: { color: '#1e293b' },
                horzLines: { color: '#1e293b' },
            },
            timeScale: { borderColor: '#334155' },
        });

        const candleSeries = chart.addSeries(CandlestickSeries, {
            upColor: '#22c55e',
            downColor: '#ef4444',
            borderVisible: false,
            wickUpColor: '#22c55e',
            wickDownColor: '#ef4444',
        });

        candleSeries.setData(
            prices.map((bar) => ({
                time: bar.time as Time,
                open: bar.open,
                high: bar.high,
                low: bar.low,
                close: bar.close,
            }))
        );

        if (markers.length > 0) {
            const formattedMarkers: SeriesMarker<Time>[] = markers.map((m) => ({
                time: m.time as Time,
                position: m.position,
                color: m.color,
                shape: m.shape,
                text: m.text,
            }));
            createSeriesMarkers(candleSeries, formattedMarkers);
        }

        chart.timeScale().fitContent();

        const handleResize = () => {
            if (chartContainerRef.current) {
                chart.applyOptions({ width: chartContainerRef.current.clientWidth });
            }
        };

        window.addEventListener('resize', handleResize);
        return () => {
            window.removeEventListener('resize', handleResize);
            chart.remove();
        };
    }, [prices, markers]);

    return (
        <div
            ref={chartContainerRef}
            style={{ width: '100%', borderRadius: '8px', overflow: 'hidden' }}
        />
    );
};
