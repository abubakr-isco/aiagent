// Russian labels for codes and fixed phrases that come from the backend.
// Anything not listed is shown as received, so a new code never disappears from the screen.

const LABELS: Record<string, string> = {
  // agent state, account kinds, roles
  STOPPED: "остановлен", RUNNING: "выполняется", PAUSED: "на паузе", EMERGENCY_STOP: "аварийная остановка",
  DEMO: "демо", REAL: "реальный", CONTEST: "конкурсный", LIVE: "реальная торговля", ANALYSIS: "анализ",
  viewer: "наблюдатель", operator: "оператор", admin: "администратор",
  // signals and orders
  EXECUTED: "исполнен", FILLED: "исполнен", PARTIALLY_FILLED: "исполнен частично", CLOSED: "закрыт",
  ANALYSIS_ONLY: "только анализ", BLOCKED: "заблокирован", AI_REJECTED: "отклонён: AI", RISK_REJECTED: "отклонён: риск",
  EXEC_REJECTED: "отклонён: ордер", REJECTED: "отклонён", FAILED: "не прошёл", UNKNOWN: "неизвестно",
  DUPLICATE: "повтор", PENDING_SUBMIT: "готовится к отправке", SUBMITTED: "отправлен",
  // backtests and validation
  DONE: "готово", PENDING: "в очереди", PASSED: "проверка пройдена", NOT_VALIDATED: "не проверена",
  // market
  UP: "вверх", DOWN: "вниз", NEUTRAL: "нейтральный", BULLISH: "бычья", BEARISH: "медвежья", MIXED: "смешанная",
  RANGE: "боковик", TREND: "тренд", HIGH_VOLATILITY: "высокая волатильность", BUY: "покупка", SELL: "продажа",
  // journal categories
  agent: "агент", execution: "исполнение", risk: "риск", positions: "позиции", connection: "связь", command: "команда",
  // close reasons
  "stop loss": "стоп-лосс", "take profit": "тейк-профит", closed: "закрыта", "safety: stop loss missing": "защита: нет стоп-лосса",
  // block reasons
  "ANALYSIS mode": "режим анализа", "agent STOPPED": "агент остановлен", "agent PAUSED": "агент на паузе",
  "agent EMERGENCY_STOP": "аварийная остановка", "kill switch": "включён аварийный стоп", "no connection": "нет связи с терминалом",
  "not reconciled": "позиции ещё не сверены", "LIVE preconditions not met": "условия реальной торговли не выполнены",
  "agent runner not running": "процесс агента не запущен",
};

const CHECKS: Record<string, string> = {
  data_available: "данные", h1_trend: "тренд H1", h1_structure: "структура H1", m15_alignment: "согласованность M15",
  m15_structure: "структура M15", pullback: "откат", pullback_depth: "глубина отката", confirmation_candle: "подтверждающая свеча",
  rsi: "RSI", macd: "MACD", h4_context: "контекст H4", volatility: "волатильность", session: "торговая сессия", spread: "спред",
  stop_distance: "расстояние до стопа", room_to_target: "место до цели", risk_reward: "прибыль к риску", breakout_retest: "ретест пробоя",
  volume: "объём", range_complete: "диапазон сформирован", entry_window: "время входа", breakout: "пробой", first_break: "первый пробой",
  kill_switch: "аварийный стоп", connection: "связь", reconciled: "сверка позиций", inputs: "входные данные", mode: "режим",
  trading_permissions: "разрешение на торговлю", symbol_trade_mode: "режим символа", quote_valid: "котировка корректна",
  quote_fresh: "котировка свежая", spread_cap: "лимит спреда", spread_anomaly: "аномальный спред", spread_vs_atr: "спред к ATR",
  stop_loss_present: "стоп-лосс задан", stop_side: "сторона стопа", take_profit_side: "сторона тейка", stops_level: "минимум брокера для стопов",
  max_positions: "число позиций", one_position_per_symbol: "одна позиция на символ", open_risk_defined: "риск открытых позиций известен",
  equity_positive: "средства больше нуля", daily_loss_lock: "дневной лимит убытка", risk_computable: "риск рассчитан",
  volume_min: "минимальный объём", risk_per_trade: "риск на сделку", total_open_risk: "суммарный риск", daily_worst_case: "худший случай за день",
  no_increase_after_loss: "риск не повышен после убытка", margin_computable: "маржа рассчитана", free_margin: "свободная маржа",
  margin_usage: "использование маржи", margin_level: "уровень маржи",
};

const ERRORS: Record<string, string> = {
  "invalid credentials": "Неверный логин или пароль.",
  "user has no role assigned": "Пользователю не назначена роль.",
  "admin role required": "Нужны права администратора.",
  "operator role required": "Нужны права оператора.",
  "Invalid token.": "Сессия истекла. Войдите снова.",
  "Authentication credentials were not provided.": "Нужно войти в систему.",
  "You do not have permission to perform this action.": "Недостаточно прав для этого действия.",
};

export const ru = (value: string): string => LABELS[value] ?? value;
export const ruCheck = (name: string): string => CHECKS[name] ?? name.replace(/_/g, " ");
export const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export function ruError(message: string): string {
  const wait = /^Request was throttled\.(?: Expected available in (\d+) seconds?\.)?/.exec(message);
  if (wait) return wait[1] ? `Слишком много попыток. Повторите через ${wait[1]} с.` : "Слишком много попыток. Повторите позже.";
  return ERRORS[message] ?? message;
}
