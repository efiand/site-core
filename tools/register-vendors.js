import { register } from 'node:module';

register('./lib/vendor-resolver.js', import.meta.url);
