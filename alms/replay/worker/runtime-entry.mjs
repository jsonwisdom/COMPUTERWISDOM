// Test-only entrypoint, never deployed. One invocation, eight consumers.
import {createCycleReplay} from './ooda.mjs';
export default {async fetch(request,env){const cycle=createCycleReplay(env);return Response.json(await Promise.all(Array.from({length:8},()=>cycle())));}};
