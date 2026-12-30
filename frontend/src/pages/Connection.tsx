import { useState } from "react";

import { post, put } from "../api";
import { FieldSpec, SettingsForm } from "../components/SettingsForm";
import { useConsole } from "../components/Shell";
import { Symbols } from "../components/Symbols";
import { Confirm, ErrorNote, Section } from "../components/ui";
import { ago, money } from "../format";
import { usePoll } from "../hooks";
import { ru } from "../ru";

interface ConnectionPayload {
  settings: Record<string, unknown>;
  status: { runner_alive: boolean; connected: boolean; gateway: string; account: Record<string, unknown> | null; heartbeat_at: string | null; last_error: string };
  secrets_configured: Record<string, boolean>;
}

const FIELDS: FieldSpec[] = [
  { key: "gateway", label: "Доступ к терминалу", type: "select", options: ["mock", "mt5", "remote"], hint: "mock – симуляция терминала; mt5 – нужен Windows; remote – мост на компьютере с Windows. После изменения перезапустите процесс агента." },
  { key: "bridge_url", label: "Адрес моста", type: "text", hint: "Адрес моста https:// или http://127.0.0.1 через SSH- или VPN-туннель." },
  { key: "loop_interval_s", label: "Интервал цикла, секунд", type: "number" },
  { key: "bars_per_timeframe", label: "Свечей на таймфрейм", type: "number", step: 1 },
  { key: "ai_min_quality", label: "Мин. оценка качества AI, от 0 до 1", type: "number" },
];

const MODES = [
  { mode: "ANALYSIS", title: "Анализ", text: "Анализирует и записывает сигналы. Ордера не отправляет." },
  { mode: "DEMO", title: "Демо", text: "Торгует, только если терминал сообщает о демо-счёте." },
  { mode: "LIVE", title: "Реальная торговля", text: "Реальные деньги. Нужны разрешение на сервере, проверенная стратегия, реальный счёт, ваш пароль и подтверждение фразой." },
] as const;

export default function Connection() {
  const { can, status } = useConsole();
  const { data, error, reload } = usePoll<ConnectionPayload>("/connection/", 5000);
  const [confirm, setConfirm] = useState<"DEMO" | "LIVE" | "ANALYSIS" | null>(null);
  const acct = data?.status.account;

  return (
    <>
      <ErrorNote error={error} />
      {data && (
        <Section title="Терминал">
          <dl className="facts">
            <div><dt>Процесс агента</dt><dd className={data.status.runner_alive ? "" : "neg"}>{data.status.runner_alive ? `работает, обновлено ${ago(data.status.heartbeat_at)}` : "не запущен"}</dd></div>
            <div><dt>Шлюз</dt><dd>{data.status.gateway || "–"}{data.status.gateway === "mock" ? ", симуляция терминала, не настоящий MT5" : ""}</dd></div>
            <div><dt>Связь</dt><dd className={data.status.connected ? "pos" : "neg"}>{data.status.connected ? "есть" : "нет"}</dd></div>
            <div><dt>Счёт</dt><dd>{acct ? `${String(acct.login)}, сервер ${String(acct.server)}, ${ru(String(acct.kind))}, средства ${money(Number(acct.equity))} ${String(acct.currency)}` : "–"}</dd></div>
            {data.status.last_error && <div><dt>Последняя ошибка</dt><dd className="neg">{data.status.last_error}</dd></div>}
          </dl>
          <h3 className="sub">Данные для входа</h3>
          <p className="muted">
            Логин, пароль и токен моста берутся из переменных окружения на сервере. Панель их не показывает и не хранит.
          </p>
          <ul className="secrets">
            {Object.entries(data.secrets_configured).map(([k, v]) => <li key={k} className={v ? "ok" : ""}>{k}: {v ? "задано" : "не задано"}</li>)}
          </ul>
        </Section>
      )}

      <Section title="Режим торговли">
        <div className="modes" role="radiogroup" aria-label="Режим торговли">
          {MODES.map((m) => {
            const active = status?.mode === m.mode;
            const disabled = !can("admin") || active || (m.mode === "LIVE" && !status?.allow_live_env);
            return (
              <button key={m.mode} role="radio" aria-checked={active} className={`mode mode-${m.mode.toLowerCase()} ${active ? "active" : ""}`} disabled={disabled} onClick={() => setConfirm(m.mode)}>
                <strong>{m.title}{active ? ", сейчас" : ""}</strong>
                <span>{m.text}</span>
                {m.mode === "LIVE" && !status?.allow_live_env && <small>Отключено на этом сервере (ALLOW_LIVE_TRADING выключен).</small>}
              </button>
            );
          })}
        </div>
        <p className="muted small">При смене режима агент встаёт на паузу. Чтобы разрешить новые сделки, нажмите «Старт».</p>
      </Section>

      <Section title="Символы">
        <p className="muted">Используйте точные названия из «Обзора рынка» терминала. Изменения применятся в следующем цикле.</p>
        <Symbols editable={can("admin")} />
      </Section>

      {data && (
        <Section title="Настройки подключения">
          <SettingsForm fields={FIELDS} values={data.settings} editable={can("admin")} onSave={async (changed) => { await put("/connection/", changed); await reload(); }} />
        </Section>
      )}

      {confirm && (
        <Confirm
          danger={confirm === "LIVE"}
          title={confirm === "LIVE" ? "Включить торговлю на реальные деньги?" : `Включить режим «${ru(confirm)}»?`}
          body={confirm === "LIVE"
            ? <p>Агент сможет открывать реальные позиции в пределах лимитов риска. Убытки будут настоящими. Перед включением сервер проверит тип счёта, проверку стратегии и ваш пароль.</p>
            : <p>{MODES.find((m) => m.mode === confirm)?.text}</p>}
          phrase={confirm === "LIVE" ? "ENABLE LIVE TRADING" : undefined}
          password={confirm === "LIVE"}
          confirmLabel={confirm === "LIVE" ? "Включить реальную торговлю" : `Включить режим «${ru(confirm)}»`}
          onConfirm={async ({ phrase, password }) => { await post("/control/mode/", { mode: confirm, confirm: phrase, password }); }}
          onClose={() => setConfirm(null)}
        />
      )}
    </>
  );
}
