export class HttpError extends Error {
  constructor(status, code, message, details) { super(message); this.status=status; this.code=code; this.details=details; }
}
export const norm=(s)=>String(s).normalize('NFC').trim().replace(/\\s+/g,' ').toLocaleLowerCase('pt');
export const clean=(s)=>String(s).normalize('NFC').trim().replace(/\\s+/g,' ');
