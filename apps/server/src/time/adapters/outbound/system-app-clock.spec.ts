import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { APP_CLOCK } from '../../application/ports/outbound/app-clock.port';
import { SystemAppClock } from './system-app-clock';

function configReturning(value: string | undefined): ConfigService {
    return {
        get: (key: string) => (key === 'APP_TIMEZONE' ? value : undefined),
    } as ConfigService;
}

describe('SystemAppClock', () => {
    afterEach(() => {
        jest.useRealTimers();
    });

    it('does not construct when APP_TIMEZONE is missing', async () => {
        await expect(
            Test.createTestingModule({
                providers: [
                    { provide: ConfigService, useValue: configReturning(undefined) },
                    { provide: APP_CLOCK, useClass: SystemAppClock },
                ],
            }).compile(),
        ).rejects.toThrow('APP_TIMEZONE is required');
    });

    it('does not construct when APP_TIMEZONE is blank', () => {
        expect(() => new SystemAppClock(configReturning('   '))).toThrow('APP_TIMEZONE is required');
    });

    it('does not construct when APP_TIMEZONE is not an IANA time zone', async () => {
        await expect(
            Test.createTestingModule({
                providers: [
                    { provide: ConfigService, useValue: configReturning('Not/AZone') },
                    { provide: APP_CLOCK, useClass: SystemAppClock },
                ],
            }).compile(),
        ).rejects.toThrow('APP_TIMEZONE must be a valid IANA time zone');
    });

    it('reports Moscow today at 00:30 local, which is still the previous UTC day', () => {
        jest.useFakeTimers({ now: new Date('2026-12-13T21:30:00.000Z') });

        expect(new SystemAppClock(configReturning('Europe/Moscow')).today()).toBe('2026-12-14');
        expect(new SystemAppClock(configReturning('UTC')).today()).toBe('2026-12-13');
    });
});
