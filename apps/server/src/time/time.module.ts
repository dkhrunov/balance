import { Module } from '@nestjs/common';
import { APP_CLOCK } from './application/ports/outbound/app-clock.port';
import { SystemAppClock } from './adapters/outbound/system-app-clock';

@Module({
    providers: [{ provide: APP_CLOCK, useClass: SystemAppClock }],
    exports: [APP_CLOCK],
})
export class TimeModule {}
