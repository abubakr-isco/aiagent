import { useState } from "react";

import type { EventRow, Paged } from "../api";
import { useConsole } from "../components/Shell";
import { Empty, ErrorNote, Section } from "../components/ui";
import { time } from "../format";
import { usePoll } from "../hooks";
import { ru } from "../ru";

interface AuditRow { id: number; time: string; actor_name: string; action: string; target: string; before: unknown; after: unknown; ip: string | null }

export default function Logs() {
  const { can } = useConsole();
  const [level, setLevel] = useState("");
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const q = new URLSearchParams({ limit: "200", ...(level && { level }), ...(category && { category }), ...(search && { search }) });
  const events = usePoll<Paged<EventRow>>(`/events/?${q}`, 5000);
  const audit = usePoll<Paged<AuditRow>>(can("admin") ? "/audit/?limit=100" : null, 15000);

  return (
    <>
      <Section title="События агента" aside={
        <div className="filters">
          <select value={level} onChange={(e) => setLevel(e.target.value)} aria-label="Уровень">
            <option value="">Все уровни</option><option value="WARNING,ERROR,CRITICAL">Предупреждения и ошибки</option><option value="ERROR,CRITICAL">Только ошибки</option><option value="CRITICAL">Критические</option>
          </select>
          <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Категория">
            <option value="">Все категории</option>
            {["agent", "execution", "risk", "positions", "connection", "command"].map((c) => <option key={c} value={c}>{ru(c)}</option>)}
          </select>
          <input placeholder="Поиск" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Поиск по сообщениям" />
        </div>
      }>
        <ErrorNote error={events.error} />
        {events.data?.results.length === 0 && <Empty>Подходящих событий нет.</Empty>}
        <ol className="journal">
          {events.data?.results.map((e) => (
            <li key={e.id} className={`lvl-${e.level.toLowerCase()}`}>
              <time>{time(e.time)}</time><span className="cat">{ru(e.category)}</span><span>{e.message}</span>
            </li>
          ))}
        </ol>
      </Section>
      {can("admin") && (
        <Section title="Журнал действий">
          <p className="muted">Все команды, смены режима и изменения настроек с указанием, кто их сделал.</p>
          <div className="scroll-x">
            <table className="table table-compact">
              <thead><tr><th>Время</th><th>Пользователь</th><th>Действие</th><th>Объект</th><th>Изменение</th><th>IP</th></tr></thead>
              <tbody>
                {audit.data?.results.map((a) => (
                  <tr key={a.id}>
                    <td>{time(a.time)}</td><td>{a.actor_name}</td><td>{a.action}</td><td>{a.target}</td>
                    <td className="wrap small">{a.before ? `${JSON.stringify(a.before)} → ` : ""}{a.after ? JSON.stringify(a.after) : ""}</td><td>{a.ip ?? "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}
    </>
  );
}
