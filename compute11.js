// Fresh isolated search state per transaction. No access to microphones,
// booking, persistent storage or the scene in this worker.
export function compute(data){
 return new Promise((resolve,reject)=>{
  const thread=new Worker(new URL('./worker11.js?v=20',import.meta.url),{type:'module'});
  const end=()=>{clearTimeout(timer);thread.terminate()};
  const timer=setTimeout(()=>{end();reject(new Error('Search timeout'))},15000);
  thread.onmessage=e=>{end();if(e.data.ok)resolve(e.data.result);else reject(new Error(e.data.message))};
  thread.onerror=()=>{end();reject(new Error('Unable to start worker'))};
  thread.postMessage(data)
 })
}
