import test from 'node:test';
import assert from 'node:assert/strict';
import { backupIsDue, backupNote } from './reminders';

const D = 86_400_000;
const NOW = new Date(2026, 11, 5, 10, 0, 0).getTime();
const ago = (n: number) => new Date(NOW - n * D).toISOString();

test('سررسید پشتیبان: ۱۴ روز', () => {
  assert.equal(backupIsDue(ago(13), true, NOW), false);
  assert.equal(backupIsDue(ago(15), true, NOW), true);
  assert.equal(backupIsDue(undefined, true, NOW), true);
  assert.equal(backupIsDue('خراب', true, NOW), true);
});
test('بدون داده‌ی واقعی هیچ یادآوری نیست', () => {
  assert.equal(backupIsDue(undefined, false, NOW), false);
  assert.equal(backupNote(undefined, false, 9, NOW), null);
});
test('پشتیبان تازه: اعلان روز سررسید و ساعت تنظیم‌شده', () => {
  const n = backupNote(ago(4), true, 9, NOW)!;
  const d = new Date(n.at);
  assert.equal(d.getHours(), 9);
  assert.equal(Math.round((n.at - NOW) / D), 10);
  assert.equal(n.id, 'backup-reminder');
});
test('پشتیبان قدیمی یا بدون پشتیبان: دو روز بعد و همیشه در آینده', () => {
  for (const last of [ago(30), undefined]) {
    const n = backupNote(last, true, 9, NOW)!;
    assert.ok(n.at > NOW + 30_000);
    assert.ok(n.at - NOW <= 3 * D);
  }
  assert.ok(backupNote(undefined, true, 9, NOW)!.body.includes('هنوز'));
});
test('ساعت گذشته‌ی امروز به فردا می‌رود', () => {
  const n = backupNote(ago(14), true, 8, NOW)!;
  assert.ok(n.at > NOW);
});
