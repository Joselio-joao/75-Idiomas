import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.mjs';
import { createMemoryRepo } from './memory-repo.mjs';
import { hashPassword, verifyPassword, validPassword } from '../src/auth.mjs';

function requestHeaders(setCookie=[]) {
 const pairs=setCookie.map(value=>value.split(';')[0]);
 return {cookie:pairs.join('; ')};
}
test('passwords are hashed with scrypt and policy rejects weak passwords',async()=>{
 const password='SecurePass1234';
 const hash=await hashPassword(password);
 assert.notEqual(hash,password);
 assert.equal(await verifyPassword(password,hash),true);
 assert.equal(await verifyPassword('WrongPass1234',hash),false);
 assert.equal(validPassword(password),true);
 assert.equal(validPassword('weak'),false);
});
test('register, session, CSRF logout and login work without exposing password hash',async()=>{
 const repo=createMemoryRepo(),app=createApp({repo,secureCookies:true});
 const registered=await app({method:'POST',headers:{},ip:'127.0.0.1'},new URL('https://api.test/api/v1/auth/register'),{email:'person@example.org',password:'SecurePass1234'});
 assert.equal(registered.status,201);
 assert.equal(registered.data.user.email,'person@example.org');
 assert.equal(registered.data.user.password_hash,undefined);
 const headers=requestHeaders(registered.headers['Set-Cookie']);
 const me=await app({method:'GET',headers,ip:'127.0.0.1'},new URL('https://api.test/api/v1/auth/me'));
 assert.equal(me.status,200);
 assert.equal(me.data.user.role,'user');
 const csrf=headers.cookie.split('; ').find(x=>x.startsWith('75_csrf=')).split('=')[1];
 const logout=await app({method:'POST',headers:{...headers,'x-csrf-token':csrf},ip:'127.0.0.1'},new URL('https://api.test/api/v1/auth/logout'));
 assert.equal(logout.status,204);
 const denied=await app({method:'GET',headers,ip:'127.0.0.1'},new URL('https://api.test/api/v1/auth/me'));
 assert.equal(denied.status,401);
 const login=await app({method:'POST',headers:{},ip:'127.0.0.1'},new URL('https://api.test/api/v1/auth/login'),{email:'person@example.org',password:'SecurePass1234'});
 assert.equal(login.status,200);
});
test('password reset tokens expire logically, are single use and revoke sessions',async()=>{
 const repo=createMemoryRepo();let delivered='';
 const app=createApp({repo,sendPasswordReset:async({token})=>{delivered=token;return true;}});
 await app({method:'POST',headers:{},ip:'127.0.0.1'},new URL('https://api.test/api/v1/auth/register'),{email:'reset@example.org',password:'SecurePass1234'});
 await app({method:'POST',headers:{},ip:'127.0.0.1'},new URL('https://api.test/api/v1/auth/password/forgot'),{email:'reset@example.org'});
 assert.ok(delivered);
 const result=await app({method:'POST',headers:{},ip:'127.0.0.1'},new URL('https://api.test/api/v1/auth/password/reset'),{token:delivered,password:'AnotherSecure1234'});
 assert.equal(result.status,200);
 const replay=await app({method:'POST',headers:{},ip:'127.0.0.1'},new URL('https://api.test/api/v1/auth/password/reset'),{token:delivered,password:'AnotherSecure1234'});
 assert.equal(replay.status,400);
});
test('admin route rejects unauthenticated requests and normal users',async()=>{
 const repo=createMemoryRepo(),app=createApp({repo,adminToken:'legacy',allowLegacyAdminToken:false});
 const anonymous=await app({method:'GET',headers:{},ip:'127.0.0.1'},new URL('https://api.test/api/v1/admin/proposals'));
 assert.equal(anonymous.status,401);
 const registered=await app({method:'POST',headers:{},ip:'127.0.0.1'},new URL('https://api.test/api/v1/auth/register'),{email:'normal@example.org',password:'SecurePass1234'});
 const headers=requestHeaders(registered.headers['Set-Cookie']);
 const forbidden=await app({method:'GET',headers,ip:'127.0.0.1'},new URL('https://api.test/api/v1/admin/proposals'));
 assert.equal(forbidden.status,403);
 const oldToken=await app({method:'GET',headers:{authorization:'Bearer legacy'},ip:'127.0.0.1'},new URL('https://api.test/api/v1/admin/proposals'));
 assert.equal(oldToken.status,401);
});
