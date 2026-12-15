import {tideSound} from './room-tone.mjs';
const channels=tideSound();
self.postMessage(channels,channels.map(v=>v.buffer));
