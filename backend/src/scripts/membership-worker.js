import { startMembershipWorker } from '../membership/worker.js'
import { pool } from '../config/db.js'
const stop=startMembershipWorker({keepAlive:true})
console.log('Membership document worker started. Documents are processed from the persistent PostgreSQL queue.')
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,async()=>{stop();await pool.end();process.exit(0)})
