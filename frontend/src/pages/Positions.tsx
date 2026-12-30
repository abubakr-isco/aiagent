import { useState } from "react";

import { post, type PositionRow } from "../api";
import { useConsole } from "../components/Shell";
import { Confirm, Empty, Section, Side } from "../components/ui";
import { price, signed, time, tone } from "../format";

export function PositionsTable({ positions, currency }: { positions: PositionRow[]; currency: string }) {
  if (!positions.length) return <Empty>На счёте нет открытых позиций.</Empty>;
  return (
    <div className="scroll-x">
      <table className="table">
        <thead>
          <tr>
            <th>Тикет</th><th>Символ</th><th>Направление</th><th className="num">Лоты</th><th className="num">Открытие</th><th className="num">Сейчас</th>
            <th className="num">Стоп-лосс</th><th className="num">Тейк-профит</th><th className="num">Прибыль {currency}</th><th>Кто открыл</th><th>Время</th>
          </tr>
        </thead>
        <tbody>
          {positions.map((p) => (
            <tr key={p.ticket}>
              <td>{p.ticket}</td><td>{p.symbol}</td><td><Side side={p.side} /></td><td className="num">{p.volume}</td>
              <td className="num">{price(p.price_open)}</td><td className="num">{price(p.price_current)}</td>
              <td className={`num ${p.sl ? "" : "neg"}`}>{p.sl ? price(p.sl) : "нет"}</td><td className="num">{price(p.tp)}</td>
              <td className={`num ${tone(p.profit + p.swap)}`}>{signed(p.profit + p.swap)}</td>
              <td>{p.agent ? "Агент" : "Вручную"}</td><td>{time(p.time)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Positions() {
  const { status, can, reloadStatus } = useConsole();
  const [confirming, setConfirming] = useState(false);
  if (!status) return null;
  const agentCount = status.positions.filter((p) => p.agent).length;

  return (
    <>
      <Section
        title="Открытые позиции"
        aside={can("admin") && agentCount > 0 ? <button className="btn btn-danger-outline" onClick={() => setConfirming(true)}>Закрыть позиции агента</button> : null}
      >
        <p className="muted">Данные из терминала обновляются каждый цикл. Ручные позиции агент не трогает, но учитывает их в лимитах риска.</p>
        <PositionsTable positions={status.positions} currency={status.account?.currency ?? ""} />
      </Section>
      <Section title="Отложенные ордера">
        {status.orders.length === 0 ? <Empty>Отложенных ордеров нет.</Empty> : (
          <table className="table">
            <thead><tr><th>Тикет</th><th>Символ</th><th className="num">Лоты</th><th className="num">Цена</th><th>Кто открыл</th></tr></thead>
            <tbody>
              {status.orders.map((o) => (
                <tr key={o.ticket}><td>{o.ticket}</td><td>{o.symbol}</td><td className="num">{o.volume}</td><td className="num">{price(o.price)}</td><td>{o.agent ? "Агент" : "Вручную"}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>
      {confirming && (
        <Confirm
          danger
          title={`Закрыть позиции агента по рынку (${agentCount})?`}
          body={<p>Текущая прибыль или убыток будут зафиксированы. Ручные позиции не изменятся.</p>}
          phrase="CLOSE AGENT POSITIONS"
          confirmLabel="Закрыть позиции"
          onConfirm={async ({ phrase }) => {
            await post("/control/command/", { command: "close_agent_positions", confirm: phrase });
            reloadStatus();
          }}
          onClose={() => setConfirming(false)}
        />
      )}
    </>
  );
}
