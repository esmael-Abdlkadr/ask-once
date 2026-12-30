import { PretendGoogle } from '../../apps/api/src/testing/pretend-google.ts';

const address = await new PretendGoogle(true).listen(Number(process.env.PORT ?? 3211));
console.log(`Pretend Google is ready at ${address}`);
