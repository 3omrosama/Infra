import https from 'node:https';
import net from 'node:net';
import { store } from '../db/store.js';

export interface DiscoveredESXiHost {
  ipAddress: string;
  product: string;
  alreadyRegistered: boolean;
  connectionName?: string;
}

interface IPv4Range {
  network: number;
  prefix: number;
  label: string;
}

const RETRIEVE_SERVICE_CONTENT_SOAP = `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:vim="urn:vim25">
  <soapenv:Body>
    <vim:RetrieveServiceContent>
      <vim:_this type="ServiceInstance">ServiceInstance</vim:_this>
    </vim:RetrieveServiceContent>
  </soapenv:Body>
</soapenv:Envelope>`;

const toIPv4Number = (address: string): number | null => {
  const parts = address.split('.').map(Number);
  if (parts.length !== 4 || parts.some(part => !Number.isInteger(part) || part < 0 || part > 255)) return null;
  return (((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3]) >>> 0;
};

const toIPv4String = (address: number): string => [
  (address >>> 24) & 255,
  (address >>> 16) & 255,
  (address >>> 8) & 255,
  address & 255
].join('.');

const isPrivateIPv4 = (address: number): boolean => {
  const first = (address >>> 24) & 255;
  const second = (address >>> 16) & 255;
  return first === 10 || (first === 192 && second === 168) || (first === 172 && second >= 16 && second <= 31);
};

const getScanRanges = (): IPv4Range[] => {
  const ranges = new Map<string, IPv4Range>();
  for (const entry of (process.env.ESXI_SCAN_CIDRS || '').split(',')) {
    const match = entry.trim().match(/^(\d{1,3}(?:\.\d{1,3}){3})\/(\d{1,2})$/);
    if (!match) continue;
    const address = toIPv4Number(match[1]);
    const inputPrefix = Number(match[2]);
    if (address === null || inputPrefix < 16 || inputPrefix > 30 || !isPrivateIPv4(address)) continue;

    const prefix = inputPrefix;
    const mask = (0xffffffff << (32 - prefix)) >>> 0;
    const network = (address & mask) >>> 0;
    const label = `${toIPv4String(network)}/${prefix}`;
    ranges.set(label, { network, prefix, label });
  }
  return Array.from(ranges.values());
};

const identifyESXi = (ipAddress: string): Promise<string | null> => new Promise(resolve => {
  let settled = false;
  const finish = (value: string | null) => {
    if (settled) return;
    settled = true;
    resolve(value);
  };

  const request = https.request({
    hostname: ipAddress,
    port: 443,
    path: '/sdk',
    method: 'POST',
    rejectUnauthorized: false,
    timeout: 900,
    headers: {
      'Content-Type': 'text/xml; charset=utf-8',
      SOAPAction: 'urn:vim25',
      'Content-Length': Buffer.byteLength(RETRIEVE_SERVICE_CONTENT_SOAP)
    }
  }, response => {
    let body = '';
    response.setEncoding('utf8');
    response.on('data', chunk => {
      body += chunk;
      if (body.length > 96_000) request.destroy();
    });
    response.on('end', () => {
      if (!body.includes('RetrieveServiceContentResponse') || !body.includes('urn:vim25')) {
        finish(null);
        return;
      }
      const fullName = body.match(/<(?:\w+:)?fullName[^>]*>([^<]+)</i)?.[1]?.trim();
      const productName = body.match(/<(?:\w+:)?name[^>]*>([^<]+)</i)?.[1]?.trim();
      const productLine = body.match(/<(?:\w+:)?productLineId[^>]*>([^<]+)</i)?.[1]?.trim();
      const isESXi = productLine?.toLowerCase() === 'esx' || /vmware\s*esx/i.test(fullName || productName || '');
      finish(isESXi ? (fullName || 'VMware ESXi') : null);
    });
  });

  request.on('timeout', () => request.destroy());
  request.on('error', () => finish(null));
  request.on('close', () => finish(null));
  request.end(RETRIEVE_SERVICE_CONTENT_SOAP);
});

const hasManagementPort = (ipAddress: string): Promise<boolean> => new Promise(resolve => {
  const socket = net.createConnection({ host: ipAddress, port: 443 });
  let settled = false;
  const finish = (isOpen: boolean) => {
    if (settled) return;
    settled = true;
    socket.destroy();
    resolve(isOpen);
  };
  socket.setTimeout(400);
  socket.once('connect', () => finish(true));
  socket.once('timeout', () => finish(false));
  socket.once('error', () => finish(false));
});

export async function discoverESXiHosts(): Promise<{ hosts: DiscoveredESXiHost[]; scannedNetworks: string[]; scannedHosts: number }> {
  const ranges = getScanRanges();
  if (ranges.length === 0) {
    throw new Error('No private LAN scan network is configured. Start the app with start.cmd to detect the active Windows network.');
  }

  const targets: string[] = [];
  for (const range of ranges) {
    const hostCount = 2 ** (32 - range.prefix) - 2;
    if (targets.length + hostCount > 65_534) {
      throw new Error('The detected private LAN range is larger than /16. Configure a smaller scan range and restart the app.');
    }
    for (let address = range.network + 1; address < range.network + hostCount + 1; address++) {
      targets.push(toIPv4String(address >>> 0));
    }
  }

  const found: DiscoveredESXiHost[] = [];
  let nextIndex = 0;
  const worker = async () => {
    while (nextIndex < targets.length) {
      const ipAddress = targets[nextIndex++];
      if (!await hasManagementPort(ipAddress)) continue;
      const product = await identifyESXi(ipAddress);
      if (!product) continue;
      const existing = Array.from(store.connections.values()).find(connection => connection.type === 'ESXI' && connection.host === ipAddress);
      found.push({ ipAddress, product, alreadyRegistered: Boolean(existing), connectionName: existing?.name });
    }
  };

  await Promise.all(Array.from({ length: Math.min(512, targets.length) }, () => worker()));
  found.sort((a, b) => (toIPv4Number(a.ipAddress) || 0) - (toIPv4Number(b.ipAddress) || 0));
  return { hosts: found, scannedNetworks: ranges.map(range => range.label), scannedHosts: targets.length };
}
