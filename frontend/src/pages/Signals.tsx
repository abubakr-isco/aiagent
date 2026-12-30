import { Fragment, useState } from "react";

import type { Paged, SignalRow } from "../api";
import { Checks, Empty, ErrorNote, Section, Side, Status } from "../components/ui";
import { money, pct, price, time } from "../format";
import { usePoll } from "../hooks";
import { capital, ru } from "../ru";

const STATUSES = ["", "EXECUTED", "RISK_REJECTED", "AI_REJECTED", "BLOCKED", "ANALYSIS_ONLY", "EXEC_REJECTED", "UNKNOWN"];

function Detail({ s }: { s: SignalRow }) {
  return (
    <div className="detail">
      <p>{s.note}</p>
      <div className="detail-grid">
        <Checks title="Правила стратегии" checks={s.checks} />
        <div className="checks">
          <h4>Оценка AI: {s.ai?.score?.toFixed(2)} ({s.ai?.model_version}), режим рынка: {ru(s.ai?.regime ?? "–")}</h4>
          <ul>
            {s.ai?.reasons_for?.map((r, i) => <li key={`f${i}`} className="ok"><span className="mark">✓</span><span className="check-detail">{r}</span></li>)}
            {s.ai?.reasons_against?.map((r, i) => <li key={`a${i}`} className="fail"><span className="mark">✕</span><span className="check-detail">{r}</span></li>)}
          </ul>
        </div>
        {s.risk && <Checks title={`Риск-менеджер: ${s.risk.approved ? "одобрено" : "отклонено"}`} checks={s.risk.checks} />}
      </div>
      <p className="muted small">Сигнал {s.signal_id}, стратегия {s.strategy_id} {s.strategy_version}, режим: {ru(s.mode)}</p>
    </div>
  );
}

export default function Signals() {
  const [symbol, setSymbol] = useState("");
  const [status, setStatus] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const q = new URLSearchParams({ limit: "100", ...(symbol && { symbol }), ...(status && { status }) });
  const { data, error } = usePoll<Paged<SignalRow>>(`/signals/?${q}`, 5000);

  return (
    <Section
      title="Сигналы"
      aside={
        <div className="filters">
          <input placeholder="Символ" value={symbol} onChange={(e) => setSymbol(e.target.value.toUpperCase())} aria-label="Фильтр по символу" />
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Фильтр по статусу">
            {STATUSES.map((s) => <option key={s} value={s}>{s ? capital(ru(s)) : "Любой статус"}</option>)}
          </select>
        </div>
      }
    >
      <ErrorNote error={error} />
      {data?.results.length === 0 && <Empty>Нет сигналов по этим фильтрам.</Empty>}
      {data && data.results.length > 0 && (
        <div className="scroll-x">
          <table className="table">
            <thead>
              <tr>
                <th>Время</th><th>Символ</th><th>Направление</th><th>ТФ</th><th className="num">Вход</th><th className="num">Стоп-лосс</th>
                <th className="num">Тейк-профит</th><th className="num">RR</th><th className="num">Риск</th><th className="num">AI</th><th>Статус</th>
              </tr>
            </thead>
            <tbody>
              {data.results.map((s) => (
                <Fragment key={s.signal_id}>
                  <tr className="clickable" onClick={() => setOpen(open === s.signal_id ? null : s.signal_id)}
                      tabIndex={0} onKeyDown={(e) => e.key === "Enter" && setOpen(open === s.signal_id ? null : s.signal_id)} aria-expanded={open === s.signal_id}>
                    <td>{time(s.created_at)}</td><td>{s.symbol}</td><td><Side side={s.side} /></td><td>{s.timeframe}</td>
                    <td className="num">{price(s.entry)}</td><td className="num">{price(s.stop_loss)}</td><td className="num">{price(s.take_profit)}</td>
                    <td className="num">{s.rr.toFixed(2)}</td>
                    <td className="num">{s.risk_money ? `${money(s.risk_money)} (${pct(s.risk_pct)})` : "–"}</td>
                    <td className="num">{s.ai_score?.toFixed(2) ?? "–"}</td><td><Status value={s.status} /></td>
                  </tr>
                  {open === s.signal_id && (
                    <tr className="detail-row"><td colSpan={11}><Detail s={s} /></td></tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Section>
  );
}
