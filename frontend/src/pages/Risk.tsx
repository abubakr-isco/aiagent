import { put } from "../api";
import { FieldSpec, SettingsForm } from "../components/SettingsForm";
import { useConsole } from "../components/Shell";
import { Empty, ErrorNote, Section } from "../components/ui";
import { money } from "../format";
import { usePoll } from "../hooks";

const FIELDS: FieldSpec[] = [
  { key: "risk_per_trade_pct", label: "Риск на сделку, % от средств", type: "number", hint: "Объём считается по расстоянию до стопа так, чтобы плановый убыток по стопу не превышал это значение." },
  { key: "max_total_open_risk_pct", label: "Суммарный открытый риск, % от средств", type: "number" },
  { key: "daily_loss_limit_pct", label: "Дневной лимит убытка, % от средств на начало дня", type: "number", hint: "Включает плавающий результат, комиссию и своп. При достижении новых сделок не будет до следующего торгового дня." },
  { key: "daily_limit_includes_open_risk", label: "Учитывать открытые стопы в дневном лимите", type: "boolean", hint: "Отклонять сделку, если срабатывание всех стопов может превысить дневной лимит." },
  { key: "max_open_positions", label: "Макс. открытых позиций", type: "number", step: 1 },
  { key: "min_rr", label: "Мин. прибыль к риску", type: "number" },
  { key: "max_spread_atr_ratio", label: "Макс. спред, доля ATR", type: "number" },
  { key: "spread_anomaly_factor", label: "Аномальный спред, раз к медиане", type: "number" },
  { key: "max_quote_age_s", label: "Котировка устарела через, секунд", type: "number" },
  { key: "max_margin_usage_pct", label: "Макс. использование маржи, % от средств", type: "number" },
  { key: "min_margin_level_pct", label: "Мин. уровень маржи после сделки, %", type: "number" },
  { key: "risk_calc_tolerance_pct", label: "Допуск перепроверки риска, %", type: "number", hint: "Если order_calc_profit и стоимость тика расходятся сильнее, сделка отклоняется." },
  { key: "block_if_foreign_position_without_sl", label: "Блокировать, если у ручной позиции нет стоп-лосса", type: "boolean" },
  { key: "trading_day_utc_offset_hours", label: "Сдвиг торгового дня от UTC, часов", type: "number", step: 1 },
];

interface DayRow { day: string; start_equity: number; locked: boolean; locked_reason: string }

export default function Risk() {
  const { can } = useConsole();
  const settings = usePoll<Record<string, unknown>>("/risk/settings/", 0);
  const days = usePoll<DayRow[]>("/risk/state/", 15000);

  return (
    <>
      <Section title="Лимиты риска">
        <p className="muted">
          Каждый ордер сначала проходит эти проверки. Сетки, усреднение и мартингейл невозможны: одна позиция на символ,
          а процент риска нельзя повысить сразу после убыточной сделки. AI не может менять эти значения.
        </p>
        <ErrorNote error={settings.error} />
        {settings.data && (
          <SettingsForm
            fields={FIELDS}
            values={settings.data}
            editable={can("admin")}
            onSave={async (changed) => {
              await put("/risk/settings/", changed);
              await settings.reload();
            }}
          />
        )}
        {settings.data?.updated_by ? <p className="muted small">Последнее изменение: {String(settings.data.updated_by)}.</p> : null}
      </Section>
      <Section title="Торговые дни">
        {days.data?.length === 0 && <Empty>Торговых дней пока нет.</Empty>}
        {days.data && days.data.length > 0 && (
          <table className="table table-compact">
            <thead><tr><th>День</th><th className="num">Средства на начало</th><th>Дневной лимит</th></tr></thead>
            <tbody>
              {days.data.map((d) => (
                <tr key={d.day}><td>{d.day}</td><td className="num">{money(d.start_equity)}</td><td className={d.locked ? "neg" : ""}>{d.locked ? d.locked_reason : "не достигнут"}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </Section>
    </>
  );
}
