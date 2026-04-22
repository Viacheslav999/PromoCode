export function toUnixVersion(date: Date): number {
  return date.getTime();
}

export function toClickhouseDateTime64(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);

  return [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + 1).padStart(2, '0'),
    String(date.getUTCDate()).padStart(2, '0'),
  ].join('-')
    + ' '
    + [
      String(date.getUTCHours()).padStart(2, '0'),
      String(date.getUTCMinutes()).padStart(2, '0'),
      String(date.getUTCSeconds()).padStart(2, '0'),
    ].join(':')
    + `.${String(date.getUTCMilliseconds()).padStart(3, '0')}`;
}
