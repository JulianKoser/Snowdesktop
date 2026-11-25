import {transferGroup} from './replication-groups.js';

export function shouldScheduleSync(request) {
  const path = new URL(request.url).pathname;
  return request.method === 'GET' && path === '/api/sync/pulse' ||
    request.method === 'POST' && path.startsWith('/api/') && !path.startsWith('/api/internal/');
}

export async function synchronize(source, targetFactory) {
  const state = await source.prepare('SELECT phase FROM snow_sync_bootstrap WHERE id=1').first();
  if (state?.phase !== 'verified') return {status:'not-verified'};
  const token = crypto.randomUUID(), stamp = Date.now();
  const lock = await source.prepare("INSERT INTO site_locks(name,token,expires_at) VALUES ('replication-bootstrap',?,?) ON CONFLICT(name) DO UPDATE SET token=excluded.token,expires_at=excluded.expires_at WHERE site_locks.expires_at < ? RETURNING token").bind(token,stamp+60000,stamp).first();
  if (lock?.token !== token) return {status:'busy'};
  let retry = false;
  try {
    const target = await targetFactory();
    const result = {status:'pending', sent:0, received:0};
    let outbound = 'pending', inbound = 'pending';
    const active = status => ['pending', 'caught-up'].includes(status);
    for (let group = 0; group < 4 && Date.now() - stamp < 18000; group++) {
      if (active(outbound)) {
        const next = await transferGroup(source, target);
        outbound = next.status;
        result.sent += next.transferred;
      }
      if (active(inbound)) {
        const next = await transferGroup(target, source);
        inbound = next.status;
        result.received += next.transferred;
      }
      if (outbound !== 'pending' && inbound !== 'pending') break;
    }
    if (!active(outbound) || !active(inbound)) return {...result,status:'paused',outbound,inbound};
    if (outbound === 'caught-up' && inbound === 'caught-up') result.status = 'caught-up';
    return result;
  } catch (error) {
    retry = true;
    console.error('Replica transfer deferred', String(error?.code || 'transport-error'));
    return {status:'retry-pending'};
  } finally {
    if (!retry) await source.prepare("DELETE FROM site_locks WHERE name='replication-bootstrap' AND token=?").bind(token).run();
  }
}
