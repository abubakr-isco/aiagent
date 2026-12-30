import { patch, type Paged } from "../api";
import { FieldSpec, SettingsForm } from "../components/SettingsForm";
import { useConsole } from "../components/Shell";
import { ErrorNote, Section, Status } from "../components/ui";
import { usePoll } from "../hooks";

interface StrategyRow {
  id: number;
  strategy_id: string;
  version: string;
  params: Record<string, unknown>;
  enabled: boolean;
  validation_status: string;
  validation_run: number | null;
  updated_by: string | null;
}

const TF = ["M5", "M15", "M30", "H1", "H4"];
const FIELDS: FieldSpec[] = [
  { key: "trend_tf", label: "Таймфрейм тренда", type: "select", options: TF },
  { key: "entry_tf", label: "Таймфрейм входа", type: "select", options: TF },
  { key: "context_tf", label: "Таймфрейм контекста", type: "select", options: TF },
  { key: "pullback_ema", label: "Откат к", type: "select", options: ["fast", "mid"], hint: "fast – EMA 20, mid – EMA 50" },
  { key: "pullback_lookback", label: "Окно отката, свечей", type: "number", step: 1 },
  { key: "pullback_tolerance_atr", label: "Допуск касания, ATR", type: "number" },
  { key: "max_pullback_depth_atr", label: "Макс. глубина за EMA 50, ATR", type: "number" },
  { key: "rsi_long_min", label: "RSI для покупок, от", type: "number" },
  { key: "rsi_long_max", label: "RSI для покупок, до", type: "number" },
  { key: "rsi_short_min", label: "RSI для продаж, от", type: "number" },
  { key: "rsi_short_max", label: "RSI для продаж, до", type: "number" },
  { key: "require_macd_confirmation", label: "Требовать подтверждение MACD", type: "boolean" },
  { key: "sl_atr_buffer", label: "Запас стопа за экстремумом, ATR", type: "number" },
  { key: "min_sl_atr", label: "Мин. расстояние до стопа, ATR", type: "number" },
  { key: "max_sl_atr", label: "Макс. расстояние до стопа, ATR", type: "number" },
  { key: "rr_target", label: "Тейк-профит, R", type: "number" },
  { key: "min_room_rr", label: "Место до следующего уровня, R", type: "number" },
  { key: "use_context_filter", label: "Не торговать против тренда контекста", type: "boolean" },
  { key: "block_high_volatility", label: "Не торговать при экстремальной волатильности", type: "boolean" },
  { key: "session_start_utc", label: "Начало сессии, час UTC", type: "number", step: 1 },
  { key: "session_end_utc", label: "Конец сессии, час UTC", type: "number", step: 1 },
  { key: "max_spread_atr_ratio", label: "Макс. спред, доля ATR", type: "number" },
  { key: "exit_on_trend_flip", label: "Выходить при развороте тренда", type: "boolean" },
  { key: "max_hold_bars", label: "Макс. удержание, свечей входа", type: "number", step: 1 },
  { key: "breakeven_at_r", label: "Стоп в безубыток при, R (0 – выкл.)", type: "number" },
];

export default function Strategy() {
  const { can } = useConsole();
  const { data, error, reload } = usePoll<Paged<StrategyRow>>("/strategies/", 0);
  return (
    <>
      <ErrorNote error={error} />
      {data?.results.map((s) => (
        <Section key={s.id} title={`${s.strategy_id} ${s.version}`} aside={<Status value={s.validation_status} />}>
          <p className="muted">
            Таймфрейм тренда: {String(s.params.trend_tf)}, входа: {String(s.params.entry_tf)}. Прибыльность не доказана: для реальной торговли
            стратегия должна пройти walk-forward тест на реальных данных брокера.
          </p>
          <SettingsForm
            fields={FIELDS}
            values={s.params}
            editable={can("admin")}
            warning="Изменение параметров сбросит проверку стратегии. Перед реальной торговлей запустите новый walk-forward тест."
            onSave={async (changed) => {
              await patch(`/strategies/${s.id}/`, { params: changed });
              await reload();
            }}
          />
        </Section>
      ))}
    </>
  );
}
