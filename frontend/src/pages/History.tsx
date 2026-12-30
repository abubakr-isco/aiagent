import { useState } from "react";

import type { Metrics, Paged, TradeRow } from "../api";
import { Empty, ErrorNote, Section, Side, Status } from "../components/ui";
import { money, price, signed, time, tone } from "../format";
import { usePoll } from "../hooks";
import { ru } from "../ru";

export function MetricsRow({ m, currency = "" }: { m: Metrics | null | undefined; currency?: string }) {
  if (!m) return null;
  return (
    <div className="ledger ledger-small">
      <div><span>Сделки</span><strong>{m.trades}</strong></div>
      <div><span>Доля прибыльных</span><strong>{m.win_rate.toFixed(1)}%</strong></div>
      <div><span>Профит-фактор</span><strong>{m.profit_factor === null ? "–" : m.profit_factor.toFixed(2)}</strong></div>
      <div><span>Матожидание</span><strong className={tone(m.expectancy)}>{signed(m.expectancy)} {currency}</strong><small>{m.expectancy_r === null ? "" : `${signed(m.expectancy_r, 2)} R`}</small></div>
      <div><span>Средняя прибыль / убыток</span><strong>{money(m.avg_win)} / {money(m.avg_loss)}</strong></div>
      <div><span>Макс. просадка</span><strong>{money(m.max_drawdown)}</strong><small>{m.max_drawdown_pct === null ? "" : `${m.max_drawdown_pct.toFixed(2)}%`}</small></div>
      <div><span>Чистый результат</span><strong className={tone(m.net_profit)}>{signed(m.net_profit)}</strong><small>издержки {money(m.total_costs)}</small></div>
    </div>
  );
}

interface Report {
  source: string;
  overall: Metrics;
  groups?: Record<string, Metrics>;
}

export default function History() {
  const [source, setSource] = useState<"DEMO" | "LIVE">("DEMO");
  const [groupBy, setGroupBy] = useState<"symbol" | "strategy">("symbol");
  const trades = usePoll<Paged<TradeRow>>(`/trades/?source=${source}&limit=200`, 8000);
  const report = usePoll<Report>(`/analytics/report/?source=${source}&group_by=${groupBy}`, 15000);

  return (
    <>
      <div className="tabs" role="tablist" aria-label="Тип счёта">
        {(["DEMO", "LIVE"] as const).map((s) => (
          <button key={s} role="tab" aria-selected={source === s} className={source === s ? "active" : ""} onClick={() => setSource(s)}>
            {s === "DEMO" ? "Демо-счёт" : "Реальный счёт"}
          </button>
        ))}
      </div>
      <Section title="Результаты" aside={
        <select value={groupBy} onChange={(e) => setGroupBy(e.target.value as "symbol" | "strategy")} aria-label="Группировка">
          <option value="symbol">По символам</option><option value="strategy">По стратегиям</option>
        </select>
      }>
        <p className="muted">Только закрытые сделки. Демо, реальный счёт и бэктесты всегда считаются отдельно.</p>
        <ErrorNote error={report.error} />
        <MetricsRow m={report.data?.overall} />
        {report.data?.groups && Object.keys(report.data.groups).length > 0 && (
          <table className="table table-compact">
            <thead><tr><th>{groupBy === "symbol" ? "Символ" : "Стратегия"}</th><th className="num">Сделки</th><th className="num">Доля прибыльных</th><th className="num">Профит-фактор</th><th className="num">Матожидание, R</th><th className="num">Итог</th></tr></thead>
            <tbody>
              {Object.entries(report.data.groups).map(([k, m]) => (
                <tr key={k}><td>{k}</td><td className="num">{m.trades}</td><td className="num">{m.win_rate.toFixed(1)}%</td>
                  <td className="num">{m.profit_factor?.toFixed(2) ?? "–"}</td><td className="num">{m.expectancy_r?.toFixed(2) ?? "–"}</td>
                  <td className={`num ${tone(m.net_profit)}`}>{signed(m.net_profit)}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>
      <Section title="Ордера и сделки">
        <ErrorNote error={trades.error} />
        {trades.data?.results.length === 0 && <Empty>{source === "DEMO" ? "На демо-счёте" : "На реальном счёте"} ордеров пока нет.</Empty>}
        {trades.data && trades.data.results.length > 0 && (
          <div className="scroll-x">
            <table className="table">
              <thead>
                <tr><th>Создан</th><th>Символ</th><th>Направление</th><th className="num">Лоты</th><th className="num">Вход</th><th className="num">Выход</th>
                  <th className="num">Комиссия + своп</th><th className="num">Прибыль</th><th>Причина выхода</th><th>Статус</th></tr>
              </thead>
              <tbody>
                {trades.data.results.map((t) => (
                  <tr key={t.signal_id} title={t.message}>
                    <td>{time(t.created_at)}</td><td>{t.symbol}</td><td><Side side={t.side} /></td>
                    <td className="num">{t.filled_volume || t.requested_volume}</td><td className="num">{price(t.fill_price)}</td><td className="num">{price(t.exit_price)}</td>
                    <td className="num">{money(t.commission + t.swap)}</td>
                    <td className={`num ${tone(t.realized_pnl ?? t.unrealized_pnl)}`}>{signed(t.realized_pnl ?? t.unrealized_pnl)}{t.realized_pnl === null && t.unrealized_pnl !== null ? " (открыта)" : ""}</td>
                    <td>{ru(t.close_reason) || (t.status === "REJECTED" ? t.message : "–")}</td><td><Status value={t.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>
    </>
  );
}
