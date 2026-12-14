/**
 * Russian texts for what the API reports. The API speaks English (its messages are for
 * developers and logs); the admin panel shows Russian, so every error a user can see
 * passes through here — by stable error code, or for a 422 by its detail message.
 */

const CODE_TEXT: Record<string, string> = {
  validation_failed: "Проверьте введённые данные.",
  malformed_body: "Сервер не смог прочитать запрос.",
  method_not_allowed: "Сервер не поддерживает такой запрос.",
  invalid_id: "Некорректный идентификатор в адресе.",
  invalid_credentials: "Неверная почта или пароль.",
  email_not_verified: "Сначала подтвердите почту.",
  account_blocked: "Учётная запись заблокирована.",
  unauthenticated: "Сессия истекла. Войдите снова.",
  refresh_token_invalid: "Сессия истекла. Войдите снова.",
  id_token_invalid: "Не удалось войти через внешний сервис. Попробуйте ещё раз.",
  provider_disabled: "Этот способ входа сейчас недоступен.",
  provider_email_missing: "Сервис входа не передал почту. Войдите по почте.",
  token_invalid: "Ссылка недействительна или устарела.",
  forbidden: "Недостаточно прав для этого действия.",
  self_action_not_allowed: "Это действие нельзя выполнить со своей учётной записью.",
  not_found: "Не найдено.",
  city_not_found: "Город не найден.",
  place_not_found: "Заведение не найдено.",
  claim_not_found: "Код не найден. Проверьте буквы и цифры.",
  claim_not_active: "Этот код уже не действует.",
  offer_not_found: "Предложение не найдено.",
  offer_unavailable: "Это предложение сейчас не действует.",
  sold_out: "Боксы на сегодня закончились.",
  claim_limit_reached: "Слишком много активных броней. Заберите или отмените одну из них.",
  cashier_role_conflict:
    "Эта почта уже у владельца, менеджера или администратора — кассиром её сделать нельзя.",
  discount_not_found: "Скидка не найдена.",
  slug_taken: "Город с таким коротким именем уже существует.",
  payload_too_large: "Файл слишком большой (максимум 5 МБ).",
  rate_limited: "Слишком много попыток. Подождите немного.",
  login_code_invalid: "Неверный код. Проверьте письмо или запросите новый.",
  login_code_too_soon: "Код уже отправлен. Новый можно запросить чуть позже.",
  login_code_limit_reached:
    "На сегодня кодов для этой почты больше нет. Попробуйте завтра или войдите по паролю.",
  login_code_attempts_exceeded: "Слишком много неверных попыток. Запросите новый код.",
  db_unavailable: "Сервер временно недоступен.",
  gateway_error: "Сервер временно недоступен. Попробуйте через минуту.",
  internal_error: "Что-то пошло не так. Попробуйте ещё раз.",
  network_error: "Нет связи с сервером. Проверьте подключение.",
};

export const GENERIC_ERROR_TEXT = "Что-то пошло не так. Попробуйте ещё раз.";

/** The Russian text for an API error code, falling back to a generic message. */
export function apiErrorText(code: string): string {
  return CODE_TEXT[code] ?? GENERIC_ERROR_TEXT;
}

/** [pattern over the English detail, Russian text or a builder from the match]. */
const DETAIL_TEXT: [RegExp, string | ((m: RegExpMatchArray) => string)][] = [
  [/title must not be empty/, "Укажите название."],
  [/title must be at most (\d+)/, (m) => `Название — не более ${m[1]} символов.`],
  [/description must be at most (\d+)/, (m) => `Описание — не более ${m[1]} символов.`],
  [/name must not be empty/, "Укажите название."],
  [/reason must not be empty/, "Укажите причину."],
  [/percent_off is required/, "Укажите размер скидки."],
  [/percent_off must be between (\d+) and (\d+)/, (m) => `Размер скидки — от ${m[1]} до ${m[2]}%.`],
  [/percent_off is only for/, "Размер скидки в процентах не указывается у бокса."],
  [/are only for kind=surprise_box/, "Цена и количество указываются только у бокса."],
  [/price_minor is required/, "Укажите цену бокса."],
  [/price_minor must be between/, "Некорректная цена бокса."],
  [/original_price_minor must be greater/, "Цена без скидки должна быть больше цены бокса."],
  [
    /currency_code must be ([A-Z]{3}), the currency of the place's city/,
    (m) => `Цены в этом городе — в ${m[1]}.`,
  ],
  [/currency_code must be/, "Некорректный код валюты."],
  [/time_zone must be|not a known IANA time zone/, "Выберите часовой пояс из списка."],
  [/daily_quantity is required/, "Укажите, сколько боксов в день."],
  [/daily_quantity must be between 0 and (\d+)/, (m) => `Боксов в день — от 0 до ${m[1]}.`],
  [/needs at least one pickup window/, "Укажите хотя бы один интервал выдачи бокса."],
  [/ends_on must not be before starts_on/, "Дата окончания не может быть раньше даты начала."],
  [/not a valid YYYY-MM-DD date/, "Некорректная дата."],
  [/not a valid HH:MM time/, "Некорректное время (нужно ЧЧ:ММ)."],
  [/start and end of a window must differ/, "Начало и конец интервала должны отличаться."],
  [/two windows starting at the same time/, "В один день два интервала начинаются в одно время."],
  [/weekday must be between/, "Некорректный день недели."],
  [/at most (\d+) windows/, (m) => `Не более ${m[1]} интервалов в расписании.`],
  [/at most (\d+) categories/, (m) => `Не более ${m[1]} категорий у заведения.`],
  [/unknown category/, "Неизвестная категория."],
  [/this city no longer exists/, "Этот город удалён."],
  [/this place no longer exists/, "Это заведение удалено."],
  [/lat and lon must be provided together/, "Укажите и широту, и долготу."],
  [/lat must be between/, "Широта — от −90 до 90."],
  [/lon must be between/, "Долгота — от −180 до 180."],
  [/phone must be in international format/, "Телефон в международном формате, например +375291234567."],
  [/country_code must be/, "Код страны — две латинские буквы (ISO 3166-1), например BY."],
  [/slug must be/, "Короткое имя — строчные латинские буквы, цифры и дефисы."],
  [/password must be at least (\d+)/, (m) => `Пароль — не менее ${m[1]} символов.`],
  [/image must be at most (\d+)×(\d+) pixels/, (m) => `Изображение — не больше ${m[1]}×${m[2]} пикселей.`],
  [/must be a JPEG or PNG/, "Нужен файл JPEG или PNG."],
  [/image could not be decoded/, "Не удалось прочитать изображение."],
  [/you can only attach images you uploaded/, "Можно прикрепить только изображение, загруженное вами."],
  [/not a known image/, "Изображение не найдено. Загрузите его заново."],
  [/owner\.email must be a valid email/, "Укажите корректную почту собственника."],
  [/owner\.email: this account is blocked or deleted/, "Аккаунт с этой почтой заблокирован или удалён."],
  [/owner\.email: this account is staff/, "Эта почта принадлежит сотруднику — укажите почту собственника."],
  [/owner\.display_name must be at most (\d+)/, (m) => `Имя собственника — не более ${m[1]} символов.`],
  [/not an active user with role=owner/, "Пользователь не активен или не является владельцем."],
  [/not an active user with role=manager/, "Пользователь не активен или не является менеджером."],
  [/not a known user/, "Пользователь не найден."],
  [/not a known discount (kind|status)/, "Неизвестное значение."],
  [/kind is required/, "Выберите тип скидки."],
  [/not a valid UUID/, "Некорректный идентификатор."],
];

/** The Russian text for a 422's English detail message. */
export function validationText(detail: string): string {
  for (const [pattern, text] of DETAIL_TEXT) {
    const match = detail.match(pattern);
    if (match) return typeof text === "string" ? text : text(match);
  }
  return CODE_TEXT.validation_failed;
}
