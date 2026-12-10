import {shadowReplay} from './shadow.mjs';
import {verifyOutput} from './output-gate.mjs';
// One terminal result per invocation; no retry or sharing across invocations.
export function createCycleReplay(env) {
  let active;
  return () => {
    if(!active)active=shadowReplay(env).then(verifyOutput,()=>verifyOutput(null));
    return active;
  };
}
export function extendWatchdog(original, report=console.log) {
  return {...original, async scheduled(controller,env,ctx){
    const originalTask=Promise.resolve().then(()=>original.scheduled.call(original,controller,env,ctx));
    const shadowTask=Promise.resolve().then(()=>createCycleReplay(env)());
    const [base,shadow]=await Promise.allSettled([originalTask,shadowTask]);
    try {report(JSON.stringify({event:'ALMS059_SHADOW',scheduled_utc:new Date(controller.scheduledTime).toISOString(),shadow:shadow.status==='fulfilled'?shadow.value:{status:'HOLD',authority:false},authority:false}));} catch {}
    if(base.status==='rejected')throw base.reason;
    return base.value;
  }};
}
