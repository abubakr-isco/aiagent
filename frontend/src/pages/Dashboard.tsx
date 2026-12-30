import { Link } from "react-router-dom";

import { useConsole } from "../components/Shell";
import { Empty, Section, Side, Status } from "../components/ui";
import { money, pct, price, signed, time, tone } from "../format";
import { PositionsTable } from "./Positions";
import { ru } from "../ru";

export default function Dashboard() {
  const { status } = useConsole();
  if (!status) return null;
  const a = status.account ?? {};
  const cur = a.currency ?? "";
  const day = status.day ?? {};

  return (
    <>
      <div className="ledger" aria-label="Счёт">
        <div><span>Баланс, {cur}</span><strong>{money(a.balance)}</strong></div>
        <div><span>Средства, {cur}</span><strong>{money(a.equity)}</strong></div>
        <div><span>Сегодня, {cur}</span><strong className={tone(day.pnl)}>{signed(day.pnl)}</strong><small>от {money(day.start_equity)}</small></div>
        <div><span>Убыток за день</span><strong className={day.locked ? "neg" : ""}>{pct(day.loss_pct)}</strong><small>{day.locked ? "лимит достигнут, блокировка до завтра" : "от средств на начало дня"}</small></div>
        <div><span>Плавающая просадка</span><strong>{pct(status.floating_drawdown_pct)}</strong></div>
        <div><span>Свободная маржа, {cur}</span><strong>{money(a.margin_free)}</strong><small>{a.kind ? `счёт ${a.login ?? ""}, ${ru(a.kind)}` : ""}</small></div>
      </div>

      {status.strategy && status.strategy.validation_status !== "PASSED" && (
        <p className="caution">
          Стратегия {status.strategy.id} {status.strategy.version} не прошла walk-forward проверку на реальных данных. Реальная торговля закрыта.{" "}
          <Link to="/backtests">Запустить проверку</Link>
        </p>
      )}

      <Section title="Открытые позиции" aside={<Link to="/positions">Все позиции</Link>}>
        <PositionsTable positions={status.positions} currency={cur} />
      </Section>

      <div className="split">
        <Section title="Последние сигналы" aside={<Link to="/signals">Все сигналы</Link>}>
          {status.recent_signals.length === 0 ? (
            <Empty>Сигналов пока нет. Агент записывает сюда каждый сигнал, включая отклонённые.</Empty>
          ) : (
            <table className="table">
              <thead><tr><th>Время</th><th>Символ</th><th>Направление</th><th className="num">Вход</th><th className="num">AI</th><th>Статус</th></tr></thead>
              <tbody>
                {status.recent_signals.map((s) => (
                  <tr key={s.signal_id}>
                    <td>{time(s.created_at)}</td><td>{s.symbol}</td><td><Side side={s.side} /></td>
                    <td className="num">{price(s.entry)}</td><td className="num">{s.ai_score?.toFixed(2) ?? "–"}</td><td><Status value={s.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Section>

        <Section title="Последние сделки" aside={<Link to="/history">История сделок</Link>}>
          {status.recent_trades.length === 0 ? (
            <Empty>Ордеров пока не было.</Empty>
          ) : (
            <table className="table">
              <thead><tr><th>Время</th><th>Символ</th><th>Направление</th><th className="num">Лоты</th><th className="num">Прибыль</th><th>Статус</th></tr></thead>
              <tbody>
                {status.recent_trades.map((t) => (
                  <tr key={t.signal_id}>
                    <td>{time(t.created_at)}</td><td>{t.symbol}</td><td><Side side={t.side} /></td>
                    <td className="num">{t.filled_volume || t.requested_volume}</td>
                    <td className={`num ${tone(t.realized_pnl ?? t.unrealized_pnl)}`}>{signed(t.realized_pnl ?? t.unrealized_pnl)}</td>
                    <td><Status value={t.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Section>
      </div>

      <Section title="Журнал агента" aside={<Link to="/logs">Весь журнал</Link>}>
        <ol className="journal">
          {status.events.map((e, i) => (
            <li key={i} className={`lvl-${e.level.toLowerCase()}`}>
              <time>{time(e.time)}</time>
              <span className="cat">{ru(e.category)}</span>
              <span>{e.message}</span>
            </li>
          ))}
        </ol>
      </Section>
    </>
  );
}
