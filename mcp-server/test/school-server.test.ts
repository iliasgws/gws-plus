import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_BOTI_BASE_URL,
  isPrivateLanHost,
  joinBotiEndpoint,
  resolveSchoolBaseUrl,
  validateSchoolBaseUrl,
} from '../src/school-server.js';

const optIn = { BOTI_ALLOW_INSECURE_HTTP: 'true' } as NodeJS.ProcessEnv;

test('default school base stays Boti HTTPS and route handling keeps the botiapi path', () => {
  assert.equal(resolveSchoolBaseUrl({} as NodeJS.ProcessEnv), DEFAULT_BOTI_BASE_URL);
  assert.equal(
    joinBotiEndpoint(DEFAULT_BOTI_BASE_URL, 'login').toString(),
    'https://boti.education/p/greenwood/botiapi/login',
  );
  assert.equal(
    joinBotiEndpoint('https://ecole.example/botiapi/', 'acces_check').toString(),
    'https://ecole.example/botiapi/acces_check',
  );
  assert.equal(
    joinBotiEndpoint('https://ecole.example/p/ecole/botiapi', 'devoirs').toString(),
    'https://ecole.example/p/ecole/botiapi/devoirs',
  );
  assert.equal(
    resolveSchoolBaseUrl({ BOTI_BASE_URL: 'https://ecole.example/p/ecole/botiapi' } as NodeJS.ProcessEnv),
    'https://ecole.example/p/ecole/botiapi/',
  );
});

test('plain HTTP is refused unless explicitly opted in', () => {
  assert.throws(
    () => validateSchoolBaseUrl('http://192.168.1.50:8080/botiapi/', {} as NodeJS.ProcessEnv),
    /HTTPS/,
  );
  assert.throws(
    () => resolveSchoolBaseUrl({ BOTI_BASE_URL: 'ftp://ecole.example/botiapi/' } as NodeJS.ProcessEnv),
    /HTTPS/,
  );
});

test('plain HTTP opt-in is scoped to private-LAN, loopback, or local hosts only', () => {
  assert.equal(
    validateSchoolBaseUrl('http://192.168.1.50:8080/botiapi/', optIn).toString(),
    'http://192.168.1.50:8080/botiapi/',
  );
  assert.equal(
    validateSchoolBaseUrl('http://10.0.2.2:3000/botiapi/', optIn).toString(),
    'http://10.0.2.2:3000/botiapi/',
  );
  assert.equal(
    validateSchoolBaseUrl('http://localhost:8080/botiapi/', optIn).toString(),
    'http://localhost:8080/botiapi/',
  );
  assert.equal(
    validateSchoolBaseUrl('http://ecole.lan:8080/botiapi/', optIn).toString(),
    'http://ecole.lan:8080/botiapi/',
  );
  assert.equal(isPrivateLanHost('::1'), true);
  assert.equal(isPrivateLanHost('fd00::10'), true);
  assert.equal(isPrivateLanHost('8.8.8.8'), false);
  assert.equal(isPrivateLanHost('ecole.example'), false);
  assert.throws(
    () => validateSchoolBaseUrl('http://ecole.example/botiapi/', optIn),
    /private-LAN/,
  );
  assert.throws(
    () => validateSchoolBaseUrl('http://8.8.8.8/botiapi/', optIn),
    /private-LAN/,
  );
});

test('school base rejects credentials, query, fragment, and malformed URLs', () => {
  for (const bad of [
    'not a url',
    'https://user:pass@ecole.example/botiapi/',
    'https://ecole.example/botiapi/?x=1',
    'https://ecole.example/botiapi/#frag',
  ]) {
    assert.throws(() => validateSchoolBaseUrl(bad, {} as NodeJS.ProcessEnv));
  }
});
