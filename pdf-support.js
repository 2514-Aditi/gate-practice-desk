// PDF.js uses these APIs on both the main thread and the worker.
for(const collection of [Map,WeakMap]){
  if(!collection.prototype.getOrInsertComputed){
    Object.defineProperty(collection.prototype,'getOrInsertComputed',{
      configurable:true,writable:true,value(key,compute){
        if(this.has(key))return this.get(key);
        const value=compute(key);
        this.set(key,value);
        return value;
      }
    });
  }
}
if(!Uint8Array.prototype.toHex){
  Object.defineProperty(Uint8Array.prototype,'toHex',{
    configurable:true,writable:true,value(){
      return Array.from(this,n=>n.toString(16).padStart(2,'0')).join('');
    }
  });
}
