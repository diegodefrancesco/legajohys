import { afterEach, describe, expect, it, vi } from 'vitest';
import { nuevoId } from '@/lib/id';

const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function momento(id: string): number {
  return Number.parseInt(id.replaceAll('-', '').slice(0, 12), 16);
}

describe('los identificadores', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('tienen el formato de un UUID v7', () => {
    for (let i = 0; i < 1000; i += 1) expect(nuevoId()).toMatch(UUID_V7);
  });

  it('llevan el momento en que se crearon', () => {
    vi.useFakeTimers({ now: new Date('2090-01-01T00:00:00Z') });
    expect(momento(nuevoId())).toBe(Date.parse('2090-01-01T00:00:00Z'));
  });

  it('no se repiten y salen en orden, aunque se pidan muchos en el mismo milisegundo', () => {
    vi.useFakeTimers({ now: new Date('2090-01-02T00:00:00Z') });
    const ids = Array.from({ length: 20_000 }, nuevoId);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.toSorted()).toEqual(ids);
    for (const id of ids) expect(id).toMatch(UUID_V7);
  });

  it('siguen en orden si el reloj se atrasa', () => {
    vi.useFakeTimers({ now: new Date('2090-01-03T00:00:10Z') });
    const antes = nuevoId();
    vi.setSystemTime(new Date('2090-01-03T00:00:00Z'));
    expect(nuevoId() > antes).toBe(true);
  });
});
