import { createContext, ReactNode, useContext, useState } from "react";
import { NavLink } from "react-router-dom";

import { post, type Session, type Status } from "../api";
import { ago } from "../format";
import { usePoll } from "../hooks";
import { Confirm } from "./ui";
import { capital, ru } from "../ru";

interface Ctx {
  session: Session;
  status: Status | null;
  statusError: string | null;
  reloadStatus: () => void;
  can: (role: "operator" | "admin") => boolean;
}

const ConsoleContext = createContext<Ctx | null>(null);

export function useConsole(): Ctx {
  const ctx = useContext(ConsoleContext);
  if (!ctx) throw new Error("useConsole outside Shell");
  return ctx;
}

const NAV = [
  ["/", "Обзор"],
  ["/market", "Анализ рынка"],
  ["/signals", "Сигналы"],
  ["/positions", "Открытые позиции"],
  ["/history", "История сделок"],
  ["/risk", "Управление риском"],
  ["/strategy", "Настройки стратегии"],
  ["/backtests", "Бэктесты"],
  ["/logs", "Системный журнал"],
  ["/connection", "Подключение"],
] as const;

const COMMAND_TEXT: Record<string, string> = {
  start: "Запуск", pause: "Пауза", stop: "Остановка", emergency_stop: "Аварийная остановка",
};

const RANK = { viewer: 0, operator: 1, admin: 2 };

const MODE_TEXT: Record<string, string> = {
  ANALYSIS: "Только анализ. Ордера не отправляются.",
  DEMO: "Торговля на проверенном демо-счёте.",
  LIVE: "Торговля на реальные деньги.",
};

function SafetyStrip({ status, error, can, onCommand }: { status: Status | null; error: string | null; can: Ctx["can"]; onCommand: (c: string) => void }) {
  if (!status) {
    return <div className="strip strip-unknown"><span>{error ?? "Загружаем состояние агента…"}</span></div>;
  }
  const mode = status.kill_switch ? "EMERGENCY" : status.mode;
  const trading = status.blocked_reasons.length === 0;
  return (
    <div className={`strip strip-${mode.toLowerCase()}`} role="status" aria-live="polite">
      <div className="strip-mode">
        <strong>{status.kill_switch ? "Аварийная остановка" : capital(ru(status.mode))}</strong>
        <span>{status.kill_switch ? "Аварийный стоп включён. Новые сделки заблокированы." : MODE_TEXT[status.mode]}</span>
      </div>
      <dl className="strip-facts">
        <div><dt>Агент</dt><dd>{status.runner_alive ? (status.state === "RUNNING" ? "работает" : ru(status.state)) : "не запущен"}</dd></div>
        <div>
          <dt>Терминал</dt>
          <dd className={status.connected ? "" : "neg"}>{status.connected ? (status.is_mock ? "симуляция" : "подключён") : "нет связи"}</dd>
        </div>
        <div><dt>Обновлено</dt><dd>{ago(status.heartbeat_at)}</dd></div>
        <div><dt>Сделки</dt><dd className={trading ? "pos" : ""}>{trading ? "разрешены" : "запрещены"}</dd></div>
      </dl>
      {can("operator") && (
        <div className="strip-actions">
          <button className="btn" onClick={() => onCommand("start")} disabled={status.kill_switch || status.state === "RUNNING"}>Старт</button>
          <button className="btn" onClick={() => onCommand("pause")} disabled={status.kill_switch || status.state === "PAUSED"}>Пауза</button>
          <button className="btn" onClick={() => onCommand("stop")} disabled={status.state === "STOPPED"}>Стоп</button>
          <button className="btn btn-emergency" onClick={() => onCommand("emergency_stop")} disabled={status.kill_switch}>Аварийный стоп</button>
        </div>
      )}
    </div>
  );
}

export function Shell({ session, onLogout, children }: { session: Session; onLogout: () => void; children: ReactNode }) {
  const { data: status, error, reload } = usePoll<Status>("/status/", 3000);
  const [pending, setPending] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const can = (role: "operator" | "admin") => RANK[session.role] >= RANK[role];

  async function send(command: string, extra: Record<string, unknown> = {}) {
    await post("/control/command/", { command, ...extra });
    setNotice(`Команда «${COMMAND_TEXT[command] ?? command}» отправлена. Агент выполнит её в следующем цикле.`);
    reload();
  }

  return (
    <ConsoleContext.Provider value={{ session, status, statusError: error, reloadStatus: reload, can }}>
      <div className="app">
        <aside className="sidebar">
          <div className="brand">Торговый агент</div>
          <nav aria-label="Разделы">
            {NAV.map(([to, label]) => (
              <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => (isActive ? "active" : "")}>{label}</NavLink>
            ))}
          </nav>
          <div className="whoami">
            <span>{session.username}</span>
            <span className="role">{ru(session.role)}</span>
            <button className="link" onClick={onLogout}>Выйти</button>
          </div>
        </aside>
        <main className="main">
          <SafetyStrip status={status} error={error} can={can} onCommand={(c) => (c === "emergency_stop" ? setPending(c) : send(c).catch((e) => setNotice(e.message)))} />
          {status?.blocked_reasons?.length ? (
            <p className="blocked">Торговля заблокирована: {status.blocked_reasons.map(ru).join(", ")}.</p>
          ) : null}
          {notice && <p className="notice" onClick={() => setNotice(null)}>{notice}</p>}
          <div className="content">{children}</div>
        </main>
      </div>
      {pending === "emergency_stop" && (
        <Confirm
          danger
          title="Остановить все новые сделки?"
          body={<p>Аварийный стоп блокирует все новые ордера и отменяет отложенные ордера агента. Открытые позиции останутся открытыми со своими стоп-лоссами. Снять его может только администратор.</p>}
          confirmLabel="Включить аварийный стоп"
          onConfirm={() => send("emergency_stop", { reason: `dashboard (${session.username})` })}
          onClose={() => setPending(null)}
        />
      )}
    </ConsoleContext.Provider>
  );
}
