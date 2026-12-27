import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSearchQuery } from './search-engine.mjs';

test('normaliza consultas e limita tamanho',()=>{
 assert.equal(normalizeSearchQuery('  bom   dia  '),'bom dia');
 assert.equal(normalizeSearchQuery('a'.repeat(250)).length,180);
});
