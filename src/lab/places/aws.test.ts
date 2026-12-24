import { expect, test } from 'bun:test';
import { run } from './aws';

test('both real commands create a bucket', () => {
  expect(run('aws s3 mb s3://mi-primer-bucket', [])).toEqual({ ok: true, output: 'make_bucket: mi-primer-bucket', bucket: 'mi-primer-bucket' });
  const api = run('  aws  s3api create-bucket --bucket mi-primer-bucket ', []);
  expect(api.bucket).toBe('mi-primer-bucket');
  expect(JSON.parse(api.output)).toEqual({ Location: '/mi-primer-bucket' });
});

test('names S3 would refuse are refused', () => {
  for (const name of ['ab', 'Mi-Bucket', 'mi_bucket', '-bucket', 'bucket-', 'a..b', '192.168.1.1', 'a'.repeat(64)]) {
    const result = run(`aws s3 mb s3://${name}`, []);
    expect(result.ok).toBe(false);
    expect(result.bucket).toBeUndefined();
    expect(result.output).toContain('InvalidBucketName');
  }
});

test('a bucket cannot be created twice, and ls lists what exists', () => {
  expect(run('aws s3 mb s3://fotos', ['fotos']).output).toContain('BucketAlreadyOwnedByYou');
  expect(run('aws s3 ls', ['fotos', 'notas']).output).toBe('fotos\nnotas');
});

test('missing names, other commands and empty lines explain themselves without creating anything', () => {
  for (const line of ['aws s3 mb', 'aws s3api create-bucket', 'aws s3api create-bucket --bucket', 'aws ec2 run-instances', 'rm -rf /', '']) {
    const result = run(line, []);
    expect(result.ok).toBe(false);
    expect(result.bucket).toBeUndefined();
    expect(result.output.length).toBeGreaterThan(0);
  }
  expect(run('pista', []).output).toContain('aws s3 mb s3://mi-primer-bucket');
  expect(run('ayuda', []).ok).toBe(true);
});
