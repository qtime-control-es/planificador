import {calculate,removal} from './plan11.js?v=32';
self.onmessage=({data})=>{
 try{self.postMessage({ok:true,result:data.remove?removal(data):calculate(data)})}
 catch(err){self.postMessage({ok:false,message:err.message})}
}
