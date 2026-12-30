/** Известная точность даты: данных ниже месяца/года нет, дополнять их нельзя. */
type SiteDatePrecision = 'day' | 'month' | 'year';

/** `YYYY-MM-DD`, ISO 8601 с временем (`…T…`, опционально `Z`/offset) или MySQL `YYYY-MM-DD HH:mm:ss`. */
type SiteDatetimeInput = string;
