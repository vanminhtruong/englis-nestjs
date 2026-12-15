import { BadRequestException, Controller, Get, Header, NotFoundException, Query } from '@nestjs/common';
import { generateKeyPairSync, sign } from 'node:crypto';

// Per-process key, not a hardware or device identifier. Never expose the private key.
const runtimeKey = process.env.ANDROID_BACKEND_RUNTIME === '1'
  ? generateKeyPairSync('ec', { namedCurve: 'prime256v1' }) : null;
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('__runtime/challenge')
  @Header('Cache-Control', 'no-store')
  runtimeChallenge(@Query('nonce') nonce: string) {
    if (!runtimeKey) throw new NotFoundException();
    if (typeof nonce !== 'string' || !/^[a-f0-9]{64}$/.test(nonce)) throw new BadRequestException();
    return {
      publicKey: runtimeKey.publicKey.export({ format: 'jwk' }),
      signature: sign('sha256', Buffer.from('vocabmaster-runtime-v2:' + nonce), {
        key: runtimeKey.privateKey, dsaEncoding: 'ieee-p1363',
      }).toString('base64url'),
    };
  }

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }
}
